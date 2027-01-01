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
 * AI Game Director:
 * - Steers upcoming cards toward 'false' / Recall when top accuracy > 70%
 * - Steers upcoming cards toward 'true' friends when chaos points > 70%
 * - Checks 3-whiff pity guarantee for trailing players
 */
export function evaluateGameDirector(room, pool = [], rng = Math.random) {
  const players = [...room.players.values()].filter((p) => p.role === 'player');
  if (!players.length) return { steerRelation: null };

  const sorted = [...players].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const leader = sorted[0];
  const second = sorted[1];
  const roundsPlayed = Math.max(1, room.round ?? 1);

  const topAccuracy = leader ? (leader.correct ?? 0) / roundsPlayed : 0;
  const totalChaosActions = players.reduce(
    (sum, p) => sum + (p.itemsUsed ?? 0) + (p.spinCount ?? 0),
    0,
  );
  const chaosRatio = totalChaosActions / Math.max(1, players.length * roundsPlayed);

  let steerRelation = null;
  if (topAccuracy > 0.7) {
    steerRelation = 'false'; // Steer toward False Friends / Recall traps
  } else if (chaosRatio > 0.7) {
    steerRelation = 'true'; // Steer toward True Friends to stabilize
  }

  // Steer next unplayed queue slot if pool is available
  const nextRound = (room.round ?? 0) + 1;
  if (steerRelation && pool.length > 0 && !room.queue?.[String(nextRound)]) {
    const seen = new Set(room.seenIds ?? []);
    const candidates = pool.filter((w) => !seen.has(w.id) && w.relation === steerRelation);
    if (candidates.length > 0) {
      room.queue = room.queue ?? {};
      room.queue[String(nextRound)] = candidates[Math.floor(rng() * candidates.length)];
    }
  }

  return { steerRelation, topAccuracy, chaosRatio };
}
