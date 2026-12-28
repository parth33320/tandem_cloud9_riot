import { test, expect, type Page } from '@playwright/test';

/**
 * UI states that a normal game reaches only rarely, checked on the real table screen rendered from fixed
 * state (src/client/test-harness/table.html, tests only). Game rules are tested with the real server in
 * stage1.real.spec.ts and the node tests. This replaces the old mocked-API specs, which targeted a screen
 * and an API shape that no longer exist.
 */
const SIZE = { width: 390, height: 660 };

async function open(page: Page, scene: string, extra = '') {
  await page.setViewportSize(SIZE);
  await page.goto(`/test-harness/table.html?s=${scene}${extra}`);
  await expect(page.getByTestId('table-screen')).toBeVisible();
}
const calls = (page: Page) => page.evaluate(() => (window as unknown as { __calls: unknown[][] }).__calls);

test('Recall: word tiles replace the rows in two rows, lifelines are greyed with a reason, tiles submit the word', async ({ page }) => {
  await open(page, 'recall');
  await expect(page.getByTestId('recall-tiles')).toBeVisible();
  await expect(page.getByTestId('answer-row-0')).toHaveCount(0);
  const tiles = page.locator('.tbl-tiles button');
  expect(await tiles.count()).toBe(10);
  const ys = new Set<number>();
  for (let i = 0; i < 10; i++) ys.add(Math.round((await tiles.nth(i).boundingBox())!.y));
  expect(ys.size, 'tiles sit in at most two rows').toBeLessThanOrEqual(2);
  for (const id of ['eliminate', 'category', 'ai']) await expect(page.getByTestId(`ability-${id}`)).toHaveAttribute('aria-disabled', 'true');
  await page.getByTestId('ability-eliminate').click({ force: true }); // a greyed button still explains itself when tapped
  await expect(page.locator('.kb-tip')).toContainText('Not on recall cards');
  await expect(page.getByRole('button', { name: 'Double down' })).toBeVisible();
  for (const t of ['盆', '栽', '手']) await page.locator('.tbl-tiles').getByRole('button', { name: t }).click();
  expect((await calls(page)).some((c) => c[0] === 'recall' && c[1] === '盆栽手')).toBe(true);
});

test('Reveal has two beats: votes and lock-on appear only after the clean reveal, and there is no Team Up', async ({ page }) => {
  await open(page, 'reveal', '&rs=1');
  await expect(page.getByTestId('next-card')).toBeVisible();
  await expect(page.getByTestId('votes-btn')).toHaveCount(0);
  await expect(page.getByTestId('lock-btn')).toHaveCount(0);
  await open(page, 'reveal', '&rs=8');
  await expect(page.getByTestId('votes-btn')).toBeVisible();
  await expect(page.getByTestId('lock-btn')).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(/team up/i);
});

test('Reveal votes name each perk and count "n of cap, k left"', async ({ page }) => {
  await open(page, 'reveal', '&rs=8');
  await page.getByTestId('votes-btn').click();
  await expect(page.getByTestId('votes-left')).toHaveText('2 of 3 votes left');
  await expect(page.getByTestId('vote-text-MICRO_STEAL')).toHaveText('1 of 3, 2 left');
  await expect(page.getByTestId('vote-text-TIME_STEAL')).toHaveText('0 of 3, 2 left');
  await page.getByRole('button', { name: 'Add a vote to Peek' }).click();
  expect((await calls(page)).some((c) => c[0] === 'vote' && c[1] === 'MIND_PEEK' && c[2] === 1)).toBe(true);
});

test('Ink is visible for the player, taps go straight through and no button is locked out', async ({ page }) => {
  await open(page, 'ink');
  const ink = page.getByTestId('ink-splat');
  await expect(ink).toBeVisible();
  await expect(ink).toHaveCSS('pointer-events', 'none');
  for (let i = 0; i < 4; i++) await expect(page.getByTestId(`answer-row-${i}`)).not.toHaveAttribute('aria-disabled', 'true');
  await page.getByTestId('answer-row-1').click();
  expect((await calls(page)).some((c) => c[0] === 'choose' && c[1] === 1)).toBe(true);
});

