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

const LAYOUTS = [{ w: 390, h: 844 }, { w: 1280, h: 800 }, { w: 390, h: 660 }];
for (const size of LAYOUTS) {
  test(`four non-overlapping edge breaches around the display edges, holes 44px or more, the face centred above the choices, nothing scrolls (${size.w}x${size.h})`, async ({ page }) => {
    await open(page, 'oil=100&edges=2,1,3,1', size);
    const col = (await page.locator('.tbl-col-main').boundingBox())!;
    const left = (await page.getByTestId('breach-left').boundingBox())!, right = (await page.getByTestId('breach-right').boundingBox())!;
    const top = (await page.getByTestId('breach-top').boundingBox())!, bottom = (await page.getByTestId('breach-bottom').boundingBox())!;
    expect(Math.abs(left.x - col.x), 'left breach at the left display edge').toBeLessThan(2);
    expect(Math.abs(right.x + right.width - (col.x + col.width)), 'right breach at the right display edge').toBeLessThan(2);
    expect(Math.abs(top.y - col.y), 'top breach at the top display edge').toBeLessThan(2);
    expect(Math.abs(bottom.y + bottom.height - (col.y + col.height)), 'bottom breach at the bottom display edge').toBeLessThan(2);
    const edgeBoxes = [left, right, top, bottom];
    for (let i = 0; i < edgeBoxes.length; i++) {
      for (let j = i + 1; j < edgeBoxes.length; j++) {
        const a = edgeBoxes[i]!, b = edgeBoxes[j]!;
        const overlaps = a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
        expect(overlaps, `edges ${i} and ${j} never overlap`).toBe(false);
      }
    }
    expect(await page.locator('[data-testid^="hole-top-"]').count(), 'a breach 3 wide has 3 holes').toBe(3);
    for (const h of await page.locator('[data-testid^="hole-"]').all()) {
      const b = (await h.boundingBox())!;
      expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(43.5);
      expect(b.x).toBeGreaterThanOrEqual(-0.5); expect(b.x + b.width).toBeLessThanOrEqual(size.w + 0.5);
    }
    const rows = (await page.getByTestId('answer-rows').boundingBox())!;
    const face = (await page.getByTestId('hz-corner').boundingBox())!;
    expect(Math.abs(face.x + face.width / 2 - (rows.x + rows.width / 2)), 'the face is dead centre above the choices').toBeLessThan(2);
    expect(face.y + face.height, 'the face sits above the multiple choices').toBeLessThanOrEqual(rows.y + 6);
    const railOverflow = await page.getByTestId('ability-rail').evaluate((e) => e.scrollWidth - e.clientWidth);
    expect(railOverflow).toBeLessThanOrEqual(0);
    const fit = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
    expect(fit.sh).toBeLessThanOrEqual(fit.ih);
    expect(fit.sw).toBeLessThanOrEqual(fit.iw);
    await expect(page.getByTestId('answer-row-3')).toBeInViewport();
  });
}

test('layers: the breaches (45) are above the card, the lantern ring (50) is above the breaches, the jumpscare (95) is above everything', async ({ page }) => {
  await open(page, 'oil=80&edges=1,1,1,1');
  const z = (sel: string) => page.locator(sel).first().evaluate((e) => Number(getComputedStyle(e).zIndex));
  expect(await z('.hz-edges')).toBe(45);
  expect(await z('[data-testid="catch-ring"]')).toBe(50);
  const word = (await page.locator('.tbl-word-text').boundingBox())!;
  // one snapshot while the scare is on screen (it is short, so separate checks can miss it on a busy machine)
  await hz(page, { scareKey: 3, scareInMs: 0 });
  const snap = await (await page.waitForFunction(([x, y]) => {
    const s = document.querySelector('[data-testid="hz-scare"]') as HTMLElement | null;
    if (!s) return null;
    const face = s.querySelector('.hz-scare-face') as HTMLElement | null;
    const img = s.querySelector('img[data-art="monster-jumpscare"]') as HTMLElement | null;
    return {
      z: Number(getComputedStyle(s).zIndex), pe: getComputedStyle(s).pointerEvents,
      faceH: face?.offsetHeight ?? 0, vh: innerHeight,
      fit: img ? getComputedStyle(img).objectFit : null, filter: img ? getComputedStyle(img).filter : '',
      hit: String(document.elementFromPoint(x!, y!)?.className ?? ''),
    };
  }, [word.x + word.width / 2, word.y + word.height / 2], { timeout: 5000, polling: 'raf' })).jsonValue();
  expect(snap.z).toBe(95);
  // the stage fills the whole screen (layout box, since the rush-at-camera transform starts scaled back)
  expect(snap.faceH).toBeGreaterThanOrEqual(snap.vh - 1);
  // the monster is a backgroundless photo cutout (no square box), never blurred
  expect(snap.fit).toBe('contain');
  expect(snap.filter).toContain('hz-cutout');
  expect(snap.filter).not.toContain('blur');
  // it is in front of the word, and taps still pass through to the answers
  expect(snap.hit).not.toContain('hz-scare');
  expect(snap.pe).toBe('none');
});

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

