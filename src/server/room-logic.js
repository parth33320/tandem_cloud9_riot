// Pure room rules (no network code) so they can be tested.
export const HINT_COST = { eliminate: 20, category: 50, ai: 60 }; // must match src/lib/hints.ts
export const pointsFor = (used = []) => Math.max(0, 100 - [...new Set(used)].reduce((s, k) => s + (Object.hasOwn(HINT_COST, k) ? HINT_COST[k] : 0), 0));
// Right answers in a row earn a bonus: +20 for 2 in a row, +40 for 3, capped at +60. Must match src/lib/hints.ts.
export const STREAK_STEP = 20, STREAK_MAX = 60;
export const streakBonus = (streak = 0) => Math.min(STREAK_MAX, Math.max(0, streak - 1) * STREAK_STEP);
// The last HIDE_LAST cards are played "in the dark": you see only your own score until the final results.
export const HIDE_LAST = 3;
export const scoresHidden = (r, total) => (r.phase === 'question' || r.phase === 'reveal') && r.round > total - HIDE_LAST;
const SECRET = ['score', 'gain', 'streak', 'lostStreak', 'bestStreak', 'correct', 'shield'];
/** A player as `viewerId` may see them: while scores are hidden, other players' scores and streaks are left out. */
export function playerView(p, viewerId, hidden) {
  if (!hidden || p.id === viewerId) return p;
  const q = { ...p, score: 0, scoreHidden: true };
  for (const k of SECRET) if (k !== 'score') delete q[k];
  return q;
}
/** Emoji reactions anyone at the table can send. */
export const REACTIONS = ['😂', '😱', '🔥', '👏', '😭', '🤯'];

// Items bought with your own points. Must match src/lib/hints.ts.
export const ITEM_COST = { bomb: 40, shield: 20 };
export const INK_MS = 4000;
/** An ink bomb can be thrown once per card, after the clock starts, at another player still choosing. */
export function canBomb(r, from, to, cost = ITEM_COST.bomb) {
  return !!from && !!to && r.phase === 'question' && !r.reading && from.role === 'player' && to.role === 'player' && from.id !== to.id
    && !!to.socketId && to.choice === null && from.bombRound !== r.round && from.score >= cost;
}
/** A shield can be bought during a card if you don't already hold one. */
export function canShield(r, p, cost = ITEM_COST.shield) { return !!p && r.phase === 'question' && p.role === 'player' && !p.shield && p.score >= cost; }
/** Who the bomb actually hits: the target, or (if their shield blocks it) the thrower when they are still choosing. */
export function bombHits(from, to) { return to.shield ? (from.choice === null ? from : null) : to; }
/** Points for one right answer: clue-reduced base plus streak bonus, doubled on the final card. */
export const roundPoints = (used, streak, final) => (pointsFor(used) + streakBonus(streak)) * (final ? 2 : 1);
// Must match hash() in src/lib/words.ts and buildRound() in src/lib/room.ts.
export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return Math.abs(h); }
export const correctFor = (code, round, seed) => hash(`${seed}-${code}-${round}-c`) % 4;

/** Pure room logic, separated from sockets so it can be tested. */
export function createRoom(code) {
  // ownerId = whoever made the room; they get the host role back if they return after leaving.
  return { code, phase: 'waiting', round: 0, players: new Map(), creatorId: null, ownerId: null, seed: Math.floor(Math.random() * 1e9) + 1, deadline: 0, correct: -1 };
}
export function canStart(r, playerId) { return r.phase === 'waiting' && r.creatorId === playerId; }
export function chatChannel(p) { return p.role === 'spectator' ? 'spectators' : 'players'; }

/** Only the creator deals the next card, and only after the reveal. */
export function canAdvance(r, playerId) { return r.phase === 'reveal' && r.creatorId === playerId; }
/** When the creator leaves, the next connected player gets the "Next card" button. */
export function nextCreator(r) { return [...r.players.values()].find((p) => p.socketId && p.role === 'player')?.id ?? [...r.players.values()].find((p) => p.socketId)?.id ?? null; }
/** The clock starts once every connected player's host has finished reading. */
/** Players still at the table (connected, not watching). */
export function activePlayers(r) { return [...r.players.values()].filter((p) => p.socketId && p.role === 'player'); }
/** True when every connected player has answered (and at least one is still here); people who left aren't waited for. */
export function everyoneAnswered(r) { const a = activePlayers(r); return a.length > 0 && a.every((p) => p.choice !== null); }
/** Which rounds feature community words: up to 2, never round 1 (the first card is always a classic), all different. */
export function featuredRounds(count, total, rand = Math.random) {
  const rounds = Array.from({ length: total - 1 }, (_, i) => i + 2).sort(() => rand() - 0.5);
  return rounds.slice(0, Math.min(2, count)).sort((a, b) => a - b);
}
/** Right answers in practice games, in a row, before a word leaves your trap list. */
export const MASTER_AFTER = 2;

/** A practice deck: every trap word (marked `trap: true`), then "neighbors" to fill the game. A neighbor is the
 *  same kind of word (false / half / true friend) as a trap word, best of all one that shares a character with it
 *  (手紙 -> 切手). The cards are shuffled so traps and neighbors are mixed. */
export function practiceDeck(traps, pool, total, rand = Math.random) {
  const deck = traps.slice(0, total).map((w) => ({ ...w, trap: true }));
  const used = new Set(deck.map((w) => w.id));
  const chars = new Set(deck.flatMap((w) => [...w.form]));
  const relations = new Set(deck.map((w) => w.relation));
  const score = (w) => (relations.has(w.relation) ? 2 : 0) + ([...w.form].some((c) => chars.has(c)) ? 1 : 0);
  const fill = pool.filter((w) => !used.has(w.id)).map((w) => ({ w, s: score(w) + rand() })) // rand breaks ties
    .sort((a, b) => b.s - a.s).slice(0, total - deck.length).map((x) => x.w);
  const cards = [...deck, ...fill];
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  return cards;
}
export function allRead(r) { return [...r.players.values()].filter((p) => p.socketId && p.role === 'player').every((p) => r.done?.has(p.id)); }

