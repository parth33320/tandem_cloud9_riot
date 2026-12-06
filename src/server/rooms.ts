// Live rooms for Tandem on Devvit. Same rules as the original Socket.IO server (room-logic.js), but:
//  - each room is one JSON value in Redis, changed with an optimistic lock (two answers at once both count);
//  - changes reach every seat over Reddit realtime channels;
//  - there are no server timers: the reading time and answer clock are deadlines, checked on every request
//    (each seat sends a heartbeat every few seconds and a nudge when a deadline passes);
//  - "connected" means "sent a heartbeat recently".
import { Hono } from 'hono';
import { context, realtime, redis } from '@devvit/web/server';
// Plain JS module shared with the original server.
import * as logic from './room-logic.js';
import { WORDS, dealRound, dealWord } from '../client/lib/content';
import type { Word } from '../client/lib/words';
import { getJSON, mutateJSON, Conflict } from './store';
import {
  HttpError, approvedWords, currentAccount, recordMiss, recordPracticeRight, saveScore, trapWords, accountsById, DIRS, type Direction,
} from './data';
import { fromRow, hash } from '../client/lib/words';
import { DAILY_CARDS, countCard, countGuestPlay, dailyDeck, dailySeed, dayNumber, recordDaily } from './daily';

type L = {
  ITEM_COST: { bomb: number; shield: number }; INK_MS: number; HIDE_LAST: number; REACTIONS: string[]; HINT_COST: Record<string, number>; MASTER_AFTER: number;
  canBomb: (r: Room, a?: Seat, b?: Seat) => boolean; canShield: (r: Room, p?: Seat) => boolean; bombHits: (a: Seat, b: Seat) => Seat | null;
  scoresHidden: (r: Room, total: number) => boolean; playerView: (p: object, viewerId: string | null, hidden: boolean) => object;
  roundPoints: (used: string[], streak: number, final: boolean) => number; canStart: (r: Room, id: string) => boolean;
  chatChannel: (p: Seat) => 'players' | 'spectators'; canAdvance: (r: Room, id: string) => boolean; nextCreator: (r: Room) => string | null;
  allRead: (r: Room) => boolean; everyoneAnswered: (r: Room) => boolean; featuredRounds: (count: number, total: number) => number[];
  practiceDeck: (traps: Word[], pool: Word[], total: number) => Word[]; rightFor: (r: Room, p: Seat) => number | undefined;
};
const R = logic as unknown as L;

const ROUND_MS = 20000, READ_CAP_MS = 25000, TOTAL = 10, LEAD_MS = 1500; // TOTAL must match TOTAL_ROUNDS in src/client/lib/room.ts (daily challenges use DAILY_CARDS)
/** A seat counts as "at the table" if it sent a heartbeat this recently (seats beat every 4 s). */
const ONLINE_MS = 15000;
/** Rooms are forgotten a day after their last change. */
const ROOM_TTL = 24 * 3600;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

type Content = ReturnType<typeof dealRound>;
type Seat = {
  id: string; name: string; role: 'player' | 'spectator'; dir: Direction; lang: 'ja' | 'zh' | null;
  score: number; choice: number | null; hints: string[]; hintsTotal: number;
  streak?: number; bestStreak?: number; gain?: number; lostStreak?: number; correct?: number; played?: number;
  shield?: boolean; bombRound?: number; itemsUsed?: number; lastReact?: number;
  /** Daily challenge: 🟩 / 🟥 per card, for the shared result. */
  marks?: string;
  /** Reddit user id of a logged-in player (saves scores and trap words). */
  accountId: string | null;
  /** Last heartbeat. */
  seen: number;
  /** Connected at the last check (room-logic.js reads `socketId`; it is set from this). */
  online: boolean;
  socketId?: string | null;
};
type Msg = { id: string; name: string; text: string; channel: 'players' | 'spectators' };
type Stored = {
  code: string; phase: 'waiting' | 'dealing' | 'question' | 'reveal' | 'final'; round: number;
  players: Seat[]; creatorId: string | null; ownerId: string | null; seed: number;
  deadline: number; readUntil: number; reading: boolean; correct: number; content: Content | null;
  done: string[]; seenIds: number[]; queue: Record<string, Word>; practiceFor: string | null;
  heldChat: Msg[]; games: number; v: number;
  /** Daily challenge number (one player, the day's fixed cards). */
  daily?: number;
  /** Cards in this game (daily challenges are shorter). */
  total?: number;
  /** A past daily challenge replayed from the archive (doesn't count toward streaks, boards or stats). */
  archive?: boolean;
};
/** The room as room-logic.js expects it (players in a Map, `done` as a Set). */
type Room = Omit<Stored, 'players' | 'done'> & { players: Map<string, Seat>; done: Set<string> };

