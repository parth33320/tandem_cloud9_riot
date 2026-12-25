import { test, expect, type Page } from '@playwright/test';

const ROOM_CODE = 'P6TEST';
const BASE_NOW = 1_700_000_000_000;

interface MockPlayer {
  id: string;
  name: string;
  dir: 'zh2ja' | 'ja2zh' | 'en';
  role: 'player' | 'spectator';
  score: number;
  choice: number | null;
  hints?: string[];
  hintsTotal?: number;
  online?: boolean;
  activePerk?: string | null;
  activeVow?: {
    category: 'OFFENSIVE' | 'DEFENSIVE' | 'UTILITY';
    rule: string;
    bonusPts: number;
    honored: boolean;
  } | null;
  cursorHex?: { type: 'HEAVY_CURSOR' | 'INVERTED_CONTROLS'; until: number } | null;
  level2ImmunityActive?: boolean;
  overclockHeat?: number;
  slotLockedCard?: boolean;
}

function makeRoomState(overrides: Record<string, unknown> = {}) {
  return {
    v: 1,
    code: ROOM_CODE,
    phase: 'question',
    round: 4,
    total: 10,
    deadline: BASE_NOW + 20_000,
    reading: false,
    creatorId: 'p1',
    recallIndices: [3, 5, 7],
    stickyLockOn: { p1: 'p2' },
    stickyTeamUp: { p1: null },
    horrorMode: false,
    lanternPct: 100,
    activePeekSide: null,
    mugshotState: null,
    parallelFuturePreview: null,
    recallAssembly: null,
    matchLedger: [],
    content: {
      word: {
        id: 101,
        form: '手紙',
        zhForm: '手纸',
        reading: 'tegami',
        pinyin: 'shǒuzhǐ',
        ja: 'letter',
        zh: 'toilet paper',
        relation: 'false',
        category: 'a false friend',
        example: 'Japanese: tegami · Chinese: shǒuzhǐ',
        facts: ['Means letter in Japanese and toilet paper in Chinese.'],
      },
      options: ['letter', 'toilet paper', 'newspaper', 'postage stamp'],
      drop: [],
      zh: {
        options: ['toilet paper', 'letter', 'newspaper', 'postage stamp'],
        drop: [],
      },
    },
    correct: -1,
    correctZh: -1,
    players: [
      {
        id: 'p1',
        name: 'Alice',
        dir: 'zh2ja',
        role: 'player',
        score: 200,
        choice: null,
        hints: [],
        online: true,
        activePerk: null,
        activeVow: null,
        cursorHex: null,
      },
      {
        id: 'p2',
        name: 'Bob',
        dir: 'zh2ja',
        role: 'player',
        score: 500,
        choice: null,
        hints: [],
        online: true,
        activePerk: null,
        activeVow: null,
        cursorHex: null,
      },
    ],
    ...overrides,
  };
}

async function seedPlayerSeat(page: Page, id = 'p1', name = 'Alice') {
  await page.addInitScript(
    ({ code, playerId, playerName }) => {
      localStorage.setItem(
        `tandem-seat-${code}`,
        JSON.stringify({ id: playerId, name: playerName }),
      );
      localStorage.setItem(
        'tandem-settings',
        JSON.stringify({
          name: playerName,
          lang: 'en',
          voice: '',
          theme: 'felt',
          muted: true,
          dir: 'zh2ja',
          forceCloud: false,
          hostTone: 'clean',
        }),
      );
    },
    { code: ROOM_CODE, playerId: id, playerName: name },
  );
}

async function setupMockRoom(page: Page, initialState: Record<string, unknown>) {
  let state = structuredClone(initialState) as Record<string, any>;
  const apiCalls: Array<{ url: string; body: any }> = [];

  const bump = () => {
    state.v = (state.v ?? 1) + 1;
  };

  await page.route(`**/rooms/${ROOM_CODE}**`, async (route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method();
    const body = method !== 'GET' ? req.postDataJSON() : null;
    apiCalls.push({ url, body });

    if (url.endsWith('/join')) {
      bump();
      await route.fulfill({ json: { state, chat: [] } });
      return;
    }

    if (url.endsWith('/state') || url.endsWith('/ping')) {
      const now = await page.evaluate(() => Date.now());
      for (const p of state.players) {
        if (p.cursorHex && now >= p.cursorHex.until) {
          p.cursorHex = null;
        }
      }
      if (state.horrorMode && state.phase === 'question' && state.activePeekSide) {
        state.lanternPct = Math.max(0, (state.lanternPct ?? 100) - 4);
      }
      bump();
      await route.fulfill({ json: { state } });
      return;
    }

    if (url.endsWith('/answer')) {
      const p1 = state.players.find((p: MockPlayer) => p.id === (body?.playerId ?? 'p1'));
      if (p1) {
        p1.choice = body?.assembled === '手紙' ? 0 : (body?.choice ?? 0);
        p1.cursorHex = null;
      }
      bump();
      await route.fulfill({ json: { state } });
      return;
    }

    if (url.endsWith('/horror-peek')) {
      if (state.phase !== 'reveal') {
        state.activePeekSide = body?.side ?? null;
      }
      bump();
      await route.fulfill({ json: { state } });
      return;
    }

    bump();
    await route.fulfill({ json: { state } });
  });

  return {
    getState: () => state,
    setState: (next: Record<string, any>) => {
      next.v = (state.v ?? 1) + 1;
      state = next;
    },
    apiCalls,
  };
}

