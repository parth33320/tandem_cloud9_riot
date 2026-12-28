import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../src/shared/killer.ts';
import { getRoomBellCurve, killerAtReveal, killerJoin } from '../src/server/rooms.ts';

const P = (id: string, score: number, over: Record<string, unknown> = {}) => ({ id, name: id.toUpperCase(), score, role: 'player', online: true, isBot: false, ...over });
const NOW = 1_700_000_000_000;

test('it appears once, on card 3, in live multiplayer games only', () => {
  const ps = [P('a', 100), P('b', 50)];
  const base = { round: 3, spawned: false, daily: false, practice: false, players: ps };
  assert.equal(K.shouldSpawn(base), true);
  assert.equal(K.shouldSpawn({ ...base, round: 2 }), false);
  assert.equal(K.shouldSpawn({ ...base, round: 4 }), false);
  assert.equal(K.shouldSpawn({ ...base, spawned: true }), false, 'once per game');
  assert.equal(K.shouldSpawn({ ...base, daily: true }), false, 'not in the Daily');
  assert.equal(K.shouldSpawn({ ...base, practice: true }), false, 'not in practice');
  assert.equal(K.shouldSpawn({ ...base, players: [P('a', 100)] }), false, 'multiplayer only');
});

test('it starts in last place and hunts the player just above it', () => {
  const ps = [P('a', 300), P('b', 120), P('c', 40), P('d', 200)];
  const k = K.spawnKiller(3, ps, NOW);
  assert.ok(k.score < 40, 'below the last player');
  assert.equal(k.huntedId, 'c');
  assert.equal(k.pool, 0);
});

test('each card it takes 10 percent from the hunted player, moves above them and hunts the next one', () => {
  const ps = [P('a', 300), P('b', 120), P('c', 40), P('d', 200)];
  const k = K.spawnKiller(3, ps, NOW);
  let r = K.atReveal(k, 3, ps);
  assert.deepEqual(r.took, { victimId: 'c', amount: 4 });
  assert.equal(ps[2]!.score, 36);
  assert.equal(k.pool, 4);
  assert.ok(k.score > 36 && k.score < 120, 'now above c, below b');
  assert.equal(k.huntedId, 'b');
  r = K.atReveal(k, 4, ps);
  assert.deepEqual(r.took, { victimId: 'b', amount: 12 });
  assert.equal(k.huntedId, 'd');
  r = K.atReveal(k, 5, ps);
  assert.equal(r.took?.victimId, 'd');
  assert.equal(k.huntedId, 'a');
  r = K.atReveal(k, 6, ps); // takes from the leader and now nobody is above it
  assert.equal(r.took?.victimId, 'a');
  assert.equal(r.left, 'top', 'at the top it leaves');
  assert.equal(k.active, false);
  assert.equal(K.atReveal(k, 7, ps).took, null, 'a gone bot takes nothing');
});

test('it is gone by the end of card 8 even if it has not reached the top', () => {
  const ps = Array.from({ length: 12 }, (_, i) => P(`p${i}`, 100 + i * 50));
  const k = K.spawnKiller(3, ps, NOW);
  let left: string | null = null;
  for (let round = 3; round <= 8 && k.active; round++) left = K.atReveal(k, round, ps).left;
  assert.equal(k.active, false);
  assert.equal(left, 'time');
});

test('a hunted player with no points loses nothing; the bot still moves up', () => {
  const ps = [P('a', 0), P('b', 90)];
  const k = K.spawnKiller(3, ps, NOW);
  assert.equal(k.huntedId, 'a');
  assert.deepEqual(K.atReveal(k, 3, ps).took, { victimId: 'a', amount: 0 });
  assert.equal(k.huntedId, 'b');
});

test('one tap joins, nobody joins twice, three helpers defeat it and share what it took', () => {
  const ps = [P('a', 300), P('b', 120), P('c', 40), P('d', 200), P('bot1', 10, { isBot: true })];
  const k = K.spawnKiller(3, ps, NOW);
  k.pool = 100;
  assert.deepEqual(K.join(k, 'a', ps), { joined: true, hits: 1, defeated: false, payouts: {} });
  assert.equal(K.join(k, 'a', ps).joined, false, 'a second tap does nothing');
  assert.equal(K.join(k, 'nobody', ps).joined, false);
  assert.equal(K.join(k, 'b', ps).defeated, false);
  const before = ps.reduce((s, p) => s + p.score, 0);
  const res = K.join(k, 'bot1', ps); // a bot joins the same way
  assert.equal(res.defeated, true);
  assert.equal(k.active, false);
  assert.equal(k.gone, 'defeated');
  const paid = Object.values(res.payouts).reduce((s, n) => s + n, 0);
  assert.equal(paid, 100, 'everything it took is shared out, nothing lost or created');
  assert.equal(ps.reduce((s, p) => s + p.score, 0), before + 100);
  assert.deepEqual(Object.keys(res.payouts).sort(), ['a', 'b', 'bot1']);
  for (const v of Object.values(res.payouts)) assert.ok(v === 33 || v === 34);
  assert.equal(K.join(k, 'c', ps).joined, false, 'after it is gone Team Up does nothing');
});

