import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPerk, bombsFor, fateChosenFor, launchBomb, mineView, perkPlan, privateView, redactForViewer, resolveBombs, rewindParallelFuture, tryMoodFlip } from '../src/server/rooms.ts';
import * as B from '../src/shared/bombs.ts';

// Stage 2 server rules on a plain room object (no network). The real two-player flow is in tests/e2e.
type Seat = Record<string, any>;
const seat = (id: string, name: string, score: number, over: Seat = {}): Seat => ({
  id, name, role: 'player', dir: 'zh2ja', lang: null, score, choice: null, hints: [], online: true, socketId: `s-${id}`, isBot: false, ...over,
});
function room(seats: Seat[], over: Seat = {}): any {
  return {
    code: 'TEST', phase: 'question', round: 3, reading: false, players: new Map(seats.map((s) => [s.id, s])),
    bombs: [], rings: {}, stickyLockOn: {}, shortBets: [], correct: 2, content: { zh: { correct: 1 } }, horrorMode: false, ...over,
  };
}
const fxList = () => { const fx: Array<() => Promise<unknown>> = []; return fx; };
const NOW = 1_700_000_000_000;

test('a bomb goes to ONE player: the chosen one, else the highest ranked who can be hit, never the thrower', () => {
  const r = room([seat('a', 'Ann', 500), seat('b', 'Bob', 400), seat('c', 'Cy', 100)]);
  const d = launchBomb(r, NOW, { throwerId: 'a', source: 'shop' })!;
  assert.equal(d.targetId, 'b', 'default: best ranked player except the thrower');
  const chosen = launchBomb(r, NOW, { throwerId: 'a', targetId: 'c', source: 'shop' })!;
  assert.equal(chosen.targetId, 'c', 'a chosen target wins over the default');
  assert.equal(launchBomb(r, NOW, { throwerId: 'a', targetId: 'a', source: 'shop' }), null, 'cannot target yourself');
});

test('only the targeted player sees a bomb; everyone sees the hazard', () => {
  const r = room([seat('a', 'Ann', 500), seat('b', 'Bob', 400), seat('c', 'Cy', 100)]);
  launchBomb(r, NOW, { throwerId: 'a', targetId: 'b', source: 'shop' });
  assert.equal(bombsFor(r, 'b').length, 1);
  assert.equal(bombsFor(r, 'a').length, 0, 'the thrower does not see it');
  assert.equal(bombsFor(r, 'c').length, 0, 'a third player does not see it');
  r.bombs.push(B.spawnBomb({ id: 'hz', throwerId: 'a', targetId: null, source: 'hazard', now: NOW, fallSec: 2.2 }));
  for (const id of ['a', 'b', 'c']) assert.equal(bombsFor(r, id).filter((x) => x.hazard).length, 1);
  const seen = bombsFor(r, 'b')[0]!;
  assert.deepEqual(Object.keys(seen).sort(), ['fromId', 'fromName', 'hazard', 'id', 'landAt', 'returned', 'source', 'spawnedAt', 'vx', 'x0']);
});

test('after a hit, default bombs skip that player until the next card', () => {
  const r = room([seat('a', 'Ann', 500), seat('b', 'Bob', 400), seat('c', 'Cy', 100)]);
  const bomb = launchBomb(r, NOW, { throwerId: 'a', source: 'shop' })!;
  assert.equal(bomb.targetId, 'b');
  resolveBombs(r, fxList(), bomb.landAt + 1);
  assert.equal(r.players.get('b').bombHitRound, 3);
  assert.ok(r.players.get('b').inkUntil > bomb.landAt, 'ink for four seconds');
  assert.equal(r.players.get('b').inkUntil - (bomb.landAt + 1), 4000);
  assert.equal(launchBomb(r, bomb.landAt + 2, { throwerId: 'a', source: 'slot' })!.targetId, 'c', 'next default skips the player just hit');
  r.round = 4;
  assert.equal(launchBomb(r, bomb.landAt + 3, { throwerId: 'a', source: 'slot' })!.targetId, 'b', 'a new card clears it');
});

