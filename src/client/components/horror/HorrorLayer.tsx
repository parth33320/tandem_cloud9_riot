import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MonsterPeering } from "./art";
import type { Horror } from "./useHorror";
import { playHorrorEscalation, playHorrorThunder, playJumpscare, startHorrorAmbience, stopHorrorAmbience } from "@/utils/soundEffects.js";

/**
 * The look and the sound of Horror Mode around the table. Everything here is drawn BEHIND the card, so the word
 * and (on normal cards) the answers are never darkened or covered; the card itself goes dark around them
 * (see .tbl-card in the horror skin). Dark-Room Recall cards are the one exception: their answers sit in a
 * shadow inside the card that only the lantern ring lights (TableScreen, .hz-darkroom).
 * - the lantern's light circle (it shrinks as the oil drops),
 * - a green tint and flicker when the oil is low,
 * - a cool dim lightning flash at the edges now and then (with thunder; off with No flash or reduce motion),
 * - the owed jumpscare: the creature peering up from under the boards, behind the card, plus a red edge,
 * - the sounds: seeded ambience after the first tap, an escalation that leads into an owed scare, the scare itself.
 */
export function HorrorLayer({ h, muted, seed = 1 }: { h: Horror; muted: boolean; seed?: number }) {
  const [c, setC] = useState({ x: 40, y: 40, diag: 900 });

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
    return () => { window.removeEventListener("resize", measure); clearInterval(id); };
  }, [h.on]);

  // sounds: nothing plays until the first tap, then the ambience; the mute switch stops everything
  const [tapped, setTapped] = useState(false);
  useEffect(() => {
    if (!h.on || tapped) return;
    const on = () => setTapped(true);
    window.addEventListener("pointerdown", on, { once: true });
    window.addEventListener("keydown", on, { once: true });
    return () => { window.removeEventListener("pointerdown", on); window.removeEventListener("keydown", on); };
  }, [h.on, tapped]);
  const oilRef = useRef(h.oil);
  oilRef.current = h.oil;
  useEffect(() => {
    if (!h.on || !tapped || muted) { stopHorrorAmbience(); return; }
    startHorrorAmbience(seed, () => oilRef.current);
    return () => stopHorrorAmbience();
  }, [h.on, tapped, muted, seed]);
  // Something climbed into a breach: a quiet, non-directional unease (it does not say where).
  const hadThreat = useRef(false);
  useEffect(() => {
    if (h.threat && !hadThreat.current) playHorrorEscalation(-1, 0.35);
    hadThreat.current = h.threat;
  }, [h.threat]);
  useEffect(() => { if (h.escalateAt) playHorrorEscalation(-1, 1); }, [h.escalateAt]);
  useEffect(() => { if (h.scareAt) playJumpscare(); }, [h.scareAt]);
  useEffect(() => { if (h.lightningAt) playHorrorThunder(0.5 + Math.random() * 0.5); }, [h.lightningAt]);

  if (!h.on) return null;
  // The light circle is the whole screen at full oil and shrinks to a small pool around the lantern.
  const full = c.diag * 1.25;
  const radius = Math.round(c.diag * 0.17 + (full - c.diag * 0.17) * (h.oil / 100));
  const dark = `radial-gradient(circle at ${c.x}px ${c.y}px, rgba(0,0,0,0) 0, rgba(0,0,0,0) ${Math.round(radius * 0.4)}px, rgba(0,0,0,.55) ${Math.round(radius * 0.8)}px, rgba(0,0,0,.94) ${radius}px)`;
  return (
    <>
      <div aria-hidden="true" data-testid="hz-dark" className={`hz-dark ${h.flicker ? "is-flicker" : ""}`} style={{ background: dark }} />
      {h.low && <div aria-hidden="true" data-testid="hz-tint" className="hz-tint" />}
      {h.lightning && <div aria-hidden="true" data-testid="hz-lightning" className="hz-lightning" />}
      {h.scaring && (
        <div aria-hidden="true" data-testid="hz-scare" className={`hz-scare ${h.calm ? "is-calm" : ""}`}>
          <MonsterPeering className="hz-scare-face" />
          <div className="hz-scare-edge" />
        </div>
      )}
    </>
  );
}
