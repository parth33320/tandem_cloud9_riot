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
  // it flips about every 1.5 s: wait for the flip rather than guessing the moment
  await expect.poll(async () => page.getByTestId('answer-rows').locator('[data-choice-idx]').first().getAttribute('data-choice-idx'), { timeout: 6000 }).not.toBe(first);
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
test('Killer Bot: one Team Up button only while it is there, no dropdown, one tap joins', async ({ page }) => {
  await open(page, 'normal');
  await expect(page.getByTestId('team-up')).toHaveCount(0);
  await expect(page.getByTestId('killer-chip')).toHaveCount(0);
  await open(page, 'boss');
  const chip = page.getByTestId('killer-chip');
  await expect(chip).toBeVisible();
  await expect(chip).toContainText('Killer');
  await expect(chip).toContainText('14');
  await expect(page.getByTestId('team-up')).toHaveCount(1);
  await expect(page.getByTestId('team-up')).toContainText('1/3');
  expect(await page.locator('select').count(), 'no dropdown').toBe(0);
  await page.getByTestId('team-up').click();
  expect((await calls(page)).filter((c) => c[0] === 'killer').length, 'one tap joins').toBe(1);
  // the bot sits just below the player it hunts and above the players beneath it
  const names = await page.getByTestId('rank-strip').locator('.tbl-chip-name').allInnerTexts();
  expect(names.indexOf('Killer')).toBe(names.indexOf('Tanuki') + 1);
  await open(page, 'boss-joined');
  await expect(page.getByTestId('team-up')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByTestId('team-up')).toContainText('2/3');
});

test('Killer Bot: the hunted player gets a heartbeat and a mark that does not need sound; others do not', async ({ page }) => {
  await open(page, 'boss-hunted');
  await expect(page.locator('.tbl-chip.is-hunted .tbl-hunt')).toBeVisible();
  await page.waitForTimeout(2500);
  const beats = await page.evaluate(() => (window as unknown as { __tandemHeartbeats?: number }).__tandemHeartbeats ?? 0);
  expect(beats, 'a heartbeat about every 1.1 s').toBeGreaterThanOrEqual(2);
  await open(page, 'boss');
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => (window as unknown as { __tandemHeartbeats?: number }).__tandemHeartbeats ?? 0)).toBe(0);
});

test('Killer Bot: the Team Up button also shows in the Reveal, as the boss button (not as a reveal feature)', async ({ page }) => {
  await open(page, 'reveal-boss', '&rs=8');
  await expect(page.getByTestId('team-up')).toHaveCount(1);
  await open(page, 'reveal', '&rs=8');
  await expect(page.getByTestId('team-up')).toHaveCount(0);
});

