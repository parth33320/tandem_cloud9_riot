import test from 'node:test';
import assert from 'node:assert/strict';
import { BOMB_PAD, bombProgress, catchTime, ringAt, inRing, RING_LINE_Y, RING_MAX_Y,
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

test('2D ring: the speed limit counts both directions, measured on screen', () => {
  const k = 0.5; // the area above the line is half a card width tall
  const a = stepRing(undefined, 0.5, 1000, 1, k).ring;
  assert.equal(a.y, 1);
  // 0.3 across and 0.8 down (0.4 widths on screen): 0.5 widths in 0.3 s is allowed (limit 0.6 + tolerance)
  const ok = stepRing(a, 0.8, 1300, 1.8, k);
  assert.equal(ok.rejected, false);
  assert.equal(ok.ring.y, 1.8, 'the ring may go below the line, over the answer rows');
  const fast = stepRing(ok.ring, 0.8, 1320, 0, k); // 0.9 widths up in 0.02 s
  assert.equal(fast.rejected, true);
  assert.ok(fast.ring.y! > 1.4, 'clamped, not teleported');
  assert.equal(stepRing(ok.ring, 0.8, 9000, 99, k).ring.y, RING_MAX_Y, 'never below the bottom of the card');
  assert.equal(stepRing(ok.ring, 0.2, 9000).ring.y, 1.8, 'an x-only update keeps the height');
});

test('2D ring: a bomb is caught in the air when the ring sits in its path, using where the ring really was', () => {
  const b = spawnBomb({ id: 'b', throwerId: 'a', targetId: 'm', source: 'shop', now: 0, fallSec: 2, rng: () => 0.5 });
  const mid = 1000; // halfway down
  const x = bombX(b, mid);
  const k = 0.5, radius = 0.12;
  // The ring waits at the bomb's halfway point from the start: caught near t = 1000.
  const waiting = { x, y: 0.5, t: 0, k };
  const at = catchTime(b, waiting, radius, false);
  assert.ok(at > 0 && at <= mid + 40, `caught in the air at ${at}`);
  // Far away from the path all along: a miss, even though the line is not covered.
  assert.equal(catchTime(b, { x: foldX(x + 0.5), y: 0.5, t: 0, k }, radius, false), 0);
  // Down over the answer rows the ring is the spotlight: it cannot reach a bomb landing on the line.
  assert.equal(catchTime(b, { x: bombX(b, b.landAt), y: 2.2, t: 0, k }, radius, false), 0);
  // The trail: the ring was in the path only before the bomb got there, then moved away: a miss.
  const moved = { x: foldX(x + 0.5), y: 0.5, t: 400, k, trail: [{ x, y: 0.5, t: 0 }] };
  assert.equal(ringAt(moved, 200)!.x, x);
  assert.equal(ringAt(moved, 900)!.x, moved.x);
  assert.equal(catchTime(b, moved, radius, false), 0);
});

test('2D ring: on the line it still catches the bomb where it lands (the old rule holds)', () => {
  const b = spawnBomb({ id: 'b', throwerId: 'a', targetId: 'm', source: 'shop', now: 0, fallSec: 2, rng: () => 0.3 });
  const lx = bombX(b, b.landAt);
  assert.ok(isCaught(b, { x: lx, y: RING_LINE_Y, t: 0, k: 0.5 }, 0.1, false));
  assert.ok(isCaught(b, lx, 0.1, false));
  assert.ok(inRing(0.5, 1, { x: 0.5, y: 1.15 }, 0.1, 0.5), 'the ring reaches radius / k up and down');
  assert.ok(!inRing(0.5, 1, { x: 0.5, y: 1.3 }, 0.1, 0.5));
});

test('mid-air: a catch is found as soon as the bomb has entered the ring (judged up to now, not only at landing)', () => {
  const b = spawnBomb({ id: 'b', throwerId: 'a', targetId: 'm', source: 'shop', now: 0, fallSec: 2, rng: () => 0.5 });
  const x = bombX(b, 800);
  const ring = { x, y: bombProgress(b, 800), t: 0, k: 0.5 };
  assert.equal(catchTime(b, ring, 0.1, false, 300), 0, 'not yet at 300 ms');
  const at = catchTime(b, ring, 0.1, false, 1000);
  assert.ok(at > 0 && at <= 1000, `caught mid-air at ${at}`);
});

test('the bomb icon counts, not just its centre: a ring just short of the centre still catches it', () => {
  const b = spawnBomb({ id: 'b', throwerId: 'a', targetId: 'm', source: 'shop', now: 0, fallSec: 2, rng: () => 0.3 });
  const lx = bombX(b, b.landAt);
  const r = 0.1;
  assert.ok(isCaught(b, { x: lx + r + BOMB_PAD * 0.8, y: RING_LINE_Y, t: 0, k: 0.5 }, r, false), 'inside the padding');
  assert.ok(!isCaught(b, { x: lx + r + BOMB_PAD * 2, y: RING_LINE_Y, t: 0, k: 0.5 }, r, false), 'past the padding');
});