// Which option is right for this player. Japanese speakers guessing Chinese are scored against the Chinese meaning;
// "know neither" players get a random language on each card (p.lang, set when the card is dealt).
export const rightFor = (r, p) => (p.dir === 'ja2zh' || (p.dir === 'en' && p.lang === 'zh') ? r.content?.zh.correct : r.correct);

// --- Phase 1 Constants ---
export const REVEAL_TIMED_MS = 15000;
export const RECALL_MIN_INDEX = 3; // Card 4 (0-indexed)
export const RECALL_MAX_INDEX = 8; // Card 9 (0-indexed)
export const RECALL_TARGET_COUNT = 3;
export const INK_DURATION_MS = 4000; // 4s click-through visual ink only; no button lockout

export const PERKS = Object.freeze({
  DISARM: 'DISARM',
  MIND_PEEK: 'MIND_PEEK',
  BODY_DOUBLE: 'BODY_DOUBLE',
  LUCKY_BREAK: 'LUCKY_BREAK',
});

/**
 * 1. Semi-random Recall index generator:
 * Picks 3 non-adjacent 0-based card indices within Cards 4-9 (indices 3..8).
 * Never picks Cards 1-3 (0..2) or Card 10 (9).
 * Valid subsets from {3,4,5,6,7,8}: [3,5,7], [3,5,8], [3,6,8], [4,6,8].
 */
export function generateRecallIndices(rng = Math.random) {
  const validCombinations = [
    [3, 5, 7], // Cards 4, 6, 8
    [3, 5, 8], // Cards 4, 6, 9
    [3, 6, 8], // Cards 4, 7, 9
    [4, 6, 8], // Cards 5, 7, 9
  ];
  const pick = Math.floor(rng() * validCombinations.length);
  return [...validCombinations[pick]];
}

export function isRecallCard(cardIndex, recallIndices = []) {
  return recallIndices.includes(cardIndex);
}

/**
 * 2. Timed 15s Reveal state initializer & evaluator (preserves host-advance fallback).
 */
export function createRevealState({
  timedMode = false,
  now = Date.now(),
  prevStickyLockOn = {},
  prevStickyTeamUp = {},
} = {}) {
  return {
    timedMode: Boolean(timedMode),
    revealStartedAt: now,
    revealDeadline: timedMode ? now + REVEAL_TIMED_MS : null,
    stickyLockOn: { ...prevStickyLockOn },
    stickyTeamUp: { ...prevStickyTeamUp },
  };
}

export function shouldAdvanceReveal(revealState, now = Date.now(), hostRequested = false) {
  if (hostRequested) return true;
  if (!revealState?.timedMode || !revealState.revealDeadline) return false;
  return now >= revealState.revealDeadline;
}

/**
 * 3. Phase 1 Slot Perk Resolvers (flat 100/40/20 economy, no Z-score scaling yet).
 */

/**
 * DISARM: Puts target's unspent shop Ink Bomb or Shield on cooldown for 1 card.
 */
export function resolveDisarm(targetPlayer, currentCardIndex) {
  if (!targetPlayer) return { applied: false, reason: 'NO_TARGET' };

  if (targetPlayer.hasShield) {
    return {
      applied: true,
      disarmedItem: 'SHIELD',
      cooldownUntilCard: currentCardIndex + 1,
      playerPatch: {
        shieldCooldownUntilCard: currentCardIndex + 1,
      },
    };
  }

  if (targetPlayer.hasInkBomb) {
    return {
      applied: true,
      disarmedItem: 'INK_BOMB',
      cooldownUntilCard: currentCardIndex + 1,
      playerPatch: {
        inkBombCooldownUntilCard: currentCardIndex + 1,
      },
    };
  }

  return { applied: false, reason: 'NOTHING_TO_DISARM' };
}

/**
 * MIND_PEEK: Flashes target's currently tapped/hovered choice for 2 seconds.
 */
export function resolveMindPeek(targetPlayer, now = Date.now()) {
  if (!targetPlayer) return { applied: false, reason: 'NO_TARGET' };
  const peekedChoice = targetPlayer.choice ?? targetPlayer.hoveredChoice ?? null;
  if (peekedChoice === null) {
    return { applied: false, reason: 'NO_CHOICE_SELECTED' };
  }
  return {
    applied: true,
    targetId: targetPlayer.id,
    peekedChoice,
    expiresAt: now + 2000,
  };
}

/**
 * BODY_DOUBLE (Shadow Copy):
 * Disguises name/badge across N matching players; hit chance is 1/N capped at ~67% dodge
 * (max effective N = 3 => 33.3% hit / 66.7% dodge). Pops after blocking 1 hit via Decoy Fizzle
 * so innocent copied players are never harmed.
 */
export function resolveBodyDoubleHit({
  targetId,
  activeDecoys = [],
  rng = Math.random,
}) {
  const matchingCount = 1 + activeDecoys.length;
  if (matchingCount <= 1) {
    return { hitLanded: true, decoyFizzled: false, consumedDecoyId: null };
  }

  // Cap dodge probability at 2/3 (~66.7%, equivalent to max N = 3)
  const effectiveN = Math.min(3, matchingCount);
  const hitChance = 1 / effectiveN;
  const roll = rng();

  if (roll < hitChance) {
    return {
      hitLanded: true,
      decoyFizzled: false,
      consumedDecoyId: null,
      targetId,
    };
  }

  // Hit fizzles against a decoy instead of hurting any copied player
  const consumedDecoyId = activeDecoys[0]?.id ?? null;
  return {
    hitLanded: false,
    decoyFizzled: true,
    consumedDecoyId,
    targetId,
  };
}

/**
 * LUCKY_BREAK: 1-time safety net turning first wrong tap into a repick nudge.
 * Disabled on Recall cards.
 */
export function resolveLuckyBreak({
  hasLuckyBreak = false,
  isCorrect = false,
  cardIndex = 0,
  recallIndices = [],
  pickedChoice,
}) {
  if (isCorrect || !hasLuckyBreak || isRecallCard(cardIndex, recallIndices)) {
    return {
      triggered: false,
      consumeLuckyBreak: false,
      disabledChoice: null,
    };
  }

  return {
    triggered: true,
    consumeLuckyBreak: true,
    disabledChoice: pickedChoice,
  };
}

// --- Pass 3: Live Bell-Curve (Z-Score) & Continuous Ratio Scaling ---

