import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ACTIVE_BOMBS,
  THROWER_SELF_CATCH_BONUS,
  computePaddleWidthPct,
  enqueueFallingBomb,
  promoteQueuedBombs,
  resolveBombWave,
} from '../src/server/room-logic.js';

test('computePaddleWidthPct scales from 34% (bottom) to 14% (1st place)', () => {
  assert.equal(computePaddleWidthPct(0), 34);
  assert.equal(computePaddleWidthPct(0.5), 24);
  assert.equal(computePaddleWidthPct(1), 14);
});

test('enqueueFallingBomb caps active bombs at 3 and queues overflow in FIFO order', () => {
  let state = { active: [], queue: [] };
  for (let i = 1; i <= 5; i++) {
    state = enqueueFallingBomb(state, { id: `b${i}`, throwerId: 'p1', fallSec: 2.0 }, 1000);
  }
  assert.equal(state.active.length, MAX_ACTIVE_BOMBS);
  assert.equal(state.queue.length, 2);
  assert.equal(state.queue[0].id, 'b4');

  state.active.shift();
  state = promoteQueuedBombs(state, 3000);
  assert.equal(state.active.length, 3);
  assert.equal(state.active[2].id, 'b4');
  assert.equal(state.queue.length, 1);
});

test('resolveBombWave enforces thrower immunity on Drop 1, rebound speed, and self-catch bonus', () => {
  const players = [
    { id: 'thrower', score: 500, choice: null, hasShield: false },
    { id: 'parrier', score: 100, choice: null, hasShield: false },
  ];
  const bellCurve = {
    byId: {
      thrower: { ratio: 1.0, paddleWidthPct: 14, bombFallSec: 3.2 },
      parrier: { ratio: 0.0, paddleWidthPct: 34, bombFallSec: 1.6 },
    },
  };

  // Drop 1 at lane 50: thrower is immune on Drop 1; parrier catches at lane 50
  const drop1 = resolveBombWave({
    bomb: { id: 'b1', throwerId: 'thrower', lanePct: 50, bounceCount: 0, fallSec: 3.2 },
    players,
    bellCurve,
    paddlePositions: { thrower: 10, parrier: 50 },
    now: 5000,
  });

  assert.equal(drop1.outcome, 'PADDLE_PARRY');
  assert.equal(drop1.reboundBomb.bounceCount, 1);
  assert.equal(drop1.reboundBomb.fallSec, 1.6); // lowest-ranked parrier speed

  // Rebound (bounceCount === 1): thrower no longer immune; both catch the rebound (parrier also at lane 50)
  const drop2 = resolveBombWave({
    bomb: drop1.reboundBomb,
    players,
    bellCurve,
    paddlePositions: { thrower: 50, parrier: 50 },
    now: 7000,
  });

  assert.equal(drop2.outcome, 'PADDLE_PARRY');
  assert.equal(drop2.selfCatchThrowerId, 'thrower');
  assert.equal(drop2.selfCatchBonus, THROWER_SELF_CATCH_BONUS);
});
