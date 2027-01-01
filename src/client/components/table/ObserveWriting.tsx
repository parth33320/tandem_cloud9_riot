import { useEffect, useMemo, useState } from "react";
import type { Glyph, IconKey } from "../../../shared/glyphs";

/**
 * Observe: how the word is written. Each character draws its strokes in order, then each of its parts shows with a
 * drawn icon and a plain English label (手紙 -> 手, 紙 -> 糸 "thread", 氏). The highlight moves on every 1.2 s.
 * Tap any tile to stop on it (tap again to go on). With No flash or reduce motion nothing moves: the first tile is
 * marked with a border and every diagram is already complete. It sits beside the card in one horizontal row, so it
 * never covers the word, the answers or the bombs.
 */
export type ObserveItem = { key: string; ch: string; label: string; icon?: IconKey | undefined; kind: "char" | "part"; glyph?: Glyph | undefined };
export const OBSERVE_STEP_MS = 1200;

/** Characters in order, each followed by its parts. */
export function observeSequence(word: string, glyphs: Record<string, Glyph>): ObserveItem[] {
  const out: ObserveItem[] = [];
  [...word].forEach((ch, i) => {
    const g = glyphs[ch];
    out.push({ key: `c${i}`, ch, label: g?.label ?? "", kind: "char", glyph: g });
    g?.parts.forEach((p, j) => out.push({ key: `c${i}p${j}`, ch: p.ch, label: p.label, icon: p.icon, kind: "part" }));
  });
  return out;
}

