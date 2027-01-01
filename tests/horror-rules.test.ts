import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../src/server/horror.ts';
import { horrorCheck, horrorLight, horrorTick, hzEvent, isAnswerRight, mineView, startRound } from '../src/server/rooms.ts';
import { WORDS } from '../src/client/lib/words.ts';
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
  hz.monster = { edge: 'right', slot: 0, at: NOW, linger: 8000 };
  assert.equal(H.check(hz, 'top', NOW + 100, true), 'closed');
  assert.equal(H.check(hz, 'left', NOW + 100, true), 'empty');
  assert.equal(H.check(hz, 'right', NOW + 200, true), 'cooldown');
  assert.equal(H.check(hz, 'right', NOW + 600, true), 'caught');
  assert.equal(hz.monster, null);
  assert.equal(H.check(hz, 'left', NOW + 2000, false), 'off', 'nothing to check in the Reveal');
});

test('the view says which edge rattles and which hole it is in (shown only when the lantern lights it), plus the late glance', () => {
  const hz = H.newHz(0, NOW, 1);
  hz.edges.top = 2;
  hz.monster = { edge: 'top', slot: 1, at: NOW, linger: 8000 };
  const v = H.hzView(hz, NOW + 1000, 0)!;
  assert.equal(v.threat, true);
  assert.equal(v.threatEdge, 'top');
  assert.equal(v.threatSlot, 1);
  assert.equal(v.graceLeftMs, null, 'not spotted yet');
  assert.equal(v.glance, null);
  assert.equal(H.hzView(hz, NOW + 5300, 0)!.glance, 'top', 'final 35 percent: a nervous glance');
  assert.equal(H.hzView(hz, NOW + 7900, 1.5)!.glance, null, 'strong players stay non-directional');
});

test('each open edge has as many holes as it is wide; the monster climbs into one of them', () => {
  const hz = H.newHz(0, NOW, 1);
  hz.edges = { left: 3, right: 1, top: 0, bottom: 2 };
  assert.equal(H.holes(hz).length, 6);
  for (let i = 0; i < 40; i++) {
    hz.monster = null; hz.nextAt = 0; hz.lunges = 0;
    H.tick(hz, { now: NOW + i, round: 1, z: 0, live: true, answered: false });
    const m = hz.monster!;
    assert.ok(m.slot >= 0 && m.slot < hz.edges[m.edge], `slot ${m.slot} on ${m.edge}`);
  }
});

test('shining the lantern on a hole is free: no oil, never a miss; lighting the monster starts a 1.2 to 2 s grace window', () => {
  const hz = H.newHz(0, NOW, 1);
  hz.edges = { left: 2, right: 1, top: 0, bottom: 0 };
  hz.monster = { edge: 'left', slot: 1, at: NOW, linger: 8000 };
  assert.equal(H.light(hz, 'left', 0, NOW + 10, true), 'empty');
  assert.equal(H.light(hz, 'right', 0, NOW + 10, true), 'empty');
  assert.equal(hz.emptyAt, 0, 'looking is not a miss');
  assert.equal(H.light(hz, 'left', 1, NOW + 100, true, fixed(0)), 'revealed');
  assert.equal(H.light(hz, 'left', 1, NOW + 300, true), 'seen', 'only the first look starts the window');
  assert.equal(hz.monster!.graceMs, H.GRACE_MIN_MS);
  const v = H.hzView(hz, NOW + 600, 0)!;
  assert.equal(v.graceLeftMs, H.GRACE_MIN_MS - 500);
  assert.equal(H.light(hz, 'left', 1, NOW, false), 'off', 'nothing in the Reveal');
  const g = H.newHz(0, NOW, 1); g.monster = { edge: 'left', slot: 0, at: NOW, linger: 8000 };
  H.light(g, 'left', 0, NOW, true, fixed(0.999));
  assert.ok(g.monster!.graceMs! <= H.GRACE_MAX_MS && g.monster!.graceMs! >= H.GRACE_MIN_MS);
});

test('spotted and left too long, it scurries to another hole, so a late strike on the old hole misses', () => {
  const hz = H.newHz(0, NOW, 1, fixed(0));
  hz.edges = { left: 2, right: 1, top: 0, bottom: 0 };
  hz.monster = { edge: 'left', slot: 0, at: NOW, linger: 8000 };
  H.light(hz, 'left', 0, NOW + 100, true, fixed(0));
  assert.equal(H.tick(hz, { now: NOW + 100 + H.GRACE_MIN_MS - 1, round: 1, z: 0, live: true, answered: false }), null, 'still inside the window');
  assert.equal(H.tick(hz, { now: NOW + 100 + H.GRACE_MIN_MS, round: 1, z: 0, live: true, answered: false }, fixed(0)), 'scurry');
  const m = hz.monster!;
  assert.ok(m.edge !== 'left' || m.slot !== 0, 'it moved');
  assert.equal(m.at, NOW, 'same linger clock');
  assert.equal(hz.scurriedAt, NOW + 100 + H.GRACE_MIN_MS);
  hz.lastCheckAt = 0;
  assert.equal(H.check(hz, 'left', NOW + 2000, true, Math.random, 0), 'empty', 'the old hole is empty now');
  // with a single hole there is nowhere to go: it stays, and the window resets
  const one = H.newHz(-1.5, NOW, 1);
  one.monster = { edge: 'left', slot: 0, at: NOW, linger: 8000 };
  H.light(one, 'left', 0, NOW, true, fixed(0));
  assert.equal(H.tick(one, { now: NOW + H.GRACE_MIN_MS, round: 1, z: -1.5, live: true, answered: false }), null);
  assert.equal(one.monster!.revealedAt, undefined);
});

