# DESIGN.md — Tandem Battle Royale Living Design Doc

> **Audit Baseline:** `tandem_cloud9_riot-main (2).zip` (inspected read-only; no files modified)\
> **App Name / Version:** `playtandem` (`package.json`, Node `>=22.12.0`, Hono + React 19 + Vite 8 + Neon Serverless Postgres + Devvit 0.15.4)\
> **Purpose:** Single source of truth comparing finalized Tandem Battle Royale design decisions against the live repository. Drop this file at the repo root as `DESIGN.md`.

---

## 1. Architecture & Verified File Map

The repository contains two codebases:

1. **Primary App (`src/`, `sql/`, `scripts/`, `data/`, `tests/`)** — Hono server + React 19 / TanStack Router client with Devvit compatibility shim (`src/server/devvit-shim.ts`), Neon Postgres DAOs, deterministic rules engine, and Playwright E2E suite.
2. **Legacy / Companion Web Stack (`web/`)** — Separate standalone `web/client/` and `web/server/` directory (including `web/server/speech.js` & `speech-policy.js`), not wired to the root `package.json` scripts.

```text
tandem_cloud9_riot-main/
├── data/
│   └── hints-seed.json                  # 20 seeded zh-ja word hints (needs expansion to full pool)
├── sql/
│   ├── 001_hints.sql                    # Neon Postgres word_hints schema + index
│   └── 002_director_telemetry.sql       # Neon Postgres match_logs & director_experiments tables
├── scripts/
│   ├── director-replay.mjs              # CLI wrapper for Layer 10 offline replay sim (39 lines)
│   ├── enrich-hints.ts                  # Offline Gemini enrichment script (124 lines)
│   └── seed-hints.ts                    # Upserts hints-seed.json into Neon (17 lines)
├── src/
│   ├── server/
│   │   ├── room-logic.js                # Pure rules engine: Phase 1 + Pass 3–6 + v2 invariants (1,495 lines)
│   │   ├── rooms.ts                     # Hono API routes, state machine, heartbeat, DAO hooks (1,942 lines)
│   │   ├── ai.ts                        # POST /hint (DB cache + fallback), POST /generate (rate-limited) (109 lines)
│   │   ├── daily.ts                     # DAILY_CARDS = 5 challenge & streak leaderboard
│   │   ├── bot-ai.js                    # Bot decision ticks (vows, horror, recall decisions)
│   │   ├── director-replay.js           # Deterministic mulberry32 offline sim (~500 matches) (172 lines)
│   │   ├── index.ts                     # Server entrypoint (single keepAlive setInterval at line 185)
│   │   ├── api.ts                       # Route mounting (241 lines)
│   │   └── db/
│   │       ├── hints-dao.ts             # HintCache + InMemoryHintCache + Neon CRUD + warmup (230 lines)
│   │       └── telemetry-dao.ts         # recordMatchLog, getFairnessReport, compareRulesVersions, clamps (533 lines)
│   └── client/
│       ├── lib/
│       │   ├── room.ts                  # Shared constants, TypeScript types, useRoom hook (509 lines)
│       │   ├── host.ts                  # Web Speech host, SPICY_EN, CLEAN_OUTRO_REMATCH, prosody (347 lines)
│       │   ├── hints.ts                 # Client hint cost constants (36 lines)
│       │   └── settings.tsx             # Settings type & defaults including hostTone: "clean" | "spicy"
│       ├── components/
│       │   └── SettingsSheet.tsx        # Clean / Spicy host tone UI toggle (lines 78–79)
│       ├── utils/
│       │   └── soundEffects.js          # Web Audio API synth: playDeadAirStatic, playHorrorHatchCue (217 lines)
│       └── routes/
│           └── room.$code.tsx           # Main table UI: HorrorModeLayer, InkSplat, NextBar, Slots (2,012 lines)
├── tests/
│   ├── phase1-room-logic.test.mjs       # Unit tests: Recall, Reveal, Perks, Ink
│   ├── hints-dao.test.mjs               # Unit tests: InMemoryHintCache, batch, fallback
│   ├── telemetry-dao.test.ts            # Unit tests: fairness report, clamps, rollback (TS — check runner)
│   ├── director-layers.test.mjs         # Unit tests: director replay sim & guardrails
│   ├── pass3-bell-curve.test.mjs        # Unit tests: Z-score tiers & spreadFactor
│   ├── pass4-slot-economy.test.mjs      # Unit tests: cascade steals, shorts, margin debt
│   ├── pass5-bombs-paddle.test.mjs      # Unit tests: MAX_ACTIVE_BOMBS FIFO & paddle parry
│   ├── pass6-full-match-sim.test.mjs    # Full 10-card match simulation
│   ├── pass6-vows-perks.test.mjs        # Unit tests: Auto-Vows, Horror, Overclock, Perks
│   ├── v2-gdd-invariants.test.mjs       # Unit tests: anti-sandbagging & cleanKnowledgeTotal
│   └── e2e/
│       ├── phase1-rules.spec.ts         # Playwright E2E for Phase 1 rules
│       └── pass6-battle-royale.spec.ts  # Playwright E2E for Battle Royale mechanics
└── playwright.config.ts                 # Chromium desktop, baseURL http://localhost:3000
```

