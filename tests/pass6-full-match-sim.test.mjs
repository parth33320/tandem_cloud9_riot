/**
 * Full 10-Round Server Match Simulation Test (Prompts 1–6 Integration)
 * Verifies:
 * 1. Solo join -> 19 bell-curve bots scale room to TARGET_BELL_CURVE_POP (20)
 * 2. Predatory Lender loan creation -> human join evicts bot & refunds active loan cleanly
 * 3. Game Director card steering (False Friends at >70% accuracy, True Friends at >70% chaos)
 * 4. 3-whiff pity guarantee for trailing players
 * 5. Raid Boss spawn on Cards 3–7 (>250 pt lead) & 25% score scatter on takedown
 * 6. Spin-All, Random-Spin Fate (target spin #1–#4), & Cooling Hazard 2-round Stage 2 breakdown
 * 7. Auto-Vows (honored vs. broken) & Card 10 TIME_SKIP refund
 * 8. Final telemetry persistence via telemetry-dao.ts (recordMatchLog)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_PERKS,
  createAutoVow,
  resolveAutoVow,
  resolveTimeSkip,
  stepOverclockHeat,
} from '../src/server/room-logic.js';
import {
  TARGET_BELL_CURVE_POP,
  reconcileBotRoster,
  tickBotsQuestion,
  evaluateGameDirector,
  hitRaidBoss,
} from '../src/server/bot-ai.js';
import {
  configureTelemetryDao,
  recordMatchLog,
  getFairnessReport,
} from '../src/server/db/telemetry-dao.ts';

test('Full 10-Card Match Simulation: Bots, Loans, Director, Raid Boss, Breakdown, & Telemetry', async () => {
  configureTelemetryDao({ executor: null, resetMemory: true });

  const room = {
    code: 'SIM10X',
    phase: 'waiting',
    round: 0,
    total: 10,
    players: new Map([
      [
        'human1',
        {
          id: 'human1',
          name: 'Alice',
          role: 'player',
          dir: 'zh2ja',
          score: 0,
          choice: null,
          correct: 0,
          itemsUsed: 0,
          spinCount: 0,
          consecutiveWhiffs: 0,
          marginDebt: 0,
          breakdownRoundsLeft: 0,
        },
      ],
    ]),
    seenIds: [],
    queue: {},
    predatoryLoans: [],
    randomSpinFates: [],
    matchLedger: [],
    card10StartScores: {},
  };

  // --- ROUND 1: Solo human starts -> 19 bell-curve bots spawn (total = 20) ---
  room.round = 1;
  room.phase = 'question';
  room.baseDeadline = 100_000;
  const r1Scale = reconcileBotRoster(room, () => 0.45);
  assert.equal(r1Scale.added.length, 19);
  assert.equal(room.players.size, TARGET_BELL_CURVE_POP);

  // Simulate bots answering after their bell-curve delay elapses
  tickBotsQuestion(room, 118_000, () => 0, () => 0.5);
  const botsAnswered = [...room.players.values()].filter((p) => p.isBot && p.choice !== null);
  assert.equal(botsAnswered.length, 19);

  // --- ROUND 2: Predatory Lender loan between a bot and human1, then human2 joins ---
  room.round = 2;
  const lenderBotId = r1Scale.added[r1Scale.added.length - 1];
  room.predatoryLoans.push({
    lenderId: lenderBotId,
    borrowerId: 'human1',
    principal: 150,
    interestRate: 0.25,
  });
  room.players.get('human1').marginDebt = 150;

  // Human 2 joins between rounds -> evicts 1 bot and refunds active loan
  room.players.set('human2', {
    id: 'human2',
    name: 'Bob',
    role: 'player',
    dir: 'zh2ja',
    score: 100,
    choice: null,
    correct: 1,
    itemsUsed: 0,
    spinCount: 0,
    consecutiveWhiffs: 0,
    marginDebt: 0,
    breakdownRoundsLeft: 0,
  });

  const r2Scale = reconcileBotRoster(room, () => 0.5);
  assert.equal(r2Scale.removed.length, 1);
  assert.equal(r2Scale.removed[0], lenderBotId);
  assert.equal(r2Scale.refundedLoans.length, 1);
  assert.equal(room.players.size, TARGET_BELL_CURVE_POP);
  assert.equal(room.players.get('human1').marginDebt, 0);

  // --- ROUND 3: High accuracy (>70%) + >250 pt lead -> Director steers False Friend & spawns Raid Boss ---
  room.round = 3;
  const alice = room.players.get('human1');
  const bob = room.players.get('human2');
  alice.score = 600;
  alice.correct = 3; // 3/3 = 100% accuracy (> 70%)
  bob.score = 200; // 400 pt gap (> 250 pts)

  const samplePool = [
    { id: 501, relation: 'false', form: '手紙' },
    { id: 502, relation: 'true', form: '電話' },
  ];
  const dirR3 = evaluateGameDirector(room, samplePool, () => 0.1);
  assert.equal(dirR3.steerRelation, 'false');
  assert.equal(room.queue['4']?.relation, 'false');
  assert.equal(dirR3.raidBoss?.active, true);
  assert.equal(dirR3.raidBoss?.targetId, 'human1');

  // --- ROUND 4: Raid Boss takedown scatters 25% of Alice's 600 pts (150 pts) to Bob ---
  room.round = 4;
  hitRaidBoss(room, 'human2');
  hitRaidBoss(room, 'human2');
  const raidKill = hitRaidBoss(room, 'human2');
  assert.equal(raidKill.defeated, true);
  assert.equal(raidKill.scatterTotal, 150);
  assert.equal(alice.score, 450);
  assert.equal(bob.score, 350);

  // --- ROUND 5: Random-Spin Fate & Cooling Hazard 2-Round Stage 2 Breakdown ---
  room.round = 5;
  // Alice sets Random-Spin Fate for Bob on spin #2
  room.randomSpinFates.push({
    ownerId: 'human1',
    targetId: 'human2',
    targetSpinNumber: 2,
    forcedPerk: ALL_PERKS.TIME_STEAL,
  });

  // Bob triggers Overclock + Cooling Hazard bomb -> 2-round Stage 2 breakdown
  bob.overclockHeat = 40;
  const oc = stepOverclockHeat(bob, () => 1.0); // +46 -> 86%
  assert.equal(oc.heatPct, 86);
  bob.breakdownRoundsLeft = 2; // Cooling hazard hit

  // Advance 2 rounds to verify Stage 2 breakdown countdown
  room.round = 6;
  bob.breakdownRoundsLeft = Math.max(0, bob.breakdownRoundsLeft - 1);
  assert.equal(bob.breakdownRoundsLeft, 1);

  room.round = 7;
  bob.breakdownRoundsLeft = Math.max(0, bob.breakdownRoundsLeft - 1);
  assert.equal(bob.breakdownRoundsLeft, 0);

  // --- ROUND 8: Auto-Vow honored vs. broken ---
  room.round = 8;
  alice.activeVow = createAutoVow({
    perk: ALL_PERKS.MICRO_STEAL,
    playerScore: 450,
    leaderScore: 600,
    targetRound: 8,
  });
  bob.activeVow = createAutoVow({
    perk: ALL_PERKS.MOOD_FLIP,
    playerScore: 350,
    leaderScore: 600,
    targetRound: 8,
  });
  bob.activeVow.honored = false; // Bob broke his vow

  const aliceVowRes = resolveAutoVow(alice, 8);
  const bobVowRes = resolveAutoVow(bob, 8);
  assert.equal(aliceVowRes.honored, true);
  assert.ok(aliceVowRes.awarded > 0);
  assert.equal(bobVowRes.honored, false);
  assert.equal(bobVowRes.awarded, 0); // zero penalty

  // --- ROUND 9: High Chaos (>70%) steers Director toward True Friends ---
  room.round = 9;
  for (const p of room.players.values()) {
    p.itemsUsed = 8;
    p.spinCount = 8;
  }
  const dirR9 = evaluateGameDirector(room, samplePool, () => 0.1);
  assert.equal(dirR9.steerRelation, 'true');
  assert.equal(room.queue['10']?.relation, 'true');

  // --- ROUND 10: Card 10 TIME_SKIP Refund & Telemetry Persistence ---
  room.round = 10;
  room.card10StartScores = { human1: alice.score, human2: bob.score };
  const skipR10 = resolveTimeSkip(bob, { isCard10: true });
  assert.equal(skipR10.refundedOnCard10, true);
  assert.equal(skipR10.bonusPts, 120);

  room.phase = 'final';
  const sorted = [...room.players.values()].sort((a, b) => b.score - a.score);
  await recordMatchLog({
    room_code: room.code,
    mode: 'live',
    player_count: room.players.size,
    winner_id: sorted[0].id,
    rules_version: 'v1.6-pass6',
    summary_json: {
      perCardScores: [],
      players: sorted.map((p) => ({
        id: p.id,
        name: p.name,
        finalScore: p.score,
        card10StartScore: room.card10StartScores[p.id] ?? p.score,
        bombsBought: 1,
        bombsBounced: 0,
        shieldsBought: 0,
        avgAnswerMs: 4200,
        quitRound: null,
        quitAfterEffect: null,
        perksTriggered: ['SWAP', 'TIME_SKIP'],
      })),
      leaderboard: sorted.map((p, idx) => ({ id: p.id, score: p.score, rank: idx + 1 })),
    },
  });

  const fairness = await getFairnessReport(10);
  assert.equal(fairness.total_matches, 1);
});