/** Realtime messages must be plain JSON (no undefined values). */
const push = (channel: string, msg: unknown) => realtime.send(channel, JSON.parse(JSON.stringify(msg)) as Parameters<typeof realtime.send>[1]);
const roomKey = (code: string) => `room:${code}`;
const chatKey = (code: string) => `chat:${code}`;
const safe = (s: string) => s.replace(/[^a-zA-Z0-9_]/g, '');
const tableChannel = (code: string) => `tandem_${safe(code)}`;
const watcherChannel = (code: string) => `tandem_${safe(code)}_w`;
const seatChannel = (code: string, id: string) => `tandem_${safe(code)}_p_${safe(id)}`;
const tot = (r: { total?: number | undefined }) => r.total ?? TOTAL;
/** Daily challenges are played alone, so scores never "go dark". */
const hiddenNow = (r: Room) => !r.daily && R.scoresHidden(r, tot(r));
/** A daily game counts (streak, boards, card stats) only when played on its own day, not from the archive. */
const counts = (r: { daily?: number | undefined; archive?: boolean | undefined }) => !!r.daily && !r.archive && r.daily === dayNumber();
const cleanCode = (c: unknown) => String(c ?? '').slice(0, 8).toUpperCase().replace(/[^A-Z0-9]/g, '');

function newRoom(code: string): Stored {
  return {
    code, phase: 'waiting', round: 0, players: [], creatorId: null, ownerId: null, seed: Math.floor(Math.random() * 1e9) + 1,
    deadline: 0, readUntil: 0, reading: false, correct: -1, content: null, done: [], seenIds: [], queue: {}, practiceFor: null,
    heldChat: [], games: 1, v: 1,
  };
}
const hydrate = (s: Stored): Room => ({ ...s, players: new Map(s.players.map((p) => [p.id, { ...p, socketId: p.online ? 'live' : null }])), done: new Set(s.done) });
const dehydrate = (r: Room): Stored => ({ ...r, players: [...r.players.values()].map(({ socketId: _s, ...p }) => p), done: [...r.done] });
/** The parts of a room everyone sees change (heartbeat times don't count). */
const fingerprint = (s: Stored) => JSON.stringify({ ...s, v: 0, players: s.players.map(({ seen: _s, lastReact: _l, ...p }) => p) });

