import { neon } from '@neondatabase/serverless';

export interface WordHint {
  id?: number;
  word_key: string;
  target_lang: 'ja' | 'zh';
  is_false_friend: boolean;
  short_hint: string;
  fill_blank_prompt: string;
  answer_token: string;
  trap_note: string | null;
  updated_at?: string;
}

export interface WordHintInput {
  word_key: string;
  target_lang?: 'ja' | 'zh';
  is_false_friend?: boolean;
  short_hint: string;
  fill_blank_prompt: string;
  answer_token: string;
  trap_note?: string | null;
}

export interface HintCache {
  get(key: string): Promise<WordHint | null>;
  set(key: string, value: WordHint): Promise<void>;
  setMany(entries: WordHint[]): Promise<void>;
  clear(): Promise<void>;
}

export type SqlExecutor = (
  query: string,
  params?: unknown[],
) => Promise<Record<string, unknown>[]>;

interface CacheEntry {
  value: WordHint;
  expiresAt: number | null;
}

export class InMemoryHintCache implements HintCache {
  private store = new Map<string, CacheEntry>();
  private ttlMs: number | null;

  constructor(ttlMs: number | null = null) {
    this.ttlMs = ttlMs;
  }

  async get(key: string): Promise<WordHint | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: WordHint): Promise<void> {
    this.store.set(`${value.word_key}:${value.target_lang}`, {
      value,
      expiresAt: this.ttlMs !== null ? Date.now() + this.ttlMs : null,
    });
  }

  async setMany(entries: WordHint[]): Promise<void> {
    for (const item of entries) {
      await this.set(item.word_key, item);
    }
  }

  async clear(): Promise<void> {
    this.store.clear();
  }
}

/**
 * The default cache: at most `maxEntries` hints, least recently used first out, each kept `ttlMs`. The word_hints
 * table can hold 100k+ rows, so it is never loaded whole; hints are fetched by indexed key when a card needs them.
 */
export class BoundedHintCache implements HintCache {
  private store = new Map<string, CacheEntry>();
  clock: () => number = () => Date.now();
  private maxEntries: number;
  private ttlMs: number | null;
  constructor(maxEntries = 2000, ttlMs: number | null = 30 * 60_000) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
  }
  get size() { return this.store.size; }
  async get(key: string): Promise<WordHint | null> {
    const e = this.store.get(key);
    if (!e) return null;
    if (e.expiresAt !== null && this.clock() >= e.expiresAt) { this.store.delete(key); return null; }
    this.store.delete(key);
    this.store.set(key, e);
    return e.value;
  }
  async set(_key: string, value: WordHint): Promise<void> {
    const k = `${value.word_key}:${value.target_lang}`;
    this.store.delete(k);
    this.store.set(k, { value, expiresAt: this.ttlMs !== null ? this.clock() + this.ttlMs : null });
    while (this.store.size > this.maxEntries) this.store.delete(this.store.keys().next().value!);
  }
  async setMany(entries: WordHint[]): Promise<void> { for (const e of entries) await this.set(e.word_key, e); }
  async clear(): Promise<void> { this.store.clear(); }
}
/** At most this many hints are preloaded by warmupHintCache. */
export const WARMUP_LIMIT = 500;
let activeCache: HintCache = new BoundedHintCache();
let customExecutor: SqlExecutor | null = null;
let dbBackoffUntil = 0;
let dbUnreachableLogged = false;
const DB_RETRY_BACKOFF_MS = 60_000;

export function isDbConnectionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; message?: string; code?: string; sourceError?: unknown; cause?: unknown };
  const msg = String(e.message ?? '');
  const code = String(e.code ?? '');
  if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'EAI_AGAIN', 'ECONNRESET'].includes(code)) return true;
  if (/fetch failed|error connecting to database|econnrefused|enotfound|etimedout/i.test(msg)) return true;
  if (e.sourceError && isDbConnectionError(e.sourceError)) return true;
  if (e.cause && isDbConnectionError(e.cause)) return true;
  return false;
}

function handleEnvDbError(err: unknown): boolean {
  if (customExecutor || !isDbConnectionError(err)) return false;
  dbBackoffUntil = Date.now() + DB_RETRY_BACKOFF_MS;
  if (!dbUnreachableLogged) {
    dbUnreachableLogged = true;
    console.info('[hints-dao] Optional Postgres hint cache unreachable; using built-in hint fallbacks.');
  }
  return true;
}

export function configureHintsDao(options: {
  cache?: HintCache;
  executor?: SqlExecutor | undefined;
}) {
  if (options.cache) activeCache = options.cache;
  customExecutor = options.executor ?? null;
  dbBackoffUntil = 0;
  dbUnreachableLogged = false;
}

function getExecutor(): SqlExecutor | null {
  if (customExecutor) return customExecutor;
  if (Date.now() < dbBackoffUntil) return null;
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  try {
    new URL(url);
  } catch {
    return null;
  }
  const sql = neon(url);
  return async (query: string, params?: unknown[]) => {
    const rows = await sql(query, params);
    return rows as Record<string, unknown>[];
  };
}

