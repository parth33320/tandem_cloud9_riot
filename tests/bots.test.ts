import test from 'node:test';
import assert from 'node:assert/strict';
import { castVote, tickBotsHuman } from '../src/server/rooms.ts';
import { applyBotHexes, botCatchPenalty, botEdgeCheckDelayMs, botEmptyTapChance, planBotTurn, planBotVotes, tickBotsQuestion } from '../src/server/bot-ai.js';
// Human-like bots: the planner only decides; the room runs each intent through the same rules as a human request.
type Seat = Record<string, any>;
const seat = (id: string, score: number, over: Seat = {}): Seat => ({
  id, name: id, role: 'player', dir: 'zh2ja', lang: null, score, choice: null, hints: [], online: true, socketId: `s-${id}`, isBot: false, ...over,
});
const bot = (id: string, score: number, z = 0, over: Seat = {}) => seat(id, score, { isBot: true, botZ: z, socketId: 'bot', ...over });
const ROUND_MS = 20_000;
const NOW = 1_700_000_000_000;
function room(seats: Seat[], over: Seat = {}): any {
  return {
    code: 'BOTS', phase: 'question', round: 2, reading: false, players: new Map(seats.map((s) => [s.id, s])),
    bombs: [], rings: {}, stickyLockOn: {}, shortBets: [], correct: 2, content: { zh: { correct: 1 } }, horrorMode: false,
    baseDeadline: NOW + ROUND_MS - 9000, recallIndices: [], total: 10, ...over,
  };
}
const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };
const ctx = (over: Record<string, unknown> = {}) => ({
  now: NOW, elapsed: 9000, round: 2, z: 0, score: 300, shieldCost: 20, bombCost: 40, hasShield: false, incoming: false,
  activePerk: null, perkReady: false, answered: false, canSpin: true, ...over,
});

test('a bot plans once per card and returns at most one intent per tick', () => {
  const b: Seat = {};
  const always = () => 0; // every roll succeeds and every delay is the shortest
  const first = planBotTurn(b, ctx(), always);
  assert.equal(first, 'spin');
  assert.equal(planBotTurn(b, ctx(), always), 'bomb', 'the next tick may do the next planned thing');
  assert.equal(planBotTurn(b, ctx(), always), null, 'nothing is repeated within the same card');
  assert.equal(planBotTurn(b, ctx({ round: 3 }), always), 'spin', 'a new card gets a new plan');
});

test('a bot never bombs when it cannot keep enough points, and never acts after answering', () => {
  const b: Seat = {};
  const always = () => 0;
  assert.equal(planBotTurn(b, ctx({ canSpin: false, score: 60 }), always), null, 'needs twice the bomb price');
  const c: Seat = {};
  assert.equal(planBotTurn(c, ctx({ answered: true }), always), null);
});

test('a shield is considered once, only with a bomb coming and enough points', () => {
  const b: Seat = {};
  const always = () => 0;
  planBotTurn(b, ctx({ canSpin: false, score: 10 }), always); // plan rolled, bomb skipped (too poor)
  assert.equal(planBotTurn(b, ctx({ canSpin: false, score: 10, incoming: true }), always), null, 'cannot afford it');
  const c: Seat = {};
  planBotTurn(c, ctx({ canSpin: false, score: 30 }), seq(0.99));
  assert.equal(planBotTurn(c, ctx({ canSpin: false, score: 30, incoming: true }), always), 'shield');
  assert.equal(planBotTurn(c, ctx({ canSpin: false, score: 30, incoming: true }), always), null, 'decided once per card');
});

test('a slot perk is used after a short human pause, not instantly', () => {
  const b: Seat = {};
  const never = () => 0.99;
  assert.equal(planBotTurn(b, ctx({ elapsed: 1000, activePerk: 'DISARM', perkReady: true }), never), null);
  assert.equal(planBotTurn(b, ctx({ elapsed: 1500, activePerk: 'DISARM', perkReady: true }), never), null);
  assert.equal(planBotTurn(b, ctx({ elapsed: 5000, activePerk: 'DISARM', perkReady: true }), never), 'perk');
});

test('trailing bots spin the slot more often than leading ones', () => {
  let low = 0, high = 0;
  for (let i = 0; i < 2000; i++) {
    const r = Math.random;
    const a: Seat = {}, b: Seat = {};
    planBotTurn(a, ctx({ z: -2, elapsed: 0 }), r); planBotTurn(b, ctx({ z: 2, elapsed: 0 }), r);
    if (a.botSpinAt != null) low++;
    if (b.botSpinAt != null) high++;
  }
  assert.ok(low > high * 1.4, `z -2 spun ${low}, z +2 spun ${high}`);
});

test('Horror edge checks scale with skill: strong bots check sooner and waste fewer taps', () => {
  const mid = () => 0.5;
  assert.ok(botEdgeCheckDelayMs(2.5, mid) < botEdgeCheckDelayMs(0, mid));
  assert.ok(botEdgeCheckDelayMs(0, mid) < botEdgeCheckDelayMs(-2.5, mid));
  assert.ok(botEdgeCheckDelayMs(-9, () => 1) <= 3600 && botEdgeCheckDelayMs(9, () => 0) >= 900);
  assert.ok(botEmptyTapChance(2.5) < botEmptyTapChance(-2.5));
});

