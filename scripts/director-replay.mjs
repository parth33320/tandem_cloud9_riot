#!/usr/bin/env node
// Layer 10 Offline Replay Harness CLI:
// Usage: node scripts/director-replay.mjs --bomb 50 --whiff 0.55 --cap 3.5 --matches 500
import { runOfflineReplaySim } from '../src/server/director-replay.js';

const args = process.argv.slice(2);
const readArg = (flag, fallback) => {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  const val = Number(args[idx + 1]);
  return Number.isFinite(val) ? val : fallback;
};

const matches = readArg('--matches', 500);
const seed = readArg('--seed', 1337);
const bombCost = readArg('--bomb', 40);
const whiff = readArg('--whiff', 0.55);
const cap = readArg('--cap', 3.5);

const baseline = runOfflineReplaySim({ matches, seed });
const candidate = runOfflineReplaySim({
  matches,
  seed,
  params: {
    bomb_cost: bombCost,
    outlier_strong_whiff_rate: whiff,
    max_global_tier_multiplier: cap,
  },
});

console.log(JSON.stringify({
  baseline,
  candidate,
  delta: {
    comeback_rate: Number((candidate.comeback_rate_500_behind_card10 - baseline.comeback_rate_500_behind_card10).toFixed(4)),
    bomb_buyer_win_rate: Number((candidate.bomb_buyer_win_rate - baseline.bomb_buyer_win_rate).toFixed(4)),
    avg_final_spread: candidate.avg_final_spread - baseline.avg_final_spread,
  },
}, null, 2));
