import { test, expect, type Page } from '@playwright/test';
import { PHONES, VIEWPORTS, drawnOnTop, mockGlyphs, expectControlRules, expectNoErrors, expectNoScroll, filters, onTop, watchErrors } from './helpers/ui';

/**
 * Horror Mode lighting on the real table screen (test harness, fixed state).
 * Rules: the room and the card backing darken with the oil; only the English answers on normal cards are masked,
 * cut out at the lantern ring; Recall cards and the Reveal stay lit; under 5% oil the game UI turns night-vision green.
 */
type W = Record<string, any>;
async function open(page: Page, q: string, size: { width: number; height: number } = PHONES[0], init?: () => void) {
  await page.setViewportSize(size);
  if (init) await page.addInitScript(init);
  await page.goto(`/test-harness/table.html?h=1&${q}`);
  await expect(page.getByTestId('table-screen')).toBeVisible();
}
const patch = (page: Page, p: Record<string, unknown>) => page.evaluate((x) => (window as unknown as W).__patch(x), p);
const calls = (page: Page) => page.evaluate(() => (window as unknown as { __calls: unknown[][] }).__calls);
const shellVar = (page: Page, k: string) => page.getByTestId('table-screen').evaluate((e, key) => (e as HTMLElement).style.getPropertyValue(key), k);
const cardVar = (page: Page, k: string) => page.locator('.tbl-card').evaluate((e, key) => (e as HTMLElement).style.getPropertyValue(key), k);
const aboveMask = (page: Page, i: number) => page.evaluate((idx) => {
  const mask = document.querySelector('[data-testid="hz-darkroom"]');
  const wrap = document.querySelector(`[data-testid="answer-row-${idx}"]`)?.closest('.tbl-rowwrap');
  const z = (e: Element) => { const v = getComputedStyle(e).zIndex; return v === 'auto' ? 0 : Number(v); };
  return !!mask && !!wrap && z(wrap) > z(mask);
}, i);
const LIT_QUESTION = ['.tbl-word-text', '.tbl-reading', '[data-testid="hz-lantern"]', '.tbl-id', '[data-testid="timer"]', '[data-testid="mute-btn"]', '[data-testid="settings-btn"]',
  '[data-testid="rank-strip"]', '[data-testid="ability-spin"]', '[data-testid="ability-bomb"]', '[data-testid="status-row"]'];

