// Tandem Daily: one short challenge a day, the same cards for everyone.
// It is played at the normal card table (rooms.ts deals it from `dailyWords`); this file keeps the
// day's results, streaks, the daily leaderboard, Reddit flair, "share to comments" and the daily post.
//
//   daily:<N>:res      hash  userId -> DailyResult (one result per player per day)
//   daily:<N>:lb       zset  userId, score = points (today's leaderboard)
//   daily:<N>:plays    counter (everyone who finished today, guests too)
//   daily:<N>:shared   hash  userId -> 1 (one shared comment per player per day)
//   daily:<N>:stats    hash  "<card>:n|r|t" -> players / right / fell for the trap (on the day itself)
//   daily:<N>:bonus    the community word of the day (card 5), or "none"
//   daily:<N>:post     id of the day's post (the next day's recap comment goes there)
//   daily:bonusUsed    hash  wordId -> day (a community word is featured once)
//   streaks            hash  userId -> Streak
//   streaks:best       zset  userId, score = longest streak (the streak leaderboard)
//   daily:posted       last day number a daily post was made for
import { Hono } from 'hono';
import { context, reddit, redis } from './devvit-shim';
import { WORDS } from '../client/lib/content';
import { hash, type Word } from '../client/lib/words';
import { drawDailyWords } from './db/words-dao.js';
import { HttpError, currentAccount, requireAccount, accountsById, approvedWords, netVotes, type Account } from './data';

/** Cards in a daily challenge: short enough to play every day. */
export const DAILY_CARDS = 5;
/** Tandem Daily #1 is 5 December 2026. Days change at midnight US Eastern time. */
const EPOCH = Date.UTC(2026, 11, 5);
const DAY_MS = 86_400_000;
const ZONE = 'America/New_York';

/** The calendar date (as a UTC timestamp) and the time of day on the clock in New York. */
function eastern(now: number) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(new Date(now)).map((p) => [p.type, Number(p.value)])) as Record<string, number>;
  return {
    date: Date.UTC(parts['year']!, parts['month']! - 1, parts['day']!),
    msIntoDay: ((parts['hour']! * 60 + parts['minute']!) * 60 + parts['second']!) * 1000,
  };
}
export const dayNumber = (now = Date.now()) => Math.round((eastern(now).date - EPOCH) / DAY_MS) + 1;
export const dayDate = (n: number) => new Date(EPOCH + (n - 1) * DAY_MS);
export const msToNextDay = (now = Date.now()) => Math.max(60_000, DAY_MS - eastern(now).msIntoDay);
const dateLabel = (n: number) => dayDate(n).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** Every built-in word in one fixed shuffled order; each day takes the next few, so words don't repeat for months. */
const ORDER = [...WORDS].sort((a, b) => hash(`tandem-daily-${a.id}`) - hash(`tandem-daily-${b.id}`) || a.id - b.id);
export function dailyWords(n: number): Word[] {
  const start = (((n - 1) * DAILY_CARDS) % ORDER.length + ORDER.length) % ORDER.length;
  return Array.from({ length: DAILY_CARDS }, (_, i) => ORDER[(start + i) % ORDER.length]!);
}
/**
 * Community Word of the Day: the most upvoted approved community word that hasn't been featured yet
 * becomes card 5 (the double-points card). It's chosen once, the first time the day is needed, and kept.
 */
export async function bonusWord(n: number): Promise<Word | null> {
  const key = `daily:${n}:bonus`;
  const read = (raw: string | undefined | null) => (raw && raw !== 'none' ? parse<Word>(raw) ?? null : null);
  const saved = await redis.get(key);
  if (saved) return read(saved);
  if (n < dayNumber()) return null; // a past day that never had one
  const [words, net, used] = await Promise.all([
    approvedWords().catch(() => [] as Word[]), netVotes().catch(() => ({} as Record<string, number>)), redis.hGetAll('daily:bonusUsed'),
  ]);
  const forms = new Set(dailyWords(n).map((w) => w.form));
  const pick = words
    .filter((w) => !used[String(w.id)] && !forms.has(w.form))
    .sort((a, b) => (net[String(b.id)] ?? 0) - (net[String(a.id)] ?? 0) || a.id - b.id)[0];
  await redis.set(key, pick ? JSON.stringify(pick) : 'none', { nx: true });
  const word = read(await redis.get(key));
  if (word) await redis.hSet('daily:bonusUsed', { [String(word.id)]: String(n) });
  return word;
}
/**
 * Today's five cards: a seeded draw from the shared-word lexicon (the same for every player), or the fixed built-in
 * cards without a database. The first answer is saved for the day, so a database that comes and goes can never give
 * two players different cards. Past days that were never saved keep their built-in cards.
 */