test('Disarm shows its name and a one-tap Use button', async ({ page }) => {
  await open(page, 'perk-disarm');
  await expect(page.getByTestId('status-row')).toContainText('Disarm');
  await page.getByTestId('use-perk').click();
  expect((await calls(page)).some((c) => c[0] === 'perk')).toBe(true);
});

test('Peek shows the peeked answer letter for two seconds, with no banner', async ({ page }) => {
  await open(page, 'perk-peek');
  await expect(page.getByTestId('status-row')).toContainText('C');
  await expect(page.getByTestId('status-row').locator('.is-alert')).toBeVisible();
  await page.waitForTimeout(2800);
  await expect(page.getByTestId('status-row').locator('.is-alert')).toHaveCount(0);
});

test('Body Double and Lucky Break show as named perks', async ({ page }) => {
  await open(page, 'perk-bodydouble');
  await expect(page.getByTestId('status-row')).toContainText('Body double');
  await open(page, 'perk-luckybreak');
  await expect(page.getByTestId('status-row')).toContainText('Lucky break');
});

test('A pending Auto-Vow payout shows as HOLD with its points', async ({ page }) => {
  await open(page, 'vow');
  await expect(page.getByTestId('status-row')).toContainText(/HOLD \+155/);
});

test('Inverted controls reorder the four rows (a column, not a 2x2 grid)', async ({ page }) => {
  await open(page, 'inverted');
  const ys: number[] = [];
  for (let i = 0; i < 4; i++) ys.push((await page.getByTestId(`answer-row-${i}`).boundingBox())!.y);
  const xs = new Set<number>();
  for (let i = 0; i < 4; i++) xs.add(Math.round((await page.getByTestId(`answer-row-${i}`).boundingBox())!.x));
  expect(xs.size, 'all rows share one left edge').toBe(1);
  // reversed or normal depending on the 1.5 s flip, but always a strict column
  const sorted = [...ys].sort((a, b) => a - b);
  expect(sorted.every((y, i) => i === 0 || y > sorted[i - 1]! + 40)).toBe(true);
  const first = await page.getByTestId('answer-rows').locator('[data-choice-idx]').first().getAttribute('data-choice-idx');
  await page.waitForTimeout(1700);
  const second = await page.getByTestId('answer-rows').locator('[data-choice-idx]').first().getAttribute('data-choice-idx');
  expect(first).not.toBe(second);
});

test('Bomb targets list everyone in rank order and grey the ones that cannot be picked, with the reason', async ({ page }) => {
  await open(page, 'bomb');
  await page.getByTestId('ability-bomb').click();
  const sheet = page.getByTestId('bomb-sheet');
  await expect(sheet).toBeVisible();
  const names = await sheet.locator('.kb-tag .kb-text').allInnerTexts();
  expect(names.map((n) => n.split(/\s+/)[0])).toEqual(['Bob', 'Alice', 'Kitsune', 'Tanuki', 'Neko', 'Shiba']);
  await expect(sheet.getByTestId('target-p2')).toHaveAttribute('aria-disabled', 'true');
  await expect(sheet).toContainText('Already answered');
  await expect(sheet).toContainText('That is you');
  await expect(sheet).toContainText('Offline');
  await sheet.getByTestId('target-p4').click();
  expect((await calls(page)).some((c) => c[0] === 'bomb' && c[1] === 'p4')).toBe(true);
});

test('Horror skin keeps the same layout and still fits', async ({ page }) => {
  await open(page, 'normal', '&h=1');
  const r = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight }));
  expect(r.sh).toBeLessThanOrEqual(r.ih);
  await expect(page.getByTestId('answer-row-3')).toBeInViewport();
});

test('Disarm greyed with a reason when nobody holds anything, and the perk stays', async ({ page }) => {
  await open(page, 'perk-none');
  await expect(page.getByTestId('perk-chip')).toContainText('Disarm');
  await expect(page.getByTestId('use-perk')).toHaveAttribute('aria-disabled', 'true');
  await page.getByTestId('use-perk').click({ force: true });
  await expect(page.locator('.kb-tip')).toContainText('Nobody holds a shield or a bomb');
  expect((await calls(page)).some((c) => c[0] === 'perk')).toBe(false);
});