const OILS = [100, 40, 12, 4, 0] as const;
test('normal card, 100% to 0% and a blackout: room and card backing darken step by step, the answer mask never covers the rest', async ({ page }) => {
  const errors = watchErrors(page);
  let prev = -1;
  for (const oil of OILS) {
    await open(page, `oil=${oil}&edges=1,1,1,1`);
    const dim = Number(await shellVar(page, '--hz-dim'));
    expect(dim, `darker at ${oil}%`).toBeGreaterThanOrEqual(prev);
    prev = dim;
    if (oil === 0) expect(dim).toBe(1);
    // the card backing's top layer is the room darkness (the browser writes an opaque colour as rgb(...))
    const top = await page.getByTestId('question-card').evaluate((e) => getComputedStyle(e).backgroundImage.split('),')[0]);
    const alpha = top.startsWith('linear-gradient(rgb(0, 0, 0') ? 1 : Number(/^linear-gradient\(rgba\(0, 0, 0, ([\d.]+)/.exec(top)?.[1] ?? NaN);
    expect(Math.abs(alpha - dim), `the card backing darkens with the room (${top})`).toBeLessThan(0.01);
    if (oil < 100) await expect(page.getByTestId('hz-oil-veil')).toHaveCSS('z-index', '0');
    const mask = page.getByTestId('hz-darkroom');
    await expect(mask).toHaveCount(1);
    await expect(mask).toHaveCSS('pointer-events', 'none');
    for (const sel of LIT_QUESTION) expect(await onTop(page, sel), `${sel} lit at ${oil}%`).toBe(true);
    for (const e of ['left', 'right', 'top', 'bottom']) {
      const b = (await page.getByTestId(`hole-${e}-0`).boundingBox())!;
      expect(await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('[data-testid^="hole-"]')?.getAttribute('data-testid'), [b.x + b.width / 2, b.y + b.height / 2]), `${e} hole at ${oil}%`).toBe(`hole-${e}-0`);
    }
    await expectNoScroll(page);
  }
  await open(page, 's=blackout&oil=60&edges=1,1,1,1');
  expect(await shellVar(page, '--hz-dim'), 'a blackout is pitch black').toBe('1');
  for (const sel of LIT_QUESTION) expect(await onTop(page, sel), `${sel} lit in a blackout`).toBe(true);
  expectNoErrors(errors);
});

test('the flicker is on the room only: the answer mask never animates', async ({ page }) => {
  await open(page, 'oil=12');
  await expect(page.getByTestId('hz-dark')).toHaveClass(/is-flicker/);
  const mask = page.getByTestId('hz-darkroom');
  await expect(mask).toHaveCSS('animation-name', 'none');
  expect(await mask.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  expect(await mask.evaluate((e) => getComputedStyle(e).transitionProperty)).not.toMatch(/opacity|background/);
  await open(page, 'oil=12', PHONES[0], () => localStorage.setItem('tandem-settings', JSON.stringify({ noFlash: true })));
  await expect(page.getByTestId('hz-dark')).not.toHaveClass(/is-flicker/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/test-harness/table.html?h=1&oil=12');
  await expect(page.getByTestId('hz-dark')).not.toHaveClass(/is-flicker/);
  await expect(page.getByTestId('hz-lightning')).toHaveCount(0);
});

test('the lantern ring: the mask is cut tightly at its drawn radius and follows the pointer; a Wide Catch ring cuts a wider hole', async ({ page }) => {
  await open(page, 'oil=0');
  const rows = (await page.getByTestId('answer-rows').boundingBox())!;
  await page.mouse.move(rows.x + rows.width * 0.3, rows.y + rows.height * 0.3);
  await expect.poll(async () => Math.abs(parseFloat(await cardVar(page, '--ring-rx')) - rows.width * 0.3), { timeout: 4000 }).toBeLessThan(12);
  await page.mouse.move(rows.x + rows.width * 0.7, rows.y + rows.height * 0.8);
  await expect.poll(async () => Math.abs(parseFloat(await cardVar(page, '--ring-ry')) - rows.height * 0.8), { timeout: 4000 }).toBeLessThan(12);
  const cut = async () => page.locator('.tbl-card').evaluate((card) => {
    const r = parseFloat((card as HTMLElement).style.getPropertyValue('--ring-r'));
    const ring = document.querySelector('[data-testid="catch-ring"]')!.getBoundingClientRect();
    const bg = getComputedStyle(card.querySelector('[data-testid="hz-darkroom"]')!).backgroundImage;
    return { r, drawn: ring.width / 2, stops: [...bg.matchAll(/(-?[\d.]+)px/g)].map((x) => Number(x[1])), bg };
  });
  const c = await cut();
  expect(Math.abs(c.r - c.drawn), 'the mask radius is the drawn ring').toBeLessThan(1.5);
  expect(c.stops.some((s) => Math.abs(s - (c.r - 1)) < 0.6) && c.stops.some((s) => Math.abs(s - (c.r + 1)) < 0.6), c.bg).toBe(true);
    // at 0% night vision is on, so the dark is green-black; either way opaque outside the ring and clear inside it
    expect(c.bg, 'pitch black outside the ring at 0%').toMatch(/rgb\((4, 2, 2|2, 14, 5)\) [\d.]+px\)$/);
    expect(c.bg, 'clear inside the ring').toMatch(/rgba\((4, 2, 2|2, 14, 5), 0\) 0px/);
  await open(page, 's=wide&oil=0');
  await page.mouse.move(rows.x + rows.width / 2, rows.y + rows.height / 2);
  await page.waitForTimeout(400);
  expect((await cut()).r, 'Wide Catch makes the peek hole bigger').toBeGreaterThan(c.r * 1.3);
});

test('the Hint sentence, the x2 badge and the English-speaker label stay lit and untinted at 0% oil', async ({ page }) => {
  await open(page, 's=hint-active&oil=0');
  for (const sel of ['[data-testid="hint-text"]', '.tbl-final', '.tbl-word-text']) {
    await expect(page.locator(sel).first()).toBeVisible();
    expect(await onTop(page, sel), `${sel} lit`).toBe(true);
    expect(await filters(page, sel), `${sel} untinted`).toBe('');
  }
  await open(page, 's=dir-en&oil=0');
  const second = page.locator('.tbl-reading', { has: page.locator('b') });
  await expect(second).toBeVisible();
  expect(await onTop(page, '.tbl-reading')).toBe(true);
  expect(await filters(page, '.tbl-reading')).toBe('');
});

test('bombs (regular, returned and the Overclock hazard) and the ink are drawn above the dark at 0% oil; taps go through the ink', async ({ page }) => {
  await open(page, 's=bombs-zero-oil&oil=0');
  const bombs = page.getByTestId('falling-bomb');
  await expect(bombs).toHaveCount(3);
  await expect(page.locator('[data-testid="falling-bomb"][data-hazard]')).toHaveCount(1);
  await expect(page.locator('[data-testid="falling-bomb"][data-returned]')).toHaveCount(1);
  for (let i = 0; i < 3; i++) expect(await drawnOnTop(page, `[data-testid="falling-bomb"] >> nth=${i}`), `bomb ${i} above the dark`).toBe(true);
  await open(page, 's=ink&oil=0');
  const ink = page.getByTestId('ink-splat');
  await expect(ink).toHaveCSS('pointer-events', 'none');
  expect(await drawnOnTop(page, '[data-testid="ink-splat"]'), 'ink is above the answer mask').toBe(true);
  await page.getByTestId('answer-row-2').click();
  expect((await calls(page)).some((c) => c[0] === 'choose' && c[1] === 2), 'the tap went through the ink').toBe(true);
});

test('locking in lights only my row; the other three stay masked and the right answer is never on the page', async ({ page }) => {
  await open(page, 's=chosen&oil=4');
  expect(await aboveMask(page, 1)).toBe(true);
  for (const i of [0, 2, 3]) expect(await aboveMask(page, i), `row ${i} stays dark`).toBe(false);
  expect(await filters(page, '[data-testid="answer-row-1"]'), 'my row keeps its colour in night vision').not.toContain('sepia');
  expect(await page.evaluate(() => document.querySelectorAll('[data-correct], .is-right, .is-correct').length), 'no right-answer marks in the question').toBe(0);
  await expect(page.getByTestId('answer-row-1')).toHaveAttribute('aria-pressed', 'true');
});

for (const s of ['recall', 'recall-choice', 'recall-cjk']) {
  test(`Recall (${s}) stays fully lit at 20%, 4% and 0% oil: no answer mask over the prompt or the choices`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const oil of [20, 4, 0]) {
      await open(page, `s=${s}&oil=${oil}&edges=1,1,1,1`);
      await expect(page.getByTestId('hz-darkroom')).toHaveCount(0);
      const choices = s === 'recall' ? '.tbl-tiles button' : '[data-testid^="answer-row-"]';
      const n = await page.locator(choices).count();
      expect(n).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < n; i++) {
        expect(await onTop(page, `${choices} >> nth=${i}`), `choice ${i} lit at ${oil}%`).toBe(true);
        expect(await filters(page, `${choices} >> nth=${i}`), `choice ${i} untinted at ${oil}%`).not.toContain('sepia');
      }
      const prompt = s === 'recall-cjk' ? '.tbl-prompt.is-main' : '.tbl-prompt';
      expect(await onTop(page, prompt), `prompt lit at ${oil}%`).toBe(true);
      expect(await filters(page, prompt)).toBe('');
      await expectNoScroll(page);
    }
    expectNoErrors(errors);
  });
}

