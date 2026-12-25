# GAME_MANUAL_AND_GDD.md — Tandem Battle Royale

> Companion to `DESIGN.md` (lives in the repo root). Written in plain English for product managers, designers, playtesters, and first-time players—no code dumps or engineering jargon required.

---

## 1. Business Requirements & Product Vision

**Tandem Battle Royale** is a fast, loud, Mario Kart-style multiplayer party battler built around **Chinese × Japanese false friends**—words that look identical in both languages (using shared kanji/hanzi) but mean hilariously different things. The content pipeline is designed to expand later to any other language pair with look-alike words.

### Core Design Pillar

The game targets a **\~65% battle royale chaos / \~35% stealth language learning** balance. Players come for the Ink Bombs, alliances, bluffs, and last-second steals—and accidentally walk away remembering real vocabulary. Our north-star fairness target is roughly a **50/50 win chance** between fluent polyglots and zero-knowledge beginners. Skill with the language still feels great, but smart timing, shop reads, alliances, and comeback tools keep every seat in the match alive until Card 10.

### Distribution & Platform Goals

* **Standalone Web App first:** Full experience with a player-controlled host tone toggle (**Clean** vs. **Spicy**), live multiplayer lobbies, Daily solo mode, and full Horror Mode atmosphere.
* **Reddit Hackathon / Devvit Web compatible:** Runs cleanly inside Reddit's embedded web view with the **Clean** host tone set as the safe default.

### Cost & Reliability Requirements

* **Zero live Gemini API calls during gameplay:** Every hint, reveal note, and host line is pre-seeded ahead of time in **Neon Postgres** and served from an **in-memory cache**, keeping per-match AI cost at **\$0** and preventing mid-game latency spikes.
* **Permanent free database:** Hosted on a never-expiring free tier so leaderboards, streaks, and pre-seeded word packs stay online without surprise idle shutdowns.
* **Deterministic server-side fairness:** All timers, comeback tiers, shop discounts, and perk rolls are calculated consistently by the server—never trusted to a player's browser.
* **Zero microphone requirement:** Players never have to speak out loud. Every match works seamlessly in quiet rooms, offices, or on mobile commutes.

### IP & Legal Safety

All perks and mechanics use **generic, self-explanatory names** with zero trademarked references to Harry Potter, anime franchises, or other third-party IP (e.g., *Time Skip*, *Body Double*, *Disarm*, *Mind Peek*, *Lucky Break*, and *Mood Flip*).

### Retention & Growth Loops

| Loop | How It Brings Players Back |
| :--- | :--- |
| **Practice Mastery** | Lets players drill tricky false friends solo and earn mastery progress without Elo pressure. |
| **Daily Streak** | A bite-sized 5-card daily challenge that rewards consecutive days played. |
| **Table Loyalty** | Rematch perks reward groups that stay together across back-to-back live lobbies. |
| **Bronze-to-Grandmaster Elo Ladder** | Clear competitive tiers for players who want to climb the ranked party scene. |
| **Shareable Card 10 Host Outro** | Every live match ends with a punchy, recap-ready host send-off built for screenshots and group chats. |

---

## 2. Simple-English Game Manual (How to Play)

### Match Structure

Every match is a tight sprint designed to finish before anyone checks their phone:

1. **Card Count:** **10 cards** in live multiplayer matches (**5 cards** in the Daily solo challenge).
2. **Reading Phase:** Each card starts with a **1.5-second lead-in** followed by the voice host reading the prompt out loud.
3. **Answer Timer:** **20 seconds** to lock in your answer. If stolen overtime is triggered, extra time is **capped at +10 seconds** so a single card can never stall the room.
4. **Blind Rounds (Cards 8–10):** For the final stretch, live standings and clues tighten up—tension climbs, and the host drops to a dramatic whisper.
5. **Card 10 Double Base Points:** The final card is worth **2× base points**, keeping trailing players in striking distance right up to the buzzer.

### The Reveal Phase (Optional Two-Beat Flow)

After answers lock, live rooms can run a crisp **15-second Reveal Phase** split into two beats:

* **Beat 1 (0–5s) — Clean Learning Moment:** Shows the correct word reveal and a **one-line trap note** explaining the false friend. No clutter, no attacks—just the "aha!" moment.
* **Beat 2 (5–15s) — Social Chaos Window:** Opens the sticky **Lock-On** selector, **Team Up** toggle, **Reveal Votes**, and **Time Skip** button for anyone ready to plot their next move.
* **Casual Room Fallback:** Hosts can skip or manually advance the Reveal Phase whenever a relaxed group wants to move at its own pace.

### Play-Phase Shop *(Disabled in Daily / Solo)*

During live matches, players can spend points directly on two quick items—no sprawling menu, no pauses:

* **Ink Bomb (40 pts):** Splashes a target's screen with a **4-second visual ink splat**. Crucially, it is **click-through**—there is **no 3-second button lockout**, so sharp players can still tap answers through the mess.
* **Shield (20 pts):** Blocks an incoming Ink Bomb and **bounces it right back** at the attacker.

### Minimalist Controls