---

## 2. Live Implementation Status Matrix

Status legend: **Built** (implemented & wired end-to-end) · **Partial** (core logic or schema exists, UI/wiring incomplete) · **Missing** (not present in codebase)

| \# | Area / Feature | Status | Verified Files, Constants & Line Refs | Notes / Gap |
| --- | --- | --- | --- | --- |
| 1 | **10 cards live / 5 daily, 20s base clock** | **Built** | `src/server/rooms.ts:64` (`TOTAL = 10`), `src/client/lib/room.ts:10,13` (`ROUND_SECONDS = 20`, `TOTAL_ROUNDS = 10`), `src/server/room-logic.js:522` (`ROUND_MS = 20000`), `src/server/daily.ts:23` (`DAILY_CARDS = 5`) | Consistent across client & server. |
| 1 | **Optional 15s two-beat Reveal timer** | **Built** | `src/server/room-logic.js:86,123–142` (`REVEAL_TIMED_MS = 15000`, `createRevealState`, `shouldAdvanceReveal`), `src/client/lib/room.ts:483–485` (`REVEAL_BEAT1_SECONDS = 5`, `REVEAL_BEAT2_SECONDS = 10`), `src/client/routes/room.$code.tsx:943–945,1010` | Beat 1 (0–5s) hides action bar; Beat 2 (5–15s) shows Lock-On & Team Up selects. |
| 1 | **Deadline + heartbeat (no server timers)** | **Built** | `src/server/rooms.ts:634,738,1302` (`POST /:code/ping`, deadline comparison against `Date.now()`). Zero `setTimeout`/`setInterval` in `rooms.ts` (`src/server/index.ts:185` has only a process `keepAlive` interval). | Clean serverless-safe design. |
| 1 | **Host-advance fallback** | **Built** | `src/server/room-logic.js:48` (`canAdvance`), `src/server/rooms.ts:1339` (`POST /:code/next`) | Casual rooms advance manually when `timedReveal` is off. |
| 1 | **Sticky Lock-On & Team Up flags** | **Built** | `src/server/rooms.ts:235,294,1532` (`POST /:code/reveal-action`), `src/client/lib/room.ts:108–111,395`, `src/client/routes/room.$code.tsx:1012,1017` | Persists across rounds; reset on rematch (`rooms.ts:1431`). |
| 2 | **Recall cards (3 non-adjacent in Cards 4–9)** | **Built** | `src/server/room-logic.js:87–89,105–118` (`generateRecallIndices` picks from `[3,5,7]`, `[3,5,8]`, `[3,6,8]`, `[4,6,8]`), `src/server/rooms.ts:1231,1431` | Never selects Cards 1–3 (`0..2`) or Card 10 (`9`). |
| 2 | **Disable Lucky Break & lifelines on Recall** | **Built** | `src/server/room-logic.js:247` (`resolveLuckyBreak`), `src/server/rooms.ts:1362,1409–1412` | Blocks lifelines and Lucky Break during Recall cards. |
| 2 | **Recall Character Assembly & fill-in-the-blank UI** | **Partial** | **Server/logic built:** `src/server/room-logic.js:1215` (`buildRecallAssembly`), `src/server/rooms.ts:1846,1891,1904–1921` (`applyRecallPromptIfNeeded`). **Type declared:** `src/client/lib/room.ts:140`. **UI missing:** zero references to `recallAssembly` or `fillBlankPrompt` in `src/client/routes/room.$code.tsx`. | **High-impact gap:** players never see the Character Assembly tile picker or fill-in-the-blank prompt UI in `room.$code.tsx`. |
| 3 | **4s Ink Bomb (`pointer-events-none`, no lockout)** | **Built** | `src/server/room-logic.js:23,90,979` (`INK_MS = 4000`, `INK_DURATION_MS = 4000`), `src/client/lib/room.ts:491`, `src/client/routes/room.$code.tsx:1243–1265` (`InkSplat` uses `pointer-events-none`) | Click-through visual splatter only; zero button lockout. |
| 3 | **Shield block + bounce-back** | **Built** | `src/server/room-logic.js:30–32` (`canShield`, `bombHits`), `src/server/rooms.ts:1456–1496`, `src/client/routes/room.$code.tsx:1261` | Shield bounces bomb back to thrower if thrower hasn't locked in yet. |
| 4 | **Core IP-safe Slot Perks (Phase 1)** | **Built** | `src/server/room-logic.js:92–97,151–260` (`DISARM`, `MIND_PEEK`, `BODY_DOUBLE` capped at `effectiveN = Math.min(3, matchingCount)` → 66.7% dodge + decoy fizzle, `LUCKY_BREAK`), `src/server/rooms.ts:1550,1586` | Clean, IP-safe, deterministic math (no rigged RNG). |
| 4 | **Extended Perks (Mood Flip, Parallel Future, Bookmark, Swap, Time Skip)** | **Built (Server/Logic)** | `src/server/room-logic.js:1059–1069` (`ALL_PERKS`), `1100` (`interceptWithMoodFlip`), `1110` (`resolveSwapPerk`), `1199` (`resolveTimeSkip`, Card 10 refunds +120 pts & `rematchCredit = true`). Zero `King Crimson` references anywhere in `src/`. | `room-logic.js` also contains `SPIN_ALL`, `RANDOM_SPIN_FATE`, and `PREDATORY_LENDER`. Note: verify UI parity for `BOOKMARK` / `PARALLEL_FUTURE` preview badge. |
| 4 | **Z-score bell curve, Overtime, Overclock, Level 2 Immunity / Let It Hit, Auto-Vows** | **Built (Exceeds Baseline)** | `src/server/room-logic.js:264–426` (`computeLobbyBellCurve`, `MAX_GLOBAL_TIER_MULTIPLIER = 3.5`, `OUTLIER_STRONG_WHIFF_RATE = 0.55`), `439` (0 speed bonus in stolen overtime), `523` (`MAX_OVERTIME_MS = 10000`), `1072–1097` (`createAutoVow`, `resolveAutoVow`), `1266–1287` (`stepOverclockHeat`, `shouldPromptLetItHit`), `1470` (`triggerStage2Breakdown`). | All present and wired in `rooms.ts` (`1709 /overclock`, `1744 /vow2`, `1756 /vow3`, `1796 /immunity/toggle`, `1807 /immunity/let-it-hit`). |
| 5 | **Minimalist Horror Mode (Evil Dead hatches + Alien focus + Amnesia edge hold)** | **Built** | `src/client/routes/room.$code.tsx:141–335` (`HorrorModeLayer`: left/right `onPointerDown`/`onPointerUp` hatch peeks, `duration-200` slide/whip transform, no A/D keyboard-only binds, center card stays readable), `src/server/rooms.ts:1667` (`POST /:code/horror-peek`) | 0 extra buttons; pauses cleanly on Reveal (`isReveal`). |
| 5 | **Stereo-panned Web Audio + mono fallback + dead-air static** | **Built (Cue) / Partial (Static)** | `src/client/utils/soundEffects.js:154` (`playDeadAirStatic`), `177–217` (`playHorrorHatchCue` with `createStereoPanner()` at `±0.85`, falls back to `a.destination`). `room.$code.tsx:167,174` calls `playHorrorHatchCue`. | `playDeadAirStatic` is imported at `host.ts:2` but **never called** in `host.ts` or `room.$code.tsx`. |
| 5 | **Lantern % & Blackout rules** | **Built** | `src/server/room-logic.js:1235–1263` (`updateHorrorLantern`: -5% wrong peek, +15% catch, `<25%` green tint, `0%` blackout, paused on Reveal), `1367–1467` (`applyHorrorEvent`: resets to `LANTERN_BLACKOUT_RESET = 30` after jumpscare), `src/client/routes/room.$code.tsx:149–162,319–332` | Green tint triggers below 25%; `0%` triggers blackout + jumpscare. |
| 6 | **Voice Host (Clean/Spicy toggle, final-5s pacing, Blind Round whisper, bluffs, Card 10 outro)** | **Partial (Disconnected)** | **Built primitives:** `src/client/components/SettingsSheet.tsx:78–79` (`hostTone` toggle), `src/client/lib/host.ts:127–138` (`SPICY_EN`, `CLEAN_OUTRO_REMATCH`), `140–154` (`computeUtteranceProsody`: final-5s `rate: 1.18`, Blind Round 8–10 `volume: 0.45, pitch: 0.92`). **Broken wiring:** `host.ts:320,339` `speak()` omits `delivery?: SpeakDelivery` and never passes it to `sayIn()`; `room.$code.tsx:432` calls `speak()` without `s.hostTone`, `secondsLeft`, `round`, or `isBluff`. | **Top client bug:** prosody, Spicy lines, dead-air static, bluff line, and Card 10 outro are defined but dead-wired at the call site. |
| 6 | **Cached TTS stingers** | **Missing** | `src/client/lib/host.ts:7` (`EDGE_TTS_ENABLED = false`); no pre-rendered audio stinger cache in `src/client/` or `public/`. | Relies on browser `SpeechSynthesis` + synthesized Web Audio tones. |
| 7 | **Deterministic Hints (Neon `word_hints` + Map cache + batch + warmup + fallback)** | **Built** | `sql/001_hints.sql`, `src/server/db/hints-dao.ts:42–230` (`InMemoryHintCache`, `getHintByWordKey`, `getHintsBatch`, `upsertHints`, `warmupHintCache`), `src/server/ai.ts:12,69–75` (`POST /hint` never calls Gemini), `src/server/rooms.ts:1870–1902` (`hydrateDeckHints`). | Gameplay path makes **zero** live Gemini calls. |
| 7 | **Seed dataset (`hints-seed.json`) & enrichment scripts** | **Partial** | `data/hints-seed.json` (20 entries), `scripts/seed-hints.ts`, `scripts/enrich-hints.ts`. | Seed file only has **20 words** — needs enrichment for the full `wordPool.js` catalog. |
| 7 | **Optional Upstash Redis hint cache hook** | **Missing (Interface Ready)** | `src/server/db/hints-dao.ts:25–30,81–87` (`HintCache` interface & `configureHintsDao`). | No `@upstash/redis` dependency or adapter implemented yet. |
| 8 | **Telemetry Director (`match_logs`, `director_experiments`, fire-and-forget log, fairness report, clamps)** | **Built** | `sql/002_director_telemetry.sql`, `src/server/db/telemetry-dao.ts:46,149,257,301,346,377` (`DIRECTOR_GUARDRAILS`, `recordMatchLog`, `getFairnessReport`, `compareRulesVersions`, `validateClamp`, `proposeExperiment`), `src/server/rooms.ts:539` | Strictly human-in-the-loop (no autonomous live tuning). |
| 8 | **Offline replay harness** | **Built** | `src/server/director-replay.js:32–172` (`runOfflineReplaySim`, 500 default matches, seeded `mulberry32`), `scripts/director-replay.mjs` | Evaluates `bomb_cost`, `outlier_strong_whiff_rate`, and `max_global_tier_multiplier` deterministically. |
| 9 | **Unit tests (`room-logic`, `hints-dao`, `telemetry-dao`, Pass 3–6, v2 invariants)** | **Built (Verify TS Runner)** | `tests/` contains 10 unit test files (`*.test.mjs` + `telemetry-dao.test.ts`). | `package.json` runs `"test": "node --test"`; Node 18/20 cannot run `.ts` directly without Node 22+ type stripping or `tsx --test`. |
| 9 | **Playwright E2E tests** | **Built (Unexecuted in Audit)** | `playwright.config.ts`, `tests/e2e/phase1-rules.spec.ts`, `tests/e2e/pass6-battle-royale.spec.ts` | Sandbox has no `node_modules`; run `npm run test:e2e` locally against port 3000. |

