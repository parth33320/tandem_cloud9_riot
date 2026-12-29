import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../src/server/horror.ts';
import { horrorCheck, horrorTick, hzEvent, mineView } from '../src/server/rooms.ts';
import { PROFILES, simulate } from '../scripts/horror-sim.ts';
// Horror Mode rework: per-player monsters, four edge breaches, blind checks, owed jumpscares.
const NOW = 1_700_000_000_000;
const fixed = (v: number) => () => v;

test('the first card opens one or two narrow breaches; behind players start with one', () => {
  assert.deepEqual(H.openEdges(H.newHz(0, NOW, 1)), ['left', 'right']);
  assert.deepEqual(H.openEdges(H.newHz(-1.5, NOW, 1)), ['left']);
});

test('wrong guesses, spins and lifelines widen a breach, then open the next edge left, right, top, bottom', () => {
  const hz = H.newHz(0, NOW, 1);
  assert.equal(H.widen(hz, 0), 'left'); assert.equal(hz.edges.left, 2);
  assert.equal(H.widen(hz, 0), 'right'); assert.equal(hz.edges.right, 2);
  assert.equal(H.widen(hz, 0), 'top'); assert.equal(hz.edges.top, 1);
  assert.equal(H.widen(hz, 0), 'top'); assert.equal(H.widen(hz, 0), 'bottom');
  for (let i = 0; i < 20; i++) H.widen(hz, 0);
  assert.deepEqual(hz.edges, { left: 3, right: 3, top: 3, bottom: 3 }, 'capped at 3');
  const behind = H.newHz(-1.5, NOW, 1);
  for (let i = 0; i < 20; i++) H.widen(behind, -1.5);
  assert.ok(Object.values(behind.edges).every((w) => w <= 2), 'behind players never get the widest breaches');
});

test('a catch or a clean Recall narrows the widest breach, but the last breach never closes', () => {
  const hz = H.newHz(0, NOW, 1);
  hz.edges = { left: 1, right: 3, top: 2, bottom: 0 };
  assert.equal(H.narrow(hz), 'right'); assert.equal(hz.edges.right, 2);
  hz.edges = { left: 1, right: 0, top: 0, bottom: 0 };
  assert.equal(H.narrow(hz), null);
  assert.equal(hz.edges.left, 1);
});

test('linger follows the z-score: behind +1.5 s, strong -1.5 s, never under 3.8 s', () => {
  assert.equal(H.lingerFor(1, 0), 8500);
  assert.equal(H.lingerFor(1, -1), 10000);
  assert.equal(H.lingerFor(5, 1.2), 5500);
  assert.equal(H.lingerFor(9, 2), 4000);
  assert.ok([1, 5, 9].every((r) => [-3, 0, 3].every((z) => H.lingerFor(r, z) >= H.MIN_LINGER_MS)));
});

test('a monster left alone lunges after its linger, owes a delayed scare, and lunges at most twice a card, 2 s apart', () => {
  const hz = H.newHz(0, NOW, 1, fixed(0));
  let t = hz.nextAt;
  assert.equal(H.tick(hz, { now: t, round: 1, z: 0, live: true, answered: false }, fixed(0)), 'spawn');
  const linger = hz.monster!.linger;
  assert.equal(H.tick(hz, { now: t + linger - 1, round: 1, z: 0, live: true, answered: false }), null);
  t += linger;
  assert.equal(H.tick(hz, { now: t, round: 1, z: 0, live: true, answered: false }, fixed(0)), 'lunge');
  assert.ok(hz.pendingScareAt >= t + H.SCARE_DELAY_MIN_MS && hz.pendingScareAt <= t + H.SCARE_DELAY_MAX_MS, 'the scare comes 1.5 to 6 s later');
  assert.equal(hz.pendingKind, 'lunge');
  assert.ok(hz.nextAt - t >= H.LUNGE_COOLDOWN_MS);
  t = hz.nextAt;
  H.tick(hz, { now: t, round: 1, z: 0, live: true, answered: false }, fixed(0));
  t += hz.monster!.linger;
  assert.equal(H.tick(hz, { now: t, round: 1, z: 0, live: true, answered: false }, fixed(0)), 'lunge');
  assert.equal(H.tick(hz, { now: t + 60_000, round: 1, z: 0, live: true, answered: false }), null, 'no third lunge this card');
  assert.equal(hz.monster, null);
  assert.equal(H.tick(hz, { now: t + 61_000, round: 2, z: 0, live: true, answered: false }), null, 'a new card resets the count');
  assert.equal(hz.lunges, 0);
});

test('checks are blind taps: the right edge catches it, an empty or closed edge does not, and taps have a short cooldown', () => {
  const hz = H.newHz(0, NOW, 1);
  hz.monster = { edge: 'right', at: NOW, linger: 8000 };
  assert.equal(H.check(hz, 'top', NOW + 100, true), 'closed');
  assert.equal(H.check(hz, 'left', NOW + 100, true), 'empty');
  assert.equal(H.check(hz, 'right', NOW + 200, true), 'cooldown');
  assert.equal(H.check(hz, 'right', NOW + 600, true), 'caught');
  assert.equal(hz.monster, null);
  assert.equal(H.check(hz, 'left', NOW + 2000, false), 'off', 'nothing to check in the Reveal');
});

