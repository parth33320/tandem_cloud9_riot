// Pure AI Game Director & Bell-Curve Auto-Scaling Bot Roster (no Devvit network imports).
export const TARGET_BELL_CURVE_POP = 20;

const BOT_NAMES = [
  'Kitsune_99', 'TanukiByte', 'NekoDrift', 'ShibaPulse', 'KoiLogic',
  'MochiSpark', 'TenguWave', 'KappaSync', 'OniGlitch', 'RamenZero',
  'YuzuNode', 'BentoFlux', 'SoraPixel', 'KumoDash', 'HoshiVibe',
  'DarumaBot', 'KokeshiAI', 'OrigamiX', 'TatamiRun',
];

/** Box-Muller normal variate clamped to [-2.5, 2.5] for bell-curve skill assignment. */
function sampleBellZ(rng = Math.random) {
  const u1 = Math.max(1e-7, rng());
  const u2 = Math.max(1e-7, rng());
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return Math.max(-2.5, Math.min(2.5, z));
}

export function createBellCurveBot(index, rng = Math.random) {
  const z = sampleBellZ(rng);
  // Accuracy ranges ~0.32 (z = -2.5) to ~0.92 (z = +2.5), centered at 0.62
  const accuracy = Number(Math.max(0.25, Math.min(0.95, 0.62 + z * 0.12)).toFixed(3));
  // Mean response delay ranges ~3.2s (sharp) to ~13.5s (slow), centered at 7.5s
  const avgDelayMs = Math.round(Math.max(2500, Math.min(15000, 7500 - z * 2200)));
  const name = BOT_NAMES[index % BOT_NAMES.length] ?? `Bot_${index + 1}`;
  return {
    id: `bot_${index + 1}_${Math.floor(rng() * 1e6)}`,
    name,
    role: 'player',
    dir: 'zh2ja',
    lang: null,
    score: 0,
    choice: null,
    hints: [],
    hintsTotal: 0,
    accountId: null,
    seen: Date.now(),
    online: true,
    socketId: 'bot',
    isBot: true,
    botZ: Number(z.toFixed(3)),
    botAccuracy: accuracy,
    botAvgDelayMs: avgDelayMs,
    consecutiveWhiffs: 0,
  };
}

/**
 * Auto-scales bot roster so total active players (humans + bots) hits TARGET_BELL_CURVE_POP (20),
 * up to 19 bots. When humans join, removes excess bots between rounds and refunds active loans.
 */
export function reconcileBotRoster(room, rng = Math.random) {
  if (room.isDaily || room.daily || room.practiceFor) return { added: [], removed: [], refundedLoans: [] };

  const allPlayers = [...room.players.values()];
  const humans = allPlayers.filter((p) => !p.isBot);
  const bots = allPlayers.filter((p) => p.isBot);

  if (humans.length === 0) return { added: [], removed: [], refundedLoans: [] };

  const desiredBots = Math.max(0, Math.min(TARGET_BELL_CURVE_POP - 1, TARGET_BELL_CURVE_POP - humans.length));
  const added = [];
  const removed = [];
  const refundedLoans = [];

  if (bots.length < desiredBots) {
    const toAdd = desiredBots - bots.length;
    for (let i = 0; i < toAdd; i++) {
      const bot = createBellCurveBot(bots.length + i, rng);
      room.players.set(bot.id, bot);
      added.push(bot.id);
    }
  } else if (bots.length > desiredBots) {
    const toRemoveCount = bots.length - desiredBots;
    // Remove newest / lowest-impact bots first
    const victims = bots.slice(-toRemoveCount);
    for (const bot of victims) {
      // Refund any active predatory loans involving the departing bot
      if (Array.isArray(room.predatoryLoans)) {
        room.predatoryLoans = room.predatoryLoans.filter((loan) => {
          if (loan.lenderId === bot.id) {
            const borrower = room.players.get(loan.borrowerId);
            if (borrower) borrower.marginDebt = Math.max(0, (borrower.marginDebt ?? 0) - loan.principal);
            refundedLoans.push(loan);
            return false;
          }
          if (loan.borrowerId === bot.id) {
            const lender = room.players.get(loan.lenderId);
            if (lender) lender.score += loan.principal;
            refundedLoans.push(loan);
            return false;
          }
          return true;
        });
      }
      room.players.delete(bot.id);
      removed.push(bot.id);
    }
  }

  return { added, removed, refundedLoans };
}