---

## 3. Locked-In Rules & Specs (Overrides Marked)

* **Match Format:** `10` cards live / `5` cards daily; `20s` base clock; final `3` cards (`HIDE_LAST = 3`) played in the dark (blind scores).
* **Reveal Phase:** Optional `15s` two-beat timer (`0–5s` clean reveal + trap flash, `5–15s` action bar for Sticky Lock-On / Team Up / Reveal Votes), driven purely by `revealDeadline` + client heartbeat (`POST /:code/ping`). Casual rooms retain host-advance (`POST /:code/next`).
* **Recall Cards:** Exactly `3` non-adjacent indices drawn from Cards `4–9` (`[3,5,7]`, `[3,5,8]`, `[3,6,8]`, `[4,6,8]`). Lifelines and `LUCKY_BREAK` are **disabled** on Recall cards.
* **Ink Bomb & Shield:** **OVERRIDE —** `4s` visual Ink Bomb with `pointer-events-none` click-through (**NO** 3s button lockout). Shield blocks & bounces back onto thrower if still choosing.
* **IP-Safe Perks & Naming:** **OVERRIDE —** `TIME_SKIP` replaces `King Crimson` (Card 10 refund = `+120 pts` + `rematchCredit`). `BODY_DOUBLE` caps effective matching pool at `N = 3` (`33.3%` hit / `66.7%` dodge), fizzling a decoy after 1 hit so copied players are never harmed.
* **Anti-Sandbagging (v2):** `MAX_GLOBAL_TIER_MULTIPLIER = 3.5`, `OUTLIER_STRONG_WHIFF_RATE = 0.55` (softened from `0.80`), `cleanKnowledgeTotal` strictly unstealable (`40` base / `80` with Vow 2 on Recall cards), `HORROR_FLAT_VOW_ADD = 0.4` (additive only, never multiplies Z-score).
* **Minimalist Horror Mode:** `0` extra buttons; hold left/right edge gesture only (no keyboard-only A/D binds); stereo-panned `±0.85` Web Audio cues with mono fallback; Lantern pauses completely during Reveal; `0%` triggers blackout + jumpscare and resets to `LANTERN_BLACKOUT_RESET = 30%` (never eliminates players).
* **Voice Host:** Outbound only (no player mic); Clean/Spicy toggle (no fake profanity); zero live LLM calls during gameplay.
* **Hints & Telemetry:** **Zero** live Gemini calls during gameplay (`POST /hint` → Neon `word_hints` + `InMemoryHintCache` + deterministic fallback). Telemetry Director is strictly human-in-the-loop with clamped `director_experiments` and offline `runOfflineReplaySim()`.

