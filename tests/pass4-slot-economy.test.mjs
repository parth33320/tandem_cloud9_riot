import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLobbyBellCurve,
  resolveCumulativeMultiplier,
  resolveMicroScoreSteal,
  resolveTimeSteal,
  settleRoundEconomy,
} from '../src/server/room-logic.js';

test('resolveCumulativeMultiplier steps 25-50% toward tier cap without exceeding it', () => {
  const players = [
    { id: 'weak', score: 0 },
    { id: 'mid1', score: 500 },
    { id: 'mid2', score: 500 },
    { id: 'mid3', score: 500 },
    { id: 'leader', score: 1000 },
  ];
  const curve = computeLobbyBellCurve(players);
  const weakInfo = curve.byId.weak;

  const step1 = resolveCumulativeMultiplier({ currentMult: 1.0, tierInfo: weakInfo, rng: () => 1.0 });
  assert.ok(step1.newMult > 1.0 && step1.newMult <= weakInfo.maxTierMultiplier);
});

test('resolveMicroScoreSteal cascades from 1st place and skips Level 2 Immunity', () => {
  const players = [
    { id: 'p1', score: 900, level2ImmunityActive: true },
    { id: 'p2', score: 600, level2ImmunityActive: false },
    { id: 'p3', score: 300, level2ImmunityActive: false },
    { id: 'thief', score: 0, level2ImmunityActive: false },
  ];
  const curve = computeLobbyBellCurve(players);
  const res = resolveMicroScoreSteal({ players, thiefId: 'thief', bellCurve: curve });

  assert.equal(res.victimId, 'p2');
  assert.ok(res.stolen > 0);
});

test('resolveTimeSteal drains -1s from live clock or banks -1s on next card if answered', () => {
  const players = [
    { id: 'leader', score: 500, choice: 0, nextCardTimePenaltyMs: 0 },
    { id: 'thief', score: 100, choice: null },
  ];
  const res = resolveTimeSteal({
    players,
    thiefId: 'thief',
    baseDeadline: 30000,
    currentOvertimeMs: 0,
    now: 15000,
    rng: () => 0.5,
  });

  assert.equal(res.applied, true);
  assert.equal(res.mode, 'NEXT_CARD');
  assert.equal(res.nextCardTimePenaltyMs, 1000);
  assert.equal(res.newOvertimeMs, 3000);
});

test('settleRoundEconomy enforces 35% short-drain cap, 75% debt repayment, and Card 10 Margin Call', () => {
  const players = {
    leader: { id: 'leader', score: 1000, marginDebt: 0 },
    short1: { id: 'short1', score: 200, marginDebt: 0 },
    short2: { id: 'short2', score: 200, marginDebt: 0 },
    short3: { id: 'short3', score: 200, marginDebt: 0 },
    debtor: { id: 'debtor', score: 250, marginDebt: 400 },
  };
  const curve = computeLobbyBellCurve(Object.values(players));

  const shortBets = [
    { bettorId: 'short1', targetId: 'leader', stake: 20, targetPreRoundScore: 1000 },
    { bettorId: 'short2', targetId: 'leader', stake: 20, targetPreRoundScore: 1000 },
    { bettorId: 'short3', targetId: 'leader', stake: 20, targetPreRoundScore: 1000 },
  ];

  settleRoundEconomy({
    players,
    roundEarningsById: { debtor: 200 },
    correctById: { leader: false, debtor: true },
    shortBets,
    gamblersLinks: [],
    bellCurve: curve,
    isCard10: true,
  });

  assert.equal(players.leader.score, 650);
  assert.equal(players.short1.score, 350);
  assert.equal(players.short2.score, 350);
  assert.equal(players.short3.score, 250); // total drain capped at 35% of 1000 = 350

  assert.equal(players.debtor.marginDebt, 0);
  assert.equal(players.debtor.score, -150);
});
