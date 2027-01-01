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

Working on the code? Read [AGENTS.md](AGENTS.md) first: it has the testing policy (fast checks, targeted Playwright specs, when to run the full suite) and the rules that must not break.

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
* **The lantern.** A drawn lantern sits in the header, and its light circle shrinks with the oil. Below 40 percent the light flickers (at most 3 flashes a second); below 25 percent there is a green tint and the word Low. At 0 percent the light goes out and the oil resets to 30.
* **Your own monster and four edge breaches.** Each player has their own monster and four breaches around the card: chains on the left and right, an iron hook and grate overhead, and an iron floor bar on the thin line.
  * The first card opens one or two narrow breaches.
  * A wrong guess, a slot spin or a paid lifeline widens a breach, or opens the next edge in the order left, right, top, bottom.
  * Catching the monster or a clean Recall narrows the widest breach.
* **Blind checks, by tap.** Nothing shows in a breach before you check it. One tap checks an edge. If the monster is there you catch it (+15 oil, a 4-layer stinger); if not, it is an empty check (−5 oil, a shutter click and a hiss). The server never tells your screen where the monster is.
* **Lunges and owed scares.** A monster left alone lunges after its linger time: −20 oil, and the +0.4x Horror bonus is lost for that card. It lunges at most twice a card, at least 2 seconds apart. Linger time follows your bell-curve z: players who are behind get 1.5 s more, strong players 1.5 s less, and it never drops under 3.8 s. Jumpscares are owed, not instant. The penalty lands at once and the scare comes 2 to 8 seconds later, after an escalation sound. The creature then peers over the top edge of the card, which is cut out of the scare, so the word and answers are never covered.
* **Your face.** A Doom-style mugshot sits in the middle of the ability rail. It can be calm, strained (oil under 40), agitated (something is in a breach, or a scare is owed), flinching (a lunge or a blackout) or relieved (a catch). Its eyes follow your ring. Players who are behind or average get a brief nervous glance toward the monster late in its linger; strong players never do. In Settings you can pick the face's style, skin tone, hair, glasses and hat, saved on this device.
* **Darkness.** The room is dark and the card is dark around a warm pool of light where your ring is. The word stays crisp. Bombs and breaches have a rim of light. On normal cards the four answers stay bright. On Dark-Room Recall cards the answers sit in shadow except where the lantern ring lights them.
* **Sound and light.** Everything is synthesized with Web Audio:
  * Edge prop sounds panned to their side.
  * A seeded ambience: a drone, stereo wind, creaks, a far wolf, whispers. It gets denser below 40 percent oil.
  * Thunder with a cool, dim lightning flash at the edges of the room, on by default.
  * Escalation sounds before a scare.

  The No flash switch and reduce motion turn off the flicker and the lightning, and soften the scare. The mute switch silences all of it. Nothing plays until your first tap.
* **Balance.** A bot simulation (`npx tsx scripts/horror-sim.ts`) showed that stacked drains blacked out trailing players about 3.6 times a game. The bomb-hit drain dropped from 25 to 10, and the hesitation drain (after 10 s) from 3 to 1.5 percent a second. Now about 2 blackouts a game for trailing players, 0.3 for average and 0.1 for strong. The −20 lunge stays, so ignoring the monster always hurts more than a −5 empty check.
* **Reveal.** Nothing new starts during the Reveal and nothing drains. A scare that was already owed may still fire.

### Voice host
* **The card:** the host reads only the card's word (no card number, no English choices). Each player can turn **Read card aloud** off in Settings. Then the clock waits only for players still listening, capped by the server.
* **Tone:** Clean or Spicy. Spicy also changes the verdict lines.
* **Queued lines:** the trap line after a false friend and the rematch outro wait for the verdict instead of cutting it off.
* **DJ callouts:** short late-night lines, two or three takes each and never the same take twice in a row, for:
  * a shield bought and the card still missed,
  * a streak of 3 or more lost,
  * Team Up falling apart,
  * a bomb caught or a bomb that hit,
  * the lead changing hands, or the leader slipping in a blind round,
  * a vow kept or broken,
  * dead air and a whisper when something climbs into a breach.