test('a catch sends the bomb back to the thrower once; the thrower catches it or gets inked', () => {
  const r = room([seat('a', 'Ann', 500), seat('b', 'Bob', 400)]);
  const bomb = launchBomb(r, NOW, { throwerId: 'a', targetId: 'b', source: 'shop' })!;
  r.bombs = [{ ...bomb, x0: 0.5, vx: 0 }];
  r.rings.b = { x: 0.5, t: NOW };
  const landed = bomb.landAt + 1;
  resolveBombs(r, fxList(), landed);
  assert.equal(r.players.get('b').bombHitRound, undefined, 'catcher is not hit');
  assert.equal(r.bombs.length, 1);
  const back = r.bombs[0];
  assert.equal(back.targetId, 'a');
  assert.equal(back.returned, true);
  assert.equal(back.throwerId, 'b');
  // thrower misses: inked
  resolveBombs(r, fxList(), back.landAt + 1);
  assert.equal(r.bombs.length, 0);
  assert.ok(r.players.get('a').inkUntil > 0, 'thrower inked');
  // second game: thrower catches the returned bomb; it is gone and does not bounce again
  const r2 = room([seat('a', 'Ann', 500), seat('b', 'Bob', 400)]);
  const b2 = launchBomb(r2, NOW, { throwerId: 'a', targetId: 'b', source: 'shop' })!;
  r2.bombs = [{ ...b2, x0: 0.5, vx: 0 }]; r2.rings.b = { x: 0.5, t: NOW };
  resolveBombs(r2, fxList(), b2.landAt + 1);
  const back2 = r2.bombs[0];
  r2.bombs = [{ ...back2, x0: 0.3, vx: 0 }]; r2.rings.a = { x: 0.3, t: NOW };
  resolveBombs(r2, fxList(), back2.landAt + 1);
  assert.equal(r2.bombs.length, 0, 'no second return');
  assert.equal(r2.players.get('a').inkUntil, undefined);
  assert.equal(r2.players.get('b').inkUntil, undefined);
});

test('a shield cracks instead of the hit; an answered player is not hit; the catch is checked against the server ring', () => {
  const r = room([seat('a', 'Ann', 500), seat('b', 'Bob', 400, { shield: true, hasShield: true }), seat('c', 'Cy', 100, { choice: 1 })]);
  const bomb = launchBomb(r, NOW, { throwerId: 'a', targetId: 'b', source: 'shop' })!;
  resolveBombs(r, fxList(), bomb.landAt + 1);
  assert.equal(r.players.get('b').shield, false);
  assert.equal(r.players.get('b').inkUntil, undefined);
  assert.equal(launchBomb(r, NOW, { throwerId: 'a', targetId: 'c', source: 'shop' }), null, 'answered players cannot be picked');
  // a ring that "teleported" is clamped by the server, so it cannot be under the bomb in time
  const step = B.stepRing({ x: 0.1, t: NOW }, 0.9, NOW + 30);
  assert.equal(step.rejected, true);
});

test('the Overclock hazard falls on everyone, a catch only stops it for that player', () => {
  const r = room([seat('a', 'Ann', 500), seat('b', 'Bob', 400)]);
  const hz = B.spawnBomb({ id: 'hz', throwerId: 'a', targetId: null, source: 'hazard', now: NOW, fallSec: 2.2 });
  r.bombs = [{ ...hz, x0: 0.5, vx: 0 }];
  r.rings.b = { x: 0.5, t: NOW };
  (r.players.get('a') as any).triggerFlag = true;
  resolveBombs(r, fxList(), hz.landAt + 1);
  assert.ok(r.players.get('a').inkUntil > 0, 'owner is hit too');
  assert.equal(r.players.get('b').inkUntil, undefined, 'the catcher is safe');
  assert.equal(r.bombs.length, 0, 'a hazard is never sent back');
});

test('Disarm sees held bombs: a bomb the target already threw makes them disarmable, and breaks it', () => {
  const r = room([seat('a', 'Ann', 100, { activePerk: 'DISARM' }), seat('b', 'Bob', 500), seat('c', 'Cy', 400)]);
  assert.equal(perkPlan(r, r.players.get('a'))!.target, null, 'nobody holds anything');
  assert.match(perkPlan(r, r.players.get('a'))!.reason!, /Nobody holds/);
  launchBomb(r, NOW, { throwerId: 'c', targetId: 'b', source: 'shop' });
  const plan = perkPlan(r, r.players.get('a'))!;
  assert.equal(plan.target?.id, 'c', 'the thrower is holding a bomb in the air');
  assert.equal(applyPerk(r, fxList(), 'a'), true);
  assert.equal(r.bombs.length, 0, 'the held bomb broke');
  assert.equal(r.players.get('a').activePerk, null);
  // a shield counts too and the highest ranked target wins
  const r2 = room([seat('a', 'Ann', 100, { activePerk: 'DISARM' }), seat('b', 'Bob', 500, { shield: true }), seat('c', 'Cy', 400, { shield: true })]);
  assert.equal(perkPlan(r2, r2.players.get('a'))!.target?.id, 'b');
  r2.stickyLockOn.a = 'c';
  assert.equal(perkPlan(r2, r2.players.get('a'))!.target?.id, 'c', 'a chosen lock-on wins');
});