/** Who is sending this request: a logged-in Redditor is always their own Reddit id; a guest keeps the id their browser made. */
function seatId(body: { playerId?: unknown }): string {
  if (context.userId) return context.userId;
  const id = String(body.playerId ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  if (!id || id.startsWith('t2_')) throw new HttpError(400, 'Missing seat id.');
  return id;
}

/** Things to do after a change is saved (never inside the retried write). */
type Effect = () => Promise<unknown>;

function publicState(r: Room, viewerId: string | null = null) {
  const hidden = hiddenNow(r);
  return {
    v: r.v, code: r.code, phase: r.phase === 'dealing' ? 'waiting' : r.phase, round: r.round, deadline: r.deadline, reading: !!r.reading,
    readUntil: r.readUntil, creatorId: r.creatorId ?? undefined, practice: !!r.practiceFor, total: tot(r), daily: r.daily,
    // The daily result screen lists every card of the game, even if this browser joined partway through.
    deck: r.daily && r.phase === 'final' ? r.seenIds.map((id) => WORDS.find((w) => w.id === id) ?? Object.values(r.queue).find((w) => w.id === id)).filter(Boolean) : undefined,
    archive: r.daily ? !counts(r) : undefined,
    // Same card for everyone; the right answers stay hidden until the reveal.
    content: r.content ? { word: r.content.word, options: r.content.options, drop: r.content.drop, zh: { options: r.content.zh.options, drop: r.content.zh.drop } } : undefined,
    correct: r.phase === 'question' ? -1 : r.correct,
    correctZh: r.phase === 'question' || !r.content ? -1 : r.content.zh.correct,
    hiddenFrom: r.daily ? undefined : tot(r) - R.HIDE_LAST + 1,
    players: [...r.players.values()].map(({ socketId: _s, accountId, seen: _seen, online, lastReact: _l, ...p }) =>
      R.playerView({ ...p, signedIn: !!accountId, online }, viewerId, hidden)),
  };
}

// ---- Game flow (mirrors the original server) -----------------------------------------------

function startRound(r: Room, round: number, lead: number, pool: Word[]) {
  // Daily challenges deal the same answer order to everyone.
  const n = r.daily ? dailySeed(r.daily, round) : Math.floor(Math.random() * 1e9);
  const pick = r.queue[String(round)];
  // Random shuffle that never repeats a card in a game; community or trap words land on their chosen rounds.
  const content = pick && !r.seenIds.includes(pick.id) ? dealWord(pick, pool, n) : dealRound(n, r.seenIds, pool);
  r.seenIds.push(content.word.id);
  // The clock waits for the hosts to finish reading (at most READ_CAP_MS, long enough to read four long answers aloud).
  Object.assign(r, { round, phase: 'question', content, correct: content.correct, deadline: 0, reading: true, readUntil: Date.now() + lead + READ_CAP_MS, done: new Set() });
  for (const p of r.players.values()) {
    p.choice = null; p.hints = []; p.lang = null; p.gain = 0; p.lostStreak = 0;
    if (p.role === 'spectator') p.role = 'player';
    // "Know neither" players get a random language on each card. They can't switch, because comparing
    // the Japanese and Chinese answer lists would give the answer away.
    if (p.dir === 'en') p.lang = (r.daily ? hash(`${n}-lang`) % 2 === 0 : Math.random() < 0.5) ? 'ja' : 'zh';
  }
}
function beginClock(r: Room) {
  if (r.phase !== 'question' || !r.reading) return;
  r.reading = false; r.readUntil = 0; r.deadline = Date.now() + ROUND_MS;
}
function endRound(r: Room, fx: Effect[]) {
  if (r.phase !== 'question') return;
  r.phase = 'reveal'; r.reading = false; r.deadline = 0; r.readUntil = 0;
  // Watchers' messages sent while the card was open reach the players only now, so nobody can leak the answer.
  const held = r.heldChat; r.heldChat = [];
  for (const m of held) fx.push(() => push(tableChannel(r.code), { t: 'chat', m }));
  const word = r.content?.word;
  const live = counts(r);
  for (const p of r.players.values()) {
    if (p.role !== 'player') continue;
    p.played = (p.played ?? 0) + 1;
    if (live && word && r.content) {
      // Today's "how many got it right / fell for the trap" numbers.
      const zh = p.dir === 'ja2zh' || (p.dir === 'en' && p.lang === 'zh');
      const options = zh ? r.content.zh.options : r.content.options;
      const trapText = word.relation === 'true' ? null : zh ? word.ja : word.zh;
      const right = p.choice === R.rightFor(r, p);
      const trap = !right && p.choice !== null && !!trapText && options[p.choice] === trapText;
      const n = r.daily!, round = r.round;
      fx.push(() => countCard(n, round, right, trap));
    }
    if (p.choice === R.rightFor(r, p)) {
      p.streak = (p.streak ?? 0) + 1; p.bestStreak = Math.max(p.bestStreak ?? 0, p.streak);
      p.gain = R.roundPoints(p.hints, p.streak, r.round >= tot(r));
      p.score += p.gain; p.correct = (p.correct ?? 0) + 1;
      if (r.daily) p.marks = (p.marks ?? '') + '🟩';
      if (r.practiceFor && p.accountId && word) fx.push(() => practiceRight(r.code, p, word));
      continue;
    }
    p.lostStreak = p.streak ?? 0; p.streak = 0; p.gain = 0;
    if (r.daily) p.marks = (p.marks ?? '') + '🟥';
    // A wrong answer (or no answer) automatically goes on a logged-in player's trap list.
    if (p.accountId && word) { const uid = p.accountId; fx.push(() => recordMiss(uid, word.id)); }
  }
}
function finish(r: Room, fx: Effect[]) {
  r.phase = 'final';
  // Logged-in players' games go on the leaderboard. Practice games don't: they're made of your hardest words.
  if (r.practiceFor) return;
  if (r.daily) { finishDaily(r, fx); return; }
  for (const p of r.players.values()) {
    if (!p.accountId || !p.played) continue;
    const seat = { ...p };
    fx.push(async () => {
      const acc = (await accountsById([seat.accountId!])).get(seat.accountId!);
      if (!acc) return;
      await saveScore(acc, DIRS.includes(seat.dir) ? seat.dir : 'zh2ja', Math.max(0, seat.score), seat.correct ?? 0, seat.played ?? 1);
      await push(seatChannel(r.code, seat.id), { t: 'saved', score: seat.score });
    });
  }
}
/** Daily challenge: the player's result goes on today's board, streak and flair (once per day). */
function finishDaily(r: Room, fx: Effect[]) {
  const n = r.daily!;
  if (!counts(r)) return; // archive replays are just for fun
  for (const p of r.players.values()) {
    if (p.role !== 'player' || !p.played) continue;
    const seat = { ...p };
    fx.push(async () => {
      if (!seat.accountId) return countGuestPlay(n);
      const acc = (await accountsById([seat.accountId])).get(seat.accountId);
      if (acc) await recordDaily(acc, n, { score: seat.score, correct: seat.correct ?? 0, marks: seat.marks ?? '', dir: seat.dir });
      return push(seatChannel(r.code, seat.id), { t: 'daily' });
    });
  }
}
async function practiceRight(code: string, p: Seat, word: Word) {
  const res = await recordPracticeRight(p.accountId!, word.id, R.MASTER_AFTER);
  if (res) await push(seatChannel(code, p.id), { t: 'trap', wordId: word.id, form: word.form, streak: res.streak, mastered: res.mastered, needed: R.MASTER_AFTER });
}

/** Someone stopped sending heartbeats or closed the page. */
function onLeave(r: Room, id: string, fx: Effect[]) {
  if (r.creatorId === id) r.creatorId = R.nextCreator(r) ?? id;
  if (r.phase === 'question') {
    // Don't keep waiting for someone who left: end the round if everyone still here has answered.
    if (R.everyoneAnswered(r)) endRound(r, fx);
    else if (r.reading && R.allRead(r)) beginClock(r);
  }
}
/** Who is still here, and whether a deadline has passed. Runs on every request. */
function catchUp(r: Room, fx: Effect[]) {
  const now = Date.now();
  for (const p of r.players.values()) {
    const online = now - p.seen < ONLINE_MS;
    if (online !== p.online) {
      p.online = online; p.socketId = online ? 'live' : null;
      if (!online) onLeave(r, p.id, fx);
    }
  }
  if (r.phase === 'question' && r.reading && now >= r.readUntil) beginClock(r);
  if (r.phase === 'question' && !r.reading && r.deadline && now >= r.deadline) endRound(r, fx);
}

/**
 * Load a room, let `act` change it, save it, then tell everyone.
 * `act` may return false to say "nothing to do" (the room is still checked for leavers and deadlines).
 */
async function withRoom(code: string, playerId: string | null, act: (r: Room, fx: Effect[]) => boolean | void, before?: () => Promise<void>) {
  await before?.();
  let fx: Effect[] = [];
  let changed = false;
  const { value } = await mutateJSON<Stored>(roomKey(code), (stored) => {
    if (!stored) throw new HttpError(404, 'Room not found.');
    fx = []; changed = false;
    const r = hydrate(stored);
    if (playerId) { const p = r.players.get(playerId); if (p) { p.seen = Date.now(); if (!p.online) { p.online = true; p.socketId = 'live'; } } }
    catchUp(r, fx);
    act(r, fx);
    const next = dehydrate(r);
    changed = fingerprint(next) !== fingerprint(stored);
    if (changed) next.v = stored.v + 1;
    return next;
  }, ROOM_TTL);
  const r = hydrate(value!);
  if (changed) {
    // While scores are hidden each seat must get its own copy: ask everyone to fetch theirs.
    const msg = hiddenNow(r) ? { t: 'sync' } : { t: 'state', s: publicState(r) };
    fx.unshift(() => push(tableChannel(code), msg));
  }
  await Promise.allSettled(fx.map((f) => f().catch((e: unknown) => console.error('Room follow-up failed:', e))));
  return { room: r, state: publicState(r, playerId) };
}

/** The deck for one game: the built-in words plus community words with enough votes.
 *  Normal games feature up to 2 community words; practice games deal the creator's trap words first. */
async function buildDeck(practiceFor: string | null): Promise<{ pool: Word[]; queue: Record<string, Word> }> {
  const community = await approvedWords().catch(() => [] as Word[]);
  const pool = [...WORDS, ...community];
  const queue: Record<string, Word> = {};
  if (practiceFor) {
    const traps = (await trapWords(practiceFor)).slice(0, TOTAL).map(({ row }) => fromRow(row));
    R.practiceDeck(traps, pool, TOTAL).forEach((w, i) => { queue[String(i + 1)] = w; });
  } else {
    const picks = [...community].sort(() => Math.random() - 0.5);
    R.featuredRounds(picks.length, TOTAL).forEach((round, i) => { if (picks[i]) queue[String(round)] = picks[i]!; });
  }
  return { pool, queue };
}

// ---- HTTP routes -----------------------------------------------------------------------

export const rooms = new Hono();
type Body = Record<string, unknown>;
const body = async (c: { req: { json: () => Promise<unknown> } }): Promise<Body> => ((await c.req.json().catch(() => ({}))) ?? {}) as Body;

// Create a room. { "practice": true } (logged in) deals the words you keep missing first.
rooms.post('/', async (c) => {
  const b = await body(c);
  const account = await currentAccount();
  if (b['practice'] && !account) throw new HttpError(401, 'Log in to Reddit to practice your trap words.');
  let code = '';
  for (let i = 0; i < 20; i++) {
    code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
    if (!(await redis.exists(roomKey(code)))) break;
  }
  const room = newRoom(code);
  if (b['practice'] && account) room.practiceFor = account.id;
  await redis.set(roomKey(code), JSON.stringify(room), { expiration: new Date(Date.now() + ROOM_TTL * 1000) });
  return c.json({ code, practice: !!room.practiceFor }, 201);
});

// Today's daily challenge for this player: one table per player per day, with the day's fixed cards.
// Coming back later the same day reopens the same table (or its result).
rooms.post('/daily', async (c) => {
  const b = await body(c), id = seatId(b);
  const today = dayNumber(), want = Number(b['day']);
  // An earlier day can be replayed from the archive.
  const n = Number.isInteger(want) && want >= 1 && want < today ? want : today;
  const code = (n < today ? 'A' : 'D') + (hash(`daily-${n}-${id}`) % 32 ** 6).toString(32).toUpperCase().padStart(6, '0').replace(/[^A-Z0-9]/g, '');
  if (!(await redis.exists(roomKey(code)))) {
    const room = newRoom(code);
    room.daily = n; room.total = DAILY_CARDS; room.archive = n < today;
    (await dailyDeck(n)).forEach((w, i) => { room.queue[String(i + 1)] = w; });
    // Only the first request creates it, so two taps can't make two different tables.
    await redis.set(roomKey(code), JSON.stringify(room), { expiration: new Date(Date.now() + ROOM_TTL * 1000), nx: true });
  }
  return c.json({ code, day: n });
});

// Look a room up before joining.
rooms.get('/:code', async (c) => {
  const r = await getJSON<Stored>(roomKey(cleanCode(c.req.param('code'))));
  if (!r) return c.json({ exists: false }, 404);
  return c.json({ exists: true, phase: r.phase === 'dealing' ? 'waiting' : r.phase });
});

// This seat's own copy of the room (used while other players' scores are hidden).
rooms.get('/:code/state', async (c) => {
  const code = cleanCode(c.req.param('code'));
  const stored = await getJSON<Stored>(roomKey(code));
  if (!stored) return c.json({ error: 'Room not found.' }, 404);
  const id = context.userId ?? (c.req.query('playerId') || null);
  return c.json({ state: publicState(hydrate(stored), id) });
});

// Take a seat (or get yours back), and the table chat so far.
rooms.post('/:code/join', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const account = await currentAccount();
  const { room, state } = await withRoom(code, null, (r) => {
    r.creatorId ??= id;
    r.ownerId ??= id;
    // The room's original creator gets the host role back when they return.
    if (id === r.ownerId) r.creatorId = id;
    const late = r.phase !== 'waiting';
    const p: Seat = r.players.get(id) ?? {
      id, name: String(b['name'] ?? 'Guest').trim().slice(0, 24) || 'Guest', role: late ? 'spectator' : 'player', dir: 'zh2ja', lang: null,
      score: 0, choice: null, hints: [], hintsTotal: 0, accountId: null, seen: 0, online: false,
    };
    p.name = String(b['name'] ?? p.name).trim().slice(0, 24) || p.name;
    p.dir = DIRS.includes(b['dir'] as Direction) ? (b['dir'] as Direction) : 'zh2ja';
    p.accountId = account?.id ?? null; // logged-in seats save scores and trap words
    p.seen = Date.now(); p.online = true; p.socketId = 'live';
    r.players.set(id, p);
    // A daily challenge starts as soon as its player sits down: no lobby, no waiting.
    if (r.daily && r.phase === 'waiting' && id === r.ownerId) startRound(r, 1, LEAD_MS, WORDS);
  });
  // Earlier messages from everyone at the table (players and watchers share one chat).
  const me = room.players.get(id);
  const hideWatchers = room.phase === 'question' && me?.role === 'player'; // no answer leaks through chat history either
  const raw = await redis.zRange(chatKey(code), -50, -1, { by: 'rank' }).catch(() => []);
  const chat = raw.map((m) => { try { return JSON.parse(m.member) as Msg; } catch { return null; } })
    .filter((m): m is Msg => !!m && !(hideWatchers && m.channel === 'spectators' && room.heldChat.some((h) => h.id === m.id)));
  return c.json({ state, chat });
});

