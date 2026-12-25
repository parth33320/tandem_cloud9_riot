// Everything Tandem saves, in Devvit Redis (one store per subreddit the app is installed in).
//
//   players            hash  userId -> Account (Reddit username + avatar, first seen)
//   settings           hash  userId -> saved settings
//   cw                 hash  wordId -> community word (built-in words live in code: src/client/data/wordPool.js)
//   cw:form            hash  form   -> wordId (each form only once)
//   cw:net             hash  wordId -> net votes
//   cw:next            counter for new word ids (after the built-in ids)
//   votes:<userId>     hash  wordId -> 1 | -1
//   misses             zset  wordId, score = times anyone fell for it
//   missed:<userId>    hash  wordId -> TrapEntry (that player's trap list)
//   scores:<userId>    zset  game JSON, score = finish time (recent games)
//   lb:<direction>     hash  userId -> LeaderEntry (each player's best game per direction)
import { context, reddit, redis } from './devvit-shim';
import { WORD_ROWS, fromRow, type Word, type WordRow, type Relation } from '../client/lib/words';

/** Net votes a community word needs before it is dealt in real games. The author's own upvote counts. */
export const APPROVE_AT = 2;
export const DIRS = ['zh2ja', 'ja2zh', 'en'] as const;
export type Direction = (typeof DIRS)[number];
const BUILTIN_DATE = '2026-11-11T00:00:00.000Z';

export type Account = { id: string; username: string; avatar_url: string | null; created_at: string };
export type StoredWord = WordRow & { author_id: string; created_at: string; updated_at: string };
export type TrapEntry = { miss_count: number; correct_streak: number; last_missed_at: string };
export type LeaderEntry = { username: string; avatar_url: string | null; score: number; correct: number; total: number; games: number; created_at: string };
export type ScoreRow = { id: string; direction: Direction; score: number; correct: number; total: number; created_at: string };

export class HttpError extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) { super(message); }
}

const parse = <T>(raw: string | undefined | null): T | undefined => {
  if (!raw) return undefined;
  try { return JSON.parse(raw) as T; } catch { return undefined; }
};

// ---- Who is playing ---------------------------------------------------------

/** The logged-in Redditor making this request, saved on first sight. Null for logged-out visitors. */
export async function currentAccount(): Promise<Account | null> {
  const id = context.userId;
  if (!id) return null;
  const saved = parse<Account>(await redis.hGet('players', id));
  const username = context.username ?? saved?.username ?? (await reddit.getCurrentUsername()) ?? 'redditor';
  const avatar = context.snoovatar ?? saved?.avatar_url ?? null;
  if (saved && saved.username === username && saved.avatar_url === avatar) return saved;
  const account: Account = { id, username, avatar_url: avatar, created_at: saved?.created_at ?? new Date().toISOString() };
  await redis.hSet('players', { [id]: JSON.stringify(account) });
  return account;
}
export async function requireAccount(): Promise<Account> {
  const a = await currentAccount();
  if (!a) throw new HttpError(401, 'Log in with GitHub or Reddit to do that.');
  return a;
}
export async function accountsById(ids: string[]): Promise<Map<string, Account>> {
  const unique = [...new Set(ids)];
  if (!unique.length) return new Map();
  const raw = await redis.hMGet('players', unique);
  const out = new Map<string, Account>();
  unique.forEach((id, i) => { const a = parse<Account>(raw[i]); if (a) out.set(id, a); });
  return out;
}

// ---- Words ------------------------------------------------------------------

const BUILTIN_FORMS = new Set(WORD_ROWS.map((w) => w.form));
const BUILTIN_IDS = new Set(WORD_ROWS.map((w) => w.id));
const FIRST_COMMUNITY_ID = Math.max(1000, ...WORD_ROWS.map((w) => w.id)) + 1;

export async function communityWords(): Promise<StoredWord[]> {
  const all = await redis.hGetAll('cw');
  return Object.values(all).map((v) => parse<StoredWord>(v)).filter((w): w is StoredWord => !!w);
}
export async function netVotes(): Promise<Record<string, number>> {
  const all = await redis.hGetAll('cw:net');
  return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, Number(v) || 0]));
}
export async function missCounts(): Promise<Record<string, number>> {
  const all = await redis.zRange('misses', 0, -1);
  return Object.fromEntries(all.map((m) => [m.member, m.score]));
}

/** Words approved by the community, ready to deal (with the author's username). */
export async function approvedWords(): Promise<Word[]> {
  const [words, net] = await Promise.all([communityWords(), netVotes()]);
  const ok = words.filter((w) => (net[String(w.id)] ?? 0) >= APPROVE_AT);
  const authors = await accountsById(ok.map((w) => w.author_id));
  return ok.map((w) => {
    const by = authors.get(w.author_id)?.username;
    return { ...fromRow(w), ...(by && { by }) };
  });
}

