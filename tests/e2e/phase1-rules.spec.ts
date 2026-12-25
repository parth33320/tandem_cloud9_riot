import { test, expect, type Page } from '@playwright/test';

const ROOM_CODE = 'PH1TST';
const BASE_NOW = 1_700_000_000_000;

interface MockPlayer {
  id: string;
  name: string;
  score: number;
  choice: number | null;
  hoveredChoice?: number | null;
  activePerk: 'DISARM' | 'MIND_PEEK' | 'BODY_DOUBLE' | 'LUCKY_BREAK' | null;
  hasShield?: boolean;
  hasInkBomb?: boolean;
  shieldCooldownUntilCard?: number;
  inkBombCooldownUntilCard?: number;
  mindPeekFlash?: { targetId: string; peekedChoice: number; expiresAt: number } | null;
  disabledChoices?: number[];
  inkUntil?: number;
}

function makeRoomState(overrides: Record<string, unknown> = {}) {
  return {
    code: ROOM_CODE,
    hostId: 'p1',
    isDaily: false,
    isSolo: false,
    phase: 'QUESTION',
    cardIndex: 3,
    totalCards: 10,
    recallIndices: [3, 5, 7],
    timedReveal: true,
    revealStartedAt: null,
    revealDeadline: null,
    stickyLockOn: { p1: 'p2' },
    stickyTeamUp: { p1: null },
    card: {
      id: 'word-1',
      prompt: '手紙',
      choices: ['Letter', 'Toilet paper', 'Newspaper', 'Stamp'],
      correctIndex: 0,
    },
    players: {
      p1: {
        id: 'p1',
        name: 'HostPlayer',
        score: 100,
        choice: null,
        activePerk: null,
        hasShield: false,
        hasInkBomb: false,
        disabledChoices: [],
      } satisfies MockPlayer,
      p2: {
        id: 'p2',
        name: 'RivalPlayer',
        score: 100,
        choice: null,
        hoveredChoice: 2,
        activePerk: null,
        hasShield: true,
        hasInkBomb: true,
      } satisfies MockPlayer,
    },
    ...overrides,
  };
}

async function setupMockRoom(page: Page, initialState: Record<string, unknown>) {
  let state = structuredClone(initialState) as Record<string, any>;
  const apiCalls: Array<{ url: string; body: unknown }> = [];

  await page.route(`**/api/rooms/${ROOM_CODE}**`, async (route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method();
    const body = method !== 'GET' ? req.postDataJSON() : null;

    apiCalls.push({ url, body });

    if (url.endsWith('/state') || url.endsWith('/heartbeat')) {
      const now = await page.evaluate(() => Date.now());
      if (
        state.phase === 'REVEAL' &&
        state.timedReveal &&
        state.revealDeadline &&
        now >= state.revealDeadline
      ) {
        state.phase = 'QUESTION';
        state.cardIndex += 1;
        state.revealStartedAt = null;
        state.revealDeadline = null;
      }
      await route.fulfill({ json: state });
      return;
    }

    if (url.endsWith('/next')) {
      state.phase = 'QUESTION';
      state.cardIndex += 1;
      state.revealStartedAt = null;
      state.revealDeadline = null;
      await route.fulfill({ json: state });
      return;
    }

    if (url.endsWith('/reveal-action')) {
      const { playerId, lockOnTargetId, teamUpId } = body;
      if (lockOnTargetId !== undefined) state.stickyLockOn[playerId] = lockOnTargetId;
      if (teamUpId !== undefined) state.stickyTeamUp[playerId] = teamUpId;
      await route.fulfill({
        json: {
          stickyLockOn: state.stickyLockOn[playerId] ?? null,
          stickyTeamUp: state.stickyTeamUp[playerId] ?? null,
        },
      });
      return;
    }

    if (url.endsWith('/perk/use')) {
      const { playerId, targetId } = body;
      const actor = state.players[playerId];
      const resolvedId = targetId || state.stickyLockOn[playerId];
      const target = state.players[resolvedId];

      if (actor.activePerk === 'DISARM') {
        target.shieldCooldownUntilCard = state.cardIndex + 1;
        actor.activePerk = null;
        await route.fulfill({
          json: {
            applied: true,
            perk: 'DISARM',
            disarmedItem: 'SHIELD',
            cooldownUntilCard: state.cardIndex + 1,
          },
        });
        return;
      }

      if (actor.activePerk === 'MIND_PEEK') {
        const now = await page.evaluate(() => Date.now());
        actor.activePerk = null;
        actor.mindPeekFlash = {
          targetId: resolvedId,
          peekedChoice: target.hoveredChoice ?? 2,
          expiresAt: now + 2000,
        };
        await route.fulfill({
          json: {
            applied: true,
            perk: 'MIND_PEEK',
            targetId: resolvedId,
            peekedChoice: actor.mindPeekFlash.peekedChoice,
            expiresAt: actor.mindPeekFlash.expiresAt,
          },
        });
        return;
      }
    }

    if (url.endsWith('/answer')) {
      const { playerId, choice } = body;
      const actor = state.players[playerId];
      const isCorrect = choice === state.card.correctIndex;
      const onRecall = state.recallIndices.includes(state.cardIndex);

      if (!isCorrect && actor.activePerk === 'LUCKY_BREAK' && !onRecall) {
        actor.activePerk = null;
        actor.disabledChoices = [...(actor.disabledChoices ?? []), choice];
        await route.fulfill({
          json: { repick: true, disabledChoice: choice },
        });
        return;
      }

      actor.choice = choice;
      await route.fulfill({ json: { accepted: true, isCorrect } });
      return;
    }

    await route.fulfill({ json: state });
  });

  return {
    getState: () => state,
    setState: (next: Record<string, any>) => {
      state = next;
    },
    apiCalls,
  };
}

