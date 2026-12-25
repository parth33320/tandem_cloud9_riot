import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BELL_TIERS,
  INK_DURATION_MS,
  MAX_GLOBAL_TIER_MULTIPLIER,
  OUTLIER_STRONG_WHIFF_RATE,
  LANTERN_BLACKOUT_RESET,
  TIER_CONFIG,
  computeLobbyBellCurve,
  computeSpeedMultiplier,
  computeV2CardScore,
  resolveMicroScoreSteal,
  settleRoundEconomy,
  resolveBombWave,
  resolveCursorHex,
  resolveTimeSkip,
  getSpinAllTargets,
  buildRandomSpinFate,
  resolvePredatoryLender,
  computeMugshotStateCode,
  applyHorrorEvent,
  triggerStage2Breakdown,
} from '../src/server/room-logic.js';

test('v2 Invariant 1: Zero division & tied lobby assigns Average without NaN/Infinity', () => {
  const players = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, score: 0 }));
  const bc = computeLobbyBellCurve(players);
  assert.equal(bc.stdDev, 0);
  assert.equal(bc.spread, 0);
  assert.equal(bc.spreadFactor, 1.0);
  for (const p of players) {
    const info = bc.byId[p.id];
    assert.equal(info.tier, BELL_TIERS.AVERAGE);
    assert.equal(info.zScore, 0);
    assert.equal(info.ratio, 1.0);
    assert.ok(Number.isFinite(info.maxTierMultiplier));
  }
  // Outlier Strong whiff rate softened to 55%
  assert.equal(TIER_CONFIG[BELL_TIERS.OUTLIER_STRONG].whiffRate, OUTLIER_STRONG_WHIFF_RATE);
  assert.equal(OUTLIER_STRONG_WHIFF_RATE, 0.55);
});

test('v2 Invariant 2: No mid-match elimination even after 3 blackouts and negative score', () => {
  const player = {
    id: 'maya',
    role: 'player',
    score: -200,
    hasHorrorVow: true,
    lanternPct: 10,
    activePeekSide: 'left',
  };
  for (let i = 0; i < 3; i++) {
    player.lanternPct = 10;
    const res = applyHorrorEvent(player, { phase: 'question', event: 'WRONG_ANSWER', now: 1000 + i * 5000 });
    assert.equal(res.blackoutTriggered, true);
    assert.equal(player.lanternPct, LANTERN_BLACKOUT_RESET);
  }
  // Still counted in mean/stdDev across 10 cards
  const bc = computeLobbyBellCurve([
    player,
    { id: 'leader', role: 'player', score: 800 },
    { id: 'mid', role: 'player', score: 300 },
  ]);
  assert.ok(Number.isFinite(bc.mean));
  assert.ok(Number.isFinite(bc.stdDev));
  assert.ok(bc.byId.maya);
});

test('v2 Invariant 3: Anti-sandbagging cap clamps maxTierMultiplier at 3.5x even at spread=1200', () => {
  const players = [
    { id: 'p0', score: 0 },
    ...Array.from({ length: 8 }, (_, i) => ({ id: `m${i}`, score: 600 })),
    { id: 'top', score: 1200 },
  ];
  const bc = computeLobbyBellCurve(players);
  assert.equal(bc.spreadFactor, 2.0);
  for (const info of Object.values(bc.byId)) {
    assert.ok(info.maxTierMultiplier <= MAX_GLOBAL_TIER_MULTIPLIER);
  }
  assert.equal(bc.byId.p0.maxTierMultiplier, 3.5);
});

test('v2 Invariant 4: Horror Vow is flat additive +0.4x (3.5 + 0.4 = 3.9, not 4.9)', () => {
  const res = computeV2CardScore({
    baseAndCluePoints: 100,
    streakBonus: 0,
    liveTierMultiplier: 3.5,
    speedMult: 1.0,
    hasHorrorVow: true,
    horrorBonusCanceled: false,
    answeredRight: true,
  });
  assert.equal(res.totalMult, 3.9);
  assert.equal(res.stealablePoints, 390);
});

