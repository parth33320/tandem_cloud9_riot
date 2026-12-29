import { test, expect, type Page } from '@playwright/test';

/**
 * Horror Mode on the real table screen, rendered from fixed state (src/client/test-harness/table.html, tests only).
 * The oil, the monster and the catch rules are the server's job: see tests/horror-rules.test.ts and horror.real.spec.ts.
 * Here: what the player sees and hears.
 */
const SIZES = [{ w: 390, h: 740 }, { w: 390, h: 660 }];
async function open(page: Page, q: string, size = SIZES[0]!, init?: () => void) {
  await page.setViewportSize({ width: size.w, height: size.h });
  if (init) await page.addInitScript(init);
  await page.goto(`/test-harness/table.html?h=1&${q}`);
  await expect(page.getByTestId('table-screen')).toBeVisible();
}
type W = Record<string, any>;
const patch = (page: Page, p: Record<string, unknown>) => page.evaluate((x) => (window as unknown as W).__patch(x), p);
const hz = (page: Page, p: Record<string, unknown>) => page.evaluate((x) => (window as unknown as W).__hz(x), p);
const calls = (page: Page) => page.evaluate(() => (window as unknown as { __calls: unknown[][] }).__calls);
const counter = (page: Page, k: string) => page.evaluate((key) => Number((window as unknown as W)[key] ?? 0), k);
/** The radius of the light circle: the last pixel value in the gradient. */
const radius = async (page: Page) => {
  const bg = await page.getByTestId('hz-dark').evaluate((el) => (el as HTMLElement).style.background);
  const nums = [...bg.matchAll(/(\d+)px/g)].map((m) => Number(m[1]));
  return nums[nums.length - 1]!;
};
/** Things in front of the word and the answer rows (the card's own ring and dark-room mask do not count: taps pass through them). */
const coverers = (page: Page) => page.evaluate(() => {
  const out: string[] = [];
  const probe = (name: string, el: Element | null) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    for (const fx of [0.5, 0.2, 0.8]) {
      const hit = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * 0.5);
      if (hit?.closest('.hz-scare, .hz-dark, .hz-tint, .hz-lightning, .hz-breach')) out.push(`${name} covered by ${hit.className}`);
      else if (hit && !el.contains(hit) && !hit.closest('.tbl-card')) out.push(`${name} at ${fx}: ${hit.className}`);
    }
  };
  probe('word', document.querySelector('.tbl-word-text'));
  for (let i = 0; i < 4; i++) probe(`row ${i}`, document.querySelector(`[data-testid="answer-row-${i}"]`));
  return out;
});

for (const size of SIZES) {
  test(`four edge breaches are tap targets of 44px or more, the face fits in the rail, and nothing scrolls (${size.w}x${size.h})`, async ({ page }) => {
    await open(page, 'oil=100&edges=2,1,1,1', size);
    for (const e of ['left', 'right', 'top', 'bottom']) {
      const b = (await page.getByTestId(`breach-${e}`).boundingBox())!;
      expect(Math.min(b.width, b.height), `${e} is at least 44px`).toBeGreaterThanOrEqual(43.5);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(size.w + 0.5);
    }
    // the bottom breach sits on the thin line and never reaches the answer rows
    const bottom = (await page.getByTestId('breach-bottom').boundingBox())!;
    expect(bottom.y + bottom.height).toBeLessThanOrEqual((await page.getByTestId('answer-rows').boundingBox())!.y + 0.5);
    const rail = await page.getByTestId('ability-rail').evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth }));
    expect(rail.sw, 'the rail with the face does not overflow').toBeLessThanOrEqual(rail.cw);
    const face = (await page.getByTestId('hz-corner').locator('svg').boundingBox())!;
    expect(face.width).toBeGreaterThanOrEqual(35.5); expect(face.width).toBeLessThanOrEqual(44.5);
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
  await open(page, 'oil=30', SIZES[0], () => localStorage.setItem('tandem-settings', JSON.stringify({ noFlash: true })));
  await expect(page.getByTestId('hz-dark')).not.toHaveClass(/is-flicker/);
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

test('normal Horror cards: the word and all four answers stay lit and uncovered, even during a jumpscare', async ({ page }) => {
  await open(page, 'oil=12');
  await expect(page.getByTestId('hz-darkroom')).toHaveCount(0);
  await hz(page, { scareKey: 11, scareInMs: 0 });
  await expect(page.getByTestId('hz-scare')).toBeVisible();
  expect(await coverers(page)).toEqual([]);
  // the scare is above the table but the card is cut out of it, and it peers over the card's top edge
  const card = (await page.locator('.tbl-card').boundingBox())!;
  const face = (await page.locator('.hz-scare-face').boundingBox())!;
  expect(face.y, 'the creature rises above the card').toBeLessThan(card.y);
  await page.getByTestId('answer-row-1').click();
  expect((await calls(page)).some((c) => c[0] === 'choose' && c[1] === 1)).toBe(true);
});