test('Plan 1 Peek: anonymous per-option pick/hover counts from every rival (never names, never the right answer)', () => {
  const r = room([seat('a', 'Ann', 100, { activePerk: 'MIND_PEEK' }), seat('b', 'Bob', 500)]);
  // nobody has picked or pressed an option yet: falls back to removing one wrong answer on my own card
  assert.equal(perkPlan(r, r.players.get('a'))!.target !== null, true, 'usable as an eliminate while nobody picked');
  assert.equal(applyPerk(r, fxList(), 'a'), true);
  assert.equal(r.players.get('a').disabledChoices.length, 1, 'eliminates one wrong answer');
  assert.notEqual(r.players.get('a').disabledChoices[0], r.correct, 'never the right answer');
  assert.equal(r.players.get('a').mindPeekCounts, undefined, 'no counts when nobody picked');
  // a rival pressing C: counts [0,0,1,0] land on the player who peeked
  const r2 = room([seat('a', 'Ann', 100, { activePerk: 'MIND_PEEK' }), seat('b', 'Bob', 500, { hoveredChoice: 2 })]);
  assert.equal(applyPerk(r2, fxList(), 'a'), true);
  assert.deepEqual(r2.players.get('a').mindPeekCounts, [0, 0, 1, 0]);
  assert.ok((r2.players.get('a').mindPeekUntil ?? 0) > Date.now());
  assert.equal(r2.players.get('b').mindPeekCounts, undefined, 'the target is never told');
  assert.equal((r2.players.get('a').disabledChoices ?? []).length, 0, 'counts path does not eliminate');
  // after they lock in, the locked answer wins over the pressed one
  const r3 = room([seat('a', 'Ann', 100, { activePerk: 'MIND_PEEK' }), seat('b', 'Bob', 500, { hoveredChoice: 1, choice: 3 }), seat('c', 'Cy', 50, { choice: 3 })]);
  assert.equal(applyPerk(r3, fxList(), 'a'), true);
  assert.deepEqual(r3.players.get('a').mindPeekCounts, [0, 0, 0, 2]);
});

test('Plan 1 Peek fallback: removes one wrong answer from my own card when no rival has picked', () => {
  const r = room([seat('a', 'Ann', 100, { activePerk: 'MIND_PEEK', dir: 'zh2ja' }), seat('b', 'Bob', 500, { dir: 'ja2zh' })]);
  assert.equal(applyPerk(r, fxList(), 'a'), true);
  const gone = r.players.get('a').disabledChoices;
  assert.equal(gone.length, 1);
  assert.notEqual(gone[0], r.correct, 'never the right answer');
  // a Chinese-guessing player is protected against removing their own right answer (zh set has its own correct index)
  const r2 = room([seat('a', 'Ann', 100, { activePerk: 'MIND_PEEK', dir: 'ja2zh' }), seat('b', 'Bob', 500, { dir: 'zh2ja' })]);
  for (let i = 0; i < 20; i++) { r2.players.get('a').activePerk = 'MIND_PEEK'; r2.players.get('a').disabledChoices = []; applyPerk(r2, fxList(), 'a'); assert.notEqual(r2.players.get('a').disabledChoices[0], 1); }
});

test('Swap moves my cursor trick to the highest ranked player it works on; greyed with a reason when nobody', () => {
  const hex = { type: 'HEAVY_CURSOR', until: Date.now() + 30_000 };
  const r = room([seat('a', 'Ann', 100, { activePerk: 'SWAP', cursorHex: hex }), seat('b', 'Bob', 500), seat('c', 'Cy', 400)]);
  assert.equal(perkPlan(r, r.players.get('a'))!.target?.id, 'b');
  assert.equal(applyPerk(r, fxList(), 'a'), true);
  assert.equal(r.players.get('b').cursorHex.type, 'HEAVY_CURSOR');
  assert.equal(r.players.get('a').cursorHex, null);
  const r2 = room([seat('a', 'Ann', 100, { activePerk: 'SWAP' }), seat('b', 'Bob', 500)]);
  assert.match(perkPlan(r2, r2.players.get('a'))!.reason!, /nothing to swap/i);
  assert.equal(applyPerk(r2, fxList(), 'a'), false);
  assert.equal(r2.players.get('a').activePerk, 'SWAP', 'the perk is kept');
  // Plan 1: SWAP also deflects an incoming bomb in flight aimed at this seat onto the target
  const r3 = room([seat('a', 'Ann', 100, { activePerk: 'SWAP' }), seat('b', 'Bob', 500)]);
  const incoming = launchBomb(r3, Date.now(), { throwerId: 'b', targetId: 'a', source: 'shop' })!;
  assert.equal(perkPlan(r3, r3.players.get('a'))!.target?.id, 'b', 'incoming bomb makes SWAP usable');
  assert.equal(applyPerk(r3, fxList(), 'a'), true);
  assert.equal(r3.bombs[0].targetId, 'b', 'the bomb is redirected to the swap target');
  assert.equal(r3.bombs[0].id, incoming.id);
  assert.equal(r3.players.get('a').activePerk, null);
});

