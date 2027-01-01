import test from 'node:test';
import assert from 'node:assert/strict';
import { DIRECTOR_LIMITS, chaosGuarded, evaluateDirective, evaluateGameDirector, isTrailingSeat, noteChaosHit, settleChaosStreaks } from '../src/server/bot-ai.js';
import { getPlayerItemCost, getRoomBellCurve, knowledgeMultFor, launchBomb, payBounty, resolveBombs, trimmedDeadline, directorView } from '../src/server/rooms.ts';
import {
  DIRECTOR_GUARDRAILS, DIRECTOR_TUNING_DEFAULTS, classifyArchetype, computeArchetypeMatchup, configureTelemetryDao,
  listPendingExperiments, planArchetypeTuning, proposeArchetypeTuning, recordMatchLog, type MatchSummaryJson, type PlayerMatchSummary,
} from '../src/server/db/telemetry-dao.ts';
// The Game Director balances reading (macro) against chaos (aggro) with counterplay, never silent score changes.
type Seat = Record<string, any>;
const seat = (id: string, score: number, over: Seat = {}): Seat => ({ id, name: id, role: 'player', dir: 'zh2ja', lang: null, score, choice: null, hints: [], online: true, socketId: `s-${id}`, isBot: false, ...over });
const NOW = 1_700_000_000_000;
function room(seats: Seat[], over: Seat = {}): any {
  return { code: 'BAL', phase: 'question', round: 5, total: 10, reading: false, players: new Map(seats.map((s) => [s.id, s])), bombs: [], rings: {}, stickyLockOn: {}, shortBets: [], matchLedger: [], horrorMode: false, ...over };
}
const macroLead = () => [
  seat('lead', 900, { correct: 5, stats: { macroPts: 880, aggroPts: 20, shields: 3 } }),
  seat('b', 360, { correct: 3, stats: { macroPts: 300, aggroPts: 60 } }),
  seat('c', 320), seat('d', 300), seat('e', 120),
];
const aggroLead = () => [
  seat('lead', 900, { correct: 2, itemsUsed: 2, stats: { macroPts: 450, aggroPts: 450 } }),
  seat('b', 360, { correct: 4 }), seat('c', 320), seat('d', 300), seat('e', 120),
];
const close = () => [seat('lead', 410, { correct: 5, stats: { macroPts: 410, shields: 4 } }), seat('b', 400), seat('c', 395), seat('d', 380), seat('e', 360)];
const STREAK = { id: 'lead', n: 4 };

