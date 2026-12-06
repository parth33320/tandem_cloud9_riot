// Tandem Daily: one short challenge a day, the same cards for everyone.
// It is played at the normal card table (rooms.ts deals it from `dailyWords`); this file keeps the
// day's results, streaks, the daily leaderboard, Reddit flair, "share to comments" and the daily post.
//
//   daily:<N>:res      hash  userId -> DailyResult (one result per player per day)
//   daily:<N>:lb       zset  userId, score = points (today's leaderboard)
//   daily:<N>:plays    counter (everyone who finished today, guests too)
//   daily:<N>:shared   hash  userId -> 1 (one shared comment per player per day)
//   streaks            hash  userId -> Streak
//   daily:posted       last day number a daily post was made for
import { Hono } from 'hono';
import { context, reddit, redis } from '@devvit/web/server';
import { WORDS } from '../client/lib/content';
import { hash, type Word } from '../client/lib/words';
import { HttpError, currentAccount, requireAccount, accountsById, type Account } from './data';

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
export async function recordDaily(acc: Account, n: number, r: { score: number; correct: number; marks: string; dir: string }): Promise<boolean> {
  const result: DailyResult = {
    username: acc.username, avatar_url: acc.avatar_url, score: Math.max(0, r.score), correct: r.correct, total: DAILY_CARDS,
    marks: r.marks, dir: r.dir, at: new Date().toISOString(),
  };
  // hSetNX keeps the first finished game of the day.
  const fresh = await redis.hSetNX(resKey(n), acc.id, JSON.stringify(result));
  if (!fresh) return false;
  await redis.zAdd(lbKey(n), { member: acc.id, score: result.score });
  await redis.incrBy(`daily:${n}:plays`, 1);
  const old = parse<Streak>(await redis.hGet('streaks', acc.id)) ?? { last: 0, count: 0, best: 0 };
  const count = old.last === n ? old.count : old.last === n - 1 ? old.count + 1 : 1;
  const streak: Streak = { last: n, count, best: Math.max(old.best, count) };
  await redis.hSet('streaks', { [acc.id]: JSON.stringify(streak) });
  await setFlair(acc.username, streak.count).catch((e: unknown) => console.error('Flair failed:', e));
  return true;
}
/** Guests can play too; they count toward "played today" but have no streak or leaderboard place. */
export const countGuestPlay = (n: number) => redis.incrBy(`daily:${n}:plays`, 1);

async function setFlair(username: string, streak: number) {
  const subredditName = context.subredditName;
  if (!subredditName) return;
  await reddit.setUserFlair({
    subredditName, username, text: streak >= 2 ? `🔥 ${streak}-day Tandem streak` : '🎴 Tandem player',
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

/** The comment a player shares: built here from the saved result, so nobody can post made-up scores. */
const shareText = (n: number, r: DailyResult, streak: number) =>
  `Tandem Daily #${n} · ${r.correct}/${r.total} · ${r.score} pts\n\n${r.marks}${streak >= 2 ? ` · 🔥 ${streak}-day streak` : ''}`;

// ---- The daily post -------------------------------------------------------------------

export const dailyTitle = (n = dayNumber()) => `Tandem Daily #${n} (${dateLabel(n)}): spot today's Chinese × Japanese false friends`;

/** Makes today's post once (the scheduler runs every day; installing the app or a moderator can also call it). */
export async function postToday(force = false) {
  const n = dayNumber();
  if (!force && Number(await redis.get('daily:posted')) >= n) return null;
  const post = await reddit.submitCustomPost({ title: dailyTitle(n) });
  await redis.set('daily:posted', String(n));
  // Keep the newest challenge at the top of the community.
  await post.sticky(1).catch((e: unknown) => console.error('Sticky failed:', e));
  return post;
}

// ---- Routes ---------------------------------------------------------------------------

export const daily = new Hono();

// Today's challenge: number, date, your result and streak, and the top players.
daily.get('/', async (c) => {
  const n = dayNumber();
  const acc = await currentAccount();
  const [mine, streak, top, plays] = await Promise.all([
    acc ? redis.hGet(resKey(n), acc.id).then((r) => parse<DailyResult>(r) ?? null) : null,
    acc ? getStreak(acc.id, n) : null,
    topToday(n),
    redis.get(`daily:${n}:plays`).then((v) => Number(v) || 0),
  ]);
  const rank = acc && mine ? ((await redis.zRank(lbKey(n), acc.id)) ?? null) : null;
  const total = await redis.zCard(lbKey(n));
  return c.json({
    day: n, date: dateLabel(n), cards: DAILY_CARDS, nextInMs: msToNextDay(), plays,
    me: acc ? { result: mine, streak: streak?.count ?? 0, best: streak?.best ?? 0, rank: rank === null ? null : total - rank, shared: !!(await redis.hGet(`daily:${n}:shared`, acc.id)) } : null,
    top,
  });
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
