import test from 'node:test';
import assert from 'node:assert/strict';
import {
  configureTelemetryDao,
  recordMatchLog,
  getFairnessReport,
  proposeExperiment,
  listPendingExperiments,
  markExperimentStatus,
  type MatchTelemetryPayload,
} from '../src/server/db/telemetry-dao.ts';
import { executeSlotSpin } from '../src/server/rooms.ts';

function makeSampleMatch(
  idx: number,
  opts: {
    winnerId: string;
    leaderCard10: number;
    trailerCard10: number;
    trailerWon?: boolean;
    buyerWon?: boolean;
    quitEffect?: 'time_steal' | 'ink_bomb' | null;
  },
): MatchTelemetryPayload {
  return {
    room_code: `ROOM${idx}`,
    mode: 'live',
    player_count: 2,
    winner_id: opts.winnerId,
    rules_version: 'v1.0-flat',
    summary_json: {
      perCardScores: [{ p1: opts.leaderCard10, p2: opts.trailerCard10 }],
      players: [
        {
          id: 'p1',
          finalScore: opts.trailerWon ? 700 : 1200,
          card10StartScore: opts.leaderCard10,
          bombsBought: 1,
          bombsBounced: 0,
          shieldsBought: 0,
          avgAnswerMs: 3200,
          quitRound: null,
          quitAfterEffect: null,
          perksTriggered: [],
        },
        {
          id: 'p2',
          finalScore: opts.trailerWon ? 1300 : 400,
          card10StartScore: opts.trailerCard10,
          bombsBought: 0,
          bombsBounced: 0,
          shieldsBought: 1,
          avgAnswerMs: 4100,
          quitRound: opts.quitEffect ? 6 : null,
          quitAfterEffect: opts.quitEffect ?? null,
          perksTriggered: ['MICRO_STEAL'],
        },
      ],
      leaderboard: [
        { id: opts.winnerId, score: 1300, rank: 1 },
        { id: opts.winnerId === 'p1' ? 'p2' : 'p1', score: 400, rank: 2 },
      ],
    },
  };
}

test('recordMatchLog is fire-and-forget and never throws when DB errors', async () => {
  configureTelemetryDao({
    executor: async () => {
      throw new Error('CONNECTION_REFUSED');
    },
  });

  await assert.doesNotReject(async () => {
    await recordMatchLog(
      makeSampleMatch(1, {
        winnerId: 'p1',
        leaderCard10: 900,
        trailerCard10: 300,
      }),
    );
  });
});

test('getFairnessReport computes comeback, bomb buyer win, and quit rates across 10 synthetic matches', async () => {
  configureTelemetryDao({ executor: null, resetMemory: true });

  // 10 synthetic matches:
  // - Matches 1..5: p2 is >=500 behind at Card 10 (900 vs 300). p2 wins 1 of those 5 (20% comeback rate).
  // - Matches 6..10: p2 is only 200 behind at Card 10 (700 vs 500) -> not eligible for >=500 comeback.
  // - p1 buys 1 bomb in every match (10 appearances) and wins 8 of 10 matches (80% bomb buyer win rate).
  // - 2 mid-game quits out of 20 total seats (10% quit rate): 1 after time_steal, 1 after ink_bomb.
  for (let i = 1; i <= 10; i++) {
    const isComebackEligible = i <= 5;
    const trailerWon = i === 1 || i === 6; // p2 wins matches 1 and 6; p1 wins the other 8
    await recordMatchLog(
      makeSampleMatch(i, {
        winnerId: trailerWon ? 'p2' : 'p1',
        leaderCard10: isComebackEligible ? 900 : 700,
        trailerCard10: isComebackEligible ? 300 : 500,
        trailerWon,
        quitEffect: i === 2 ? 'time_steal' : i === 7 ? 'ink_bomb' : null,
      }),
    );
  }

  const report = await getFairnessReport(10);
  assert.equal(report.total_matches, 10);
  assert.equal(report.comeback_rate_500_behind_card10, 0.2); // 1 / 5
  assert.equal(report.bomb_buyer_win_rate, 0.8); // 8 / 10
  assert.equal(report.mid_game_quit_rate, 0.1); // 2 / 20 seats
  assert.equal(report.quits_after_time_steal, 1);
  assert.equal(report.quits_after_ink_bomb, 1);
});