test('the directive switches between neutral, anti_macro and anti_aggro from the split economy and the lead margin', () => {
  const m = evaluateDirective(macroLead(), STREAK, { round: 5 });
  assert.equal(m.mode, 'anti_macro');
  assert.equal(m.steerRelation, 'false', 'a reading leader gets False Friend traps');
  assert.equal(m.leaderBountyActive, true);
  assert.ok(m.bountyPts >= DIRECTOR_LIMITS.bountyBase && m.bountyPts <= DIRECTOR_LIMITS.bountyBase * DIRECTOR_LIMITS.bountyMultMax);
  assert.ok(m.bombDiscountMult < 1 && m.bombDiscountMult >= DIRECTOR_LIMITS.bombDiscountMin);
  assert.ok(m.shieldTaxMult > 1 && m.shieldTaxMult <= DIRECTOR_LIMITS.shieldTaxMax);
  assert.ok(m.clockTrimMs > 0 && m.clockTrimMs <= DIRECTOR_LIMITS.clockTrimMaxMs);
  assert.equal(m.trailingWhiffMult, DIRECTOR_LIMITS.trailingWhiffMult);
  assert.equal(m.trailingVoteWeight, DIRECTOR_LIMITS.trailingVoteWeight);
  assert.equal(m.killerTargetsLeader, true);
  assert.equal(m.knowledgeBonusMult, 1);

  const a = evaluateDirective(aggroLead(), STREAK, { round: 5 });
  assert.equal(a.mode, 'anti_aggro');
  assert.equal(a.steerRelation, 'true', 'a chaos leader gets clean True Friend cards');
  assert.ok(a.knowledgeBonusMult > 1 && a.knowledgeBonusMult <= DIRECTOR_LIMITS.knowledgeBonusMax);
  assert.equal(a.leaderBountyActive, false, 'no bounty that would reward more chaos');
  assert.equal(a.bombDiscountMult, 1);

  const n = evaluateDirective(close(), { id: 'lead', n: 1 }, { round: 5 });
  assert.equal(n.mode, 'neutral');
  assert.equal(n.shieldTaxMult, 1, 'a close match is never taxed');
  assert.equal(n.clockTrimMs, 0);
  assert.equal(n.leaderBountyActive, false);
  assert.equal(n.knowledgeBonusMult, 1);

  // a chaotic table without a runaway gets the stabilising knowledge card only (no taxes)
  const chaos = close().map((s) => ({ ...s, itemsUsed: 5, stats: { macroPts: 100, aggroPts: 100 } }));
  const c = evaluateDirective(chaos, null, { round: 5 });
  assert.equal(c.mode, 'anti_aggro');
  assert.equal(c.knowledgeBonusMult, 1.5);
  assert.equal(c.shieldTaxMult, 1);
  assert.equal(evaluateDirective(macroLead(), STREAK, { round: 5, daily: true }).mode, 'neutral', 'never in a Daily');
});

test('a big score gap over second place is needed: pressure alone does not switch the levers on', () => {
  const seats = [seat('lead', 700, { stats: { macroPts: 700 } }), seat('b', 640), seat('c', 100), seat('d', 90), seat('e', 80)];
  const d = evaluateDirective(seats, STREAK, { round: 5 });
  assert.ok(d.pressure >= DIRECTOR_LIMITS.runawayPressure, `pressure ${d.pressure}`);
  assert.ok(d.leadMargin < DIRECTOR_LIMITS.leadMarginMin);
  assert.equal(d.mode, 'neutral');
  assert.equal(d.shieldTaxMult, 1);
});

test('evaluateGameDirector stores the directive, steers the next card and aims the Killer Bot at #1 under anti_macro', () => {
  const r = room(macroLead(), { leadStreak: STREAK, seenIds: [], queue: {}, killer: { active: true, huntedId: 'd', score: 250 } });
  const pool = [{ id: 1, relation: 'true' }, { id: 2, relation: 'false' }];
  const d = evaluateGameDirector(r, pool, () => 0);
  assert.equal(r.director, d);
  assert.equal(r.queue['6'].relation, 'false');
  assert.equal(r.killer.huntedId, 'lead');
  const r2 = room(aggroLead(), { leadStreak: STREAK, seenIds: [], queue: {} });
  evaluateGameDirector(r2, pool, () => 0);
  assert.equal(r2.queue['6'].relation, 'true');
});