test('Reverse Recall shows four CJK choices and an English prompt, never the word', async ({ page }) => {
  await open(page, 's=recall-cjk&oil=20');
  await expect(page.getByTestId('reverse-recall')).toBeVisible();
  for (let i = 0; i < 4; i++) await expect(page.getByTestId(`answer-row-${i}`)).not.toHaveText(/[a-z]{3}/i);
  await expect(page.locator('.tbl-word-text')).toHaveCount(0);
});

test('the Reveal at 12%, 4% and 0% oil: the room stays dark, everything to read and every button stays lit and works', async ({ page }) => {
  const errors = watchErrors(page);
  for (const oil of [12, 4, 0]) {
    await open(page, `s=reveal-horror&oil=${oil}&rs=8`);
    await expect(page.getByTestId('hz-oil-veil')).toBeVisible();
    await expect(page.getByTestId('hz-darkroom')).toHaveCount(0);
    for (const sel of ['.tbl-rel', '.tbl-forms', '.tbl-mean-two', '[data-testid="note-btn"]', '.obs', '[data-testid="result-mine"]', '[data-testid="full-list-btn"]', '[data-testid="votes-btn"]',
      '[data-testid="lock-btn"]', '[data-testid="fate-btn"]', '[data-testid="team-up"]', '[data-testid="next-card"]', '[data-testid="chat-btn"]', '[data-testid="mute-btn"]', '[data-testid="settings-btn"]']) {
      await expect(page.locator(sel).first(), `${sel} at ${oil}%`).toBeVisible();
      expect(await onTop(page, sel), `${sel} lit at ${oil}%`).toBe(true);
    }
    for (const sel of ['.tbl-rel', '.tbl-forms', '.tbl-mean-two', '.obs']) expect(await filters(page, sel), `${sel} untinted`).toBe('');
    await expectNoScroll(page);
    await expectControlRules(page);
  }
  // the buttons work: the votes sheet and the note open, Escape closes them
  await page.getByTestId('votes-btn').click();
  await expect(page.getByTestId('votes-sheet')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('votes-sheet')).toHaveCount(0);
  await page.getByTestId('note-btn').click();
  await expect(page.getByRole('dialog', { name: 'Note' })).toBeVisible();
  expect(await onTop(page, '.tbl-note-full')).toBe(true);
  await page.keyboard.press('Escape');
  await page.getByTestId('next-card').click();
  expect((await calls(page)).some((c) => c[0] === 'next')).toBe(true);
  // not the host: a Waiting for <host> line instead of Next
  await open(page, 's=reveal-horror&oil=0&rs=8&creator=0');
  await expect(page.getByTestId('next-wait')).toContainText('Waiting for Bob');
  expect(await onTop(page, '[data-testid="next-wait"]')).toBe(true);
  expectNoErrors(errors);
});