// Heartbeat: "I'm still here". Also moves the table on when a deadline has passed.
rooms.post('/:code/ping', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  return c.json({ state: (await withRoom(code, id, () => {})).state });
});

rooms.post('/:code/leave', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  await withRoom(code, null, (r, fx) => {
    const p = r.players.get(id);
    if (!p || !p.online) return false;
    p.online = false; p.socketId = null; p.seen = 0;
    onLeave(r, id, fx);
  }).catch(() => {});
  return c.json({ ok: true });
});

rooms.post('/:code/start', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  const stored = await getJSON<Stored>(roomKey(code));
  if (!stored) throw new HttpError(404, 'Room not found.');
  const deck = await buildDeck(stored.practiceFor);
  return c.json({ state: (await withRoom(code, id, (r) => {
    if (!R.canStart(r, id)) return false;
    r.queue = deck.queue;
    startRound(r, 1, LEAD_MS, deck.pool);
  })).state });
});

rooms.post('/:code/host-done', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r) => {
    if (r.phase !== 'question' || !r.reading || Number(b['round']) !== r.round) return false;
    r.done.add(id);
    if (R.allRead(r)) beginClock(r);
  })).state });
});

rooms.post('/:code/next', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  const stored = await getJSON<Stored>(roomKey(code));
  if (!stored) throw new HttpError(404, 'Room not found.');
  const pool = !stored.daily && stored.round < tot(stored) ? [...WORDS, ...(await approvedWords().catch(() => []))] : WORDS;
  return c.json({ state: (await withRoom(code, id, (r, fx) => {
    if (!R.canAdvance(r, id)) return false;
    if (r.round >= tot(r)) finish(r, fx);
    else startRound(r, r.round + 1, LEAD_MS, pool);
  })).state });
});