/**
 * Simulates bot answers during active question clock once each bot's response delay has elapsed.
 */
/**
 * What a hex or an ink splat does to a bot, the same as it would to a person (decided once per hex per card):
 * HEAVY_CURSOR: +2.0 to 3.5 s before answering (and a worse bomb catch, see botCatchPenalty);
 * INVERTED_CONTROLS: +1.5 to 2.5 s of hesitation and a 25 to 35 percent chance to tap a wrong (flipped) row;
 * ink: +0.8 to 1.5 s and a 10 percent extra miss while the splat is up.
 */
export function applyBotHexes(p, round, now = Date.now(), rng = Math.random) {
  if (p.botHexRound !== round) { p.botHexRound = round; p.botHexDelayMs = 0; p.botHexSeen = {}; p.botSwapMiss = 0; p.botInkMiss = 0; }
  const seen = p.botHexSeen;
  const hex = p.cursorHex && p.cursorHex.until > now ? p.cursorHex.type : null;
  if (hex === 'HEAVY_CURSOR' && !seen.heavy) { seen.heavy = true; p.botHexDelayMs += 2000 + Math.floor(rng() * 1500); }
  if (hex === 'INVERTED_CONTROLS' && !seen.inverted) { seen.inverted = true; p.botHexDelayMs += 1500 + Math.floor(rng() * 1000); p.botSwapMiss = 0.25 + rng() * 0.1; }
  if ((p.inkUntil ?? 0) > now && !seen.ink) { seen.ink = true; p.botHexDelayMs += 800 + Math.floor(rng() * 700); p.botInkMiss = 0.1; }
  return p.botHexDelayMs;
}
/** How much worse a hexed or splatted bot catches bombs (subtracted from its catch chance). */
export function botCatchPenalty(p, now = Date.now()) {
  const heavy = p.cursorHex && p.cursorHex.until > now && p.cursorHex.type === 'HEAVY_CURSOR' ? 0.2 : 0;
  const ink = (p.inkUntil ?? 0) > now ? 0.1 : 0;
  return heavy + ink;
}

export function tickBotsQuestion(room, now = Date.now(), rightForFn, rng = Math.random) {
  if (room.phase !== 'question' || room.reading || !room.baseDeadline) return;
  const roundStart = room.baseDeadline - 20000;
  const elapsed = now - roundStart;
  const ds = directorState([...room.players.values()], room.leadStreak);

  for (const p of room.players.values()) {
    if (!p.isBot || p.role !== 'player' || p.choice !== null) continue;
    const extra = applyBotHexes(p, room.round, now, rng);
    const targetDelay = (p.botRoundDelayMs ?? p.botAvgDelayMs ?? 7500) + extra;
    if (elapsed < targetDelay) continue;

    const right = rightForFn(room, p);
    // A bot only knows what a person would: under inverted controls the rows flip, so it may tap the wrong one.
    const flipped = (p.botSwapMiss ?? 0) > 0 && rng() < p.botSwapMiss;
    // A bot that is running away with the game gets a little less sure of itself (up to 12 points of accuracy).
    const runaway = p.id === ds.leaderId ? 0.12 * ds.pressure : 0;
    const hit = !flipped && rng() < Math.max(0.05, (p.botAccuracy ?? 0.6) - (p.botInkMiss ?? 0) - runaway);
    if (hit && typeof right === 'number' && right >= 0) {
      p.choice = right;
    } else {
      const wrongChoices = [0, 1, 2, 3].filter((c) => c !== right);
      p.choice = wrongChoices[Math.floor(rng() * wrongChoices.length)] ?? 0;
    }
    p.answeredAt = now;
  }
}

/**
 * v2 Bot AI Vow & Horror edge-check simulation:
 * - Vow 2 (Recall Double-Down): >65% accuracy ~40% opt-in, lower accuracy ~10%.
 * - Vow 3 (All-In Overclock): ~30% opt-in when trailing (z < 0).
 * - Horror edge checks: 1.2–2.8s delay on active peek, ~10% empty tap.
 */
