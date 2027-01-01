import { test, expect, type APIRequestContext } from '@playwright/test';
/**
 * The real server's HTTP API (no browser): input validation, requests out of phase, the question-phase anti-cheat
 * rule, auth errors and the AI rate limit. Runs against the dev server on port 3000 (standalone ./devvit-shim).
 */
const post = (r: APIRequestContext, url: string, data: Record<string, unknown> = {}) => r.post(url, { data });
async function room(r: APIRequestContext) {
  const res = await post(r, '/api/rooms', {});
  expect(res.status()).toBe(201);
  const { code } = await res.json();
  const a = `a${Date.now()}`, b = `b${Date.now()}`;
  await post(r, `/api/rooms/${code}/join`, { playerId: a, name: 'Alice' });
  await post(r, `/api/rooms/${code}/join`, { playerId: b, name: 'Bob' });
  return { code: code as string, a, b };
}
const state = async (r: APIRequestContext, code: string, id: string) => (await (await r.get(`/api/rooms/${code}/state?playerId=${id}`)).json()).state;

test('missing rooms and bad codes: 404, never a crash; codes are cleaned before use', async ({ request }) => {
  expect((await request.get('/api/rooms/ZZZZ9')).status()).toBe(404);
  expect((await request.get('/api/rooms/ZZZZ9/state')).status()).toBe(404);
  expect((await post(request, '/api/rooms/ZZZZ9/start', { playerId: 'x' })).status()).toBe(404);
  expect((await post(request, '/api/rooms/ZZZZ9/next', { playerId: 'x' })).status()).toBe(404);
  const weird = await request.get(`/api/rooms/${encodeURIComponent('<script>')}/state`);
  expect(weird.status()).toBe(404);
  expect(await weird.text()).not.toContain('<script>');
});

test('joining twice keeps one seat; requests out of phase or from the wrong seat change nothing', async ({ request }) => {
  const { code, a, b } = await room(request);
  await post(request, `/api/rooms/${code}/join`, { playerId: a, name: 'Alice' });
  let s = await state(request, code, a);
  expect(s.players.filter((p: { name: string }) => p.name === 'Alice')).toHaveLength(1);
  // in the waiting room: no answers, hints, bombs or votes
  for (const [path, data] of [['answer', { choice: 1 }], ['hint', { kind: 'eliminate' }], ['bomb', { targetId: b }], ['reveal-vote', { perk: 'SWAP', delta: 1 }]] as const) {
    await post(request, `/api/rooms/${code}/${path}`, { playerId: a, ...data });
  }
  s = await state(request, code, a);
  expect(s.phase).toBe('waiting');
  expect(s.players.every((p: { choice: unknown }) => p.choice === null)).toBe(true);
  // only the host starts the game
  await post(request, `/api/rooms/${code}/start`, { playerId: b });
  expect((await state(request, code, a)).phase).toBe('waiting');
  await post(request, `/api/rooms/${code}/start`, { playerId: a });
  s = await state(request, code, a);
  expect(s.phase).toBe('question');
  // the question never carries the answer: not in the state, not in the card, not in either language's set
  expect(s.correct).toBe(-1);
  expect(s.correctZh).toBe(-1);
  expect(s.content?.correct).toBeUndefined();
  expect(s.content?.zh?.correct).toBeUndefined();
  expect(JSON.stringify(s)).not.toMatch(/"correct":\s*[0-3]\b/);
  // a Reveal vote in the question, and a non-host Next, do nothing
  await post(request, `/api/rooms/${code}/reveal-vote`, { playerId: a, perk: 'SWAP', delta: 1 });
  await post(request, `/api/rooms/${code}/next`, { playerId: b });
  s = await state(request, code, a);
  expect(s.round).toBe(1);
  expect(Object.keys(s.revealVotes ?? {})).toHaveLength(0);
  // a bad choice index or unknown hint kind is refused or clamped, never crashing the room
  expect((await post(request, `/api/rooms/${code}/hint`, { playerId: a, kind: 'nonsense' })).status()).toBe(200);
  expect((await state(request, code, a)).players.find((p: { name: string }) => p.name === 'Alice').hints ?? []).toEqual([]);
});

test('a missing word is a clean 404 (no stack trace); a bad id is refused', async ({ request }) => {
  const res = await request.get('/api/words/99999999');
  expect(res.status()).toBe(404);
  expect(await res.text()).not.toMatch(/at \w+ \(|node_modules/);
  expect([400, 404]).toContain((await request.get('/api/words/not-a-number')).status());
  expect((await request.get('/api/words/1')).ok()).toBe(true);
});

test('/api/glyphs: Chinese/Japanese characters only (12 at most), cached by the browser, and a clean "missing" answer without a database', async ({ request }) => {
  expect((await request.get('/api/glyphs')).status()).toBe(400);
  expect((await request.get('/api/glyphs?chars=abc<script>')).status()).toBe(400);
  expect((await request.get(`/api/glyphs?chars=${'字'.repeat(70)}`)).status()).toBe(400);
  const res = await request.get(`/api/glyphs?chars=${encodeURIComponent('手紙x手')}`);
  expect(res.status()).toBe(200);
  expect(res.headers()['cache-control']).toMatch(/public, max-age=\d+/);
  const j = await res.json();
  expect([...Object.keys(j.glyphs), ...j.missing].sort()).toEqual(['手', '紙'].sort());
});

test('auth: /api/me needs a login, logout needs our own origin', async ({ request }) => {
  expect((await request.get('/api/me')).status()).toBe(401);
  expect((await request.post('/api/auth/logout', { headers: { origin: 'https://evil.example' } })).status()).toBe(403);
  expect((await request.post('/api/auth/logout', { headers: {} })).status()).toBe(403);
});

test('AI: the gameplay hint never calls Gemini (deterministic fallback without a DB), and /generate is rate limited', async ({ request }) => {
  const hint = await (await post(request, '/api/ai/hint', { wordKey: '手紙', meaning: 'letter' })).json();
  expect(['db-cache', 'fallback']).toContain(hint.source);
  expect(typeof hint.hint).toBe('string');
  expect((await post(request, '/api/ai/hint', {})).status()).toBe(400);
  expect((await post(request, '/api/ai/generate', { prompt: '' })).status()).toBe(400);
  let limited = false;
  for (let i = 0; i < 32 && !limited; i++) limited = (await post(request, '/api/ai/generate', { prompt: 'hi' })).status() === 429;
  expect(limited, 'more than 30 a minute is refused').toBe(true);
});