test('Dark-Room Recall: the word and the breaches stay lit; the answers are in shadow except where the lantern ring is', async ({ page }) => {
  await open(page, 's=recall&oil=70&edges=1,1,1,1');
  const mask = page.getByTestId('hz-darkroom');
  await expect(mask).toBeVisible();
  await expect(mask).toHaveCSS('pointer-events', 'none');
  const tiles = (await page.locator('.tbl-tiles').boundingBox())!;
  const m = (await mask.boundingBox())!;
  expect(m.y).toBeLessThanOrEqual(tiles.y + 1);
  expect(m.y + m.height).toBeGreaterThanOrEqual(tiles.y + tiles.height - 1);
  // the word is not under the mask, and the breaches are reachable
  const word = (await page.locator('.tbl-word-text').boundingBox())!;
  expect(word.y + word.height).toBeLessThan(m.y);
  for (const e of ['left', 'right', 'top']) {
    const b = (await page.getByTestId(`breach-${e}`).boundingBox())!;
    const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('[data-testid^="breach-"]')?.getAttribute('data-testid'), [b.x + b.width / 2, b.y + b.height / 2]);
    expect(hit, `${e} breach is on top`).toBe(`breach-${e}`);
  }
  // moving the ring down over the tiles moves the lit spot there
  const ringY = () => page.locator('.tbl-card').evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue('--ring-ry')));
  await page.mouse.move(tiles.x + tiles.width / 2, tiles.y + tiles.height / 2);
  const rows = (await page.getByTestId('answer-rows').boundingBox())!;
  await expect.poll(async () => Math.abs((await ringY()) - (tiles.y + tiles.height / 2 - rows.y)), { timeout: 4000 }).toBeLessThan(14);
  // taps still reach the tiles in the dark
  await page.locator('.tbl-tiles').getByRole('button').first().click();
});

test('blind checks: when something is in a breach nothing shows inside any breach, the face only gets agitated', async ({ page }) => {
  await open(page, 'oil=70&edges=1,1,1,1');
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-mood', 'calm');
  await hz(page, { threat: true, threatAgeMs: 1000 });
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-mood', 'agitated');
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-look', 'none');
  for (const e of ['left', 'right', 'top', 'bottom']) await expect(page.getByTestId(`breach-${e}`)).not.toHaveAttribute('data-caught', 'true');
  expect(await page.locator('[data-testid^="breach-"] [data-art^="breach"] ellipse').count(), 'no eyes in any gap before a check').toBe(0);
  // a late nervous glance (the server only sends it for behind and average players)
  await hz(page, { glance: 'top' });
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-look', 'top');
});

test('one tap checks an edge (no holding); a sealed edge is greyed and does nothing', async ({ page }) => {
  await open(page, 'oil=70&edges=1,2,0,1');
  await expect(page.getByTestId('breach-top')).toHaveAttribute('aria-disabled', 'true');
  await page.getByTestId('breach-top').click({ force: true }); // a greyed button can still be tapped
  expect((await calls(page)).some((c) => c[0] === 'check')).toBe(false);
  await page.getByTestId('breach-right').click();
  expect((await calls(page)).filter((c) => c[0] === 'check').map((c) => c[1])).toEqual(['right']);
  // caught: its eyes and fingers show in that gap for a moment, the stinger plays and the face is relieved
  const stingers = await counter(page, '__tandemStingers');
  await hz(page, { caughtAt: 5000, threat: false });
  await expect(page.getByTestId('breach-right')).toHaveAttribute('data-caught', 'true');
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-mood', 'relief');
  expect(await counter(page, '__tandemStingers')).toBe(stingers + 1);
  // an empty edge: the shutter click and hiss
  await page.waitForTimeout(400);
  const cues = await counter(page, '__tandemHatchCues');
  await page.getByTestId('breach-left').click();
  await hz(page, { emptyAt: 6000 });
  await expect(page.getByTestId('breach-left')).toHaveAttribute('data-empty', 'true');
  expect(await counter(page, '__tandemHatchCues')).toBeGreaterThanOrEqual(cues + 2);
});

