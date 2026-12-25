import test from 'node:test';
import assert from 'node:assert/strict';
import { runOfflineReplaySim } from '../src/server/director-replay.js';
import {
  configureTelemetryDao,
  recordMatchLog,
  compareRulesVersions,
  proposeExperiment,
  updateExperimentSimResult,
  markExperimentStatus,
  listLearnedRules,
} from '../src/server/db/telemetry-dao.ts';

test('Layer 10: offline replay harness simulates 500 matches deterministically with zero sandbag violations', () => {
  const r1 = runOfflineReplaySim({ matches: 500, seed: 2026, params: { bomb_cost: 50 } });
  const r2 = runOfflineReplaySim({ matches: 500, seed: 2026, params: { bomb_cost: 50 } });
  assert.deepEqual(r1, r2);
  assert.equal(r1.matches, 500);
  assert.equal(r1.params.bomb_cost, 50);
  assert.equal(r1.sandbag_violations, 0);
  assert.ok(r1.comeback_rate_500_behind_card10 >= 0 && r1.comeback_rate_500_behind_card10 <= 1);
  assert.ok(r1.bomb_buyer_win_rate >= 0 && r1.bomb_buyer_win_rate <= 1);
});

test('Layer 8 + 10 + 14: propose -> attach sim_result_json -> approve -> learned rules log', async () => {
  configureTelemetryDao({ executor: null, resetMemory: true });
  const exp = await proposeExperiment({
    param_name: 'bomb_cost',
    old_value: 40,
    proposed_value: 50,
    min_clamp: 20,
    max_clamp: 80,
    reason: 'Slightly reduce bomb spam in mid-match',
  });
  assert.equal(exp.status, 'pending');

  const sim = runOfflineReplaySim({ matches: 200, seed: 99, params: { bomb_cost: 50 } });
  const withSim = await updateExperimentSimResult(exp.id, sim);
  assert.equal(withSim.sim_result_json.matches, 200);

  await assert.rejects(
    () => proposeExperiment({ param_name: 'bomb_cost', old_value: 40, proposed_value: 999, min_clamp: 20, max_clamp: 80, reason: 'Bad' }),
    /ABOVE_MAX_CLAMP/,
  );

  const approved = await markExperimentStatus(exp.id, 'approved', 'Shipped after 200-match replay');
  assert.equal(approved.status, 'approved');

  const learned = await listLearnedRules();
  assert.equal(learned.length, 1);
  assert.equal(learned[0].param_name, 'bomb_cost');
  assert.equal(learned[0].sim_result_json.matches, 200);
});

test('Layer 11: compareRulesVersions flags regressions only when sample is sufficient', async () => {
  configureTelemetryDao({ executor: null, resetMemory: true });

  // Seed 5 old matches (low quit rate) and 5 new matches (high quit rate)
  for (let i = 0; i < 5; i++) {
    await recordMatchLog({
      room_code: `OLD${i}`,
      mode: 'live',
      player_count: 2,
      winner_id: 'a',
      rules_version: 'v1.0-flat',
      summary_json: {
        perCardScores: [],
        leaderboard: [{ id: 'a', score: 500, rank: 1 }, { id: 'b', score: 0, rank: 2 }],
        players: [
          { id: 'a', finalScore: 500, card10StartScore: 600, bombsBought: 0, bombsBounced: 0, shieldsBought: 0, avgAnswerMs: 4000, perksTriggered: [] },
          { id: 'b', finalScore: 0, card10StartScore: 0, bombsBought: 0, bombsBounced: 0, shieldsBought: 0, avgAnswerMs: 6000, perksTriggered: [] },
        ],
      },
    });
    await recordMatchLog({
      room_code: `NEW${i}`,
      mode: 'live',
      player_count: 2,
      winner_id: 'b',
      rules_version: 'v2.0-test',
      summary_json: {
        perCardScores: [],
        leaderboard: [{ id: 'b', score: 400, rank: 1 }, { id: 'a', score: 100, rank: 2 }],
        players: [
          { id: 'a', finalScore: 100, card10StartScore: 600, bombsBought: 0, bombsBounced: 0, shieldsBought: 0, avgAnswerMs: 4000, quitRound: 7, quitAfterEffect: 'ink_bomb', perksTriggered: [] },
          { id: 'b', finalScore: 400, card10StartScore: 0, bombsBought: 1, bombsBounced: 0, shieldsBought: 0, avgAnswerMs: 5000, perksTriggered: [] },
        ],
      },
    });
  }

  // With default minSamples=200 -> does NOT falsely rollback on tiny sample
  const smallSample = await compareRulesVersions('v1.0-flat', 'v2.0-test', 200);
  assert.equal(smallSample.sample_sufficient, false);
  assert.equal(smallSample.should_rollback, false);

  // With minSamples=5 -> detects quit rate & bomb-buyer skew regression
  const enoughSample = await compareRulesVersions('v1.0-flat', 'v2.0-test', 200, 5);
  assert.equal(enoughSample.sample_sufficient, true);
  assert.equal(enoughSample.should_rollback, true);
  assert.ok(enoughSample.reasons.length >= 1);
});