export const BELL_TIERS = Object.freeze({
  OUTLIER_WEAK: 'OUTLIER_WEAK',     // z < -1.5σ
  WEAK: 'WEAK',                     // -1.5σ <= z < -0.5σ
  AVERAGE: 'AVERAGE',               // -0.5σ <= z <= +0.5σ
  STRONG: 'STRONG',                 // +0.5σ < z <= +1.5σ
  OUTLIER_STRONG: 'OUTLIER_STRONG', // z > +1.5σ
});

export const TIER_CONFIG = Object.freeze({
  [BELL_TIERS.OUTLIER_WEAK]: {
    whiffRate: 0.05,
    maxMultBase: 5.0,
    shopPriceFactor: 0.10,
    stealWeight: 0.14,
    underdogInterest: 0.25,
    revealVotes: 5,
    revealVoteMaxPerk: 3,
    bombFallSec: 1.6,
  },
  [BELL_TIERS.WEAK]: {
    whiffRate: 0.15,
    maxMultBase: 3.0,
    shopPriceFactor: 0.25,
    stealWeight: 0.09,
    underdogInterest: 0.15,
    revealVotes: 4,
    revealVoteMaxPerk: 3,
    bombFallSec: 2.0,
  },
  [BELL_TIERS.AVERAGE]: {
    whiffRate: 0.35,
    maxMultBase: 2.0,
    shopPriceFactor: 0.50,
    stealWeight: 0.05,
    underdogInterest: 0.08,
    revealVotes: 3,
    revealVoteMaxPerk: 2,
    bombFallSec: 2.4,
  },
  [BELL_TIERS.STRONG]: {
    whiffRate: 0.60,
    maxMultBase: 1.2,
    shopPriceFactor: 1.00,
    stealWeight: 0.02,
    underdogInterest: 0.02,
    revealVotes: 1,
    revealVoteMaxPerk: 1,
    bombFallSec: 2.8,
  },
  [BELL_TIERS.OUTLIER_STRONG]: {
    whiffRate: 0.80,
    maxMultBase: 1.0,
    shopPriceFactor: 1.30,
    stealWeight: 0.00,
    underdogInterest: 0.00,
    revealVotes: 0,
    revealVoteMaxPerk: 0,
    bombFallSec: 3.2,
  },
});

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Computes lobby mean (μ), population stdDev (σ), spread, spreadFactor,
 * and per-player Z-score tier, normalized deficit ratio, intraMod, and scaled bounds.
 */
export function computeLobbyBellCurve(players = []) {
  if (!players.length) {
    return { mean: 0, stdDev: 0, spread: 0, spreadFactor: 1.0, byId: {} };
  }

  const scores = players.map((p) => Number(p.score ?? 0));
  const n = scores.length;
  const mean = scores.reduce((acc, s) => acc + s, 0) / n;
  const variance = scores.reduce((acc, s) => acc + (s - mean) ** 2, 0) / n;
  const stdDev = Math.sqrt(variance);

  const minScore = Math.min(...scores);
  const maxScore = Math.max(...scores);
  const spread = maxScore - minScore;
  const spreadFactor = Math.min(2.0, 1 + spread / 500);

  const byId = {};

  for (const player of players) {
    const score = Number(player.score ?? 0);
    const ratio = spread > 0 ? (score - minScore) / spread : 1.0;
    const intraMod = 0.85 + 0.30 * ratio;

    let zScore = 0;
    let tier = BELL_TIERS.AVERAGE;

    if (stdDev === 0 || spread === 0) {
      zScore = 0;
      tier = BELL_TIERS.AVERAGE;
    } else if (n === 2) {
      // 2-player duel fallback cutoffs (<0.25, <0.45, <0.70, <1.0, 1.0)
      zScore = (score - mean) / stdDev;
      if (ratio < 0.25) tier = BELL_TIERS.OUTLIER_WEAK;
      else if (ratio < 0.45) tier = BELL_TIERS.WEAK;
      else if (ratio < 0.70) tier = BELL_TIERS.AVERAGE;
      else if (ratio < 1.0) tier = BELL_TIERS.STRONG;
      else tier = BELL_TIERS.OUTLIER_STRONG;
    } else {
      zScore = (score - mean) / stdDev;
      if (zScore < -1.5) tier = BELL_TIERS.OUTLIER_WEAK;
      else if (zScore < -0.5) tier = BELL_TIERS.WEAK;
      else if (zScore <= 0.5) tier = BELL_TIERS.AVERAGE;
      else if (zScore <= 1.5) tier = BELL_TIERS.STRONG;
      else tier = BELL_TIERS.OUTLIER_STRONG;
    }

    const cfg = TIER_CONFIG[tier];
    const maxTierMultiplier =
      tier === BELL_TIERS.OUTLIER_STRONG
        ? 1.0
        : Number((cfg.maxMultBase * spreadFactor).toFixed(4));

    const isFirstPlace = spread > 0 && score === maxScore;
    const effectiveStealWeight = isFirstPlace ? 0 : cfg.stealWeight;

    byId[player.id] = {
      id: player.id,
      score,
      zScore: Number(zScore.toFixed(4)),
      ratio: Number(ratio.toFixed(4)),
      intraMod: Number(intraMod.toFixed(4)),
      tier,
      maxTierMultiplier,
      shopPriceFactor: cfg.shopPriceFactor,
      stealWeight: effectiveStealWeight,
      underdogInterest: cfg.underdogInterest,
      revealVotes: cfg.revealVotes,
      revealVoteMaxPerk: cfg.revealVoteMaxPerk,
      bombFallSec: cfg.bombFallSec,
      paddleWidthPct: Math.round(34 - 20 * ratio),
    };
  }

  return {
    mean: Number(mean.toFixed(2)),
    stdDev: Number(stdDev.toFixed(2)),
    spread,
    spreadFactor: Number(spreadFactor.toFixed(4)),
    byId,
  };
}

/**
 * Computes shop price scaled by live Z-score tier (e.g., Bomb 40 / Shield 20).
 */
export function getScaledShopPrice(basePrice, tierInfo) {
  if (!tierInfo) return basePrice;
  return Math.max(1, Math.round(basePrice * tierInfo.shopPriceFactor));
}

/**
 * Computes spread-scaled 20s speed multiplier (0 bonus if answered in stolen overtime).
 */