---

## 4. Roadmap Phases (Highest Impact / Lowest Risk First)

### Phase A — Wire Disconnected Voice Host Delivery (Low Risk, High Feel Impact)

1. Add `delivery?: SpeakDelivery` parameter to `speak()` in `src/client/lib/host.ts:320` and forward it into `sayIn()` at line `339`.
2. Update `say()` in `src/client/routes/room.$code.tsx:432` to pass `tone: s.hostTone`, `secondsLeft`, `round: state.round`, and `totalRounds: state.total ?? TOTAL_ROUNDS`.
3. Connect `SPICY_EN`, `CLEAN_OUTRO_REMATCH`, rare unreliable-host bluff line (`SPICY_EN.bluff`), and `playDeadAirStatic()` (already imported at `host.ts:2`) to round start, reveal, final-5s, and Card 10 events.

### Phase B — Build Recall Character Assembly & Fill-in-the-Blank UI (Medium Risk, High Core-Loop Impact)

1. Render `state.recallAssembly` (tile picker matching `targetLength` + decoy tiles) and `fillBlankPrompt` inside `room.$code.tsx` during Recall cards (backend builders `buildRecallAssembly` and `applyRecallPromptIfNeeded` are already live).
2. Add a Playwright test in `tests/e2e/phase1-rules.spec.ts` verifying Recall Cards 4–9 render the assembly/fill-in-the-blank UI and disable lifelines / Lucky Break.

