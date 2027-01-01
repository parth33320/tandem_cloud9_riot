import { test, expect, type Page } from '@playwright/test';
import { PHONES, expectControlRules, expectNoErrors, expectNoScroll, mockGlyphs, watchErrors } from './helpers/ui';
/**
 * The pages outside the table: Words (with Add a word and a word's page), Ranks, Rules, Log in and the Daily.
 * The app keeps its URL in memory (Reddit owns the page address), so every page is reached the way a player does:
 * from the main menu. Each page: no console errors, our own controls only (44 px, no pills, no native selects).
 */
const main = (page: Page) => page.getByRole('navigation', { name: 'Main' });
async function openFromMenu(page: Page, name: 'Words' | 'Ranks' | 'Rules') {
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await main(page).getByRole('button', { name, exact: true }).click();
}

for (const size of PHONES) {
  test(`Words, Ranks and Rules open from the menu and follow the control rules (${size.width}x${size.height})`, async ({ page }) => {
    await page.setViewportSize(size);
    const errors = watchErrors(page);
    for (const [name, heading] of [['Words', 'Word pool'], ['Ranks', 'High Rollers'], ['Rules', 'Rules']] as const) {
      await openFromMenu(page, name);
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
      await expectControlRules(page);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(sw, `${name}: no sideways scroll`).toBeLessThanOrEqual(0);
    }
    expectNoErrors(errors);
  });
}

