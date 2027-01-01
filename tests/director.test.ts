import test from 'node:test';
import assert from 'node:assert/strict';
import { directorFallSec, directorState, directorVoteBudget, leaderStealAmount, planBotTurn, tickBotsBombs, updateLeadStreak } from '../src/server/bot-ai.js';
import { getRoomBellCurve, launchBomb, resolveBombs } from '../src/server/rooms.ts';
import * as B from '../src/shared/bombs.ts';
// The Game Director: a runaway leader meets pressure (votes, bombs, steals), trailing players get help, bots play harder.

type Seat = Record<string, any>;
const seat = (id: string, score: number, over: Seat = {}): Seat => ({ id, name: id, role: 'player', dir: 'zh2ja', lang: null, score, choice: null, hints: [], online: true, socketId: `s-${id}`, isBot: false, ...over });
const NOW = 1_700_000_000_000;
function room(seats: Seat[], over: Seat = {}): any {
  return { code: 'DIR', phase: 'question', round: 5, reading: false, players: new Map(seats.map((s) => [s.id, s])), bombs: [], rings: {}, stickyLockOn: {}, shortBets: [], matchLedger: [], horrorMode: false, ...over };
}
const runaway = () => [seat('lead', 900), seat('b', 360), seat('c', 320), seat('d', 300), seat('e', 120)];
const close = () => [seat('lead', 410), seat('b', 400), seat('c', 395), seat('d', 380), seat('e', 360)];

test('pressure is high when a leader runs away, low when the table is close, and zero for a tie or a small table', () => {
  const far = directorState(runaway(), { id: 'lead', n: 4 });
  const near = directorState(close(), { id: 'lead', n: 1 });
  assert.equal(far.leaderId, 'lead');
  assert.ok(far.pressure >= 0.8, `runaway ${far.pressure}`);
  assert.ok(near.pressure < 0.15, `close ${near.pressure}`);
  assert.equal(directorState([seat('a', 500), seat('b', 500), seat('c', 100)]).pressure, 0, 'a tie at the top is no runaway');
  assert.equal(directorState([seat('a', 900), seat('b', 100)]).pressure, 0, 'under three players: nothing to balance');
  assert.ok(directorState(runaway(), { id: 'lead', n: 5 }).pressure > directorState(runaway(), { id: 'lead', n: 1 }).pressure || far.pressure === 1, 'a longer lead adds pressure');
});

test('the lead streak counts cards in a row and resets when the lead changes hands', () => {
  const r = room(runaway());
  updateLeadStreak(r); updateLeadStreak(r); updateLeadStreak(r);
  assert.deepEqual(r.leadStreak, { id: 'lead', n: 3 });
  r.players.get('b').score = 1000;
  updateLeadStreak(r);
  assert.deepEqual(r.leadStreak, { id: 'b', n: 1 });
});

test('Reveal vote power: trailing players get more, a runaway leader gets none, the middle is unchanged', () => {
  const ds = directorState(runaway(), { id: 'lead', n: 3 });
  assert.deepEqual(directorVoteBudget(1, 1, ds, 'lead'), { budget: 0, perPerk: 0 });
  const last = directorVoteBudget(3, 2, ds, 'e');
  assert.ok(last.budget >= 4 && last.perPerk >= 3, JSON.stringify(last));
  assert.deepEqual(directorVoteBudget(3, 2, ds, 'b'), { budget: 3, perPerk: 2 }, 'second place is not trailing');
  const calm = directorState(close(), { id: 'lead', n: 1 });
  assert.equal(directorVoteBudget(1, 1, calm, 'lead').budget, 1, 'a close table: the leader keeps its vote');
});

test('the room curve the clients see already carries the director vote budgets', () => {
  const r = room(runaway(), { leadStreak: { id: 'lead', n: 3 } });
  const curve = getRoomBellCurve(r)!;
  assert.equal(curve.byId['lead']!.revealVotes, 0);
  assert.ok(curve.byId['e']!.revealVotes >= 5);
});

test('a bomb aimed at a runaway leader falls faster; at anyone else it keeps the tier speed', () => {
  const ds = directorState(runaway(), { id: 'lead', n: 4 });
  assert.ok(directorFallSec(3.2, ds, 'lead') < 2.2);
  assert.ok(directorFallSec(3.2, ds, 'lead') >= 1.6);
  assert.equal(directorFallSec(2.4, ds, 'b'), 2.4);
  const r = room(runaway(), { leadStreak: { id: 'lead', n: 4 } });
  const toLeader = launchBomb(r, NOW, { throwerId: 'b', targetId: 'lead', source: 'shop' })!;
  const toOther = launchBomb(r, NOW, { throwerId: 'b', targetId: 'c', source: 'shop' })!;
  assert.ok(toLeader.landAt - toLeader.spawnedAt < toOther.landAt - toOther.spawnedAt, 'the leader has less time');
});

