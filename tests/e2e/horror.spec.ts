import { test, expect, type Page } from '@playwright/test';

/**
 * Horror Mode on the real table screen, rendered from fixed state (src/client/test-harness/table.html, tests only).
 * The oil, the peeks and the catch rules are the server's job and are checked on the real server in horror.real.spec.ts
 * and in the node tests. Here: what the player sees and hears.
 */
const SIZES = [{ w: 390, h: 740 }, { w: 390, h: 660 }];
async function open(page: Page, q: string, size = SIZES[0]!, init?: () => void) {
  await page.setViewportSize({ width: size.w, height: size.h });
  if (init) await page.addInitScript(init);
  await page.goto(`/test-harness/table.html?h=1&${q}`);
  await expect(page.getByTestId('table-screen')).toBeVisible();
}
const patch = (page: Page, p: Record<string, unknown>) => page.evaluate((x) => (window as unknown as { __patch: (v: unknown) => void }).__patch(x), p);
const calls = (page: Page) => page.evaluate(() => (window as unknown as { __calls: unknown[][] }).__calls);
/** The radius of the light circle: the last pixel value in the gradient. */
const radius = async (page: Page) => {
  const bg = await page.getByTestId('hz-dark').evaluate((el) => (el as HTMLElement).style.background);
  const nums = [...bg.matchAll(/(\d+)px/g)].map((m) => Number(m[1]));
  return nums[nums.length - 1]!;
};

for (const size of SIZES) {
  test(`hatches are about 110x64 and at least 24px in from the screen edges, and everything fits (${size.w}x${size.h})`, async ({ page }) => {
    await open(page, 'oil=100', size);
    for (const side of ['left', 'right'] as const) {
      const b = (await page.getByTestId(`hatch-${side}`).boundingBox())!;
      expect(Math.abs(b.width - 110), `${side} width`).toBeLessThanOrEqual(3);
      expect(Math.abs(b.height - 64), `${side} height`).toBeLessThanOrEqual(3);
      expect(b.x, `${side} hatch is 24px in from the left`).toBeGreaterThanOrEqual(23.5);
      expect(size.w - (b.x + b.width), `${side} hatch is 24px in from the right`).toBeGreaterThanOrEqual(23.5);
      expect(size.h - (b.y + b.height), `${side} hatch is 24px up from the bottom`).toBeGreaterThanOrEqual(23.5);
    }
    // one on each side
    const l = (await page.getByTestId('hatch-left').boundingBox())!, r = (await page.getByTestId('hatch-right').boundingBox())!;
    expect(l.x + l.width).toBeLessThan(size.w / 2);
    expect(r.x).toBeGreaterThan(size.w / 2);
    const fit = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
    expect(fit.sh).toBeLessThanOrEqual(fit.ih);
    expect(fit.sw).toBeLessThanOrEqual(fit.iw);
    for (let i = 0; i < 4; i++) expect((await page.getByTestId(`answer-row-${i}`).boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
    await expect(page.getByTestId('answer-row-3')).toBeInViewport();
  });
}

test('the lantern is a drawn object and its light circle shrinks as the oil drops', async ({ page }) => {
  await open(page, 'oil=100');
  await expect(page.getByTestId('hz-lantern')).toBeVisible();
  expect(await page.getByTestId('hz-lantern').locator('svg').count()).toBe(1);
  const full = await radius(page);
  await patch(page, { lanternPct: 70 }); const r70 = await radius(page);
  await patch(page, { lanternPct: 40 }); const r40 = await radius(page);
  await patch(page, { lanternPct: 10 }); const r10 = await radius(page);
  expect(full).toBeGreaterThan(r70);
  expect(r70).toBeGreaterThan(r40);
  expect(r40).toBeGreaterThan(r10);
  await expect(page.getByTestId('hz-lantern')).toContainText('10%');
});

test('below 40 percent the light flickers (at most 3 flashes a second); the No flash switch and reduce motion turn it off', async ({ page }) => {
  await open(page, 'oil=60');
  await expect(page.getByTestId('hz-dark')).not.toHaveClass(/is-flicker/);
  await patch(page, { lanternPct: 35 });
  await expect(page.getByTestId('hz-dark')).toHaveClass(/is-flicker/);
  const secs = await page.getByTestId('hz-dark').evaluate((el) => parseFloat(getComputedStyle(el).animationDuration));
  expect(1 / secs, 'one dip per cycle: flashes per second').toBeLessThanOrEqual(3);
  // the player's No flash switch
  await open(page, 'oil=30', SIZES[0], () => localStorage.setItem('tandem-settings', JSON.stringify({ noFlash: true })));
  await expect(page.getByTestId('hz-dark')).not.toHaveClass(/is-flicker/);
  // the phone's reduce motion setting
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/test-harness/table.html?h=1&oil=30');
  await expect(page.getByTestId('table-screen')).toBeVisible();
  await expect(page.getByTestId('hz-dark')).not.toHaveClass(/is-flicker/);
});

test('below 25 percent: green tint and the word Low (not colour alone); above it, neither', async ({ page }) => {
  await open(page, 'oil=30');
  await expect(page.getByTestId('hz-tint')).toHaveCount(0);
  await expect(page.getByTestId('hz-low')).toHaveCount(0);
  await patch(page, { lanternPct: 24 });
  await expect(page.getByTestId('hz-tint')).toBeVisible();
  await expect(page.getByTestId('hz-low')).toHaveText('Low');
});

test('the dark and the tint are behind the table: the word and the answers are never darkened or covered', async ({ page }) => {
  await open(page, 'oil=12');
  await patch(page, { horrorBlackoutUntil: Date.now() + 1200, lanternPct: 30 }); // blackout and jumpscare
  await expect(page.getByTestId('hz-scare')).toBeVisible();
  const covered = await page.evaluate(() => {
    const out: string[] = [];
    const probe = (name: string, el: Element | null) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      for (const [fx, fy] of [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5]] as const) {
        const hit = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
        if (hit && !el.contains(hit) && !hit.closest('.tbl-card')) out.push(`${name} at ${fx}: ${hit.className}`);
        if (hit?.closest('.hz-scare, .hz-dark, .hz-tint, .hz-lunge')) out.push(`${name} covered by ${hit.className}`);
      }
    };
    probe('word', document.querySelector('.tbl-word-text'));
    for (let i = 0; i < 4; i++) probe(`row ${i}`, document.querySelector(`[data-testid="answer-row-${i}"]`));
    return out;
  });
  expect(covered).toEqual([]);
  // and they keep working
  await page.getByTestId('answer-row-1').click();
  expect((await calls(page)).some((c) => c[0] === 'choose' && c[1] === 1)).toBe(true);
});

