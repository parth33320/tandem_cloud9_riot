/**
 * Private Fairness Report CLI script.
 *
 * Reads DATABASE_URL from process.env only — never hardcodes credentials.
 * Strictly read-only: calls getFairnessReport + listPendingExperiments.
 * Never modifies any game setting or database row.
 * Not exposed as a public web route.
 *
 * Usage: DATABASE_URL=postgres://... npx tsx scripts/fairness-report.ts
 */

import { getFairnessReport, listPendingExperiments } from '../src/server/db/telemetry-dao.js';

const WINDOW = 200;

function padRight(str: string, len: number): string {
  return str + ' '.repeat(Math.max(0, len - str.length));
}

function fmtPct(n: number): string {
  return (n * 100).toFixed(1) + '%';
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('ERROR: DATABASE_URL is not set. Run: DATABASE_URL=postgres://... npx tsx scripts/fairness-report.ts');
    process.exit(1);
  }

  const metrics = await getFairnessReport(WINDOW);
  const pending = await listPendingExperiments();

  console.log('\n╔════════════════════════════════════════════════════════════════════════════╗');
  console.log('║                    TANDEM FAIRNESS REPORT (read-only)                      ║');
  console.log('╠════════════════════════════════════════════════════════════════════════════╣');
  console.log(`║  Window: last ${padRight(String(WINDOW), 6)} live matches                                    ║`);
  console.log('╠════════════════════════════════════════════════════════════════════════════╣');
  console.log(`║  Total matches:                ${padRight(String(metrics.total_matches), 42)}║`);
  console.log(`║  Comeback rate (500 behind C10): ${padRight(fmtPct(metrics.comeback_rate_500_behind_card10), 35)}║`);
  console.log(`║  Bomb buyer win rate:          ${padRight(fmtPct(metrics.bomb_buyer_win_rate), 39)}║`);
  console.log(`║  Mid-game quit rate:           ${padRight(fmtPct(metrics.mid_game_quit_rate), 39)}║`);
  console.log(`║  Quits after time steal:       ${padRight(String(metrics.quits_after_time_steal), 42)}║`);
  console.log(`║  Quits after ink bomb:         ${padRight(String(metrics.quits_after_ink_bomb), 42)}║`);
  console.log('╠════════════════════════════════════════════════════════════════════════════╣');
  console.log(`║  Pending director experiments: ${padRight(String(pending.length), 38)}║`);
  for (const exp of pending) {
    console.log(`║    #${exp.id}  ${padRight(exp.param_name, 24)} ${padRight(String(exp.old_value), 16)} → ${padRight(String(exp.proposed_value), 16)} ${exp.status}║`);
    if (exp.reason) console.log(`║      ${padRight(exp.reason, 74)}║`);
  }
  if (pending.length === 0) {
    console.log('║    (none)                                                                        ║');
  }
  console.log('╚════════════════════════════════════════════════════════════════════════════╝\n');
}

main().catch((err) => {
  console.error('FATAL:', err.message);
  process.exit(1);
});
