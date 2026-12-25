# Tandem Battle Royale — Game Design Document (v2, Spec-Driven)

> **Document Purpose:** This document is the single source of truth for **Tandem Battle Royale v2**. It is written in plain English so both human designers and **Claude Code** can read, review, and implement every rule directly inside `src/server/room-logic.js` and `src/server/bot-ai.js`.
>
> **Notation Rule:** Every formula, state field, and technical term is followed immediately by a one-sentence plain-English explanation. Every major mechanic, perk, vow, and Horror Mode rule includes both a **Worked Example** and a **Counterexample**.

---

## 1. Core Vision, No-Death Rule & Architecture

* **Target Game Loop:** A fast multiplayer party quiz game built around Chinese and Japanese "false friends" (words written with the same or similar characters that mean different things in each language, such as `手紙` meaning "letter" in Japanese and "toilet paper" in Chinese). The system also supports phonetic traps, visual character traps, and other language pairs.
* **Balance Target:** Roughly **65% chaotic battle-royale mechanics** and **35% language learning**. The tuning goal is a **\~50/50 win rate** between players who already know the vocabulary (who earn fast recall points and streaks) and newer players (who earn comeback points from slot perks, steals, bomb parries, and memory recall cards).
* **No Mid-Match Player Death (Hard Rule):** Every player stays active from Card 1 through Card 10. No player is ever eliminated, kicked, or locked out of a match early—even if their score drops negative, their shields break, or their Horror Mode Lantern hits `0%`. Keeping all players in the match ensures the live score distribution stays statistically valid and every player finishes all 10 language cards.
  * **Worked Example:** In an 8-player match, Maya hits `0%` Lantern on Card 4 and also drops to `-35` points from unpaid debt on Card 6. She receives a Jump-Scare Face penalty and loses her Card 4 bonus, but she still plays Cards 5 through 10 and finishes the match with all 8 players counted in the live score average.
  * **Counterexample:** Even if a player gets hit by 3 Ink Bombs in a single round, they only suffer temporary button lockouts (`3s` per hit). They never lose a "life" and never spectate the rest of the match.
* **Architecture:** Framework-agnostic pure JavaScript game rules stored in two files:
  * `src/server/room-logic.js` — Holds all room state, timers, scoring math, slot spins, bomb physics, Horror Mode timers, and phase transitions.
  * `src/server/bot-ai.js` — Controls bot answers, slot spins, paddle movement, target choices, and vow choices so solo or small lobbies behave like full lobbies.
  * Both files work unchanged with either **Node.js + Socket.IO + PostgreSQL** or **Devvit Redis + Realtime**.

---

## 2. Balance & Anti-Sandbagging Fixes (v2 Summary)

These five updates fix specific balance problems found in v1:

| Change | v1 Rule | v2 Rule | Why It Was Changed |
| :--- | :--- | :--- | :--- |
| **Outlier Strong Whiff Rate** | `80%` chance of blank spin | `55%` chance of blank spin | Prevents the 1st-place player from feeling completely locked out of spinning. |
| **Leader Hex Cooldown** | No cooldown after hexing leader | `1-card` hex cooldown on a player after they get hit by Heavy Cursor or Inverted Controls | Stops 5 rivals from chaining 4-second hexes back-to-back on the leader. |
| **Outlier Weak Multiplier Cap** | `5.0× × spreadFactor` (up to `10.0×`) | Hard cap of **`3.5×` max** | Stops players from intentionally answering Cards 1–7 wrong ("sandbagging") just to spike a huge Card 8–10 comeback. |
| **Clean-Knowledge Bonus** | All points could be stolen | Recall Cards (`5, 7, 9`) award an **unstealable Clean-Knowledge Bonus** (`+40 pts`, or `+80 pts` with Vow 2) | Guarantees players who actually learn the CJK words keep real score progress that steals and short bets cannot take away. |
| **Peaks-and-Valleys Pacing** | Flat random card order | Alternating breather cards (calm learning / Recall) and chaos spike cards (high bomb/perk pressure) | Gives players recovery beats so they can read CJK characters without nonstop sensory overload. |

### 2.1 Card Pacing Schedule (Peaks and Valleys)

Each 10-card match follows a planned rhythm:

| Cards | Pacing Type | Gameplay Behavior |
| :--- | :--- | :--- |
| **1–2** | **Calm Warmup** | Standard vocabulary cards. Slot machines run normally, bomb queue is slow, and Horror Mode has only 1 slow edge peek. |
| **3–4** | **Rising Chaos** | Higher steal and bomb weights in the slot pool. First possible Raid Boss spawn window opens on Card 3. |
| **5** | **Recall Breather (CJK-Only)** | Calm learning card. Lifelines and 1-Ups disabled. Clean-Knowledge Bonus active. Vow 2 (Recall Double-Down) available. |
| **6** | **Mid-Match Spike** | Full chaos weights active. Raid Boss still eligible. |
| **7** | **Recall Breather (CJK-Only)** | Calm learning card. Clean-Knowledge Bonus active. Vow 2 available. Last card with visible opponent scores. |
| **8** | **Dark-Score Spike** | Opponent exact scores are hidden ("in the dark"). Horror Mode moves to 2 fast edges. |
| **9** | **Final Recall Breather (CJK-Only)** | High-tension dark-score learning card. Clean-Knowledge Bonus active. Vow 2 available. |
| **10** | **Finale Chaos Spike (`2×`)** | Base points doubled (`2×`), shop disabled, Ink Bombs pierce Level 1 Shields, dark scores remain hidden until the final ledger. |

* **Worked Example:** On Card 5, Leo sees a Recall prompt for `手紙` (previously shown on Card 2). The slot pool shifts temporarily to calmer utility perks, giving Leo clear time to recall the Japanese meaning without constant screen disruption.
* **Counterexample:** On Card 10, there is no Recall breather. Base points double, Level 1 Shields break on contact with Ink Bombs, and the shop is disabled so players cannot buy safety items right before the finish line.

---

## 3. Live Score Distribution (Z-Score) & Continuous Scaling

Every time any player's score changes, the server recalculates the lobby's statistical spread:

* **`mean` (`μ`)**: The average score of all players in the room (total of all scores divided by player count).
* **`stdDev` (`σ`)**: A number showing how spread out players' scores are from the average; `0` means every player has the exact same score.
* **`z` (Z-score)**: `(player.score - mean) / stdDev` — How many standard deviations above or below the room average a player sits (`0` is exact average, negative is behind, positive is ahead).
* **`spread`**: `maxScore - minScore` — The point gap between the 1st-place player and the last-place player.
* **`spreadFactor`**: `min(2.0, 1 + spread / 500)` — A scaling multiplier from `1.0` to `2.0` that grows as the score gap widens, capping at `2.0` once the gap hits `500` points.
* **`ratio`**: `(player.score - minScore) / (maxScore - minScore)` — A player's exact position between last place (`0.0`) and first place (`1.0`); defaults to `1.0` when all scores are tied.
* **`intraMod`**: `0.85 + 0.30 * ratio` — A smooth slider between `0.85` and `1.15` that slightly adjusts perk strength within the same tier so players do not hit a sudden jump when crossing a tier line.

### 3.1 Tier Table (v2 Tuned Values)