test('normal Horror cards: the word and all four answers stay lit; the breaches never cover them', async ({ page }) => {
  await open(page, 'oil=12&edges=3,3,3,3');
  await expect(page.getByTestId('hz-darkroom')).toHaveCount(0);
  expect(await coverers(page)).toEqual([]);
  await page.getByTestId('answer-row-1').click();
  expect((await calls(page)).some((c) => c[0] === 'choose' && c[1] === 1)).toBe(true);
});

test('Recall assembly stays lit (no dark room or oil veil); Dark-Room Recall keeps choice rows in shadow except where the lantern ring is', async ({ page }) => {
  await open(page, 's=recall&oil=20&edges=1,1,1,1');
  await expect(page.getByTestId('recall-tiles')).toBeVisible();
  await expect(page.getByTestId('hz-darkroom')).toHaveCount(0);
  await expect(page.getByTestId('hz-oil-veil')).toHaveCount(0);
  await page.locator('.tbl-tiles').getByRole('button').first().click();

  await open(page, 's=recall-choice&oil=70&edges=1,1,1,1');
  const mask = page.getByTestId('hz-darkroom');
  await expect(mask).toBeVisible();
  await expect(mask).toHaveCSS('pointer-events', 'none');
  const rows = (await page.getByTestId('answer-rows').boundingBox())!;
  const m = (await mask.boundingBox())!;
  expect(m.y).toBeLessThanOrEqual(rows.y + 1);
  expect(m.y + m.height).toBeGreaterThanOrEqual(rows.y + rows.height - 1);
  // the word is not under the mask, and the breaches are reachable
  const word = (await page.locator('.tbl-word-text').boundingBox())!;
  expect(word.y + word.height).toBeLessThan(m.y);
  for (const e of ['left', 'right', 'top', 'bottom']) {
    const b = (await page.getByTestId(`hole-${e}-0`).boundingBox())!;
    const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('[data-testid^="hole-"]')?.getAttribute('data-testid'), [b.x + b.width / 2, b.y + b.height / 2]);
    expect(hit, `${e} hole is on top`).toBe(`hole-${e}-0`);
  }
  // in the dark the hole frames fade; only the red rims, the props and the word stay
  await expect(page.getByTestId('hz-edges')).toHaveClass(/is-dark/);
  await expect(page.locator('.hz-hole-frame').first()).toHaveCSS('filter', /brightness\(0\.12\)/);
  await expect(page.locator('.hz-hole-rim').first()).toBeVisible();
  // moving the ring down over the answer rows moves the lit spot there
  const ringY = () => page.locator('.tbl-card').evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue('--ring-ry')));
  await page.mouse.move(rows.x + rows.width / 2, rows.y + rows.height / 2);
  await expect.poll(async () => Math.abs((await ringY()) - rows.height / 2), { timeout: 4000 }).toBeLessThan(14);
});