test('Reveal votes stay inside the budget and the per-perk cap', () => {
  const picks = planBotVotes({}, { round: 2, elapsed: 9000, budget: 3, perPerk: 2, perks: ['A', 'B'] }, seq(0, 0.99));
  assert.equal(picks.length, 3);
  assert.ok(picks.filter((p: string) => p === 'A').length <= 2 && picks.filter((p: string) => p === 'B').length <= 2);
  const same = planBotVotes({}, { round: 2, elapsed: 9000, budget: 3, perPerk: 2, perks: ['A'] }, () => 0);
  assert.deepEqual(same, ['A', 'A'], 'one perk: stops at the cap');
  assert.deepEqual(planBotVotes({}, { round: 2, elapsed: 100, budget: 3, perPerk: 2, perks: ['A'] }, () => 0), [], 'waits a moment first');
});

test('on a real room the bots pay for what they buy, and a broke bot buys nothing', () => {
  const rich = bot('rich', 500, 0), broke = bot('broke', 0, 0);
  const r = room([seat('h', 400), seat('h2', 300), rich, broke]);
  // Bombs are falling toward both bots.
  r.bombs = [
    { id: 'x1', throwerId: 'h', targetId: 'rich', source: 'shop', returned: false, spawnedAt: NOW, landAt: NOW + 3000, x0: 0.5, vx: 0 },
    { id: 'x2', throwerId: 'h', targetId: 'broke', source: 'shop', returned: false, spawnedAt: NOW, landAt: NOW + 3000, x0: 0.5, vx: 0 },
  ];
  const fx: Array<() => Promise<unknown>> = [];
  const roll = seq(0.99, 0.99, 0); // no spin or bomb in the plan; shield roll succeeds
  for (let i = 0; i < 6; i++) tickBotsHuman(r, fx, NOW, roll);
  assert.equal(broke.score, 0, 'a broke bot spends nothing');
  assert.ok(!broke.shield);
  assert.ok(rich.shield, 'the rich bot shields against the bomb');
  assert.ok(rich.score < 500, 'and pays for it');
});

test('the same vote rule applies to bots and humans: only in the Reveal', () => {
  const b = bot('b', 100);
  const r = room([seat('h', 400), seat('h2', 200), b]);
  assert.equal(castVote(r, 'b', 'MICRO_STEAL', 1), false, 'no votes during the question');
  r.phase = 'reveal';
  assert.equal(castVote(r, 'b', 'NOT_A_PERK', 1), false);
});

test('hexes slow bots down like people: heavy cursor +2.0-3.5 s, inverted +1.5-2.5 s, ink +0.8-1.5 s, each once per card', () => {
  const now = NOW;
  const heavy: Seat = { cursorHex: { type: 'HEAVY_CURSOR', until: now + 9000 } };
  const d1 = applyBotHexes(heavy, 3, now, () => 0);
  assert.equal(d1, 2000);
  assert.equal(applyBotHexes(heavy, 3, now + 100, () => 0), 2000, 'once per card');
  assert.equal(applyBotHexes({ cursorHex: { type: 'HEAVY_CURSOR', until: now + 9000 } }, 3, now, () => 0.999) <= 3500, true);
  const inv: Seat = { cursorHex: { type: 'INVERTED_CONTROLS', until: now + 9000 } };
  assert.equal(applyBotHexes(inv, 3, now, () => 0), 1500);
  assert.ok(inv.botSwapMiss >= 0.25 && inv.botSwapMiss <= 0.35);
  const inked: Seat = { inkUntil: now + 4000 };
  assert.equal(applyBotHexes(inked, 3, now, () => 0), 800);
  assert.equal(applyBotHexes({}, 3, now), 0, 'no hex: no delay');
  assert.equal(applyBotHexes(heavy, 4, now + 20000, () => 0), 0, 'a new card starts clean (the hex has run out)');
});

test('a hexed bot answers later, may tap a flipped row, and catches bombs worse', () => {
  const b: Seat = bot('b', 100, 0, { botAvgDelayMs: 3000, botAccuracy: 1, cursorHex: { type: 'INVERTED_CONTROLS', until: NOW + 20_000 } });
  const r: any = { phase: 'question', reading: false, baseDeadline: NOW + 20_000 - 3500, round: 2, players: new Map([['b', b]]) };
  tickBotsQuestion(r, NOW, () => 1, () => 0); // elapsed 3.5 s: a calm bot would answer now
  assert.equal(b.choice, null, 'still hesitating');
  tickBotsQuestion(r, NOW + 2000, () => 1, () => 0); // swap-miss roll 0 < 0.25: taps the wrong row
  assert.notEqual(b.choice, null);
  assert.notEqual(b.choice, 1, 'tapped a flipped row');
  assert.equal(botCatchPenalty({ cursorHex: { type: 'HEAVY_CURSOR', until: NOW + 1 } }, NOW), 0.2);
  assert.equal(botCatchPenalty({ inkUntil: NOW + 1 }, NOW), 0.1);
  assert.equal(botCatchPenalty({}, NOW), 0);
});
