# Tandem

**A daily card game about Chinese and Japanese "false friends": words written with the same characters in both languages, but with different meanings.**

手紙 is a *letter* in Japanese and *toilet paper* in Chinese. 勉強 is *studying* in Japanese, but in Chinese it means doing something *reluctantly*. Tandem turns these traps into a short daily challenge that you play inside a Reddit post, plus live card tables where you can play friends in real time.

- **Play it:** [r/PlayTandem](https://www.reddit.com/r/PlayTandem/)
- **App:** [developers.reddit.com/apps/playtandem](https://developers.reddit.com/apps/playtandem)

---

## How to play

### Tandem Daily (the daily challenge)
1. Open today's **Tandem Daily** post and press **▶ Play today's challenge**.
2. Choose what you already know:
   - **Chinese** → you guess the Japanese meaning
   - **Japanese** → you guess the Chinese meaning
   - **Neither** → each card randomly asks for the Japanese or the Chinese meaning, in English
3. You get **5 cards**, the **same 5 for everyone today**. Each card shows a word; pick its meaning from four choices before the 20-second timer runs out.
4. **Watch for the trap.** On a false friend, one of the wrong choices is always the meaning from the *other* language.
5. After each card you see whether the word is a **True friend** (same meaning), **Half friend** (related meaning) or **False friend** (a trap), with both readings and meanings.
6. After each card you also see **how many of today's players got it right, and how many fell for the trap**.
7. At the end you get your **result card**:
   - score and 🟩🟥 marks
   - your 🔥 **daily streak** and your rank among today's players
   - a **Share my result in the comments** button
   - every card with **how all of today's players did** on it, and the 🔥 **longest streaks** board

A new challenge and a new post arrive every day at midnight US Eastern time. Missed a day? Replay it from **Past challenges** (replays don't change your streak or the boards).

### Scoring
| | |
|---|---|
| Right answer | 100 points |
| Answers in a row | 🔥 bonus: +20 for 2 in a row, +40 for 3, up to +60 |
| Last card | worth double |
| Clues | cost points: ✂️ **Eliminate** (−20) removes two wrong answers, ◈ **Category** (−50), ✨ **AI Hint** (−60) |

### Live tables (play with friends)
Press **Create a room** and share the invite link, or type a friend's room code and press **Join**. Everyone gets the same card at the same moment, plus:
- **Table chat** and emoji **reactions**
- 💣 **Ink bombs** that cover a rival's answers for a few seconds, and 🛡 **shields** that block and bounce them back (both cost points)
- The **last three cards are played "in the dark"**: you only see your own score until the final results
- **Rematch** at the same table

---

## Features

### Daily content
- One **shared daily challenge**: 5 cards, the same for everyone, drawn from a 340-word Chinese–Japanese deck without repeats for months.
- A **new post every day**, created automatically by the app's scheduler and pinned to the top of the community.
- **Daily streaks**, a **daily leaderboard**, a **longest-streaks board**, and a countdown to the next challenge.
- **Live card stats:** "62% of today's players got this right · 25% fell for the trap".
- **Community Word of the Day:** the most upvoted word that players suggested becomes card 5 (the double-points card), credited to its author.
- **Daily recap:** when a new day starts, the app posts a pinned comment under yesterday's post explaining all five words with how everyone did, and asks "Which one fooled you?"
- **Archive:** every past challenge can be replayed.

### Built for Reddit
- **Reddit identity:** no sign-up. Logged-in Redditors keep their streak, scores and trap words. Visitors who aren't logged in can still play.
- **Share to comments:** your result card becomes a comment on the day's post (`Tandem Daily #3 · 4/5 · 412 pts 🟩🟩🟥🟩🟩 · 🔥 3-day streak`). The comment is built on the server from your saved result, so scores can't be faked.
- **User flair:** your streak shows next to your name in the community (`🔥 5-day Tandem streak`).
- **Snoovatars** on the daily leaderboard.
- **Community word pool:** players suggest new false friends, and the community **votes**. Words with enough votes join the deck.
- Moderator menu: post today's challenge, or reset words and scores.

### Learning
- **Similarity meter:** how many of today's words meant the same in both languages.
- **Trap words:** every word you miss goes on your personal trap list. Practice games deal your trap words until you've mastered them.
- **AI hints and memory tricks:** Gemini Nano runs on your device in Chrome when available, with a Gemini fallback through the app's server (rate-limited per player).
- **Voice host:** the host reads each card aloud with your device's voices (6 host languages).

### Design
- A cinematic card table: 3D card flips, a pointing hand, sound effects, and a reveal flare.
- Works on phones (portrait and sideways), tablets and desktop.

---

## Ported to Reddit

Tandem started as our own web game: a live multiplayer site with GitHub sign-in, a Node/Express + Socket.IO server and PostgreSQL. For this hackathon we ported it to Devvit Web and rebuilt it around a daily loop:

| Original web game | Tandem on Reddit |
|---|---|
| Live rooms only | **Tandem Daily** challenge + live rooms |
| GitHub sign-in | Reddit identity, flair, comments, snoovatars |
| Socket.IO server | Devvit **realtime** channels + heartbeats (no server timers) |
| PostgreSQL | Devvit **Redis** with optimistic locking |
| External AI keys in the browser | Gemini through the app's server, secret stored in Devvit settings |
| Hosted website | Runs entirely inside a Reddit post |

---

## Tech
- **Client:** React 19, TanStack Router, Tailwind CSS 4, Framer Motion, React Three Fiber (the 3D hand), Vite.
- **Server:** Hono on Devvit Web. It uses:
  - Devvit Redis, realtime and the scheduler
  - the Reddit API: posts, comments and flair
  - Devvit settings for the Gemini key
- **Entry points:**
  - `splash.html`: the light card in the feed
  - `game.html`: the full game in expanded view

### Project layout
```
src/client/        the game (routes/, components/, lib/)
  splash.tsx       feed card: today's challenge
  routes/daily.tsx start screen for the daily challenge
  routes/room.$code.tsx  the card table (daily and live)
src/server/
  daily.ts         daily cards, results, streaks, flair, share to comments, daily post
  rooms.ts         live tables: Redis state + realtime
  api.ts, data.ts  words, votes, practice, scores, leaderboard
  ai.ts            Gemini proxy
devvit.json        app config (permissions, scheduler, menu)
```

### Commands
```bash
npm install
npm run dev      # playtest on your test subreddit
npm run build
npm run deploy   # build and upload
npm run check    # type-check client and server
```
Set the AI key once with `npx devvit settings set geminiApiKey`.

---

## License
Copyright (c) 2026 The Tandem authors. All rights reserved. See [LICENSE](LICENSE).