test('a monster rising: red eyes first, then face and fingers; a small face in the card corner looks toward it', async ({ page }) => {
  await open(page, 'oil=70');
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-look', 'none');
  await patch(page, { mugshotState: { side: 'left', active: true, caught: false } });
  await expect(page.getByTestId('hatch-left')).toHaveAttribute('data-rising', 'true');
  await expect(page.getByTestId('hatch-right')).not.toHaveAttribute('data-rising', 'true');
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-look', 'left');
  await patch(page, { mugshotState: { side: 'right', active: true, caught: false } });
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-look', 'right');
  // the warning rattle plays when it appears
  expect(await page.evaluate(() => (window as unknown as { __tandemRise?: number }).__tandemRise ?? 0)).toBeGreaterThanOrEqual(1);
});

test('press and hold a hatch to crack it open; letting go closes it', async ({ page }) => {
  await open(page, 'oil=70');
  const hatch = page.getByTestId('hatch-left');
  const b = (await hatch.boundingBox())!;
  await page.mouse.move(b.x + 55, b.y + 32);
  await page.mouse.down();
  await expect(hatch).toHaveAttribute('data-open', 'true');
  expect((await calls(page)).some((c) => c[0] === 'peek' && c[1] === 'left')).toBe(true);
  await page.mouse.up();
  await expect(hatch).not.toHaveAttribute('data-open', 'true');
  expect((await calls(page)).some((c) => c[0] === 'peek' && c[1] === null)).toBe(true);
});

test('an ignored monster jumps at you; a caught one does not', async ({ page }) => {
  await open(page, 'oil=60&threat=left');
  await patch(page, { mugshotState: { side: 'left', active: false, caught: false } });
  await expect(page.getByTestId('hz-scare')).toBeVisible();
  await expect(page.getByTestId('hz-lunge')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __tandemJumpscares?: number }).__tandemJumpscares ?? 0)).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId('hz-scare')).toHaveCount(0, { timeout: 4000 });
  await open(page, 'oil=60&threat=right');
  await patch(page, { mugshotState: { side: 'right', active: false, caught: true } });
  await page.waitForTimeout(300);
  await expect(page.getByTestId('hz-scare')).toHaveCount(0);
});

test('the jumpscare uses no hard flash when No flash is on', async ({ page }) => {
  await open(page, 'oil=60&threat=left', SIZES[0], () => localStorage.setItem('tandem-settings', JSON.stringify({ noFlash: true })));
  await patch(page, { mugshotState: { side: 'left', active: false, caught: false } });
  await expect(page.getByTestId('hz-scare')).toHaveClass(/is-calm/);
  await expect(page.getByTestId('hz-lunge')).toHaveClass(/is-calm/);
});

test('the Reveal pauses everything: no hatches to press, nothing rises, no jumpscare', async ({ page }) => {
  await open(page, 's=reveal&oil=50&threat=left&rs=8');
  await expect(page.getByTestId('hatch-left')).toHaveCount(0);
  await expect(page.getByTestId('hz-scare')).toHaveCount(0);
  await expect(page.locator('[data-rising]')).toHaveCount(0);
  await patch(page, { mugshotState: { side: 'left', active: false, caught: false } });
  await page.waitForTimeout(300);
  await expect(page.getByTestId('hz-scare')).toHaveCount(0);
});

test('scary sounds start only after the first tap, and not at all when muted', async ({ page }) => {
  await open(page, 'oil=80');
  await page.waitForTimeout(500);
  const before = await page.evaluate(() => (window as unknown as { __tandemAmbience?: number }).__tandemAmbience ?? 0);
  expect(before, 'nothing before the first tap').toBe(0);
  await page.getByTestId('answer-row-0').click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __tandemAmbience?: number }).__tandemAmbience ?? 0)).toBeGreaterThanOrEqual(1);
  await open(page, 'oil=80', SIZES[0], () => localStorage.setItem('tandem-settings', JSON.stringify({ muted: true })));
  await page.getByTestId('answer-row-0').click();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { __tandemAmbience?: number }).__tandemAmbience ?? 0)).toBe(0);
});

test('the Settings sheet has switches for flashing lights and scary sounds', async ({ page }) => {
  await open(page, 'oil=80');
  await page.getByTestId('settings-btn').click();
  await expect(page.getByRole('switch', { name: 'Flashing lights' })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Scary sounds' })).toBeVisible();
  await page.getByRole('switch', { name: 'Flashing lights' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tandem-settings') || '{}').noFlash)).toBe(true);
});