* **Horror voice:** in Horror rooms the voice is low, slow and quiet. Now and then it catches mid-word, with a burst of static on one side.
* No microphone is needed.

---

## Project Layout

```
src/
├── client/
│   ├── components/
│   │   ├── kit/          # icons, KitButton, KitSwitch, KitSelect, Sheet (own controls, no browser defaults)
│   │   ├── table/        # TableScreen (card, ring, bombs, abilities, reveal), CardTop (word, local Hint), perks
│   │   ├── horror/       # lantern, edge breaches, creature and mugshot art, horror layer, useHorror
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
    ├── horror.ts         # per-player monster, breaches, checks, lunges, owed scares
    ├── bot-ai.js         # bell-curve bot roster and human-like bot decisions
    ├── daily.ts          # Daily challenge, streaks, leaderboard
    └── store.ts          # Redis access with optimistic locking
tests/
├── *.test.mjs, *.test.ts # node unit tests (rules, bombs, killer, bots, horror, host, server privacy)
└── e2e/                  # Playwright: real-server two-player specs, table states, horror, host voice, shell layout
scripts/horror-sim.ts     # horror balance simulation
```

---

## Shared-word lexicon (Neon Postgres)

Besides the 340 curated words, games can draw from every word that Japanese and Chinese share: the same characters, or
their Shinjitai / Traditional / Simplified equivalents (手紙 = 手纸, 新聞 = 新闻, 気候 = 氣候 = 气候). About 21,000 pairs.

* **Schema:** `sql/003_words.sql` (compact for the Neon Free Tier: trimmed glosses, no full-text indexes).
* **Import:** `npx tsx scripts/import-shared-words.ts --dry-run --limit=500` to check, then without `--dry-run` to import.
  It downloads JMdict and CC-CEDICT once into `.cache/lexicon/` (gitignored). The curated words go in first and are never
  overwritten. `--max-mb` (default 400) stops it before the 512 MB Free Tier limit.
* **Hint sentences:** `npx tsx scripts/enrich-words-hints.ts --limit=500` writes English fill-in-the-blank hints for false and
  half friends with Gemini (`GEMINI_API_KEY`, server side only) and saves each batch, so it can be stopped and re-run.
  Words drawn in a game without hints also get them written in the background, a few per minute.
* **In game:** each normal game deals random lexicon words (`src/server/db/words-dao.ts`, random index probes, no full scans);
  the Daily draws the same five for everyone that day. Without `DATABASE_URL`, or when the database is down or empty, the
  game deals the 340 built-in words as before.
* The relation of a lexicon word (true, half or false friend) starts as a comparison of the two dictionaries' English
  meanings and is corrected by the hint step when the meanings turn out to be the same.

* **Observe lifeline and glyphs:** `npx tsx scripts/import-glyphs.ts --dry-run --limit=50` to check, then without `--dry-run`.
  It stores the parts and stroke order of every character the words use in the `glyphs` table (well under 1 MB for the
  curated words), from KanjiVG and Make Me a Hanzi downloaded into `.cache/glyphs/`. Clients read it from
  `GET /api/glyphs?chars=...` (12 characters at most, cached for a day). Without a database the panel shows a plain
  character split.
* **Word Journal** (menu > Journal): every word seen in a Reveal is kept on the device with both meanings, the full note,
  the hint sentences and how it is written.

Keep `DATABASE_URL` and `GEMINI_API_KEY` in the environment or `.env` only; never commit `.env` or `.cache/`.

---

## Design & Documentation

* **`DESIGN.md`** is the technical architecture map and roadmap.
* **`GAME_MANUAL_AND_GDD.md`** is the plain-English game manual.

---

## License

Copyright (c) 2026 The Tandem authors. All rights reserved.

The shared-word lexicon data comes from JMdict (the Electronic Dictionary Research and Development Group, EDRDG) and
CC-CEDICT (MDBG), both under the Creative Commons Attribution-ShareAlike 4.0 licence. The glyph data comes from KanjiVG
(Ulrich Apel, CC BY-SA 3.0) and Make Me a Hanzi (Shaunak Kishore; Arphic Public License and LGPL). See `NOTICE`. The game code is not
covered by that licence; the imported word data in the database is.
