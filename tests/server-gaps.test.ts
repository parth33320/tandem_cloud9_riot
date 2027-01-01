import test from 'node:test';
import assert from 'node:assert/strict';
import { horrorCheck, horrorLight, hzEvent, mineView } from '../src/server/rooms.ts';
import * as H from '../src/server/horror.ts';
import { MAX_RING_RADIUS, WIDE_CATCH_FACTOR, inRing, ringRadius } from '../src/shared/bombs.ts';
import { computeLobbyBellCurve } from '../src/server/room-logic.js';
import { consumeOAuthState, createOAuthState, getExpectedOrigin, isAllowedRequestOrigin, parseCookieHeader, serializeOAuthCookie } from '../src/server/oauth.ts';
// Gap audit: edge cases the other server suites did not pin down.
type Seat = Record<string, any>;
const seat = (id: string, over: Seat = {}): Seat => ({ id, name: id, role: 'player', dir: 'zh2ja', lang: null, score: 100, choice: null, hints: [], online: true, hasHorrorVow: true, lanternPct: 50, ...over });
const room = (seats: Seat[], over: Seat = {}): any => ({ code: 'GAP', phase: 'question', round: 3, reading: false, horrorMode: true, players: new Map(seats.map((s) => [s.id, s])), bombs: [], rings: {}, shortBets: [], matchLedger: [], ...over });

test('a watcher (spectator) gets no private horror view and cannot check or light a breach', () => {
  const now = 1_000_000;
  const watcher = seat('w', { role: 'spectator', hz: H.newHz(0, now, 3, () => 0.5) });
  const r = room([seat('a', { hz: H.newHz(0, now, 3, () => 0.5) }), watcher]);
  const before = JSON.stringify(watcher.hz);
  assert.equal(horrorCheck(r, watcher as any, 'left', now), 'off');
  assert.equal(horrorLight(r, watcher as any, 'left', 0, now), 'off');
  assert.equal(JSON.stringify(watcher.hz), before, 'nothing changed');
  assert.equal(mineView(r, 'w')!.hz, null, 'no hz in a watcher snapshot');
  assert.ok(mineView(r, 'a')!.hz, 'the player still gets theirs');
});

test('at 0% oil: a blackout and an owed scare, never negative oil; in the Reveal nothing drains', () => {
  const now = 2_000_000;
  const p = seat('a', { lanternPct: 3, hz: H.newHz(0, now, 3, () => 0.5) });
  const r = room([p, seat('b')]);
  let blackouts = 0;
  for (let i = 0; i < 20; i++) { const res = hzEvent(r, p as any, 'EMPTY_EDGE_TAP', now + i * 1000); if (res?.blackoutTriggered) blackouts++; assert.ok(p.lanternPct >= 0, `never negative (${p.lanternPct})`); }
  assert.ok(blackouts >= 1, 'running out of oil blacks out');
  assert.ok(p.hz.pendingScareAt > 0, 'a scare is owed for it');
  r.phase = 'reveal';
  const oil = p.lanternPct;
  for (const e of ['EMPTY_EDGE_TAP', 'WRONG_ANSWER', 'BOMB_HIT', 'SLOT_SPIN']) hzEvent(r, p as any, e, now + 60_000);
  assert.equal(p.lanternPct, oil, 'the Reveal never drains');
  assert.equal(horrorCheck(r, p as any, 'left', now + 61_000), 'off', 'and nothing can be checked');
});

test('ring size follows the z-score: a lower z gets a wider paddle and a bigger ring, capped; Wide Catch scales it; client and server agree', () => {
  const curve = computeLobbyBellCurve([{ id: 'low', score: 0 }, { id: 'mid', score: 500 }, { id: 'high', score: 1000 }]) as any;
  const w = (id: string) => curve.byId[id].paddleWidthPct as number;
  assert.ok(w('low') > w('mid') && w('mid') > w('high'), `${w('low')} > ${w('mid')} > ${w('high')}`);
  assert.ok(ringRadius(w('low'), false) > ringRadius(w('high'), false));
  for (const pct of [0, 10, 30, 60, 100, 500]) {
    const r = ringRadius(pct, false), wide = ringRadius(pct, true);
    assert.ok(r > 0 && r <= MAX_RING_RADIUS, `radius capped for ${pct}%`);
    assert.ok(wide <= MAX_RING_RADIUS);
    if (r * WIDE_CATCH_FACTOR <= MAX_RING_RADIUS) assert.ok(Math.abs(wide - r * WIDE_CATCH_FACTOR) < 1e-9, 'Wide Catch is the factor');
  }
  // the same inRing decides on both sides (the client imports this module too)
  const ring = { x: 0.5, y: 1 };
  assert.equal(inRing(0.5 + ringRadius(30, false) * 0.9, 1, ring, ringRadius(30, false)), true);
  assert.equal(inRing(0.5 + ringRadius(30, false) * 1.2, 1, ring, ringRadius(30, false)), false);
});

test('OAuth state: single use, a wrong nonce is rejected, secure cookies, and only our own origin may log out', () => {
  const { state, nonce } = createOAuthState();
  assert.equal(consumeOAuthState(state, 'wrong-nonce'), false, 'mismatch rejected');
  assert.equal(consumeOAuthState(state, nonce), false, 'a state is gone after one try');
  const fresh = createOAuthState();
  assert.equal(consumeOAuthState(fresh.state, fresh.nonce), true);
  assert.equal(consumeOAuthState(fresh.state, fresh.nonce), false, 'single use');
  assert.equal(consumeOAuthState(undefined, 'x'), false);
  assert.equal(consumeOAuthState('unknown', 'x'), false);
  const cookie = serializeOAuthCookie('oauth_session', 'a b;c', '/', 60);
  for (const part of ['HttpOnly', 'Secure', 'SameSite=None', 'Path=/', 'Max-Age=60']) assert.ok(cookie.includes(part), part);
  assert.ok(cookie.startsWith('oauth_session=a%20b%3Bc'), 'the value is encoded');
  assert.deepEqual(parseCookieHeader('a=1; b=x%20y'), { a: '1', b: 'x y' });
  assert.equal(isAllowedRequestOrigin(getExpectedOrigin()), true);
  for (const bad of [undefined, '', 'https://evil.example', `${getExpectedOrigin()}.evil.example`, 'null']) assert.equal(isAllowedRequestOrigin(bad), false, String(bad));
});