rooms.post('/:code/answer', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r, fx) => {
    const p = r.players.get(id);
    if (!p || r.phase !== 'question' || p.role !== 'player' || p.choice !== null) return false;
    p.choice = Math.max(0, Math.min(3, Number(b['choice']) | 0));
    if (p.dir === 'en' && !p.lang) p.lang = b['lang'] === 'zh' ? 'zh' : 'ja';
    if (R.everyoneAnswered(r)) endRound(r, fx);
  })).state });
});

rooms.post('/:code/hint', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const kind = String(b['kind']);
  return c.json({ state: (await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p || r.phase !== 'question' || p.role !== 'player' || p.choice !== null || !Object.hasOwn(R.HINT_COST, kind) || p.hints.includes(kind)) return false;
    p.hints.push(kind); p.hintsTotal = (p.hintsTotal ?? 0) + 1;
  })).state });
});

// Rematch: the creator starts a new game at the same table, with the same people and fresh scores.
rooms.post('/:code/rematch', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  return c.json({ state: (await withRoom(code, id, (r) => {
    if (r.phase !== 'final' || r.creatorId !== id || r.daily) return false;
    Object.assign(r, { phase: 'waiting', round: 0, content: null, correct: -1, deadline: 0, readUntil: 0, reading: false, heldChat: [], seenIds: [], queue: {}, games: (r.games ?? 1) + 1 });
    for (const p of r.players.values()) {
      Object.assign(p, { score: 0, choice: null, hints: [], hintsTotal: 0, streak: 0, bestStreak: 0, gain: 0, lostStreak: 0, correct: 0, played: 0, shield: false, bombRound: 0, itemsUsed: 0, lang: null });
      if (p.role === 'spectator') p.role = 'player';
    }
  })).state });
});

