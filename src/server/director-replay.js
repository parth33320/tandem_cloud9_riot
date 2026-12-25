// Layer 10 Offline Replay Harness: runs deterministic simulated bot matches (~500 default)
// to evaluate a SINGLE proposed tuning parameter before human approval (Layer 8).
import {
  computeLobbyBellCurve,
  computeV2CardScore,
  getScaledShopPrice,
  resolveMicroScoreSteal,
  OUTLIER_STRONG_WHIFF_RATE,
  MAX_GLOBAL_TIER_MULTIPLIER,
  ITEM_COST,
} from './room-logic.js';

/** Seeded PRNG (mulberry32) so replay evaluations are 100% reproducible. */
function makeRng(seed = 42) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pure simulation of N 10-card Tandem Battle Royale matches using proposed offline params.
 * Supported params (never modified mid-match):
 * - bomb_cost (default ITEM_COST.bomb = 40)
 * - outlier_strong_whiff_rate (default 0.55)
 * - max_global_tier_multiplier (default 3.5)
 */
export function runOfflineReplaySim({
  matches = 500,
  playerCount = 8,
  seed = 1337,
  params = {},
} = {}) {
  const bombCost = Number(params.bomb_cost ?? ITEM_COST.bomb);
  const strongWhiff = Number(params.outlier_strong_whiff_rate ?? OUTLIER_STRONG_WHIFF_RATE);
  const maxTierCap = Number(params.max_global_tier_multiplier ?? MAX_GLOBAL_TIER_MULTIPLIER);
  const rng = makeRng(seed);

  let eligibleComebackMatches = 0;
  let comebackWins = 0;
  let bombBuyerAppearances = 0;
  let bombBuyerWins = 0;
  let totalSpreadSum = 0;
  let sandbagViolationCount = 0;

  for (let m = 0; m < matches; m++) {
    const players = Array.from({ length: playerCount }, (_, idx) => {
      const skill = 0.35 + (idx / Math.max(1, playerCount - 1)) * 0.5;
      return {
        id: `sim_${idx}`,
        score: 0,
        streak: 0,
        skill,
        mult: 1.0,
        cleanKnowledgeTotal: 0,
        bombsBought: 0,
        choice: null,
        hasHorrorVow: idx % 5 === 0,
      };
    });

    let card10Snapshot = null;

    for (let card = 1; card <= 10; card++) {
      const bc = computeLobbyBellCurve(players);
      const isRecall = card === 5 || card === 7 || card === 9;
      const isCard10 = card === 10;

      if (isCard10) {
        card10Snapshot = players.map((p) => ({ id: p.id, score: p.score }));
      }

      // Slot spin phase (Cards 1-9)
      if (!isCard10) {
        for (const p of players) {
          const tierInfo = bc.byId[p.id];
          const effectiveWhiff = tierInfo.tier === 'OUTLIER_STRONG' ? strongWhiff : tierInfo.whiffRate;
          if (rng() < effectiveWhiff) continue;

          // Decide whether to buy a bomb (trailing players & aggressive players)
          const scaledBombPrice = getScaledShopPrice(bombCost, tierInfo);
          if (p.score >= scaledBombPrice && rng() < 0.18) {
            p.score -= scaledBombPrice;
            p.bombsBought += 1;
          }

          // Simplified multiplier / steal spin
          const effectiveCap = Math.min(maxTierCap, tierInfo.maxTierMultiplier);
          if (rng() < 0.5 && p.mult < effectiveCap) {
            p.mult = Math.min(effectiveCap, p.mult + (effectiveCap - p.mult) * 0.35);
          } else if (rng() < 0.35) {
            const s = resolveMicroScoreSteal({ players, thiefId: p.id, bellCurve: bc });
            if (s.victimId && s.stolen > 0) {
              const v = players.find((x) => x.id === s.victimId);
              if (v) {
                v.score -= s.stolen;
                p.score += s.stolen;
              }
            }
          }
        }
      }

      // Answer phase
      for (const p of players) {
        const right = rng() < p.skill;
        if (p.mult > maxTierCap + 1e-6) sandbagViolationCount += 1;
        if (right) {
          p.streak += 1;
          const bonus = Math.min(60, Math.max(0, (p.streak - 1) * 20));
          const scored = computeV2CardScore({
            baseAndCluePoints: 100,
            streakBonus: bonus,
            isCard10,
            liveTierMultiplier: Math.min(maxTierCap, p.mult),
            speedMult: 1.0 + 0.15 * rng(),
            hasHorrorVow: p.hasHorrorVow,
            isRecallCard: isRecall,
            hasVow2Active: isRecall && p.skill > 0.65 && rng() < 0.4,
            answeredRight: true,
          });
          p.score += scored.roundPoints;
          p.cleanKnowledgeTotal += scored.cleanBonus;
        } else {
          p.streak = 0;
        }
        p.mult = 1.0;
      }
    }

    const sorted = [...players].sort((a, b) => b.score - a.score);
    const winner = sorted[0];
    totalSpreadSum += sorted[0].score - sorted[sorted.length - 1].score;

    if (card10Snapshot) {
      const leaderC10 = Math.max(...card10Snapshot.map((x) => x.score));
      const behind500 = card10Snapshot.filter((x) => leaderC10 - x.score >= 500);
      if (behind500.length > 0) {
        eligibleComebackMatches += 1;
        if (behind500.some((x) => x.id === winner.id)) comebackWins += 1;
      }
    }

    for (const p of players) {
      if (p.bombsBought > 0) {
        bombBuyerAppearances += 1;
        if (p.id === winner.id) bombBuyerWins += 1;
      }
    }
  }

  const round4 = (n) => Number(n.toFixed(4));
  return {
    matches,
    seed,
    params: {
      bomb_cost: bombCost,
      outlier_strong_whiff_rate: strongWhiff,
      max_global_tier_multiplier: maxTierCap,
    },
    comeback_rate_500_behind_card10:
      eligibleComebackMatches > 0 ? round4(comebackWins / eligibleComebackMatches) : 0,
    bomb_buyer_win_rate:
      bombBuyerAppearances > 0 ? round4(bombBuyerWins / bombBuyerAppearances) : 0,
    avg_final_spread: Math.round(totalSpreadSum / matches),
    sandbag_violations: sandbagViolationCount,
  };
}