export function computeSpeedMultiplier({
  baseDeadline,
  answeredAt,
  roundMs = 20000,
  spreadFactor = 1.0,
}) {
  if (!baseDeadline || !answeredAt || answeredAt >= baseDeadline) {
    return 1.0;
  }
  const timeRatio = clamp((baseDeadline - answeredAt) / roundMs, 0, 1);
  return 1.0 + 0.25 * spreadFactor * timeRatio;
}

/**
 * Computes total card points using live Z-score tier multiplier, Card 10 2x, and 20s speedMult.
 */
export function computeBellCurveCardPoints({
  baseAndCluePoints = 100,
  streakBonus = 0,
  isCard10 = false,
  liveTierMultiplier = 1.0,
  speedMult = 1.0,
}) {
  const cardMult = isCard10 ? 2 : 1;
  return Math.round(
    (baseAndCluePoints + streakBonus) * cardMult * liveTierMultiplier * speedMult,
  );
}

// --- Pass 4: Financial & Cascade Slot Perks + Settlement ---

export const EXTENDED_PERKS = Object.freeze({
  ...PERKS,
  CUMULATIVE_MULT: 'CUMULATIVE_MULT',
  MICRO_STEAL: 'MICRO_STEAL',
  TIME_STEAL: 'TIME_STEAL',
  SHORT_BET: 'SHORT_BET',
  GAMBLERS_LINK: 'GAMBLERS_LINK',
  MARGIN_LEVERAGE: 'MARGIN_LEVERAGE',
});

export const ROUND_MS = 20000;
export const MAX_OVERTIME_MS = 10000;
export const SLOT_COOLDOWN_MS = 1000;

/**
 * Helper: Returns active opponents in cascade order:
 * Pass 1: 1st -> 2nd -> 3rd down to actor
 * Pass 2: below actor downward
 */
export function getCascadeTargets(players = [], actorId, { requireUnanswered = false, requirePositiveScore = false } = {}) {
  const sorted = [...players].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const actorIdx = sorted.findIndex((p) => p.id === actorId);
  if (actorIdx === -1) return [];

  const above = sorted.slice(0, actorIdx);
  const below = sorted.slice(actorIdx + 1);
  const ordered = [...above, ...below];

  return ordered.filter((p) => {
    if (requireUnanswered && p.choice !== null && p.choice !== undefined) return false;
    if (requirePositiveScore && (p.score ?? 0) <= 0) return false;
    return true;
  });
}

/**
 * 1. Cumulative Score Multiplier:
 * Adds 25%-50% of the remaining gap up to your current Z-score tier's maxTierMultiplier.
 */
export function resolveCumulativeMultiplier({ currentMult = 1.0, tierInfo, rng = Math.random }) {
  const cap = tierInfo?.maxTierMultiplier ?? 1.0;
  if (cap <= currentMult) {
    return { newMult: Number(currentMult.toFixed(4)), delta: 0 };
  }
  const gap = cap - currentMult;
  const stepPct = 0.25 + 0.25 * rng(); // 25%..50%
  const next = Math.min(cap, currentMult + gap * stepPct);
  return {
    newMult: Number(next.toFixed(4)),
    delta: Number((next - currentMult).toFixed(4)),
  };
}

/**
 * 2. Micro-Score Steal:
 * Steals max(1, round(spread * tierPct * (1 - ratio) * intraMod)) in cascade order,
 * skipping players with active Level 2 Immunity (unless they drop guard).
 */
export function resolveMicroScoreSteal({ players = [], thiefId, bellCurve, stickyTargetId = null }) {
  const thief = players.find((p) => p.id === thiefId);
  const thiefTier = bellCurve?.byId?.[thiefId];
  if (!thief || !thiefTier || thiefTier.stealWeight <= 0 || (bellCurve.spread ?? 0) <= 0) {
    return { stolen: 0, victimId: null };
  }

  const desired = Math.max(
    1,
    Math.round(bellCurve.spread * thiefTier.stealWeight * (1 - thiefTier.ratio) * thiefTier.intraMod),
  );

  const cascade = getCascadeTargets(players, thiefId, { requirePositiveScore: true });
  if (stickyTargetId) {
    const pinnedIdx = cascade.findIndex((p) => p.id === stickyTargetId);
    if (pinnedIdx > 0) {
      const [pinned] = cascade.splice(pinnedIdx, 1);
      cascade.unshift(pinned);
    }
  }

  const victim = cascade.find((p) => !p.level2ImmunityActive);
  if (!victim) return { stolen: 0, victimId: null };

  const actual = Math.min(victim.score, desired);
  return {
    stolen: actual,
    victimId: victim.id,
  };
}

/**
 * 3. Asymmetric Time Steal:
 * Drains -1s from target's live clock (or next card's starting 20s clock if already answered,
 * down to a 1s floor / max 19s stolen) and grants thief +1s..+5s (up to +10s overtime).
 */
export function resolveTimeSteal({
  players = [],
  thiefId,
  baseDeadline,
  currentOvertimeMs = 0,
  now = Date.now(),
  stickyTargetId = null,
  rng = Math.random,
}) {
  const cascade = getCascadeTargets(players, thiefId);
  if (stickyTargetId) {
    const idx = cascade.findIndex((p) => p.id === stickyTargetId);
    if (idx > 0) {
      const [pinned] = cascade.splice(idx, 1);
      cascade.unshift(pinned);
    }
  }

  const target = cascade[0];
  if (!target) return { applied: false };

  const thiefGainMs = (1 + Math.floor(rng() * 5)) * 1000; // +1s..+5s
  const nextOvertimeMs = Math.min(MAX_OVERTIME_MS, currentOvertimeMs + thiefGainMs);

  // If target already answered, bank -1s against their next card (max 19s stolen -> 1s floor)
  if (target.choice !== null && target.choice !== undefined) {
    const prevPenalty = target.nextCardTimePenaltyMs ?? 0;
    const nextPenalty = Math.min(ROUND_MS - 1000, prevPenalty + 1000);
    return {
      applied: true,
      targetId: target.id,
      mode: 'NEXT_CARD',
      nextCardTimePenaltyMs: nextPenalty,
      newOvertimeMs: nextOvertimeMs,
    };
  }

  // Otherwise drain -1s from target's active deadline (down to 1s remaining floor)
  const targetCurDeadline = target.personalDeadline ?? baseDeadline;
  const minAllowedDeadline = now + 1000;
  const nextTargetDeadline = Math.max(minAllowedDeadline, targetCurDeadline - 1000);

  return {
    applied: true,
    targetId: target.id,
    mode: 'LIVE_CLOCK',
    targetPersonalDeadline: nextTargetDeadline,
    newOvertimeMs: nextOvertimeMs,
  };
}