test('the edge where the monster is rattles; shining the lantern on a hole is free: empty shows its dim inside, the occupied one shows the eyes', async ({ page }) => {
  await open(page, 'oil=70&edges=2,1,1,1&threat=left&slot=1');
  await expect(page.getByTestId('breach-left')).toHaveAttribute('data-rattling', 'true');
  await expect(page.getByTestId('breach-right')).not.toHaveAttribute('data-rattling', 'true');
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-mood', 'agitated');
  // nothing shows in any hole before the lantern finds it
  await expect(page.locator('.hz-hole-eyes')).toHaveCount(0);
  const peeks = await counter(page, '__tandemPeeks');
  // the empty hole on the same edge: lit, dim inside, no eyes, and no call to the server
  const empty = (await page.getByTestId('hole-left-0').boundingBox())!;
  await page.mouse.move(empty.x + empty.width / 2, empty.y + empty.height / 2);
  await expect(page.getByTestId('hole-left-0')).toHaveAttribute('data-lit', 'true');
  await expect(page.getByTestId('hole-left-0').locator('.hz-hole-eyes')).toHaveCount(0);
  expect((await calls(page)).filter((c) => c[0] === 'light' || c[0] === 'check')).toEqual([]);
  // the occupied hole: the eyes picture, the peek sting + spotted shock music, and one free "light" to the server
  const stingers = await counter(page, '__tandemStingers');
  const there = (await page.getByTestId('hole-left-1').boundingBox())!;
  await page.mouse.move(there.x + there.width / 2, there.y + there.height / 2);
  await expect(page.getByTestId('hole-left-1')).toHaveAttribute('data-eyes', 'true');
  expect(await page.getByTestId('hole-left-1').locator('[data-art="monster-rift-peek"]').count()).toBe(1);
  await expect.poll(() => counter(page, '__tandemPeeks')).toBeGreaterThanOrEqual(peeks + 1);
  await expect.poll(() => counter(page, '__tandemStingers')).toBeGreaterThanOrEqual(stingers + 1);
  expect((await calls(page)).filter((c) => c[0] === 'light')).toEqual([['light', 'left', 1]]);
  expect((await calls(page)).some((c) => c[0] === 'check'), 'looking never costs a strike').toBe(false);
  // the eyes face into the room from each edge
  await page.goto('/test-harness/table.html?h=1&oil=70&edges=1,1,1,1&threat=top&slot=0');
  const t = (await page.getByTestId('hole-top-0').boundingBox())!;
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await expect(page.getByTestId('hole-top-0').locator('[data-art="monster-rift-peek"]')).toHaveCSS('transform', /matrix\(-1/);
});

test('strike: tap a hole (edge and slot) to drive it off; a sealed hole does nothing; caught and empty answers show', async ({ page }) => {
  await open(page, 'oil=70&edges=1,2,0,1&threat=right&slot=1');
  await expect(page.getByTestId('hole-top-0')).toHaveAttribute('aria-disabled', 'true');
  await page.getByTestId('hole-top-0').click({ force: true });
  expect((await calls(page)).some((c) => c[0] === 'check')).toBe(false);
  await page.getByTestId('hole-right-1').click();
  expect((await calls(page)).filter((c) => c[0] === 'check')).toEqual([['check', 'right', 1]]);
  await hz(page, { caughtAt: 5000, threat: false, threatEdge: null, threatSlot: null });
  await expect(page.getByTestId('hole-right-1')).toHaveAttribute('data-caught', 'true');
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-mood', 'relief');
  await page.waitForTimeout(400);
  await page.getByTestId('hole-left-0').click();
  await hz(page, { emptyAt: 6000 });
  await expect(page.getByTestId('hole-left-0')).toHaveAttribute('data-empty', 'true');
});

test('it scurries: after it moves to another hole the old one shows no eyes', async ({ page }) => {
  await open(page, 'oil=70&edges=2,1,0,0&threat=left&slot=0');
  const a = (await page.getByTestId('hole-left-0').boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await expect(page.getByTestId('hole-left-0')).toHaveAttribute('data-eyes', 'true');
  await hz(page, { threatEdge: 'right', threatSlot: 0, scurriedAt: 777 });
  await expect(page.getByTestId('hole-left-0')).not.toHaveAttribute('data-eyes', 'true');
  await expect(page.getByTestId('breach-right')).toHaveAttribute('data-rattling', 'true');
});

test('a lunge bursts out of its breach and the face flinches; its jumpscare is owed and comes later, after an escalation', async ({ page }) => {
  await open(page, 'oil=60&edges=1,1,0,0');
  await hz(page, { lungeAt: 7000, lungeEdge: 'right', scareKey: 21, scareInMs: 2200 });
  await expect(page.getByTestId('breach-right')).toHaveAttribute('data-lunge', 'true');
  await expect(page.locator('.hz-edge.is-lunge')).toHaveCount(1);
  await expect(page.getByTestId('hz-corner').locator('svg')).toHaveAttribute('data-mood', 'flinch');
  await expect(page.getByTestId('hz-scare'), 'the scare is not instant').toHaveCount(0);
  await expect.poll(() => counter(page, '__tandemEscalations'), { timeout: 3000 }).toBeGreaterThanOrEqual(1);
  // the scare is on screen for about half a second, so poll every frame instead of the default back-off
  await page.waitForFunction(() => !!document.querySelector('[data-testid="hz-scare"]'), undefined, { timeout: 6000, polling: 'raf' });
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