| Tier | Z-Score Cutoff | Whiff Rate | Max Tier Multiplier | Shop Price Factor | Score Steal Weight | Underdog Interest | Reveal Votes (Max/Perk) | Bomb Fall Speed |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Outlier Weak** | `z < -1.5σ` | `5%` | **`min(3.5, 3.0× × spreadFactor)`** | `0.10×` (90% off) | `14%` of spread | `+25%` / round | `5` (`3` max) | `1.6s` |
| **Weak** | `-1.5σ ≤ z < -0.5σ` | `15%` | `min(3.5, 2.5× × spreadFactor)` | `0.25×` (75% off) | `9%` of spread | `+15%` / round | `4` (`3` max) | `2.0s` |
| **Average** | `-0.5σ ≤ z ≤ +0.5σ` | `35%` | `2.0× × spreadFactor` (capped at `3.5×`) | `0.50×` (50% off) | `5%` of spread | `+8%` / round | `3` (`2` max) | `2.4s` |
| **Strong** | `+0.5σ < z ≤ +1.5σ` | `45%` | `1.2× × spreadFactor` | `1.00×` (Full) | `2%` of spread | `+2%` / round | `1` (`1` max) | `2.8s` |
| **Outlier Strong** | `z > +1.5σ` | **`55%`** | `1.0×` (None) | `1.30×` (+30%) | `0%` at 1st place | `0%` | `0` (`0` max) | `3.2s` |

* **2-Player Duel Fallback:** With only 2 players, Z-scores are unhelpful because both sit equally far from the average. Instead, cutoffs fall back directly to `ratio`: `<0.25` (Outlier Weak), `<0.45` (Weak), `<0.70` (Average), `<1.0` (Strong), and `1.0` (Outlier Strong).
* **Worked Example:** In a 10-player lobby, `maxScore = 600`, `minScore = 100`, `mean = 320`, and `stdDev = 120`.
  * `spread = 600 - 100 = 500`.
  * `spreadFactor = min(2.0, 1 + 500 / 500) = 2.0`.
  * Noah has `100` points: `z = (100 - 320) / 120 = -1.83` (Outlier Weak). Without the v2 cap, `3.0× × 2.0` would give `6.0×` (and in v1, `5.0× × 2.0 = 10.0×`). With the v2 cap, Noah's `maxTierMultiplier` stops cleanly at **`3.5×`**.
  * Elena has `600` points: `z = (600 - 320) / 120 = +2.33` (Outlier Strong). Under v2, Elena's whiff rate is **`55%`** (down from `80%`), so roughly 9 out of 20 spins return nothing instead of 16 out of 20.
* **Counterexample (Tied Lobby / `stdDev === 0`):** On Card 1 before anyone answers, all 10 players have `0` points. `stdDev === 0`, so the server avoids dividing by zero, sets every player to `z = 0` (**Average**), sets `ratio = 1.0`, and sets `spreadFactor = 1.0`.
* **Counterexample (Anti-Sandbagging Cap):** Priya intentionally misses Cards 1–7 so her score stays at `50` while the leader reaches `950` (`spread = 900`, `spreadFactor = 2.0`). On Card 8, even after rolling multiple multiplier perks, her tier multiplier cannot exceed **`3.5×`**. Because she missed earlier Clean-Knowledge Bonuses on Cards 5 and 7 and lacks a streak bonus, sandbagging yields fewer total points than answering correctly and using perks normally.

---

## 4. Core Round Flow & Scoring Formulas

* **Match Length:** `10` cards (`TOTAL_CARDS = 10`).

* **Base Clock (`ROUND_MS = 20000`):** Every card starts with a `20`-second base countdown. Slot machines can only be spun during this base `20s` window (`1.0s` cooldown between spins).

* **Stolen Overtime (`MAX_OVERTIME_MS = 10000`):** Time Steal perks can push a thief's deadline past the base `20s` mark by up to `+10s`. During stolen overtime, the player's slot machine locks.

* **Answer Lock-In Safety (`choice !== null`):** A state check meaning the player has already tapped an answer button for the current card. The moment `choice !== null`, the player becomes immune to incoming falling bombs, score steals, Cursor Hexes, and `Spin-All` roulette for the rest of that card.

* **Speed Multiplier (`speedMult`):** Extra points for answering quickly during the base `20s` window.

  * `timeRatio = clamp((baseDeadline - answeredAt) / 20000, 0, 1)` — Fraction of the base `20s` clock remaining when the player answered (`1.0` = instant, `0.0` = at or after `20s`).
  * `speedMult = 1.0 + (0.25 * spreadFactor * timeRatio)` — Final speed bonus multiplier.

* **Card Points Formula (v2):**

  * `cardMult = isCard10 ? 2 : 1` — Doubles base points on Card 10.
  * `horrorAdd = hasHorrorVow ? 0.4 : 0` — Flat `+0.4×` additive bonus for Horror Mode players (does **not** multiply the Z-score multiplier).
  * `totalMult = liveTierMultiplier + horrorAdd` — Combined multiplier before speed scaling.
  * `stealablePoints = round((baseAndCluePoints + streakBonus) * cardMult * totalMult * speedMult)` — Points that can be targeted by steals or short bets.
  * `cleanBonus = (isRecallCard && answeredRight) ? (hasVow2 ? 80 : 40) : 0` — Unstealable bonus awarded only on Recall Cards (`5, 7, 9`).
  * `roundPoints = stealablePoints + cleanBonus` — Total points added to the player's score.

* **Worked Example:** On Card 9 (Recall, dark scores), Marcus has Horror Mode (`+0.4×`) and Vow 2 (Recall Double-Down) active. He answers right with `10s` left on the base `20s` clock (`timeRatio = 0.5`). Assume `baseAndCluePoints = 100`, `streakBonus = 20`, `liveTierMultiplier = 1.5`, and `spreadFactor = 1.4`.

  * `totalMult = 1.5 + 0.4 = 1.9` (additive, **not** `1.5 × 1.4 = 2.1`).
  * `speedMult = 1.0 + (0.25 × 1.4 × 0.5) = 1.175`.
  * `stealablePoints = round((100 + 20) × 1 × 1.9 × 1.175) = round(267.9) = 268 pts`.
  * `cleanBonus = 80 pts` (unstealable because Vow 2 doubled the `40` bonus).
  * `roundPoints = 268 + 80 = 348 pts`.

* **Counterexample (Answering in Stolen Overtime):** Carla has `+4s` of stolen overtime and locks in her answer at `22.5s` (2.5s after `baseDeadline`). `baseDeadline - answeredAt = -2500`, so `clamp(-2500 / 20000, 0, 1) = 0`. Her `speedMult` is `1.0` (zero speed bonus), and her slot machine was already locked from `20.0s` onward.

---

## 5. Independent Slot Machine & Perks (With v2 Cleanups)

Each player spins their own private slot machine. When `spread >= 150`, pool weights automatically tilt toward **Multipliers** and **Score Steals** to help trailing players catch up.