test('what a seat learns about itself stays private: perk target, short bet, default bomb target', () => {
  const r = room([seat('a', 'Ann', 100, { activePerk: 'DISARM' }), seat('b', 'Bob', 500, { shield: true })]);
  r.shortBets = [{ bettorId: 'a', targetId: 'b' }];
  assert.equal(mineView(r, 'a')!.shortBet, true);
  assert.equal(mineView(r, 'b')!.shortBet, false, 'the person bet against is not told');
  assert.equal(mineView(r, 'a')!.perkPlan!.target?.id, 'b');
  assert.equal(mineView(r, 'b')!.perkPlan, null);
  assert.equal(mineView(r, 'a')!.defaultTarget?.id, 'b');
});

test('Seal Fate: only the owner is told the chosen perk', () => {
  const r: any = { activeFate: { ownerId: 'a', perk: 'TIME_STEAL', targets: { b: 2 }, round: 4 } };
  assert.equal(fateChosenFor(r, 'a'), 'TIME_STEAL');
  assert.equal(fateChosenFor(r, 'b'), undefined);
  assert.equal(fateChosenFor(r, null), undefined);
  assert.equal(fateChosenFor({ activeFate: null } as any, 'a'), undefined);
});

test('other players never receive what someone is pressing, their held perk or their Peek result; spectators still watch live picks', () => {
  const mk = () => ({ id: 'b', choice: 2, hoveredChoice: 1, activePerk: 'MIND_PEEK', mindPeekFlash: { peekedChoice: 1 }, disabledChoices: [0], hints: ['ai'], cursorHex: { type: 'HEAVY_CURSOR' } });
  const forPlayer = redactForViewer(mk(), 'b', 'a', 'player', 'question');
  assert.equal(forPlayer.choice, -1, 'only "answered"');
  for (const k of ['hoveredChoice', 'activePerk', 'mindPeekFlash', 'disabledChoices', 'hints']) assert.equal((forPlayer as any)[k], undefined, k);
  assert.ok((forPlayer as any).cursorHex, 'a cursor trick is public (it is animated on their name)');
  assert.equal(redactForViewer(mk(), 'b', 'a', 'player', 'reveal').choice, 2, 'picks are public once the card is revealed');
  assert.equal(redactForViewer(mk(), 'b', 'w', 'spectator', 'question').choice, 2, 'watchers see live picks');
  const own = mk();
  assert.equal(redactForViewer(own, 'b', 'b', 'player', 'question').hoveredChoice, 1, 'you keep your own');
  assert.equal(redactForViewer({ id: 'b', choice: null } as any, 'b', 'a', 'player', 'question').choice, null);
});
test('each seat gets only its own private view: bombs aimed at it, its perk target and its sealed fate', () => {
  const r = room([seat('a', 'Ann', 100, { activePerk: 'DISARM' }), seat('b', 'Bob', 500, { shield: true })], { activeFate: { ownerId: 'a', perk: 'HEAVY_CURSOR', targets: { b: 1 }, round: 4 } });
  launchBomb(r, NOW, { throwerId: 'a', targetId: 'b', source: 'shop' });
  const forA = privateView(r, 'a'), forB = privateView(r, 'b');
  assert.equal(forA.fateChosen, 'HEAVY_CURSOR');
  assert.equal(forB.fateChosen, undefined, 'the fate target only gets the warning');
  assert.equal(forA.bombs.length, 0);
  assert.equal(forB.bombs.length, 1);
  assert.equal(forA.mine?.perkPlan?.target?.id, 'b');
  assert.equal(forB.mine?.perkPlan, null);
  assert.equal(redactForViewer({ id: 'b', choice: 1 }, 'b', null, null, 'question').choice, -1, 'the shared broadcast never carries anyone\'s pick during a card');
});
test('bots are real targets even though their seats are stored as offline', () => {
  const r = room([seat('a', 'Ann', 100), seat('bot1', 'Kit', 500, { isBot: true, online: false }), seat('c', 'Cy', 50)]);
  const b = launchBomb(r, NOW, { throwerId: 'a', source: 'shop' })!;
  assert.equal(b.targetId, 'bot1', 'the highest ranked player who can be hit is a bot');
  assert.equal(B.whyNotTargetable({ id: 'x', role: 'player', online: false, score: 1, choice: null }, 'a'), 'Offline', 'a person who left is still offline');
});