test('v2 Invariant 5: Clean-Knowledge Bonus (+40 / +80 Vow 2) is unstealable by Micro-Steal & Short Bets', () => {
  const recallBase = computeV2CardScore({
    isRecallCard: true,
    hasVow2Active: false,
    answeredRight: true,
  });
  const recallVow2 = computeV2CardScore({
    isRecallCard: true,
    hasVow2Active: true,
    answeredRight: true,
  });
  assert.equal(recallBase.cleanBonus, 40);
  assert.equal(recallVow2.cleanBonus, 80);

  // Micro-Steal cannot touch cleanKnowledgeTotal
  const victim = { id: 'v', score: 80, cleanKnowledgeTotal: 80, choice: null };
  const thief = { id: 't', score: 10, cleanKnowledgeTotal: 0, choice: null };
  const bc = computeLobbyBellCurve([victim, thief]);
  const stealRes = resolveMicroScoreSteal({ players: [victim, thief], thiefId: 't', bellCurve: bc });
  assert.equal(stealRes.stolen, 0);

  // Short Bet cannot drain below cleanKnowledgeTotal
  const playersMap = {
    v: { id: 'v', score: 80, cleanKnowledgeTotal: 80 },
    b: { id: 'b', score: 100, cleanKnowledgeTotal: 0 },
  };
  settleRoundEconomy({
    players: playersMap,
    roundEarningsById: {},
    correctById: { v: false, b: true },
    shortBets: [{ bettorId: 'b', targetId: 'v', stake: 20, targetPreRoundScore: 80 }],
    bellCurve: bc,
  });
  assert.equal(playersMap.v.score, 80);
});

test('v2 Invariant 6: Card 10 pierces Level 1 Shield (4s click-through ink), Level 2 Immunity blocks', () => {
  assert.equal(INK_DURATION_MS, 4000);
  const bomb = { id: 'b1', throwerId: 't', lanePct: 50, bounceCount: 0, fallSec: 2.0 };
  const p1 = { id: 'p1', choice: null, hasShield: true, level2ImmunityActive: false };
  const bc = computeLobbyBellCurve([p1, { id: 't', score: 200 }]);

  const resL1 = resolveBombWave({
    bomb,
    players: [p1],
    bellCurve: bc,
    paddlePositions: { p1: 0 }, // miss paddle
    isCard10: true,
    now: 1000,
  });
  assert.equal(resL1.outcome, 'HIT_CARDS');
  assert.deepEqual(resL1.inkedIds, ['p1']);
  assert.equal(resL1.inkUntil, 1000 + 4000);

  const p2 = { id: 'p2', choice: null, hasShield: false, level2ImmunityActive: true };
  const resL2 = resolveBombWave({
    bomb,
    players: [p2],
    bellCurve: computeLobbyBellCurve([p2, { id: 't', score: 200 }]),
    paddlePositions: { p2: 0 },
    isCard10: true,
    now: 1000,
  });
  assert.equal(resL2.outcome, 'SHIELD_BLOCK');
});

test('v2 Invariant 7: Hex Cooldown protects Player A on Card 3 and Card 4, targeting Player B', () => {
  const actor = { id: 'actor', score: 100, choice: null };
  const a = { id: 'A', score: 500, choice: null, hexCooldownCard: -1 };
  const b = { id: 'B', score: 300, choice: null, hexCooldownCard: -1 };

  const hit1 = resolveCursorHex({ players: [actor, a, b], actorId: 'actor', hexType: 'HEAVY_CURSOR', cardIndex: 2, now: 1000 });
  assert.equal(hit1.targetId, 'A');
  assert.equal(hit1.hexCooldownCard, 3); // protected through cardIndex 3 (Card 4)
  a.hexCooldownCard = hit1.hexCooldownCard;

  const hit2 = resolveCursorHex({ players: [actor, a, b], actorId: 'actor', hexType: 'INVERTED_CONTROLS', cardIndex: 3, now: 6000 });
  assert.equal(hit2.targetId, 'B');
});

test('v2 Invariant 8: Stolen overtime gives speedMult === 1.0', () => {
  const speed = computeSpeedMultiplier({
    baseDeadline: 20000,
    answeredAt: 22000,
    roundMs: 20000,
    spreadFactor: 2.0,
  });
  assert.equal(speed, 1.0);
});

test('v2 Invariant 9: Reveal Phase completely freezes Horror drain, peeks, and jumpscares', () => {
  const p = { id: 'paul', hasHorrorVow: true, lanternPct: 5, activePeekSide: 'left' };
  const res = applyHorrorEvent(p, { phase: 'reveal', event: 'HESITATION_TICK', deltaMs: 10000 });
  assert.equal(res.paused, true);
  assert.equal(p.lanternPct, 5);
  assert.equal(p.activePeekSide, 'none');
  assert.equal(res.blackoutTriggered, false);
});