/**
 * 4. Cascading Short Bet (Two-Sided Put Option):
 * Stakes 10-25 pts (spread-scaled) on the next un-shorted opponent with score > 0.
 */
export function resolveShortBet({
  players = [],
  bettorId,
  existingShorts = [],
  spread = 0,
  stickyTargetId = null,
}) {
  const bettor = players.find((p) => p.id === bettorId);
  if (!bettor || (bettor.score ?? 0) < 10) return { applied: false, reason: 'INSUFFICIENT_SCORE' };

  const alreadyShortedIds = new Set(
    existingShorts.filter((s) => s.bettorId === bettorId).map((s) => s.targetId),
  );

  const cascade = getCascadeTargets(players, bettorId, { requirePositiveScore: true }).filter(
    (p) => !alreadyShortedIds.has(p.id),
  );

  if (stickyTargetId) {
    const idx = cascade.findIndex((p) => p.id === stickyTargetId);
    if (idx > 0) {
      const [pinned] = cascade.splice(idx, 1);
      cascade.unshift(pinned);
    }
  }

  const target = cascade[0];
  if (!target) return { applied: false, reason: 'NO_ELIGIBLE_TARGET' };

  const stake = Math.min(bettor.score, Math.round(10 + 15 * clamp(spread / 500, 0, 1)));
  return {
    applied: true,
    bet: {
      bettorId,
      targetId: target.id,
      stake,
      targetPreRoundScore: target.score,
    },
  };
}

/**
 * 5. Multi-Player Gambler's Link:
 * Links to the next unlinked opponent in cascade order.
 */
export function resolveGamblersLink({
  players = [],
  ownerId,
  existingLinks = [],
  stickyTargetId = null,
}) {
  const linkedTargets = new Set(
    existingLinks.filter((l) => l.ownerId === ownerId).map((l) => l.targetId),
  );

  const cascade = getCascadeTargets(players, ownerId).filter((p) => !linkedTargets.has(p.id));
  if (stickyTargetId) {
    const idx = cascade.findIndex((p) => p.id === stickyTargetId);
    if (idx > 0) {
      const [pinned] = cascade.splice(idx, 1);
      cascade.unshift(pinned);
    }
  }

  const target = cascade[0];
  if (!target) return { applied: false, reason: 'NO_ELIGIBLE_TARGET' };

  return {
    applied: true,
    link: {
      ownerId,
      targetId: target.id,
    },
  };
}

/**
 * 6. Repeatable Margin Leverage (Debt + 20% Compounding Interest):
 * Borrows max(100, round(spread * 0.35)) immediately and grants a free AI Hint
 * (Outlier Weak gets AI Hint + 50/50 Eliminate).
 */
export function resolveMarginLeverage({ player, spread = 0, tierInfo }) {
  if (!player) return { applied: false };
  const principal = Math.max(100, Math.round(spread * 0.35));
  const grantEliminate = tierInfo?.tier === BELL_TIERS.OUTLIER_WEAK;
  return {
    applied: true,
    borrowedAmount: principal,
    newDebt: (player.marginDebt ?? 0) + principal,
    grantHint: true,
    grantEliminate,
  };
}

/**
 * End-of-Card Settlement:
 * 1. Settles Gambler's Links (+25% of linked target's card points if owner right; -50 pts/link if owner missed).
 * 2. Settles Cascading Short Bets (if target missed, siphon 15% of pre-round score capped at 35% total drain per target;
 *    if target answered right, forfeit stake to target).
 * 3. Applies 75% auto-repayment on right-answer earnings toward Margin Debt, compounds remaining debt by 20%/round,
 *    and executes Card 10 Margin Call (allowing negative final scores).
 * 4. Applies Underdog Interest on positive net score.
 */