test('getPlayerItemCost: a turtling runaway leader pays the bounded shield tax, rivals get a bounded discount on bombs at #1 only', () => {
  const r = room(macroLead(), { leadStreak: STREAK });
  evaluateGameDirector(r, []);
  const base = (id: string, price: number) => Math.max(1, Math.round(price * (getRoomBellCurve(r)!.byId[id]!.shopPriceFactor ?? 1)));
  const leaderShield = getPlayerItemCost(r, 'lead', 20);
  assert.ok(leaderShield > base('lead', 20), `taxed ${leaderShield} vs ${base('lead', 20)}`);
  assert.ok(leaderShield <= Math.round(base('lead', 20) * DIRECTOR_LIMITS.shieldTaxMax) + 1, 'never over the tax ceiling');
  assert.equal(getPlayerItemCost(r, 'c', 20), base('c', 20), 'nobody else is taxed');
  const atLeader = getPlayerItemCost(r, 'c', 40, 'lead'), atOther = getPlayerItemCost(r, 'c', 40, 'd');
  assert.ok(atLeader < atOther, `bomb at #1 ${atLeader} vs ${atOther}`);
  assert.ok(atLeader >= Math.floor(atOther * DIRECTOR_LIMITS.bombDiscountMin), 'never over 30 percent off');
  assert.equal(getPlayerItemCost(r, 'lead', 40, 'c'), base('lead', 40), 'the leader gets no discount');
  assert.equal(getRoomBellCurve(r)!.byId['lead']!.shieldPriceMult, r.director.shieldTaxMult, 'the client is told the real shield price');
  const calm = room(close(), { leadStreak: { id: 'lead', n: 1 } });
  evaluateGameDirector(calm, []);
  const f = getRoomBellCurve(calm)!.byId['lead']!.shopPriceFactor ?? 1;
  assert.equal(getPlayerItemCost(calm, 'lead', 20), Math.max(1, Math.round(20 * f)), 'a close match keeps the normal price');
});

test('the runaway leader clock trim is bounded and never cuts below 80 percent of the clock', () => {
  const start = NOW, full = start + 20000;
  assert.equal(trimmedDeadline(full, start, 1500), full - 1500);
  assert.equal(trimmedDeadline(full, start, 99999), full - DIRECTOR_LIMITS.clockTrimMaxMs);
  assert.equal(trimmedDeadline(start + 17000, start, 2500), start + 16000, 'floor at 80 percent');
  assert.equal(trimmedDeadline(start + 12000, start, 2500), start + 12000, 'a clock already shorter (Time Steal) is not cut more');
});

test('a bomb or steal that lands on #1 pays a visible bounty, once per card, on top of the leader steal', () => {
  const r = room(macroLead(), { leadStreak: STREAK });
  evaluateGameDirector(r, []);
  const c = r.players.get('c'), before = c.score;
  const b1 = launchBomb(r, NOW, { throwerId: 'c', targetId: 'lead', source: 'shop' })!;
  const fx: Array<() => Promise<unknown>> = [];
  resolveBombs(r, fx, b1.landAt + 1);
  const bountyRows = r.matchLedger.filter((l: any) => l.playerId === 'c' && /Bounty/.test(l.label));
  assert.equal(bountyRows.length, 1);
  assert.equal(bountyRows[0].delta, r.director.bountyPts);
  assert.ok(c.score - before >= r.director.bountyPts, 'bounty plus the leader steal');
  assert.ok(c.stats.aggroPts >= r.director.bountyPts, 'bounty counts as aggro points');
  assert.equal(payBounty(r, fx, c, r.players.get('lead'), 'again'), 0);
  assert.equal(r.matchLedger.filter((l: any) => l.playerId === 'c' && /Bounty/.test(l.label)).length, 1, 'one bounty per seat per card');
  assert.deepEqual(directorView(r), { mode: 'anti_macro', leaderId: 'lead', bounty: r.director.bountyPts, knowledgeMult: 1, bombAtLeaderMult: r.director.bombDiscountMult });
});

