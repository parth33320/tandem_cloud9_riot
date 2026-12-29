import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MutableRefObject } from "react";
import { EdgeProp, HoleFrame, LanternArt, ThreatFace, type Avatar, type BreachEdge } from "./art";
import type { Horror } from "./useHorror";
import { playHorrorBanished, playHorrorHatchCue, playHorrorPeek, playHorrorSpotted } from "@/utils/soundEffects.js";
import eyesImg from "../../../assets/images/monster_edge_eyes_1798534399871.jpg";

const EDGES: BreachEdge[] = ["left", "right", "top", "bottom"];
const NAMES: Record<BreachEdge, string> = { left: "Left chain", right: "Right chain", top: "Overhead grate", bottom: "Floor bar" };
type Hole = { edge: BreachEdge; slot: number };
const key = (h: Hole | null) => (h ? `${h.edge}:${h.slot}` : "");
/** The eyes picture faces into the room from each edge: its ledge is on the edge side. */
const EYES_TURN: Record<BreachEdge, string> = { bottom: "none", top: "rotate(180deg)", left: "rotate(90deg)", right: "rotate(-90deg)" };

type Box = { left: number; top: number; width: number; height: number };
/** Where each edge sits on screen: the four outer edges of the mobile display frame, with corner clearance so breaches never overlap. */
function useEdgeBoxes(on: boolean) {
  const [boxes, setBoxes] = useState<Record<BreachEdge, Box> | null>(null);
  useLayoutEffect(() => {
    if (!on) return;
    const measure = () => {
      const col = document.querySelector(".tbl-col-main")?.getBoundingClientRect();
      if (!col || col.width <= 0 || col.height <= 0) return;
      const frameLeft = Math.max(0, Math.round(col.left));
      const frameRight = Math.min(window.innerWidth, Math.round(col.right));
      const frameTop = Math.max(0, Math.round(col.top));
      const frameBottom = Math.min(window.innerHeight, Math.round(col.bottom));
      const frameW = Math.max(160, frameRight - frameLeft);
      const frameH = Math.max(200, frameBottom - frameTop);
      const side = 44, band = 44, corner = 48;
      const next: Record<BreachEdge, Box> = {
        top: { left: frameLeft + corner, top: frameTop, width: Math.max(64, frameW - corner * 2), height: band },
        bottom: { left: frameLeft + corner, top: frameBottom - band, width: Math.max(64, frameW - corner * 2), height: band },
        left: { left: frameLeft, top: frameTop + corner, width: side, height: Math.max(64, frameH - corner * 2) },
        right: { left: frameRight - side, top: frameTop + corner, width: side, height: Math.max(64, frameH - corner * 2) },
      };
      setBoxes((p) => (JSON.stringify(p) === JSON.stringify(next) ? p : next));
    };
    measure();
    const id = setInterval(measure, 400);
    window.addEventListener("resize", measure);
    return () => { clearInterval(id); window.removeEventListener("resize", measure); };
  }, [on]);
  return boxes;
}

/**
 * The four edge breaches, in a fixed layer over the table (above the card, below the lantern ring and the scare).
 * Each open edge has 1 to 3 holes. The prop on the monster's edge rattles (with a stereo cue) so you know where to look.
 * Shining on a hole (mouse hover or a finger dragging over it) is free: an empty hole shows its dim inside; the
 * occupied one shows its eyes and fingers. Tap a hole to strike: still there = caught (+15 oil), empty or scurried
 * away = a miss (-5 oil). Spot it and wait too long, and it scurries to another hole.
 */
