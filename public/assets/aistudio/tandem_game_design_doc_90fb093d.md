# Tandem Battle Royale — Complete Game Design Document (GDD)

## 1. Core Vision & Balance Pillar
* **Target Loop:** A Mario Kart-style multiplayer party battler built around Chinese × Japanese "false friends" (and expandable to phonetic/visual traps and international language pairs).
* **65% Battle Royale Chaos / 35% Stealth CJK Learning:** Designed for a **~50/50 win rate** between book-smart polyglots (who win via fast recall and streak multipliers) and zero-knowledge guerrilla players (who win via risk-reward mechanics, steals, paddle parries, and memory callbacks).
* **Architecture:** Framework-agnostic pure JS game rules (`src/server/room-logic.js` + `src/server/bot-ai.js`) compatible with both **Node.js + Socket.IO + PostgreSQL** and **Devvit Redis + Realtime**.

---

## 2. Live Bell-Curve (Z-Score) & Continuous Ratio Scaling
Every score change recalculates lobby mean (`μ`), standard deviation (`σ`), and live spread (`spread = maxScore - minScore`, `spreadFactor = min(2.0, 1 + spread / 500)`).

* **Normalized Deficit Ratio:** `ratio = (score - minScore) / (maxScore - minScore)` (default `1.0` when tied).
* **Intra-Bucket Interpolation:** `intraMod = 0.85 + 0.30 * ratio` (eliminates sharp cliffs between two players in the same tier).
* **Edge Cases:** When `stdDev === 0`, everyone sits in **Average** (`z = 0`). In 2-player duels, cutoffs fall back to `ratio` (`<0.25`, `<0.45`, `<0.70`, `<1.0`, `1.0`).

| Tier | Z-Score Cutoff | Whiff Rate | Max Tier Multiplier | Shop Price Factor | Score Steal Weight | Underdog Interest | Reveal Votes (Max/Perk) | Bomb Fall Speed |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Outlier Weak** | `z < -1.5σ` | `5%` | `5.0× × spreadFactor` | `0.10×` (90% off) | `14%` of spread | `+25%` / round | `5` (`3` max) | `1.6s` |
| **Weak** | `-1.5σ ≤ z < -0.5σ` | `15%` | `3.0× × spreadFactor` | `0.25×` (75% off) | `9%` of spread | `+15%` / round | `4` (`3` max) | `2.0s` |
| **Average** | `-0.5σ ≤ z ≤ +0.5σ` | `35%` | `2.0× × spreadFactor` | `0.50×` (50% off) | `5%` of spread | `+8%` / round | `3` (`2` max) | `2.4s` |
| **Strong** | `+0.5σ < z ≤ +1.5σ` | `60%` | `1.2× × spreadFactor` | `1.00×` (Full) | `2%` of spread | `+2%` / round | `1` (`1` max) | `2.8s` |
| **Outlier Strong** | `z > +1.5σ` | `80%` | `1.0×` (None) | `1.30×` (+30%) | `0%` at 1st place | `0%` | `0` (`0` max) | `3.2s` |

---

## 3. Core Round Flow & Scoring Formulas
* **Match Structure:** `10` cards per live match. Scores go **"in the dark"** (exact numeric scores hidden for opponents, though private tier badges and Threat Badges remain visible) on **Cards 8, 9, and 10**. **Card 10** awards **double base points (`2×`)**, disables the shop, and lets Ink Bombs pierce **Level 1 Shields**.
* **Base Clock & Stolen Overtime:** `20s` base window (`ROUND_MS = 20000`). Slot machines operate **only during the base 20s window** (`1.0s` cooldown) and lock during stolen overtime (`+10s` max overtime cap per card).
* **Answer Lock-In Safety:** Once a player locks in an answer (`choice !== null`), they are safe from incoming falling bombs, steals, Cursor Hexes, and `Spin-All` roulette.
* **Spread-Scaled 20s Speed Multiplier:** Measured strictly against the base 20s timer (`0` speed bonus if answered in stolen overtime):
  * `timeRatio = clamp((baseDeadline - answeredAt) / 20000, 0, 1)`
  * `speedMult = 1.0 + (0.25 * spreadFactor * timeRatio)`
* **Card Points Formula:** `roundPoints = round((baseAndCluePoints + streakBonus) * (isCard10 ? 2 : 1) * liveTierMultiplier * speedMult)`

---

## 4. Independent Slot Machine & Financial Risk-Reward Perks
Each player spins their own private slot machine. Dynamic pool weights shift toward **Multipliers** and **Score Steals** whenever `spread >= 150`.