### 5.1 Cumulative & Repeatable Perks

 1. **Cumulative Score Multiplier:**

    * Adds `25%–50%` of the remaining gap between your current multiplier and your tier's `maxTierMultiplier`. Recalculates live if your score shifts brackets mid-round.
    * **Worked Example:** Sam is in Weak (`maxTierMultiplier = 3.0×`), starts at `1.0×`, and rolls a `50%` gap boost. New multiplier = `1.0 + 0.50 × (3.0 - 1.0) = 2.0×`.
    * **Counterexample:** If Sam is already at `3.5×` (the global v2 hard cap) or is in Outlier Strong (`maxTierMultiplier = 1.0×`), the remaining gap is `0`, so rolling another multiplier adds `0×`.

 2. **Micro-Score Steal:**

    * Automatically steals `max(1, round(spread * tierPct * (1 - ratio) * intraMod))` points in cascade order: Pass 1 checks players ranked above the thief (`1st -> 2nd -> 3rd`), Pass 2 checks players below the thief.
    * **Worked Example:** With `spread = 400`, a Weak player (`tierPct = 0.09`, `ratio = 0.25`, `intraMod = 0.925`) steals `max(1, round(400 × 0.09 × 0.75 × 0.925)) = 25 pts` from the top unprotected player above them.
    * **Counterexample:** Clean-Knowledge Bonuses (`cleanBonus`) cannot be stolen. Also, if a target already locked in their answer (`choice !== null`) or has Level 2 Immunity active, the steal skips them and checks the next player in cascade order.

 3. **Asymmetric Time Steal:**

    * Removes **`-1s`** from a target's live clock (or next card's starting `20s` clock if they already answered), down to a `1s` minimum floor (`max 19s` stolen). Gives the thief **`+1s` to `+5s`** (capped at `+10s` overtime).
    * **Worked Example:** Zoe uses Time Steal on Kai while Kai has `12s` left. Kai drops to `11s`. Zoe gains `+3s`, pushing her deadline to `23s`.
    * **Counterexample:** If Kai's next-card clock has already been drained down to `1s` (the minimum floor), no more time can be taken from Kai.

 4. **Ink Bombs (Stackable, Semi-Auto):**

    * Adds 1 bomb to your inventory. Tap to drop 1 bomb into the global falling-bomb queue (`MAX_ACTIVE_BOMBS = 3`).
    * **Worked Example:** Omar stacks 2 Ink Bombs during Card 4. He fires the first immediately; it enters the global falling queue and skips Omar on Drop 1.
    * **Counterexample:** If 3 bombs are already falling on screen when Omar taps his second bomb, it waits in the FIFO queue (`💣 +1 Queued`) until an active bomb exits play.

 5. **Heavy Cursor (`4s` Hex):**

    * Targets the highest-ranked active player (`choice === null`) who is not currently hexed and is not on their `1-card` hex cooldown. On desktop, cursor follow speed drops from `18` to `2.5` (slow, sluggish movement). On mobile, buttons require a `1.5s` press-and-hold.
    * **Worked Example:** Tessa hits 1st-place Ben on Card 3. Ben's desktop cursor moves slowly for `4s`. When the hex expires, Ben receives a `1-card` hex cooldown through the end of Card 3 and all of Card 4.
    * **Counterexample:** If Owen rolls Heavy Cursor 5 seconds later on Card 3, Ben is skipped because of his active hex / `1-card` cooldown, and the hex lands on 2nd-place Aria instead.

 6. **Inverted Controls (`4s` Hex):**

    * Targets the highest-ranked eligible player (`choice === null`, not hexed, not on `1-card` hex cooldown). Desktop mirrors `X/Y` cursor coordinates; mobile swaps the `2×2` answer button layout every `1.5s` (freezing the swap while a finger is pressed down).
    * **Worked Example:** Devon on mobile gets Inverted Controls while no finger is touching the screen. After `1.5s`, buttons A/B swap with C/D.
    * **Counterexample:** If Devon is holding a button down when the `1.5s` swap timer hits, the buttons freeze in place until he lifts his finger so he does not accidentally tap the wrong answer.

 7. **Cascading Short Bets (Two-Sided Put Option):**

    * Stakes `10–25 pts` (scaled by `spread`) on the next un-shorted rival with `score > 0`. If that rival **misses**, you siphon `15%` of their pre-round score (total outgoing short drain per target capped at `35%` per round). If they **answer right**, you pay your stake to them.
    * **Worked Example:** Hana stakes `20 pts` on Liam (`200 pts` pre-round). Liam picks the wrong answer. Hana wins `round(200 × 0.15) = 30 pts` from Liam.
    * **Counterexample:** Three players short Liam in the same round (`3 × 15% = 45%`). The server caps Liam's total outgoing short loss at `35%` (`70 pts`), splitting the capped loss among the short sellers.

 8. **Multi-Player Gambler's Link:**

    * Links you to the next unlinked rival in cascade order. If you **answer right**, you earn `+25%` of their card points. If you **miss**, you pay `-50 pts` per active link.
    * **Worked Example:** Jin links to Mia and answers right. Mia scores `200` stealable points on the card. Jin earns `+50` bonus points.
    * **Counterexample:** Jin misses the card while linked to 2 rivals. Jin immediately loses `2 × 50 = -100 pts`.

 9. **Repeatable Margin Leverage (Debt + Interest) — *\[See Section 6 Critique: Merge Candidate\]*:**

    * Borrows `max(100, round(spread * 0.35))` points immediately and grants a free **AI Hint** (`Outlier Weak` gets **AI Hint + 50/50 Eliminate**). Debt compounds at **`20%` per round**; `75%` of future right-answer earnings auto-repay debt. Unpaid debt on Card 10 triggers a **Margin Call** (can push final score below `0`).
    * **Worked Example:** With `spread = 300`, Nora borrows `max(100, round(300 × 0.35)) = 105 pts` and receives an AI Hint. If she ignores repayment for 1 round, her debt grows to `105 × 1.20 = 126 pts`.
    * **Counterexample:** On Card 5 (Recall), the AI Hint part of Margin Leverage is suppressed because Recall Cards disable all lifelines.

10. **Predatory Lender (`score > 0` Required) — *\[See Section 6 Critique: Cut/Merge Candidate\]*:**

    * Transfers `min(lender.score, max(25, round(spread * 0.25)))` real points from the lender to a top vulnerable rival as a forced loan. The borrower pays `75%` of future winnings + `20%` compounding interest back to the lender.
    * **Worked Example:** Victor (`200 pts`) lends `75 pts` to Ruby (`spread = 300`). Victor temporarily holds `125 pts`; Ruby holds `75` more points plus a `75`-point debt owed to Victor.
    * **Counterexample:** If Victor has `0` or negative points (`score <= 0`), Predatory Lender cannot fire and converts to a whiff.

11. **Spin-All (Table Roulette):**

    * Forces `1` instant cooldown-free slot spin on every other active player who has not answered yet (`choice === null`).
    * **Worked Example:** On Card 4, 6 of 8 players still have `choice === null`. Eli hits Spin-All, so those 6 players each get an instant free slot spin.
    * **Counterexample:** The 2 players who already answered (`choice !== null`) are completely skipped and receive no forced spin.

### 5.2 Reusable-When-Spent Inventory Slots (1 Active at a Time)

12. **Shield & Level 2 Immunity:**

    * **Level 1 Shield:** Stays across cards until it blocks `1` falling bomb (pierced on Card 10).
    * **Level 2 Immunity:** Stays across cards until it blocks `1` falling bomb OR `1` incoming steal. Toggleable `ON/OFF` without losing the charge.
    * **`1.5s` `[ Let It Hit ]` Intercept Window:** If an incoming Score Steal would drop a Level 2 holder into a higher multiplier tier where `netGain >= max(40, 15% of spread)` AND `netGain > 2 × stolenPoints`, the UI gives them `1.5s` to click `[ Let It Hit ]`. They take the steal, keep their Level 2 charge, and claim the higher multiplier tier.
    * **Worked Example:** Tara holds Level 2 Immunity in Average (`2.0×`) with `spread = 300`. A `30`-point steal would drop her into Weak (`+85` projected point gain on her answer, so `netGain = 85`, which is `>= 45` and `> 60`). She clicks `[ Let It Hit ]`, drops 30 points, keeps her Level 2 Immunity, and gains the higher Weak multiplier.
    * **Counterexample (Card 10 Pierce):** On Card 10, a falling Ink Bomb hits Dan's Level 1 Shield. Because it is Card 10, the bomb pierces the Level 1 Shield and inks Dan anyway. (Level 2 Immunity still blocks bombs on Card 10.)

