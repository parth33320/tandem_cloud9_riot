import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateRecallIndices,
  isRecallCard,
  createRevealState,
  shouldAdvanceReveal,
  resolveDisarm,
  resolveMindPeek,
  resolveBodyDoubleHit,
  resolveLuckyBreak,
} from '../src/server/room-logic.js';

test('generateRecallIndices picks 3 non-adjacent cards within Cards 4-9 (indices 3..8)', () => {
  for (let i = 0; i < 50; i++) {
    const indices = generateRecallIndices();
    assert.equal(indices.length, 3);
    for (let j = 0; j < indices.length; j++) {
      assert.ok(indices[j] >= 3 && indices[j] <= 8, `Index ${indices[j]} out of bounds`);
      if (j > 0) {
        assert.ok(indices[j] - indices[j - 1] >= 2, `Indices ${indices} are adjacent`);
      }
    }
    assert.equal(isRecallCard(0, indices), false);
    assert.equal(isRecallCard(9, indices), false);
  }
});

test('createRevealState and shouldAdvanceReveal handle timed 15s and host fallback', () => {
  const casual = createRevealState({ timedMode: false, now: 1000 });
  assert.equal(shouldAdvanceReveal(casual, 50000, false), false);
  assert.equal(shouldAdvanceReveal(casual, 2000, true), true);

  const timed = createRevealState({
    timedMode: true,
    now: 1000,
    prevStickyLockOn: { p1: 'p2' },
  });
  assert.equal(timed.stickyLockOn.p1, 'p2');
  assert.equal(shouldAdvanceReveal(timed, 15999, false), false);
  assert.equal(shouldAdvanceReveal(timed, 16000, false), true);
});

test('resolveDisarm puts unspent Shield or Ink Bomb on 1-card cooldown', () => {
  const shieldRes = resolveDisarm({ id: 'p2', hasShield: true, hasInkBomb: true }, 4);
  assert.equal(shieldRes.applied, true);
  assert.equal(shieldRes.disarmedItem, 'SHIELD');
  assert.equal(shieldRes.cooldownUntilCard, 5);

  const bombRes = resolveDisarm({ id: 'p2', hasShield: false, hasInkBomb: true }, 4);
  assert.equal(bombRes.applied, true);
  assert.equal(bombRes.disarmedItem, 'INK_BOMB');
});

test('resolveMindPeek returns hovered or locked choice for 2s', () => {
  const res = resolveMindPeek({ id: 'p2', hoveredChoice: 2 }, 10000);
  assert.equal(res.applied, true);
  assert.equal(res.peekedChoice, 2);
  assert.equal(res.expiresAt, 12000);
});

test('resolveBodyDoubleHit caps dodge at ~67% and triggers Decoy Fizzle without harming innocent copies', () => {
  const fizzle = resolveBodyDoubleHit({
    targetId: 'p1',
    activeDecoys: [{ id: 'p2' }, { id: 'p3' }, { id: 'p4' }],
    rng: () => 0.4, // > 0.333 capped hit chance -> decoy fizzles
  });
  assert.equal(fizzle.hitLanded, false);
  assert.equal(fizzle.decoyFizzled, true);
  assert.equal(fizzle.consumedDecoyId, 'p2');

  const hit = resolveBodyDoubleHit({
    targetId: 'p1',
    activeDecoys: [{ id: 'p2' }, { id: 'p3' }],
    rng: () => 0.1, // < 0.333 -> hit lands on intended target
  });
  assert.equal(hit.hitLanded, true);
  assert.equal(hit.decoyFizzled, false);
});

test('resolveLuckyBreak saves first wrong tap on normal cards but is disabled on Recall cards', () => {
  const recallIndices = [3, 5, 7];
  const normalSave = resolveLuckyBreak({
    hasLuckyBreak: true,
    isCorrect: false,
    cardIndex: 4,
    recallIndices,
    pickedChoice: 1,
  });
  assert.equal(normalSave.triggered, true);
  assert.equal(normalSave.disabledChoice, 1);

  const recallBlocked = resolveLuckyBreak({
    hasLuckyBreak: true,
    isCorrect: false,
    cardIndex: 5,
    recallIndices,
    pickedChoice: 1,
  });
  assert.equal(recallBlocked.triggered, false);
});