test('v2 Invariant 10: Edge Check math (+15% & silenceUntil on valid tap, -5% on empty tap)', () => {
  const p = { id: 'sam', hasHorrorVow: true, lanternPct: 50, activePeekSide: 'left', silenceUntil: 0 };
  const valid = applyHorrorEvent(p, { phase: 'question', event: 'VALID_EDGE_TAP', now: 10000 });
  assert.equal(valid.lanternPct, 65);
  assert.ok(valid.silenceUntil > 10000);
  assert.equal(p.activePeekSide, 'none');

  const empty = applyHorrorEvent(p, { phase: 'question', event: 'EMPTY_EDGE_TAP', now: 12000 });
  assert.equal(empty.lanternPct, 60);
});

test('v2 Invariant 11: Vow 3 Stage 2 Breakdown resets multiplier to 1.0x and breaks slot for 2 rounds', () => {
  const p = { id: 'jay', hasVow3AllIn: true, hasHorrorVow: true, roundMultiplier: 3.0, activePerk: 'SWAP' };
  const res = triggerStage2Breakdown(p, 5000);
  assert.equal(res.triggered, true);
  assert.equal(res.vow3Reset, true);
  assert.equal(p.roundMultiplier, 1.0);
  assert.equal(p.breakdownRoundsLeft, 2);
  assert.equal(p.activePerk, null);
  assert.equal(res.jumpscare, true);
  assert.equal(p.mugshotState, 4);
});

test('v2 Invariant 12: Bomb wave priority — HIT_CARDS beats PADDLE_PARRY', () => {
  const bomb = { id: 'b2', throwerId: 't', lanePct: 50, bounceCount: 0, fallSec: 2.0 };
  const a = { id: 'A', score: 200, choice: null, hasShield: false };
  const b = { id: 'B', score: 100, choice: null, hasShield: false };
  const bc = computeLobbyBellCurve([a, b, { id: 't', score: 300 }]);
  const res = resolveBombWave({
    bomb,
    players: [a, b],
    bellCurve: bc,
    paddlePositions: { A: 0, B: 50 }, // A misses, B parries
    now: 2000,
  });
  assert.equal(res.outcome, 'HIT_CARDS');
  assert.deepEqual(res.inkedIds, ['A']);
  assert.equal(res.reboundBomb, null);
});

test('v2 Extras: SPIN_ALL, RANDOM_SPIN_FATE, PREDATORY_LENDER, resolveTimeSkip, and mugshotState codes', () => {
  const players = [
    { id: 'actor', role: 'player', score: 200, choice: null },
    { id: 'r1', role: 'player', score: 150, choice: null },
    { id: 'r2', role: 'player', score: 120, choice: 1 }, // already answered
  ];
  assert.deepEqual(getSpinAllTargets(players, 'actor').map((p) => p.id), ['r1']);

  const fate = buildRandomSpinFate('actor', 'MICRO_STEAL', players, () => 0.5);
  assert.equal(fate.perk, 'MICRO_STEAL');
  assert.ok(fate.targets.r1 >= 1 && fate.targets.r1 <= 4);

  const zeroLender = resolvePredatoryLender({ players: [{ id: 'actor', score: 0 }, { id: 'r1', score: 100 }], lenderId: 'actor', spread: 100 });
  assert.equal(zeroLender.applied, false);

  const okLender = resolvePredatoryLender({ players: [{ id: 'actor', score: 200 }, { id: 'r1', score: 100 }], lenderId: 'actor', spread: 300 });
  assert.equal(okLender.applied, true);
  assert.equal(okLender.principal, 75);

  const p10 = { score: 100 };
  const skipRes = resolveTimeSkip(p10, { isCard10: true });
  assert.equal(skipRes.refundedOnCard10, true);
  assert.equal(p10.score, 220);

  assert.equal(computeMugshotStateCode({ activePeekSide: 'left' }), 1);
  assert.equal(computeMugshotStateCode({ activePeekSide: 'right' }), 2);
  assert.equal(computeMugshotStateCode({ lanternPct: 20 }), 3);
  assert.equal(computeMugshotStateCode({ hitOrBlackout: true }), 4);
  assert.equal(computeMugshotStateCode({}), 0);
});