### Phase C — Expand Hint Seed Coverage & Optional Redis Cache (Low Risk, Content Quality)

1. Run `scripts/enrich-hints.ts` offline against the full `src/client/data/wordPool.js` catalog to grow `data/hints-seed.json` beyond 20 entries, then run `scripts/seed-hints.ts` against Neon.
2. Add an optional `UpstashHintCache` adapter implementing `HintCache` (`src/server/db/hints-dao.ts:25–30`) gated behind env vars when scaling across multiple server instances.

### Phase D — Verify Test Runner & E2E Green Build (Low Risk, Confidence)

1. Ensure `"test"` script runs both `.test.mjs` and `tests/telemetry-dao.test.ts` cleanly on Node 22.12+ (or via `tsx --test`).
2. Execute `npm run check`, `npm test`, and `npm run test:e2e` locally against a seeded Neon dev branch (or fallback mode).
3. Run `node scripts/director-replay.mjs` to baseline `comeback_rate_500_behind_card10`, `bomb_buyer_win_rate`, and `avg_final_spread`.

### Phase E — Optional Polish (Cached Host Stingers & Legacy `web/` Cleanup)

1. Pre-generate short static MP3/OGG stingers (e.g., Card 10 outro, Blind Round whisper intro) if Edge TTS stays disabled inside Devvit.
2. Archive or document the legacy `web/` folder so contributors don't edit `web/server/room-logic.js` instead of `src/server/room-logic.js`.

