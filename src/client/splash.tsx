// The card shown in the Reddit feed. Kept light: the full game (game.html) loads only when someone taps in.
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/800.css';
import './styles.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { context, requestExpandedMode } from '@devvit/web/client';
import { getDaily, untilNext, OPEN_DAILY_KEY, type DailyInfo } from './lib/daily';
import table from './assets/table-felt.jpg';

function Splash() {
  const [info, setInfo] = useState<DailyInfo | null>(null);
  useEffect(() => { void getDaily().then(setInfo).catch(() => {}); }, []);
  const done = info?.me?.result;
  const open = (e: React.MouseEvent, daily: boolean) => {
    // Tell the full game where to start: today's challenge, or the lobby for live rooms.
    try { if (daily) localStorage.setItem(OPEN_DAILY_KEY, String(Date.now())); else localStorage.removeItem(OPEN_DAILY_KEY); } catch {}
    requestExpandedMode(e.nativeEvent, 'game');
  };
  return (
    <main className="relative flex h-screen flex-col items-center justify-center gap-4 overflow-hidden px-6 text-center">
      <img src={table} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
      <div className="relative flex w-full max-w-sm flex-col items-center gap-3">
        <p className="text-[10px] uppercase tracking-[0.5em] text-muted-foreground">Chinese × Japanese</p>
        <h1 className="gold-text font-display text-5xl font-bold">Tandem</h1>
        <div className="glass w-full rounded-2xl px-5 py-3">
          <span className="block text-[10px] uppercase tracking-[0.3em] text-primary">📅 Daily #{info?.day ?? '…'} · {info?.date ?? 'today'}</span>
          {done ? (
            <span className="mt-1 block text-sm">You: <b>{done.correct}/{done.total}</b> · {done.score} pts · <span className="tracking-widest">{done.marks}</span></span>
          ) : (
            <span className="mt-1 block text-sm text-muted-foreground">{info?.cards ?? 5} words that look the same in Chinese and Japanese. Which meaning is right?</span>
          )}
        </div>
        <button onClick={(e) => open(e, true)}
          className="mt-1 w-full rounded-full bg-primary px-8 py-3 text-base font-bold text-primary-foreground shadow-lg transition hover:brightness-110">
          {done ? "See today's results" : "▶ Play today's challenge"}
        </button>
        <button onClick={(e) => open(e, false)} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
          or play live with friends
        </button>
        <p className="text-xs text-muted-foreground">
          {info?.me && info.me.streak > 0 ? `🔥 ${info.me.streak}-day streak · ` : ''}
          {info ? `${info.plays} played today` : ''}
          {done && info ? ` · next in ${untilNext(info.nextInMs)}` : ''}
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
