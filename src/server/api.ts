// REST API: community words, the logged-in player's data and the leaderboard. Same routes and
// response shapes as the original Express server, backed by Devvit Redis instead of Postgres.
import { Hono } from 'hono';
import { context, redis } from '@devvit/web/server';
import { validateWord, WORD_ROWS, type WordRow } from '../client/lib/words';
import {
  APPROVE_AT, DIRS, HttpError, accountsById, assertNewForm, communityWords, currentAccount, findWordRow, isTakenForm, leaderboard,
  missCounts, netVotes, nextWordId, recentScores, requireAccount, trapWords, type Direction, type StoredWord,
} from './data';

const THEMES = ['felt', 'library', 'neon', 'ink', 'lacquer'];
const WORD_FIELDS = ['form', 'zh_form', 'reading', 'pinyin', 'meaning_ja', 'meaning_zh', 'relation', 'note'] as const;
const BUILTIN_DATE = '2026-11-11T00:00:00.000Z';

type Body = Record<string, unknown>;
const readBody = async (c: { req: { json: () => Promise<unknown> } }): Promise<Body> => ((await c.req.json().catch(() => ({}))) ?? {}) as Body;

function parseId(v: unknown, what = 'Word') {
  if (!/^[1-9]\d{0,9}$/.test(String(v)) || Number(v) > 2147483647) throw new HttpError(400, `${what} id must be a positive whole number.`);
  return Number(v);
}
const clean = (b: Body) => Object.fromEntries(WORD_FIELDS.filter((k) => b[k] !== undefined).map((k) => [k, typeof b[k] === 'string' ? (b[k] as string).trim() : b[k]])) as Partial<Record<(typeof WORD_FIELDS)[number], string>>;
function assertValid(fields: Record<string, unknown>) {
  const errors = validateWord(fields);
  if (Object.keys(errors).length) throw new HttpError(400, 'Some fields need fixing.', { fields: errors });
}

type WordOut = WordRow & {
  source: 'builtin' | 'community'; created_at: string; updated_at: string;
  author: { id: string; username: string; avatar_url: string | null } | null;
  votes: number; misses: number; my_vote: -1 | 0 | 1; in_deck: boolean;
};

/** Every word (built-in + community) in the shape the word pool pages expect. */
async function allWords(viewerId: string | null): Promise<WordOut[]> {
  const [community, net, misses, mine] = await Promise.all([
    communityWords(), netVotes(), missCounts(), viewerId ? redis.hGetAll(`votes:${viewerId}`) : Promise.resolve({} as Record<string, string>),
  ]);
  const authors = await accountsById(community.map((w) => w.author_id));
  const out: WordOut[] = WORD_ROWS.map((w) => ({
    ...w, source: 'builtin', created_at: BUILTIN_DATE, updated_at: BUILTIN_DATE, author: null,
    votes: 0, misses: misses[String(w.id)] ?? 0, my_vote: 0, in_deck: true,
  }));
  for (const w of community) {
    const a = authors.get(w.author_id);
    const votes = net[String(w.id)] ?? 0;
    const { author_id: _a, ...row } = w;
    out.push({
      ...row, source: 'community', author: a ? { id: a.id, username: a.username, avatar_url: a.avatar_url } : { id: w.author_id, username: 'redditor', avatar_url: null },
      votes, misses: misses[String(w.id)] ?? 0, my_vote: (Number(mine[String(w.id)]) || 0) as -1 | 0 | 1, in_deck: votes >= APPROVE_AT,
    });
  }
  return out;
}
async function getWord(id: number, viewerId: string | null): Promise<WordOut> {
  const w = (await allWords(viewerId)).find((x) => x.id === id);
  if (!w) throw new HttpError(404, 'That word is not on the table (it may have been deleted).');
  return w;
}
async function ownWord(id: number, userId: string): Promise<StoredWord> {
  const row = await findWordRow(id);
  if (!row) throw new HttpError(404, 'That word is not on the table (it may have been deleted).');
  if (row.source === 'builtin') throw new HttpError(403, 'Built-in words can’t be changed.');
  if (row.author_id !== userId) throw new HttpError(403, 'Only the player who added this word can change it.');
  return row as StoredWord;
}
async function setVote(userId: string, wordId: number, value: -1 | 0 | 1) {
  const prev = Number(await redis.hGet(`votes:${userId}`, String(wordId))) || 0;
  if (value === 0) await redis.hDel(`votes:${userId}`, [String(wordId)]);
  else await redis.hSet(`votes:${userId}`, { [String(wordId)]: String(value) });
  if (value !== prev) await redis.hIncrBy('cw:net', String(wordId), value - prev);
}

export const api = new Hono();

// Takes an array of AI candidate objects and returns the first one not already on the table.
api.post('/words/pick-new', async (c) => {
  const b = await readBody(c);
  const candidates = Array.isArray(b['candidates']) ? (b['candidates'] as Array<{ form?: unknown }>) : [];
  const forms = candidates.map((x) => String(x?.form || '').trim()).filter(Boolean);
  if (!forms.length) throw new HttpError(400, 'No candidate words provided.');
  for (const cand of candidates) {
    const form = String(cand?.form || '').trim();
    if (form && !(await isTakenForm(form))) return c.json(cand);
  }
  throw new HttpError(409, 'All suggested words are already on the table. Try again!');
});

