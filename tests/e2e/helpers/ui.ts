import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
/** Serve /api/glyphs from a small fixture (real KanjiVG / Make Me a Hanzi data for the first words): the tests have no database. */
const GLYPHS = JSON.parse(readFileSync(new URL('../fixtures/glyphs.json', import.meta.url), 'utf8')) as Record<string, unknown>;
export async function mockGlyphs(page: Page) {
  await page.route('**/api/glyphs**', (r) => {
    const chars = [...(new URL(r.request().url()).searchParams.get('chars') ?? '')];
    return r.fulfill({ json: { glyphs: Object.fromEntries(chars.filter((c) => GLYPHS[c]).map((c) => [c, GLYPHS[c]])), missing: chars.filter((c) => !GLYPHS[c]) } });
  });
}
/** Shared UI rules for every Playwright UI spec (see AGENTS.md "Standing invariants"). */
export const PHONES = [{ width: 390, height: 740 }, { width: 390, height: 660 }] as const;
export const VIEWPORTS = [...PHONES, { width: 844, height: 390 }, { width: 1440, height: 900 }] as const;

/** Collects console errors and uncaught page errors. Call before page.goto; assert with expectNoErrors. */
export function watchErrors(page: Page, ignore: RegExp[] = []) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !ignore.some((r) => r.test(m.text()))) errors.push(`console: ${m.text()}`); });
  return errors;
}
export const expectNoErrors = (errors: string[]) => expect(errors, errors.join('\n')).toEqual([]);

/** Nothing scrolls, either way. */
export async function expectNoScroll(page: Page) {
  const r = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
  expect(r.sh, 'no vertical scroll').toBeLessThanOrEqual(r.ih);
  expect(r.sw, 'no horizontal scroll').toBeLessThanOrEqual(r.iw);
}

/**
 * Every visible, enabled-looking control: at least 44 px on its shortest side (buttons inside a 44 px touch wrapper count),
 * no pill shapes (a long button with fully round ends), no native select / checkbox / switch inputs, and no emoji on screen.
 */
export async function expectControlRules(page: Page) {
  const bad = await page.evaluate(() => {
    const out: string[] = [];
    const visible = (e: Element) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
    for (const b of document.querySelectorAll('button, [role="button"], [role="switch"], [role="checkbox"], a[href]')) {
      if (!visible(b) || b.closest('[aria-hidden="true"]')) continue;
      const r = b.getBoundingClientRect();
      const wrap = b.parentElement?.getBoundingClientRect();
      const short = Math.max(Math.min(r.width, r.height), wrap && b.parentElement?.classList.contains('kb-wrap') ? Math.min(wrap.width, wrap.height) : 0);
      const name = (b.getAttribute('aria-label') ?? b.textContent ?? '').trim().slice(0, 40) || b.className.toString().slice(0, 40);
      if (short < 43.5 && !b.closest('.kit-sheet-dim, .kb-tip')) out.push(`small ${Math.round(r.width)}x${Math.round(r.height)}: ${name}`);
      const radius = parseFloat(getComputedStyle(b).borderTopLeftRadius) || 0;
      if (r.width > r.height * 1.3 && radius >= r.height / 2 - 1) out.push(`pill: ${name}`);
    }
    if (document.querySelector('select, input[type="checkbox"], input[type="radio"], input[role="switch"]')) out.push('native select/checkbox/radio/switch');
    if (/\p{Extended_Pictographic}/u.test(document.body.innerText)) out.push(`emoji in text: ${[...document.body.innerText.matchAll(/\p{Extended_Pictographic}/gu)].slice(0, 3).map((m) => m[0]).join(' ')}`);
    return out;
  });
  expect(bad, bad.join('\n')).toEqual([]);
}

/** Is the element the top thing where it is drawn (nothing dark in front of it)? Its own button wrapper counts (static rows are click-through). */
export const onTop = (page: Page, sel: string) => page.locator(sel).first().evaluate((el) => {
  const r = el.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !!hit && (el === hit || el.contains(hit) || (hit.classList.contains('kb-wrap') && hit.contains(el)));
});
/** Would a click-through element (pointer-events: none) be on top if it could be hit? Used for bombs and ink. */
export const drawnOnTop = (page: Page, sel: string) => page.locator(sel).first().evaluate((el) => {
  const e = el as HTMLElement, prev = e.style.pointerEvents;
  e.style.pointerEvents = 'auto';
  const r = e.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  e.style.pointerEvents = prev;
  return !!hit && (e === hit || e.contains(hit));
});
/** The filters on the element and every ancestor (night vision shows up here). */
export const filters = (page: Page, sel: string) => page.locator(sel).first().evaluate((el) => {
  const out: string[] = [];
  for (let e: Element | null = el; e; e = e.parentElement) { const f = getComputedStyle(e).filter; if (f && f !== 'none') out.push(f); }
  return out.join(' ');
});