* **Standard Mode:** Simply **tap or click** your answer (plus shop icons or reveal toggles when active).
* **Horror Mode:** **Hold the left or right edge of the screen** to crack open the floor hatches and peek inside. Zero extra HUD buttons cluttering the frame, and **zero keyboard-only `A`/`D` controls**—mobile and desktop play identically.

---

## 3. Plain-English Mechanics & Concrete Examples

### False Friends & Character Assembly Recall

In a live 10-card match, the game slips in **3 non-adjacent Recall cards** placed semi-randomly between **Cards 4 and 9**. Instead of picking a definition, you have to rebuild the word from separate characters.

> **Example — Sam & Mia meet 手紙:** On Card 2, Sam learns that **手** (hand) + **紙** (paper) = **手紙**, which means **"toilet paper"** in Chinese (*shǒuzhǐ*)—but **"letter"** in Japanese (*tegami*). On Card 6, a Recall card flashes the clue *"Japanese: letter."* Sam drags **手** + **紙** back together to score big. Mia tries to lean on a safety net, only to find out **1-Ups, Lucky Break, and Slot Lifelines are turned off during Recall**—you either remember the characters you saw earlier or you don't!
>
> *(Why turn lifelines off on Recall? Because Recall is the pure 35% language-learning heartbeat of the match—it rewards paying attention during the 0–5s Reveal beat.)*

### Bell-Curve Fairness (Z-Score Tiers) in Plain English

Instead of secretly tilting the dice against one player by name, the server looks at the **whole room's score spread** (like grading on a bell curve, using Z-score tiers):

* **Front-runners** (well above the room average) pay standard shop prices, get standard point multipliers, and face full whiff risk.
* **Middle of the pack** plays at normal baseline rules.
* **Trailing players** (well below the room average) automatically slide into comeback tiers with **cheaper shop items**, **higher comeback multipliers**, and **lower whiff rates**.

> **Example — Sam & Mia on Card 7:** Sam is crushing the lobby at **520 points** while Mia is stuck at **180 points**—well below the room's average of 340. Because Mia sits in a trailing bell-curve tier, her **Ink Bomb** costs less than Sam's full 40 pts, her next right answer earns a juicier comeback multiplier, and her slot perks are less likely to whiff. The system didn't pick on Sam personally—if Mia takes the lead on Card 9, the exact same public rules flip in Sam's favor.

### Auto-Applied Zero-Penalty Vows

You don't have to spam the **Spin** button every round just to feel productive. If you **hold** an active perk instead of spinning it away, the game quietly rewards your patience with an **auto-applied vow**: a small stack of **bonus pending points** with zero penalty for playing it safe.

> **Example — Mia holds steady:** Mia already likes her **Shield + Mood Flip** setup going into Card 5. Instead of mashing Spin and gambling her hand, she holds her perk. The game auto-applies a zero-penalty vow, tucking bonus pending points onto her side of the table while she waits for the right card to strike.

### IP-Safe Slot Perks (One-Line Examples)