13. **Slot Lifeline:**

    * Steals an unused lifeline (`Eliminate` or `AI Hint`) in cascade order, or grants one free if none exist. Slot unlocks as soon as the lifeline is spent.
    * **Worked Example:** Rae rolls Slot Lifeline on Card 2, steals an unused `50/50 Eliminate` from 1st place, spends it immediately, and can roll another Slot Lifeline on Card 3.
    * **Counterexample:** On Recall Cards (`5, 7, 9`), Slot Lifelines cannot be activated.

14. **1-Up (Second Chance — Slot Exclusive):**

    * Clicking a wrong answer consumes the 1-Up, disables that wrong button, and lets you pick again.
    * **Worked Example:** On Card 6, Max clicks a wrong meaning with a 1-Up held. The 1-Up is consumed, that button greys out, and Max picks the correct meaning.
    * **Counterexample:** On Recall Cards (`5, 7, 9`), 1-Ups are disabled so memory checks stay genuine.

### 5.3 Special Mind-Game & Blackjack Perks

15. **Two-Sided Blackjack Overclock (Slot Perk):**

    * Enables `0.3s` rapid spinning starting at `40%` Heat (no manual off switch; ends cleanly if cooled to `0%`).
    * **Clicking adds random Heat (`+15%` to `+45%`):** Reaching **`100%` Heat** triggers **Stage 1 Overheat** (locks slot for the rest of that card, keeping all earned perks).
    * **Pausing cools randomly (`-10%` to `-30%` / sec) + drops an Overclock Hazard Bomb:** If an **Overclock Hazard Bomb** hits your unprotected cards at *any* heat percentage, it triggers **Stage 2 Breakdown** (wipes all unspent round perks and breaks the slot machine for `2` rounds).
    * **Worked Example:** Zoe activates Overclock at `40%` Heat. She clicks twice (`+25%` then `+40%`), reaching `105%` → clamped to `100%`. Stage 1 Overheat locks her slot for the rest of the card, but she keeps both perks she just rolled.
    * **Counterexample:** While pausing to cool from `70%` down toward `0%`, Zoe's own Overclock Hazard Bomb hits her unprotected cards. Stage 2 Breakdown wipes her unspent round perks and breaks her slot machine for 2 rounds. (If she had been holding a Shield, it would have blocked the hazard bomb.)

16. **Random-Spin Fate (Hidden Guarantee Override):**

    * Won during a round and assigned to any perk during the Reveal Phase. Broadcasts *"👁️ \[Player\] has sealed everyone's fate for the next card…"* without showing which perk was picked. On the next card, every rival is secretly assigned a target spin (`#1` to `#4`) where that perk is guaranteed to land.
    * **Worked Example:** During the Reveal Phase after Card 3, Owen assigns Random-Spin Fate to `Ink Bomb`. On Card 4, every rival hits a guaranteed `Ink Bomb` on one of their first 4 spins, increasing chaos across the table.
    * **Counterexample:** If a rival never spins (or answers immediately with `choice !== null`), their secret target spin never triggers on that card.

---

## 6. Design Critique: What to Remove, Merge, Keep, or Add

To keep the game readable on a `20`-second mobile clock without sacrificing depth, v2 makes four explicit design cuts/decisions:

### 6.1 Trim / Merge Overlapping Financial Perks

* **Issue:** v1 includes **Margin Leverage** (bank debt), **Predatory Lender** (player-to-player debt), **Short Bets**, and **Gambler's Link** all in the same slot pool. On a 20-second quiz clock, two separate debt mechanics with identical `20%` compounding interest and `75%` auto-repayment are confusing to tell apart.
* **v2 Recommendation:**
  * **Keep** `Short Bets` and `Gambler's Link` (fast, readable win/loss bets between two players).
  * **Merge** `Predatory Lender` into `Margin Leverage` (or move `Predatory Lender` to a rare Raid Boss reward only) so the main slot pool has only **one** debt mechanic (`Margin Leverage`).
  * **Keep total readable slot pool compact** (target 10–12 distinct icons on mobile rather than 16 competing ones).

### 6.2 Exclude Full FNaF 1 Door Open/Close/Reopen Mechanics

* **Decision:** Intentionally **excluded**.
* **Literal Reason:** Managing two physical doors (open, close, monitor power drain, reopen) requires players to take their eyes off the `20`-second CJK question for 2–4 seconds per check. That breaks language recall and turns a party quiz game into a door-clicking simulator. v2 replaces doors with the **1-Tap Edge Check** (one tap, instant feedback, zero sustained door state).

### 6.3 Skip a Separate Buckshot Roulette Cylinder Meter

* **Decision:** Intentionally **excluded**.
* **Literal Reason:** Adding a separate live/blank shell cylinder counter alongside Heat (`0–100%`), Lantern (`0–100%`), Score, Timer (`20s`), and Queue (`💣 +X`) creates too many simultaneous gauges on a phone screen. v2 reskins the **existing Blackjack Overclock** (`40% -> 100%` Heat / Hazard Bomb Breakdown) with Horror visuals instead of building a second risk meter.

### 6.4 Do NOT Attach Nen Vows to Every Mechanic

* **Decision:** Limit voluntary vows strictly to **3 high-impact vows** (Section 7).
* **Literal Reason:** If every perk, card, and shield had an optional "vow" toggle, players would spend the entire `20s` clock reading condition popups instead of playing. Three voluntary vows create memorable risk-reward decisions without cluttering the interface.

---

## 7. Selective Nen Vows (3 Total, Voluntary, High-Impact)

Every vow is **optional**. A player who ignores all 3 vows plays the standard Tandem Battle Royale rules with zero penalties.

### Vow 1: **Horror Mode** (Match-Wide Opt-In)

* **When Chosen:** Lobby / pre-match toggle (before Card 1 starts).
* **Cost / Risk:** Turns on the full Horror Mode loop (Lantern drain, edge peeks, Stage 2 Breakdown lunge, 0% Lantern blackout penalty — see Section 8).
* **Reward:** Flat **`+0.4×` additive multiplier bonus** on every right answer. It **does NOT compound** with the Z-score multiplier (`totalMult = liveTierMultiplier + 0.4`, not `liveTierMultiplier × 1.4`).
* **Worked Example:** Carlos turns on Horror Mode (`+0.4×`). On Card 4, his `liveTierMultiplier` is `2.0×`, `baseAndCluePoints = 100`, `streakBonus = 0`, `speedMult = 1.0`. His multiplier is `2.0 + 0.4 = 2.4×`, giving `240` stealable points (instead of `200`).
* **Counterexample:** Even if Carlos is at the `3.5×` Z-score cap, Horror Mode adds flat `+0.4×` to reach `3.9×` — it does **not** multiply `3.5 × 1.4 = 4.9×`. And if Carlos answers **wrong**, the `+0.4×` bonus gives `0` extra points.

### Vow 2: **Recall Double-Down** (Per Recall Card: 5, 7, 9)