test('Plan 1 MOOD_FLIP: a landing ink bomb becomes +30 pts (+15% Lantern in Horror) and never inks', () => {
  const r = room([seat('a', 'Ann', 500), seat('b', 'Bob', 400, { moodFlipActive: true, lanternPct: 70 })], { horrorMode: true });
  const bomb = launchBomb(r, NOW, { throwerId: 'a', targetId: 'b', source: 'shop' })!;
  resolveBombs(r, fxList(), bomb.landAt + 1);
  const b = r.players.get('b');
  assert.equal(b.inkUntil, undefined, 'no ink');
  assert.equal(b.bombHitRound, undefined, 'the hit never landed');
  assert.equal(b.moodFlipActive, false, 'mood flip is consumed');
  assert.equal(b.score, 430, '+30 pts');
  assert.equal(b.lanternPct, 85, '+15% lantern');
  // outside Horror mode only the +30 pts apply
  const r2 = room([seat('a', 'Ann', 500), seat('b', 'Bob', 400, { moodFlipActive: true })]);
  const b2 = launchBomb(r2, NOW, { throwerId: 'a', targetId: 'b', source: 'shop' })!;
  resolveBombs(r2, fxList(), b2.landAt + 1);
  assert.equal(r2.players.get('b').score, 430);
  assert.equal(r2.players.get('b').inkUntil, undefined);
});

test('Plan 1 PARALLEL_FUTURE: a hit inside the 10s window rewinds score, ink and hex to the snapshot', () => {
  const snap = { score: 400, lanternPct: null, inkUntil: 0, cursorHex: null, streak: 3, pendingScareAt: 0 };
  const r = room([seat('a', 'Ann', 500), seat('b', 'Bob', 0, {
    parallelFutureUntil: NOW + 5000,
    parallelFutureSnapshot: snap,
    cursorHex: { type: 'HEAVY_CURSOR', until: NOW + 99_999 },
  })]);
  const bomb = launchBomb(r, NOW, { throwerId: 'a', targetId: 'b', source: 'shop' })!;
  resolveBombs(r, fxList(), bomb.landAt + 1);
  const b = r.players.get('b');
  assert.equal(b.score, 400, 'score rewound to the snapshot');
  assert.equal(b.inkUntil, 0, 'no ink after the rewind');
  assert.equal(b.cursorHex, null, 'hex rewound to the snapshot');
  assert.equal(b.parallelFutureUntil, undefined, 'the window is consumed');
  assert.equal(b.parallelFutureSnapshot, null);
  // after the 10s window closes a hit lands normally
  const r2 = room([seat('a', 'Ann', 500), seat('b', 'Bob', 0, { parallelFutureUntil: NOW + 10, parallelFutureSnapshot: snap })]);
  const bomb2 = launchBomb(r2, NOW, { throwerId: 'a', targetId: 'b', source: 'shop' })!;
  resolveBombs(r2, fxList(), bomb2.landAt + 1);
  assert.ok(r2.players.get('b').inkUntil > 0, 'hit lands after expiry');
  assert.equal(r2.players.get('b').score, 0, 'no rewind');
});

test('Plan 1 helpers: tryMoodFlip pays +30 once; rewindParallelFuture cancels an owed jumpscare', () => {
  const r: any = room([seat('a', 'Ann', 100)]);
  const p: any = seat('a', 'Ann', 100, { moodFlipActive: true });
  assert.equal(tryMoodFlip(r, p), true);
  assert.equal(p.score, 130);
  assert.equal(tryMoodFlip(r, p), false, 'consumed');
  const p2: any = seat('b', 'Bob', 0, {
    parallelFutureUntil: Date.now() + 5000,
    parallelFutureSnapshot: { score: 200, lanternPct: 80, inkUntil: 0, cursorHex: null, streak: 2, pendingScareAt: 0 },
    hz: { pendingScareAt: 99999 },
  });
  r.horrorMode = true;
  r.players.set('b', p2);
  assert.equal(rewindParallelFuture(r, p2, Date.now()), true);
  assert.equal(p2.hz.pendingScareAt, 0, 'owed jumpscare cancelled');
  assert.equal(p2.lanternPct, 80, 'oil rewound');
  assert.equal(p2.score, 200);
  assert.equal(rewindParallelFuture(r, p2, Date.now()), false, 'one shot');
});