async function dayCards(n: number): Promise<Word[]> {
  const key = `daily:${n}:deck`;
  const saved = parse<Word[]>(await redis.get(key));
  if (saved?.length === DAILY_CARDS) return saved;
  if (n < dayNumber()) return dailyWords(n);
  const drawn = await drawDailyWords(n, DAILY_CARDS).catch(() => [] as Word[]);
  await redis.set(key, JSON.stringify(drawn.length === DAILY_CARDS ? drawn : dailyWords(n)), { nx: true });
  return parse<Word[]>(await redis.get(key)) ?? dailyWords(n);
}
/** The day's cards: the fixed built-in cards, with card 5 swapped for the community word of the day if there is one. */
export async function dailyDeck(n: number): Promise<Word[]> {
  const deck = [...(await dayCards(n))];
  const bonus = await bonusWord(n).catch(() => null);
  if (bonus) deck[DAILY_CARDS - 1] = bonus;
  return deck;
}

/** How everyone did on one card today (only games played on the day count). */
export async function countCard(n: number, card: number, right: boolean, trap: boolean) {
  const key = `daily:${n}:stats`;
  await redis.hIncrBy(key, `${card}:n`, 1);
  if (right) await redis.hIncrBy(key, `${card}:r`, 1);
  if (trap) await redis.hIncrBy(key, `${card}:t`, 1);
}
export type CardStat = { n: number; right: number; trap: number };
export async function cardStats(n: number): Promise<CardStat[]> {
  const all = await redis.hGetAll(`daily:${n}:stats`);
  return Array.from({ length: DAILY_CARDS }, (_, i) => ({
    n: Number(all[`${i + 1}:n`]) || 0, right: Number(all[`${i + 1}:r`]) || 0, trap: Number(all[`${i + 1}:t`]) || 0,
  }));
}
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

/** The same answer order for everyone on a given day and card. */
export const dailySeed = (n: number, round: number) => hash(`tandem-daily-${n}-${round}`);

export type DailyResult = {
  username: string; avatar_url: string | null; score: number; correct: number; total: number; marks: string; dir: string; at: string;
};
type Streak = { last: number; count: number; best: number };

const parse = <T>(raw: string | undefined | null): T | undefined => {
  if (!raw) return undefined;
  try { return JSON.parse(raw) as T; } catch { return undefined; }
};
const resKey = (n: number) => `daily:${n}:res`;
const lbKey = (n: number) => `daily:${n}:lb`;

async function getStreak(uid: string, today: number): Promise<Streak> {
  const s = parse<Streak>(await redis.hGet('streaks', uid)) ?? { last: 0, count: 0, best: 0 };
  // A streak that skipped a day is shown as 0 (it restarts on the next game).
  return s.last >= today - 1 ? s : { ...s, count: 0 };
}

/** Saves a logged-in player's daily result once: leaderboard, streak and flair. Returns false if already saved. */
export async function recordDaily(acc: Account, n: number, r: { score: number; correct: number; marks: string; dir: string }, horror = false): Promise<boolean> {
  // A Horror Daily only keeps the streak alive. Its score, marks and play count stay off the normal boards.
  if (horror) return bumpStreak(acc, n);
  const result: DailyResult = {
    username: acc.username, avatar_url: acc.avatar_url, score: Math.max(0, r.score), correct: r.correct, total: DAILY_CARDS,
    marks: r.marks, dir: r.dir, at: new Date().toISOString(),
  };
  // hSetNX keeps the first finished game of the day.
  const fresh = await redis.hSetNX(resKey(n), acc.id, JSON.stringify(result));
  if (!fresh) return false;
  await redis.zAdd(lbKey(n), { member: acc.id, score: result.score });
  await redis.incrBy(`daily:${n}:plays`, 1);
  await bumpStreak(acc, n);
  return true;
}
/** Counts today toward the daily streak (once per day, whichever Daily was played first). */
async function bumpStreak(acc: Account, n: number): Promise<boolean> {
  const old = parse<Streak>(await redis.hGet('streaks', acc.id)) ?? { last: 0, count: 0, best: 0 };
  const count = old.last === n ? old.count : old.last === n - 1 ? old.count + 1 : 1;
  const streak: Streak = { last: n, count, best: Math.max(old.best, count) };
  await redis.hSet('streaks', { [acc.id]: JSON.stringify(streak) });
  await redis.zAdd('streaks:best', { member: acc.id, score: streak.best });
  await setFlair(acc.username, streak.count).catch((e: unknown) => console.error('Flair failed:', e));
  return true;
}
/** Guests can play too; they count toward "played today" but have no streak or leaderboard place. */
export const countGuestPlay = (n: number) => redis.incrBy(`daily:${n}:plays`, 1);