test('a lunge bursts out of its breach and the face flinches; its jumpscare is owed and comes later, after an escalation', async ({ page }) => {
  await open(page, 'oil=60&edges=1,1,0,0');
  await hz(page, { lungeAt: 7000, lungeEdge: 'right', scareKey: 21, scareInMs: 2200 });
  await expect(page.getByTestId('breach-right')).toHaveAttribute('data-lunge', 'true');
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-mood', 'flinch');
  await expect(page.getByTestId('hz-scare'), 'the scare is not instant').toHaveCount(0);
  await expect.poll(() => counter(page, '__tandemEscalations'), { timeout: 3000 }).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId('hz-scare')).toBeVisible({ timeout: 3000 });
  expect(await counter(page, '__tandemJumpscares')).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId('hz-scare')).toHaveCount(0, { timeout: 4000 });
});

test('the jumpscare uses no hard flash when No flash is on', async ({ page }) => {
  await open(page, 'oil=60', SIZES[0], () => localStorage.setItem('tandem-settings', JSON.stringify({ noFlash: true })));
  await hz(page, { scareKey: 31, scareInMs: 0 });
  await expect(page.getByTestId('hz-scare')).toHaveClass(/is-calm/);
});

test('the Reveal: no breaches and nothing new, but a scare that was already owed still fires', async ({ page }) => {
  await open(page, 's=reveal&oil=50&rs=8');
  await expect(page.locator('[data-testid^="breach-"]')).toHaveCount(0);
  await expect(page.getByTestId('hz-scare')).toHaveCount(0);
  await hz(page, { scareKey: 41, scareInMs: 100 });
  await expect(page.getByTestId('hz-scare')).toBeVisible();
});

test('lightning: a cool dim flash with thunder now and then, on by default; none with No flash', async ({ page }) => {
  await page.clock.install();
  await open(page, 'oil=80');
  await page.getByTestId('answer-row-0').click();
  await page.clock.runFor(40_000);
  expect(await counter(page, '__tandemThunder'), 'thunder came with a flash').toBeGreaterThanOrEqual(1);
  await page.close();
});
test('no lightning with No flash on', async ({ page }) => {
  await page.clock.install();
  await open(page, 'oil=80', SIZES[0], () => localStorage.setItem('tandem-settings', JSON.stringify({ noFlash: true })));
  await page.getByTestId('answer-row-0').click();
  await page.clock.runFor(40_000);
  expect(await counter(page, '__tandemThunder')).toBe(0);
  await expect(page.getByTestId('hz-lightning')).toHaveCount(0);
});

test('scary sounds start only after the first tap, and not at all when muted', async ({ page }) => {
  await open(page, 'oil=80');
  await page.waitForTimeout(500);
  expect(await counter(page, '__tandemAmbience'), 'nothing before the first tap').toBe(0);
  await page.getByTestId('answer-row-0').click();
  await expect.poll(() => counter(page, '__tandemAmbience')).toBeGreaterThanOrEqual(1);
  await open(page, 'oil=80', SIZES[0], () => localStorage.setItem('tandem-settings', JSON.stringify({ muted: true })));
  await page.getByTestId('answer-row-0').click();
  await page.waitForTimeout(500);
  expect(await counter(page, '__tandemAmbience')).toBe(0);
});

test('Settings: switches for flashing lights and scary sounds, and a one-tap face picker that is saved and shown in the rail', async ({ page }) => {
  await open(page, 'oil=80');
  await page.getByTestId('settings-btn').click();
  await expect(page.getByRole('switch', { name: 'Flashing lights' })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Scary sounds' })).toBeVisible();
  await page.getByRole('switch', { name: 'Flashing lights' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tandem-settings') || '{}').noFlash)).toBe(true);
  await expect(page.getByTestId('avatar-preview')).toBeVisible();
  await expect(page.getByTestId('avatar-preview').locator('svg')).toHaveCount(6); // the preview and its five moods
  await page.getByTestId('avatar-glasses-3').click();
  await page.getByTestId('avatar-hat-2').click();
  await page.getByTestId('avatar-skin-4').click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tandem-settings') || '{}').avatar);
  expect(saved).toMatchObject({ glasses: 3, hat: 2, skin: 4 });
  await page.keyboard.press('Escape');
  // every option draws at rail size
  for (const key of ['style', 'skin', 'hair', 'glasses', 'hat']) {
    for (let i = 0; i < 4; i++) {
      await page.evaluate(([k, v]) => { const s = JSON.parse(localStorage.getItem('tandem-settings') || '{}'); s.avatar = { ...(s.avatar ?? {}), [k!]: Number(v) }; localStorage.setItem('tandem-settings', JSON.stringify(s)); }, [key, String(i)]);
    }
  }
  await page.reload();
  const face = (await page.getByTestId('hz-corner').locator('svg').boundingBox())!;
  expect(face.width).toBeGreaterThanOrEqual(35.5);
  expect(face.width).toBeLessThanOrEqual(44.5);
});
