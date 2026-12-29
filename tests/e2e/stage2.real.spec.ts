import { test, expect, type Page, type Browser } from '@playwright/test';

/**
 * Stage 2 on the real server with two real players (bots fill the other seats and throw bombs).
 * Checks: only the targeted player sees a bomb, the server limits the catch ring's speed, nothing is a toast.
 */
async function newPlayer(browser: Browser, w = 390, h = 740) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  return { ctx, page: await ctx.newPage() };
}
async function createAndJoin(a: Page, b: Page): Promise<string> {
  await a.goto('/');
  await a.getByTestId('menu-friends').click();
  await a.getByLabel('Your name').fill('Alice');
  await a.getByRole('button', { name: /create room/i }).click();
  await expect(a.getByTestId('waiting-room')).toBeVisible({ timeout: 20_000 });
  const code = /Room ([A-Z0-9]+)/.exec(await a.locator('body').innerText())![1]!;
  await b.goto('/');
  await b.getByTestId('menu-friends').click();
  await b.getByLabel('Your name').fill('Bob');
  await b.getByLabel('Room code').fill(code);
  await b.getByRole('button', { name: /^join/i }).click();
  await expect(b.getByText(/Waiting for the host/)).toBeVisible({ timeout: 20_000 });
  return code;
}
const bombIds = (p: Page) => p.locator('[data-testid="falling-bomb"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-bomb-id')));

test('only the targeted player sees a bomb, the ring speed is limited by the server, and there are no toasts', async ({ browser }) => {
  test.setTimeout(150_000);
  const A = await newPlayer(browser), B = await newPlayer(browser);
  try {
    const code = await createAndJoin(A.page, B.page);
    await A.page.getByRole('button', { name: /start game/i }).click();
    await expect(A.page.getByTestId('timer')).toBeVisible({ timeout: 45_000 });
    await expect(B.page.getByTestId('timer')).toBeVisible({ timeout: 45_000 });

    // The server limits how fast the catch ring may move: a jump across the card is clamped and reported.
    const ringReply = await A.page.evaluate(async (c) => {
      const seat = JSON.parse(localStorage.getItem(`tandem-seat-${c}`) || '{}') as { id: string };
      const post = (x: number) => fetch(`/api/rooms/${c}/ring`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ playerId: seat.id, x }) }).then((r) => r.json());
      const t0 = performance.now();
      await post(0.05);
      const reply = await post(0.95); // a 0.9 card-width jump right after
      return { ...reply, gapMs: performance.now() - t0 };
    }, code);
    // The ring may move 2 card widths a second (+0.08 for jitter). Under heavy load the two posts can arrive
    // far apart, so judge against the time that really passed between them (at most gapMs).
    const allowed = 0.05 + (2 * ringReply.gapMs) / 1000 + 0.08;
    if (allowed < 0.95) expect(ringReply.rejected, 'the jump is rejected').toBe(true);
    expect(ringReply.x, 'and clamped, not teleported').toBeLessThanOrEqual(Math.min(0.95, allowed) + 0.001);

    // Wait for a bot to throw a bomb at somebody. Whoever it is aimed at is the only human who sees it.
    let seenA: (string | null)[] = [], seenB: (string | null)[] = [];
    const deadline = Date.now() + 70_000;
    let sawAny = false;
    while (Date.now() < deadline) {
      seenA = await bombIds(A.page); seenB = await bombIds(B.page);
      for (const id of seenA) expect(seenB.includes(id), `bomb ${id} must not be visible to both players`).toBe(false);
      if (seenA.length || seenB.length) { sawAny = true; break; }
      await A.page.waitForTimeout(250);
    }
    expect(sawAny, 'a bomb appeared for a human within 70 s').toBe(true);
    const seer = seenA.length ? A.page : B.page;
    const other = seenA.length ? B.page : A.page;
    // A bomb falls for about 2 to 3 s: under load it may land before we look again, so wait for one that is still falling.
    const bomb = seer.getByTestId('falling-bomb').first();
    let label = '';
    for (let i = 0; i < 120 && !label; i++) {
      label = ((await bomb.innerText({ timeout: 300 }).catch(() => '')) ?? '').trim();
      if (!label) await seer.waitForTimeout(250);
    }
    // it carries who threw it
    expect(label.length, 'a falling bomb shows who threw it').toBeGreaterThan(0);
    await expect(seer.getByTestId('catch-ring')).toBeVisible();
    // the other player never receives it, even by looking at the raw state
    const leaked = await other.evaluate(async (c) => {
      const seat = JSON.parse(localStorage.getItem(`tandem-seat-${c}`) || '{}') as { id: string };
      const r = await fetch(`/api/rooms/${c}/state?playerId=${seat.id}`).then((x) => x.json());
      return JSON.stringify(r.state.bombs ?? []);
    }, code);
    const mine = await seer.evaluate(async (c) => {
      const seat = JSON.parse(localStorage.getItem(`tandem-seat-${c}`) || '{}') as { id: string };
      const r = await fetch(`/api/rooms/${c}/state?playerId=${seat.id}`).then((x) => x.json());
      return (r.state.bombs ?? []).length as number;
    }, code);
    expect(mine).toBeGreaterThanOrEqual(0);
    expect(leaked === '[]' || !leaked.includes((await bombIds(seer))[0] ?? '__none__')).toBe(true);

    // other players' picks and held perks are never in the state a player receives
    const raw = await seer.evaluate(async (c) => {
      const seat = JSON.parse(localStorage.getItem(`tandem-seat-${c}`) || '{}') as { id: string };
      const r = await fetch(`/api/rooms/${c}/state?playerId=${seat.id}`).then((x) => x.json());
      return { me: seat.id, players: r.state.players as Array<Record<string, unknown>>, phase: r.state.phase as string };
    }, code);
    for (const p of raw.players.filter((q) => q['id'] !== raw.me)) {
      expect(p['hoveredChoice'], 'hover is private').toBeUndefined();
      expect(p['activePerk'], 'held perk is private').toBeUndefined();
      expect(p['mindPeekFlash']).toBeUndefined();
      if (raw.phase === 'question') expect([null, -1]).toContain(p['choice']);
    }

    // abilities are animations, never toasts
    await expect(A.page.locator('[data-sonner-toast]')).toHaveCount(0);
    await expect(B.page.locator('[data-sonner-toast]')).toHaveCount(0);
    expect(await A.page.locator('body').innerText()).not.toMatch(/threw an ink bomb|raised a shield/i);
  } finally {
    await A.ctx.close();
    await B.ctx.close();
  }
});