/** A word by id: built-in or community. */
export async function findWordRow(id: number): Promise<(WordRow & { source: 'builtin' | 'community'; author_id: string | null; created_at: string; updated_at: string }) | undefined> {
  if (BUILTIN_IDS.has(id)) {
    const w = WORD_ROWS.find((x) => x.id === id)!;
    return { ...w, source: 'builtin', author_id: null, created_at: BUILTIN_DATE, updated_at: BUILTIN_DATE };
  }
  const w = parse<StoredWord>(await redis.hGet('cw', String(id)));
  return w && { ...w, source: 'community' };
}

export async function assertNewForm(form: string, exceptId = 0) {
  if (BUILTIN_FORMS.has(form)) {
    const existingId = WORD_ROWS.find((w) => w.form === form)!.id;
    throw new HttpError(409, `${form} is already on the table.`, { fields: { form: `${form} is already on the table.` }, existingId });
  }
  const id = Number(await redis.hGet('cw:form', form));
  if (id && id !== exceptId) throw new HttpError(409, `${form} is already on the table.`, { fields: { form: `${form} is already on the table.` }, existingId: id });
}
export const isTakenForm = async (form: string) => BUILTIN_FORMS.has(form) || !!(await redis.hGet('cw:form', form));

export async function nextWordId() {
  return FIRST_COMMUNITY_ID - 1 + (await redis.incrBy('cw:next', 1));
}

// ---- Trap words, scores, leaderboard -------------------------------------------

/** A wrong answer (or no answer) goes on a logged-in player's trap list and resets its practice streak. */
export async function recordMiss(userId: string, wordId: number) {
  const key = `missed:${userId}`;
  const prev = parse<TrapEntry>(await redis.hGet(key, String(wordId)));
  const entry: TrapEntry = { miss_count: (prev?.miss_count ?? 0) + 1, correct_streak: 0, last_missed_at: new Date().toISOString() };
  await Promise.all([redis.hSet(key, { [String(wordId)]: JSON.stringify(entry) }), redis.zIncrBy('misses', String(wordId), 1)]);
}

/** A right answer on a trap word in a practice game. Returns the new streak, or null if it's not on the list. */
export async function recordPracticeRight(userId: string, wordId: number, masterAfter: number): Promise<{ streak: number; mastered: boolean } | null> {
  const key = `missed:${userId}`;
  const prev = parse<TrapEntry>(await redis.hGet(key, String(wordId)));
  if (!prev) return null;
  const streak = prev.correct_streak + 1;
  const mastered = streak >= masterAfter;
  if (mastered) await redis.hDel(key, [String(wordId)]);
  else await redis.hSet(key, { [String(wordId)]: JSON.stringify({ ...prev, correct_streak: streak }) });
  return { streak, mastered };
}

/** The player's trap words, most-missed first. */
export async function trapWords(userId: string): Promise<Array<{ row: WordRow & { source: string }; entry: TrapEntry }>> {
  const all = await redis.hGetAll(`missed:${userId}`);
  const out: Array<{ row: WordRow & { source: string }; entry: TrapEntry }> = [];
  for (const [id, raw] of Object.entries(all)) {
    const entry = parse<TrapEntry>(raw), row = await findWordRow(Number(id));
    if (entry && row) out.push({ row, entry });
  }
  return out.sort((a, b) => b.entry.miss_count - a.entry.miss_count || b.entry.last_missed_at.localeCompare(a.entry.last_missed_at));
}

/** A finished game of a logged-in player: recent games, plus the leaderboard if it is their best. */
export async function saveScore(account: Account, direction: Direction, score: number, correct: number, total: number) {
  const created_at = new Date().toISOString();
  const row: ScoreRow = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, direction, score, correct, total, created_at };
  await redis.zAdd(`scores:${account.id}`, { member: JSON.stringify(row), score: Date.now() });
  const lbKey = `lb:${direction}`;
  const prev = parse<LeaderEntry>(await redis.hGet(lbKey, account.id));
  const games = (prev?.games ?? 0) + 1;
  const better = !prev || score > prev.score;
  const entry: LeaderEntry = better
    ? { username: account.username, avatar_url: account.avatar_url, score, correct, total, games, created_at }
    : { ...prev, username: account.username, avatar_url: account.avatar_url, games };
  await redis.hSet(lbKey, { [account.id]: JSON.stringify(entry) });
}
export async function recentScores(userId: string, limit = 10): Promise<ScoreRow[]> {
  const rows = await redis.zRange(`scores:${userId}`, 0, limit - 1, { by: 'rank', reverse: true });
  return rows.map((r) => parse<ScoreRow>(r.member)).filter((r): r is ScoreRow => !!r);
}
export async function leaderboard(direction: Direction): Promise<Array<LeaderEntry & { player_id: string }>> {
  const all = await redis.hGetAll(`lb:${direction}`);
  return Object.entries(all).map(([player_id, raw]) => ({ player_id, ...parse<LeaderEntry>(raw)! })).filter((e) => typeof e.score === 'number');
}

export const isRelation = (v: unknown): v is Relation => v === 'true' || v === 'false' || v === 'partial';