// Emoji reactions: anyone at the table, at most one every 1.2 seconds each.
rooms.post('/:code/react', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const emoji = String(b['emoji']);
  let sent: { id: string; name: string; emoji: string } | null = null;
  const res = await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    sent = null;
    if (!p || !R.REACTIONS.includes(emoji) || Date.now() - (p.lastReact ?? 0) < 1200) return false;
    p.lastReact = Date.now();
    sent = { id: `${p.lastReact}-${p.id}`, name: p.name, emoji };
  });
  if (sent) await push(tableChannel(code), { t: 'react', r: sent });
  return c.json({ state: res.state });
});

// Items: an ink bomb covers another player's answers for a few seconds; a shield blocks it and bounces it back.
rooms.post('/:code/bomb', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r, fx) => {
    const p = r.players.get(id), t = r.players.get(String(b['targetId']));
    if (!p || !t || !R.canBomb(r, p, t)) return false;
    p.score -= R.ITEM_COST.bomb; p.bombRound = r.round; p.itemsUsed = (p.itemsUsed ?? 0) + 1;
    const blocked = !!t.shield, hit = R.bombHits(p, t);
    if (blocked) t.shield = false;
    const e = { kind: 'bomb', from: p.name, fromId: p.id, to: t.name, toId: t.id, blocked, hitId: hit?.id ?? null, ms: R.INK_MS };
    fx.push(() => push(tableChannel(code), { t: 'item', e }));
  })).state });
});

