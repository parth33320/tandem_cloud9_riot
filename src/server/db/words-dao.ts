/**
 * The shared-word lexicon in Neon Postgres (sql/003_words.sql), read with random index probes.
 * - drawWords: `count` random distinct words, never one already seen, without ORDER BY RANDOM() (the table can hold
 *   100k+ rows): random ids between the cached min and max id, each resolved by one indexed "id >= probe" seek.
 * - drawWithFallback / drawDailyWords: topped up from the 340 built-in words, so a missing, empty or unreachable
 *   database (DATABASE_URL unset, standalone ./devvit-shim mode, tests) plays exactly as before.
 * - enrichInBackground: a false or half friend without hint sentences gets them written once, in the background
 *   (deduped, capped per minute) and saved, so later games need no AI call. The draw never waits for it.
 * Nothing here holds more than a few rows in memory.
 */
import { neon } from '@neondatabase/serverless';
import { WORDS, hash, type Relation, type Word } from '../../client/lib/words.js';
import { isDbConnectionError } from './hints-dao.js';
import { generateClues, type Clues } from '../lexicon/enrich.js';

/** Game ids of lexicon / community DB rows: far above the built-in (1-340) and Redis community (1001+) ids. Curated rows keep their id. */
export const DB_ID_OFFSET = 10_000_000;
export type SqlExecutor = (query: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
type Row = Record<string, unknown>;
const COLS = 'id, kanji, zh_form, zh_trad, jp_reading, zh_pinyin, ja_meaning, zh_meaning, relation, source, fun_fact, ja_clue, zh_clue, clue_status';
const BOUNDS_TTL_MS = 5 * 60_000;
const BACKOFF_MS = 60_000;

const state = {
  executor: null as SqlExecutor | null,
  custom: false,
  now: () => Date.now(),
  bounds: null as { min: number; max: number; n: number; at: number } | null,
  backoffUntil: 0,
  logged: false,
  apiKey: (async () => process.env.GEMINI_API_KEY?.trim() || undefined) as () => Promise<string | undefined>,
  generate: null as null | ((w: Word) => Promise<Clues | null>),
  perMinute: 6,
  minute: { at: -1, used: 0 },
  inflight: new Set<number>(),
};

/** Tests (and the scripts) inject a SQL executor, a clock, the key lookup and the generator. */
export function configureWordsDao(o: { executor?: SqlExecutor | null; now?: () => number; apiKey?: () => Promise<string | undefined>; generate?: (w: Word) => Promise<Clues | null>; perMinute?: number }) {
  if (o.executor !== undefined) { state.executor = o.executor; state.custom = o.executor !== null; }
  if (o.now) state.now = o.now;
  if (o.apiKey) state.apiKey = o.apiKey;
  if (o.generate !== undefined) state.generate = o.generate;
  if (o.perMinute !== undefined) state.perMinute = o.perMinute;
  state.bounds = null; state.backoffUntil = 0; state.logged = false; state.minute = { at: -1, used: 0 }; state.inflight.clear();
}
export const wordsDaoStats = () => ({ backoff: state.now() < state.backoffUntil, inflight: state.inflight.size, bounds: state.bounds });

function exec(): SqlExecutor | null {
  if (state.now() < state.backoffUntil) return null;
  if (state.custom) return state.executor;
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  try { new URL(url); } catch { return null; }
  const sql = neon(url);
  return async (q, p = []) => (await sql(q, p)) as Row[];
}
function onError(err: unknown) {
  if (isDbConnectionError(err) || state.custom) {
    state.backoffUntil = state.now() + BACKOFF_MS;
    if (!state.logged) { state.logged = true; console.info('[words-dao] Postgres words table unreachable; using the built-in 340 words.'); }
  }
}

const REL: Record<string, Relation> = { false_friend: 'false', partial: 'partial', true_friend: 'true' };
const CATEGORY: Record<Relation, string> = { true: 'a true friend — trust your instinct', false: 'a false friend — your instinct is a trap', partial: 'a half friend — related, but shifted' };
/** A DB row as the Word the game deals (the same shape as the built-in words). */
export function rowToWord(r: Row): Word {
  const dbId = Number(r['id']);
  const relation = REL[String(r['relation'])] ?? 'false';
  const ready = r['clue_status'] === 'ready' && typeof r['ja_clue'] === 'string' && typeof r['zh_clue'] === 'string';
  const form = String(r['kanji']);
  return {
    id: r['source'] === 'curated' ? dbId : DB_ID_OFFSET + dbId,
    form, zhForm: String(r['zh_form'] || form), reading: String(r['jp_reading'] ?? ''), pinyin: String(r['zh_pinyin'] ?? ''),
    ja: String(r['ja_meaning'] ?? ''), zh: String(r['zh_meaning'] ?? ''), relation, category: CATEGORY[relation],
    facts: [typeof r['fun_fact'] === 'string' && r['fun_fact'] ? r['fun_fact'] : `${form} is written the same way in Japanese and Chinese.`],
    clues: ready ? [String(r['ja_clue']), String(r['zh_clue'])] : undefined,
    ...(relation !== 'true' && r['clue_status'] === 'none' ? { needsClues: true } : {}),
  };
}
const toDbId = (gameId: number) => (gameId >= DB_ID_OFFSET ? gameId - DB_ID_OFFSET : gameId);

async function bounds(x: SqlExecutor) {
  if (state.bounds && state.now() - state.bounds.at < BOUNDS_TTL_MS) return state.bounds;
  const r = (await x('SELECT min(id) AS min, max(id) AS max, count(*) AS n FROM words'))[0] ?? {};
  state.bounds = { min: Number(r['min'] ?? 0), max: Number(r['max'] ?? 0), n: Number(r['n'] ?? 0), at: state.now() };
  return state.bounds;
}

/** `count` random distinct DB words, none of them in `excludeIds` (game ids). [] without a database. */
export async function drawWords(count: number, excludeIds: number[] = [], rng: () => number = Math.random): Promise<Word[]> {
  const x = exec();
  if (!x || count <= 0) return [];
  try {
    const b = await bounds(x);
    if (!b.n || b.max < b.min) return [];
    const exclude = excludeIds.map(toDbId);
    const got = new Map<number, Row>();
    for (let round = 0; round < 2 && got.size < count; round++) {
      const probes = Array.from({ length: Math.max(4, (count - got.size) * 2) }, () => b.min + Math.floor(rng() * (b.max - b.min + 1)));
      const rows = await x(
        `SELECT w.* FROM unnest($1::int[]) AS p(id)
         CROSS JOIN LATERAL (SELECT ${COLS} FROM words WHERE id >= p.id AND NOT (id = ANY($2::int[])) ORDER BY id LIMIT 1) w`,
        [probes, exclude],
      );
      for (const r of rows) if (got.size < count) got.set(Number(r['id']), r);
    }
    if (got.size < count) {
      // A sparse table: one plain fallback query for the rest.
      const rows = await x(`SELECT ${COLS} FROM words WHERE NOT (id = ANY($1::int[])) ORDER BY id LIMIT $2`, [[...exclude, ...got.keys()], count - got.size]);
      for (const r of rows) got.set(Number(r['id']), r);
    }
    return [...got.values()].slice(0, count).map(rowToWord);
  } catch (err) {
    onError(err);
    if (!state.custom && !isDbConnectionError(err)) console.error('[words-dao] draw failed:', err);
    return [];
  }
}

/** DB words first, topped up with random built-in words, all distinct and none in `excludeIds`. Always `count` long. */
export async function drawWithFallback(count: number, excludeIds: number[] = [], rng: () => number = Math.random): Promise<Word[]> {
  const out = await drawWords(count, excludeIds, rng);
  const used = new Set([...excludeIds, ...out.map((w) => w.id)]);
  const rest = WORDS.filter((w) => !used.has(w.id));
  while (out.length < count && rest.length) out.push(rest.splice(Math.floor(rng() * rest.length), 1)[0]!);
  return out;
}

/** The same `count` DB words for everyone on day `day` (a seeded generator over the id range). [] without a database. */
export async function drawDailyWords(day: number, count: number): Promise<Word[]> {
  let s = hash(`daily-lexicon-${day}`) || 1;
  const seeded = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return drawWords(count, [], seeded);
}

/** Save generated sentences (and a corrected relation). Shared with scripts/enrich-words-hints.ts. */
export const saveCluesSql = `UPDATE words SET ja_clue = $2, zh_clue = $3, fun_fact = COALESCE($4, fun_fact), relation = COALESCE($5, relation),
  clue_status = 'ready', updated_at = now() WHERE id = $1`;
async function claimAndEnrich(w: Word) {
  const dbId = toDbId(w.id);
  try {
    const key = await state.apiKey();
    if (!key) return;
    const x = exec();
    if (!x) return;
    const claimed = await x(`UPDATE words SET clue_status = 'pending', updated_at = now() WHERE id = $1 AND clue_status = 'none' RETURNING id`, [dbId]);
    if (!claimed.length) return;
    const gen = state.generate ?? ((word: Word) => generateClues({ kanji: word.form, zh_form: word.zhForm, ja_meaning: word.ja, zh_meaning: word.zh }, { apiKey: key, model: process.env.GEMINI_MODEL, retries: 1 }));
    let clues: Clues | null = null;
    try { clues = await gen(w); } catch { clues = null; }
    if (clues) await x(saveCluesSql, [dbId, clues.ja_clue || null, clues.zh_clue || null, clues.fun_fact, clues.relation ?? null]);
    else await x(`UPDATE words SET clue_status = 'failed', updated_at = now() WHERE id = $1`, [dbId]);
  } catch (err) {
    onError(err);
  } finally {
    state.inflight.delete(w.id);
  }
}

/**
 * Start background hint writing for drawn false / half friends that have none yet. Returns how many jobs started.
 * Never awaits: a room or card is never held up by the AI.
 */
export function enrichInBackground(words: Word[]): number {
  const minute = Math.floor(state.now() / 60_000);
  if (state.minute.at !== minute) state.minute = { at: minute, used: 0 };
  let started = 0;
  for (const w of words) {
    if (!w.needsClues || w.relation === 'true' || w.clues || state.inflight.has(w.id)) continue;
    if (state.minute.used >= state.perMinute) break;
    state.minute.used++;
    state.inflight.add(w.id);
    started++;
    void claimAndEnrich(w);
  }
  return started;
}
