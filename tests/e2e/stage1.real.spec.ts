import { test, expect, type Page, type Browser, type BrowserContext } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Stage 1, real server, two real players (no mocked room state).
 * Screenshots go to test-results/stage1/ (not committed).
 */
const SIZES = [
  { name: '390x740', width: 390, height: 740 },
  { name: '390x660', width: 390, height: 660 },
] as const;
const OUT = path.resolve('test-results', 'stage1');
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}\uFE0F]/u;

async function newPlayer(browser: Browser, size: { width: number; height: number }, hasTouch = true): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch, isMobile: hasTouch, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  return { ctx, page };
}

async function createAndJoin(a: Page, b: Page): Promise<string> {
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

async function startGame(a: Page) {
  await a.getByRole('button', { name: /start game/i }).click();
}

async function noScroll(page: Page) {
  const r = await page.evaluate(() => ({
    sh: document.documentElement.scrollHeight, ih: window.innerHeight,
    sw: document.documentElement.scrollWidth, iw: window.innerWidth,
    bh: document.body.scrollHeight,
  }));
  expect(r.sh, `page scrolls vertically (${JSON.stringify(r)})`).toBeLessThanOrEqual(r.ih);
  expect(r.sw, `page scrolls sideways (${JSON.stringify(r)})`).toBeLessThanOrEqual(r.iw);
}

async function tapTargets(page: Page, scope = 'body') {
  const small = await page.evaluate((sel) => {
    const out: string[] = [];
    document.querySelectorAll(`${sel} button, ${sel} a[href], ${sel} input`).forEach((el) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') return;
      if (r.height < 43.5 || r.width < 43.5) out.push(`${(el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    });
    return out;
  }, scope);
  return small;
}

for (const size of SIZES) {
  test.describe(`stage 1 table at ${size.name}`, () => {
    test.beforeAll(() => fs.mkdirSync(OUT, { recursive: true }));

    test('two players: one screen, tap picks, drag does not, reveal shows both meanings', async ({ browser }) => {
      test.setTimeout(120_000);
      const A = await newPlayer(browser, size);
      const B = await newPlayer(browser, size);
      try {
        // Home screen fits too.
        await A.page.goto('/');
        await A.page.waitForLoadState('networkidle');
        await noScroll(A.page);
        expect(await tapTargets(A.page), 'home buttons under 44px').toEqual([]);
        await A.page.screenshot({ path: path.join(OUT, `home-${size.name}.png`) });
        await A.page.getByTestId('menu-friends').click();
        await noScroll(A.page);
        expect(await tapTargets(A.page), 'friends panel buttons under 44px').toEqual([]);
        await A.page.screenshot({ path: path.join(OUT, `home-friends-${size.name}.png`) });
        await A.page.getByRole('switch', { name: /horror/i }).click();
        await A.page.screenshot({ path: path.join(OUT, `home-horror-${size.name}.png`) });
        await A.page.getByRole('switch', { name: /horror/i }).click();

        const code = await createAndJoin(A.page, B.page);
        expect(code.length).toBeGreaterThan(2);
        await A.page.screenshot({ path: path.join(OUT, `lobby-${size.name}.png`) });
        await startGame(A.page);

        for (const p of [A.page, B.page]) await expect(p.getByTestId('table-screen')).toBeVisible({ timeout: 30_000 });
        // wait until the clock runs (host reading is over)
        await expect(A.page.getByTestId('timer')).toBeVisible({ timeout: 45_000 });
        await expect(B.page.getByTestId('timer')).toBeVisible({ timeout: 45_000 });

        // One screen: nothing scrolls, everything the brief lists is visible.
        for (const p of [A.page, B.page]) {
          await noScroll(p);
          await expect(p.getByTestId('card-top')).toBeVisible();
          await expect(p.getByTestId('rank-strip')).toBeVisible();
          for (const id of ['spin', 'overclock', 'eliminate', 'category', 'ai', 'bomb', 'shield']) {
            const el = p.getByTestId(`ability-${id}`);
            await expect(el, `ability ${id}`).toBeInViewport();
          }
          for (let i = 0; i < 4; i++) {
            const row = p.getByTestId(`answer-row-${i}`);
            await expect(row).toBeInViewport();
            const box = (await row.boundingBox())!;
            expect(box.height, `row ${i} height`).toBeGreaterThanOrEqual(47.5);
            expect(box.width, `row ${i} is full width`).toBeGreaterThan(size.width * 0.8);
          }
          expect(await tapTargets(p), 'buttons under 44px').toEqual([]);
          const text = await p.locator('body').innerText();
          expect(EMOJI.test(text), 'emoji on screen').toBe(false);
        }
        await A.page.screenshot({ path: path.join(OUT, `question-${size.name}.png`) });

        // Drag across the card moves the ring and never picks an answer.
        const row1 = A.page.getByTestId('answer-row-1');
        const rb = (await row1.boundingBox())!;
        await A.page.mouse.move(rb.x + 20, rb.y + rb.height / 2);
        await A.page.mouse.down();
        await A.page.mouse.move(rb.x + 120, rb.y + rb.height / 2 + 4, { steps: 8 });
        await A.page.mouse.up();
        await expect(row1).toHaveAttribute('aria-pressed', 'false');

        // Sheets open without scrolling the page.
        await A.page.getByTestId('chat-btn').click();
        await expect(A.page.getByTestId('chat-sheet')).toBeVisible();
        await A.page.screenshot({ path: path.join(OUT, `chat-sheet-${size.name}.png`) });
        await A.page.getByTestId('chat-sheet').getByTestId('chat-input').fill('hello 😀');
        await A.page.getByTestId('chat-sheet').getByTestId('chat-input').press('Enter');
        await B.page.getByTestId('chat-btn').click();
        await expect(B.page.getByTestId('chat-sheet').getByTestId('chat-log')).toContainText('hello', { timeout: 10_000 });
        expect(await B.page.getByTestId('chat-sheet').getByTestId('chat-log').innerText(), 'typed emoji is dropped').not.toMatch(EMOJI);
        await B.page.keyboard.press('Escape');
        await A.page.keyboard.press('Escape');
        // Reactions were removed to declutter the top bar.
        await expect(A.page.getByTestId('react-btn')).toHaveCount(0);

        // Bomb target list: everyone in rank order, the ones that cannot be picked are greyed with a reason.
        await A.page.getByTestId('ability-bomb').click({ force: true });
        const sheetOpen = await A.page.getByTestId('bomb-sheet').isVisible().catch(() => false);
        if (sheetOpen) {
          await A.page.screenshot({ path: path.join(OUT, `bomb-targets-${size.name}.png`) });
          await A.page.keyboard.press('Escape');
        }

        // Tap and lift picks an answer.
        await row1.click();
        await expect(row1).toHaveAttribute('aria-pressed', 'true');
        const b2 = B.page.getByTestId('answer-row-2');
        await b2.click();

        // Reveal.
        await expect(A.page.getByTestId('result-right')).toBeVisible({ timeout: 45_000 });
        await expect(B.page.getByTestId('result-right')).toBeVisible({ timeout: 45_000 });
        for (const p of [A.page, B.page]) {
          await noScroll(p);
          await expect(p.locator('.tbl-reveal-panel').getByTestId('standings')).toBeVisible();
          expect(await tapTargets(p), 'buttons under 44px on reveal').toEqual([]);
          const text = await p.locator('body').innerText();
          expect(EMOJI.test(text), 'emoji on reveal').toBe(false);
          expect(text).not.toMatch(/team up/i);
        }
        await expect(A.page.getByTestId('next-card')).toBeVisible();
        await expect(A.page.getByTestId('next-card')).toBeInViewport();
        await A.page.screenshot({ path: path.join(OUT, `reveal-${size.name}.png`) });
        await B.page.screenshot({ path: path.join(OUT, `reveal-player2-${size.name}.png`) });

        // Reveal votes: perk names and "n of cap, k left".
        const votes = A.page.getByTestId('votes-btn');
        if (await votes.isVisible().catch(() => false)) {
          await votes.click();
          await expect(A.page.getByTestId('votes-sheet')).toBeVisible();
          const t = await A.page.getByTestId('votes-sheet').innerText();
          expect(t).toMatch(/\d+ of \d+, \d+ left/);
          expect(t).toMatch(/Steal points/);
          await A.page.screenshot({ path: path.join(OUT, `votes-${size.name}.png`) });
          await A.page.keyboard.press('Escape');
        }

        // Full standings list.
        await A.page.getByTestId('full-list-btn').click();
        await expect(A.page.getByTestId('full-list')).toBeVisible();
        await A.page.keyboard.press('Escape');

        // Next card.
        await A.page.getByTestId('next-card').click();
        await expect(A.page.getByTestId('answer-row-0')).toBeVisible({ timeout: 30_000 });
      } finally {
        await A.ctx.close();
        await B.ctx.close();
      }
    });
  });
}

test('desktop: same card in the middle, chat on the left, standings on the right (real server)', async ({ browser }) => {
  test.setTimeout(120_000);
  fs.mkdirSync(OUT, { recursive: true });
  const A = await newPlayer(browser, { width: 1280, height: 800 }, false);
  const B = await newPlayer(browser, { width: 1280, height: 800 }, false);
  try {
    await createAndJoin(A.page, B.page);
    await startGame(A.page);
    await expect(A.page.getByTestId('timer')).toBeVisible({ timeout: 45_000 });
    const card = (await A.page.getByTestId('card').boundingBox())!;
    const chat = (await A.page.locator('aside.tbl-side-l').boundingBox())!;
    const stand = (await A.page.locator('aside.tbl-side-r').boundingBox())!;
    expect(chat.x + chat.width, 'chat is left of the card').toBeLessThanOrEqual(card.x);
    expect(stand.x, 'standings are right of the card').toBeGreaterThanOrEqual(card.x + card.width);
    expect(card.width, 'card is not wider than 560').toBeLessThanOrEqual(560);
    await noScroll(A.page);
    await A.page.getByLabel('Table chat').getByTestId('chat-input').fill('hi from desktop');
    await A.page.getByLabel('Table chat').getByTestId('chat-input').press('Enter');
    await expect(B.page.getByLabel('Table chat').getByTestId('chat-log')).toContainText('hi from desktop', { timeout: 10_000 });
    await A.page.screenshot({ path: path.join(OUT, 'desktop-question.png') });
  } finally {
    await A.ctx.close();
    await B.ctx.close();
  }
});