export function EdgeBreaches({ h, onCheck, onLight }: { h: Horror; onCheck: (e: BreachEdge, slot: number) => void; onLight?: ((e: BreachEdge, slot: number) => void) | undefined }) {
  const boxes = useEdgeBoxes(h.on);
  const [lit, setLit] = useState<Hole | null>(null);
  const [shown, setShown] = useState<{ hole: Hole; kind: "caught" | "empty" } | null>(null);
  const [waiting, setWaiting] = useState("");
  const last = useRef<{ hole: Hole; at: number } | null>(null);
  const seen = useRef({ caught: h.caughtAt, empty: h.emptyAt, lunge: h.lungeAt, scurry: h.scurriedAt });
  const lightSent = useRef("");

  // Where the pointer is (mouse hover, or a finger dragging over the holes): that hole is lit by the lantern.
  useEffect(() => {
    if (!h.on) return;
    const move = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-hole]");
      const v = el?.dataset.hole;
      if (!v) { setLit((p) => (p ? null : p)); return; }
      const [edge, slot] = v.split(":");
      setLit((p) => (p && p.edge === edge && p.slot === Number(slot) ? p : { edge: edge as BreachEdge, slot: Number(slot) }));
    };
    const leave = () => setLit(null);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerdown", move); document.removeEventListener("pointerleave", leave); };
  }, [h.on]);

  const occupied = (x: Hole | null) => !!x && h.threat && x.edge === h.threatEdge && x.slot === (h.threatSlot ?? 0);
  // Lighting the monster tells the server once (it starts the short grace window). It costs nothing.
  useEffect(() => {
    if (!h.live || !occupied(lit)) return;
    const k = `${key(lit)}:${h.scurriedAt}`;
    if (lightSent.current === k) return;
    lightSent.current = k;
    // the first time the lantern finds its red eyes: cue + horror shock music immediately
    playHorrorPeek(lit!.edge);
    playHorrorSpotted();
    onLight?.(lit!.edge, lit!.slot);
  }, [lit, h.threatEdge, h.threatSlot, h.scurriedAt, h.live]);

  // The server's answer to my last strike, a lunge, and a scurry.
  useEffect(() => {
    const s = seen.current;
    const tapped = last.current && Date.now() - last.current.at < 4000 ? last.current.hole : null;
    if (h.caughtAt && h.caughtAt !== s.caught) {
      s.caught = h.caughtAt;
      if (tapped) { setShown({ hole: tapped, kind: "caught" }); playHorrorBanished(tapped.edge); }
      setWaiting("");
    }
    if (h.emptyAt && h.emptyAt !== s.empty) {
      s.empty = h.emptyAt;
      if (tapped) { setShown({ hole: tapped, kind: "empty" }); playHorrorHatchCue(tapped.edge, "empty"); }
      setWaiting("");
    }
    if (h.lungeAt && h.lungeAt !== s.lunge) { s.lunge = h.lungeAt; if (h.lungeEdge) playHorrorHatchCue(h.lungeEdge, "prop"); }
    if (h.scurriedAt && h.scurriedAt !== s.scurry) { s.scurry = h.scurriedAt; }
  }, [h.caughtAt, h.emptyAt, h.lungeAt, h.lungeEdge, h.scurriedAt]);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), shown.kind === "caught" ? 900 : 500);
    return () => clearTimeout(t);
  }, [shown]);
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => setWaiting(""), 1500);
    return () => clearTimeout(t);
  }, [waiting]);

  if (!boxes) return null;
  return (
    <div className={`hz-edges ${h.dark ? "is-dark" : ""} ${h.calm ? "is-calm" : ""}`} data-testid="hz-edges">
      {EDGES.map((edge) => {
        const width = h.edges[edge] ?? 0;
        const b = boxes[edge];
        const sealed = width === 0;
        const rattling = h.threat && h.threatEdge === edge;
        const lunge = h.lunging && h.lungeEdge === edge;
        const vertical = edge === "left" || edge === "right";
        const count = Math.max(1, width);
        const style: CSSProperties = { left: b.left, top: b.top, width: b.width, height: b.height };
        return (
          <div key={edge} className={`hz-edge hz-edge-${edge} ${rattling ? "is-rattling" : ""} ${lunge ? "is-lunge" : ""}`} style={style}
            data-testid={`breach-${edge}`} data-width={width} data-rattling={rattling || undefined} data-lunge={lunge || undefined}>
            <EdgeProp edge={edge} className="hz-edge-prop" />
            {Array.from({ length: count }, (_, slot) => {
              const hole = { edge, slot };
              const isLit = !sealed && key(lit) === key(hole);
              const there = isLit && occupied(hole);
              const caught = shown?.kind === "caught" && key(shown.hole) === key(hole);
              const empty = shown?.kind === "empty" && key(shown.hole) === key(hole);
              const pos = ((slot + 1) / (count + 1)) * 100;
              const hs: CSSProperties = vertical ? { top: `${pos}%`, left: "50%" } : { left: `${pos}%`, top: "50%" };
              const urgent = there && h.graceLeftMs !== null && h.graceLeftMs < 700;
              return (
                <button key={slot} type="button" data-hole={sealed ? undefined : `${edge}:${slot}`} data-testid={`hole-${edge}-${slot}`}
                  data-lit={isLit || undefined} data-eyes={there || caught || undefined} data-caught={caught || undefined} data-empty={empty || undefined}
                  aria-label={`${NAMES[edge]}, hole ${slot + 1}. ${sealed ? "Sealed." : "Tap to strike."}`}
                  aria-disabled={sealed || !h.live || undefined} title={NAMES[edge]}
                  className={`hz-hole ${vertical ? "is-v" : "is-h"} ${sealed ? "is-sealed" : ""} ${!h.live ? "is-off" : ""} ${waiting === key(hole) ? "is-waiting" : ""} ${urgent ? "is-urgent" : ""}`}
                  style={hs}
                  onClick={() => {
                    if (sealed || !h.live) return;
                    last.current = { hole, at: Date.now() };
                    setWaiting(key(hole));
                    onCheck(edge, slot);
                  }}>
                  <span className="hz-hole-rim" aria-hidden="true" />
                  <HoleFrame edge={edge} sealed={sealed} className="hz-hole-frame" />
                  {isLit && !there && !caught && <span className="hz-hole-inside" aria-hidden="true" />}
                  {(there || caught) && <img src={eyesImg} alt="" aria-hidden="true" className="hz-hole-eyes" style={{ transform: EYES_TURN[edge] }} />}
                  {isLit && <span className="hz-hole-glow" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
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
 * My own face, dead centre on the top edge of the ability rail. Its eyes follow my lantern ring; for behind and
 * average players a brief nervous glance toward the monster comes late in its linger.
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