// ---- Community words ---------------------------------------------------
// GET /api/words?source=community|builtin|all&relation=true|false|partial&sort=top|new|missed&q=&page=1
api.get('/words', async (c) => {
  const q0 = c.req.query();
  const source = ['community', 'builtin', 'all'].includes(q0['source'] ?? '') ? q0['source']! : 'community';
  const relation = ['true', 'false', 'partial'].includes(q0['relation'] ?? '') ? q0['relation']! : null;
  const sort = ['top', 'new', 'missed'].includes(q0['sort'] ?? '') ? q0['sort']! : 'top';
  const q = (q0['q'] ?? '').trim().slice(0, 40).toLowerCase();
  const page = Math.max(1, Math.min(100, Number.parseInt(q0['page'] ?? '', 10) || 1));
  const PER = 24;
  let list = await allWords(context.userId ?? null);
  if (source !== 'all') list = list.filter((w) => w.source === source);
  if (relation) list = list.filter((w) => w.relation === relation);
  if (q) list = list.filter((w) => [w.form, w.meaning_ja, w.meaning_zh, w.reading, w.pinyin].some((v) => v?.toLowerCase().includes(q)));
  const byNew = (a: WordOut, b: WordOut) => b.created_at.localeCompare(a.created_at) || b.id - a.id;
  list.sort(sort === 'top' ? (a, b) => b.votes - a.votes || byNew(a, b) : sort === 'new' ? byNew : (a, b) => b.misses - a.misses || b.votes - a.votes || a.id - b.id);
  const slice = list.slice((page - 1) * PER, page * PER + 1);
  return c.json({ words: slice.slice(0, PER), page, hasMore: slice.length > PER, approveAt: APPROVE_AT });
});

api.get('/words/:id', async (c) => c.json(await getWord(parseId(c.req.param('id')), context.userId ?? null)));

api.post('/words', async (c) => {
  const me = await requireAccount();
  const f = clean(await readBody(c));
  assertValid(f);
  f.zh_form ||= f.form!; // same characters in both languages unless a simplified form is given
  await assertNewForm(f.form!);
  const id = await nextWordId();
  const now = new Date().toISOString();
  const word: StoredWord = {
    id, form: f.form!, zh_form: f.zh_form!, reading: f.reading!, pinyin: f.pinyin!, meaning_ja: f.meaning_ja!, meaning_zh: f.meaning_zh!,
    relation: f.relation as StoredWord['relation'], note: f.note || null, author_id: me.id, created_at: now, updated_at: now,
  };
  await redis.hSet('cw', { [String(id)]: JSON.stringify(word) });
  await redis.hSet('cw:form', { [word.form]: String(id) });
  // The author's upvote is added automatically, so a word needs only one more vote to join the deck.
  await setVote(me.id, id, 1);
  return c.json(await getWord(id, me.id), 201);
});

api.patch('/words/:id', async (c) => {
  const me = await requireAccount();
  const current = await ownWord(parseId(c.req.param('id')), me.id);
  const changes = clean(await readBody(c));
  if (!Object.keys(changes).length) throw new HttpError(400, 'Nothing to update.');
  const merged: Record<string, string> = { ...Object.fromEntries(WORD_FIELDS.map((k) => [k, (current[k] as string | null) ?? ''])), ...changes } as Record<string, string>;
  merged['zh_form'] ||= merged['form']!;
  assertValid(merged);
  if (merged['form'] !== current.form) await assertNewForm(merged['form']!, current.id);
  const updated: StoredWord = {
    ...current, form: merged['form']!, zh_form: merged['zh_form']!, reading: merged['reading']!, pinyin: merged['pinyin']!,
    meaning_ja: merged['meaning_ja']!, meaning_zh: merged['meaning_zh']!, relation: merged['relation'] as StoredWord['relation'],
    note: merged['note'] || null, updated_at: new Date().toISOString(),
  };
  await redis.hSet('cw', { [String(current.id)]: JSON.stringify(updated) });
  if (updated.form !== current.form) {
    await redis.hDel('cw:form', [current.form]);
    await redis.hSet('cw:form', { [updated.form]: String(current.id) });
  }
  return c.json(await getWord(current.id, me.id));
});

api.delete('/words/:id', async (c) => {
  const me = await requireAccount();
  const w = await ownWord(parseId(c.req.param('id')), me.id);
  await Promise.all([redis.hDel('cw', [String(w.id)]), redis.hDel('cw:form', [w.form]), redis.hDel('cw:net', [String(w.id)])]);
  return c.body(null, 204);
});

