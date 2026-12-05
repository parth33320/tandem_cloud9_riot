// The card shown in the Reddit feed. Kept light: the full game (game.html) loads only when someone taps in.
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/800.css';
import './styles.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { context, requestExpandedMode } from '@devvit/web/client';
import { WORDS } from './lib/words';
import table from './assets/table-felt.jpg';

/** The same teaser word for everyone on a given day. */
function wordOfTheDay() {
  const day = Math.floor(Date.now() / 86_400_000);
  return WORDS[day % WORDS.length]!;
}

function Splash() {
  const w = wordOfTheDay();
  return (
    <main className="relative flex h-screen flex-col items-center justify-center gap-4 overflow-hidden px-6 text-center">
      <img src={table} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
      <div className="relative flex flex-col items-center gap-3">
        <p className="text-[10px] uppercase tracking-[0.5em] text-muted-foreground">Chinese × Japanese</p>
        <h1 className="gold-text font-display text-5xl font-bold">Tandem</h1>
        <p className="max-w-xs text-sm text-muted-foreground">Same characters, different meanings. Can you spot the trap?</p>
        <div className="glass mt-1 rounded-2xl px-6 py-3">
          <span className="block text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Today's card</span>
          <span className="font-display text-4xl font-bold">{w.form}</span>
        </div>
        <button
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
          className="mt-2 rounded-full bg-primary px-8 py-3 text-base font-bold text-primary-foreground shadow-lg transition hover:brightness-110"
        >
          Take a seat
        </button>
        {context.username && <p className="text-xs text-muted-foreground">Playing as u/{context.username}</p>}
      </div>
    </main>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Splash />
    </StrictMode>
  );
}