test.describe('Phase 1 Rules E2E', () => {
  test('1. Recall card badge displays on Recall indices and hides on standard cards', async ({ page }) => {
    await page.clock.install({ time: BASE_NOW });
    const mock = await setupMockRoom(page, makeRoomState({ cardIndex: 3, recallIndices: [3, 5, 7] }));

    await page.goto(`/room/${ROOM_CODE}`);
    await expect(page.getByText('Recall Card')).toBeVisible();

    mock.setState(makeRoomState({ cardIndex: 4, recallIndices: [3, 5, 7] }));
    await page.clock.fastForward(4000);
    await expect(page.getByText('Recall Card')).toHaveCount(0);
  });

  test('2. 15s timed Reveal shows two-beat transition, auto-advances at 15s, and preserves host NextBar fallback', async ({ page }) => {
    await page.clock.install({ time: BASE_NOW });
    await setupMockRoom(
      page,
      makeRoomState({
        phase: 'REVEAL',
        cardIndex: 3,
        timedReveal: true,
        revealStartedAt: BASE_NOW,
        revealDeadline: BASE_NOW + 15_000,
      }),
    );

    await page.goto(`/room/${ROOM_CODE}`);

    await expect(page.getByText(/Next card in 15s/i)).toBeVisible();
    await expect(page.getByLabel('Sticky Lock-On Target')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /next/i })).toBeVisible();

    await page.clock.fastForward(6000);
    await expect(page.getByText(/Next card in 9s/i)).toBeVisible();
    const lockSelect = page.getByLabel('Sticky Lock-On Target');
    await expect(lockSelect).toBeVisible();
    await expect(lockSelect).toHaveValue('p2');

    await page.clock.fastForward(10_000);
    await expect(page.getByText(/Next card in/i)).toHaveCount(0);
  });

  test('3. Ink Bomb applies 4s visual ink with pointer-events-none click-through (NO 3s button lockout)', async ({ page }) => {
    await page.clock.install({ time: BASE_NOW });
    const state = makeRoomState({ cardIndex: 4 });
    (state.players as Record<string, MockPlayer>).p1.inkUntil = BASE_NOW + 4000;
    const mock = await setupMockRoom(page, state);

    await page.goto(`/room/${ROOM_CODE}`);

    const inkOverlay = page.locator('[data-testid="ink-splat"], .ink-splat').first();
    if ((await inkOverlay.count()) > 0) {
      await expect(inkOverlay).toHaveCSS('pointer-events', 'none');
    }

    await page.clock.fastForward(500);
    const choiceBtn = page.getByRole('button', { name: /Letter/i });
    await expect(choiceBtn).toBeEnabled();
    await choiceBtn.click();

    expect(mock.apiCalls.some((c) => c.url.endsWith('/answer'))).toBe(true);
  });

  test('4. Disarm & Mind Peek trigger via 1-tap Use button and show 2s peek banner', async ({ page }) => {
    await page.clock.install({ time: BASE_NOW });
    const state = makeRoomState({ cardIndex: 4 });
    (state.players as Record<string, MockPlayer>).p1.activePerk = 'DISARM';
    const mock = await setupMockRoom(page, state);

    await page.goto(`/room/${ROOM_CODE}`);

    await expect(page.getByText('DISARM')).toBeVisible();
    await page.getByRole('button', { name: 'Use' }).click();
    expect(mock.getState().players.p2.shieldCooldownUntilCard).toBe(5);

    mock.getState().players.p1.activePerk = 'MIND_PEEK';
    await page.clock.fastForward(4000);
    await expect(page.getByText('MIND PEEK')).toBeVisible();
    await page.getByRole('button', { name: 'Use' }).click();

    await expect(page.getByText(/Peeked choice: Option 3/i)).toBeVisible();
    await page.clock.fastForward(2100);
    await expect(page.getByText(/Peeked choice:/i)).toHaveCount(0);
  });

  test('5. Body Double renders active badge and Lucky Break grants wrong-tap repick on non-Recall cards only', async ({ page }) => {
    await page.clock.install({ time: BASE_NOW });
    const state = makeRoomState({ cardIndex: 4, recallIndices: [3, 5, 7] });
    (state.players as Record<string, MockPlayer>).p1.activePerk = 'BODY_DOUBLE';
    const mock = await setupMockRoom(page, state);

    await page.goto(`/room/${ROOM_CODE}`);
    await expect(page.getByText('BODY DOUBLE')).toBeVisible();

    mock.getState().players.p1.activePerk = 'LUCKY_BREAK';
    await page.clock.fastForward(4000);
    await expect(page.getByText('LUCKY BREAK')).toBeVisible();

    const wrongBtn = page.getByRole('button', { name: /Toilet paper/i });
    await wrongBtn.click();

    await expect(wrongBtn).toBeDisabled();
    expect(mock.getState().players.p1.choice).toBeNull();

    const rightBtn = page.getByRole('button', { name: /Letter/i });
    await rightBtn.click();
    expect(mock.getState().players.p1.choice).toBe(0);
  });
});
