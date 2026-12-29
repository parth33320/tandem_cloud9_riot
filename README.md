# Tandem Battle Royale

**A fast multiplayer party card game built around Chinese × Japanese "false friends"**: words written with the same characters in both languages but with different meanings (手紙 is *letter* in Japanese and *toilet paper* in Chinese).

Tandem is an **independent web app** (React + Vite + TanStack Router on the client, Hono on the server). A Devvit shim keeps it portable to Reddit, but it does not need Reddit to run.

---

## Quick Start

```bash
npm install          # install dependencies
npm run check        # type-check client and server
npm test             # node unit tests
npm run dev          # local server on http://localhost:3000
npm run test:e2e     # Playwright end-to-end tests (uses the server on port 3000)
npm run build        # production build
```

The dev server has no hot reload. After pulling changes, restart `npm run dev` and hard-reload the page.

Test runs are silent: the Playwright browser is muted, and the app skips the spoken host voice when a test drives the browser.

No keys or database addresses live in this repo. Optional services (for example the Gemini key used when adding community words) are set through environment settings, never in files.

---

## Game Modes

| Mode | Cards | Description |
| :--- | :--- | :--- |
| **Live room** | 10 | Real-time rooms with friends and bell-curve bots: bombs, shields, slot perks, vows, the Killer Bot, optional Horror Mode and a two-beat Reveal. |
| **Tandem Daily** | 5 | The same 5 cards for everyone each day, with streaks, a leaderboard and archive replays. |
| **Horror Daily** | 5 | The Daily with Horror Mode on. Its table is separate (codes start with H), it has no leaderboard so the Horror bonus never mixes with normal scores, and finishing it keeps your Daily streak. |
| **Practice** | Varies | Signed-in players drill their own trap words. |

### Core loop
1. **Reading:** a short lead-in while the host reads the card.
2. **Answer:** 20 seconds to lock in one guess.
3. **Reveal:** first the clean result (both meanings, the note), then votes and Lock-On.
4. **Blind rounds (cards 8 to 10):** scores are hidden.
5. **Card 10:** double points.

---

## What's on the table

### One vertical card
The word sits at the top, then a thin line, then four answer rows. On a phone the card is full width; on desktop it is capped at min(560px, 0.62 × window height). There is no scrolling at 390x740 or 390x660, and every button is at least 44px. A tap picks an answer; a drag never does.

### Look and controls
* Original SVG icons in one style, with two themes: a parlor of brass, wax, paper and wood, and a horror theme of rusted iron, torn red ribbons, scratches and splintered wood.
* Every button has normal, pressed, greyed and waiting looks. A greyed button explains why when tapped, and a long press shows its name.
* Colour is never the only signal. Reduce motion is respected. There are no emojis, no pill-shaped buttons, and no default browser dropdowns, checkboxes or switches.
* Sheets (chat, reactions, votes, settings) are overlays and never push the table aside.
* The home menu keeps the same layout for Daily, Friends and Past days. The Horror switch sits on the menu itself, so it works for both Daily and Friends.
* The table is a portrait felt drawn in SVG (grained baize between two wood rails). A touch screen draws no hand cursor.

### Hints (zero quota)
* **Eliminate** (−20), **Category** (−50) and **Hint** (−60, formerly "AI Hint").
* The Hint shows a sentence with the meaning blanked out, read straight from the word pool, with no network call. Each word has `clues: [jaHint, zhHint]`, and you get the sentence for the language you are guessing.
* IDs 1 to 308 come from the `tandem-daily` sentence set. IDs 309 to 340 were written new. The Chinese sentence for 201 was fixed, and 11 half friends whose two sentences were identical got their own Chinese sentence.
* Community words have no sentences. Their Hint gives the first letter and length of the meaning.

### Bombs and the catch ring
* A bomb is aimed at one player, and only that player sees it. It enters at an angle, bounces off the card's side rails at most twice, and stops at the thin line, never covering the answer rows.
* The **catch ring** moves in 2D across the whole card, at most one card width per half second (the server enforces this).
  * Above the line it catches bombs anywhere in the air. When a bomb lands, the server replays its whole fall against where your ring really was.
  * Below the line, over the answer rows, it is the lantern spotlight. Taps pass straight through it.
* A catch sends the bomb back to its thrower once. Otherwise a shield cracks, or ink covers your card for 4 seconds. Ink taps pass through, and no button is ever locked out.
* Wide Catch and Bomb Magnet are slot perks that make the ring bigger or bend bombs toward it.

### Shop, slot and vows
* **Bomb** and **Shield** prices scale with your place on the room's bell curve.
* **Slot perks:** Disarm, Peek, Swap, Body Double, Lucky Break, Mood Flip, Time Steal, Micro Steal, Short Bet, Gambler's Link, Wide Catch, Bomb Magnet and more. Disarm, Peek and Swap name the player they will go to.
* **Vows:** Double Down on Recall cards, All In with Overclock.
* **Reveal votes:** each perk is named and counted as "n of cap, k left".