test('night vision only under 5% oil; the words, Recall, the Reveal text, rims, a rattling prop and Low keep their colour', async ({ page }) => {
  for (const oil of [24, 12, 5]) {
    await open(page, `oil=${oil}`);
    await expect(page.getByTestId('table-screen')).not.toHaveAttribute('data-night-vision', /.*/);
    expect(await filters(page, '[data-testid="ability-rail"]'), `no tint at ${oil}%`).toBe('');
    await expect(page.getByTestId('hz-tint'), 'the old faint tint is gone').toHaveCount(0);
  }
  await open(page, 'oil=24');
  await expect(page.getByTestId('hz-low')).toHaveText('Low');
  for (const oil of [4, 0]) {
    await open(page, `oil=${oil}&edges=1,1,1,1&threat=left`);
    await expect(page.getByTestId('table-screen')).toHaveAttribute('data-night-vision', 'true');
    for (const sel of ['[data-testid="ability-rail"]', '[data-testid="status-row"]', '[data-testid="rank-strip"]', '[data-testid="settings-btn"]', '.tbl-id', '.hz-lantern-art',
      '.hz-edge-right .hz-edge-prop', '[data-testid="answer-row-0"]']) {
      expect(await filters(page, sel), `${sel} green at ${oil}%`).toContain('sepia');
    }
    for (const sel of ['.tbl-word-text', '.tbl-reading', '.hz-hole-rim', '.hz-edge.is-rattling .hz-edge-prop', '[data-testid="hz-low"]']) {
      if (!(await page.locator(sel).count())) continue;
      expect(await filters(page, sel), `${sel} keeps its colour at ${oil}%`).not.toContain('sepia');
    }
    await page.getByTestId('ability-spin').hover();
    const tip = page.locator('.kb-tip');
    await expect(tip).toBeVisible();
    expect(await filters(page, '.kb-tip'), 'tooltips untinted').toBe('');
  }
  await open(page, 's=reveal-horror&oil=0&rs=8');
  for (const sel of ['[data-testid="next-card"]', '[data-testid="votes-btn"]', '[data-testid="standings"]']) expect(await filters(page, sel), `${sel} green in the Reveal`).toContain('sepia');
  for (const sel of ['.tbl-rel', '.obs', '.tbl-mean-two']) expect(await filters(page, sel), `${sel} untinted in the Reveal`).toBe('');
  await open(page, 's=bombs-zero-oil&oil=0');
  expect(await filters(page, '[data-testid="falling-bomb"]')).toContain('sepia');
});

