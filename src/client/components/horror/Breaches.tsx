import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { BreachArt, LanternArt, ThreatFace, type Avatar, type BreachEdge } from "./art";
import type { Horror } from "./useHorror";
import { playHorrorHatchCue, playHorrorSpotted } from "@/utils/soundEffects.js";

const EDGES: BreachEdge[] = ["left", "right", "top", "bottom"];
const NAMES: Record<BreachEdge, string> = { left: "Left chain", right: "Right chain", top: "Overhead grate", bottom: "Floor bar" };

/**
 * The four edge breaches around the card. One tap checks an edge (no holding). The server answers: the monster was
 * there (caught, +15 oil), or it was empty (-5 oil). A sealed edge is greyed and says so. Nothing shows inside a
 * breach before you check it: no eyes in advance.
 */
export function EdgeBreaches({ h, onCheck }: { h: Horror; onCheck: (e: BreachEdge) => void }) {
  const last = useRef<{ edge: BreachEdge; at: number } | null>(null);
  const [shown, setShown] = useState<{ edge: BreachEdge; kind: "caught" | "empty" } | null>(null);
  const [waiting, setWaiting] = useState<BreachEdge | null>(null);
  const seen = useRef({ caught: h.caughtAt, empty: h.emptyAt, lunge: h.lungeAt });

  // The server's answer to my last tap.
  useEffect(() => {
    const s = seen.current;
    const tapped = last.current && Date.now() - last.current.at < 4000 ? last.current.edge : null;
    if (h.caughtAt && h.caughtAt !== s.caught) {
      s.caught = h.caughtAt;
      if (tapped) { setShown({ edge: tapped, kind: "caught" }); playHorrorSpotted(); }
      setWaiting(null);
    }
    if (h.emptyAt && h.emptyAt !== s.empty) {
      s.empty = h.emptyAt;
      if (tapped) { setShown({ edge: tapped, kind: "empty" }); playHorrorHatchCue(tapped, "empty"); }
      setWaiting(null);
    }
    if (h.lungeAt && h.lungeAt !== s.lunge) {
      s.lunge = h.lungeAt;
      if (h.lungeEdge) playHorrorHatchCue(h.lungeEdge, "prop");
    }
  }, [h.caughtAt, h.emptyAt, h.lungeAt, h.lungeEdge]);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), shown.kind === "caught" ? 900 : 500);
    return () => clearTimeout(t);
  }, [shown]);
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => setWaiting(null), 1500);
    return () => clearTimeout(t);
  }, [waiting]);

  return (
    <>
      {EDGES.map((edge) => {
        const width = h.edges[edge] ?? 0;
        const sealed = width === 0;
        const off = !h.live;
        const caught = shown?.edge === edge && shown.kind === "caught";
        const empty = shown?.edge === edge && shown.kind === "empty";
        const lunge = h.lunging && h.lungeEdge === edge;
        return (
          <button
            key={edge}
            type="button"
            data-testid={`breach-${edge}`}
            data-width={width}
            data-caught={caught || undefined}
            data-empty={empty || undefined}
            data-lunge={lunge || undefined}
            aria-label={`${NAMES[edge]}. ${sealed ? "Sealed." : `Open ${width} of 3. Tap to check it.`}`}
            aria-disabled={sealed || off || undefined}
            title={NAMES[edge]}
            className={`hz-breach hz-breach-${edge} ${sealed ? "is-sealed" : ""} ${off ? "is-off" : ""} ${waiting === edge ? "is-waiting" : ""} ${lunge ? "is-lunge" : ""} ${h.calm ? "is-calm" : ""}`}
            onClick={() => {
              if (sealed || off) return;
              last.current = { edge, at: Date.now() };
              setWaiting(edge);
              playHorrorHatchCue(edge, "prop");
              onCheck(edge);
            }}
          >
            <BreachArt edge={edge} width={width} caught={caught} lunge={lunge} className="hz-breach-art" />
          </button>
        );
      })}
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

/**
 * My own face in the middle of the ability rail. Its eyes follow my lantern ring; for behind and average players
 * a brief nervous glance toward the monster comes late in its linger (the server decides when that is allowed).
 */
export function RailFace({ h, avatar, posRef, posYRef }: { h: Horror; avatar: Avatar; posRef: MutableRefObject<number>; posYRef: MutableRefObject<number> }) {
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [glancing, setGlancing] = useState(false);
  useEffect(() => {
    const id = setInterval(() => {
      const x = Math.round((posRef.current - 0.5) * 20) / 10;
      const y = Math.round(Math.max(-1, Math.min(1, (posYRef.current - 1) / 1.2)) * 10) / 10;
      setGaze((g) => (g.x === x && g.y === y ? g : { x, y }));
    }, 150);
    return () => clearInterval(id);
  }, [posRef, posYRef]);
  // a nervous glance: half a second toward the edge, then back to the ring, every 1.6 s
  useEffect(() => {
    if (!h.glance) { setGlancing(false); return; }
    setGlancing(true);
    let on = true;
    const id = setInterval(() => { on = !on; setGlancing(on); }, 800);
    return () => clearInterval(id);
  }, [h.glance]);
  return (
    <span className={`hz-railface ${h.calm ? "is-calm" : ""}`} data-testid="hz-corner">
      <ThreatFace mood={h.mood} gaze={gaze} look={glancing ? h.glance : null} avatar={avatar} size={40} />
    </span>
  );
}