/** Tiny original line icons for common parts (24x24, drawn with the current text colour). */
const ICON: Record<IconKey, string[]> = {
  hand: ["M7 21v-8l-2-3 1-1 3 3V4h2v7-8h2v8-7h2v8-6h2v10c0 3-2 5-5 5H7z"], water: ["M12 3c3 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12z"],
  tree: ["M12 21v-6", "M12 15 5 15 12 3l7 12z"], fire: ["M12 21c-4 0-6-3-6-6 0-4 4-6 4-10 3 2 4 4 4 6 1-1 2-2 2-4 2 2 2 5 2 8 0 3-2 6-6 6z"],
  mouth: ["M5 7h14v10H5z"], person: ["M12 4v4", "M12 8 6 20", "M12 8l6 12"], heart: ["M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"],
  speech: ["M4 5h16v10H9l-5 4z"], thread: ["M8 4c6 2 6 6 0 8s-6 6 0 8", "M16 4c-6 2-6 6 0 8s6 6 0 8"], sun: ["M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z", "M12 2v2M12 20v2M2 12h2M20 12h2"],
  moon: ["M15 3a9 9 0 1 0 6 12 7 7 0 0 1-6-12z"], earth: ["M4 20h16", "M12 20V8", "M7 12h10"], metal: ["M12 3 4 9h16z", "M7 11h10", "M7 15h10", "M5 20h14"],
  woman: ["M12 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", "M12 10v8", "M8 15h8"], eye: ["M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6z", "M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"],
  mountain: ["M3 20 9 8l4 6 3-4 5 10z"], rain: ["M4 11a5 5 0 0 1 9-3 4 4 0 0 1 7 3z", "M8 14v3M12 14v5M16 14v3"], bamboo: ["M9 3v18M15 3v18", "M9 9h-3M15 13h3"],
  grass: ["M5 20c0-6 2-10 5-13", "M12 20V5", "M19 20c0-6-2-10-5-13"], gate: ["M4 20V4h6v16", "M14 20V4h6v16"], cart: ["M4 8h16v7H4z", "M8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"],
  shell: ["M12 3c5 0 8 4 8 9s-3 9-8 9-8-4-8-9 3-9 8-9z", "M12 3v18M8 6l4 6 4-6"], food: ["M4 12h16a8 8 0 0 1-16 0z", "M9 4v5M12 3v6M15 4v5"],
  foot: ["M8 3h5v9l4 4v5H7v-5l1-4z"], knife: ["M5 19 17 5l2 2L7 21z"], power: ["M13 3 6 14h5l-1 7 7-11h-5z"], field: ["M4 4h16v16H4z", "M12 4v16M4 12h16"],
  stone: ["M4 18 7 9l6-3 6 5 1 7z"], insect: ["M12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", "M12 12v8", "M5 9l4 2M19 9l-4 2M5 17l4-2M19 17l-4-2"],
  horse: ["M6 20v-7l3-5 4-4 2 3 3 1-1 3-3-1v10"], bird: ["M3 12c4-6 10-6 14-2l4-1-3 4c0 4-4 7-9 7H5l3-4z"], roof: ["M3 12 12 5l9 7", "M6 11v9h12v-9"],
  walk: ["M4 17c4 0 6 3 16 3", "M10 4v9"], child: ["M12 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", "M12 10v10", "M7 14h10"], big: ["M5 9h14", "M12 4v5l-7 11", "M12 9l7 11"],
  small: ["M12 4v16", "M7 10 5 15M17 10l2 5"],
};
function PartIcon({ icon }: { icon: IconKey }) {
  return (
    <svg className="obs-icon" data-icon={icon} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {ICON[icon].map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}

function Strokes({ g, active }: { g: Glyph; active: boolean }) {
  const n = g.strokes.p.length || 1;
  return (
    <svg className="obs-glyph" viewBox={g.strokes.v} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={g.strokes.w} strokeLinecap="round" strokeLinejoin="round">
      {g.strokes.p.map((d, i) => (
        <path key={`${active ? "a" : "s"}${i}`} className="obs-stroke" d={d} pathLength="1" style={{ animationDelay: `${((i * 0.9) / n).toFixed(3)}s` }} />
      ))}
    </svg>
  );
}

export function ObserveWriting({ word, glyphs, calm, className = "" }: { word: string; glyphs: Record<string, Glyph>; calm: boolean; className?: string }) {
  const items = useMemo(() => observeSequence(word, glyphs), [word, glyphs]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => { setActive(0); setPaused(false); }, [word]);
  useEffect(() => {
    if (calm || paused || items.length < 2) return;
    const id = setInterval(() => setActive((a) => (a + 1) % items.length), OBSERVE_STEP_MS);
    return () => clearInterval(id);
  }, [calm, paused, items.length]);
  const any = [...word].some((c) => glyphs[c]);
  if (!any) {
    return (
      <div className={`obs is-fallback ${className}`} data-testid="observe-fallback" role="group" aria-label="How it is written">
        <div className="obs-row">{[...word].map((c, i) => <span key={i} className="obs-item is-char is-plain" lang="ja">{c}</span>)}</div>
        <p className="obs-note">Stroke diagrams are not available for this word yet.</p>
      </div>
    );
  }
  const tap = (i: number) => {
    if (paused && active === i) { setPaused(false); return; }
    setActive(i); setPaused(true);
  };
  return (
    <div className={`obs ${calm ? "is-calm" : ""} ${paused ? "is-paused" : ""} ${className}`} data-testid="observe" role="group" aria-label="How it is written">
      <div className="obs-row">
        {items.map((it, i) => {
          const on = i === active;
          const name = it.label ? `${it.ch}: ${it.label}` : it.ch;
          return (
            <button key={it.key} type="button" className={`obs-item is-${it.kind}`} data-observe-item data-active={on || undefined} aria-pressed={paused && on}
              aria-label={`${name}${paused && on ? " (stopped, tap to go on)" : ""}`} onClick={() => tap(i)}>
              {it.kind === "char" && it.glyph ? <Strokes g={it.glyph} active={on && !calm} /> : it.icon ? <PartIcon icon={it.icon} /> : null}
              <span className="obs-ch" lang="ja">{it.ch}</span>
              {it.label && <span className="obs-label">{it.label}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