test('watchers and the host reading: the ring is there at once and moves, the mask covers the picks, and no ring moves are sent', async ({ page }) => {
  for (const q of ['spectator=1&oil=30', 'reading=1&oil=30', 'spectator=1&reading=1&oil=0']) {
    await open(page, `${q}&edges=1,1,1,1`);
    await expect(page.getByTestId('catch-ring'), q).toBeVisible();
    await expect(page.getByTestId('hz-darkroom'), q).toHaveCount(1);
    const rows = (await page.getByTestId('answer-rows').boundingBox())!;
    const ry = async () => parseFloat(await cardVar(page, '--ring-ry'));
    await page.mouse.move(rows.x + rows.width / 2, rows.y + rows.height * 0.75);
    await expect.poll(async () => Math.abs((await ry()) - rows.height * 0.75), { timeout: 4000, message: `${q}: the ring follows` }).toBeLessThan(14);
    expect((await calls(page)).filter((c) => c[0] === 'ring'), `${q}: no ring moves sent`).toEqual([]);
  }
  await open(page, 'spectator=1&oil=30');
  await expect(page.getByTestId('answer-rows')).toContainText('Bob');
  await open(page, 'reading=1&oil=30');
  await expect(page.getByTestId('timer-reading')).toBeVisible();
});

test('Observe stays fully lit and untinted in low light, at 0% and in night vision, in the question and the Reveal', async ({ page }) => {
  await mockGlyphs(page);
  for (const q of ['s=observe&w=0&oil=12', 's=observe&w=0&oil=3', 's=observe&w=0&oil=0', 's=reveal-horror&w=0&oil=0&rs=8']) {
    await open(page, `${q}&edges=1,1,1,1`);
    const obs = page.getByTestId('observe');
    await expect(obs, q).toBeVisible();
    expect(await onTop(page, '[data-testid="observe"] [data-observe-item]'), `${q}: lit`).toBe(true);
    expect(await filters(page, '[data-testid="observe"]'), `${q}: untinted`).toBe('');
  }
});

for (const size of VIEWPORTS) {
  test(`every lighting state renders cleanly at ${size.width}x${size.height} (no errors, controls usable, nothing scrolls on phones)`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const q of ['oil=0&edges=1,1,1,1', 's=reveal-horror&oil=0&rs=8', 's=recall-cjk&oil=4', 's=hint-active&oil=3', 's=blackout&oil=50']) {
      await open(page, q, size);
      for (const sel of ['[data-testid="settings-btn"]', '[data-testid="mute-btn"]']) expect(await onTop(page, sel), `${q}: ${sel}`).toBe(true);
      if (size.width === 390) { await expectNoScroll(page); await expectControlRules(page); }
    }
    expectNoErrors(errors);
  });
}
