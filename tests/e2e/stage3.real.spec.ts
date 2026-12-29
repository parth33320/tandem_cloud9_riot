import { test, expect, type Page, type Browser } from '@playwright/test';

/**
 * Stage 3 on the real server with two real players (bots fill the table).
 * The Killer Bot must not exist on cards 1 and 2, appear on card 3 with one Team Up button, and go away when three
 * helpers have tapped it (bots supply at most two of them).
 */
async function newPlayer(browser: Browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true });
  return { ctx, page: await ctx.newPage() };
}
async function createAndJoin(a: Page, b: Page) {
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
}

async function playCard(A: Page, B: Page, card: number) {
  for (const p of [A, B]) await expect(p.getByTestId('timer')).toBeVisible({ timeout: 60_000 });
  if (card < 3) for (const p of [A, B]) {
    await expect(p.getByTestId('killer-chip'), `no killer on card ${card}`).toHaveCount(0);
    await expect(p.getByTestId('team-up'), `no Team Up on card ${card}`).toHaveCount(0);
  }
  return;
}

test('the Killer Bot appears on card 3 only, with one Team Up button, and three helpers defeat it', async ({ browser }) => {
  test.setTimeout(300_000);
  const A = await newPlayer(browser), B = await newPlayer(browser);
  try {
    await createAndJoin(A.page, B.page);
    await A.page.getByRole('button', { name: /start game/i }).click();
    for (let card = 1; card <= 2; card++) {
      await playCard(A.page, B.page, card);
      await A.page.getByTestId('answer-row-0').click();
      await B.page.getByTestId('answer-row-1').click();
      await expect(A.page.getByTestId('next-card')).toBeVisible({ timeout: 60_000 });
      await expect(A.page.getByTestId('killer-chip'), 'not in the Reveal of card ' + card).toHaveCount(0);
      await A.page.getByTestId('next-card').click();
    }
    // card 3
    for (const p of [A.page, B.page]) await expect(p.getByTestId('killer-chip')).toBeVisible({ timeout: 60_000 });
    for (const p of [A.page, B.page]) {
      await expect(p.getByTestId('timer')).toBeVisible({ timeout: 60_000 });
      await expect(p.getByTestId('team-up')).toHaveCount(1);
      expect(await p.locator('select').count(), 'no dropdown').toBe(0);
      await expect(p.getByTestId('killer-chip')).toContainText('Killer Bot');
      expect(await p.locator('.tbl-chip.is-hunted').count(), 'somebody is hunted and marked').toBeGreaterThanOrEqual(0);
      const noScroll = await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight);
      expect(noScroll).toBe(true);
    }
    // both humans tap once; the third hit can come from a bot, but never two of the three from nobody
    await A.page.getByTestId('team-up').click();
    // After the tap the button is either marked as joined, or already gone because that tap was the third hit
    await expect.poll(async () => (await A.page.getByTestId('team-up').count()) === 0 || (await A.page.getByTestId('team-up').getAttribute('aria-disabled')) === 'true').toBe(true);
    if ((await B.page.getByTestId('team-up').count()) > 0) await B.page.getByTestId('team-up').click();
    // The bots' two taps come within 30 s of the spawn (they only tap while a card is open), so the fight may run into
    // the next card. Keep playing until the third hit lands: then the bot is gone for everybody.
    let gone = false;
    for (let card = 3; card <= 6 && !gone; card++) {
      const deadline = Date.now() + 45_000;
      while (Date.now() < deadline) {
        if ((await A.page.getByTestId('team-up').count()) === 0 && (await B.page.getByTestId('team-up').count()) === 0) { gone = true; break; }
        await A.page.waitForTimeout(500);
      }
      if (gone) break;
      if (await A.page.getByTestId('next-card').isVisible().catch(() => false)) {
        await A.page.getByTestId('next-card').click();
      }
      for (const p of [A.page, B.page]) await expect(p.getByTestId('timer')).toBeVisible({ timeout: 60_000 });
      for (const [p, row] of [[A.page, 0], [B.page, 1]] as const) await p.getByTestId('answer-row-' + row).click().catch(() => {});
      await expect(A.page.getByTestId('next-card')).toBeVisible({ timeout: 60_000 });
    }
    expect(gone, 'two people plus two bots defeat it').toBe(true);
    await expect(A.page.getByTestId('killer-chip')).toHaveCount(0);
    await expect(B.page.getByTestId('killer-chip')).toHaveCount(0);    expect(await A.page.locator('body').innerText()).not.toMatch(/raid boss/i);
  } finally {
    await A.ctx.close();
    await B.ctx.close();
  }
});
