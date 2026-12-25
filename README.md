# Tandem Battle Royale

**A fast-paced, Mario Kart-style multiplayer party battler built around Chinese × Japanese "false friends"** — words written with identical characters in both languages that carry completely different meanings (e.g., 手紙 means *letter* in Japanese but *toilet paper* in Chinese).

Tandem runs as a **standalone web application** and is designed to be portable to **Reddit via Devvit Web** (`r/PlayTandem`).

---

## Quick Start

```bash
# Install dependencies
npm install

# Type-check client and server
npm run check

# Run unit tests
npm test

# Run Playwright end-to-end tests (requires `npm run dev` on port 3000)
npm run test:e2e

# Build for production
npm run build

# Local dev server (port 3000)
npm run dev
```

Set the Gemini key once (optional — gameplay never calls Gemini during a match):
```bash
npx devvit settings set geminiApiKey
```

---

## Game Modes

| Mode | Cards | Description |
| :--- | :--- | :--- |
| **Live Battle Royale** | 10 | Real-time multiplayer rooms with Ink Bombs, Shields, slot perks, Auto-Vows, Horror Mode, and the two-beat Reveal phase. |
| **Tandem Daily** | 5 | Shared daily challenge with the same 5 cards for everyone, streaks, leaderboards, and archive replays. |
| **Practice Mastery** | Varies | Solo drill mode for your personal trap words — no Elo pressure. |

### Core Loop
1. **Reading Phase:** 1.5s lead-in + voice host reads the card.
2. **Answer Timer:** 20s to lock in your answer (capped at +10s stolen overtime).
3. **Reveal Phase (optional 15s):** Beat 1 (0–5s) shows the correct answer + trap note; Beat 2 (5–15s) opens Lock-On, Team Up, Reveal Votes, Time Skip.
4. **Blind Rounds (Cards 8–10):** Scores hidden, host whispers, tension peaks.
5. **Card 10:** 2× base points — trailing players stay in striking distance.

---

## Features

### Play-Phase Shop (live rooms only)
* **Ink Bomb (40 pts):** 4-second click-through visual splat on a rival's screen — **no button lockout**.
* **Shield (20 pts):** Blocks an incoming Ink Bomb and bounces it back at the attacker.

### Slot Perks (IP-safe)
* **Disarm, Mind Peek, Body Double, Lucky Break, Mood Flip, Parallel Future, Bookmark, Swap, Time Skip**

### Auto-Vows
Hold an active perk instead of spinning it → auto-applied zero-penalty bonus points.

### Minimalist Horror Mode
* **0 extra HUD buttons** — hold the left or right screen edge to crack open floor hatches (Amnesia Peek).
* **Lantern %** (−5% wrong peek, +15% catch, green tint below 25%, blackout + jumpscare at 0%).
* **Pauses completely during Reveal.**

### Voice Host
* **Clean vs. Spicy** tone toggle.
* Final-5s speed-up, Blind Round whispers, Card 10 outro.
* No microphone required.

### Human-in-the-Loop Game Director
* Tracks comeback rate, bomb-buyer win rate, post-attack quit rate.
* Tests tuning tweaks in offline simulation; human approval between releases.
* Never changes live rules without human sign-off.

---

## Project Layout

```
sql/
├── 001_hints.sql              # Neon Postgres word_hints schema
└── 002_director_telemetry.sql # match_logs + director_experiments tables
scripts/
├── director-replay.mjs        # Offline balance simulation CLI
├── enrich-hints.ts            # Offline hint enrichment (bilingual ja/zh, batches of 40)
├── fairness-report.ts         # Read-only CLI fairness report
└── seed-hints.ts              # Upserts hints-seed.json into Neon
src/
├── client/
│   ├── lib/                   # room.ts, host.ts, settings.tsx, devvit-shim.ts
│   ├── utils/                 # soundEffects.js (Web Audio synth)
│   └── routes/
│       └── room.$code.tsx     # Live table UI (HorrorModeLayer, InkSplat, slots, RecallAssemblyPad)
└── server/
    ├── room-logic.js          # Pure rules engine (bell curve, vows, horror, recall, cursor hexes)
    ├── rooms.ts               # Hono API routes, state machine, heartbeat, DAO hooks
    ├── bot-ai.js              # Bell-curve bot roster + AI Game Director + Raid Boss
    ├── ai.ts                  # POST /hint (deterministic DB cache, zero live Gemini)
    ├── daily.ts               # DAILY_CARDS = 5 challenge & streak leaderboard
    ├── index.ts               # Server entrypoint
    ├── api.ts                 # Route mounting
    └── db/
        ├── hints-dao.ts       # HintCache + InMemoryHintCache + Neon CRUD (bilingual ja/zh)
        └── telemetry-dao.ts   # recordMatchLog, getFairnessReport, clamps, experiments
tests/
├── *.test.mjs                 # Node unit tests (Pass 1–6)
├── telemetry-dao.test.ts      # Telemetry DAO unit tests (tsx)
└── e2e/
    ├── phase1-rules.spec.ts   # Playwright E2E
    └── pass6-battle-royale.spec.ts  # Playwright E2E (Battle Royale)
playwright.config.ts           # Chromium desktop, baseURL http://localhost:3000
DESIGN.md                      # Living technical design doc & roadmap
GAME_MANUAL_AND_GDD.md         # Plain-English game manual & product vision
```

---

## Design & Documentation

* **`DESIGN.md`** — Living technical architecture map, implementation status matrix, and roadmap.
* **`GAME_MANUAL_AND_GDD.md`** — Plain-English game manual, mechanics examples, and product requirements.

---

## License

Copyright (c) 2026 The Tandem authors. All rights reserved.
