import { expectControlRules, expectNoErrors, watchErrors } from './helpers/ui';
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
  for (const [btn, sheet] of [['chat-btn', 'chat-sheet'], ['votes-btn', 'votes-sheet']] as const) {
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
  const parts = ['.home-stage', '[data-testid="menu-daily"]', '[data-testid="menu-friends"]', '[data-testid="menu-archive"]', '[data-testid="home-panel"]'];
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
test('normal mode: no doorway figure, the menu sits centred over a framed pool table; horror mode: the red doorway with the creature', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/');
  await expect(page.getByTestId('home')).toHaveAttribute('data-skin', 'parlor');
  await expect(page.locator('.home-door')).toHaveCount(0);
  const stage = (await page.locator('.home-stage').boundingBox())!;
  const menu = (await page.locator('.home-row').first().boundingBox())!;
  expect(Math.abs(menu.x + menu.width / 2 - (stage.x + stage.width / 2)), 'the ribbons are centred').toBeLessThan(6);
  // the whole table is shown (contain), not cropped
  await expect(page.locator('.home-bg')).toHaveCSS('object-fit', 'contain');
  await page.getByRole('switch', { name: /horror/i }).click();
  await expect(page.locator('.home-door [data-art="doorway-creature"]')).toHaveCount(1);
  // a black silhouette with glowing eyes, not the jumpscare photo (that stays a surprise for the game)
  await expect(page.locator('.home-door image')).toHaveCount(2);
  await expect(page.locator('.home-door [data-art="doorway-eyes"]')).toHaveCount(1);
  await expect(page.locator('.home-door .door-head')).toHaveCount(1);
  await expect(page.locator('.home-door [data-art="doorway-shadow"]')).toHaveCount(1);
  await expect(page.locator('.home-door [data-art="doorway-threshold"]')).toHaveCount(1);
  // the spill never takes the ribbons' taps
  const rib = (await page.getByTestId('menu-archive').boundingBox())!;
  await page.mouse.click(rib.x + 12, rib.y + rib.height / 2);
  await expect(page.getByTestId('home-panel')).toContainText('Play any earlier Daily again');
});

test('Friends: name (optional), then Create room as the main action, then a code and Join (off until a code is typed); no PLAY seal', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/');
  await page.getByTestId('menu-friends').click();
  await expect(page.getByTestId('home-play')).toHaveCount(0);
  const name = (await page.getByLabel('Your name').boundingBox())!;
  const create = (await page.getByTestId('create-room').boundingBox())!;
  const code = (await page.getByLabel('Room code').boundingBox())!;
  expect(name.y).toBeLessThan(create.y);
  expect(create.y).toBeLessThan(code.y);
  await expect(page.getByLabel('Your name')).toHaveAttribute('placeholder', 'Your name (optional)');
  await expect(page.getByTestId('join-room')).toHaveAttribute('aria-disabled', 'true');
  await page.getByLabel('Room code').fill('ABC');
  await expect(page.getByTestId('join-room')).not.toHaveAttribute('aria-disabled', 'true');
});

test('guests can start a Friends room without a name, and a saved name comes back on the menu', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize(PHONE);
  await page.goto('/');
  await page.getByTestId('menu-friends').click();
  await page.getByTestId('create-room').click();
  await expect(page.getByTestId('waiting-room')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.wait-seat').first()).toContainText('Guest');
  // a real name is kept on this device and fills the box next time
  await page.goto('/');
  await page.getByTestId('menu-friends').click();
  await page.getByLabel('Your name').fill('Mika');
  await page.getByTestId('create-room').click();
  await expect(page.getByTestId('waiting-room')).toBeVisible({ timeout: 30_000 });
  await page.goto('/');
  await page.getByTestId('menu-friends').click();
  await expect(page.getByLabel('Your name')).toHaveValue('Mika');
});

test('the Horror switch is kept: it survives a reload, and a missing room stays in the horror skin', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/');
  await page.getByRole('switch', { name: /horror/i }).click();
  await page.reload();
  await expect(page.getByTestId('home')).toHaveAttribute('data-skin', 'horror');
  await expect(page.getByRole('switch', { name: /horror/i })).toHaveAttribute('aria-checked', 'true');
  await page.goto('/?room=ZZZZZZ'); // an invite link to a room that does not exist
  await expect(page.getByText(/Room not found/)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('main').first()).toHaveAttribute('data-skin', 'horror');
  expect(await page.evaluate(() => document.documentElement.dataset.skin)).toBe('horror');
});

test('Settings from the menu: every theme, No flash and sound switch, all saved across a reload; the sheet follows the control rules', async ({ page }) => {
  await page.setViewportSize(PHONE);
  const errors = watchErrors(page);
  await page.goto('/');
  const openSettings = async () => {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
  };
  await openSettings();
  await expectControlRules(page);
  for (const [label, id] of [['Midnight Library', 'library'], ['Tokyo Neon', 'neon'], ['Ink & Paper', 'ink'], ['Lacquer Red', 'lacquer'], ['Casino Felt', 'felt'], ['Tokyo Neon', 'neon']]) {
    await page.getByRole('dialog').getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', id);
  }
  const flash = page.getByRole('switch', { name: 'Flashing lights' });
  await flash.click();
  await expect(flash).toHaveAttribute('aria-checked', 'false');
  await expect(flash).toContainText('Off', { useInnerText: true });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'neon');
  await openSettings();
  await expect(page.getByRole('switch', { name: 'Flashing lights' })).toHaveAttribute('aria-checked', 'false');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('tandem-settings') ?? '{}'))).toMatchObject({ theme: 'neon', noFlash: true });
  expectNoErrors(errors);
});

test('horror doorway: the figure drops in and sways; with No flash it hangs lowered and still, with no twitch', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.addInitScript(() => localStorage.setItem('tandem-settings', JSON.stringify({ horrorMode: true })));
  await page.goto('/');
  const drop = page.locator('.home-door .door-drop').first();
  await expect(drop).toHaveCSS('animation-name', 'door-drop');
  await expect(page.locator('.home-door .door-sway').first()).toHaveCSS('animation-name', 'door-sway');
  await page.addInitScript(() => localStorage.setItem('tandem-settings', JSON.stringify({ horrorMode: true, noFlash: true })));
  await page.reload();
  await expect(page.locator('.home-art')).toHaveClass(/is-calm/);
  await expect(drop).toHaveCSS('animation-name', 'none');
  await page.waitForTimeout(5000);
  await expect(page.locator('.home-door [data-twitch]')).toHaveCount(0);
  await expect(page.locator('.home-door .door-shadow')).toHaveCSS('opacity', '0.85');
});
