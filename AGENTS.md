# Notes for coding agents

## Testing policy (every push)

Always run the fast checks first. Run Playwright only after typechecks and unit tests pass, and only the specs that match what you changed. Every report says which tests were run and which were skipped.

### 1. Fast checks only (no Playwright)
For copy and text edits, comments, docs, SVG or image swaps, sound and audio tweaks, and unit-test-only changes:

```bash
npm run check && npm test && npm run build
```

### 2. Fast checks, then 1 or 2 matching specs
Run the matching spec with `npx playwright test <spec-file>` (the dev server must be running on port 3000; restart it after server changes).

| Area you changed | Spec |
| :--- | :--- |
| Main menu, lobby, names, Friends panel, pool table layout | `tests/e2e/shell.spec.ts` |
| Horror breaches, jumpscare, darkness, lantern peek, horror skin | `tests/e2e/horror.spec.ts` (add `tests/e2e/horror.real.spec.ts` only if the server horror rules changed) |
| Host voice, reading clock | `tests/e2e/host.real.spec.ts` |
| Table UI, ink splat, mugshot, tooltips, bombs, Recall cards | `tests/e2e/table-states.spec.ts` |

### 3. Full Playwright suite (all specs)
Run it only:
- when it is explicitly requested,
- when shared core state, routing or the server architecture changes (`src/server/rooms.ts`, `src/client/lib/room.ts`, the game loop in `src/server/room-logic.js`),
- before a release or an end-of-milestone merge.

```bash
npx playwright test
```

Tests never make sound: the test browser is muted and the app skips the spoken host under automation.

## Standing invariants (do not break)
- **Ink:** a hit shows ink on the card for 4 seconds. It is click-through (`pointer-events: none`) and never locks an answer button.
- **Standalone:** the game runs on its own through `./devvit-shim` (local and Express). Keep that working.
- **v2 Invariant 9 (Reveal and scares):** nothing new drains, spawns or penalises during the Reveal. At most one jumpscare that was already owed may still fire there.
- **Test counters:** keep every `window.__tandem*` debug and E2E counter (`__tandemJumpscares`, `__tandemAmbience`, `__tandemPeeks`, `__tandemSpoken`, and the others).
- **No copyrighted assets:** do not embed movie stills, game screenshots or MP3s (Outlast, Alien: Isolation, FNaF, Evil Dead). Horror audio is synthesized with the Web Audio API. Art is original.
- **No API keys in the client or UI:** gameplay hints stay local (the word pool's clues). Adding a community word keeps its one server-side AI call.
- **The server decides:** every catch, hit, score and horror outcome is decided on the server; clients only draw what they are told.
- **Layout:** no scrolling at 390x740 and 390x660; every button is at least 44 px; no emojis, no pill-shaped buttons, no default browser dropdowns, checkboxes or switches; colour is never the only signal; reduce motion is respected.
