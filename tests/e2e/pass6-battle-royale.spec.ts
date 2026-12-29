import { test } from '@playwright/test';
/**
 * Pass 6 end-to-end checks that are not run, and why (audited).
 *
 * - Voice host modulation: was a placeholder. It is covered now by tests/host.test.ts (horror prosody ranges,
 *   DJ callouts, the card line) and tests/e2e/host.real.spec.ts (what the host says on the real server, read
 *   from window.__tandemSpoken, and the "Read card aloud" switch). The placeholder was removed.
 * - Final screen ledger: the ledger's DATA is covered by tests/killer.test.ts (Killer Bot entries) and
 *   tests/pass6-full-match-sim.test.mjs (a full simulated match). Only the expandable accordion on the Final
 *   screen (MatchLedgerAccordion in src/client/routes/room.$code.tsx) is not checked in a browser: reaching
 *   the Final screen needs a full ten-card game on the real server (about five minutes per run), which is too
 *   slow for the suite. It stays skipped until there is a fast way to reach the Final screen (for example a
 *   test harness page for the Final screen).
 */
test.describe('Pass 6 (not run: see the note above)', () => {
  test.fixme('Final screen: the turn-by-turn ledger accordion expands (needs a full ten-card real game)', async () => {});
});