* **When Chosen:** Optional toggle shown at the start of Recall Cards `5, 7, 9` before tapping an answer.
* **Cost / Risk:** Zero hints, zero lifelines, zero 1-Ups (already disabled on Recall). If **wrong**, the player drops their entire `streakBonus` to `0` AND takes a steeper Lantern hit in Horror Mode (`-35%` instead of `-25%`).
* **Reward:** If **right**, doubles the unstealable Clean-Knowledge Bonus from **`+40 pts`** to **`+80 pts`**.
* **Worked Example:** On Card 7, Lena activates Recall Double-Down (`lanternPct = 70%`). She picks the correct CJK compound `勉強` and immediately locks in **`+80` unstealable points**.
* **Counterexample:** On Card 9, Lena activates Recall Double-Down while on a `3`-card streak (`streakBonus = 60`) with `lanternPct = 50%`. She answers **wrong**. Her `streakBonus` resets to `0`, she earns `0` Clean-Knowledge Bonus, and her Horror Mode Lantern drops by `-35%` down to `15%`.

### Vow 3: **All-In Overclock** (Optional During Active Overclock)

* **When Chosen:** Optional button when Overclock is active and approaching Stage 1 Overheat.
* **Cost / Risk:** The player refuses to stop at Stage 1 Overheat. If a Hazard Bomb triggers **Stage 2 Breakdown**, that card's final multiplier resets straight to **`1.0×`** (even if they had stacked `3.5×`), plus triggers the rare **Jump-Scare Face lunge** in Horror Mode.
* **Reward:** If the player survives without Stage 2 Breakdown, they receive a **`+0.5×` next-card payout boost** on the following card.
* **Worked Example:** On Card 6, Jay is in Overclock at `85%` Heat and clicks All-In Overclock. He hits `100%` Heat (Stage 1 Overheat), avoids any Hazard Bomb, and answers right. On Card 7, he receives a **`+0.5×` payout boost** on his next right answer.
* **Counterexample:** On Card 6, Jay clicks All-In Overclock while holding `3.0×` multiplier. An Overclock Hazard Bomb lands on his unprotected cards, triggering Stage 2 Breakdown. His Card 6 multiplier immediately resets from `3.0×` down to `1.0×`, his slot breaks for `2` rounds, and in Horror Mode the Jump-Scare Face lunges across his screen.

---

## 8. Complete Horror Mode Loop (Opt-In, Simultaneous With Normal Players)

Horror Mode players and standard (non-Horror) players play in the **exact same match**, on the **exact same `20s` clock**, sharing the **exact same Z-score bell curve**, scores, bombs, and steals. Horror Mode adds personal tension layers and the flat `+0.4×` Vow 1 bonus.

### 8.1 `lanternPct` State Field (`0` to `100`)

* **`lanternPct`**: A percentage number from `0` (pitch dark) to `100` (full bright light) that controls how brightly the player's table and hanging lightbulb are lit. Starts at `100` on Card 1.

| Event | `lanternPct` Change | Notes |
| :--- | :--- | :--- |
| **Slot Spin** | **`-10%` to `-15%`** | Drains slightly more when spinning fast in Overclock. |
| **Wrong Answer or Bomb Hit** | **`-25%`** | `-35%` if wrong with Vow 2 (Recall Double-Down) active. |
| **Hesitation Past `10s`** | **`-3%` / sec** | Only drains between `10.0s` and `20.0s` while `choice === null`. |
| **Right Answer** | **`+20%`** | Standard recovery reward. |
| **Fast Right Answer (`<6s`)** | **`+10%`** (bonus) | Stacks with Right Answer (`+30%` total) and pushes peeking edges back. |
| **Paddle Parry** | **`+10%`** | Rewards blocking/bouncing bombs during Horror Mode. |
| **Valid 1-Tap Edge Check** | **`+15%`** + brief silence | Only triggers when tapping an edge where a threat is actively peeking. |
| **Empty 1-Tap Edge Check** | **`-5%`** | Penalty for panic-tapping an empty edge. |

* **Worked Example:** Nina starts Card 4 with `lanternPct = 60%`. She spins twice (`-12%`, `-10%` → `38%`), taps the peeking left edge (`+15%` → `53%`), and answers right in `4.8s` (`+20%` right + `+10%` fast → `83%`).
* **Counterexample (Hesitation + Wrong Answer):** Nina sits at `40%` and waits until `15s` before tapping (`-15%` hesitation drain → `25%`). She then taps the wrong answer (`-25%` → `0%`), triggering the `0%` Lantern penalty state.

### 8.2 Per-Card Escalation

| Cards | Active Edges | Creep Speed | Special Rules |
| :--- | :--- | :--- | :--- |
| **1–3** | `1` slow edge (left OR right) | Slow | Calm warmup; easy to read CJK characters and learn the edge-check tap. |
| **4–7** | `2` edges (left AND right) | Medium-fast | Threats can alternate sides; faster right answers help push them back. |
| **8–10** | `2` edges | Fast | Dark scores active; Card 10 finale doubles base points (`2×`) and pierces Level 1 Shields. |

### 8.3 1-Tap Edge Check (Flash Corner)

* Only the **left edge** and **right edge** of the screen can have a peeking threat. No top/bottom doors exist.
* **Valid Peek Tap:** Player taps an edge where `edgeState` shows an active peek. Server flashes a dark silhouette for `~0.25s`, plays a `~1s` audio stinger, recoils the threat back to idle, awards **`+15%` Lantern**, and triggers `1.5s` of brief silence so the player can refocus on the CJK prompt.
* **Empty Edge Tap:** Player taps an edge with no active peek. Server deducts **`-5%` Lantern** and plays a soft dry click.
* **Fast Right Answer Pushback:** Answering right in `<6s` automatically recoils any active peeking edge back to idle without needing an edge tap.
* **Worked Example:** On Card 5, `leftEdge` starts peeking (`activePeekSide = 'left'`). Sam taps the left edge: silhouette flashes, `~1s` stinger plays, threat resets, Sam gains `+15%` Lantern, and audio goes quiet for `1.5s`.
* **Counterexample (Empty Edge Tap):** Nothing is peeking on the right edge (`activePeekSide = 'none'` or `'left'`). Sam panics and taps the right edge anyway. Nothing flashes, and Sam loses **`-5%` Lantern**.

### 8.4 Reveal Phase (Freeze Safety)

* During the existing `10s` Reveal Phase safety timer:
  * **Freeze** all `lanternPct` drain.
  * **Freeze** all jumpscares and edge peeks.
  * Keep dim lighting, a subtle edge flicker, and a low continuous background hum (**`drone`** — a steady, quiet buzzing/hum sound with no sudden loud hits) so players can safely review the CJK answer, inspect Threat Badges, and spend Reveal Votes.
* **Worked Example:** When Card 4 ends, Paul is at `10%` Lantern. During the `10s` Reveal Phase, his Lantern stays frozen at `10%` with dim lighting and a quiet `drone` sound so he can read the correct meaning of `汽車`.
* **Counterexample:** Even if a player sits idle for the full `10s` Reveal Phase with `5%` Lantern, no jumpscare fires and `lanternPct` does not drop to `0%`.

### 8.5 Horror Overclock (Reskin of Blackjack Overclock)

* Instead of adding a new cylinder/chamber meter, Horror Mode visually reskins the existing **Blackjack Overclock**:
  * **Stage 1 Overheat (`100%` Heat):** Bulb flickers rapidly red-white; slot locks for the rest of the card.
  * **Stage 2 Breakdown (Overclock Hazard Bomb hit):** Triggers the rare **Jump-Scare Face lunge** alongside the perk wipe and `2`-round slot break.