### A. Cumulative & Repeatable Perks
1. **Cumulative Score Multiplier:** Adds `25%–50%` of the remaining gap up to your current Z-score tier's `maxTierMultiplier`. Recalculates live (both up and down) if your score shifts brackets mid-round.
2. **Micro-Score Steal:** Automatically steals `max(1, round(spread * tierPct * (1 - ratio) * intraMod))` points via cascade (**Pass 1:** `1st -> 2nd -> 3rd` down to thief; **Pass 2:** below thief downward), skipping Level 2 Immunity.
3. **Asymmetric Time Steal:** Drains **`-1s`** from the target's live clock (or next card's starting `20s` clock if they already answered, down to a `1s` minimum floor / max `19s` stolen), while granting the thief **`+1s` to `+5s`** (up to `+10s` overtime).
4. **Ink Bombs (Stackable, Semi-Auto):** Stack in inventory and fire `1` per click into the global falling-bomb queue.
5. **Heavy Cursor (`4s` Hex):** Targets highest-ranked un-hexed active player (`choice === null`). On desktop, lowers 3D hand follow speed (`18 -> 2.5`) so the cursor drags through honey; on mobile, requires a `1.5s` press-and-hold on buttons.
6. **Inverted Controls (`4s` Hex):** Mirrors 3D hand `X/Y` coordinates on desktop (routing clicks to visual fingertip) and swaps the `2×2` button grid every `1.5s` on mobile (freezing swap while a finger is pressed down).
7. **Cascading Short Bets (Two-Sided Put Option):** Stakes `10–25 pts` (spread-scaled) on the next un-shorted opponent with `score > 0`. If that target **misses**, you siphon `15%` of their pre-round score (total outgoing short drain per target capped at `35%` per round); if they **answer right**, you forfeit your stake to them.
8. **Multi-Player Gambler's Link:** Links to the next unlinked player in cascade order. If you **answer right**, earn `+25%` of every linked target's card points; if you **miss**, pay `-50 pts` per active link.
9. **Repeatable Margin Leverage (Debt + Interest):** Borrows `max(100, round(spread * 0.35))` points immediately and grants a free **AI Hint** (`Outlier Weak` gets **AI Hint + 50/50 Eliminate**). Debt compounds at **`20%` per round**; `75%` of future right-answer earnings auto-repay debt. Unpaid debt on Card 10 triggers a **Margin Call** (allowing true negative scores on the final leaderboard).
10. **Predatory Lender (`score > 0` Required):** Transfers `min(lender.score, max(25, round(spread * 0.25)))` real points to the top vulnerable target in cascade order as a forced loan—the borrower pays `75%` of future winnings + `20%` compounding interest directly to the lender.
11. **Spin-All (Table Roulette):** Forces `1` instant cooldown-free slot spin on every other active player who hasn't answered yet (`choice === null`).

### B. Reusable-When-Spent Inventory Slots (1 Active At a Time)
12. **Shield & Level 2 Immunity:**
    * **Level 1 Shield:** Persistent across cards until it absorbs `1` falling bomb (pierced on Card 10).
    * **Level 2 Immunity:** Persistent `1-charge` barrier across cards blocking `1` falling bomb OR `1` incoming steal. Toggleable `ON/OFF` freely without losing the charge.
    * **`1.5s` `[ Let It Hit ]` Intercept Window:** When an incoming Score Steal would drop a Level 2 holder into a higher multiplier bracket with `netGain >= max(40, 15% of spread)` and `netGain > 2 × stolenPoints`, the server prompts them for `1.5s` to drop their guard, take the steal, and keep their Level 2 charge intact.
13. **Slot Lifeline:** Steals an unused lifeline (`Eliminate` or `AI Hint`) in cascade order or grants one free. Unlocks immediately once spent.
14. **1-Up (Second Chance — Slot Exclusive):** Clicking a wrong answer consumes the 1-Up, disables that wrong choice, and lets you pick again (disabled on CJK Recall cards). Unlocks immediately once spent.

### C. Special Mind-Game & Blackjack Perks
15. **Two-Sided Blackjack Overclock (Slot Perk):**
    * Activates `0.3s` rapid spinning starting at `40%` Heat (no manual off switch; re-rollable if it cools out cleanly to `0%`).
    * **Clicking Adds Random Heat (`+15%` to `+45%`):** Hitting **`100%` Heat** triggers **Stage 1 Overheat** (locks slot for the rest of the current card, keeping earned perks).
    * **Pausing Cools Randomly (`-10%` to `-30%` / sec) + Drops Overclock Hazard Bomb:** Dropping to **`0%` Heat** ends Overclock early. If an **Overclock Hazard Bomb** hits your unprotected cards at *any* heat %, it triggers **Stage 2 Breakdown** (wipes all unspent round perks and breaks the slot machine for `2` rounds).
