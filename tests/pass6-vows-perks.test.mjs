/**
 * Expected exports & signatures verified by this suite:
 *
 * From '../src/server/room-logic.js':
 * - ALL_PERKS: Readonly<Record<string, string>>
 * - INK_DURATION_MS: number (4000)
 * - CURSOR_HEX_DURATION_MS: number (4000)
 * - CURSOR_HEX_TYPES: Readonly<{ HEAVY_CURSOR: 'HEAVY_CURSOR', INVERTED_CONTROLS: 'INVERTED_CONTROLS' }>
 * - createAutoVow({ perk, playerScore, leaderScore, targetRound })
 * - resolveAutoVow(player, currentRound)
 * - interceptWithMoodFlip(player, room)
 * - resolveCursorHex({ players, actorId, hexType, stickyTargetId?, now })
 * - resolveSwapPerk(actor, target, now)
 * - resolveTimeSkip(player, { isCard10 })
 * - buildRecallAssembly(wordForm, seenWords, rng?)
 * - resolveLuckyBreak({ hasLuckyBreak, isCorrect, cardIndex, recallIndices, pickedChoice })
 * - updateHorrorLantern(room, { action, side?, deltaMs? })
 * - stepOverclockHeat(player, rng?)
 * - shouldPromptLetItHit({ playerScore, stealAmount, currentMaxMult, postStealMaxMult, expectedBasePts? })
 *
 * From '../src/server/bot-ai.js':
 * - TARGET_BELL_CURVE_POP: number (20)
 * - reconcileBotRoster(room, rng?)
 * - evaluateGameDirector(room, pool?, rng?)
 * - hitRaidBoss(room, attackerId)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_PERKS,
  INK_DURATION_MS,
  CURSOR_HEX_DURATION_MS,
  CURSOR_HEX_TYPES,
  createAutoVow,
  resolveAutoVow,
  interceptWithMoodFlip,
  resolveCursorHex,
  resolveSwapPerk,
  resolveTimeSkip,
  buildRecallAssembly,
  resolveLuckyBreak,
  updateHorrorLantern,
  stepOverclockHeat,
  shouldPromptLetItHit,
} from '../src/server/room-logic.js';
import {
  TARGET_BELL_CURVE_POP,
  reconcileBotRoster,
  evaluateGameDirector,
  hitRaidBoss,
} from '../src/server/bot-ai.js';
import {
  computeUtteranceProsody,
  SPICY_EN,
  CLEAN_OUTRO_REMATCH,
} from '../src/client/lib/host.ts';

// --- Prompt 1: Auto-Vows & Remaining Slot Perks ---

test('Prompt 1: Auto-Vows stamp by category, scale for trailing players, and never penalize when broken', () => {
  const offensiveVow = createAutoVow({
    perk: ALL_PERKS.MICRO_STEAL,
    playerScore: 100,
    leaderScore: 500,
    targetRound: 3,
  });
  assert.equal(offensiveVow.category, 'OFFENSIVE');
  assert.equal(offensiveVow.rule, 'NO_LIFELINE');
  assert.equal(offensiveVow.bonusPts, 180); // 80 + Math.round(400 * 0.25)

  const defensiveVow = createAutoVow({
    perk: ALL_PERKS.MOOD_FLIP,
    playerScore: 500,
    leaderScore: 500,
    targetRound: 4,
  });
  assert.equal(defensiveVow.category, 'DEFENSIVE');
  assert.equal(defensiveVow.rule, 'FAST_NO_RESPIN');
  assert.equal(defensiveVow.bonusPts, 80);

  const utilityVow = createAutoVow({
    perk: ALL_PERKS.PARALLEL_FUTURE,
    playerScore: 200,
    leaderScore: 500,
    targetRound: 5,
  });
  assert.equal(utilityVow.category, 'UTILITY');
  assert.equal(utilityVow.rule, 'NO_EXTRA_SPIN');
  assert.equal(utilityVow.bonusPts, 155);

  // Honored vow awards bonusPts on reveal
  const honoredPlayer = { score: 100, activeVow: { ...offensiveVow, honored: true } };
  const resHonored = resolveAutoVow(honoredPlayer, 3);
  assert.equal(resHonored.honored, true);
  assert.equal(resHonored.awarded, 180);
  assert.equal(honoredPlayer.score, 280);
  assert.equal(honoredPlayer.activeVow, null);

  // Broken vow awards 0 pts and NEVER deducts points
  const brokenPlayer = { score: 100, activeVow: { ...offensiveVow, honored: false } };
  const resBroken = resolveAutoVow(brokenPlayer, 3);
  assert.equal(resBroken.honored, false);
  assert.equal(resBroken.awarded, 0);
  assert.equal(brokenPlayer.score, 100);
  assert.equal(brokenPlayer.activeVow, null);
});

test('Prompt 1: MOOD_FLIP intercepts hazards (+15% Lantern in Horror) and TIME_SKIP refunds on Card 10', () => {
  const horrorRoom = { horrorMode: true, lanternPct: 70 };
  const player = { score: 200, moodFlipActive: true, nextCardTimePenaltyMs: 3000, inkUntil: 999999 };

  const flip = interceptWithMoodFlip(player, horrorRoom);
  assert.equal(flip.intercepted, true);
  assert.equal(player.moodFlipActive, false);
  assert.equal(horrorRoom.lanternPct, 85);

  // TIME_SKIP on normal card clears active penalties
  const normalSkip = resolveTimeSkip(player, { isCard10: false });
  assert.equal(normalSkip.applied, true);
  assert.equal(normalSkip.refundedOnCard10, false);
  assert.equal(player.nextCardTimePenaltyMs, 0);
  assert.equal(player.inkUntil, 0);

  // TIME_SKIP on Card 10 refunds as instant bonus points + rematch credit
  const card10Player = { score: 300, rematchCredit: false };
  const card10Skip = resolveTimeSkip(card10Player, { isCard10: true });
  assert.equal(card10Skip.applied, true);
  assert.equal(card10Skip.refundedOnCard10, true);
  assert.equal(card10Skip.bonusPts, 120);
  assert.equal(card10Skip.rematchCredit, true);
  assert.equal(card10Player.score, 420);
  assert.equal(card10Player.rematchCredit, true);
});

// --- Prompt 2: Recall Character Assembly & Lifeline Lockout ---

test('Prompt 2: buildRecallAssembly builds component tiles for >=2 char words', () => {
  const singleChar = buildRecallAssembly('湯', [{ form: '手紙' }]);
  assert.equal(singleChar, null);

  const assembly = buildRecallAssembly(
    '手紙',
    [{ form: '勉強' }, { form: '汽車' }],
    () => 0.5,
  );
  assert.ok(assembly !== null);
  assert.equal(assembly.enabled, true);
  assert.equal(assembly.targetLength, 2);
  assert.ok(assembly.tiles.includes('手'));
  assert.ok(assembly.tiles.includes('紙'));
  assert.ok(assembly.tiles.length >= 4);
});

// --- Prompt 3: Minimalist Horror Mode ---

test('Prompt 3: Horror Mode Lantern drain, wrong peek -5%, catch +15%, 0% blackout, and Reveal phase pause', () => {
  const room = { horrorMode: true, phase: 'question', lanternPct: 100, activePeekSide: null, mugshotState: null };

  updateHorrorLantern(room, { action: 'PEEK_START', side: 'left' });
  assert.equal(room.activePeekSide, 'left');

  updateHorrorLantern(room, { action: 'TICK', deltaMs: 2000 });
  assert.equal(room.lanternPct, 96);

  updateHorrorLantern(room, { action: 'WRONG_PEEK' });
  assert.equal(room.lanternPct, 91);

  const catchRes = updateHorrorLantern(room, { action: 'CATCH', side: 'left' });
  assert.equal(room.lanternPct, 100);
  assert.equal(catchRes.lowLanternTint, false);
  assert.equal(catchRes.blackoutActive, false);

  // Threshold checks (<25% green tint, 0% blackout)
  room.lanternPct = 20;
  const lowState = updateHorrorLantern(room, { action: 'PEEK_END' });
  assert.equal(lowState.lowLanternTint, true);
  assert.equal(lowState.blackoutActive, false);

  room.lanternPct = 0;
  const blackoutState = updateHorrorLantern(room, { action: 'PEEK_END' });
  assert.equal(blackoutState.blackoutActive, true);

  // Reveal phase pauses all Lantern drain and clears activePeekSide
  room.lanternPct = 45;
  room.activePeekSide = 'right';
  room.phase = 'reveal';
  const paused = updateHorrorLantern(room, { action: 'TICK', deltaMs: 5000 });
  assert.equal(paused.paused, true);
  assert.equal(room.lanternPct, 45);
  assert.equal(room.activePeekSide, null);
});

// --- Prompt 5: Cursor Hexes, SWAP, Overclock, Level 2 Immunity & 4s Ink Preservation ---

test('Prompt 5: resolveCursorHex sets { type, until: now + 4000 }, skips answered players, and never targets actor', () => {
  const now = 1_700_000_000_000;
  const players = [
    { id: 'leader_answered', score: 900, choice: 1, cursorHex: null },
    { id: 'actor', score: 700, choice: null, cursorHex: null },
    { id: 'runner_up', score: 500, choice: null, cursorHex: null },
    { id: 'trailer', score: 200, choice: null, cursorHex: null },
  ];

  const res = resolveCursorHex({
    players,
    actorId: 'actor',
    hexType: CURSOR_HEX_TYPES.HEAVY_CURSOR,
    stickyTargetId: null,
    now,
  });

  assert.equal(res.applied, true);
  assert.equal(res.targetId, 'runner_up');
  assert.deepEqual(res.cursorHex, {
    type: 'HEAVY_CURSOR',
    until: now + CURSOR_HEX_DURATION_MS,
  });
  assert.equal(res.cursorHex.until, now + 4000);
});

test('Prompt 5: resolveCursorHex prioritizes stickyLockOn and falls back to highest-ranked un-hexed active player', () => {
  const now = 1_700_000_010_000;
  const players = [
    {
      id: 'p1_already_hexed',
      score: 900,
      choice: null,
      cursorHex: { type: 'HEAVY_CURSOR', until: now + 2500 },
    },
    { id: 'p2_unhexed', score: 600, choice: null, cursorHex: null },
    { id: 'p3_pinned', score: 300, choice: null, cursorHex: null },
    { id: 'actor', score: 100, choice: null, cursorHex: null },
  ];

  const pinnedRes = resolveCursorHex({
    players,
    actorId: 'actor',
    hexType: CURSOR_HEX_TYPES.INVERTED_CONTROLS,
    stickyTargetId: 'p3_pinned',
    now,
  });
  assert.equal(pinnedRes.applied, true);
  assert.equal(pinnedRes.targetId, 'p3_pinned');
  assert.deepEqual(pinnedRes.cursorHex, {
    type: 'INVERTED_CONTROLS',
    until: now + 4000,
  });

  const cascadeRes = resolveCursorHex({
    players,
    actorId: 'actor',
    hexType: CURSOR_HEX_TYPES.INVERTED_CONTROLS,
    stickyTargetId: null,
    now,
  });
  assert.equal(cascadeRes.applied, true);
  assert.equal(cascadeRes.targetId, 'p2_unhexed');

  const allAnswered = resolveCursorHex({
    players: [
      { id: 'p1', score: 500, choice: 0, cursorHex: null },
      { id: 'actor', score: 100, choice: null, cursorHex: null },
    ],
    actorId: 'actor',
    hexType: CURSOR_HEX_TYPES.HEAVY_CURSOR,
    now,
  });
  assert.equal(allAnswered.applied, false);
  assert.equal(allAnswered.reason, 'NO_UNANSWERED_TARGET');
});

test('Prompt 5: resolveSwapPerk transfers active cursorHex onto Lock-On target and guards answered/clean states', () => {
  const now = 1_700_000_020_000;
  const actor = {
    id: 'actor',
    choice: null,
    cursorHex: { type: 'INVERTED_CONTROLS', until: now + 3200 },
    inkUntil: 0,
    nextCardTimePenaltyMs: 0,
  };
  const target = {
    id: 'target',
    choice: null,
    cursorHex: null,
    inkUntil: 0,
    nextCardTimePenaltyMs: 0,
  };

  const ok = resolveSwapPerk(actor, target, now);
  assert.equal(ok.swapped, true);
  assert.deepEqual(ok.statuses, ['INVERTED_CONTROLS']);
  assert.equal(actor.cursorHex, null);
  assert.deepEqual(target.cursorHex, {
    type: 'INVERTED_CONTROLS',
    until: now + 3200,
  });

  const lockedActor = {
    id: 'actor',
    choice: 2,
    cursorHex: { type: 'HEAVY_CURSOR', until: now + 3000 },
  };
  const freshTarget = { id: 'target', choice: null, cursorHex: null };
  const blockedActor = resolveSwapPerk(lockedActor, freshTarget, now);
  assert.equal(blockedActor.swapped, false);
  assert.equal(blockedActor.reason, 'ACTOR_ALREADY_ANSWERED');
  assert.equal(freshTarget.cursorHex, null);

  const activeActor = {
    id: 'actor',
    choice: null,
    cursorHex: { type: 'HEAVY_CURSOR', until: now + 3000 },
  };
  const answeredTarget = { id: 'target', choice: 0, cursorHex: null };
  const blockedTarget = resolveSwapPerk(activeActor, answeredTarget, now);
  assert.equal(blockedTarget.swapped, false);
  assert.equal(blockedTarget.reason, 'TARGET_ALREADY_ANSWERED');
  assert.equal(activeActor.cursorHex.type, 'HEAVY_CURSOR');

  const cleanActor = {
    id: 'actor',
    choice: null,
    cursorHex: { type: 'HEAVY_CURSOR', until: now - 10 },
    inkUntil: now - 50,
    nextCardTimePenaltyMs: 0,
  };
  const noStatus = resolveSwapPerk(cleanActor, freshTarget, now);
  assert.equal(noStatus.swapped, false);
  assert.deepEqual(noStatus.statuses, []);
});

test('Prompt 5: Overclock heat escalation, Level 2 Immunity [Let It Hit], and INK_DURATION_MS = 4000', () => {
  assert.equal(INK_DURATION_MS, 4000);
  const player = { overclockHeat: 40, slotLockedCard: false };
  const spin1 = stepOverclockHeat(player, () => 0.5); // 40 + 30 = 70%
  assert.equal(spin1.heatPct, 70);
  assert.equal(spin1.overheated, false);
  assert.equal(player.slotLockedCard, false);

  const spin2 = stepOverclockHeat(player, () => 1.0); // 70 + 45 -> 100% overheat
  assert.equal(spin2.heatPct, 100);
  assert.equal(spin2.overheated, true);
  assert.equal(player.slotLockedCard, true);

  const intercept = shouldPromptLetItHit({
    playerScore: 400,
    stealAmount: 30,
    currentMaxMult: 1.5,
    postStealMaxMult: 3.0,
    expectedBasePts: 100,
  });
  assert.equal(intercept.worthTaking, true);
  assert.equal(intercept.netGain, 120);
});

// --- Prompt 6: AI Game Director & Auto-Scaling Bots ---

test('Prompt 6: Auto-scaling Bell-Curve bots (pop 20), human join eviction + loan refund, and Raid Boss scatter', () => {
  const room = {
    round: 3,
    players: new Map([
      ['human1', { id: 'human1', name: 'Alice', role: 'player', score: 600, correct: 3 }],
    ]),
    predatoryLoans: [],
  };

  const scale1 = reconcileBotRoster(room, () => 0.5);
  assert.equal(scale1.added.length, 19);
  assert.equal(room.players.size, TARGET_BELL_CURVE_POP);

  const evictedBotId = scale1.added[scale1.added.length - 1];
  room.predatoryLoans.push({ lenderId: evictedBotId, borrowerId: 'human1', principal: 100 });
  room.players.get('human1').marginDebt = 100;
  room.players.set('human2', { id: 'human2', name: 'Bob', role: 'player', score: 200, correct: 1 });
  const scale2 = reconcileBotRoster(room, () => 0.5);
  assert.equal(scale2.removed.length, 1);
  assert.equal(scale2.removed[0], evictedBotId);
  assert.equal(room.players.size, TARGET_BELL_CURVE_POP);
  assert.equal(room.players.get('human1').marginDebt, 0);

  const director = evaluateGameDirector(room, [{ id: 999, relation: 'false', form: '手紙' }], () => 0.5);
  assert.equal(director.steerRelation, 'false');
  assert.equal(director.raidBoss.targetId, 'human1');

  hitRaidBoss(room, 'human2');
  hitRaidBoss(room, 'human2');
  const takedown = hitRaidBoss(room, 'human2');
  assert.equal(takedown.defeated, true);
  assert.equal(takedown.scatterTotal, 150);
  assert.equal(room.players.get('human1').score, 450);
  assert.equal(room.players.get('human2').score, 350);
});

// --- Prompt 4: Voice Host Prosody & Clean/Spicy Check ---

test('Prompt 4: Voice Host prosody speeds up in final 5s, whispers on Cards 8-10, and includes Card 10 outro', () => {
  const normal = computeUtteranceProsody({ secondsLeft: 14, round: 3, totalRounds: 10 });
  assert.equal(normal.isFinal5s, false);
  assert.equal(normal.isBlindRound, false);

  const urgent = computeUtteranceProsody({ secondsLeft: 4, round: 3, totalRounds: 10 });
  assert.equal(urgent.isFinal5s, true);
  assert.ok(urgent.rate > normal.rate);

  const blind = computeUtteranceProsody({ secondsLeft: 12, round: 8, totalRounds: 10 });
  assert.equal(blind.isBlindRound, true);
  assert.ok(blind.volume < normal.volume);

  assert.match(CLEAN_OUTRO_REMATCH('Alice'), /rematch/i);
  assert.match(SPICY_EN.outroRematch('Alice'), /rematch/i);
});