test('Disarm and Peek name the player they will go to', async ({ page }) => {
  await open(page, 'perk-disarm');
  await expect(page.getByTestId('perk-target')).toContainText('Bob');
  await open(page, 'perk-peek-plan');
  await expect(page.getByTestId('perk-target')).toContainText('Bob');
});

test('Bombs fall in the front layer, stop at the thin line, never cover the answer rows, and show who threw them', async ({ page }) => {
  await open(page, 'bombs');
  const bombs = page.getByTestId('falling-bomb');
  await expect(bombs).toHaveCount(2);
  await expect(bombs.nth(1)).toHaveAttribute('data-returned', 'true');
  await expect(bombs.first()).toContainText('Bob');
  const line = (await page.locator('.tbl-line').boundingBox())!;
  const rows = (await page.getByTestId('answer-rows').boundingBox())!;
  for (let i = 0; i < 12; i++) {
    for (const b of await bombs.all()) {
      const bb = (await b.boundingBox())!;
      expect(bb.y + bb.height / 2, 'a bomb never goes below the thin line').toBeLessThanOrEqual(line.y + line.height / 2 + 2);
      expect(bb.y, 'and never into the rows').toBeLessThan(rows.y);
    }
    await page.waitForTimeout(150);
  }
});

test('The catch ring follows the pointer no faster than one card width in half a second', async ({ page }) => {
  await open(page, 'normal');
  await page.waitForTimeout(300);
  const card = (await page.getByTestId('card').boundingBox())!;
  const ring = page.getByTestId('catch-ring');
  const x0 = (await ring.boundingBox())!;
  await page.mouse.move(card.x + 4, card.y + 40);
  await page.waitForTimeout(100);
  await page.mouse.move(card.x + card.width - 4, card.y + 40);
  await page.waitForTimeout(250);
  const mid = (await ring.boundingBox())!;
  const moved = Math.abs(mid.x + mid.width / 2 - (x0.x + x0.width / 2)) / card.width;
  expect(moved, 'after about 0.35 s the ring has moved at most about 0.7 of the card').toBeLessThan(0.85);
  await page.waitForTimeout(900);
  const end = (await ring.boundingBox())!;
  expect(end.x + end.width / 2, 'and then it gets there').toBeGreaterThan(card.x + card.width * 0.7);
  expect((await calls(page)).filter((c) => c[0] === 'ring').length).toBeGreaterThan(2);
});

test('Wide catch, a short bet and a Seal Fate warning each show as a small icon, only to the right player', async ({ page }) => {
  await open(page, 'wide');
  await expect(page.getByTestId('status-row').getByTitle('Wide catch: a bigger ring this card')).toBeVisible();
  await open(page, 'shortbet');
  await expect(page.getByTestId('status-row').getByTitle('You have a short bet open')).toBeVisible();
  await open(page, 'fate-owner');
  await expect(page.getByTestId('status-row')).toContainText('Fate: Steal time');
  await open(page, 'fate-other');
  const row = page.getByTestId('status-row');
  await expect(row).toContainText('Fate sealed');
  await expect(row).not.toContainText('Steal time');
});

test('Abilities are small animations on the player affected, with who did it, and there are no toasts', async ({ page }) => {
  await open(page, 'fx-steal');
  await expect(page.getByTestId('fx-stealpts').first()).toBeVisible();
  await open(page, 'fx-hit');
  await expect(page.locator('.tbl-fx-bomb-hit.is-to').first()).toContainText('Bob');
  await open(page, 'fx-time');
  await expect(page.locator('.tbl-timer.is-stolen')).toBeVisible();
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
});

test('The bomb target sheet starts with the default target', async ({ page }) => {
  await open(page, 'bomb');
  await page.getByTestId('ability-bomb').click();
  await expect(page.getByTestId('target-default')).toContainText('Default: Bob');
  await page.getByTestId('target-default').click();
  expect((await calls(page)).some((c) => c[0] === 'bomb' && c[1] === '')).toBe(true);
});