### Killer Bot
A raid boss arrives on card 3, hunts one player and takes 10 percent at each Reveal. There is a single Team Up button, and three helpers defeat it and share the points it took. A heartbeat warns the hunted player.

### Human-like bots
Bots fill rooms toward 20 seats on a bell curve of skill. Besides answering, they spin the slot, buy shields when a bomb is coming, buy shop bombs, use their slot perks after a human-like pause, and vote in the Reveal. Every bot action goes through the same server rules, costs and cooldowns as a player's. Trailing bots gamble on the slot more, and stronger bots shield and check horror edges sooner.

### Horror Mode
* A drawn lantern whose light circle shrinks with the oil. Below 40 percent the light flickers (at most 3 times a second); below 25 percent there is a green tint and the word Low.
* Chained hatches hide a monster. Checking a hatch costs 5 percent oil if it is empty and gives 15 percent back if you catch the monster. An ignored monster jumps at you. At 0 percent comes a blackout and a jumpscare, then the oil resets to 30.
* Everything pauses during the Reveal. The word and the answers are never darkened or covered.
* Settings has switches for flashing lights and scary sounds. All sound is synthesized with Web Audio.

### Voice host
Clean or Spicy tone, a speed-up in the final seconds, blind-round whispers and a card-10 outro. No microphone is needed.

---

## Roadmap (in progress)

Horror Mode is being reworked on the `wip/horror-rework` branch, which is not merged yet:
* Each player gets their own monster and four edge breaches: chains left and right, an overhead hook and grate, and an iron floor bar.
* Breaches widen with wrong guesses, spins and lifelines, and narrow with catches and clean Recalls.
* Checks are blind, done by tap. Linger time scales with skill (z-score).
* An ignored lunge costs 20 percent, at most twice a card.
* Jumpscares are owed and come 1.5 to 6 seconds later.
* Dark-Room Recall cards hide the answers in shadow unless the lantern ring lights them.
* New original creature art and a Doom-style mugshot of your own face, with a simple avatar picker.
* A full Web Audio horror suite: edge cues, a stinger, seeded ambience, thunder with a cool lightning flash, and escalation sounds.
* Balance tuned with a bot simulation (`scripts/horror-sim.ts`): stacked drains blacked out trailing players about 3.6 times a game, so the bomb-hit drain drops from 25 to 10 and the hesitation drain from 3 to 1.5 percent per second. The −20 lunge stays, so ignoring the monster always hurts more than a −5 empty check.

The voice host upgrades come after that:
* An option to read only the word aloud.
* A "Read card aloud" switch.
* New late-night DJ callouts.
* A glitchy horror voice.

---

## Project Layout

```
src/
├── client/
│   ├── components/
│   │   ├── kit/          # icons, KitButton, KitSwitch, KitSelect, Sheet (own controls, no browser defaults)
│   │   ├── table/        # TableScreen (card, ring, bombs, abilities, reveal), CardTop (word, local Hint), perks
│   │   ├── horror/       # lantern, hatches, monster art, horror layer
│   │   └── home/         # menu doorway art
│   ├── data/wordPool.js  # 340 words with meanings, notes and clues
│   ├── lib/              # room.ts (client state), host.ts (voice), hints.ts, daily.ts, settings.tsx
│   ├── routes/           # index (home), room.$code (table, waiting room, results), daily, words, ...
│   ├── test-harness/     # tests-only fixture that renders the table from fixed state
│   └── utils/            # soundEffects.js (Web Audio synth)
├── shared/
│   ├── bombs.ts          # bomb paths, 2D ring, catch rules (used by client and server)
│   └── killer.ts         # Killer Bot rules
└── server/
    ├── rooms.ts          # Hono routes, room state machine, bots, bombs, horror, privacy per seat
    ├── room-logic.js     # pure rules: bell curve, vows, perks, horror oil events
    ├── bot-ai.js         # bell-curve bot roster and human-like bot decisions
    ├── daily.ts          # Daily challenge, streaks, leaderboard
    └── store.ts          # Redis access with optimistic locking
tests/
├── *.test.mjs, *.test.ts # node unit tests (rules, bombs, killer, bots, server privacy)
└── e2e/                  # Playwright: real-server two-player specs, table states, horror, shell layout
```

---

## Design & Documentation

* **`DESIGN.md`** is the technical architecture map and roadmap.
* **`GAME_MANUAL_AND_GDD.md`** is the plain-English game manual.

---

## License

Copyright (c) 2026 The Tandem authors. All rights reserved.
