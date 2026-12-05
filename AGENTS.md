This is Tandem, a Devvit Web game that runs inside Reddit posts.

## Layout

- `src/client` — the game page (React 19, Tailwind 4, TanStack Router with memory history).
  - `game.html` / `main.tsx` — the full game (expanded view).
  - `splash.html` / `splash.tsx` — the light card shown in the feed (inline view). Keep it small.
- `src/server` — Hono server on Devvit (`index.ts` is the entry).
  - `rooms.ts` — live rooms: every action reads the room from Redis, applies it, saves it and pushes the change over realtime.
  - `room-logic.js` — pure game rules (hints, scoring, who can start or advance).
  - `api.ts` / `data.ts` — words, votes, practice, scores and the leaderboard in Redis.
  - `ai.ts` — Gemini proxy with a per-player rate limit.

## Rules

- Do not change gameplay. `TOTAL_ROUNDS` in `src/client/lib/room.ts` and `TOTAL` in `src/server/rooms.ts` must match.
- There are no server timers. Deadlines are checked on each request, and clients send a heartbeat.
- Realtime channel names may only use letters, numbers and `_`.
- Never commit secrets. The Gemini key lives in Devvit settings.