export function tickBotsVowsAndHorror(room, now = Date.now(), isRecallCard = false, bellCurve = null, rng = Math.random) {
  if (room.phase !== 'question' || room.reading || room.daily || room.practiceFor) return;

  for (const p of room.players.values()) {
    if (!p.isBot || p.role !== 'player' || p.choice !== null) continue;

    // Vow 2 opt-in on Recall cards (decided once per card)
    if (isRecallCard && p.botVow2DecidedRound !== room.round) {
      p.botVow2DecidedRound = room.round;
      const prob = (p.botAccuracy ?? 0.6) > 0.65 ? 0.4 : 0.1;
      if (rng() < prob) p.hasVow2Active = true;
    }

    // Vow 3 opt-in when in Overclock and trailing (z < 0)
    const z = bellCurve?.byId?.[p.id]?.zScore ?? 0;
    if (!p.hasVow3AllIn && (p.overclockHeat ?? 40) > 40 && z < 0 && p.botVow3DecidedRound !== room.round) {
      p.botVow3DecidedRound = room.round;
      if (rng() < 0.3) p.hasVow3AllIn = true;
    }

  }
}

/**
 * Which edge a bot checks when its monster is in a breach. Bots do not read the server's answer for free:
 * the right edge with a skill-scaled chance (about 55 percent at z 0), otherwise another open edge (an empty check).
 */
export function botPickEdge(rightEdge, open = [], z = 0, rng = Math.random) {
  const p = Math.max(0.3, Math.min(0.92, 0.55 + Math.max(-2.5, Math.min(2.5, z)) * 0.15));
  if (rng() < p || open.length <= 1) return rightEdge;
  const others = open.filter((e) => e !== rightEdge);
  return others[Math.floor(rng() * others.length)] ?? rightEdge;
}
/**
 * The Game Director's read on the table: is somebody running away with it?
 * pressure 0..1 = how far the leader is ahead of the middle of the pack and of second place, plus how many cards in a
 * row the same player has led. Everything the director changes is driven by this one number, is decided on the
 * server, and applies the same way to humans and bots.
 */
export function directorState(players, streak = null) {
  const list = (players ?? []).filter((p) => p.role === 'player' && (p.online !== false || p.isBot));
  const none = { leaderId: null, pressure: 0, gap: 0, median: 0, streak: 0, count: list.length, rankOf: {} };
  if (list.length < 3) return none;
  const sorted = [...list].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const scores = sorted.map((p) => p.score ?? 0);
  const rankOf = {};
  sorted.forEach((p, i) => { rankOf[p.id] = i; });
  const median = scores[Math.floor(scores.length / 2)];
  const gapSecond = scores[0] - scores[1];
  const gapMedian = scores[0] - median;
  const n = streak && streak.id === sorted[0].id ? streak.n : 0;
  const base = Math.max(250, median * 0.6);
  let pressure = Math.min(1, (gapMedian / base) * 0.55 + Math.min(1, Math.max(0, gapSecond) / base) * 0.25 + Math.min(4, Math.max(0, n - 1)) * 0.07);
  if (!(gapSecond > 0)) pressure = 0;
  return { leaderId: sorted[0].id, pressure: Number(pressure.toFixed(3)), gap: gapMedian, median, streak: n, count: list.length, rankOf };
}
/** After a card: remember who leads and for how many cards in a row. */
export function updateLeadStreak(room) {
  const list = [...room.players.values()].filter((p) => p.role === 'player');
  if (list.length < 2) return;
  const top = [...list].sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0];
  room.leadStreak = room.leadStreak && room.leadStreak.id === top.id ? { id: top.id, n: room.leadStreak.n + 1 } : { id: top.id, n: 1 };
}
/** Reveal vote power: trailing players get one more vote and a higher per-perk cap; a runaway leader gets none. */
export function directorVoteBudget(base, perPerk, ds, id) {
  const rank = ds.rankOf?.[id];
  if (rank === undefined || ds.count < 3) return { budget: base, perPerk };
  if (id === ds.leaderId && ds.pressure >= 0.35) return { budget: 0, perPerk: 0 };
  if (rank >= Math.ceil(ds.count * 0.6)) return { budget: Math.min(7, base + 1 + (ds.pressure >= 0.5 ? 1 : 0)), perPerk: Math.min(4, perPerk + 1) };
  return { budget: base, perPerk };
}
/** A bomb aimed at a runaway leader falls faster (less time to catch it). Never under 1.6 s. */
export function directorFallSec(base, ds, targetId) {
  if (targetId !== ds.leaderId || !(ds.pressure > 0)) return base;
  return Math.max(1.6, Number((base * (1 - 0.45 * ds.pressure)).toFixed(2)));
}
/** Points a bomb hit takes from a runaway leader (never from the unstealable Clean-Knowledge total). */
export function leaderStealAmount(score, cleanTotal, ds, targetId) {
  if (targetId !== ds.leaderId || ds.pressure < 0.25) return 0;
  const stealable = Math.max(0, (score ?? 0) - (cleanTotal ?? 0));
  return Math.min(stealable, Math.round(Math.min(90, (score ?? 0) * 0.06 * (1 + ds.pressure))));
}