async function setFlair(username: string, streak: number) {
  const subredditName = context.subredditName;
  if (!subredditName) return;
  await reddit.setUserFlair({
    subredditName, username, text: streak >= 2 ? `Tandem: ${streak}-day streak` : 'Tandem player',
    backgroundColor: '#e3b14b', textColor: 'dark',
  });
}

async function topToday(n: number, limit = 10) {
  const rows = await redis.zRange(lbKey(n), 0, limit - 1, { by: 'rank', reverse: true });
  if (!rows.length) return [];
  const raw = await redis.hMGet(resKey(n), rows.map((r) => r.member));
  const accounts = await accountsById(rows.map((r) => r.member));
  return rows.map((row, i) => {
    const res = parse<DailyResult>(raw[i]);
    const acc = accounts.get(row.member);
    return {
      rank: i + 1, id: row.member, username: res?.username ?? acc?.username ?? 'redditor', avatar_url: res?.avatar_url ?? acc?.avatar_url ?? null,
      score: row.score, correct: res?.correct ?? 0, total: res?.total ?? DAILY_CARDS, marks: res?.marks ?? '',
    };
  });
}

/** The longest streaks ever (with each player's current streak). */
async function topStreaks(today: number, limit = 10) {
  if (!(await redis.zCard('streaks:best'))) {
    // Streaks saved before this board existed.
    const all = await redis.hGetAll('streaks');
    for (const [id, raw] of Object.entries(all)) {
      const s = parse<Streak>(raw);
      if (s?.best) await redis.zAdd('streaks:best', { member: id, score: s.best });
    }
  }
  const rows = await redis.zRange('streaks:best', 0, limit - 1, { by: 'rank', reverse: true });
  if (!rows.length) return [];
  const [raw, accounts] = await Promise.all([redis.hMGet('streaks', rows.map((r) => r.member)), accountsById(rows.map((r) => r.member))]);
  return rows.map((row, i) => {
    const s = parse<Streak>(raw[i]);
    const acc = accounts.get(row.member);
    return {
      rank: i + 1, id: row.member, username: acc?.username ?? 'redditor', avatar_url: acc?.avatar_url ?? null,
      best: row.score, current: s && s.last >= today - 1 ? s.count : 0,
    };
  });
}

/** The comment a player shares: built here from the saved result, so nobody can post made-up scores. */
const shareText = (n: number, r: DailyResult, streak: number) =>
  `Tandem Daily #${n} · ${r.correct}/${r.total} · ${r.score} pts\n\n${r.marks.replace(/🟩/g, '+').replace(/🟥/g, '-')}${streak >= 2 ? ` · ${streak}-day streak` : ''}`;

// ---- The daily post -------------------------------------------------------------------

export const dailyTitle = (n = dayNumber()) => `Tandem Daily #${n} (${dateLabel(n)}): spot today's Chinese × Japanese false friends`;

/** Makes today's post once (the scheduler runs every day; installing the app or a moderator can also call it). */
export async function postToday(force = false) {
  const n = dayNumber();
  if (!force && Number(await redis.get('daily:posted')) >= n) return null;
  await bonusWord(n).catch((e: unknown) => console.error('Word of the day failed:', e)); // lock in today's cards
  const post = await reddit.submitCustomPost({ title: dailyTitle(n) });
  await redis.set('daily:posted', String(n));
  await redis.set(`daily:${n}:post`, post.id);
  await recap(n - 1, `https://www.reddit.com${post.permalink}`).catch((e: unknown) => console.error('Recap failed:', e));
  // Keep the newest challenge at the top of the community.
  await post.sticky(1).catch((e: unknown) => console.error('Sticky failed:', e));
  return post;
}

const RELATION: Record<string, string> = { true: 'True friend: same meaning', partial: 'Half friend: related meaning', false: 'False friend: different meaning' };