### 8.6 Penalty State at `0%` Lantern

* **Trigger:** `lanternPct === 0` during active gameplay (never during Reveal Phase).
* **Effect:** Rare **Jump-Scare Face** lunge (`~0.8s`), brief screen blackout (`~1.2s`), and loss of that card's Horror `+0.4×` bonus (and any active streak bonus if paired with a wrong answer). Lantern resets to **`30%`** afterward so the player is not trapped at `0%`. **Never eliminates the player.**
* **Worked Example:** On Card 6, Tariq drops to `0%` Lantern after taking a bomb hit. The Jump-Scare Face flashes for `0.8s`, the screen blacks out briefly, his Card 6 `+0.4×` Horror bonus is canceled, and his Lantern resets to `30%` for recovery.
* **Counterexample:** Tariq never gets kicked to a spectator screen and still plays Cards 7 through 10 normally.

---

## 9. Visual, Audio & Multiplayer Performance Spec (Prioritized Build Order)

Build assets in this exact priority order so gameplay readability and performance come first:

1. **Priority 1 — Creepy Hands (3 Poses Only):**

   * Reuse a single rigged or 3-frame hand asset mapped directly to real game states:
     * **Reaching:** Shown during an active edge peek or incoming score steal.
     * **Holding a Card:** Shown while waiting for a player's answer or during Reveal.
     * **Open Palm / Pointing:** Shown during slot spins, lock-on targeting, or Heavy Cursor hexes.
   * **Worked Example:** When `activePeekSide === 'left'`, the Reaching hand slides slightly past the left screen border.
   * **Counterexample:** During the calm center card read on Card 1 with no threats, no hands cover the CJK text.

2. **Priority 2 — Card Table Scene + Hanging Lightbulb:**

   * A single hanging lightbulb above a green felt card table. Bulb brightness and sway angle map directly to `lanternPct` (`100%` = bright/steady, `20%` = dim/wider sway).
   * **Readability Hard Rule:** Keep the center green felt completely clean, flat, and low-contrast so Chinese/Japanese characters stay crisp and high-contrast on small mobile screens.
   * **Worked Example:** At `lanternPct = 30%`, the bulb swings gently and darkens the outer table corners while the center card panel stays readable.
   * **Counterexample:** Never overlay heavy vignette noise, moving cracks, or dark shadows directly on top of the 4 answer buttons.

3. **Priority 3 — Silhouette Players (Waiting Room Seats):**

   * Simple dark silhouette shapes occupying waiting-room seats around the table while players join (works cleanly for both real players and `TARGET_BELL_CURVE_POP = 20` bots).
   * **Worked Example:** In a 4-human lobby with 16 bots, the waiting screen renders lightweight silhouettes around the table edge rather than 20 unique 3D avatars.
   * **Counterexample:** Do not load unique custom character meshes per bot; silhouettes share one lightweight asset.

4. **Priority 4 — Jump-Scare Face (Rare Events Only):**

   * Reserved strictly for rare high-impact failures: hitting **`0%` Lantern** or triggering **Stage 2 Breakdown** in Horror Overclock.
   * **Worked Example:** A player completes a normal Horror Mode match staying above `15%` Lantern and avoiding Stage 2 Breakdown — they may see zero jumpscares, keeping it genuinely rare when it does happen.
   * **Counterexample:** Never trigger the Jump-Scare Face on ordinary wrong answers, empty edge taps, or normal falling Ink Bombs.

5. **Priority 5 — Optional Local-Only Doom-Style Mugshot (Muted Mobile Accessibility):**

   * One shared cached sprite sheet rendered strictly on the client. Eyes glance left or right toward the active peeking edge so players playing **muted on mobile** can still tell which side to tap without relying on audio.
   * Piggybacked as a single tiny integer state (`mugshotState`: `0`–`4`) inside existing `250ms` state snapshots (zero extra network packets):
     * `0` = Idle / neutral
     * `1` = Glance left (`activePeekSide === 'left'`)
     * `2` = Glance right (`activePeekSide === 'right'`)
     * `3` = Stressed / Overheat / low Lantern (`<25%`)
     * `4` = Hit / Jump-Scare recoil
   * **Worked Example:** Muted player on a bus sees the mugshot eyes snap to `1` (left) and taps the left edge for `+15%` Lantern.
   * **Counterexample:** Non-Horror players ignore `mugshotState` entirely (stays `0` or hidden to save visual space).

6. **Priority 6 — Antique Playing Card Prop (Optional Polish):**

   * Decorative card-back / border texture used solely for **Recall Cards (`5, 7, 9`)** and card flips.
   * **Worked Example:** When Card 5 begins, the antique back flips to show a clean low-contrast face for the CJK compound.
   * **Counterexample:** Never put ornate antique textures behind the CJK characters themselves.

---

## 10. Global Falling Bombs & Dynamic Paddle Physics

* **Screen Cap & FIFO Queue:** Maximum **`3` falling bombs** on screen simultaneously (`MAX_ACTIVE_BOMBS = 3`, shared across thrown bombs and Overclock hazard bombs). Extra bombs wait in a first-in, first-out queue (`💣 +X Queued`).

* **Thrower Immunity & Rebounds:** `bounceCount` is an integer counting how many times a bomb has been parried (`0` on the first drop, `+1` per parry). When `bounceCount === 0`, a thrown bomb skips its thrower. Once parried (`bounceCount >= 1`), it rebounds onto **all screens** (including the thrower) at the **lowest-ranked parrier's speed**.

* **Dynamic Paddle Width:** Scales live from **`34%`** (last place) to **`14%`** (1st place) via `round(34 - 20 * ratio)`.

* **Wave Resolution Priority:**

  1. **Any `HIT_CARDS`:** Inks unprotected victims (`4s` visual ink + **`3s` button click lockout**), breaks blocking shields, and exits play (overriding parries).
  2. **Else any `SHIELD_BLOCK`:** Breaks blocking shields and exits play.
  3. **Else any `PADDLE_PARRY`:** Rebounds bomb (`bounceCount + 1`), preserves parrier's answer streak on a miss, awards **`+10%` Lantern** in Horror Mode, and awards **`+25 pts` + instant slot cooldown reset** if the thrower self-catches their own rebound.

* **Worked Example:** Omar throws an Ink Bomb (`bounceCount = 0`). It skips Omar on Drop 1. Bottom-ranked Nia (`ratio = 0.0`, wide `34%` paddle) parries it (`bounceCount = 1`). It drops again onto everyone at Nia's slow speed (`1.6s`). Omar catches his own rebound with his paddle: he earns **`+25 pts`**, resets his slot cooldown instantly, and gains `+10%` Lantern if in Horror Mode.

* **Counterexample:** If 1 player fails to parry and gets `HIT_CARDS` while 3 other players successfully hit `PADDLE_PARRY` on the exact same wave, **`HIT_CARDS` takes priority**: the victim gets inked (`3s` button lockout) and the bomb exits play without rebounding.

---

## 11. Stealth Learning, Reveal Voting, Game Director & Bots

