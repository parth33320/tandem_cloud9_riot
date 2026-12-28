import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPerk, bombsFor, fateChosenFor, launchBomb, mineView, perkPlan, privateView, redactForViewer, resolveBombs } from '../src/server/rooms.ts';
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

test('Peek, same guess language: shows their pick before they lock in (the answer they press) and after', () => {
  const r = room([seat('a', 'Ann', 100, { activePerk: 'MIND_PEEK' }), seat('b', 'Bob', 500)]);
  assert.equal(perkPlan(r, r.players.get('a'))!.target, null, 'before they pressed anything there is nothing to see');
  assert.equal(applyPerk(r, fxList(), 'a'), false);
  assert.equal(r.players.get('a').activePerk, 'MIND_PEEK', 'the perk is kept');
  r.players.get('b').hoveredChoice = 2; // pressing C, not locked in yet
  assert.equal(applyPerk(r, fxList(), 'a'), true);
  assert.equal(r.players.get('a').mindPeekFlash.peekedChoice, 2, 'the flash lands on the player who peeked, not the target');
  assert.equal(r.players.get('b').mindPeekFlash, undefined);
  // after they lock in, the locked answer wins over the pressed one
  const r2 = room([seat('a', 'Ann', 100, { activePerk: 'MIND_PEEK' }), seat('b', 'Bob', 500, { hoveredChoice: 1, choice: 3 })]);
  assert.equal(applyPerk(r2, fxList(), 'a'), true);
  assert.equal(r2.players.get('a').mindPeekFlash.peekedChoice, 3);
});

test('Peek, different guess language: removes one wrong answer from my own card', () => {
  const r = room([seat('a', 'Ann', 100, { activePerk: 'MIND_PEEK', dir: 'zh2ja' }), seat('b', 'Bob', 500, { dir: 'ja2zh' })]);
  assert.equal(applyPerk(r, fxList(), 'a'), true);
  const gone = r.players.get('a').disabledChoices;
  assert.equal(gone.length, 1);
  assert.notEqual(gone[0], r.correct, 'never the right answer');
  assert.equal(r.players.get('a').mindPeekFlash, undefined);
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