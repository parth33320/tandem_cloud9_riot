import { test, expect, type Page } from '@playwright/test';
/**
 * Shell regressions: sheets must not push the table sideways, the home menu must not shift between
 * its three panels, the Horror switch must be reachable from Daily, and a touch screen draws no hand.
 */
const PHONE = { width: 390, height: 660 };
async function table(page: Page, scene: string, extra = '') {
  await page.setViewportSize(PHONE);
  await page.goto(`/test-harness/table.html?s=${scene}${extra}`);
  await expect(page.getByTestId('table-screen')).toBeVisible();
}
const mainBox = (page: Page) => page.locator('.tbl-col-main').boundingBox();

test('opening a sheet leaves the table column where it was', async ({ page }) => {
  await table(page, 'reveal', '&rs=8');
  const before = (await mainBox(page))!;
  for (const [btn, sheet] of [['chat-btn', 'chat-sheet'], ['react-btn', 'react-sheet'], ['votes-btn', 'votes-sheet']] as const) {
    await page.getByTestId(btn).click();
    await expect(page.getByTestId(sheet)).toBeVisible();
    const during = (await mainBox(page))!;
    expect(during.x, `${sheet} moved the table`).toBeCloseTo(before.x, 0);
    expect(during.width).toBeCloseTo(before.width, 0);
    const sb = (await page.getByTestId(sheet).boundingBox())!;
    expect(sb.x, `${sheet} is a fixed overlay inside the screen`).toBeGreaterThanOrEqual(0);
    expect(sb.x + sb.width).toBeLessThanOrEqual(PHONE.width + 1);
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 5);
    await expect(page.getByTestId(sheet)).toHaveCount(0);
  }
});

test('the settings sheet is an overlay too', async ({ page }) => {
  await table(page, 'question');
  const before = (await mainBox(page))!;
  await page.getByTestId('settings-btn').click();
  await expect(page.getByRole('switch', { name: /sound|mute|flash/i }).first()).toBeVisible();
  expect((await mainBox(page))!.x).toBeCloseTo(before.x, 0);
});

test('the home menu does not move between Daily, Friends and Past days', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  const parts = ['.home-stage', '.home-door', '[data-testid="menu-daily"]', '[data-testid="menu-friends"]', '[data-testid="menu-archive"]', '[data-testid="home-panel"]'];
  const snap = async () => Promise.all(parts.map(async (p) => { const b = (await page.locator(p).first().boundingBox())!; return [b.x, b.y, b.width, b.height].map(Math.round); }));
  const rects: number[][][] = [];
  for (const id of ['menu-daily', 'menu-friends', 'menu-archive', 'menu-daily']) {
    await page.getByTestId(id).click();
    await page.waitForTimeout(250);
    rects.push(await snap());
  }
  // The play seal moves with the pick, but nothing else may.
  for (const r of rects) expect(r).toEqual(rects[0]);
  const scroll = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  expect(scroll, 'no scrolling at 390x660').toBeLessThanOrEqual(0);
});

test('the Horror switch is on the menu for Daily as well as Friends', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/');
  await page.getByTestId('menu-daily').click();
  const sw = page.getByRole('switch', { name: /horror/i });
  await expect(sw).toBeVisible();
  await sw.click();
  await expect(page.getByTestId('home')).toHaveAttribute('data-skin', 'horror');
  await page.getByTestId('menu-friends').click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
});

test('a touch screen draws no hand cursor', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: PHONE, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto('/test-harness/table.html?s=question');
  await expect(page.getByTestId('table-screen')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await ctx.close();
});

test('Daily in horror mode opens a horror table that is not counted', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize(PHONE);
  await page.goto('/');
  await page.getByTestId('menu-daily').click();
  await page.getByRole('switch', { name: /horror/i }).click();
  await expect(page.getByTestId('home')).toHaveAttribute('data-skin', 'horror');
  await page.getByTestId('home-play').click();
  await expect(page.locator('main[data-skin="horror"]').and(page.locator('.no-cursor'))).toBeVisible({ timeout: 30000 });
  // The table code starts with H: a horror daily has its own table and never counts for streaks or boards.
  const seat = await page.evaluate(() => Object.keys(localStorage).find((k) => k.startsWith('tandem-seat-')) ?? '');
  expect(seat).toMatch(/^tandem-seat-H/);
  const res = await page.request.get('/api/rooms/' + seat.replace('tandem-seat-', ''));
  expect(res.ok()).toBeTruthy();
});