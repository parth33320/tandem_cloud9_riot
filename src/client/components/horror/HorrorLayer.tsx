import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { SCARE_ASSETS, preloadJumpscareFrames } from "./art";
import { buildScarePlan, sampleScareMotion } from "./scareDirector";
import { SCARE_MS, type Horror } from "./useHorror";
import { playHorrorEscalation, playHorrorHatchCue, playHorrorThunder, playJumpscare, startHorrorAmbience, stopHorrorAmbience } from "@/utils/soundEffects.js";

/**
 * Full-screen randomized XYZ jumpscare stage (taps always pass through).
 * Every scare picks a fresh attack variant, Z-curve, XY entry/exit, mirror flip, roll twist,
 * spin angle, and screen-edge claw grab positions so no two scares play the same.
 */
function ScareStage({ calm, scareKey }: { calm: boolean; scareKey: number }) {
  const plan = useMemo(() => buildScarePlan(), [scareKey]);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const primaryRef = useRef<HTMLImageElement | null>(null);
  const mirrorRef = useRef<HTMLImageElement | null>(null);
  const lungeRef = useRef<HTMLImageElement | null>(null);
  const edgeRef = useRef<HTMLDivElement | null>(null);
  const clawARef = useRef<HTMLImageElement | null>(null);
  const clawBRef = useRef<HTMLImageElement | null>(null);

  const isSprint = plan.variant === "sprint-sides" || plan.variant === "sprint-twist";
  const primarySrc =
    plan.variant === "ceiling-drop" || plan.variant === "wall-crawl"
      ? SCARE_ASSETS.crawl
      : plan.variant === "head-toss"
        ? SCARE_ASSETS.head
        : SCARE_ASSETS.charge;

  useEffect(() => {
    if (calm) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / SCARE_MS);
      const m = sampleScareMotion(plan, p);
      const stage = stageRef.current;
      if (stage) {
        stage.style.transform = `translate3d(${m.shakeX.toFixed(2)}%, ${m.shakeY.toFixed(2)}%, 0) rotate(${m.stageTwist.toFixed(2)}deg)`;
      }
      const f = `contrast(${(1.12 + m.z * 0.28).toFixed(2)}) brightness(${m.brightness.toFixed(2)})${m.blur > 0.15 ? ` blur(${m.blur.toFixed(1)}px)` : ""}`;
      const baseT = `translate3d(${m.x.toFixed(2)}%, ${m.y.toFixed(2)}%, 0) scale(${(m.scale * plan.flipX).toFixed(3)}, ${m.scale.toFixed(3)}) rotate(${m.rotate.toFixed(1)}deg)`;
      if (isSprint) {
        // Ultra-fast alternating left/right stride swap (beats 0..4), then airborne double-claw lunge slam!
        const lungeActive = m.u >= 0.46;
        const strideIdx = Math.floor(m.u * 11) % 2;
        if (primaryRef.current) {
          primaryRef.current.style.opacity = !lungeActive && strideIdx === 0 ? String(m.opacity) : "0";
          primaryRef.current.style.transform = baseT;
          primaryRef.current.style.filter = f;
        }
        if (mirrorRef.current) {
          mirrorRef.current.style.opacity = !lungeActive && strideIdx === 1 ? String(m.opacity) : "0";
          mirrorRef.current.style.transform = `translate3d(${m.x.toFixed(2)}%, ${m.y.toFixed(2)}%, 0) scale(${(-m.scale * plan.flipX).toFixed(3)}, ${m.scale.toFixed(3)}) rotate(${(-m.rotate).toFixed(1)}deg)`;
          mirrorRef.current.style.filter = f;
        }
        if (lungeRef.current) {
          const lScale = m.scale * 1.12;
          lungeRef.current.style.opacity = lungeActive ? String(m.opacity) : "0";
          lungeRef.current.style.transform = `translate3d(${m.x.toFixed(2)}%, ${m.y.toFixed(2)}%, 0) scale(${(lScale * plan.flipX).toFixed(3)}, ${lScale.toFixed(3)}) rotate(${(m.rotate * 0.4).toFixed(1)}deg)`;
          lungeRef.current.style.filter = f;
        }
      } else if (primaryRef.current) {
        primaryRef.current.style.opacity = String(m.opacity);
        primaryRef.current.style.transform = baseT;
        primaryRef.current.style.filter = f;
      }
      if (edgeRef.current) {
        edgeRef.current.style.opacity = String(Math.min(1, 0.35 + m.z * 0.7) * m.opacity);
      }
      // Screen-edge claws slam inward onto the borders (left/right or top/bottom) at randomized spots
      if (clawARef.current && clawBRef.current) {
        const slide = (1 - m.grab) * 62;
        clawARef.current.style.opacity = String(m.grab * m.opacity);
        clawBRef.current.style.opacity = String(m.grab * m.opacity);
        if (plan.variant === "sprint-sides") {
          clawARef.current.style.transform = `translate(-${slide.toFixed(1)}%, -50%) rotate(${plan.grabTiltA.toFixed(1)}deg)`;
          clawBRef.current.style.transform = `translate(${slide.toFixed(1)}%, -50%) scaleX(-1) rotate(${plan.grabTiltB.toFixed(1)}deg)`;
        } else if (plan.variant === "sprint-twist") {
          clawARef.current.style.transform = `translate(-50%, -${slide.toFixed(1)}%) rotate(${(90 + plan.grabTiltA).toFixed(1)}deg)`;
          clawBRef.current.style.transform = `translate(-50%, ${slide.toFixed(1)}%) rotate(${(-90 + plan.grabTiltB).toFixed(1)}deg)`;
        }
      }
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [calm, plan, isSprint]);

  return (
    <div
      aria-hidden="true"
      data-testid="hz-scare"
      data-scare-variant={plan.variant}
      data-scare-curve={plan.curve}
      className={`hz-scare ${calm ? "is-calm" : ""}`}
    >
      <div ref={stageRef} className="hz-scare-stage">
        <img
          ref={primaryRef}
          src={primarySrc}
          alt=""
          aria-hidden="true"
          className="hz-scare-face"
          data-art="monster-jumpscare"
          draggable={false}
          style={{
            objectPosition: plan.variant === "head-toss" ? "50% 50%" : plan.variant === "ceiling-drop" ? "50% 35%" : "50% 27%",
            transformOrigin: plan.variant === "head-toss" ? "50% 50%" : plan.variant === "ceiling-drop" ? "50% 38%" : "50% 28%",
          }}
        />
        {isSprint && !calm && (
          <>
            <img ref={mirrorRef} src={SCARE_ASSETS.charge} alt="" aria-hidden="true" className="hz-scare-layer" draggable={false} />
            <img ref={lungeRef} src={SCARE_ASSETS.lunge} alt="" aria-hidden="true" className="hz-scare-layer hz-scare-lunge" draggable={false} />
          </>
        )}
      </div>
      {/* Randomized grabbing monster claws clamping onto left/right OR top/bottom screen borders */}
      {!calm && plan.variant === "sprint-sides" && (
        <>
          <img
            ref={clawARef}
            src={SCARE_ASSETS.claw}
            alt=""
            aria-hidden="true"
            className="hz-scare-claw is-left"
            style={{ top: `${plan.grabA}%` }}
            draggable={false}
          />
          <img
            ref={clawBRef}
            src={SCARE_ASSETS.claw}
            alt=""
            aria-hidden="true"
            className="hz-scare-claw is-right"
            style={{ top: `${plan.grabB}%` }}
            draggable={false}
          />
        </>
      )}
      {!calm && plan.variant === "sprint-twist" && (
        <>
          <img
            ref={clawARef}
            src={SCARE_ASSETS.claw}
            alt=""
            aria-hidden="true"
            className="hz-scare-claw is-top"
            style={{ left: `${plan.grabA}%` }}
            draggable={false}
          />
          <img
            ref={clawBRef}
            src={SCARE_ASSETS.claw}
            alt=""
            aria-hidden="true"
            className="hz-scare-claw is-bottom"
            style={{ left: `${plan.grabB}%` }}
            draggable={false}
          />
        </>
      )}
      <div ref={edgeRef} className="hz-scare-edge" />
    </div>
  );
}