/** How long a bot takes to check the edge the monster is on: ~1.0s for elite (z 2.5), ~3.4s for the weakest. */
export function botEdgeCheckDelayMs(z = 0, rng = Math.random) {
  const base = 2200 - Math.max(-2.5, Math.min(2.5, z)) * 480;
  return Math.round(Math.max(900, Math.min(3600, base + (rng() - 0.5) * 800)));
}
/** Chance per server tick of an empty edge check: 0.2% for elite, up to 0.8% for the weakest. */
export function botEmptyTapChance(z = 0) {
  return Math.max(0.002, Math.min(0.008, 0.005 - Math.max(-2.5, Math.min(2.5, z)) * 0.0012));
}

/**
 * Human-like bot turns. Pure: it only decides; rooms.ts carries each intent out through the same checks a
 * human request goes through (cost, cooldowns, phase), so a bot can never do what a player could not.
 * Once per card each bot rolls a plan (when, and whether, to spin, buy a shield, buy a bomb), scaled by its
 * bell-curve z: trailing bots gamble on the slot more, strong bots shield and bomb smarter.
 * ctx: { now, elapsed, round, z, score, shieldCost, bombCost, hasShield, incoming, activePerk, perkReady, answered, canSpin }
 * Returns at most one intent per call: 'spin' | 'shield' | 'bomb' | 'perk' | null.
 */
export function planBotTurn(bot, ctx, rng = Math.random) {
  const z = Math.max(-2.5, Math.min(2.5, ctx.z ?? 0));
  if (bot.botPlanRound !== ctx.round) {
    bot.botPlanRound = ctx.round;
    // Everyone plays the slot a lot (trailing bots most). Bombs follow the table: the more a leader runs away, the more
    // the bots throw (a leader's own bots throw less).
    const pressure = ctx.pressure ?? 0;
    const spinP = Math.max(0.35, Math.min(0.9, 0.55 - z * 0.08 + (ctx.trailing ? 0.15 : 0)));
    const bombP = Math.max(0.12, Math.min(0.6, 0.28 + pressure * 0.35 - (ctx.isLeader ? 0.12 : 0)));
    bot.botSpinAt = rng() < spinP ? 1500 + Math.floor(rng() * 5000) : null;
    bot.botBombAt = rng() < bombP ? 2500 + Math.floor(rng() * 6000) : null;
    bot.botShieldP = Math.max(0.2, Math.min(0.6, 0.4 + z * 0.08));
    bot.botShieldDecided = false;
    bot.botPerkAt = null;
  }
  if (ctx.answered) return null;
  // A perk from the slot is used after a short human pause, never instantly.
  if (ctx.activePerk && ctx.perkReady) {
    if (bot.botPerkAt == null) bot.botPerkAt = ctx.elapsed + 800 + Math.floor(rng() * 1700);
    if (ctx.elapsed >= bot.botPerkAt) { bot.botPerkAt = null; return 'perk'; }
  }
  // A bomb is falling toward this bot: decide once whether to buy a shield.
  if (ctx.incoming && !ctx.hasShield && !bot.botShieldDecided) {
    bot.botShieldDecided = true;
    if (ctx.score >= ctx.shieldCost && rng() < bot.botShieldP) return 'shield';
  }
  if (bot.botSpinAt != null && ctx.elapsed >= bot.botSpinAt && ctx.canSpin) { bot.botSpinAt = null; return 'spin'; }
  if (bot.botBombAt != null && ctx.elapsed >= bot.botBombAt) {
    bot.botBombAt = null;
    // Keep enough points to stay in the game.
    if (ctx.score >= ctx.bombCost * 2) return 'bomb';
  }
  return null;
}

/**
 * Reveal votes for a bot: once per Reveal, after a short pause, spend the vote budget on 1-2 perks.
 * Returns the list of perks to add a vote to (may repeat a perk up to perPerk).
 */