test('a strike names the hole: the right hole catches it (+15 oil, the widest breach narrows), the wrong hole on the same edge misses (-5)', () => {
  const a = seat('a'); const r = room([a]);
  horrorTick(r);
  a.hz.edges = { left: 2, right: 3, top: 0, bottom: 0 };
  a.hz.monster = { edge: 'left', slot: 1, at: Date.now(), linger: 8000 };
  a.lanternPct = 80;
  assert.equal(horrorCheck(r, a, 'left', Date.now(), 0), 'empty');
  assert.equal(a.lanternPct, 75);
  a.hz.lastCheckAt = 0;
  assert.equal(horrorCheck(r, a, 'left', Date.now(), 1), 'caught');
  assert.equal(a.lanternPct, 90);
  assert.equal(a.hz.edges.right, 2, 'the widest breach closed by one');
});

test('the lantern costs nothing on a real room', () => {
  const a = seat('a'); const r = room([a]);
  horrorTick(r);
  a.hz.monster = { edge: 'left', slot: 0, at: Date.now(), linger: 8000 };
  a.lanternPct = 50;
  assert.equal(horrorLight(r, a, 'left', 0), 'revealed');
  assert.equal(horrorLight(r, a, 'right', 0), 'empty');
  assert.equal(a.lanternPct, 50);
});

test('Reveal: nothing new starts and nothing drains, but an owed scare still fires and then clears', () => {
  const hz = H.newHz(0, NOW, 1);
  hz.monster = { edge: 'left', slot: 0, at: NOW, linger: 8000 };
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
  a.hz.monster = { edge: 'left', slot: 0, at: Date.now() - 20_000, linger: 8000 };
  horrorTick(r);
  assert.equal(a.lanternPct, 80);
  assert.equal(a.horrorBonusCanceled, true);
  assert.ok(a.hz.pendingScareAt > Date.now(), 'the scare is owed, not instant');
  assert.equal(b.lanternPct, 100, 'the other player is untouched');
  b.hz.monster = { edge: 'left', slot: 0, at: Date.now(), linger: 8000 };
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

test('the next card keeps the lantern oil (no reset) and clears the blackout; assembly Recall scores via assembledWord', () => {
  const a = seat('a', { lanternPct: 18, horrorBlackoutUntil: Date.now() + 1000 });
  const r = room([a], { lanternPct: 18, round: 1, queue: {}, seenIds: [], revealVotes: {}, recallIndices: [0], recallKind: 'assembly' });
  r.content = { word: { form: '手紙' } };
  a.assembledWord = '手紙';
  a.choice = -1;
  assert.equal(isAnswerRight(r, a), true);
  startRound(r, 2, 0, [...WORDS]);
  assert.equal(a.lanternPct, 18, 'the oil carries over');
  assert.equal(a.horrorBlackoutUntil, undefined);
  assert.equal(r.lanternPct, 18);
});

test('persistent oil: it starts at 100 on Round 1 only, then carries from card to card (and through the Reveal) until a catch gives 15 back', () => {
  const a = seat('a', { lanternPct: undefined });
  const r = room([a], { phase: 'reveal', round: 0, queue: {}, seenIds: [], recallIndices: [], total: 10, revealVotes: {}, bombs: [] });
  startRound(r, 1, 0, WORDS);
  assert.equal(a.lanternPct, 100, 'a new game starts full');
  assert.equal(r.lanternPct, 100);
  hzEvent(r, a, 'EMPTY_EDGE_TAP');
  hzEvent(r, a, 'LUNGE');
  assert.equal(a.lanternPct, 75, 'a miss (-5) and a lunge (-20)');
  r.phase = 'reveal';
  horrorTick(r);
  assert.equal(a.lanternPct, 75, 'the Reveal changes nothing');
  startRound(r, 2, 0, WORDS);
  assert.equal(a.lanternPct, 75, 'card 2 carries the oil over');
  assert.equal(r.lanternPct, 75);
  r.reading = false; // the host has finished reading: the clock is running
  a.hz.monster = { edge: 'left', slot: 0, at: Date.now(), linger: 8000 };
  a.hz.edges.left = 1;
  assert.equal(horrorCheck(r, a, 'left', Date.now(), 0), 'caught');
  assert.equal(a.lanternPct, 90, 'a catch gives 15 back');
  startRound(r, 3, 0, WORDS);
  assert.equal(a.lanternPct, 90);
  // a rematch begins again at Round 1: full oil
  startRound(r, 1, 0, WORDS);
  assert.equal(a.lanternPct, 100);
});
