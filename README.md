# Tandem

A real-time multiplayer word game for Reddit about Chinese and Japanese "false friends": words that are written the same way in both languages but mean different things. Players sit at a table, see a word, and pick its meaning in their chosen direction before the timer runs out. Hints, a memory trick, bombs, shields and reactions keep the table lively, and a community word pool lets players add and vote on new words.

## How it runs on Reddit

- Built with Devvit Web: React, Tailwind and Vite in the post, Hono on the server.
- Sign-in is your Reddit account. Visitors who are not logged in are asked to log in before playing.
- Game rooms, words, votes and scores are stored in the app's Redis. Moves reach every player through Devvit realtime.
- AI hints try the on-device model in Chrome first, then fall back to Gemini through the app's server.

## Commands

- `npm run dev` — playtest on a test subreddit
- `npm run build` — build the client and server
- `npm run deploy` — build and upload a new version
- `npm run check` — type-check the client and server

## Settings

The Gemini key is a secret app setting: `npx devvit settings set geminiApiKey`

## License

Copyright (c) 2026 The Tandem authors. All rights reserved. See [LICENSE](LICENSE).
