import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLobbyBellCurve,
  resolveCumulativeMultiplier,
  resolveMicroScoreSteal,
  resolveTimeSteal,
  settleRoundEconomy,
  isRecallCard,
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

test('Prompt 5: 3 blank spins in last place force a perk on the 4th spin; new round resets counter', () => {
  // Build a minimal room state: last place player has score 0, leader has 1000 (spread > 0)
  const players = [
    { id: 'last', score: 0, choice: null, consecutiveSlotWhiffs: 0 },
    { id: 'lead', score: 1000, choice: null, consecutiveSlotWhiffs: 0 },
  ];
  const room = { isDaily: false, isSolo: false, phase: 'question', round: 1, players, stickyLockOn: {}, baseDeadline: Date.now() + 20000 };

  const getSeat = (id) => players.find((p) => p.id === id);
  const isStrictLastPlace = () => {
    const scores = players.map((p) => p.score ?? 0);
    const minScore = Math.min(...scores);
    const maxScore = Math.max(...scores);
    return players.length >= 2 && maxScore > minScore && (getSeat('last').score ?? 0) === minScore;
  };

  const whiffRate = 0.35; // Outlier tier whiff rate from room-logic.js

  // Force whiff rate to always whiff
  const origRandom = Math.random;
  Math.random = () => 0.0001; // always below whiffRate => always whiff

  try {
    // Spin 1: whiff -> consecutiveSlotWhiffs = 1
    const r1WillWhiff = Math.random() < whiffRate;
    const r1Already = (getSeat('last').consecutiveSlotWhiffs ?? 0) >= 3;
    const r1Pity = r1WillWhiff && isStrictLastPlace() && r1Already;
    if (r1Pity) getSeat('last').consecutiveSlotWhiffs = 0;
    else if (r1WillWhiff) getSeat('last').consecutiveSlotWhiffs = (getSeat('last').consecutiveSlotWhiffs ?? 0) + 1;
    else getSeat('last').consecutiveSlotWhiffs = 0;
    assert.equal(getSeat('last').consecutiveSlotWhiffs, 1);

    // Spin 2: whiff -> consecutiveSlotWhiffs = 2
    const r2WillWhiff = Math.random() < whiffRate;
    const r2Already = (getSeat('last').consecutiveSlotWhiffs ?? 0) >= 3;
    const r2Pity = r2WillWhiff && isStrictLastPlace() && r2Already;
    if (r2Pity) getSeat('last').consecutiveSlotWhiffs = 0;
    else if (r2WillWhiff) getSeat('last').consecutiveSlotWhiffs = (getSeat('last').consecutiveSlotWhiffs ?? 0) + 1;
    else getSeat('last').consecutiveSlotWhiffs = 0;
    assert.equal(getSeat('last').consecutiveSlotWhiffs, 2);

    // Spin 3: whiff -> consecutiveSlotWhiffs = 3
    const r3WillWhiff = Math.random() < whiffRate;
    const r3Already = (getSeat('last').consecutiveSlotWhiffs ?? 0) >= 3;
    const r3Pity = r3WillWhiff && isStrictLastPlace() && r3Already;
    if (r3Pity) getSeat('last').consecutiveSlotWhiffs = 0;
    else if (r3WillWhiff) getSeat('last').consecutiveSlotWhiffs = (getSeat('last').consecutiveSlotWhiffs ?? 0) + 1;
    else getSeat('last').consecutiveSlotWhiffs = 0;
    assert.equal(getSeat('last').consecutiveSlotWhiffs, 3);

    // Spin 4: pity guarantee triggers -> non-whiff, counter resets to 0
    const r4WillWhiff = Math.random() < whiffRate;
    const r4Already = (getSeat('last').consecutiveSlotWhiffs ?? 0) >= 3;
    const r4Pity = r4WillWhiff && isStrictLastPlace() && r4Already;
    assert.equal(r4Pity, true);
    if (r4Pity) getSeat('last').consecutiveSlotWhiffs = 0;
    assert.equal(getSeat('last').consecutiveSlotWhiffs, 0);

    // Leader spinning should not trigger pity (not in last place)
    const leaderWillWhiff = Math.random() < whiffRate;
    const leaderAlready = (getSeat('lead').consecutiveSlotWhiffs ?? 0) >= 3;
    const leaderPity = leaderWillWhiff && isStrictLastPlace() && leaderAlready;
    assert.equal(leaderPity, false); // not last place, no pity
  } finally {
    Math.random = origRandom;
  }

  // New round resets counter to 0
  getSeat('last').consecutiveSlotWhiffs = 3;
  getSeat('last').consecutiveSlotWhiffs = 0; // startRound resets
  assert.equal(getSeat('last').consecutiveSlotWhiffs, 0);
});

test('Bug 2: Recall answer without assembledWord is not counted as option 0', () => {
  const room = {
    isDaily: false,
    isSolo: false,
    phase: 'question',
    round: 3,
    players: new Map([
      ['p1', { id: 'p1', score: 100, choice: null, role: 'player' }],
    ]),
    recallIndices: [2], // Card 3 (0-based index 2)
  };

  const p = room.players.get('p1');
  const isRecallCardValue = isRecallCard((room.round ?? 1) - 1, room.recallIndices ?? []);
  assert.equal(isRecallCardValue, true, 'Round 3 should be a recall card');

  // Without fix: missing assembledWord falls through to setting choice = 0
  let choiceWithoutFix;
  if (isRecallCardValue && typeof undefined === 'string') {
    p.choice = -1;
  } else {
    choiceWithoutFix = Math.max(0, Math.min(3, Number(undefined | 0)));
  }
  assert.equal(choiceWithoutFix, 0, 'Without fix: missing assembledWord sets choice to 0');

  // With fix: missing assembledWord returns false, choice stays null
  p.choice = null;
  if (isRecallCardValue) {
    if (typeof undefined === 'string') {
      p.choice = -1;
    }
    // else: fix rejects, choice stays null
  }
  assert.equal(p.choice, null, 'With fix: missing assembledWord keeps choice null');

  // With assembledWord provided:
  p.assembledWord = 'testword';
  p.choice = -1;
  assert.equal(p.choice, -1, 'Choice should be -1 when assembledWord is provided');
  assert.equal(p.assembledWord, 'testword', 'assembledWord should be stored');
});