// PUT /api/words/:id/vote { value: 1 | -1 | 0 }   (0 removes your vote)
api.put('/words/:id/vote', async (c) => {
  const me = await requireAccount();
  const id = parseId(c.req.param('id'));
  const value = Number((await readBody(c))['value']);
  if (![1, -1, 0].includes(value)) throw new HttpError(400, 'Vote must be 1, -1 or 0.');
  const w = await getWord(id, me.id);
  if (w.source === 'builtin') throw new HttpError(400, 'Built-in words are already in the deck; only community words get votes.');
  await setVote(me.id, id, value as -1 | 0 | 1);
  return c.json(await getWord(id, me.id));
});

// ---- The logged-in player -----------------------------------------------
api.get('/me', async (c) => {
  const me = await requireAccount();
  const [settingsRaw, scores, traps, community] = await Promise.all([
    redis.hGet('settings', me.id), redis.zRange(`scores:${me.id}`, 0, -1, { by: 'rank' }), redis.hLen(`missed:${me.id}`), communityWords(),
  ]);
  const best = scores.reduce((m, s) => { try { return Math.max(m, (JSON.parse(s.member) as { score: number }).score); } catch { return m; } }, 0);
  let settings = null;
  try { settings = settingsRaw ? JSON.parse(settingsRaw) : null; } catch { /* keep null */ }
  return c.json({ ...me, settings, stats: { games: scores.length, best, words: community.filter((w) => w.author_id === me.id).length, traps } });
});

api.patch('/me/settings', async (c) => {
  const me = await requireAccount();
  const b = await readBody(c), errors: Record<string, string> = {};
  if (b['dir'] !== undefined && !DIRS.includes(b['dir'] as Direction)) errors['dir'] = 'Unknown direction.';
  if (b['theme'] !== undefined && !THEMES.includes(String(b['theme']))) errors['theme'] = 'Unknown theme.';
  if (b['lang'] !== undefined && !/^[a-z]{2,3}$/.test(String(b['lang']))) errors['lang'] = 'Unknown language.';
  if (b['voice'] !== undefined && (typeof b['voice'] !== 'string' || b['voice'].length > 120)) errors['voice'] = 'Voice name is too long.';
  if (b['muted'] !== undefined && typeof b['muted'] !== 'boolean') errors['muted'] = 'Must be true or false.';
  if (Object.keys(errors).length) throw new HttpError(400, 'Some settings need fixing.', { fields: errors });
  const keys = ['dir', 'lang', 'voice', 'theme', 'muted'].filter((k) => b[k] !== undefined);
  if (!keys.length) throw new HttpError(400, 'Nothing to update.');
  let prev: Record<string, unknown> = { dir: 'zh2ja', lang: 'en', voice: '', theme: 'felt', muted: false };
  try { prev = { ...prev, ...JSON.parse((await redis.hGet('settings', me.id)) ?? '{}') }; } catch { /* defaults */ }
  const next = { ...prev, ...Object.fromEntries(keys.map((k) => [k, b[k]])) };
  await redis.hSet('settings', { [me.id]: JSON.stringify(next) });
  return c.json(next);
});

// Words this player keeps falling for, most-missed first.
api.get('/me/missed', async (c) => {
  const me = await requireAccount();
  const limit = Math.max(1, Math.min(100, Number.parseInt(c.req.query('limit') ?? '', 10) || 50));
  return c.json((await trapWords(me.id)).slice(0, limit).map(({ row, entry }) => ({ ...row, ...entry })));
});
// "I've got this one now": take a word off your trap list.
api.delete('/me/missed/:wordId', async (c) => {
  const me = await requireAccount();
  const removed = await redis.hDel(`missed:${me.id}`, [String(parseId(c.req.param('wordId')))]);
  if (!removed) throw new HttpError(404, 'That word is not on your trap list.');
  return c.body(null, 204);
});

api.get('/me/words', async (c) => {
  const me = await requireAccount();
  const mine = (await allWords(me.id)).filter((w) => w.author?.id === me.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return c.json(mine);
});

api.get('/me/scores', async (c) => {
  const me = await requireAccount();
  return c.json(await recentScores(me.id));
});

// ---- Leaderboard ---------------------------------------------------------
// GET /api/leaderboard?direction=zh2ja|ja2zh|en&sort=score|accuracy|recent  — each player's best game.
api.get('/leaderboard', async (c) => {
  const direction = (c.req.query('direction') ?? 'zh2ja') as Direction;
  if (!DIRS.includes(direction)) throw new HttpError(400, 'Direction must be zh2ja, ja2zh or en.');
  const sort = ['score', 'accuracy', 'recent'].includes(c.req.query('sort') ?? '') ? c.req.query('sort')! : 'score';
  const rows = await leaderboard(direction);
  const acc = (r: { correct: number; total: number }) => (r.total ? r.correct / r.total : 0);
  rows.sort(sort === 'score' ? (a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at)
    : sort === 'accuracy' ? (a, b) => acc(b) - acc(a) || b.score - a.score
    : (a, b) => b.created_at.localeCompare(a.created_at));
  return c.json({ direction, sort, entries: rows.slice(0, 10) });
});

/** Is the visitor logged in? (Used by the client only for messages; the server always checks for itself.) */
api.get('/whoami', async (c) => c.json({ account: await currentAccount() }));