test('anti-cheese: three chaos hits on consecutive cards give a short guard, a softer shield and then bombs fizzle', () => {
  const seats = [seat('smart', 300), seat('x', 280), seat('y', 260)];
  const r = room(seats);
  const smart = r.players.get('smart'), x = r.players.get('x');
  assert.equal(noteChaosHit(smart, x, 3, NOW), false);
  settleChaosStreaks([...r.players.values()], 3);
  assert.equal(noteChaosHit(smart, x, 4, NOW), false);
  settleChaosStreaks([...r.players.values()], 4);
  r.round = 5;
  assert.equal(noteChaosHit(smart, x, 5, NOW), true, 'third hit in a row switches the guard on');
  assert.equal(chaosGuarded(smart, NOW + 1000), true);
  assert.equal(chaosGuarded(smart, NOW + DIRECTOR_LIMITS.chaosGuardMs + 1), false, 'the guard is brief');
  assert.equal(smart.scoutBoostUntilRound, 6, 'more Disarm and Peek for this card and the next');
  assert.equal(x.stats.hitsLanded, 3);
  const f = getRoomBellCurve(r)!.byId['smart']!.shopPriceFactor ?? 1;
  assert.equal(getPlayerItemCost(r, 'smart', 20), Math.max(1, Math.round(20 * f * DIRECTOR_LIMITS.chaosShieldSoftMult)), 'softer shield');
  const bomb = launchBomb(r, NOW, { throwerId: 'x', targetId: 'smart', source: 'shop' })!;
  resolveBombs(r, [], Math.min(bomb.landAt + 1, NOW + DIRECTOR_LIMITS.chaosGuardMs - 1));
  assert.ok(!(smart.inkUntil > 0), 'a guarded seat is not inked');
  // a card without a hit starts the count again
  const other = r.players.get('y');
  noteChaosHit(other, x, 5, NOW); noteChaosHit(other, x, 5, NOW);
  settleChaosStreaks([...r.players.values()], 6);
  assert.equal(other.stats.hitStreak, 0);
});

test('the knowledge card multiplies right answers (bounded) but never on top of the Card 10 double', () => {
  const r = room(aggroLead(), { leadStreak: STREAK });
  evaluateGameDirector(r, []);
  assert.ok(knowledgeMultFor(r) > 1 && knowledgeMultFor(r) <= DIRECTOR_LIMITS.knowledgeBonusMax);
  assert.equal(knowledgeMultFor({ ...r, round: 10, total: 10 }), 1);
  assert.equal(knowledgeMultFor({ ...r, director: { knowledgeBonusMult: 9 } }), DIRECTOR_LIMITS.knowledgeBonusMax, 'clamped');
  assert.equal(directorView(r)!.knowledgeMult, knowledgeMultFor(r));
  assert.equal(isTrailingSeat([...r.players.values()], 'e'), true);
  assert.equal(isTrailingSeat([...r.players.values()], 'b'), false);
});

const summary = (over: Partial<PlayerMatchSummary>): PlayerMatchSummary => ({ id: 'x', finalScore: 0, bombsBought: 0, bombsBounced: 0, shieldsBought: 0, avgAnswerMs: null, perksTriggered: [], cardsPlayed: 10, ...over });
test('archetype classification from real game counters', () => {
  assert.equal(classifyArchetype(summary({ macroPts: 900, aggroPts: 20, correctAnswers: 8, spinsMade: 2 })), 'macro');
  assert.equal(classifyArchetype(summary({ macroPts: 400, aggroPts: 300, correctAnswers: 4 })), 'aggro');
  assert.equal(classifyArchetype(summary({ macroPts: 300, aggroPts: 0, correctAnswers: 4, bombsBought: 8, spinsMade: 10 })), 'aggro', 'heavy chaos play with weak reading');
  assert.equal(classifyArchetype(summary({ macroPts: 600, aggroPts: 150, correctAnswers: 7, spinsMade: 6 })), 'hybrid');
});