test('a bomb that hits a runaway leader takes meaningful points and the thrower gets them (never the unstealable Clean-Knowledge total)', () => {
  const seats = runaway();
  seats[0]!.cleanKnowledgeTotal = 40;
  const r = room(seats, { leadStreak: { id: 'lead', n: 4 } });
  const bomb = launchBomb(r, NOW, { throwerId: 'c', targetId: 'lead', source: 'shop' })!;
  const before = { lead: seats[0]!.score, c: seats[2]!.score };
  const fx: Array<() => Promise<unknown>> = [];
  resolveBombs(r, fx, bomb.landAt + 1);
  const lost = before.lead - seats[0]!.score;
  assert.ok(lost >= 40 && lost <= 90, `the leader lost ${lost}`);
  assert.equal(seats[2]!.score - before.c, lost, 'the thrower got exactly that');
  assert.ok(seats[0]!.score >= 40, 'Clean-Knowledge points are safe');
  // a hit on someone who is not the leader takes nothing
  const r2 = room(runaway(), { leadStreak: { id: 'lead', n: 4 } });
  const b2 = launchBomb(r2, NOW, { throwerId: 'c', targetId: 'd', source: 'shop' })!;
  const dBefore = r2.players.get('d').score;
  resolveBombs(r2, [], b2.landAt + 1);
  assert.equal(r2.players.get('d').score, dBefore);
  assert.equal(leaderStealAmount(900, 0, directorState(close(), { id: 'lead', n: 1 }), 'lead'), 0, 'no steal when the table is close');
});

test('bots spin the slot and bomb far more than before, even the strong ones; they bomb more when a leader runs away', () => {
  const trial = (ctx: Record<string, unknown>, key: 'botSpinAt' | 'botBombAt') => {
    let hit = 0;
    for (let i = 0; i < 3000; i++) {
      const bot: Seat = {};
      planBotTurn(bot, { now: NOW, elapsed: 0, round: 2, z: 1.5, score: 500, shieldCost: 20, bombCost: 40, hasShield: false, incoming: false, activePerk: null, perkReady: false, answered: false, canSpin: true, ...ctx }, Math.random);
      if (bot[key] != null) hit++;
    }
    return hit / 3000;
  };
  assert.ok(trial({}, 'botSpinAt') >= 0.35, 'strong bots spin often');
  assert.ok(trial({ trailing: true, z: -1 }, 'botSpinAt') > trial({ z: 1.5 }, 'botSpinAt'), 'trailing bots spin the most');
  const calmBomb = trial({ pressure: 0 }, 'botBombAt'), runawayBomb = trial({ pressure: 0.9 }, 'botBombAt');
  assert.ok(calmBomb >= 0.12, `calm ${calmBomb}`);
  assert.ok(runawayBomb >= 0.45 && runawayBomb > calmBomb + 0.2, `runaway ${runawayBomb}`);
  assert.ok(trial({ pressure: 0.9, isLeader: true }, 'botBombAt') < runawayBomb, 'a leader’s own bots throw less');
  // shields: never the near-certain 85 percent of before
  let shields = 0;
  for (let i = 0; i < 3000; i++) { const b: Seat = {}; planBotTurn(b, { now: NOW, elapsed: 0, round: 2, z: 2.5, score: 500, shieldCost: 20, bombCost: 40, hasShield: false, incoming: true, activePerk: null, perkReady: false, answered: false, canSpin: false }, Math.random); if (b.botShieldP > 0.6) shields++; }
  assert.equal(shields, 0);
});

test('ambient bot bombs come faster when a leader runs away, and always at the leader', () => {
  const gap = (seats: Seat[], streak: { id: string; n: number } | undefined) => {
    const bots = seats.map((s, i) => (i > 0 ? { ...s, isBot: true } : s));
    const r = room(bots, { baseDeadline: NOW + 15000, leadStreak: streak });
    let thrown = 0;
    tickBotsBombs(r, NOW, () => { thrown++; }, () => 0); // schedules the first bomb
    tickBotsBombs(r, r.nextBotBombAt, () => { thrown++; }, () => 0);
    return { next: r.nextBotBombAt - r.nextBotBombAt + (r.nextBotBombAt - NOW), thrown };
  };
  const slow = gap(close(), { id: 'lead', n: 1 }), fast = gap(runaway(), { id: 'lead', n: 4 });
  assert.equal(slow.thrown, 1); assert.equal(fast.thrown, 1);
  assert.ok(fast.next < slow.next, `runaway rhythm ${fast.next} vs calm ${slow.next}`);
  const r = room(runaway().map((s, i) => (i > 0 ? { ...s, isBot: true } : s)));
  assert.equal(B.defaultTarget([...r.players.values()] as any[], 'c', 5)?.id, 'lead', 'the default target is the leader');
});