export function planBotVotes(bot, { round, elapsed, budget, perPerk, perks }, rng = Math.random) {
  if (bot.botVotedRound === round || budget <= 0 || !perks.length) return [];
  if (bot.botVoteAt == null || bot.botVoteRound !== round) { bot.botVoteRound = round; bot.botVoteAt = 1200 + Math.floor(rng() * 3500); }
  if (elapsed < bot.botVoteAt) return [];
  bot.botVotedRound = round;
  const picks = [];
  const a = perks[Math.floor(rng() * perks.length)];
  const b = perks[Math.floor(rng() * perks.length)];
  const counts = {};
  for (let i = 0; i < budget; i++) {
    const perk = i % 2 === 0 || b === a ? a : b;
    if ((counts[perk] ?? 0) >= perPerk) break;
    counts[perk] = (counts[perk] ?? 0) + 1;
    picks.push(perk);
  }
  return picks;
}

/**
 * Periodically has an active bot lob a falling bomb into the global bomb lane
 * during the question clock so solo/bot matches actually have bombs raining down.
 */
export function tickBotsBombs(room, now = Date.now(), enqueueFn, rng = Math.random) {
  if (room.phase !== 'question' || room.reading || !room.baseDeadline || room.daily || room.practiceFor) return false;
  if (typeof enqueueFn !== 'function') return false;
  if (!room.nextBotBombAt) {
    // First bot bomb lands quickly (~2.5s after clock starts) so players see action right away.
    room.nextBotBombAt = now + 2200 + Math.floor(rng() * 1400);
    return false;
  }
  if (now < room.nextBotBombAt) return false;

  const bots = [...room.players.values()].filter((p) => p.isBot && p.role === 'player');
  if (bots.length === 0) return false;
  // The more a leader runs away, the more often bombs fall (down to 55 percent of the usual gap).
  const rhythm = 1 - 0.45 * directorState([...room.players.values()], room.leadStreak).pressure;

  const thrower = bots[Math.floor(rng() * bots.length)];
  const lanePct = 10 + Math.floor(rng() * 81);
  const fallSec = Number((2.2 + rng() * 1.1).toFixed(2));
  enqueueFn({
    id: `bot_bomb_${now}_${Math.floor(rng() * 1e5)}`,
    throwerId: thrower.id,
    lanePct,
    bounceCount: 0,
    fallSec,
  });
  thrower.itemsUsed = (thrower.itemsUsed ?? 0) + 1;
  // Next bomb in 3.2s – 5.2s.
  room.nextBotBombAt = now + Math.round((3200 + Math.floor(rng() * 2000)) * rhythm);
  return true;
}

/**
 * Limits for every Director lever. They must stay inside DIRECTOR_GUARDRAILS.clamps in db/telemetry-dao.ts
 * (a unit test checks it). Live values never change on their own: a tuning change is proposed, then approved by a person.
 */
export const DIRECTOR_LIMITS = Object.freeze({
  /** A lead only counts as "safe" (and levers switch on) past this many points over second place... */
  leadMarginMin: 150,
  /** ...and past this much Director pressure. A close match is never touched. */
  runawayPressure: 0.35,
  /** A leader's shield costs at most this much more (x1.6). */
  shieldTaxMax: 1.6,
  /** A bomb thrown at the leader costs at least this much of its price (30 percent off at most). */
  bombDiscountMin: 0.7,
  /** The visible bounty for landing a bomb or steal on #1, or outscoring #1 on a False Friend card. */
  bountyBase: 40,
  bountyMultMax: 2,
  /** Consecutive chaos hits taken before a seat gets a short guard. */
  chaosProtectionThreshold: 3,
  chaosGuardMs: 5000,
  /** A guarded seat's shield costs this much of its price for the rest of this card and the next. */
  chaosShieldSoftMult: 0.6,
  /** The high-stakes knowledge card pays at most x2 for a right answer. */
  knowledgeBonusMax: 2,
  /** The runaway leader's answer clock is trimmed by at most 2.5 s and never under 80 percent of the clock. */
  clockTrimMaxMs: 2500,
  clockFloorFrac: 0.8,
  /** Trailing seats whiff the slot this much less often while the leader is under pressure. */
  trailingWhiffMult: 0.75,
  /** Trailing seats' Reveal votes count this many times in the public tally while the leader is under pressure. */
  trailingVoteWeight: 2,
});