test('Words: search and the relation filter narrow the list; Add a word validates; back to the menu', async ({ page }) => {
  const errors = watchErrors(page);
  await openFromMenu(page, 'Words');
  const search = page.getByRole('textbox', { name: 'Search words' });
  await search.fill('zzzz-no-such-word');
  await expect(page.getByText(/No words match these filters|No community words yet/)).toBeVisible();
  await search.fill('');
  for (const f of ['False friends', 'Half friends', 'True friends', 'All']) {
    const b = page.getByRole('button', { name: f, exact: true });
    await b.click();
    await expect(b).toHaveAttribute('aria-pressed', 'true');
  }
  // our own dropdowns: a button that opens a list, Escape closes it
  const which = page.getByRole('button', { name: 'Which words' });
  await which.click();
  await expect(page.getByRole('listbox', { name: 'Which words' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox', { name: 'Which words' })).toHaveCount(0);
  // Add a word: an empty submit shows what is missing, never a stack trace
  await page.getByRole('link', { name: /Add/ }).first().click();
  await expect(page.getByRole('heading', { name: /Add a word|Log in/ })).toBeVisible();
  if (await page.getByRole('heading', { name: /Add a word/ }).count()) {
    await page.getByRole('button', { name: /Save|Add|Submit/ }).last().click();
    await expect(page.getByText('Required.').first()).toBeVisible();
    expect(await page.locator('body').innerText()).not.toMatch(/at \w+ \(|TypeError|stack/i);
  }
  await expectControlRules(page);
  await page.getByRole('link', { name: 'Tandem' }).first().click();
  await expect(page.getByTestId('home')).toBeVisible();
  expectNoErrors(errors);
});

test('Ranks: the direction tabs and our own sort list switch the board; empty boards say so; logged out, it offers a login', async ({ page }) => {
  const errors = watchErrors(page);
  await openFromMenu(page, 'Ranks');
  for (const label of ['Japanese → Chinese', 'Neither (English)', 'Chinese → Japanese']) {
    const tab = page.getByRole('tab', { name: label });
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
  }
  const sort = page.getByRole('button', { name: 'Sort by' });
  await sort.click();
  await page.getByRole('option', { name: 'Accuracy' }).click();
  await expect(sort).toContainText('Accuracy');
  await expect(page.getByText(/No games on this board yet|^1$/).first()).toBeVisible();
  // logged out: the login page shows a clean sign-in (no API key fields, no broken redirect)
  await page.getByRole('link', { name: 'Log in to Reddit' }).click();
  await expect(page.getByRole('heading').first()).toBeVisible();
  const body = await page.locator('body').innerText();
  expect(body).not.toMatch(/api[ _-]?key|secret|client[ _-]?id/i);
  await expectControlRules(page);
  expectNoErrors(errors);
});

test('Daily: play all five cards from the menu to the summary (the table layout and rules hold on every card)', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize(PHONES[0]);
  const errors = watchErrors(page, [/Failed to load resource/]);
  await page.goto('/');
  await page.getByTestId('menu-daily').click();
  await page.getByTestId('home-play').click();
  for (let card = 1; card <= 5; card++) {
    // the host reads first (silent under automation); then the clock starts and the answers work
    await expect(page.getByTestId('timer'), `card ${card}: the clock starts`).toBeVisible({ timeout: 60_000 });
    await expectNoScroll(page);
    await page.getByTestId('answer-row-0').click();
    const next = page.getByTestId('next-card');
    const summary = page.getByText(/Daily \d+/).first();
    await expect(next.or(page.getByRole('link', { name: /Play again|Leaderboard|See your rank/ }).first()), `card ${card}: the Reveal`).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.tbl-rel, .tbl-reveal').first()).toBeVisible();
    if (card < 5) await next.click();
    else if (await next.count()) await next.click();
    void summary;
  }
  // the summary: the day's marks and the share / next-day info, without alerts or pop-up windows
  let dialogs = 0;
  page.on('dialog', async (d) => { dialogs++; await d.dismiss(); });
  await expect(page.locator('[aria-label*="right"], [aria-label*="wrong"]').first()).toBeVisible({ timeout: 60_000 });
  expect(dialogs).toBe(0);
  expectNoErrors(errors);
});

for (const skin of ['parlor', 'horror'] as const) {
  test(`Journal (${skin}): opens from the menu, lists the words seen with the full note and Observe, searches and filters`, async ({ page }) => {
    await mockGlyphs(page);
    await page.setViewportSize(PHONES[1]);
    const errors = watchErrors(page);
    await page.addInitScript((horror) => {
      if (horror) localStorage.setItem('tandem-settings', JSON.stringify({ horrorMode: true }));
      const w = (form: string, zhForm: string, relation: string, ja: string, zh: string, fact: string) => ({ id: form.length, form, zhForm, reading: 'tegami', pinyin: 'shouzhi', ja, zh, relation, fact, clues: ['She kept every _____ in a box.', 'We need another roll of _____.'], seenAt: 2, count: 2 });
      localStorage.setItem('tandem-journal', JSON.stringify([
        w('手紙', '手纸', 'false', 'letter', 'toilet paper', 'In ancient China, shouzhi referred to scrap paper for drafting notes, which later came to mean toilet paper.'),
        { ...w('大学', '大学', 'true', 'university', 'university', 'Both languages use it for a university.'), reading: 'daigaku', pinyin: 'daxue' },
      ]));
    }, skin === 'horror');
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Journal', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Word Journal' })).toBeVisible();
    if (skin === 'horror') await expect(page.locator('html')).toHaveAttribute('data-skin', 'horror');
    await expect(page.getByTestId('journal-entry')).toHaveCount(2);
    await page.getByTestId('journal-entry').filter({ hasText: '手紙' }).getByRole('button').first().click();
    const body = page.getByTestId('journal-body');
    await expect(body).toContainText('scrap paper for drafting notes, which later came to mean toilet paper.', { useInnerText: true });
    await expect(body).toContainText('She kept every _____ in a box.');
    await expect(body.getByTestId('observe')).toBeVisible();
    await expect(body.getByTestId('observe')).toContainText('thread');
    await page.getByRole('button', { name: 'True friends' }).click();
    await expect(page.getByTestId('journal-entry')).toHaveCount(1);
    await expect(page.getByTestId('journal-entry')).toContainText('大学');
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await page.getByRole('textbox', { name: 'Search the journal' }).fill('toilet');
    await expect(page.getByTestId('journal-entry')).toHaveCount(1);
    await page.getByRole('textbox', { name: 'Search the journal' }).fill('daigaku');
    await expect(page.getByTestId('journal-entry')).toContainText('大学');
    await expectControlRules(page);
    expectNoErrors(errors);
  });
}

test('Journal: empty on a new device, and a Reveal adds the word', async ({ page }) => {
  await page.goto('/test-harness/table.html?s=reveal&w=0&rs=8');
  await expect(page.getByTestId('note-btn')).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tandem-journal') ?? '[]'));
  expect(saved.map((e: { form: string }) => e.form)).toContain('手紙');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Journal', exact: true }).click();
  await expect(page.getByTestId('journal-empty')).toBeVisible();
});

test('Rules: every section shows, and Back returns to the menu', async ({ page }) => {
  const errors = watchErrors(page);
  await openFromMenu(page, 'Rules');
  await expect(page.getByRole('heading', { name: 'Rules' })).toBeVisible();
  expect((await page.locator('main').innerText()).length).toBeGreaterThan(300);
  await page.getByRole('link', { name: /Back|Play|Tandem/ }).first().click();
  await expect(page.getByTestId('home')).toBeVisible();
  expectNoErrors(errors);
});