16. **Random-Spin Fate (King Crimson Override):**
    * Won during a round and applied to any perk during the Reveal Phase. Broadcasts *"👁️ [Player] has sealed everyone's fate for the next card…"* without revealing which perk was marked.
    * On the next card, every rival player is secretly assigned a target spin (`#1` to `#4`) where that fated perk is guaranteed to land.

---

## 5. Global Falling Bombs & Dynamic Paddle Physics
* **Screen Cap & FIFO Queue:** Maximum **`3` falling bombs** on screen simultaneously (`MAX_ACTIVE_BOMBS = 3`, shared across thrown bombs and Overclock hazard bombs); excess bombs wait in a FIFO queue (`💣 +X Queued`).
* **Thrower Immunity & Rebounds:** Thrown bombs skip the thrower on Drop 1 (`bounceCount === 0`). If parried, they rebound onto **all screens** (including the thrower) at the **lowest-ranked parrier's speed**.
* **Dynamic Paddle Width:** Scales live from **`34%`** (bottom) to **`14%`** (1st place) via `round(34 - 20 * ratio)`.
* **Wave Resolution Priority:**
  1. **Any `HIT_CARDS`:** Inks unprotected victims (`4s` visual ink + **`3s` button click lockout**), breaks blocking shields, and exits play (overriding parries).
  2. **Else any `SHIELD_BLOCK`:** Breaks blocking shields and exits play.
  3. **Else any `PADDLE_PARRY`:** Rebounds bomb (`bounceCount + 1`), preserves parrier's answer streak on a miss, and awards **`+25 pts` + instant slot cooldown reset** if the thrower self-catches their own rebound.

---

## 6. Stealth Learning, Reveal Voting & Meta-Progression
* **CJK-Only Recall Cards (Cards 5, 7, and 9):** Uses previously seen words from earlier rounds with **lifelines and 1-Ups disabled**. Prompts are in English (sentence gap-fill or definition) and choices are **CJK characters only** (`手紙`, `勉強`, `汽車`, `湯`) or **Character Component Assembly** (`手` + `紙` for `2+` char compounds).
* **Reveal Phase (All-Player Ready + `10s` Safety Timer):**
  * **Threat Badges:** Highlights `⚡ Speed Demon` (`<4s` avg), `🗡️ Saboteur` (top chaos points), and `🔥 Hot Streak` (`3+` streak).
  * **Rival Target Lock-On:** Pick `1` rival crosshair during reveal to force your first single-target attack next round onto them (capped at `1` incoming lock-on hit per player per round to prevent dogpiles).
  * **Private Slot-Weight Votes:** Spend `0–5` tier votes (each vote adds `+8%` perk weight and `-2%` whiff rate for the next card).
* **End-of-Game Turn-by-Turn Ledger:** Keeps financial calculations silent during gameplay and provides an expandable round-by-round breakdown on the final screen.
* **Retention & Meta Perks (Gameplay Only, Zero Cosmetics):**
  * **Practice Mastery & Daily Streak:** Grants `+1` permanent Reveal Slot Vote or a Card 1 Level 1 Shield.
  * **Table Loyalty (Rematches):** Game 2 grants `+1` Reveal Vote; Game 3+ grants `+1` Reveal Vote + starting Level 1 Shield.
  * **Ranked Elo Ladder:** Post-match LP progression from **Bronze** to **Grandmaster**.

---

## 7. AI Game Director & Auto-Scaling Bots
* **Match-Level Game Director:** Steers deck selection toward **False Friends & Recall Cards** if top players exceed `70%` clean accuracy, or toward **True Friends** if chaos points exceed `70%`; triggers a `3-whiff` pity guarantee for trailing players; and spawns a **Raid Boss** (Cards 3–7 when 1st place leads by `>250 pts`) that acts as a non-immune loot piñata and scatters `25%` of its score upon reaching 1st place.
* **Auto-Scaling Bot Roster (`TARGET_BELL_CURVE_POP = 20`):** Spawns up to `19` bell-curve bots in solo/small rooms and seamlessly removes bots between rounds (refunding any active player loans) as real humans join—scaling cleanly to unlimited human lobbies with `250ms` batched state snapshots.