* **CJK-Only Recall Cards (`5, 7, 9`):** Uses previously seen words with **lifelines and 1-Ups disabled**. Prompts are English gap-fills or definitions; choices are CJK characters only (`手紙`, `勉強`, `汽車`, `湯`) or Character Component Assembly (`手` + `紙`).
* **Reveal Phase (All-Player Ready + `10s` Safety Timer):**
  * **Threat Badges:** `⚡ Speed Demon` (`<4s` avg), `🗡️ Saboteur` (top chaos points), `🔥 Hot Streak` (`3+` streak).
  * **Rival Target Lock-On:** Pick `1` rival crosshair to direct your first single-target attack next round onto them (capped at `1` incoming lock-on hit per player per round to prevent dogpiles).
  * **Private Slot-Weight Votes:** Spend `0–5` tier votes (each vote adds `+8%` perk weight and `-2%` whiff rate on the next card).
* **End-of-Game Ledger:** Keeps debt/short math silent during the live match and displays a full round-by-round breakdown on the final leaderboard.
* **Retention & Meta Perks (Gameplay Only, Zero Cosmetics):** Practice Mastery & Daily Streak grant `+1` permanent Reveal Slot Vote or a Card 1 Level 1 Shield. Table Loyalty grants `+1` Reveal Vote on Game 2, and `+1` Reveal Vote + starting Level 1 Shield on Game 3+. Ranked Elo climbs from **Bronze** to **Grandmaster**.
* **AI Game Director:** Steers decks toward **False Friends & Recall** if top players exceed `70%` clean accuracy, or toward **True Friends** if chaos points exceed `70%`. Triggers a `3-whiff` pity guarantee for trailing players. Spawns a **Raid Boss** on Cards 3–7 when 1st place leads by `>250 pts` — a non-immune high-value bonus target that scatters `25%` of its score when reached by 1st place.
* **Auto-Scaling Bot Roster (`TARGET_BELL_CURVE_POP = 20`):** Spawns up to `19` bots in small rooms so the Z-score distribution stays smooth. Removes bots between rounds (refunding any active player loans) as humans join.

---

## 12. Synergies & Component Interaction Map

These seven interactions show how separate systems combine directly into one cohesive loop:

| Connected Systems | Concrete Interaction |
| :--- | :--- |
| **1. Horror Mode + Edge Check + Doom Mugshot** | Audio players hear the peek sound; muted mobile players watch `mugshotState` (`1` = glance left, `2` = glance right), tap the correct edge, get `+15%` Lantern, and trigger `1.5s` of silence to read CJK characters. |
| **2. Horror Mode + Blackjack Overclock** | Overclock reuses the existing Heat bar (`40% -> 100%`) as the Horror tension mechanic. Clicking **Vow 3 (All-In Overclock)** stacks a `+0.5×` next-card boost onto the Horror risk, and Stage 2 Breakdown fires the rare Jump-Scare Face lunge. |
| **3. Level 2 Immunity `[Let It Hit]` + Z-Score Bracket Drop** | Taking a small steal intentionally drops a player into a lower Z-score tier (`Average -> Weak`), raising their `maxTierMultiplier` while keeping their Level 2 charge intact for a bigger threat like Card 10's piercing bomb. |
| **4. Recall Cards (`5, 7, 9`) + Clean-Knowledge Bonus + Vow 2** | Unstealable `+40` (or `+80` with Vow 2) guarantees genuine vocabulary study pays off even in a high-steal lobby. Pairing Vow 2 with Horror Mode raises the penalty for guessing wrong (`-35%` Lantern + streak wipe). |
| **5. Paddle Parry + Thrower Self-Catch + Slot Cooldown Reset** | Parrying a bomb saves your streak AND awards `+10%` Lantern in Horror Mode. If the thrower catches their own rebound, they get `+25 pts` + instant slot cooldown reset, turning defense directly back into offense. |
| **6. Game Director + Raid Boss + Dark Scores (`8–10`)** | Cards 3–7 Raid Boss prevents runaway leads before dark scores start on Card 8. Once scores hide on Cards 8–10, Threat Badges still warn players who is dangerous without exposing exact numeric rankings. |
| **7. Creepy Hands + Hanging Bulb + Muted Mobile Accessibility** | The lightbulb (`lanternPct`) handles peripheral tension, the Reaching hand frames the active edge, and the center green felt stays clean so CJK characters stay fast to read on phones. |

---

## 13. Claude Code Spec-Driven Development Appendix

### 13.1 Exact State Fields to Add (`src/server/room-logic.js`)

```js
// Per-player fields added in createPlayerState()
{
  // v2 Anti-Sandbagging & Balance
  hexCooldownCard: -1,          // Last card index where this player cannot be hexed again (-1 = none)
  cleanKnowledgeTotal: 0,       // Lifetime unstealable Recall bonus points earned this match

  // v2 Selective Nen Vows
  hasHorrorVow: false,          // Vow 1: match-wide opt-in (+0.4x flat additive bonus)
  hasVow2Active: false,         // Vow 2: true on Recall Card (5, 7, 9) when opted in
  hasVow3AllIn: false,          // Vow 3: true when player clicked All-In during Overclock
  nextCardOverclockBoost: 0,    // +0.5 if player survived Vow 3 on the previous card

  // v2 Horror Mode State (active only when hasHorrorVow === true)
  lanternPct: 100,              // 0 to 100 lighting percentage
  activePeekSide: 'none',       // 'none' | 'left' | 'right'
  peekStartedAt: null,          // Timestamp (ms) when current edge peek started
  silenceUntil: 0,              // Timestamp (ms) when post-tap brief silence ends
  horrorBlackoutUntil: 0,       // Timestamp (ms) when 0% Lantern blackout ends
  horrorBonusCanceled: false,   // True if 0% Lantern occurred on current card
  mugshotState: 0               // 0=idle, 1=glanceLeft, 2=glanceRight, 3=stressed, 4=hit
}

// Per-room helper constants
const OUTLIER_STRONG_WHIFF_RATE = 0.55;      // Softened from 0.80
const MAX_GLOBAL_TIER_MULTIPLIER = 3.5;      // Hard cap to prevent sandbagging
const RECALL_CLEAN_BONUS_BASE = 40;          // Unstealable base on Cards 5, 7, 9
const RECALL_CLEAN_BONUS_VOW2 = 80;          // Unstealable doubled bonus with Vow 2
const HORROR_FLAT_VOW_ADD = 0.4;             // Additive only, never multiplies Z-score
const VOW3_NEXT_CARD_BOOST = 0.5;            // Earned after surviving All-In Overclock
const LANTERN_BLACKOUT_RESET = 30;           // Lantern resets to 30% after 0% hit
```

* **Plain-English Glossary of New Fields:**
  * `hexCooldownCard`: Stores the card number through which the player is protected from another Cursor Hex so leaders cannot be chain-locked.
  * `cleanKnowledgeTotal`: Tracks total unstealable bonus points earned from Recall Cards (`5, 7, 9`).
  * `hasHorrorVow`, `hasVow2Active`, `hasVow3AllIn`: Boolean flags tracking whether the player opted into Vow 1, Vow 2, or Vow 3.
  * `nextCardOverclockBoost`: Holds the `+0.5` payout bonus earned from surviving Vow 3 on the previous card.
  * `lanternPct`: Player's lighting percentage from `0` to `100`.
  * `activePeekSide`: Tells the client which edge (`'left'`, `'right'`, or `'none'`) currently has an active threat.
  * `horrorBonusCanceled`: Marks whether hitting `0%` Lantern canceled the `+0.4×` Horror bonus for the current card.
  * `mugshotState`: Tiny `0–4` integer piggybacked on existing snapshots to animate the local Doom-style mugshot.

