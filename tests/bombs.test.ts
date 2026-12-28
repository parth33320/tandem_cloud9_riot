import test from 'node:test';
import assert from 'node:assert/strict';
import {
  foldX, bombX, bounceCount, spawnBomb, stepRing, ringRadius, isCaught, defaultTarget, whyNotTargetable, judge,
  RING_MAX_SPEED, MAX_BOUNCES, MAGNET_PULL, type Bomb,
} from '../src/shared/bombs.ts';

const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const mk = (over: Partial<Bomb> = {}): Bomb => ({ id: 'b', throwerId: 'a', targetId: 'v', source: 'shop', returned: false, spawnedAt: 0, landAt: 2400, x0: 0.5, vx: 0, ...over });

test('foldX bounces off both rails and stays inside 0..1', () => {
  assert.equal(foldX(0.3), 0.3);
  assert.ok(Math.abs(foldX(1.2) - 0.8) < 1e-9);
  assert.ok(Math.abs(foldX(-0.2) - 0.2) < 1e-9);
  assert.ok(Math.abs(foldX(2.3) - 0.3) < 1e-9);
  for (let u = -5; u < 5; u += 0.37) { const x = foldX(u); assert.ok(x >= 0 && x <= 1); }
});

test('a straight bomb stays put; an angled bomb moves sideways and reflects at the rail', () => {
  assert.equal(bombX(mk(), 1200), 0.5);
  const b = mk({ x0: 0.8, vx: 0.5 }); // reaches the right rail after 0.4 s
  assert.ok(Math.abs(bombX(b, 400) - 1) < 1e-9);
  assert.ok(Math.abs(bombX(b, 1000) - 0.7) < 1e-9, 'on its way back');
  assert.equal(bounceCount(b, 350), 0);
  assert.equal(bounceCount(b, 2000), 1);
});

test('spawned bombs enter at an angle and never bounce more than twice, for many random bombs', () => {
  const rng = seeded();
  let sideways = 0;
  for (let i = 0; i < 2000; i++) {
    const b = spawnBomb({ id: `x${i}`, throwerId: 'a', targetId: 'v', source: 'shop', now: 1000, fallSec: 1.5 + rng() * 2.5, rng });
    assert.ok(bounceCount(b, b.landAt) <= MAX_BOUNCES);
    assert.ok(b.x0 >= 0.15 && b.x0 <= 0.85);
    if (Math.abs(b.vx) > 0.1) sideways++;
    for (let t = b.spawnedAt; t <= b.landAt; t += 100) { const x = bombX(b, t); assert.ok(x >= 0 && x <= 1); }
  }
  assert.ok(sideways > 1900, 'bombs come in at an angle');
});

test('the same bomb has the same path no matter the screen width (positions are card fractions)', () => {
  const b = spawnBomb({ id: 'p', throwerId: 'a', targetId: 'v', source: 'shop', now: 0, fallSec: 2.4, rng: seeded(3) });
  const phone = (t: number) => bombX(b, t) * 374;
  const desktop = (t: number) => bombX(b, t) * 560;
  for (const t of [300, 900, 1500, 2400]) assert.ok(Math.abs(phone(t) / 374 - desktop(t) / 560) < 1e-9);
});

test('slower fall for players who are behind: a longer fall means a later landing', () => {
  const slow = spawnBomb({ id: 's', throwerId: 'a', targetId: 'v', source: 'shop', now: 0, fallSec: 3.4, rng: seeded(1) });
  const fast = spawnBomb({ id: 'f', throwerId: 'a', targetId: 'v', source: 'shop', now: 0, fallSec: 1.8, rng: seeded(1) });
  assert.ok(slow.landAt > fast.landAt);
});

test('the ring accepts normal moves and rejects a move faster than one card width in half a second', () => {
  let r = stepRing(undefined, 0.2, 1000).ring;
  const ok = stepRing(r, 0.4, 1200); // 0.2 in 0.2 s = 1 width/s
  assert.equal(ok.rejected, false);
  const fast = stepRing(ok.ring, 1.0, 1250); // 0.6 in 0.05 s
  assert.equal(fast.rejected, true);
  assert.ok(fast.ring.x < 0.6, 'clamped: it only travels as far as the speed limit allows');
  const limit = RING_MAX_SPEED * 0.05 + 0.08;
  assert.ok(Math.abs(fast.ring.x - (0.4 + limit)) < 1e-9);
  // a teleport from one side to the other in one message is clamped too
  const tele = stepRing({ x: 0.1, t: 5000 }, 0.95, 5020);
  assert.equal(tele.rejected, true);
  assert.ok(tele.ring.x < 0.3);
  // given enough time, the full width in 0.5 s is allowed
  const full = stepRing({ x: 0, t: 0 }, 1, 500);
  assert.equal(full.rejected, false);
});

