import { test } from '@playwright/test';

/**
 * Pass 6 end-to-end checks that cannot run yet.
 *
 * The old versions of these tests mocked an API shape the app no longer uses and clicked controls that no longer
 * exist, so they could not pass (one also had an invalid regular expression at line 394, /+155/, which stopped
 * the whole file from loading; it is /\+155/ now). The two that the Stage 1 screen covers moved to
 * table-states.spec.ts (Auto-Vow HOLD, Recall tiles). The rest are listed here so they are not forgotten:
 * - Horror Mode (hatches, lantern, blackout, Reveal pause) was rebuilt in Stage 4; its tests are horror.spec.ts and horror.real.spec.ts.
 * - The Final screen ledger and the host tone need a full ten-card game on the real server.
 */
test.describe('Pass 6 (waiting for their stage)', () => {
  test.fixme('Final screen: turn-by-turn financial ledger expands, host tone persists (needs a full real game)', async () => {});
  test.fixme('Voice host modulation (needs the spoken host to be checked on a real device)', async () => {});
});