test('bots tap Team Up on their own timer, like a person', () => {
  const ps = [P('a', 300), P('b1', 10, { isBot: true }), P('b2', 20, { isBot: true })];
  const k = K.spawnKiller(3, ps, NOW, () => 0.5);
  assert.deepEqual(K.botsReadyToJoin(k, NOW), []);
  assert.deepEqual(K.botsReadyToJoin(k, NOW + 60_000).sort(), ['b1', 'b2']);
  K.join(k, 'b1', ps);
  assert.deepEqual(K.botsReadyToJoin(k, NOW + 60_000), ['b2']);
});

test('the bot is not a player: it is not in the z-score, tiers or rankings and can never win', () => {
  const seats = new Map(['a', 'b', 'c'].map((id, i) => [id, { ...P(id, 100 + i * 100), socketId: 's' }]));
  const room: any = { code: 'T', phase: 'question', round: 3, players: seats, bombs: [], matchLedger: [], killer: null };
  const before = getRoomBellCurve(room);
  room.killer = K.spawnKiller(3, [...seats.values()] as any[], NOW);
  room.killer.pool = 500; room.killer.score = 1e6; // even a huge pile of points
  const after = getRoomBellCurve(room);
  assert.deepEqual(Object.keys(after!.byId).sort(), ['a', 'b', 'c']);
  assert.equal(after!.mean, before!.mean);
  assert.equal(after!.stdDev, before!.stdDev);
  assert.equal(room.players.has('killer'), false);
  const winner = [...room.players.values()].sort((x: any, y: any) => y.score - x.score)[0];
  assert.equal(winner.id, 'c');
});

test('server: the Reveal take and the Team Up payout are recorded, and a join outside a card does nothing', () => {
  const seats = new Map(['a', 'b', 'c', 'd'].map((id, i) => [id, { ...P(id, 50 + i * 100), socketId: 's' }]));
  const room: any = { code: 'T', phase: 'reveal', round: 3, players: seats, bombs: [], matchLedger: [], killer: null };
  room.killer = K.spawnKiller(3, [...seats.values()] as any[], NOW);
  const fx: Array<() => Promise<unknown>> = [];
  killerAtReveal(room, fx);
  assert.equal(room.players.get('a').score, 45);
  assert.equal(room.matchLedger.at(-1).delta, -5);
  assert.ok(fx.length >= 1);
  assert.equal(killerJoin(room, fx, 'b'), true);
  assert.equal(killerJoin(room, fx, 'c'), true);
  assert.equal(killerJoin(room, fx, 'd'), true);
  assert.equal(room.killer.active, false);
  assert.ok(room.matchLedger.some((e: any) => /defeated/.test(e.label) && e.delta > 0));
  room.phase = 'waiting';
  assert.equal(killerJoin(room, fx, 'a'), false);
});

test('bots can supply at most two hits, so a player always has to land the third', () => {
  const ps = [P('h', 10), ...Array.from({ length: 19 }, (_, i) => P(`bot${i}`, 20 + i, { isBot: true }))];
  const k = K.spawnKiller(3, ps, NOW);
  assert.equal(Object.keys(k.botJoinAt).length, 2);
  for (const id of K.botsReadyToJoin(k, NOW + 120_000)) K.join(k, id, ps);
  assert.equal(k.helpers.length, 2);
  assert.equal(k.active, true, 'still alive: it needs a player');
  assert.equal(K.join(k, 'h', ps).defeated, true);
});
test('bots tap Team Up even though their seats are stored as offline; a person who left cannot', () => {
  const ps = [P('h', 10), P('gone', 20, { online: false }), P('bot1', 30, { isBot: true, online: false })];
  const k = K.spawnKiller(3, ps, NOW);
  assert.equal(K.join(k, 'bot1', ps).joined, true);
  assert.equal(K.join(k, 'gone', ps).joined, false);
});