export function settleRoundEconomy({
  players = {},
  roundEarningsById = {},
  correctById = {},
  shortBets = [],
  gamblersLinks = [],
  bellCurve,
  isCard10 = false,
}) {
  const ledger = [];

  // 1. Gambler's Link settlement
  for (const link of gamblersLinks) {
    const owner = players[link.ownerId];
    const target = players[link.targetId];
    if (!owner || !target) continue;

    if (correctById[owner.id]) {
      const bonus = Math.round((roundEarningsById[target.id] ?? 0) * 0.25);
      if (bonus > 0) {
        owner.score += bonus;
        roundEarningsById[owner.id] = (roundEarningsById[owner.id] ?? 0) + bonus;
        ledger.push({ type: 'GAMBLERS_LINK_WIN', from: target.id, to: owner.id, amount: bonus });
      }
    } else {
      const penalty = Math.min(Math.max(0, owner.score), 50);
      owner.score -= penalty;
      ledger.push({ type: 'GAMBLERS_LINK_LOSS', from: owner.id, to: null, amount: penalty });
    }
  }

  // 2. Cascading Short Bets settlement (capped at 35% total drain per target per round)
  const targetDrainedMap = {};
  for (const bet of shortBets) {
    const bettor = players[bet.bettorId];
    const target = players[bet.targetId];
    if (!bettor || !target) continue;

    if (correctById[target.id]) {
      // Target answered right -> bettor forfeits stake to target
      const transfer = Math.min(Math.max(0, bettor.score), bet.stake);
      bettor.score -= transfer;
      target.score += transfer;
      ledger.push({ type: 'SHORT_FORFEIT', from: bettor.id, to: target.id, amount: transfer });
    } else {
      // Target missed -> bettor siphons 15% of pre-round score (35% max drain cap per target)
      const maxTargetDrain = Math.round(bet.targetPreRoundScore * 0.35);
      const alreadyDrained = targetDrainedMap[target.id] ?? 0;
      const roomLeft = Math.max(0, maxTargetDrain - alreadyDrained);
      const rawSiphon = Math.round(bet.targetPreRoundScore * 0.15);
      const payout = Math.min(target.score, rawSiphon, roomLeft);

      if (payout > 0) {
        target.score -= payout;
        bettor.score += payout;
        targetDrainedMap[target.id] = alreadyDrained + payout;
        roundEarningsById[bettor.id] = (roundEarningsById[bettor.id] ?? 0) + payout;
        ledger.push({ type: 'SHORT_PAYOUT', from: target.id, to: bettor.id, amount: payout });
      }
    }
  }

  // 3. Margin Debt 75% auto-repayment, 20% compounding interest, Card 10 Margin Call, & Underdog Interest
  for (const player of Object.values(players)) {
    const earned = roundEarningsById[player.id] ?? 0;
    if ((player.marginDebt ?? 0) > 0 && earned > 0 && correctById[player.id]) {
      const repay = Math.min(player.marginDebt, Math.round(earned * 0.75));
      player.marginDebt -= repay;
      player.score -= repay;
      ledger.push({ type: 'DEBT_REPAY', playerId: player.id, amount: repay });
    }

    if ((player.marginDebt ?? 0) > 0) {
      if (isCard10) {
        // Card 10 Margin Call: deduct full remaining debt (allows negative leaderboard scores)
        const callAmount = player.marginDebt;
        player.score -= callAmount;
        player.marginDebt = 0;
        ledger.push({ type: 'MARGIN_CALL', playerId: player.id, amount: callAmount });
      } else {
        // Compound remaining debt by 20% per round
        player.marginDebt = Math.round(player.marginDebt * 1.2);
      }
    }

    // Underdog Interest on positive score (Cards 1–9)
    const tierInfo = bellCurve?.byId?.[player.id];
    if (!isCard10 && tierInfo && tierInfo.underdogInterest > 0 && player.score > 0) {
      const interest = Math.round(player.score * tierInfo.underdogInterest);
      if (interest > 0) {
        player.score += interest;
        ledger.push({ type: 'UNDERDOG_INTEREST', playerId: player.id, amount: interest });
      }
    }
  }

  return ledger;
}

// --- Pass 5: Global Falling Bombs (MAX_ACTIVE_BOMBS = 3 FIFO) & Dynamic Paddle Physics ---
export const MAX_ACTIVE_BOMBS = 3;
export const THROWER_SELF_CATCH_BONUS = 25;

export function computePaddleWidthPct(ratio = 1.0) {
  const clamped = Math.max(0, Math.min(1, Number(ratio)));
  return Math.round(34 - 20 * clamped);
}

export function enqueueFallingBomb(
  bombState = { active: [], queue: [] },
  newBomb,
  now = Date.now(),
) {
  const active = [...(bombState.active ?? [])];
  const queue = [...(bombState.queue ?? [])];

  const fallMs = Math.round((newBomb.fallSec ?? 2.4) * 1000);
  const entry = {
    id: newBomb.id || `bomb_${now}_${Math.random().toString(36).slice(2, 7)}`,
    throwerId: newBomb.throwerId,
    lanePct: newBomb.lanePct ?? 50,
    bounceCount: newBomb.bounceCount ?? 0,
    fallSec: newBomb.fallSec ?? 2.4,
    spawnedAt: now,
    landAt: now + fallMs,
  };

  if (active.length < MAX_ACTIVE_BOMBS) {
    active.push(entry);
  } else {
    queue.push({
      id: entry.id,
      throwerId: entry.throwerId,
      lanePct: entry.lanePct,
      bounceCount: entry.bounceCount,
      fallSec: entry.fallSec,
    });
  }

  return { active, queue };
}

export function promoteQueuedBombs(bombState = { active: [], queue: [] }, now = Date.now()) {
  const active = [...(bombState.active ?? [])];
  const queue = [...(bombState.queue ?? [])];

  while (active.length < MAX_ACTIVE_BOMBS && queue.length > 0) {
    const next = queue.shift();
    const fallMs = Math.round((next.fallSec ?? 2.4) * 1000);
    active.push({
      ...next,
      spawnedAt: now,
      landAt: now + fallMs,
    });
  }

  return { active, queue };
}

/**
 * Resolves a single falling bomb wave across all active unanswered players:
 * Priority:
 * 1. Any HIT_CARDS -> inks unprotected victims (4s visual ink, NO button lockout), breaks blocking shields, exits play.
 * 2. Else any SHIELD_BLOCK -> breaks blocking shields, exits play.
 * 3. Else any PADDLE_PARRY -> rebounds bomb (bounceCount + 1) onto ALL screens (including thrower)
 *    at the lowest-ranked parrier's bombFallSec, preserves parrier streak on miss, and awards
 *    +25 pts & instant slot cooldown reset if thrower self-catches their own rebound.
 */