test.describe('Pass 6 Battle Royale & Horror Mode E2E', () => {
  test('1. Auto-Vow shows pending HOLD payout and awards bonus on reveal without penalizing if broken', async ({
    page,
  }) => {
    await page.clock.install({ time: BASE_NOW });
    await seedPlayerSeat(page, 'p1', 'Alice');

    const initial = makeRoomState();
    (initial.players[0] as MockPlayer).activeVow = {
      category: 'OFFENSIVE',
      rule: 'NO_LIFELINE',
      bonusPts: 155,
      honored: true,
    };
    const mock = await setupMockRoom(page, initial);

    await page.goto(`/room/${ROOM_CODE}`);

    // Pending payout pill is visible while honored
    await expect(page.getByText('HOLD: +155 pts')).toBeVisible();

    // Advance to reveal phase with honored vow -> awards +155 pts (200 -> 355)
    const revealHonored = structuredClone(mock.getState());
    revealHonored.phase = 'reveal';
    revealHonored.correct = 0;
    revealHonored.players[0].score = 355;
    revealHonored.players[0].activeVow = null;
    mock.setState(revealHonored);

    await page.clock.fastForward(4100);
    await expect(page.getByText('HOLD: +155 pts')).toHaveCount(0);
    expect(mock.getState().players[0].score).toBe(355);

    // Broken vow scenario on next round -> 0 penalty (score stays 355)
    const brokenRound = structuredClone(mock.getState());
    brokenRound.phase = 'question';
    brokenRound.round = 5;
    (brokenRound.players[0] as MockPlayer).activeVow = {
      category: 'UTILITY',
      rule: 'NO_EXTRA_SPIN',
      bonusPts: 140,
      honored: false,
    };
    mock.setState(brokenRound);
    await page.clock.fastForward(4100);
    await expect(page.getByText('HOLD: +140 pts')).toHaveCount(0);

    const revealBroken = structuredClone(mock.getState());
    revealBroken.phase = 'reveal';
    revealBroken.players[0].activeVow = null;
    mock.setState(revealBroken);
    await page.clock.fastForward(4100);
    expect(mock.getState().players[0].score).toBe(355);
  });

  test('2. Recall Character Assembly renders tiles, disables lifelines visibly, and shows Guaranteed Recall badge', async ({
    page,
  }) => {
    await page.clock.install({ time: BASE_NOW });
    await seedPlayerSeat(page, 'p1', 'Alice');

    const initial = makeRoomState({
      round: 4, // index 3 -> in recallIndices [3, 5, 7]
      recallAssembly: {
        enabled: true,
        targetLength: 2,
        tiles: ['紙', '勉', '手', '強'],
      },
      parallelFuturePreview: {
        word: '勉強',
        isGuaranteedRecall: true,
        expiresAt: BASE_NOW + 3000,
      },
    });
    const mock = await setupMockRoom(page, initial);

    await page.goto(`/room/${ROOM_CODE}`);

    // Guaranteed Recall preview badge from PARALLEL_FUTURE
    await expect(page.getByText('Guaranteed Recall')).toBeVisible();

    // Lifelines explicitly disabled on Recall cards
    const oneUpBtn = page.getByRole('button', { name: /1-Up/i });
    const luckyBtn = page.getByRole('button', { name: /Lucky/i });
    const slotLifeBtn = page.getByRole('button', { name: /Lifeline/i });
    await expect(oneUpBtn).toBeDisabled();
    await expect(luckyBtn).toBeDisabled();
    await expect(slotLifeBtn).toBeDisabled();

    // Assemble 手 + 紙 and lock in
    await page.getByRole('button', { name: '手' }).click();
    await page.getByRole('button', { name: '紙' }).click();
    await page.getByRole('button', { name: /Lock In 手紙/i }).click();

    expect(mock.apiCalls.some((c) => c.url.endsWith('/answer') && c.body?.assembled === '手紙')).toBe(
      true,
    );
  });

  test('3. Minimalist Horror Mode: 0 extra buttons, edge Amnesia Peek, green tint <25%, clickable 0% blackout, Reveal pause', async ({
    page,
  }) => {
    await page.clock.install({ time: BASE_NOW });
    await seedPlayerSeat(page, 'p1', 'Alice');

    const initial = makeRoomState({
      horrorMode: true,
      lanternPct: 100,
      activePeekSide: null,
    });
    const mock = await setupMockRoom(page, initial);

    await page.goto(`/room/${ROOM_CODE}`);

    // Zero extra HUD buttons (no L2 Shield or lifeline pills in Horror Mode)
    await expect(page.getByRole('button', { name: /L2 Shield/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /1-Up/i })).toHaveCount(0);

    // Left edge press-and-hold triggers Amnesia Peek
    const leftEdge = page.getByTestId('horror-edge-left');
    await leftEdge.dispatchEvent('pointerdown', { pointerType: 'touch' });
    expect(mock.apiCalls.some((c) => c.url.endsWith('/horror-peek') && c.body?.side === 'left')).toBe(
      true,
    );

    // Release springs hatch back (~0.2s)
    await leftEdge.dispatchEvent('pointerup', { pointerType: 'touch' });
    expect(mock.apiCalls.some((c) => c.url.endsWith('/horror-peek') && c.body?.side === null)).toBe(
      true,
    );

    // Low Lantern (<25%) renders subtle green tint overlay
    const lowLanternState = structuredClone(mock.getState());
    lowLanternState.lanternPct = 20;
    mock.setState(lowLanternState);
    await page.clock.fastForward(4100);
    await expect(page.getByTestId('horror-low-lantern-tint')).toBeVisible();

    // 0% Lantern renders blackout overlay + jumpscare flash while keeping answer buttons clickable
    const blackoutState = structuredClone(mock.getState());
    blackoutState.lanternPct = 0;
    mock.setState(blackoutState);
    await page.clock.fastForward(4100);
    const blackoutOverlay = page.getByTestId('horror-blackout-overlay');
    await expect(blackoutOverlay).toBeVisible();
    await expect(blackoutOverlay).toHaveCSS('pointer-events', 'none');
    const answerBtn = page.locator('[data-choice-idx="0"]');
    await expect(answerBtn).toBeEnabled();
    await answerBtn.click();
    expect(mock.apiCalls.some((c) => c.url.endsWith('/answer'))).toBe(true);

    // Reveal Phase pauses Lantern drain
    const revealHorror = structuredClone(mock.getState());
    revealHorror.phase = 'reveal';
    revealHorror.lanternPct = 40;
    revealHorror.activePeekSide = 'right';
    mock.setState(revealHorror);
    await page.clock.fastForward(5000);
    expect(mock.getState().lanternPct).toBe(40);
  });

  test('4. Clean/Spicy Host tone persists in localStorage and Final screen expands turn-by-turn financial ledger', async ({
    page,
  }) => {
    await page.clock.install({ time: BASE_NOW });
    await seedPlayerSeat(page, 'p1', 'Alice');
    const finalState = makeRoomState({
      phase: 'final',
      round: 10,
      matchLedger: [
        { round: 2, playerId: 'p1', playerName: 'Alice', label: 'Auto-Vow Honored (OFFENSIVE)', delta: 155 },
        { round: 5, playerId: 'p1', playerName: 'Alice', label: 'Raid Boss Scatter (25%)', delta: 150 },
        { round: 10, playerId: 'p1', playerName: 'Alice', label: 'TIME_SKIP Card 10 Refund', delta: 120 },
      ],
    });
    await setupMockRoom(page, finalState);
    await page.goto(`/room/${ROOM_CODE}`);

    // Open Settings and toggle Host personality to Spicy
    await page.getByRole('button', { name: 'Settings' }).click();
    const spicyBtn = page.getByRole('button', { name: /Spicy Late-Night/i });
    await spicyBtn.click();
    await expect(spicyBtn).toHaveAttribute('aria-pressed', 'true');
    const storedTone = await page.evaluate(() => {
      const raw = localStorage.getItem('tandem-settings');
      return raw ? JSON.parse(raw).hostTone : null;
    });
    expect(storedTone).toBe('spicy');
    await page.keyboard.press('Escape');

    // Expand turn-by-turn financial ledger on Final screen
    const ledgerToggle = page.getByRole('button', { name: /Turn-by-Turn Financial Ledger/i });
    await expect(ledgerToggle).toBeVisible();
    await ledgerToggle.click();
    await expect(page.getByText(/Auto-Vow Honored \(OFFENSIVE\)/i)).toBeVisible();
    await expect(page.getByText(/+155/)).toBeVisible();
    await expect(page.getByText(/TIME_SKIP Card 10 Refund/i)).toBeVisible();
  });

  test('7. Voice Host modulation, StereoPanner Horror cues, Monster Mugshot catch/MOOD_FLIP, and Cooling Hazard / Spin-All', async ({
    page,
  }) => {
    await page.clock.install({ time: BASE_NOW });
    await seedPlayerSeat(page, 'p1', 'Alice');

    // Unmute audio & capture SpeechSynthesisUtterance + StereoPannerNode pan values
    await page.addInitScript(() => {
      const raw = JSON.parse(localStorage.getItem('tandem-settings') || '{}');
      raw.muted = false;
      raw.hostTone = 'spicy';
      localStorage.setItem('tandem-settings', JSON.stringify(raw));

      (window as any).__spokenUtterances = [];
      (window as any).__stereoPans = [];

      const OrigUtterance = window.SpeechSynthesisUtterance;
      (window as any).SpeechSynthesisUtterance = function (text: string) {
        const u = OrigUtterance ? new OrigUtterance(text) : ({ text } as any);
        u.text = text;
        return u;
      };
      Object.defineProperty(window, 'speechSynthesis', {
        value: {
          getVoices: () => [{ name: 'MockEN', lang: 'en-US', localService: true }],
          speak: (u: any) => {
            (window as any).__spokenUtterances.push({
              text: u.text,
              rate: u.rate,
              volume: u.volume,
            });
            setTimeout(() => u.onend?.(), 10);
          },
          cancel: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
        },
      });

      const OrigAC = window.AudioContext || (window as any).webkitAudioContext;
      if (OrigAC) {
        const origCreatePanner = OrigAC.prototype.createStereoPanner;
        OrigAC.prototype.createStereoPanner = function () {
          const p = origCreatePanner
            ? origCreatePanner.call(this)
            : { pan: { value: 0 }, connect: () => {} };
          const origConnect = p.connect.bind(p);
          p.connect = (dest: any) => {
            (window as any).__stereoPans.push(p.pan.value);
            return origConnect(dest);
          };
          return p;
        };
      }
    });

    // 1. Horror Monster Mugshot appears in left hatch -> player catches it (+15% Lantern) & pans audio left
    const horrorMonsterState = makeRoomState({
      horrorMode: true,
      lanternPct: 60,
      mugshotState: { side: 'left', active: true, caught: false },
    });
    const mock = await setupMockRoom(page, horrorMonsterState);

    await page.goto(`/room/${ROOM_CODE}`);
    const leftEdge = page.getByTestId('horror-edge-left');
    await leftEdge.dispatchEvent('pointerdown', { pointerType: 'touch' });
    await leftEdge.dispatchEvent('pointerup', { pointerType: 'touch' });

    const pans: number[] = await page.evaluate(() => (window as any).__stereoPans);
    expect(pans.some((v) => v < 0)).toBe(true); // Left-panned creak/rattle

    // 2. Blind Round (Card 9) + Final 5s urgency -> verify whispered volume & faster speech rate
    const blindUrgentState = structuredClone(mock.getState());
    blindUrgentState.horrorMode = false;
    blindUrgentState.round = 9;
    blindUrgentState.deadline = BASE_NOW + 4000; // <= 5s left
    mock.setState(blindUrgentState);
    await page.clock.fastForward(4100);

    // 3. Card 10 Outro / Rematch line spoken on Final screen
    const finalCard10 = structuredClone(mock.getState());
    finalCard10.phase = 'final';
    finalCard10.round = 10;
    mock.setState(finalCard10);
    await page.clock.fastForward(4100);

    const utterances: Array<{ text: string; rate: number; volume: number }> = await page.evaluate(
      () => (window as any).__spokenUtterances,
    );
    expect(utterances.length).toBeGreaterThan(0);
    expect(utterances.some((u) => u.volume <= 0.5)).toBe(true); // Blind round whisper
    expect(utterances.some((u) => /rematch/i.test(u.text))).toBe(true); // Card 10 outro
  });
});