const match = (winner: 'm' | 'a'): { winner_id: string; summary_json: MatchSummaryJson } => ({
  winner_id: winner,
  summary_json: { perCardScores: [], leaderboard: [], players: [summary({ id: 'm', archetype: 'macro' }), summary({ id: 'a', archetype: 'aggro' }), summary({ id: 'h', archetype: 'hybrid' })] },
});
test('macro vs aggro win rates over a rolling window, and clamped tuning proposals past 55 percent', () => {
  const lopsided = [...Array(70).fill(0).map(() => match('m')), ...Array(40).fill(0).map(() => match('a'))];
  const m = computeArchetypeMatchup(lopsided);
  assert.equal(m.matchups, 110);
  assert.equal(m.macro_wins, 70);
  assert.equal(m.macro_win_rate, Number((70 / 110).toFixed(4)));
  assert.equal(m.sample_sufficient, true);
  const plans = planArchetypeTuning(m);
  assert.deepEqual(plans.map((p) => p.param_name).sort(), ['bounty_multiplier', 'shield_tax_max']);
  for (const p of plans) {
    const c = DIRECTOR_GUARDRAILS.clamps[p.param_name]!;
    assert.ok((p.proposed_value as number) >= c.min && (p.proposed_value as number) <= c.max);
    assert.equal(p.min_clamp, c.min); assert.equal(p.max_clamp, c.max);
  }
  // aggro too strong: bigger knowledge card, earlier guard; at a clamp nothing more is proposed
  const flipped = computeArchetypeMatchup([...Array(40).fill(0).map(() => match('m')), ...Array(70).fill(0).map(() => match('a'))]);
  assert.deepEqual(planArchetypeTuning(flipped).map((p) => p.param_name).sort(), ['chaos_protection_threshold', 'knowledge_bonus_mult']);
  assert.deepEqual(planArchetypeTuning(flipped, { ...DIRECTOR_TUNING_DEFAULTS, knowledge_bonus_mult: 3, chaos_protection_threshold: 2 }), []);
  // balanced, or too few matches: nothing
  assert.deepEqual(planArchetypeTuning(computeArchetypeMatchup([...Array(55).fill(0).map(() => match('m')), ...Array(55).fill(0).map(() => match('a'))])), []);
  assert.equal(computeArchetypeMatchup(lopsided.slice(0, 20)).sample_sufficient, false);
  assert.deepEqual(planArchetypeTuning(computeArchetypeMatchup(lopsided.slice(0, 20))), []);
});

test('proposals are filed as pending experiments (never applied), and the live limits sit inside the guardrail clamps', async () => {
  configureTelemetryDao({ executor: null, resetMemory: true });
  const saved = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    for (let i = 0; i < 70; i++) await recordMatchLog({ room_code: 'T', mode: 'live', player_count: 3, winner_id: 'm', rules_version: 'v', summary_json: match('m').summary_json });
    for (let i = 0; i < 40; i++) await recordMatchLog({ room_code: 'T', mode: 'live', player_count: 3, winner_id: 'a', rules_version: 'v', summary_json: match('a').summary_json });
    const made = await proposeArchetypeTuning(200);
    assert.equal(made.length, 2);
    assert.ok(made.every((e) => e.status === 'pending'));
    assert.equal((await listPendingExperiments()).length, 2);
  } finally {
    if (saved !== undefined) process.env.DATABASE_URL = saved;
    configureTelemetryDao({ resetMemory: true });
  }
  assert.equal(DIRECTOR_TUNING_DEFAULTS.shield_tax_max, DIRECTOR_LIMITS.shieldTaxMax);
  assert.equal(DIRECTOR_TUNING_DEFAULTS.bounty_multiplier, DIRECTOR_LIMITS.bountyMultMax);
  assert.equal(DIRECTOR_TUNING_DEFAULTS.chaos_protection_threshold, DIRECTOR_LIMITS.chaosProtectionThreshold);
  assert.equal(DIRECTOR_TUNING_DEFAULTS.knowledge_bonus_mult, DIRECTOR_LIMITS.knowledgeBonusMax);
  assert.equal(DIRECTOR_TUNING_DEFAULTS.bomb_discount_min, DIRECTOR_LIMITS.bombDiscountMin);
  for (const [k, v] of Object.entries(DIRECTOR_TUNING_DEFAULTS)) {
    const c = DIRECTOR_GUARDRAILS.clamps[k]!;
    assert.ok(v >= c.min && v <= c.max, `${k}=${v} inside ${c.min}..${c.max}`);
  }
});