---

## 5. Known Gaps, Discrepancies & Test Status

1. **Dead-wired Voice Host prosody & Spicy lines:** `computeUtteranceProsody()`, `SPICY_EN`, `CLEAN_OUTRO_REMATCH`, and `playDeadAirStatic` exist in `src/client/lib/host.ts` / `soundEffects.js` but are never forwarded from `speak()` (`host.ts:320,339`) or `room.$code.tsx:432`.
2. **Missing Recall Assembly / Fill-in-the-Blank UI:** Backend sends `recallAssembly` and `fillBlankPrompt`, and `src/client/lib/room.ts:140` types it, but `src/client/routes/room.$code.tsx` does not render the interactive tile assembly or blank prompt.
3. **Small hint seed file:** `data/hints-seed.json` currently has only **20** words; unseeded words hit `buildDeterministicFallbackHint()` (`src/server/ai.ts:23`).
4. **No cached audio stingers / Upstash Redis adapter yet:** `EDGE_TTS_ENABLED = false` (`host.ts:7`); `HintCache` interface is ready for Upstash Redis but only `InMemoryHintCache` is implemented.
5. **Test execution status (from this audit):** No `node_modules` were present in the attached zip, and the audit VM runs Node `v18.20.4` (repo targets `>=22.12.0`). All 10 unit tests and 2 Playwright specs are present on disk, unexecuted in this audit.