test('director_experiments enforces min/max clamps and status transitions', async () => {
  configureTelemetryDao({ executor: null, resetMemory: true });

  // Rejects proposal outside min_clamp / max_clamp
  await assert.rejects(
    async () =>
      proposeExperiment({
        param_name: 'bomb_cost',
        old_value: 40,
        proposed_value: 150,
        min_clamp: 20,
        max_clamp: 80,
        reason: 'Bomb buyer win rate exceeded 75% over 200 live matches.',
      }),
    /PROPOSED_VALUE_ABOVE_MAX_CLAMP/,
  );

  // Accepts valid proposal within bounds
  const exp = await proposeExperiment({
    param_name: 'bomb_cost',
    old_value: 40,
    proposed_value: 50,
    min_clamp: 20,
    max_clamp: 80,
    reason: 'Bomb buyer win rate at 78% across 200 live matches.',
    sim_result_json: { simulated_bomb_win_rate: 0.56 },
  });
  assert.equal(exp.status, 'pending');

  const pending = await listPendingExperiments();
  assert.equal(pending.length, 1);

  // Valid transition: pending -> approved
  const approved = await markExperimentStatus(
    exp.id,
    'approved',
    'bomb cost 50 tested on 200 matches and worked',
  );
  assert.equal(approved.status, 'approved');
  assert.equal(approved.outcome_note, 'bomb cost 50 tested on 200 matches and worked');

  // Invalid transition: approved -> rejected (must use 'reverted')
  await assert.rejects(
    async () => markExperimentStatus(exp.id, 'rejected'),
    /INVALID_STATUS_TRANSITION/,
  );

  // Valid transition: approved -> reverted
  const reverted = await markExperimentStatus(exp.id, 'reverted', 'Reverted after patch');
  assert.equal(reverted.status, 'reverted');
});

test('Bug 1: executeSlotSpin stamps Auto-Vow when player has no active vow', () => {
  const room = {
    isDaily: false,
    isSolo: false,
    phase: 'question',
    round: 1,
    players: new Map([
      ['p1', { id: 'p1', score: 100, choice: null, activeVow: undefined }],
    ]),
    stickyLockOn: {},
    baseDeadline: Date.now() + 20000,
  };

  const origRandom = Math.random;
  Math.random = () => 0.99; // High value: won't whiff, so Auto-Vow block is reached

  try {
    const result = executeSlotSpin(room, 'p1');
    assert.ok(room.players.get('p1').activeVow, 'Active Vow should be stamped after spin');
    assert.equal(room.players.get('p1').activeVow.perk, result.perk);
  } finally {
    Math.random = origRandom;
  }
});

test('Bug 1: blank spin does not stamp Auto-Vow', () => {
  const room = {
    isDaily: false,
    isSolo: false,
    phase: 'question',
    round: 1,
    players: new Map([
      ['p1', { id: 'p1', score: 1000, choice: null, activeVow: undefined }],
    ]),
    stickyLockOn: {},
    baseDeadline: Date.now() + 20000,
  };

  const origRandom = Math.random;
  Math.random = () => 0.1; // Low value: willWhiff will be true since whiffRate > 0.1

  try {
    const result = executeSlotSpin(room, 'p1');
    assert.equal(result.perk, null, 'Blank spin should return null perk');
    assert.equal(result.whiff, true, 'Blank spin should return whiff=true');
    assert.equal(room.players.get('p1').activeVow, undefined, 'Blank spin should NOT stamp Auto-Vow');
  } finally {
    Math.random = origRandom;
  }
});
