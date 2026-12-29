import { test, expect, type Page, type Browser } from '@playwright/test';

/**
 * The host voice on the real server with two real players. Under automation nothing is spoken out loud;
 * the app records what the host would have said in window.__tandemSpoken.
 */
async function newPlayer(browser: Browser, settings?: Record<string, unknown>) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 740 }, reducedMotion: 'reduce' });
  if (settings) await ctx.addInitScript((s) => localStorage.setItem('tandem-settings', JSON.stringify(s)), settings);
  return { ctx, page: await ctx.newPage() };
}
async function room(a: Page, b: Page) {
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
const spoken = (p: Page) => p.evaluate(() => (window as unknown as { __tandemSpoken?: string[] }).__tandemSpoken ?? []);
const wordOnCard = (p: Page) => p.locator('.tbl-word-text').innerText();

test('the host reads only the word; with "Read card aloud" off it reads nothing and the clock still starts', async ({ browser }) => {
  test.setTimeout(180_000);
  const A = await newPlayer(browser), B = await newPlayer(browser, { readCard: false });
  try {
    await room(A.page, B.page);
    await A.page.getByRole('button', { name: /start game/i }).click();
    await expect(A.page.getByTestId('timer')).toBeVisible({ timeout: 60_000 });
    await expect(B.page.getByTestId('timer')).toBeVisible({ timeout: 60_000 });
    const word = (await wordOnCard(A.page)).trim();
    const saidA = await spoken(A.page);
    expect(saidA, 'Alice heard the word').toContain(word);
    expect(saidA.some((t) => /^Round \d|Card \d|\bA, /.test(t)), 'no card number, no choices').toBe(false);
    const saidB = await spoken(B.page);
    expect(saidB.includes(word), 'Bob turned reading off').toBe(false);
    // the Settings sheet has the switch
    await B.page.getByTestId('settings-btn').click();
    await expect(B.page.getByRole('switch', { name: 'Read card aloud' })).toHaveAttribute('aria-checked', 'false');
    await B.page.keyboard.press('Escape');
    // the Reveal: the verdict first, and on a false friend the trap line after it (queued, not cut off)
    await A.page.getByTestId('answer-row-0').click();
    await B.page.getByTestId('answer-row-1').click().catch(() => {});
    await expect(A.page.getByTestId('next-card')).toBeVisible({ timeout: 60_000 });
    await expect.poll(async () => (await spoken(A.page)).some((t) => /correct answer is/i.test(t)), { timeout: 8000 }).toBe(true);
    const relation = await A.page.locator('.tbl-rel b').innerText().catch(() => '');
    if (/false/i.test(relation)) {
      await expect.poll(async () => (await spoken(A.page)).some((t) => /false friend trap/i.test(t)), { timeout: 8000 }).toBe(true);
      const said = await spoken(A.page);
      expect(said.findIndex((t) => /false friend trap/i.test(t))).toBeGreaterThan(said.findIndex((t) => /correct answer is/i.test(t)));
    }
  } finally {
    await A.ctx.close();
    await B.ctx.close();
  }
});