/** When a new day starts, the app explains yesterday's words under yesterday's post and asks which one fooled people. */
async function recap(n: number, nextUrl: string) {
  if (n < 1) return;
  const postId = await redis.get(`daily:${n}:post`);
  if (!postId || !(await redis.set(`daily:${n}:recap`, '1', { nx: true }))) return;
  const [deck, stats, plays] = await Promise.all([dailyDeck(n), cardStats(n), redis.get(`daily:${n}:plays`)]);
  const lines = deck.map((w, i) => {
    const st = stats[i]!;
    const how = st.n ? ` · ${pct(st.right, st.n)}% got it right${w.relation !== 'true' ? `, ${pct(st.trap, st.n)}% fell for the trap` : ''}` : '';
    return `${i + 1}. **${w.form}** (${w.reading} / ${w.pinyin}): Japanese *${w.ja}* · Chinese *${w.zh}*. ${RELATION[w.relation] ?? ''}${how}${w.by ? ` · community word by u/${w.by}` : ''}`;
  });
  const text = [
    `**Tandem Daily #${n}: the answers**${Number(plays) ? ` (${plays} played)` : ''}`,
    lines.join('\n\n'),
    `Which one fooled you? Tell us below.\n\nTandem Daily #${n + 1} is up now: ${nextUrl}`,
  ].join('\n\n');
  const comment = await reddit.submitComment({ id: postId as `t3_${string}`, text });
  await comment.distinguish(true).catch((e: unknown) => console.error('Pin recap failed:', e));
}

// ---- Routes ---------------------------------------------------------------------------

export const daily = new Hono();

// Today's challenge: number, date, your result and streak, and the top players.
/** A day from the request (?day=N), or today. Only days that have started. */
const askedDay = (v: string | undefined) => {
  const today = dayNumber(), n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= today ? n : today;
};

daily.get('/', async (c) => {
  const today = dayNumber();
  const n = askedDay(c.req.query('day'));
  const acc = await currentAccount();
  const [mine, streak, top, plays] = await Promise.all([
    acc ? redis.hGet(resKey(n), acc.id).then((r) => parse<DailyResult>(r) ?? null) : null,
    acc ? getStreak(acc.id, n) : null,
    topToday(n),
    redis.get(`daily:${n}:plays`).then((v) => Number(v) || 0),
  ]);
  const [stats, streaks] = await Promise.all([cardStats(n), topStreaks(today)]);
  const rank = acc && mine ? ((await redis.zRank(lbKey(n), acc.id)) ?? null) : null;
  const total = await redis.zCard(lbKey(n));
  return c.json({
    day: n, today, date: dateLabel(n), cards: DAILY_CARDS, nextInMs: msToNextDay(), plays, stats, streaks,
    me: acc ? { result: mine, streak: streak?.count ?? 0, best: streak?.best ?? 0, rank: rank === null ? null : total - rank, shared: !!(await redis.hGet(`daily:${n}:shared`, acc.id)) } : null,
    top,
  });
});

// Past challenges: replay any earlier day (it doesn't count toward streaks or the boards).
daily.get('/archive', async (c) => {
  const today = dayNumber();
  const acc = await currentAccount();
  const days = Array.from({ length: Math.min(60, today - 1) }, (_, i) => today - 1 - i);
  const rows = await Promise.all(days.map(async (n) => {
    const [plays, mine] = await Promise.all([
      redis.get(`daily:${n}:plays`).then((v) => Number(v) || 0),
      acc ? redis.hGet(resKey(n), acc.id).then((r) => parse<DailyResult>(r) ?? null) : null,
    ]);
    return { day: n, date: dateLabel(n), plays, mine: mine && { score: mine.score, correct: mine.correct, total: mine.total, marks: mine.marks } };
  }));
  return c.json({ days: rows });
});

// Share your result as a comment on this post (posted as you, or by the app on your behalf if that isn't allowed).
daily.post('/share', async (c) => {
  const acc = await requireAccount();
  const n = dayNumber();
  const res = parse<DailyResult>(await redis.hGet(resKey(n), acc.id));
  if (!res) throw new HttpError(400, "Finish today's challenge first.");
  const postId = context.postId;
  if (!postId) throw new HttpError(400, 'Open the game from a post to share.');
  if (!(await redis.hSetNX(`daily:${n}:shared`, acc.id, '1'))) throw new HttpError(409, 'You already shared today’s result.');
  const streak = (await getStreak(acc.id, n)).count;
  const text = shareText(n, res, streak);
  try {
    await reddit.submitComment({ id: postId, text, runAs: 'USER' });
  } catch (e) {
    console.error('Comment as user failed, posting as the app:', e);
    try { await reddit.submitComment({ id: postId, text: `u/${acc.username} played:\n\n${text}` }); }
    catch (e2) { await redis.hDel(`daily:${n}:shared`, [acc.id]); throw e2; }
  }
  return c.json({ ok: true });
});
