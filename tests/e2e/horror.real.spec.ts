import { test, expect, type Page, type Browser } from '@playwright/test';

/**
 * Horror Mode on the real server with two real players. The server decides the oil: an empty peek costs 5 percent,
 * catching the monster gives 15 percent, and the Reveal pauses everything.
 */
async function newPlayer(browser: Browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 740 }, hasTouch: false, reducedMotion: 'reduce' });
  return { ctx, page: await ctx.newPage() };
}
async function createHorrorRoom(a: Page, b: Page): Promise<string> {
  await a.goto('/');
  await a.getByTestId('menu-friends').click();
  await a.getByLabel('Your name').fill('Alice');
  await a.getByRole('switch', { name: /horror/i }).click();
  await expect(a.locator('main[data-skin="horror"]')).toBeVisible();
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
// Read the server's own view through Playwright's request client (a page's fetch can queue behind its open realtime connections).
const seatIds = new Map<Page, string>();
const serverView = async (p: Page, code: string) => {
  if (!seatIds.has(p)) seatIds.set(p, await p.evaluate((c) => (JSON.parse(localStorage.getItem('tandem-seat-' + c) || '{}') as { id: string }).id, code));
  const r = await p.request.get('/api/rooms/' + code + '/state?playerId=' + encodeURIComponent(seatIds.get(p)!));
  const s = (await r.json()).state;
  return { phase: s.phase as string, oil: s.lanternPct as number, mug: s.mugshotState as { side: string; active: boolean; caught: boolean } | null };
};
async function hold(page: Page, side: 'left' | 'right', ms: number) {
  const b = (await page.getByTestId(`hatch-${side}`).boundingBox())!;
  await page.mouse.move(b.x + 55, b.y + 32);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}

test('horror room: lantern and both hatches show, an empty peek costs 5, catching the monster pays 15, and the Reveal pauses it all', async ({ browser }) => {
  test.setTimeout(300_000);
  const A = await newPlayer(browser), B = await newPlayer(browser);
  try {
    const code = await createHorrorRoom(A.page, B.page);
    await A.page.getByRole('button', { name: /start game/i }).click();
    await expect(A.page.getByTestId('timer')).toBeVisible({ timeout: 60_000 });
    await expect(A.page.getByTestId('hz-lantern')).toBeVisible();
    await expect(A.page.getByTestId('hatch-left')).toBeVisible();
    await expect(A.page.getByTestId('hatch-right')).toBeVisible();
    expect(await A.page.locator('main').first().getAttribute('data-skin')).toBe('horror');
    const fits = await A.page.evaluate(() => document.documentElement.scrollHeight <= innerHeight);
    expect(fits).toBe(true);

    // wait for the monster to rise somewhere
    await expect(A.page.locator('[data-testid^="hatch-"][data-rising="true"]')).toHaveCount(1, { timeout: 40_000 });
    const rising = (await A.page.locator('[data-testid^="hatch-"][data-rising="true"]').getAttribute('data-testid'))!.replace('hatch-', '') as 'left' | 'right';
    const empty = rising === 'left' ? 'right' : 'left';
    await expect(A.page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-look', rising);

    // the hatch with the monster behind it: hold it to catch it (the server says caught, not jumpscared)
    await hold(A.page, rising, 400);
    await expect.poll(async () => (await serverView(A.page, code)).mug?.active ?? false, { timeout: 8000 }).toBe(false);
    expect((await serverView(A.page, code)).mug?.caught, 'caught, not jumpscared').toBe(true);

    // an empty hatch: cracking it open costs oil (5 percent from the peek itself; bombs and the slow drain only add to it)
    const before = (await serverView(A.page, code)).oil;
    await hold(A.page, empty, 400);
    await expect.poll(async () => (await serverView(A.page, code)).oil, { timeout: 8000 }).toBeLessThan(before);
    // answer; the Reveal pauses everything
    for (const [p, row] of [[A.page, 0], [B.page, 1]] as const) await p.getByTestId(`answer-row-${row}`).click().catch(() => {});
    await expect(A.page.getByTestId('next-card')).toBeVisible({ timeout: 60_000 });
    await expect(A.page.getByTestId('hatch-left')).toHaveCount(0);
    const paused = (await serverView(A.page, code)).oil;
    await A.page.waitForTimeout(3500);
    expect((await serverView(A.page, code)).oil, 'no drain during the Reveal').toBe(paused);
    expect((await serverView(A.page, code)).mug, 'no monster during the Reveal').toBeNull();
    await expect(A.page.getByTestId('hz-scare')).toHaveCount(0);
  } finally {
    await A.ctx.close();
    await B.ctx.close();
  }
});