const NEUTRAL_DIRECTIVE = Object.freeze({
  mode: 'neutral', steerRelation: null, leaderId: null, leadMargin: 0, pressure: 0, leaderAggroShare: 0, tableAggroShare: 0,
  leaderBountyActive: false, bountyPts: 0, shieldTaxMult: 1, bombDiscountMult: 1, knowledgeBonusMult: 1, clockTrimMs: 0,
  trailingWhiffMult: 1, trailingVoteWeight: 1, killerTargetsLeader: false, topAccuracy: 0, chaosRatio: 0,
});

/** The two economies a seat earns from: answers and streaks (macro) vs bombs, steals and bounties (aggro). */
export function seatEconomy(p) {
  const macro = Math.max(0, Number(p?.stats?.macroPts ?? 0));
  const aggro = Math.max(0, Number(p?.stats?.aggroPts ?? 0));
  const total = macro + aggro;
  return { macro, aggro, aggroShare: total > 0 ? aggro / total : 0 };
}

/**
 * The Director's call for the next card. Pure: it reads scores, the split economies and the lead streak, and returns
 * one directive. Levers only switch on for a safe lead (pressure and a clear point margin), so a close match is left alone.
 * - anti_macro: the leader is running away on answers. Steer to False Friends, put a visible bounty on #1, tax a
 *   turtling leader's shields, make bombs at #1 cheaper, let trailing seats whiff less and vote louder, aim the Killer Bot at #1.
 * - anti_aggro: the leader (or the table) is winning on chaos. Steer to True Friends and run a high-stakes knowledge
 *   card where a right answer pays extra for everyone, so strong reading can flip the game back.
 * - neutral: the old accuracy / chaos steering only.
 */
export function evaluateDirective(players, streak = null, opts = {}) {
  const list = (players ?? []).filter((p) => p.role === 'player');
  if (!list.length || opts.daily || opts.practice) return { ...NEUTRAL_DIRECTIVE };
  const L = DIRECTOR_LIMITS;
  const ds = directorState(list, streak);
  const sorted = [...list].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const leader = sorted[0];
  const second = sorted[1];
  const rounds = Math.max(1, opts.round ?? 1);
  const topAccuracy = (leader.correct ?? 0) / rounds;
  const chaosActions = list.reduce((s, p) => s + (p.itemsUsed ?? 0) + (p.spinCount ?? 0), 0);
  const chaosRatio = chaosActions / Math.max(1, list.length * rounds);
  const leadMargin = second ? (leader.score ?? 0) - (second.score ?? 0) : 0;
  const runaway = ds.pressure >= L.runawayPressure && leadMargin >= L.leadMarginMin;
  const leaderAggroShare = seatEconomy(leader).aggroShare;
  const tot = list.reduce((a, p) => { const e = seatEconomy(p); a.m += e.macro; a.a += e.aggro; return a; }, { m: 0, a: 0 });
  const tableAggroShare = tot.m + tot.a > 0 ? tot.a / (tot.m + tot.a) : 0;

  let mode = 'neutral';
  // The leader plays aggro when a third of its points came from chaos, or when it plays chaos on most cards.
  const leaderChaosRate = ((leader.itemsUsed ?? 0) + (leader.spinCount ?? 0)) / rounds;
  if (runaway) mode = leaderAggroShare >= 0.35 || leaderChaosRate > 0.7 ? 'anti_aggro' : 'anti_macro';
  else if (chaosRatio > 0.7 && tableAggroShare >= 0.25) mode = 'anti_aggro';

  const d = { ...NEUTRAL_DIRECTIVE, mode, leaderId: leader.id, leadMargin, pressure: ds.pressure, leaderAggroShare: Number(leaderAggroShare.toFixed(3)), tableAggroShare: Number(tableAggroShare.toFixed(3)), topAccuracy, chaosRatio };
  d.steerRelation = mode === 'anti_macro' ? 'false' : mode === 'anti_aggro' ? 'true' : topAccuracy > 0.7 ? 'false' : chaosRatio > 0.7 ? 'true' : null;
  if (runaway) {
    const turtle = Number(leader.stats?.shields ?? 0) >= 2;
    d.shieldTaxMult = Number(Math.min(L.shieldTaxMax, 1 + (turtle ? 0.6 : 0.3) * ds.pressure).toFixed(3));
    d.clockTrimMs = Math.min(L.clockTrimMaxMs, Math.round(2500 * ds.pressure));
  }
  if (mode === 'anti_macro') {
    d.leaderBountyActive = true;
    d.bountyPts = Math.round(L.bountyBase * Math.min(L.bountyMultMax, 1 + ds.pressure));
    d.bombDiscountMult = Number(Math.max(L.bombDiscountMin, 1 - 0.3 * ds.pressure).toFixed(3));
    d.trailingWhiffMult = L.trailingWhiffMult;
    d.trailingVoteWeight = L.trailingVoteWeight;
    d.killerTargetsLeader = true;
  }
  if (mode === 'anti_aggro') d.knowledgeBonusMult = runaway && ds.pressure >= 0.5 ? L.knowledgeBonusMax : 1.5;
  return d;
}

