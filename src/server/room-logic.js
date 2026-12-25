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
export function canBomb(r, from, to) {
  return !!from && !!to && r.phase === 'question' && !r.reading && from.role === 'player' && to.role === 'player' && from.id !== to.id
    && !!to.socketId && to.choice === null && from.bombRound !== r.round && from.score >= ITEM_COST.bomb;
}
/** A shield can be bought during a card if you don't already hold one. */
export function canShield(r, p) { return !!p && r.phase === 'question' && p.role === 'player' && !p.shield && p.score >= ITEM_COST.shield; }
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