export function resolveBombWave({
  bomb,
  players = [],
  bellCurve,
  paddlePositions = {},
  isCard10 = false,
  now = Date.now(),
}) {
  const hitVictims = [];
  const shieldBlockers = [];
  const parriers = [];

  for (const p of players) {
    // Locked-in players are safe from falling bombs
    if (p.choice !== null && p.choice !== undefined) continue;
    // Thrower immunity applies strictly on Drop 1 (bounceCount === 0)
    if ((bomb.bounceCount ?? 0) === 0 && p.id === bomb.throwerId) continue;

    const tierInfo = bellCurve?.byId?.[p.id];
    const widthPct = tierInfo?.paddleWidthPct ?? computePaddleWidthPct(tierInfo?.ratio ?? 1.0);
    const paddleCenter = paddlePositions[p.id] ?? 50;
    const halfWidth = widthPct / 2;
    const caughtByPaddle = Math.abs((bomb.lanePct ?? 50) - paddleCenter) <= halfWidth;

    const hasEffectiveShield =
      Boolean(p.level2ImmunityActive) || (Boolean(p.hasShield) && !isCard10);

    if (caughtByPaddle) {
      parriers.push({ player: p, tierInfo });
    } else if (hasEffectiveShield) {
      shieldBlockers.push(p);
    } else {
      hitVictims.push(p);
    }
  }

  // Priority 1: Any HIT_CARDS overrides parries
  if (hitVictims.length > 0) {
    return {
      outcome: 'HIT_CARDS',
      inkedIds: hitVictims.map((p) => p.id),
      inkUntil: now + INK_DURATION_MS, // 4s click-through visual ink only, NO 3s lockout
      brokenShieldIds: shieldBlockers.map((p) => p.id),
      reboundBomb: null,
    };
  }

  // Priority 2: Any SHIELD_BLOCK
  if (shieldBlockers.length > 0) {
    return {
      outcome: 'SHIELD_BLOCK',
      inkedIds: [],
      brokenShieldIds: shieldBlockers.map((p) => p.id),
      reboundBomb: null,
    };
  }

  // Priority 3: Any PADDLE_PARRY
  if (parriers.length > 0) {
    // Rebound speed = lowest-ranked parrier's bombFallSec (fastest fall speed among parriers)
    const fastestFallSec = Math.min(
      ...parriers.map(({ tierInfo }) => tierInfo?.bombFallSec ?? 2.4),
    );
    const selfCatcher =
      (bomb.bounceCount ?? 0) >= 1
        ? parriers.find(({ player }) => player.id === bomb.throwerId)?.player ?? null
        : null;

    return {
      outcome: 'PADDLE_PARRY',
      inkedIds: [],
      brokenShieldIds: [],
      parrierIds: parriers.map(({ player }) => player.id),
      selfCatchThrowerId: selfCatcher?.id ?? null,
      selfCatchBonus: selfCatcher ? THROWER_SELF_CATCH_BONUS : 0,
      reboundBomb: {
        id: `${bomb.id}_r${(bomb.bounceCount ?? 0) + 1}`,
        throwerId: bomb.throwerId,
        lanePct: bomb.lanePct ?? 50,
        bounceCount: (bomb.bounceCount ?? 0) + 1,
        fallSec: fastestFallSec,
        spawnedAt: now,
        landAt: now + Math.round(fastestFallSec * 1000),
      },
    };
  }

  return {
    outcome: 'EXPIRED_CLEAN',
    inkedIds: [],
    brokenShieldIds: [],
    reboundBomb: null,
  };
}

// --- Pass 6: Auto-Vows, Remaining Slot Perks, Recall Assembly, Horror Mode, Cursor Hexes, Overclock & Votes ---

export const VOW_CATEGORY_MAP = Object.freeze({
  CUMULATIVE_MULT: 'OFFENSIVE',
  MICRO_STEAL: 'OFFENSIVE',
  TIME_STEAL: 'OFFENSIVE',
  SWAP: 'OFFENSIVE',
  SHORT_BET: 'OFFENSIVE',
  MIND_PEEK: 'OFFENSIVE',
  DISARM: 'OFFENSIVE',
  BODY_DOUBLE: 'DEFENSIVE',
  LUCKY_BREAK: 'DEFENSIVE',
  MOOD_FLIP: 'DEFENSIVE',
  GAMBLERS_LINK: 'UTILITY',
  MARGIN_LEVERAGE: 'UTILITY',
  PARALLEL_FUTURE: 'UTILITY',
  BOOKMARK: 'UTILITY',
  TIME_SKIP: 'UTILITY',
});

export const VOW_RULES = Object.freeze({
  OFFENSIVE: { rule: 'NO_LIFELINE', label: 'No lifeline next card' },
  DEFENSIVE: { rule: 'FAST_NO_RESPIN', label: 'Answer fast without respinning' },
  UTILITY: { rule: 'NO_EXTRA_SPIN', label: 'No extra spin/perk next card' },
});

export const ALL_PERKS = Object.freeze({
  ...EXTENDED_PERKS,
  MOOD_FLIP: 'MOOD_FLIP',
  PARALLEL_FUTURE: 'PARALLEL_FUTURE',
  BOOKMARK: 'BOOKMARK',
  SWAP: 'SWAP',
  TIME_SKIP: 'TIME_SKIP',
});

/** Stamps a zero-penalty restraint Auto-Vow scaled by deficit behind 1st place. */
export function createAutoVow({ perk, playerScore = 0, leaderScore = 0, targetRound = 1 }) {
  const category = VOW_CATEGORY_MAP[perk] ?? 'UTILITY';
  const def = VOW_RULES[category];
  const deficit = Math.max(0, leaderScore - playerScore);
  const bonusPts = Math.min(240, 80 + Math.round(deficit * 0.25));
  return {
    perk,
    category,
    rule: def.rule,
    label: def.label,
    bonusPts,
    honored: true,
    targetRound,
  };
}

/** Evaluates Auto-Vow at Reveal: awards bonusPts if honored, never penalizes if broken. */
export function resolveAutoVow(player, currentRound) {
  const vow = player?.activeVow;
  if (!vow || vow.targetRound !== currentRound) return { awarded: 0, honored: false };
  const honored = Boolean(vow.honored);
  const awarded = honored ? vow.bonusPts : 0;
  player.activeVow = null;
  if (awarded > 0) player.score = (player.score ?? 0) + awarded;
  return { awarded, honored, category: vow.category };
}

/** MOOD_FLIP: Converts next jumpscare or Ink Bomb into a harmless puff (+15% Lantern in Horror mode). */
export function interceptWithMoodFlip(player, room) {
  if (!player?.moodFlipActive) return { intercepted: false };
  player.moodFlipActive = false;
  if (room?.horrorMode) {
    room.lanternPct = Math.min(100, (room.lanternPct ?? 100) + 15);
  }
  return { intercepted: true, lanternPct: room?.lanternPct ?? null };
}

/** SWAP: Transfers active negative status onto sticky Lock-On target before locking answer. */
export function resolveSwapPerk(actor, target, now = Date.now()) {
  if (!actor || !target) return { swapped: false, reason: 'NO_TARGET' };
  if (actor.choice !== null && actor.choice !== undefined) {
    return { swapped: false, reason: 'ACTOR_ALREADY_ANSWERED' };
  }
  if (target.choice !== null && target.choice !== undefined) {
    return { swapped: false, reason: 'TARGET_ALREADY_ANSWERED' };
  }

  const statuses = [];

  if (actor.cursorHex && actor.cursorHex.until > now) {
    target.cursorHex = { type: actor.cursorHex.type, until: actor.cursorHex.until };
    actor.cursorHex = null;
    statuses.push(target.cursorHex.type);
  }

  if (actor.inkUntil && actor.inkUntil > now) {
    target.inkUntil = actor.inkUntil;
    actor.inkUntil = 0;
    statuses.push('INK');
  }

  if ((actor.nextCardTimePenaltyMs ?? 0) > 0) {
    target.nextCardTimePenaltyMs = (target.nextCardTimePenaltyMs ?? 0) + actor.nextCardTimePenaltyMs;
    actor.nextCardTimePenaltyMs = 0;
    statuses.push('TIME_PENALTY');
  }

  return { swapped: statuses.length > 0, statuses };
}

