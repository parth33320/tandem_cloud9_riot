import { test, expect, type Page, type Browser } from '@playwright/test';

/**
 * Horror Mode on the real server with two real players. Each player has their own monster and breaches; the
 * server never tells the screen where the monster is. A check on the right edge catches it, an empty check costs
 * oil, and the Reveal pauses everything.
 */
async function newPlayer(browser: Browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 740 }, hasTouch: false, reducedMotion: 'reduce' });
  return { ctx, page: await ctx.newPage() };
}
async function createHorrorRoom(a: Page, b: Page): Promise<string> {
  await a.goto('/');
  await a.getByTestId('menu-friends').click();
  await a.getByLabel('Your name').fill('Alice');
  await a.getByRole('switch', { name: /horror/i }).click();
  await expect(a.locator('main[data-skin="horror"]')).toBeVisible();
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
type Hz = { edges: Record<string, number>; threat: boolean; threatEdge: string | null; threatSlot: number | null; caughtAt: number; emptyAt: number; glance: string | null } & Record<string, unknown>;
// Read the server's own view through Playwright's request client (a page's fetch can queue behind its open realtime connections).
const seatIds = new Map<Page, string>();
const serverView = async (p: Page, code: string) => {
  if (!seatIds.has(p)) seatIds.set(p, await p.evaluate((c) => (JSON.parse(localStorage.getItem('tandem-seat-' + c) || '{}') as { id: string }).id, code));
  const r = await p.request.get('/api/rooms/' + code + '/state?playerId=' + encodeURIComponent(seatIds.get(p)!));
  const s = (await r.json()).state;
  return { phase: s.phase as string, oil: s.lanternPct as number, hz: (s.mine?.hz ?? null) as Hz | null };
};

test('horror room: four breaches, blind tap checks (the server never says where), a catch pays, an empty check costs, and the Reveal pauses it all', async ({ browser }) => {
  test.setTimeout(300_000);
  const A = await newPlayer(browser), B = await newPlayer(browser);
  try {
    const code = await createHorrorRoom(A.page, B.page);
    await A.page.getByRole('button', { name: /start game/i }).click();
    await expect(A.page.getByTestId('timer')).toBeVisible({ timeout: 60_000 });
    await expect(A.page.getByTestId('hz-lantern')).toBeVisible();
    for (const e of ['left', 'right', 'top', 'bottom']) await expect(A.page.getByTestId(`breach-${e}`)).toBeVisible();
    await expect(A.page.getByTestId('hz-corner')).toBeVisible();
    expect(await A.page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);

    // each player has their own breaches; the first card opens one or two narrow ones
    const first = (await serverView(A.page, code)).hz!;
    const open = Object.entries(first.edges).filter(([, w]) => w > 0).map(([e]) => e);
    expect(open.length).toBeGreaterThanOrEqual(1);
    expect(open.length).toBeLessThanOrEqual(2);
    expect((await serverView(B.page, code)).hz, 'Bob has his own').not.toBeNull();

    // Play it like a person, while the card is live: an empty check when nothing is there, and blind checks of the
    // open edges when something is (the screen only learns that it is there, never where).
    let caught = false, emptied = false, sawThreat = false;
    const deadline = Date.now() + 150_000;
    while (Date.now() < deadline && !(caught && emptied)) {
      const v = await serverView(A.page, code);
      if (v.phase !== 'question' || !v.hz) { await A.page.waitForTimeout(400); continue; }
      const openNow = Object.entries(v.hz.edges).filter(([, w]) => w > 0).map(([e]) => e);
      let edge = openNow[Math.floor(Math.random() * openNow.length)]!, slot = 0;
      if (v.hz.threat) {
        sawThreat = true;
        // the prop on that edge rattles, so the player knows where to look; the lantern finds the hole
        expect(v.hz.threatEdge, 'the rattling edge').not.toBeNull();
        await expect(A.page.getByTestId(`breach-${v.hz.threatEdge}`)).toHaveAttribute('data-rattling', 'true');
        edge = v.hz.threatEdge!; slot = v.hz.threatSlot ?? 0;
      } else if (emptied) { await A.page.waitForTimeout(400); continue; }
      const box = await A.page.getByTestId(`hole-${edge}-${slot}`).boundingBox().catch(() => null);
      if (!box) { await A.page.waitForTimeout(400); continue; }
      await A.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      const changed = await expect.poll(async () => { const n = (await serverView(A.page, code)).hz; return !!n && (n.caughtAt !== v.hz!.caughtAt || n.emptyAt !== v.hz!.emptyAt); }, { timeout: 5000 }).toBe(true).then(() => true, () => false);
      if (changed) {
        const n = await serverView(A.page, code);
        if (n.hz!.caughtAt !== v.hz.caughtAt) { caught = true; expect(n.hz!.threat, 'caught: it is gone').toBe(false); }
        else if (!v.hz.threat) { emptied = true; expect(n.oil, 'an empty check costs oil').toBeLessThan(v.oil); }
      }
      await A.page.waitForTimeout(450);
    }
    expect(sawThreat, 'the monster came').toBe(true);
    expect(caught, 'a blind check found it').toBe(true);
    expect(emptied, 'an empty check happened').toBe(true);

    // answer; the Reveal pauses everything
    for (const [p, row] of [[A.page, 0], [B.page, 1]] as const) await p.getByTestId(`answer-row-${row}`).click().catch(() => {});
    await expect(A.page.getByTestId('next-card')).toBeVisible({ timeout: 60_000 });
    await expect(A.page.locator('[data-testid^="breach-"]')).toHaveCount(0);
    const paused = (await serverView(A.page, code)).oil;
    await A.page.waitForTimeout(3500);
    const after = await serverView(A.page, code);
    expect(after.oil, 'no drain during the Reveal').toBe(paused);
    expect(after.hz?.threat, 'no monster during the Reveal').toBe(false);
  } finally {
    await A.ctx.close();
    await B.ctx.close();
  }
});