| Perk | Plain-English Effect & Quick Example |
| :--- | :--- |
| **Disarm** | Neutralizes a rival's offensive tool before it fires. *Sam triggers Disarm on Card 4, turning Mia's ready Ink Bomb into harmless dust.* |
| **Mind Peek** | Reveals a helpful clue about the current trap or another player's choice. *Mia uses Mind Peek to confirm Sam isn't falling for the Chinese meaning of 手紙.* |
| **Body Double** | Spawns decoy clones for a **1/N Shadow Clone dodge** (capped around **60–67%** max dodge chance); if the attacker hits a clone, the attack **decoy-fizzles**. *Sam throws an Ink Bomb at Mia, who has Body Double active—it pops a decoy in a puff of smoke and misses.* |
| **Lucky Break** | A protective safety net that softens a bad guess on standard cards (disabled on Recall). *Sam slips on Card 3, and Lucky Break saves his streak from shattering.* |
| **Mood Flip** | Flips the vibe or polarity of a modifier/status for a sudden reversal. *Trailing on Card 6, Mia pops Mood Flip to turn a harsh penalty risk into upside.* |
| **Parallel Future** | Previews an upcoming branch—including a **Guaranteed Recall** tag when a Recall card is queued ahead—with **zero rigged RNG** (it only peeks at what's already locked in). *Sam sees the Guaranteed Recall tag before Card 7 and studies the prior card's characters harder.* |
| **Bookmark / Double Face** | Marks a card or doubles up on a two-sided read so you can hedge or cash in twice on a sharp call. *Mia bookmarks a tricky kanji pair to stay ready when the double-sided prompt flips.* |
| **Swap** | Trades positions, targets, or active perks to scramble the leader's plan. *Mia swaps seats with Sam right after he buys safety, leaving him exposed to the room's next vote.* |
| **Time Skip** | Jumps past the waiting beat on Reveal or trims tension—and triggers a **Card 10 refund** if unused or spent at the wire. *Sam holds Time Skip into the finale and gets refunded value on Card 10 when the clock closes out.* |

### Minimalist Horror Mode

Horror Mode turns the exact same false-friend showdown into a claustrophobic late-night survival room inspired by **Alien: Isolation**, **3AM Stories**, **Evil Dead**, and **Amnesia**:

* **Full-screen card focus:** Distractions strip away so the word card dominates your vision, just like staring at a motion tracker in a dark corridor.
* **Stereo chain rattles & dead-air silence:** Directional audio rattles chains to your left or right—then drops into unsettling **3AM Stories dead-air silence** so every breath feels loud.
* **Edge-hold floor hatches:** Press and **hold the left or right edge of your screen** to slowly crack open the **Evil Dead floor hatches** and check for threats. No extra buttons, no `A`/`D` keys.
* **Lantern % economy:** Your lantern keeps the dark at bay—and **pauses on Reveal** so you never lose light while reading the learning note.
  * **Wrong peek:** **−5% Lantern**
  * **Successful catch:** **+15% Lantern**
  * **Below 25%:** Screen shifts to a sickly **green tint** warning you're running dry.
  * **0% Lantern:** Full **blackout + jumpscare**.

> **Example — Mia in the dark:** On Card 6, Mia hears chains rattle in her right headphone, then pure dead air. She holds the **right edge** of her phone to crack the floor hatch—nothing there, wrong peek (**−5% Lantern**, dipping from 28% to **23%**). The screen washes in a spooky **green tint**. She keeps her cool, hears a faint scrape on the left next beat, holds the **left edge**, and catches it (**+15% Lantern**, snapping back to **38%**) right before Reveal pauses the drain.

### Voice Host & Killer / Team Up Loop

* **Instigating disses:** The voice host loves stirring the pot—calling out leaders, teasing whiffs, and poking rivalries. Standalone web players can toggle **Clean** vs. **Spicy** tone; Reddit/Devvit Web launches in **Clean** mode by default.
* **Hot-potato target passing:** Lock-Ons and Killer heat don't sit politely in one corner—targets get bounced around the table like a hot potato during the 5–15s Reveal window.
* **Team Up toggle:** Two players can briefly align to squeeze a runaway leader, knowing full well alliances are temporary and Card 10 only crowns one winner.
* **Final-5s speed-up & Blind Round whisper:** In the last 5 seconds of a timer, the host picks up tempo. On **Cards 8–10 (Blind Rounds)**, the voice drops into a tense whisper.
* **Card 10 outro:** Wraps the whole match with a punchy, screenshot-ready host sign-off roasting or crowning the table.

### Human-in-the-Loop Game Director

Our background Game Director makes sure "balanced" stays backed by real player behavior—not gut feelings:

* **What "fair" means in plain numbers:** It watches three core health gauges every release cycle:
  1. **Comeback rate** — Are trailing players actually able to steal wins on Cards 8–10?
  2. **Bomb-buyer win rate** — Is buying Ink Bombs a fun tactical swing, or an overpowered cheat code (or a trap)?
  3. **Post-attack quit rate** — Are players rage-quitting right after getting splatted or targeted?
* **How it improves the game safely:**
  1. Records anonymized outcome data from **every match**.
  2. Tests any proposed tuning tweaks inside **offline simulations** first.
  3. Presents clear recommendations to a **human designer**, who **approves or rejects** changes before anything ships **between releases**. The live game never silently changes its rules behind players' backs.

---

## 4. Glossary of Key Terms

| Term | Plain-English Definition |
| :--- | :--- |
| **False Friend** | A word written with the same characters in Chinese and Japanese that means something totally different in each language (e.g., 手紙). |
| **Recall Card** | One of 3 non-adjacent cards (between Cards 4 and 9) where you rebuild a word from separate characters using fill-in-the-blank prompts and character assembly, with safety-net perks disabled. |
| **Blind Round** | Cards 8–10, where tension peaks, standings tighten, and the host switches to a whisper. |
| **Two-Beat Reveal** | The optional 15s break after a card: 0–5s for a clean false-friend note, then 5–15s for Lock-Ons, Team Up, Reveal Votes, and Time Skip. |
| **Z-Score Tier** | A bell-curve fairness bucket based on how far ahead or behind a player is relative to the room average. |
| **Ink Bomb** | A 40-pt live-shop item that splashes a 4-second **click-through** visual mess across a rival's screen (`pointer-events-none`, never locks their buttons). |
| **Shield** | A 20-pt live-shop item that blocks an incoming Ink Bomb and bounces it back onto the sender. |
| **Zero-Penalty Vow** | Automatic bonus pending points awarded when you hold a perk instead of mashing Spin. |
| **Body Double** | A decoy-clone perk giving a capped \~60–67% chance to dodge an attack and make it fizzle. |
| **Parallel Future** | A look-ahead perk that can flag a **Guaranteed Recall** card ahead without rigging any random rolls. |
| **Lantern %** | Your light meter in Horror Mode (−5% wrong peek, +15% catch, green warning below 25%, blackout + jumpscare at 0%; pauses on Reveal). |
| **Human-in-the-Loop Director** | A tuning tool that tracks fairness metrics, tests ideas in simulation, and waits for human sign-off between releases. |
| **Neon Postgres Cache** | Our permanent free database holding pre-seeded hints and notes—loaded into memory so gameplay makes zero live AI calls. |