/** Cursor hex types applied to opponents for 4s. */
export const CURSOR_HEX_DURATION_MS = 4000;

export const CURSOR_HEX_TYPES = Object.freeze({
  HEAVY_CURSOR: 'HEAVY_CURSOR',
  INVERTED_CONTROLS: 'INVERTED_CONTROLS',
});

/**
 * Applies a 4s Cursor Hex (HEAVY_CURSOR or INVERTED_CONTROLS).
 * Skips players who already answered (choice !== null).
 * Respects stickyLockOn first, falling back to the highest-ranked un-hexed active player via cascade.
 */
export function resolveCursorHex({
  players = [],
  actorId,
  hexType,
  stickyTargetId = null,
  now = Date.now(),
}) {
  if (!CURSOR_HEX_TYPES[hexType]) return { applied: false, reason: 'INVALID_HEX_TYPE' };

  const cascade = getCascadeTargets(players, actorId, { requireUnanswered: true });
  if (stickyTargetId) {
    const pinnedIdx = cascade.findIndex((p) => p.id === stickyTargetId);
    if (pinnedIdx > 0) {
      const [pinned] = cascade.splice(pinnedIdx, 1);
      cascade.unshift(pinned);
    }
  }

  // Prefer an unanswered opponent who does not already have an active (unexpired) hex
  const target =
    cascade.find((p) => !p.cursorHex || p.cursorHex.until <= now) ??
    cascade[0] ??
    null;

  if (!target) return { applied: false, reason: 'NO_UNANSWERED_TARGET' };

  const cursorHex = {
    type: hexType,
    until: now + CURSOR_HEX_DURATION_MS,
  };

  return {
    applied: true,
    targetId: target.id,
    cursorHex,
  };
}

/** TIME_SKIP: Clears active penalty time, or refunds on Card 10 as instant points + rematch credit. */
export function resolveTimeSkip(player, { isCard10 = false } = {}) {
  if (!player) return { applied: false };
  if (isCard10) {
    const bonusPts = 120;
    player.score = (player.score ?? 0) + bonusPts;
    player.rematchCredit = true;
    return { applied: true, refundedOnCard10: true, bonusPts, rematchCredit: true };
  }
  player.nextCardTimePenaltyMs = 0;
  player.personalDeadline = undefined;
  player.inkUntil = 0;
  player.cursorHex = null;
  return { applied: true, refundedOnCard10: false };
}

/** Prompt 2: Recall Character Assembly builder for 2+ character words seen earlier in the match. */
export function buildRecallAssembly(wordForm, seenWords = [], rng = Math.random) {
  const chars = [...String(wordForm ?? '')];
  if (chars.length < 2) return null;
  const decoyPool = seenWords
    .flatMap((w) => [...String(w.form ?? '')])
    .filter((ch) => !chars.includes(ch));
  const uniqueDecoys = [...new Set(decoyPool)].slice(0, 3);
  const tiles = [...chars, ...uniqueDecoys];
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return {
    enabled: true,
    targetLength: chars.length,
    tiles,
  };
}

/** Prompt 3: Horror Mode Lantern & Amnesia Peek state updates (paused during Reveal). */
export function updateHorrorLantern(room, { action, side = null, deltaMs = 0 } = {}) {
  if (!room?.horrorMode) return null;
  if (room.phase === 'reveal') {
    room.activePeekSide = null;
    return { lanternPct: room.lanternPct ?? 100, paused: true };
  }
  room.lanternPct = room.lanternPct ?? 100;

  if (action === 'PEEK_START') {
    room.activePeekSide = side;
  } else if (action === 'PEEK_END') {
    room.activePeekSide = null;
  } else if (action === 'TICK' && room.activePeekSide) {
    const drain = Math.max(1, Math.round((deltaMs / 1000) * 2));
    room.lanternPct = Math.max(0, room.lanternPct - drain);
  } else if (action === 'WRONG_PEEK') {
    room.lanternPct = Math.max(0, room.lanternPct - 5);
  } else if (action === 'CATCH') {
    room.lanternPct = Math.min(100, room.lanternPct + 15);
    room.mugshotState = { side, caught: true, active: false };
  }

  return {
    lanternPct: room.lanternPct,
    activePeekSide: room.activePeekSide ?? null,
    lowLanternTint: room.lanternPct > 0 && room.lanternPct < 25,
    blackoutActive: room.lanternPct === 0,
  };
}

/** Prompt 5: Overclock rapid spin heat calculation (0.3s cooldown from 40% baseline). */
export const OVERCLOCK_COOLDOWN_MS = 300;
export const OVERCLOCK_BASE_HEAT = 40;

export function stepOverclockHeat(player, rng = Math.random) {
  const currentHeat = player.overclockHeat ?? OVERCLOCK_BASE_HEAT;
  const gain = 15 + Math.floor(rng() * 31); // +15..+45%
  const nextHeat = Math.min(100, currentHeat + gain);
  const overheated = nextHeat >= 100;
  player.overclockHeat = nextHeat;
  if (overheated) player.slotLockedCard = true;
  return { heatPct: nextHeat, gain, overheated };
}

/** Prompt 5: Level 2 Immunity [Let It Hit] net-gain check when a steal shifts multiplier tier. */
export function shouldPromptLetItHit({ playerScore, stealAmount, currentMaxMult, postStealMaxMult, expectedBasePts = 100 }) {
  if (postStealMaxMult <= currentMaxMult) return { worthTaking: false, netGain: -stealAmount };
  const projectedGain = Math.round(expectedBasePts * (postStealMaxMult - currentMaxMult)) - stealAmount;
  return { worthTaking: projectedGain > 0, netGain: projectedGain };
}
