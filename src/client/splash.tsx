// The card shown in the Reddit feed. Kept light: the full game (game.html) loads only when someone taps in.
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/800.css';
import './styles.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { context, requestExpandedMode } from './lib/devvit-shim';
import { getDaily, OPEN_DAILY_KEY, type DailyInfo } from './lib/daily';
import { Countdown, Flame, Marks } from './components/DailyBits';
import table from './assets/table-felt.svg';

/** Use the colour theme the player picked in the game's Settings (the feed card and the game share storage). */
function savedTheme() {
  try { return (JSON.parse(localStorage.getItem('tandem-settings') ?? '{}') as { theme?: string }).theme ?? 'felt'; } catch { return 'felt'; }
}

function Splash() {
  const [info, setInfo] = useState<DailyInfo | null>(null);
  useEffect(() => { document.documentElement.setAttribute('data-theme', savedTheme()); }, []);
  useEffect(() => { void getDaily().then(setInfo).catch(() => {}); }, []);
  const done = info?.me?.result;
  const streak = info?.me?.streak ?? 0;
  const open = (e: React.MouseEvent, daily: boolean) => {
    // Tell the full game where to start: today's challenge, or the lobby for live rooms.
    try { if (daily) localStorage.setItem(OPEN_DAILY_KEY, String(Date.now())); else localStorage.removeItem(OPEN_DAILY_KEY); } catch {}
    requestExpandedMode(e.nativeEvent, 'game');
  };
  return (
    <main className="relative flex h-screen flex-col items-center justify-center overflow-hidden bg-background px-6 text-center">
      <img src={table} alt="" className="tbl-felt camera-push absolute inset-0 h-full w-full object-contain opacity-45" />
      <div className="cine-spot pointer-events-none absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/60 to-background" />
      <div className="cine-grain pointer-events-none absolute -inset-[10%]" />

      <div className="relative flex w-full max-w-sm flex-col items-center gap-3">
        {/* Today's card, fanned between two face-down cards. Hidden when the feed card is short. */}
        <div className="relative mb-1 h-28 w-40 [@media(max-height:470px)]:hidden" aria-hidden>
          <div className="card-back fan-card absolute left-1/2 top-3 h-24 w-16 -translate-x-[118%] -rotate-[16deg] rounded-lg" style={{ animationDelay: '0.1s' }} />
          <div className="card-back fan-card absolute left-1/2 top-3 h-24 w-16 translate-x-[18%] rotate-[16deg] rounded-lg" style={{ animationDelay: '0.2s' }} />
          {/* The outer box centres the card; the inner one floats (the float animation would undo the centring). */}
          <div className="absolute left-1/2 top-0 -translate-x-1/2">
          <div className="paper-card fan-card float-soft flex h-28 w-20 flex-col items-center justify-center rounded-xl" style={{ animationDelay: '0.3s' }}>
            <span className="text-[9px] font-bold uppercase tracking-[0.25em] opacity-60">Daily</span>
            <span className="font-display text-4xl font-bold leading-none">{info ? `#${info.day}` : '…'}</span>
            <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] opacity-60">{info ? info.date.replace(/, d{4}$/, '') : ''}</span>
          </div>
          </div>
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-[0.5em] text-muted-foreground">Chinese × Japanese</p>
          <h1 className="gold-text font-display text-5xl font-bold leading-tight">Tandem</h1>
        </div>

        {done ? (
          <div className="flex flex-col items-center gap-2">
            <Marks marks={done.marks} size="md" />
            <p className="text-sm">You got <b>{done.correct}/{done.total}</b> · <b>{done.score}</b> pts{streak > 0 && <> · <Flame n={streak} /></>}</p>
          </div>
        ) : (
          <p className="max-w-xs text-sm text-muted-foreground">
            {info?.cards ?? 5} words that look the same in Chinese and Japanese, but don't always mean the same. <span className="text-foreground">Can you spot the trap?</span>
          </p>
        )}

        <button onClick={(e) => open(e, true)}
          className="btn-shine mt-1 w-full rounded-full bg-primary px-8 py-3.5 text-base font-bold text-primary-foreground shadow-[0_10px_30px_-10px_var(--primary)] transition hover:brightness-110 active:scale-[0.98]">
          {done ? "See today's results" : "▶ Play today's challenge"}
        </button>
        <button onClick={(e) => open(e, false)} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
          or play live with friends
        </button>

        <p className="text-xs text-muted-foreground">
          {!done && streak > 0 && <><Flame n={streak} label="streak" /> · keep it going · </>}
          {info ? `${info.plays} played today` : ''}
          {info && <> · next in <Countdown ms={info.nextInMs} /></>}
          {!info?.me && context.username ? ` · playing as u/${context.username}` : ''}
        </p>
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
