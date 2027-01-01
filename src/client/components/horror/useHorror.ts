import { useEffect, useRef, useState } from "react";
import type { HorrorEdge, HzView, RoomState } from "@/lib/room";
import type { Mood } from "./art";

/** How long a jumpscare lasts on screen. */
export const SCARE_MS = 550;
/** A lunge bursts out of its breach for this long (a second lunge flashes again for the same time). */
export const LUNGE_MS = 700;
/** Lightning: at most one flash every 0.4 s (under 3 a second), each this long. */
export const FLASH_MS = 180;
/** The escalation sound starts this long before an owed scare. */
export const ESCALATE_LEAD_MS = 1800;

export type Horror = {
  on: boolean;
  /** Oil in the lantern, 0 to 100. */
  oil: number;
  /** Below 25: green tint and the word Low. */
  low: boolean;
  /** Below 40 and flashing is allowed: the light flickers (at most 3 flashes a second). */
  flicker: boolean;
  /** The cards are live: checks work. During the Reveal and while the hosts read, nothing drains and nothing starts. */
  live: boolean;
  /** This player's four breaches: 0 = sealed, 1..3 = how wide. */
  edges: Record<HorrorEdge, number>;
  /** Something is in one of my breaches. */
  threat: boolean;
  /** Which edge prop is rattling (so player knows where to look). */
  threatEdge: HorrorEdge | null;
  /** Which hole (0..width-1) on that edge hides the monster (eyes show only when lit by the lantern ring). */
  threatSlot: number | null;
  /** The lantern has lit it: ms left to strike before it scurries (null = not spotted yet). */
  graceLeftMs: number | null;
  /** When it last scurried to another hole (server time; used to spot changes). */
  scurriedAt: number;
  /** The room is dark (low oil, blackout or a Dark-Room card): breaches fade to their red rims and props. */
  dark: boolean;
  /** 0..1: how far through its linger time it is. */
  rise: number;
  /** A late nervous glance toward it (behind and average players only), or null. */
  glance: HorrorEdge | null;
  /** When the last owed jumpscare started on screen (0 = none). */
  scareAt: number;
  scaring: boolean;
  /** The last lunge, and where it came from. */
  lungeAt: number;
  lungeEdge: HorrorEdge | null;
  lunging: boolean;
  /** The last catch and the last empty check (server times; used to spot changes). */
  caughtAt: number;
  emptyAt: number;
  /** A scare is owed (it will come soon). */
  owed: boolean;
  /** When the escalation sound should start (local time, 0 = none). */
  escalateAt: number;
  /** The player's face. */
  mood: Mood;
  /** A cool dim lightning flash is showing. */
  lightning: boolean;
  lightningAt: number;
  /** No flashes and no flicker (the player's switch, or the phone's reduce motion setting). */
  calm: boolean;
  /** A normal (non-Recall) question card: the English answers sit in shadow except inside the lantern ring. Never on Recall cards or in the Reveal. */
  darkRoom: boolean;
  /** Room darkness in the question and the Reveal (0 at 100% oil -> ~0.91 at 6% -> 1.0 pitch black at 0% oil or in a blackout).
   * It darkens the room background, the card backing and (on normal cards) the answer mask, never the text or the game buttons. */
  veilOpacity: number;
  /** Under 5 percent oil (0 included): green night vision on the game UI; the card's words stay untinted. */
  nightVision: boolean;
  /** True during a blackout (0% oil hit or active blackout window). */
  blackout: boolean;
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** The parts of the horror view that come straight from the room state (pure, so they can be unit-tested). */
export type HorrorStatic = Pick<Horror, "on" | "oil" | "low" | "flicker" | "live" | "dark" | "calm" | "darkRoom" | "veilOpacity" | "nightVision"> & { blackout: boolean; isRecall: boolean };
export function horrorView({ state, noFlash, reduced, now }: { state: RoomState; noFlash: boolean; reduced: boolean; now: number }): HorrorStatic {
  const on = !!state.horrorMode;
  const live = on && state.phase === "question" && !state.reading;
  // A missing or broken value (undefined, NaN, a string) means a full lantern, never NaN on screen.
  const rawOil = Number(state.lanternPct ?? 100);
  const oil = Number.isFinite(rawOil) ? clamp(rawOil, 0, 100) : 100;
  const calm = noFlash || reduced;
  const isRecall = (state.recallIndices ?? []).includes((state.round ?? 0) - 1);
  // Oil hit zero: the light goes out at once (the scare for it is owed and comes separately).
  const blackout = on && (state.horrorBlackoutUntil ?? 0) > now;
  // Progressive room darkness (pitch black at 0% oil or in a blackout), kept through the Reveal until the next card.
  // Every Recall kind (assembly, choice, cjkChoice) keeps its content lit: only the room behind it darkens.
  const isLightPhase = state.phase === "question" || state.phase === "reveal";
  const veilOpacity = !on || !isLightPhase
    ? 0
    : oil <= 0 || blackout
      ? 1
      : Number(Math.min(0.98, 1 - oil / 100).toFixed(3));
  return {
    on, oil, live, calm, blackout, isRecall, veilOpacity,
    low: on && oil > 0 && oil < 25,
    flicker: on && oil > 0 && oil < 40 && !calm && !blackout,
    dark: on && (oil < 40 || blackout),
    darkRoom: on && state.phase === "question" && !isRecall,
    nightVision: on && isLightPhase && oil < 5,
  };
}
/** Doom-style face: flinch > relief > agitated > strained > calm. */
export function pickMood(m: { flinch: boolean; relief: boolean; threat: boolean; owed: boolean; oil: number }): Mood {
  return m.flinch ? "flinch" : m.relief ? "relief" : m.threat || m.owed ? "agitated" : m.oil < 40 ? "strained" : "calm";
}
const NO_EDGES: Record<HorrorEdge, number> = { left: 0, right: 0, top: 0, bottom: 0 };

/** Everything the horror visuals need, worked out from the room state the server sends to this player. */
export function useHorror(state: RoomState, noFlash: boolean): Horror {
  const on = !!state.horrorMode;
  const live = on && state.phase === "question" && !state.reading;
  const hz: HzView | null = on ? state.mine?.hz ?? null : null;
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const calm = noFlash || reduced;
  const [now, setNow] = useState(() => Date.now());
  const [scareAt, setScareAt] = useState(0);
  const [escalateAt, setEscalateAt] = useState(0);
  const [lightningAt, setLightningAt] = useState(0);
  const fired = useRef(new Set<number>());
  const recv = useRef({ at: Date.now(), age: 0 });

  // An owed scare: the server says "in N ms". Schedule it on this device's clock (any phase, it was already owed).
  const key = hz?.scareKey ?? 0, inMs = hz?.scareInMs ?? null;
  useEffect(() => {
    if (!on || !key || inMs === null || fired.current.has(key)) return;
    const wait = Math.max(0, inMs);
    const esc = setTimeout(() => setEscalateAt(Date.now()), Math.max(0, wait - ESCALATE_LEAD_MS));
    const t = setTimeout(() => { fired.current.add(key); setScareAt(Date.now()); }, wait);
    return () => { clearTimeout(t); clearTimeout(esc); };
  }, [on, key]);
  const base = horrorView({ state, noFlash, reduced, now });
  const { oil, blackout } = base;
  // Lightning: now and then a cool dim flash at the edges of the room (on by default, never with No flash or reduce motion).
  useEffect(() => {
    if (!on || calm) return;
    let t = 0;
    const next = () => { t = window.setTimeout(() => { setLightningAt(Date.now()); next(); }, 14000 + Math.random() * 21000); };
    next();
    return () => clearTimeout(t);
  }, [on, calm]);

  // Keep the clock moving while something is happening.
  const threat = live && !!hz?.threat;
  if (hz && threat) recv.current = { at: Date.now(), age: hz.threatAgeMs };
  const busy = threat || (scareAt > 0 && now - scareAt < SCARE_MS + 200) || (hz?.lungeAt ? Date.now() - hz.lungeAt < 3000 : false) || (hz?.caughtAt ? Date.now() - hz.caughtAt < 2000 : false) || blackout || (lightningAt > 0 && now - lightningAt < FLASH_MS + 50);
  useEffect(() => {
    if (!on || !busy) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [on, busy]);
  useEffect(() => { setNow(Date.now()); }, [scareAt, lightningAt, hz?.lungeAt, hz?.caughtAt, hz?.emptyAt]);

  const age = threat ? recv.current.age + (now - recv.current.at) : 0;
  const rise = threat && hz?.lingerMs ? clamp(age / hz.lingerMs, 0, 1) : 0;
  const scaring = on && scareAt > 0 && now - scareAt < SCARE_MS;
  // The server's lungeAt is its own clock; compare to when we heard about it.
  const lungeSeen = useRef({ at: 0, local: 0 });
  if (hz?.lungeAt && hz.lungeAt !== lungeSeen.current.at) lungeSeen.current = { at: hz.lungeAt, local: Date.now() };
  const caughtSeen = useRef({ at: 0, local: 0 });
  if (hz?.caughtAt && hz.caughtAt !== caughtSeen.current.at) caughtSeen.current = { at: hz.caughtAt, local: Date.now() };
  const lunging = on && lungeSeen.current.local > 0 && now - lungeSeen.current.local < LUNGE_MS;
  const owed = on && inMs !== null && !!key && !fired.current.has(key);

  // Doom-style face: flinch > relief > agitated > strained > calm.
  const flinch = lunging || blackout || scaring || (lungeSeen.current.local > 0 && now - lungeSeen.current.local < 900);
  const relief = caughtSeen.current.local > 0 && now - caughtSeen.current.local < 1200;
  const mood: Mood = pickMood({ flinch, relief, threat, owed, oil });
  return {
    on, oil, low: base.low, flicker: base.flicker, live,
    edges: hz?.edges ?? NO_EDGES,
    threat,
    threatEdge: threat ? (hz?.threatEdge ?? null) : null,
    threatSlot: threat ? (hz?.threatSlot ?? 0) : null,
    graceLeftMs: threat ? (hz?.graceLeftMs ?? null) : null,
    scurriedAt: hz?.scurriedAt ?? 0,
    dark: base.dark,
    rise,
    glance: threat ? hz?.glance ?? null : null,
    scareAt, scaring, lungeAt: hz?.lungeAt ?? 0, lungeEdge: hz?.lungeEdge ?? null, lunging,
    caughtAt: hz?.caughtAt ?? 0, emptyAt: hz?.emptyAt ?? 0, owed, escalateAt, mood,
    lightning: on && !calm && lightningAt > 0 && now - lightningAt < FLASH_MS, lightningAt,
    calm, darkRoom: base.darkRoom, veilOpacity: base.veilOpacity, nightVision: base.nightVision, blackout,
  };
}