function mapRow(row: Record<string, unknown>): WordHint {
  const hint: WordHint = {
    word_key: String(row.word_key),
    target_lang: (row.target_lang ?? 'ja') as 'ja' | 'zh',
    is_false_friend: Boolean(row.is_false_friend),
    short_hint: String(row.short_hint),
    fill_blank_prompt: String(row.fill_blank_prompt),
    answer_token: String(row.answer_token),
    trap_note: row.trap_note != null ? String(row.trap_note) : null,
  };
  if (row.id !== undefined) hint.id = Number(row.id);
  if (row.updated_at != null) hint.updated_at = String(row.updated_at);
  return hint;
}

export async function getHintByWordKey(wordKey: string, targetLang: 'ja' | 'zh' = 'ja'): Promise<WordHint | null> {
  const cached = await activeCache.get(`${wordKey}:${targetLang}`);
  if (cached) return cached;

  const exec = getExecutor();
  if (!exec) return null;

  try {
    const rows = await exec(
      `SELECT id, word_key, target_lang, is_false_friend, short_hint,
              fill_blank_prompt, answer_token, trap_note, updated_at
       FROM word_hints
       WHERE word_key = $1 AND target_lang = $2
       LIMIT 1`,
      [wordKey, targetLang],
    );

    if (!rows.length) return null;
    const hint = mapRow(rows[0] as Record<string, unknown>);
    await activeCache.set(`${wordKey}:${targetLang}`, hint);
    return hint;
  } catch (err) {
    if (handleEnvDbError(err)) return null;
    throw err;
  }
}

export async function getHintsBatch(
  wordKeys: string[],
  targetLang: 'ja' | 'zh' = 'ja',
): Promise<Record<string, WordHint>> {
  const result: Record<string, WordHint> = {};
  const missing: string[] = [];

  for (const key of wordKeys) {
    const cached = await activeCache.get(`${key}:${targetLang}`);
    if (cached) {
      result[key] = cached;
    } else {
      missing.push(key);
    }
  }

  if (missing.length > 0) {
    const exec = getExecutor();
    if (!exec) return result;

    try {
      const rows = await exec(
        `SELECT id, word_key, target_lang, is_false_friend, short_hint,
                fill_blank_prompt, answer_token, trap_note, updated_at
         FROM word_hints
         WHERE (word_key, target_lang) = ANY($1::text[][])`,
        [missing.map((k) => [k, targetLang])],
      );

      const fetched = rows.map(mapRow);
      await activeCache.setMany(fetched);
      for (const hint of fetched) {
        result[hint.word_key] = hint;
      }
    } catch (err) {
      if (!handleEnvDbError(err)) throw err;
    }
  }

  return result;
}

export async function upsertHints(hints: WordHintInput[]): Promise<number> {
  if (!hints.length) return 0;
  const exec = getExecutor();
  if (!exec) throw new Error('DATABASE_URL is required to seed word_hints');

  const wordKeys = hints.map((h) => h.word_key);
  const targetLangs = hints.map((h) => h.target_lang ?? 'ja');
  const falseFriends = hints.map((h) => Boolean(h.is_false_friend));
  const shortHints = hints.map((h) => h.short_hint);
  const prompts = hints.map((h) => h.fill_blank_prompt);
  const tokens = hints.map((h) => h.answer_token);
  const trapNotes = hints.map((h) => h.trap_note ?? null);

  const rows = await exec(
    `INSERT INTO word_hints (
       word_key, target_lang, is_false_friend, short_hint,
       fill_blank_prompt, answer_token, trap_note, updated_at
     )
     SELECT * FROM UNNEST(
       $1::text[], $2::text[], $3::boolean[], $4::text[],
       $5::text[], $6::text[], $7::text[]
     ) AS t(word_key, target_lang, is_false_friend, short_hint, fill_blank_prompt, answer_token, trap_note)
     CROSS JOIN LATERAL (SELECT now() AS updated_at) ts
     ON CONFLICT (word_key, target_lang) DO UPDATE SET
       is_false_friend = EXCLUDED.is_false_friend,
       short_hint = EXCLUDED.short_hint,
       fill_blank_prompt = EXCLUDED.fill_blank_prompt,
       answer_token = EXCLUDED.answer_token,
       trap_note = EXCLUDED.trap_note,
       updated_at = now()
     RETURNING id, word_key, target_lang, is_false_friend, short_hint,
               fill_blank_prompt, answer_token, trap_note, updated_at`,
    [wordKeys, targetLangs, falseFriends, shortHints, prompts, tokens, trapNotes],
  );

  const upserted = rows.map(mapRow);
  await activeCache.setMany(upserted);
  return upserted.length;
}

/** Preload a bounded number of hints (the most recently updated), never the whole table. */
export async function warmupHintCache(targetLang: 'ja' | 'zh' = 'ja', limit = WARMUP_LIMIT): Promise<number> {
  const exec = getExecutor();
  if (!exec) return 0;
  try {
    const rows = await exec(
      `SELECT id, word_key, target_lang, is_false_friend, short_hint,
              fill_blank_prompt, answer_token, trap_note, updated_at
       FROM word_hints
       WHERE target_lang = $1
       ORDER BY updated_at DESC
       LIMIT $2`,
      [targetLang, Math.max(1, Math.min(2000, Math.floor(limit)))],
    );

    const allHints = rows.map(mapRow);
    await activeCache.setMany(allHints);
    return allHints.length;
  } catch (err) {
    if (handleEnvDbError(err)) return 0;
    throw err;
  }
}
