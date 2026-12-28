import { useEffect, useRef, useState } from "react";
import type { RoomState } from "@/lib/room";

/** How long the monster takes to climb all the way up if nobody deals with it (about the server's linger time). */
export const RISE_MS = 6000;
/** How long a jumpscare lasts on screen. */
export const SCARE_MS = 1100;

export type Horror = {
  on: boolean;
  /** Oil in the lantern, 0 to 100. */
  oil: number;
  /** Below 25: green tint and the word "Low". */
  low: boolean;
  /** Below 40 and flashing is allowed: the light flickers (at most 3 flashes a second). */
  flicker: boolean;
  /** The cards are live: peeks work. During the Reveal and while the hosts read, nothing drains and nothing scares. */
  live: boolean;
  /** Where the monster is rising, if it is. */
  threat: "left" | "right" | null;
  /** 0 to 1: how far up it is. */
  rise: number;
  /** When the last jumpscare started (0 = none), and when the last catch happened. */
  scareAt: number;
  caughtAt: number;
  scaring: boolean;
  /** No flashes and no flicker (the player's switch, or the phone's reduce motion setting). */
  calm: boolean;
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Everything the horror visuals need, worked out from the room state the server sends. */
export function useHorror(state: RoomState, noFlash: boolean): Horror {
  const on = !!state.horrorMode;
  const live = on && state.phase === "question" && !state.reading;
  const oil = clamp(state.lanternPct ?? 100, 0, 100);
  const threat = live && state.mugshotState?.active ? state.mugshotState.side : null;
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const calm = noFlash || !!reduced;

  const [now, setNow] = useState(() => Date.now());
  const riseStart = useRef(0);
  const prevThreat = useRef<"left" | "right" | null>(null);
  const prevBlackout = useRef(0);
  const [scareAt, setScareAt] = useState(0);
  const [caughtAt, setCaughtAt] = useState(0);

  // the monster starts climbing the moment the server says it is there
  if (threat && !prevThreat.current) riseStart.current = Date.now();

  useEffect(() => {
    const was = prevThreat.current;
    prevThreat.current = threat;
    // It went away while the card was still live: caught it (caught flag) or it got you (jumpscare).
    if (was && !threat && state.phase === "question") {
      if (state.mugshotState?.caught) setCaughtAt(Date.now());
      else setScareAt(Date.now());
    }
    // Oil hit zero: blackout and jumpscare (the server resets the oil to 30 and tells this player until when).
    const until = state.horrorBlackoutUntil ?? 0;
    if (until > prevBlackout.current && until > Date.now()) setScareAt(Date.now());
    prevBlackout.current = until;
  }, [threat, state.phase, state.mugshotState?.caught, state.horrorBlackoutUntil]);

  // keep the clock moving only while something is happening
  const scaring = scareAt > 0 && now - scareAt < SCARE_MS;
  useEffect(() => {
    if (!on || (!threat && !scaring)) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [on, threat, scaring]);
  useEffect(() => {
    if (!scareAt) return;
    setNow(Date.now());
    const t = setTimeout(() => setNow(Date.now()), SCARE_MS + 50);
    return () => clearTimeout(t);
  }, [scareAt]);

  const rise = threat ? clamp((now - riseStart.current) / RISE_MS, 0, 1) : 0;
  return {
    on, oil, low: on && oil > 0 && oil < 25, flicker: on && oil < 40 && !calm, live, threat, rise,
    scareAt, caughtAt, scaring: on && scareAt > 0 && Date.now() - scareAt < SCARE_MS, calm,
  };
}