rooms.post('/:code/shield', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  return c.json({ state: (await withRoom(code, id, (r, fx) => {
    const p = r.players.get(id);
    if (!p || !R.canShield(r, p)) return false;
    p.score -= R.ITEM_COST.shield; p.shield = true; p.itemsUsed = (p.itemsUsed ?? 0) + 1;
    const e = { kind: 'shield', from: p.name, fromId: p.id };
    fx.push(() => push(tableChannel(code), { t: 'item', e }));
  })).state });
});

// One chat for the whole table; a message carries its channel so the client can mark watchers. Watchers' messages wait for the reveal.
rooms.post('/:code/chat', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const clean = String(b['text'] ?? '').trim().slice(0, 300);
  if (!clean) return c.json({ ok: true });
  let msg: Msg | null = null, held = false;
  await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    msg = null; held = false;
    if (!p) return false;
    msg = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: p.name, text: clean, channel: R.chatChannel(p) };
    if (p.role === 'spectator' && r.phase === 'question') { r.heldChat.push(msg); held = true; } // held back until the reveal
  });
  const m = msg as Msg | null;
  if (!m) throw new HttpError(403, 'Take a seat at this table first.');
  await Promise.all([
    push(held ? watcherChannel(code) : tableChannel(code), { t: 'chat', m }),
    redis.zAdd(chatKey(code), { member: JSON.stringify(m), score: Date.now() })
      .then(() => redis.zRemRangeByRank(chatKey(code), 0, -51))
      .then(() => redis.expire(chatKey(code), ROOM_TTL)),
  ]);
  return c.json({ ok: true });
});

export { Conflict };