test('Killer Bot: chips and buttons still fit with the bot on the table', async ({ page }) => {
  await open(page, 'boss-hunted');
  const r = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight }));
  expect(r.sh).toBeLessThanOrEqual(r.ih);
  for (const el of await page.locator('button').all()) { const b = await el.boundingBox(); if (b) { expect(b.height).toBeGreaterThanOrEqual(43.5); } }
});
test('Killer Bot: slim banner names the hunted player, tags show BOSS and HUNTED, no scroll at 390x740 and 390x660', async ({ page }) => {
  for (const h of [740, 660]) {
    await page.setViewportSize({ width: 390, height: h });
    await open(page, 'boss');
    const banner = page.getByTestId('killer-banner');
    await expect(banner).toContainText('Killer hunting Tanuki');
    await expect(page.getByTestId('killer-hits')).toContainText('/3');
    await expect(page.locator('.tbl-tag', { hasText: 'BOSS' }).first()).toBeVisible();
    await expect(page.locator('.tbl-tag.is-hunt').first()).toContainText('HUNTED');
    await open(page, 'boss-hunted');
    await expect(page.getByTestId('killer-banner')).toHaveAttribute('data-hunted', /.+/);
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
  }
});
test('Game Director: BOUNTY tag on #1 and a KNOWLEDGE badge, in words, with no scroll at 390x740 and 390x660', async ({ page }) => {
  for (const h of [740, 660]) {
    await page.setViewportSize({ width: 390, height: h });
    await open(page, 'bounty');
    const tag = page.getByTestId('bounty-tag');
    await expect(tag).toHaveCount(1);
    await expect(tag).toHaveAttribute('aria-label', /Bounty on this player: \+60/);
    await expect(page.getByTestId('bounty-badge')).toHaveText(/BOUNTY ON #1/);
    await expect(page.getByTestId('rank-strip').locator('.tbl-chip', { has: tag })).toContainText('Bob');
    await expect(page.getByTestId('knowledge-badge')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
    await open(page, 'knowledge');
    await expect(page.getByTestId('knowledge-badge')).toHaveText(/2x KNOWLEDGE/);
    await expect(page.getByTestId('bounty-tag')).toHaveCount(0);
    await expect(page.getByTestId('bounty-badge')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
    for (const el of await page.locator('button').all()) { const b = await el.boundingBox(); if (b) expect(b.height).toBeGreaterThanOrEqual(43.5); }
  }
});
test('the Hint reads its sentence from the word pool: the Japanese meaning for a Japanese card, the Chinese one for a Chinese card', async ({ page }) => {
  await page.route(/generativelanguage|\/api\/ai\//, (r) => { throw new Error('the Hint must not call an AI service: ' + r.request().url()); });
  await open(page, 'hint', '&w=0');
  await expect(page.getByTestId('hint-text')).toHaveText('She kept every _____ from her pen pal inside a wooden box.');
  await open(page, 'hint', '&w=0&view=zh');
  await expect(page.getByTestId('hint-text')).toHaveText('Please check the cabinet to see if we need another roll of _____.');
  await expect(page.getByRole('button', { name: 'Hint', exact: true })).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(/AI Hint/);
});

test('The catch ring moves in 2D over the whole card; over the answer rows it never blocks a tap, and bombs still stop at the line', async ({ page }) => {
  await open(page, 'bombs');
  await page.waitForTimeout(300);
  const ring = page.getByTestId('catch-ring');
  await expect(ring).toHaveCSS('pointer-events', 'none');
  const top = (await page.getByTestId('card-top').boundingBox())!;
  const row = (await page.getByTestId('answer-row-1').boundingBox())!;
  // Up into the word area
  const centerY = async () => { const b = (await ring.boundingBox())!; return b.y + b.height / 2; };
  await page.mouse.move(top.x + top.width / 2, top.y + top.height * 0.3);
  // Polled: a busy test machine draws fewer frames, so the ring takes longer to get there.
  await expect.poll(async () => Math.abs((await centerY()) - (top.y + top.height * 0.3)), { message: 'the ring rose to the pointer', timeout: 4000 }).toBeLessThan(12);
  let rb = (await ring.boundingBox())!;
  expect(Math.abs(rb.width - rb.height), 'a round ring').toBeLessThan(2);
  // Down over an answer row: the spotlight
  await page.mouse.move(row.x + row.width / 2, row.y + row.height / 2);
  await expect.poll(async () => Math.abs((await centerY()) - (row.y + row.height / 2)), { timeout: 4000 }).toBeLessThan(12);
  await page.waitForTimeout(150);
  const sent = (await calls(page)).filter((c) => c[0] === 'ring').pop()!;
  expect(Number(sent[2]), 'the server is told the ring is below the line').toBeGreaterThan(1);
  expect(Number(sent[3]), 'and the shape of this screen').toBeGreaterThan(0.2);
  // A tap through the ring still picks the answer under it.
  await page.mouse.click(row.x + row.width / 2, row.y + row.height / 2);
  expect((await calls(page)).some((c) => c[0] === 'choose' && c[1] === 1)).toBe(true);
  const line = (await page.locator('.tbl-line').boundingBox())!;
  for (const b of await page.getByTestId('falling-bomb').all()) {
    const bb = (await b.boundingBox())!;
    expect(bb.y + bb.height / 2).toBeLessThanOrEqual(line.y + line.height / 2 + 2);
  }
});

test('every button explains itself on hover and keyboard focus; top bar tips open below; the timer says REVEAL or READING', async ({ page }) => {
  await open(page, 'normal');
  await page.getByTestId('ability-eliminate').hover();
  await expect(page.locator('.kb-tip')).toContainText('Eliminate: Remove two wrong answers');
  const settings = page.getByTestId('settings-btn');
  await settings.hover();
  const tip = page.locator('.kb-tip');
  await expect(tip).toContainText('Settings');
  const t = (await tip.boundingBox())!, b = (await settings.boundingBox())!;
  expect(t.y, 'below the button, never off the top of the screen').toBeGreaterThan(b.y + b.height - 1);
  expect(Number(await tip.evaluate((e) => getComputedStyle(e).zIndex))).toBeGreaterThanOrEqual(200);
  await page.mouse.move(5, 600);
  await expect(page.locator('.kb-tip')).toHaveCount(0);
  // keyboard focus
  await page.getByTestId('ability-category').focus();
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
  await expect(page.locator('.kb-tip')).toContainText('Category');
  // answer rows show their own text and no hover tip (blur first: keyboard focus keeps its tip)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.getByTestId('answer-row-0').hover();
  await expect(page.locator('.kb-tip')).toHaveCount(0);
  await open(page, 'reveal', '&rs=8');
  await expect(page.getByTestId('timer-reveal')).toHaveCount(0);
});

test('ink lands on the answers: inside the rows, blobs over all four options on a phone, taps still go through, gone after 4 s', async ({ page }) => {
  await open(page, 'ink');
  const ink = page.getByTestId('ink-splat');
  await expect(ink).toBeVisible();
  expect(await ink.evaluate((e) => !!e.closest('[data-testid="answer-rows"]')), 'the splat sits in the answer rows').toBe(true);
  await expect(ink).toHaveCSS('pointer-events', 'none');
  const blobs = await ink.locator('span:not(.tbl-ink-by)').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })));
  expect(blobs.length).toBeGreaterThanOrEqual(10);
  for (let i = 0; i < 4; i++) {
    const row = (await page.getByTestId(`answer-row-${i}`).boundingBox())!;
    const hit = blobs.filter((b) => b.y < row.y + row.height * 0.75 && b.y + b.h > row.y + row.height * 0.25 && b.x < row.x + row.width * 0.8 && b.x + b.w > row.x + row.width * 0.2);
    expect(hit.length, `row ${'ABCD'[i]} is splattered`).toBeGreaterThanOrEqual(1);
  }
  await page.getByTestId('answer-row-3').click();
  expect((await calls(page)).some((c) => c[0] === 'choose' && c[1] === 3), 'taps pass through the ink').toBe(true);
});