test('catching: the ring must be under the bomb where it lands, bigger rings (behind) and Wide Catch help', () => {
  const b = mk({ x0: 0.3, vx: 0 });
  assert.equal(isCaught(b, 0.3, ringRadius(30, false), false), true);
  assert.equal(isCaught(b, 0.55, ringRadius(30, false), false), false);
  assert.equal(isCaught(b, 0.55, ringRadius(46, false), false), false);
  assert.equal(isCaught(b, 0.45, ringRadius(46, false), false), true, 'a trailing player has a wider ring');
  assert.equal(isCaught(b, 0.5, ringRadius(30, true), false), true, 'wide catch is 1.6x');
  assert.ok(ringRadius(60, true) <= 0.45, 'bonuses never stack past the cap');
});

test('the magnet bends the bomb toward the ring by a small, capped amount; it never catches from far away', () => {
  const b = mk({ x0: 0.3, vx: 0 });
  const r = ringRadius(20, false); // 0.1
  assert.equal(isCaught(b, 0.45, r, false), false);
  assert.equal(isCaught(b, 0.45, r, true), true, 'inside radius + pull');
  assert.equal(isCaught(b, 0.3 + r + MAGNET_PULL + 0.02, r, true), false, 'too far');
});

test('default target: highest ranked player who can be hit, never the attacker, skips one already hit this card', () => {
  const ps = [
    { id: 'a', role: 'player', online: true, score: 500, choice: null },
    { id: 'b', role: 'player', online: true, score: 400, choice: null, bombHitRound: 3 },
    { id: 'c', role: 'player', online: true, score: 300, choice: 1 },
    { id: 'd', role: 'player', online: false, score: 250, choice: null },
    { id: 'e', role: 'player', online: true, score: 100, choice: null },
    { id: 'w', role: 'spectator', online: true, score: 900, choice: null },
  ];
  assert.equal(defaultTarget(ps, 'a', 3)?.id, 'e', 'skips attacker, already hit, answered, offline and spectators');
  assert.equal(defaultTarget(ps, 'e', 3)?.id, 'a', 'now the leader is the default');
  assert.equal(defaultTarget(ps, 'a', 4)?.id, 'b', 'a new card clears the skip');
  assert.equal(defaultTarget([ps[0]!], 'a', 1), null);
});

test('reasons shown in the greyed target list', () => {
  assert.equal(whyNotTargetable({ id: 'a', role: 'player', score: 1, choice: null }, 'a'), 'That is you');
  assert.equal(whyNotTargetable({ id: 'b', role: 'player', online: false, score: 1, choice: null }, 'a'), 'Offline');
  assert.equal(whyNotTargetable({ id: 'b', role: 'player', score: 1, choice: 2 }, 'a'), 'Already answered');
  assert.equal(whyNotTargetable({ id: 'b', role: 'player', score: 1, choice: null }, 'a'), null);
});

test('judge: catch beats shield beats hit; answered players are not hit', () => {
  const b = mk({ x0: 0.5, vx: 0 });
  const ring = { x: 0.5, t: 0 };
  assert.equal(judge({ bomb: b, target: { choice: null, shield: true }, ring, radius: 0.15, magnet: false }), 'caught');
  assert.equal(judge({ bomb: b, target: { choice: null, shield: true }, ring: { x: 0.05, t: 0 }, radius: 0.15, magnet: false }), 'shield');
  assert.equal(judge({ bomb: b, target: { choice: null }, ring: { x: 0.05, t: 0 }, radius: 0.15, magnet: false }), 'hit');
  assert.equal(judge({ bomb: b, target: { choice: null }, ring: undefined, radius: 0.15, magnet: false }), 'hit');
  assert.equal(judge({ bomb: b, target: { choice: 0 }, ring, radius: 0.15, magnet: false }), 'fizzled');
});