/**
 * The look and the sound of Horror Mode around the table.
 * - the lantern's light circle (it shrinks as the oil drops),
 * - a green tint and flicker when the oil is low,
 * - a cool dim lightning flash at the edges now and then (with thunder; off with No flash or reduce motion),
 * - the owed jumpscare: randomized XYZ variants rendered full-screen in the FRONT layer (taps pass through),
 * - the sounds: seeded ambience after the first tap, stereo prop rattles when the monster approaches, escalation, stinger, scare.
 */
export function HorrorLayer({ h, muted, seed = 1 }: { h: Horror; muted: boolean; seed?: number }) {
  const [c, setC] = useState({ x: 40, y: 40, diag: 900 });
  useEffect(() => { if (h.on) preloadJumpscareFrames(); }, [h.on]);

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

  // Random periodic low-oil flicker: room stays steadily dark most of the time, with occasional irregular sputters.
  const veilRef = useRef(h.veilOpacity);
  veilRef.current = h.veilOpacity;
  const canPeriodicFlicker = h.flicker && h.veilOpacity > 0 && h.veilOpacity < 1;
  const [flickerVeil, setFlickerVeil] = useState<number | null>(null);
  useEffect(() => {
    if (!canPeriodicFlicker) {
      setFlickerVeil(null);
      return;
    }
    let cancelled = false;
    const timers: number[] = [];
    const schedule = () => {
      if (cancelled) return;
      const wait = 2600 + Math.random() * 4200;
      const t0 = window.setTimeout(() => {
        if (cancelled) return;
        const base = veilRef.current;
        const dip = Number(Math.min(0.97, base + 0.08 + Math.random() * 0.07).toFixed(3));
        const flash = Number(Math.max(0.18, base - (0.14 + Math.random() * 0.12)).toFixed(3));
        const d1 = 45 + Math.floor(Math.random() * 45);
        const d2 = 55 + Math.floor(Math.random() * 55);
        const d3 = 45 + Math.floor(Math.random() * 50);
        setFlickerVeil(flash);
        timers.push(
          window.setTimeout(() => { if (!cancelled) setFlickerVeil(dip); }, d1),
          window.setTimeout(() => { if (!cancelled) setFlickerVeil(Math.random() < 0.45 ? flash : base); }, d1 + d2),
          window.setTimeout(() => {
            if (!cancelled) {
              setFlickerVeil(null);
              schedule();
            }
          }, d1 + d2 + d3),
        );
      }, wait);
      timers.push(t0);
    };
    schedule();
    return () => {
      cancelled = true;
      timers.forEach((id) => clearTimeout(id));
      setFlickerVeil(null);
    };
  }, [canPeriodicFlicker]);

  // Something climbed into a breach: rattle the prop on that stereo side + subtle tension swell.
  const prevThreatEdge = useRef<string | null>(null);
  useEffect(() => {
    if (h.threat && h.threatEdge && prevThreatEdge.current !== h.threatEdge) {
      playHorrorHatchCue(h.threatEdge, "prop");
      playHorrorEscalation(-1, 0.35);
    } else if (h.threat && !prevThreatEdge.current) {
      playHorrorEscalation(-1, 0.35);
    }
    prevThreatEdge.current = h.threat ? (h.threatEdge ?? "active") : null;
  }, [h.threat, h.threatEdge]);
  useEffect(() => { if (h.escalateAt) playHorrorEscalation(-1, 1); }, [h.escalateAt]);
  useEffect(() => { if (h.scareAt) playJumpscare(); }, [h.scareAt]);
  useEffect(() => { if (h.lightningAt) playHorrorThunder(0.55 + Math.random() * 0.45); }, [h.lightningAt]);

  if (!h.on) return null;
  // The light circle is the whole screen at full oil and shrinks to a small pool around the lantern.
  const full = c.diag * 1.25;
  const radius = Math.round(c.diag * 0.17 + (full - c.diag * 0.17) * (h.oil / 100));
  const dark = `radial-gradient(circle at ${c.x}px ${c.y}px, rgba(0,0,0,0) 0, rgba(0,0,0,0) ${Math.round(radius * 0.4)}px, rgba(0,0,0,.55) ${Math.round(radius * 0.8)}px, rgba(0,0,0,.94) ${radius}px)`;
  return (
    <>
      <div aria-hidden="true" data-testid="hz-dark" className={`hz-dark ${h.flicker ? "is-flicker" : ""}`} style={{ background: dark }} />
      {h.veilOpacity > 0 && (
        <div
          aria-hidden="true"
          data-testid="hz-oil-veil"
          className="hz-oil-veil"
          style={{
            backgroundColor: `rgba(0, 0, 0, ${flickerVeil ?? h.veilOpacity})`,
            transition: flickerVeil !== null ? "background-color 0.04s linear" : undefined,
          }}
        />
      )}
      {h.low && <div aria-hidden="true" data-testid="hz-tint" className="hz-tint" />}
      {h.lightning && <div aria-hidden="true" data-testid="hz-lightning" className="hz-lightning" />}
      {h.scaring && <ScareStage calm={h.calm} scareKey={h.scareAt} />}
    </>
  );
}
