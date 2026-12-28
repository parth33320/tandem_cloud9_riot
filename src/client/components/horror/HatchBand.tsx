import { useEffect, useRef, useState } from "react";
import { Hatch, LanternArt, MonsterFace } from "./art";
import type { Horror } from "./useHorror";
import { playHorrorHatchCue } from "@/utils/soundEffects.js";

type Side = "left" | "right";

/**
 * One chained floor hatch you can press and hold to crack it open. Holding shows what is behind it: empty dark
 * (costs 5 percent oil) or the monster (catching it gives 15 percent back). The server decides which.
 */
function HatchButton({ side, h, onPeek }: { side: Side; h: Horror; onPeek: (s: Side | null) => void }) {
  const [held, setHeld] = useState(false);
  const heldRef = useRef(false);
  const [caught, setCaught] = useState(false);
  const wasHeld = useRef(false);
  const live = h.live;

  const start = (e?: { currentTarget: Element; pointerId?: number }) => {
    if (!live || heldRef.current) return;
    heldRef.current = true; wasHeld.current = true; setHeld(true);
    try { if (e?.pointerId !== undefined) e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
    playHorrorHatchCue(side, "creak");
    onPeek(side);
  };
  const end = () => {
    if (!heldRef.current) return;
    heldRef.current = false; setHeld(false);
    playHorrorHatchCue(side, "rattle");
    onPeek(null);
  };
  // letting go is also forced when the Reveal starts (nothing can be peeked then)
  useEffect(() => { if (!live) end(); }, [live]);
  useEffect(() => {
    if (!h.caughtAt || !wasHeld.current) return;
    setCaught(true);
    const t = setTimeout(() => setCaught(false), 700);
    return () => clearTimeout(t);
  }, [h.caughtAt]);

  const rising = h.threat === side;
  const rise = held && rising ? 1 : rising ? h.rise : 0;
  return (
    <button
      type="button"
      data-testid={`hatch-${side}`}
      data-rising={rising || undefined}
      data-open={held || undefined}
      aria-label={`${side === "left" ? "Left" : "Right"} hatch. Press and hold to crack it open.${rising ? " Something is coming up." : ""}`}
      aria-disabled={!live || undefined}
      className={`hz-hatch hz-hatch-${side} ${rising ? "is-rising" : ""} ${h.calm ? "is-calm" : ""} ${!live ? "is-off" : ""}`}
      onPointerDown={(e) => { e.preventDefault(); start(e); }}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } }}
      onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") end(); }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Hatch side={side} open={held} rise={rise} caught={caught} className="hz-hatch-art" />
    </button>
  );
}

/** Both hatches (bottom left and right) and the monster that lunges out of them if it is ignored. */
export function HatchBand({ h, onPeek }: { h: Horror; onPeek: (s: Side | null) => void }) {
  return (
    <>
      <HatchButton side="left" h={h} onPeek={onPeek} />
      <HatchButton side="right" h={h} onPeek={onPeek} />
      {h.scaring && (
        <div aria-hidden="true" data-testid="hz-lunge" className={`hz-lunge ${h.calm ? "is-calm" : ""}`}>
          <MonsterFace className="hz-lunge-face" />
        </div>
      )}
    </>
  );
}

/** The drawn lantern with its oil. "Low" shows below 25 percent, in words as well as colour. The light circle is centred here. */
export function LanternHud({ h }: { h: Horror }) {
  const pct = Math.round(h.oil);
  return (
    <div className="hz-lantern" data-testid="hz-lantern" data-hz-lantern role="img" aria-label={`Lantern oil ${pct} percent${h.low ? ", low" : ""}`}>
      <LanternArt oil={h.oil} className="hz-lantern-art" />
      <span className="hz-oil"><b>{pct}%</b>{h.low && <i data-testid="hz-low">Low</i>}</span>
    </div>
  );
}
