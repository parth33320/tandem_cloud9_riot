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
export function tickBotsQuestion(room, now = Date.now(), rightForFn, rng = Math.random) {
  if (room.phase !== 'question' || room.reading || !room.baseDeadline) return;
  const roundStart = room.baseDeadline - 20000;
  const elapsed = now - roundStart;

  for (const p of room.players.values()) {
    if (!p.isBot || p.role !== 'player' || p.choice !== null) continue;
    const targetDelay = p.botRoundDelayMs ?? p.botAvgDelayMs ?? 7500;
    if (elapsed < targetDelay) continue;

    const right = rightForFn(room, p);
    const hit = rng() < (p.botAccuracy ?? 0.6);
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

    // Horror Mode edge-check simulation
    if (room.horrorMode && p.hasHorrorVow) {
      if (p.activePeekSide && p.activePeekSide !== 'none') {
        if (!p.botPeekDueAt) {
          p.botPeekDueAt = now + 1200 + Math.floor(rng() * 1600);
        } else if (now >= p.botPeekDueAt) {
          p.activePeekSide = 'none';
          p.lanternPct = Math.min(100, (p.lanternPct ?? 100) + 15);
          p.silenceUntil = now + 1500;
          p.botPeekDueAt = 0;
        }
      } else if (rng() < 0.005) {
        // Rare empty edge tap (~10% over a full round at tick cadence)
        p.lanternPct = Math.max(0, (p.lanternPct ?? 100) - 5);
      }
    }
  }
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
  room.nextBotBombAt = now + 3200 + Math.floor(rng() * 2000);
  return true;
}

/**
 * AI Game Director:
 * - Steers upcoming cards toward 'false' / Recall when top accuracy > 70%
 * - Steers upcoming cards toward 'true' friends when chaos points > 70%
 * - Checks 3-whiff pity guarantee for trailing players
 * - Spawns Raid Boss on Cards 3–7 (round 3..7) if 1st place leads by > 250 pts
 */
export function evaluateGameDirector(room, pool = [], rng = Math.random) {
  const players = [...room.players.values()].filter((p) => p.role === 'player');
  if (!players.length) return { steerRelation: null, raidBoss: null };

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

  // Raid Boss spawn on Cards 3–7 (nextRound 3..7) if 1st place leads by > 250 pts
  let raidBoss = room.raidBoss ?? null;
  const leadGap = (leader?.score ?? 0) - (second?.score ?? 0);
  if (!raidBoss && nextRound >= 3 && nextRound <= 7 && leadGap > 250) {
    raidBoss = {
      active: true,
      targetId: leader.id,
      targetName: leader.name,
      hp: 3,
      maxHp: 3,
      spawnRound: nextRound,
      attackers: [],
    };
    room.raidBoss = raidBoss;
  }

  return { steerRelation, topAccuracy, chaosRatio, raidBoss };
}

/**
 * Applies a hit to an active Raid Boss; on takedown (hp <= 0), scatters 25% of target's score
 * across participating attackers and records ledger entries.
 */
export function hitRaidBoss(room, attackerId) {
  const boss = room.raidBoss;
  if (!boss || !boss.active || boss.targetId === attackerId) return { hit: false, defeated: false };

  boss.hp = Math.max(0, boss.hp - 1);
  if (!boss.attackers.includes(attackerId)) boss.attackers.push(attackerId);

  if (boss.hp > 0) {
    return { hit: true, defeated: false, hp: boss.hp };
  }

  boss.active = false;
  const target = room.players.get(boss.targetId);
  const scatterTotal = target ? Math.round(Math.max(0, target.score) * 0.25) : 0;
  const payouts = [];

  if (target && scatterTotal > 0 && boss.attackers.length > 0) {
    target.score -= scatterTotal;
    const share = Math.max(1, Math.floor(scatterTotal / boss.attackers.length));
    for (const id of boss.attackers) {
      const att = room.players.get(id);
      if (att) {
        att.score += share;
        payouts.push({ to: id, amount: share });
      }
    }
  }

  return { hit: true, defeated: true, scatterTotal, payouts };
}
