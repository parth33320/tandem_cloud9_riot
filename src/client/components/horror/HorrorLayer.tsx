import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MonsterFace } from "./art";
import type { Horror } from "./useHorror";
import { playHorrorCaught, playHorrorRise, playJumpscare, startHorrorAmbience, stopHorrorAmbience } from "@/utils/soundEffects.js";

/**
 * The look and the sound of Horror Mode, drawn BEHIND the table so the word and the answers are never darkened or covered:
 * - the lantern's light circle (it shrinks as the oil drops; the dark is only on the background around it),
 * - a green tint and flicker when the oil is low,
 * - a huge face for the jumpscare, behind the card, plus a red edge,
 * - the sounds (a drone after the first tap, a rattle when something rises, a screech when it gets you).
 */
export function HorrorLayer({ h, muted }: { h: Horror; muted: boolean }) {
  const [c, setC] = useState({ x: 40, y: 40, diag: 900 });
  const raf = useRef(0);

  // the light is centred on the drawn lantern, wherever the layout puts it
  useLayoutEffect(() => {
    if (!h.on) return;
    const measure = () => {
      const el = document.querySelector("[data-hz-lantern]");
      const r = el?.getBoundingClientRect();
      const diag = Math.hypot(window.innerWidth, window.innerHeight);
      if (r && r.width) setC((p) => (Math.abs(p.x - (r.left + r.width / 2)) < 1 && Math.abs(p.y - (r.top + r.height / 2)) < 1 && p.diag === diag ? p : { x: r.left + r.width / 2, y: r.top + r.height / 2, diag }));
    };
    measure();
    window.addEventListener("resize", measure);
    const id = setInterval(measure, 700);
    return () => { window.removeEventListener("resize", measure); clearInterval(id); cancelAnimationFrame(raf.current); };
  }, [h.on]);

  // sounds: nothing plays until the first tap, then a quiet drone; the mute switch stops everything
  const [tapped, setTapped] = useState(false);
  useEffect(() => {
    if (!h.on || tapped) return;
    const on = () => setTapped(true);
    window.addEventListener("pointerdown", on, { once: true });
    window.addEventListener("keydown", on, { once: true });
    return () => { window.removeEventListener("pointerdown", on); window.removeEventListener("keydown", on); };
  }, [h.on, tapped]);
  useEffect(() => {
    if (!h.on || !tapped || muted) { stopHorrorAmbience(); return; }
    startHorrorAmbience();
    return () => stopHorrorAmbience();
  }, [h.on, tapped, muted]);
  const lastThreat = useRef<string | null>(null);
  useEffect(() => {
    if (h.threat && lastThreat.current !== h.threat) playHorrorRise();
    lastThreat.current = h.threat;
  }, [h.threat]);
  useEffect(() => { if (h.scareAt) playJumpscare(); }, [h.scareAt]);
  useEffect(() => { if (h.caughtAt) playHorrorCaught(); }, [h.caughtAt]);

  if (!h.on) return null;
  // The light circle is the whole screen at full oil and shrinks to a small pool around the lantern.
  const full = c.diag * 1.25;
  const radius = Math.round(c.diag * 0.17 + (full - c.diag * 0.17) * (h.oil / 100));
  const dark = `radial-gradient(circle at ${c.x}px ${c.y}px, rgba(0,0,0,0) 0, rgba(0,0,0,0) ${Math.round(radius * 0.4)}px, rgba(0,0,0,.55) ${Math.round(radius * 0.8)}px, rgba(0,0,0,.94) ${radius}px)`;
  return (
    <>
      <div aria-hidden="true" data-testid="hz-dark" className={`hz-dark ${h.flicker ? "is-flicker" : ""}`} style={{ background: dark }} />
      {h.low && <div aria-hidden="true" data-testid="hz-tint" className="hz-tint" />}
      {h.scaring && (
        <div aria-hidden="true" data-testid="hz-scare" className={`hz-scare ${h.calm ? "is-calm" : ""}`}>
          <MonsterFace className="hz-scare-face" />
          <div className="hz-scare-edge" />
        </div>
      )}
    </>
  );
}