test('the screen never learns where the monster is, except a late glance for behind and average players', () => {
  const hz = H.newHz(0, NOW, 1);
  hz.monster = { edge: 'top', at: NOW, linger: 8000 };
  const early = H.hzView(hz, NOW + 1000, 0)!;
  assert.equal(early.threat, true);
  assert.equal(early.glance, null);
  const { edges: _edges, ...rest } = early;
  assert.ok(!JSON.stringify(rest).includes('top'), 'no monster edge anywhere in the view');
  assert.equal(H.hzView(hz, NOW + 5300, 0)!.glance, 'top', 'final 35 percent: a nervous glance');
  assert.equal(H.hzView(hz, NOW + 5300, -1)!.glance, 'top');
  assert.equal(H.hzView(hz, NOW + 7900, 1.5)!.glance, null, 'strong players stay non-directional');
});

test('Reveal: nothing new starts and nothing drains, but an owed scare still fires and then clears', () => {
  const hz = H.newHz(0, NOW, 1);
  hz.monster = { edge: 'left', at: NOW, linger: 8000 };
  H.owe(hz, NOW, 'blackout', fixed(0));
  const due = hz.pendingScareAt;
  assert.equal(H.tick(hz, { now: NOW + 100, round: 1, z: 0, live: false, answered: false }), null);
  assert.equal(hz.monster, null, 'the monster leaves when the Reveal starts');
  assert.equal(H.hzView(hz, NOW + 100, 0)!.scareInMs, due - NOW - 100, 'the owed scare is still on its way');
  H.tick(hz, { now: due + 2000, round: 1, z: 0, live: false, answered: false });
  assert.equal(hz.pendingScareAt, 0);
});

type Seat = Record<string, any>;
const seat = (id: string, over: Seat = {}): Seat => ({ id, name: id, role: 'player', dir: 'zh2ja', lang: null, score: 100, choice: null, hints: [], online: true, socketId: 's', isBot: false, hasHorrorVow: true, lanternPct: 100, ...over });
const room = (seats: Seat[], over: Seat = {}): any => ({
  code: 'HZ', phase: 'question', round: 2, reading: false, players: new Map(seats.map((s) => [s.id, s])), horrorMode: true,
  bombs: [], rings: {}, stickyLockOn: {}, shortBets: [], correct: 1, content: { zh: { correct: 1 } }, baseDeadline: Date.now() + 15000, recallIndices: [], total: 10, ...over,
});

test('on a room: each player has their own monster; a lunge costs 20 oil and the Horror bonus; checks pay +15 or cost 5', () => {
  const a = seat('a'), b = seat('b');
  const r = room([a, b]);
  horrorTick(r);
  assert.ok(a.hz && b.hz && a.hz !== b.hz, 'separate monsters');
  a.hz.monster = { edge: 'left', at: Date.now() - 20_000, linger: 8000 };
  horrorTick(r);
  assert.equal(a.lanternPct, 80);
  assert.equal(a.horrorBonusCanceled, true);
  assert.ok(a.hz.pendingScareAt > Date.now(), 'the scare is owed, not instant');
  assert.equal(b.lanternPct, 100, 'the other player is untouched');
  b.hz.monster = { edge: 'left', at: Date.now(), linger: 8000 };
  assert.equal(horrorCheck(r, b, 'right'), 'empty');
  assert.equal(b.lanternPct, 95);
  b.hz.lastCheckAt = 0;
  assert.equal(horrorCheck(r, b, 'left'), 'caught');
  assert.equal(b.lanternPct, 100);
  const view = mineView(r, 'b')!;
  assert.ok(view.hz && 'edges' in view.hz && view.hz.threat === false);
});

test('a blackout resets the oil to 30 at once and owes a delayed scare', () => {
  const a = seat('a', { lanternPct: 5 });
  const r = room([a]);
  hzEvent(r, a, 'BOMB_HIT');
  assert.equal(a.lanternPct, 30);
  assert.ok(a.hz.pendingScareAt > Date.now());
  assert.equal(a.hz.pendingKind, 'blackout');
});

test('balance: ignoring the monster always hurts more than an empty check, and stacked drains stay survivable', () => {
  assert.ok(H.LUNGE_OIL > H.EMPTY_OIL * 3);
  const [behind, average, strong] = PROFILES.map((p) => simulate(p, 200));
  assert.ok(average!.blackoutsPerGame <= 0.6, `average ${average!.blackoutsPerGame}`);
  assert.ok(behind!.blackoutsPerGame <= 2.5, `behind ${behind!.blackoutsPerGame}`);
  assert.ok(strong!.blackoutsPerGame < average!.blackoutsPerGame);
});