### 13.2 Bot AI Updates (`src/server/bot-ai.js`)

* **Vow 1 (`hasHorrorVow`):** Disabled for standard bell-curve bots by default (or enabled on `~20%` of bots when a human enables Horror Mode) so solo Horror rooms have comparable pace.
* **Vow 2 (`hasVow2Active`):** Bots with high clean accuracy (`>65%`) opt in `~40%` of the time on Recall Cards; lower-accuracy bots opt in `~10%`.
* **Vow 3 (`hasVow3AllIn`):** Bots opt in `~30%` of the time when in Overclock and trailing (`z < 0`).
* **Edge Checks:** Horror bots tap the active edge with a `1.2s–2.8s` reaction delay and accidentally empty-tap `~10%` of the time.

### 13.3 Deterministic Per-Tick & Per-Phase Resolution Order

1. **Per-Tick (`250ms` batch cadence, Active Round only):**
   1. Advance base `20s` clock and stolen overtime deadlines.
   2. Apply hesitation Lantern drain (`-3%/s`) for Horror players with `choice === null` after `10.0s`.
   3. Update `activePeekSide` schedule according to card tier (Cards `1–3` slow single edge; `4–7` two edges; `8–10` fast two edges) unless `now < silenceUntil`.
   4. Check `lanternPct === 0` → fire blackout penalty, set `horrorBonusCanceled = true`, set `mugshotState = 4`, reset `lanternPct = 30`.
   5. Update `mugshotState` (`4` if hit/blackout, `1` if left peek, `2` if right peek, `3` if Heat `>= 80%` or `lanternPct < 25%`, else `0`).
   6. Resolve active bomb wave (`HIT_CARDS` > `SHIELD_BLOCK` > `PADDLE_PARRY`).
2. **On Answer Lock-In (`choice !== null`):**
   1. Lock player out of incoming bombs, steals, hexes, and `Spin-All`.
   2. Compute `timeRatio` and `speedMult` strictly against `baseDeadline` (never overtime).
   3. Compute `totalMult = min(3.5, liveTierMultiplier) + (hasHorrorVow && !horrorBonusCanceled ? 0.4 : 0) + nextCardOverclockBoost`.
   4. Compute `stealablePoints` and separate `cleanBonus` (unstealable).
   5. Update Horror Lantern (`+20%` right, `+10%` fast `<6s` + pushback, `-25%` wrong or `-35%` wrong with Vow 2).
3. **On Reveal Phase Entry (`10s` safety timer):**
   1. Clear `activePeekSide = 'none'`.
   2. Freeze all `lanternPct` drain and disable jumpscares.
   3. Apply Reveal Votes, Threat Badges, and optional Rival Target Lock-On.
4. **On Card Advance:**
   1. Clear `hasVow2Active`, `hasVow3AllIn`, and `horrorBonusCanceled`.
   2. Carry over `nextCardOverclockBoost` if earned on the card just finished, then consume it once scored.
   3. Set `nextCard` dark-score visibility flag (`cardIndex >= 8`).

### 13.4 Network Payload Changes (`250ms` Snapshots)

Add only these compact fields per player inside the existing batched snapshot (no new socket events or extra timers needed):

```js
// Added to snapshot.players[id]
{
  l: player.lanternPct,        // integer 0..100
  p: peekCode,                 // 0='none', 1='left', 2='right'
  m: player.mugshotState,      // integer 0..4
  h: player.hasHorrorVow ? 1 : 0,
  c: player.cleanKnowledgeTotal
}
```

* **Opponent Privacy on Cards 8–10:** Keep `score` hidden from opponents on dark-score cards, and do **not** leak `cleanKnowledgeTotal` of opponents until the final ledger.

### 13.5 Critical Edge-Case Guards

* `if (stdDev === 0)` → Everyone is `Average` (`z = 0`, `ratio = 1.0`, `spreadFactor = 1.0`). No division by zero.
* `if (players.length === 2)` → Use `ratio` cutoffs instead of Z-score cutoffs.
* `if (player.choice !== null)` → Block bombs, steals, Cursor Hexes, and `Spin-All` on that player.
* `if (cardIndex === 10)` → Level 1 Shields are pierced by falling Ink Bombs; shop is disabled; base points multiply by `2`.
* `if (phase === 'REVEAL')` → Freeze `lanternPct` drain, disable edge peeks, and suppress Jump-Scare Face.
* `if (now < player.silenceUntil)` → Suppress new edge peeks until brief silence expires.
* `if (isRecallCard)` → Disable lifelines, AI Hints, and 1-Ups (even if granted by Margin Leverage).
* `if (stealTarget)` → Never deduct from `cleanKnowledgeTotal` or `cleanBonus`.
* `if (player.hexCooldownCard >= cardIndex)` → Skip player when picking Cursor Hex targets.
* **Clamp Guards:** `lanternPct = clamp(lanternPct, 0, 100)`, `liveTierMultiplier = min(3.5, liveTierMultiplier)`, `timeRatio = clamp((baseDeadline - answeredAt) / 20000, 0, 1)`.

### 13.6 Invariant Tests Claude Code Should Write First

 1. **Zero Division & Tied Lobby:** Verify `stdDev === 0` assigns every player `Average` (`z = 0`, `spreadFactor = 1.0`) without `NaN` or `Infinity`.
 2. **No Mid-Match Elimination:** Simulate 10 cards with a player hitting `0%` Lantern 3 times and dropping to `-200` score; assert player remains active on Card 10 and is counted in `mean`/`stdDev`.
 3. **Anti-Sandbagging Cap:** Simulate `spread = 1200` (`spreadFactor = 2.0`); assert no player's `liveTierMultiplier` exceeds `3.5`.
 4. **Horror Vow Additive Only:** Assert a player at `3.5×` with `hasHorrorVow = true` gets `totalMult = 3.9` (not `4.9`).
 5. **Clean-Knowledge Unstealable:** Award `+40` (and `+80` with Vow 2) on Card 5; apply maximum Micro-Score Steal and Short Bets; assert `cleanKnowledgeTotal` does not decrease.
 6. **Card 10 Pierce:** Drop an Ink Bomb on a player with Level 1 Shield on Card 10; assert shield breaks and victim receives `3s` click lockout. Repeat with Level 2 Immunity and assert victim is blocked.
 7. **Hex Cooldown:** Hex player A on Card 3; attempt to hex player A again on Card 3 and Card 4 while player B is eligible; assert player B is targeted instead.
 8. **Stolen Overtime Speed Zero:** Lock in an answer at `baseDeadline + 2000`; assert `speedMult === 1.0`.
 9. **Reveal Phase Freeze:** Enter Reveal Phase at `lanternPct = 5`; advance clock `10000ms`; assert `lanternPct === 5`, `activePeekSide === 'none'`, and zero jumpscares fired.
10. **Edge Check Math:** Tap peeking edge → assert `lanternPct` increases by `+15` (clamped at `100`) and `silenceUntil > now`. Tap empty edge → assert `lanternPct` decreases by `-5` (clamped at `0`).
11. **Vow 3 All-In Reset:** Trigger Stage 2 Breakdown with `hasVow3AllIn === true` and `liveTierMultiplier = 3.0`; assert multiplier resets to `1.0` and slot breaks for `2` rounds.
12. **Bomb Wave Priority:** Fire 1 wave where Player A triggers `HIT_CARDS` and Player B triggers `PADDLE_PARRY`; assert bomb does not rebound and Player A gets inked.