/** Is this seat "trailing" for the Director (bottom 40 percent of the table, same rule as the vote budget)? */
export function isTrailingSeat(players, id) {
  const ds = directorState(players);
  const rank = ds.rankOf?.[id];
  return rank !== undefined && ds.count >= 3 && rank >= Math.ceil(ds.count * 0.6);
}

/**
 * A chaos hit (bomb, steal, time steal, cursor hex) landed on `victim`. Counts it for telemetry, and after
 * DIRECTOR_LIMITS.chaosProtectionThreshold hits on consecutive cards gives the victim a short guard, a softer shield
 * and more Disarm / Peek in their own slot pool. Returns true when the guard switches on. Same rule for every seat.
 */
export function noteChaosHit(victim, attacker, round, now = Date.now()) {
  const L = DIRECTOR_LIMITS;
  victim.stats = victim.stats ?? {};
  victim.stats.hitsTaken = (victim.stats.hitsTaken ?? 0) + 1;
  victim.stats.hitStreak = (victim.stats.hitStreak ?? 0) + 1;
  victim.stats.lastHitRound = round;
  if (attacker && attacker !== victim) { attacker.stats = attacker.stats ?? {}; attacker.stats.hitsLanded = (attacker.stats.hitsLanded ?? 0) + 1; }
  if (victim.stats.hitStreak < L.chaosProtectionThreshold) return false;
  victim.stats.hitStreak = 0;
  victim.chaosGuardUntil = now + L.chaosGuardMs;
  victim.softShieldUntilRound = round + 1;
  victim.scoutBoostUntilRound = round + 1;
  return true;
}
/** After each card: a seat that took no chaos hit on it starts its consecutive count again. */
export function settleChaosStreaks(players, round) {
  for (const p of players) if (p.stats && p.stats.lastHitRound !== round) p.stats.hitStreak = 0;
}
/** Is this seat inside its brief guard right now? */
export function chaosGuarded(p, now = Date.now()) {
  return !!p && Number(p.chaosGuardUntil ?? 0) > now;
}

/**
 * AI Game Director: reads the table after each card, stores the directive on the room (room.director, used by the
 * shop, the clock, the slot, the bombs and the Reveal votes) and steers the next unplayed card.
 */
export function evaluateGameDirector(room, pool = [], rng = Math.random) {
  const players = [...room.players.values()].filter((p) => p.role === 'player');
  if (!players.length) { room.director = { ...NEUTRAL_DIRECTIVE }; return room.director; }
  const d = evaluateDirective(players, room.leadStreak, { round: room.round ?? 1, daily: !!(room.daily || room.isDaily), practice: !!room.practiceFor });
  room.director = d;

  // Steer next unplayed queue slot if pool is available
  const nextRound = (room.round ?? 0) + 1;
  // An empty slot, or a random lexicon card (drawn: true) of the wrong kind, can be steered; a featured community card cannot.
  const slot = room.queue?.[String(nextRound)];
  if (d.steerRelation && pool.length > 0 && (!slot || (slot.drawn && slot.relation !== d.steerRelation))) {
    const seen = new Set(room.seenIds ?? []);
    const queued = new Set(Object.values(room.queue ?? {}).map((w) => w.id));
    const candidates = pool.filter((w) => !seen.has(w.id) && !queued.has(w.id) && w.relation === d.steerRelation);
    if (candidates.length > 0) {
      room.queue = room.queue ?? {};
      room.queue[String(nextRound)] = candidates[Math.floor(rng() * candidates.length)];
    }
  }
  // anti_macro: the Killer Bot turns on the runaway leader (it still takes its usual share, at the next Reveal).
  if (d.killerTargetsLeader && room.killer?.active && d.leaderId) room.killer.huntedId = d.leaderId;

  return d;
}
