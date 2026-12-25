import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BELL_TIERS,
  computeLobbyBellCurve,
  getScaledShopPrice,
  computeSpeedMultiplier,
  computeBellCurveCardPoints,
} from '../src/server/room-logic.js';

test('computeLobbyBellCurve puts tied players in Average with z = 0', () => {
  const res = computeLobbyBellCurve([
    { id: 'p1', score: 200 },
    { id: 'p2', score: 200 },
    { id: 'p3', score: 200 },
  ]);
  assert.equal(res.stdDev, 0);
  assert.equal(res.spreadFactor, 1.0);
  assert.equal(res.byId.p1.tier, BELL_TIERS.AVERAGE);
  assert.equal(res.byId.p1.zScore, 0);
  assert.equal(res.byId.p1.maxTierMultiplier, 2.0);
});

test('computeLobbyBellCurve classifies multi-player outliers and scales prices & paddle width', () => {
  const players = [
    { id: 'trailer', score: 0 },
    { id: 'mid1', score: 500 },
    { id: 'mid2', score: 500 },
    { id: 'mid3', score: 500 },
    { id: 'mid4', score: 500 },
    { id: 'mid5', score: 500 },
    { id: 'leader', score: 900 },
  ];
  const res = computeLobbyBellCurve(players);

  assert.equal(res.byId.trailer.tier, BELL_TIERS.OUTLIER_WEAK);
  assert.equal(res.byId.leader.tier, BELL_TIERS.OUTLIER_STRONG);
  assert.equal(res.byId.leader.maxTierMultiplier, 1.0);
  assert.equal(res.byId.leader.stealWeight, 0);
  assert.equal(res.byId.trailer.paddleWidthPct, 34);
  assert.equal(res.byId.leader.paddleWidthPct, 14);

  // Shop price scaling on 40-pt Ink Bomb
  assert.equal(getScaledShopPrice(40, res.byId.trailer), 4);   // 0.10x
  assert.equal(getScaledShopPrice(40, res.byId.leader), 52);   // 1.30x
});

test('2-player duel uses ratio cutoffs (<0.25, <0.45, <0.70, <1.0, 1.0)', () => {
  const duel = computeLobbyBellCurve([
    { id: 'underdog', score: 100 },
    { id: 'champ', score: 600 },
  ]);
  assert.equal(duel.byId.underdog.ratio, 0);
  assert.equal(duel.byId.underdog.tier, BELL_TIERS.OUTLIER_WEAK);
  assert.equal(duel.byId.champ.ratio, 1.0);
  assert.equal(duel.byId.champ.tier, BELL_TIERS.OUTLIER_STRONG);
});

test('computeSpeedMultiplier grants 0 bonus in overtime and scales by spreadFactor in base 20s', () => {
  const instant = computeSpeedMultiplier({
    baseDeadline: 30000,
    answeredAt: 10000,
    roundMs: 20000,
    spreadFactor: 2.0,
  });
  assert.equal(instant, 1.5); // 1.0 + 0.25 * 2.0 * 1.0

  const overtime = computeSpeedMultiplier({
    baseDeadline: 30000,
    answeredAt: 32500,
    roundMs: 20000,
    spreadFactor: 2.0,
  });
  assert.equal(overtime, 1.0);
});

test('computeBellCurveCardPoints applies Card 10 2x, tier multiplier, and speedMult', () => {
  const pts = computeBellCurveCardPoints({
    baseAndCluePoints: 100,
    streakBonus: 40,
    isCard10: true,
    liveTierMultiplier: 2.5,
    speedMult: 1.2,
  });
  // (100 + 40) * 2 * 2.5 * 1.2 = 840
  assert.equal(pts, 840);
});
