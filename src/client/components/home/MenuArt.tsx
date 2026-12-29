import { useEffect, useState } from "react";
import { useSettings } from "@/lib/settings";
import bodySilhouette from "../../../assets/images/door_body_notrench_1798540152585.jpg";
import headSilhouette from "../../../assets/images/door_head_matted_1798540541679.jpg";

/**
 * The red doorway on the right of the main menu in Horror mode (normal mode shows no doorway at all).
 *
 * A photorealistic pure-black cutout silhouette backlit by the crimson doorway:
 * - Lean, straight, NO trench coat, NO hunchback — hanging upside down from the top lintel.
 * - Drops slowly into view, then sways gently while its diagonal shadow grows across the slanted red floor light.
 * - Its two cupped hands cradle its own detached right-side-up monster head with wild matted hair (no hoodie) and piercing crimson eyes.
 * - Both the cradling hands/arms and the head snap into sharp random twitches together (synced to the floor shadow).
 * - With reduced motion or No flash, it hangs lowered and still.
 * (The full-detail sprinting jumpscare portrait stays reserved exclusively for the in-game jumpscare.)
 */
const DROP_MS = 3800;

type TossPose = {
  active: boolean;
  /** Head offset in SVG units relative to cupped-hands rest at (60, 151). */
  tx: number;
  ty: number;
  scale: number;
  rot: number;
  /** Cupped hands subtle recoil offset during throw/catch. */
  armY: number;
  /** Ground head shadow offset/scale/opacity on the red floor spill. */
  shX: number;
  shY: number;
  shScale: number;
  shOpacity: number;
};

const REST_POSE: TossPose = { active: false, tx: 0, ty: 0, scale: 1, rot: 0, armY: 0, shX: 0, shY: 0, shScale: 1, shOpacity: 1 };
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Sharp random twitches: a 10-20 degree jolt for 80-140 ms, sometimes twice, then 1.8-4.5 s dead still. */
function useTwitch(active: boolean) {
  const [angle, setAngle] = useState(0);
  useEffect(() => {
    if (!active) { setAngle(0); return; }
    let t = 0;
    let alive = true;
    const jolt = (then: () => void) => {
      const a = (10 + Math.random() * 10) * (Math.random() < 0.5 ? -1 : 1);
      setAngle(a);
      t = window.setTimeout(() => { if (!alive) return; setAngle(0); then(); }, 80 + Math.random() * 60);
    };
    const loop = () => {
      t = window.setTimeout(() => {
        if (!alive) return;
        jolt(() => {
          if (Math.random() < 0.3) t = window.setTimeout(() => alive && jolt(loop), 90 + Math.random() * 80);
          else loop();
        });
      }, 1800 + Math.random() * 2700);
    };
    t = window.setTimeout(loop, DROP_MS);
    return () => { alive = false; clearTimeout(t); };
  }, [active]);
  return angle;
}

/**
 * Randomly throws the monster's head out of the doorway toward the player,
 * bounces/rolls back at randomized speeds, then floats back up into its cupped hands.
 */
function useHeadToss(active: boolean) {
  const [dropped, setDropped] = useState(false);
  const [pose, setPose] = useState<TossPose>(REST_POSE);

  useEffect(() => {
    if (!active) {
      setDropped(true);
      setPose(REST_POSE);
      return;
    }
    setDropped(false);
    setPose(REST_POSE);
    let alive = true;
    let timer = 0;
    let raf = 0;

    const dropTimer = window.setTimeout(() => {
      if (alive) setDropped(true);
    }, DROP_MS);

    const runToss = () => {
      if (!alive) return;
      // Randomized throw target in the foreground toward the player & random roll-back speed
      const throwMs = 640 + Math.random() * 200;
      const rollMs = 1000 + Math.random() * 1450; // wide variation in rollback speed
      const floatMs = 880 + Math.random() * 320;
      const landX = -(46 + Math.random() * 38); // flung forward/left into the viewer space
      const landY = 138 + Math.random() * 16; // lands on foreground floor (~y=289..305)
      const peakScale = 2.45 + Math.random() * 0.75; // rushes closer to camera
      const throwSpin = (Math.random() < 0.5 ? -1 : 1) * (160 + Math.random() * 140);
      const rollEndX = -4 + Math.random() * 10; // rolls back near threshold center under hands
      const rollEndY = 114 + Math.random() * 8; // rests under the doorway (~y=265..273)
      const rollTurns = (Math.random() < 0.5 ? 1 : -1) * (360 + Math.random() * 360);
      const t0 = performance.now();

      const step = (now: number) => {
        if (!alive) return;
        const dt = now - t0;

        if (dt < throwMs) {
          const p = clamp01(dt / throwMs);
          if (p < 0.14) {
            const w = easeInOutSine(p / 0.14);
            setPose({
              active: true,
              tx: 0,
              ty: -5 * w,
              scale: 1 - 0.06 * w,
              rot: -8 * w,
              armY: -3 * w,
              shX: 2 * w,
              shY: 0,
              shScale: 1,
              shOpacity: 1,
            });
          } else {
            const f = easeOutCubic((p - 0.14) / 0.86);
            // Arcs outward toward the viewer then drops onto the foreground floor
            const arcLift = Math.sin(f * Math.PI) * 18;
            setPose({
              active: true,
              tx: landX * f,
              ty: landY * f - arcLift,
              scale: 1 + (peakScale - 1) * Math.pow(f, 0.85),
              rot: throwSpin * f,
              armY: 7 * Math.sin(Math.min(1, f * 1.4) * Math.PI),
              shX: -34 * f,
              shY: 4 * f,
              shScale: 1 + 0.65 * f,
              shOpacity: Math.max(0.28, 1 - 0.55 * Math.sin(f * Math.PI)),
            });
          }
          raf = requestAnimationFrame(step);
          return;
        }

        if (dt < throwMs + rollMs) {
          const p = clamp01((dt - throwMs) / rollMs);
          const e = easeInOutSine(p);
          const bounce = p < 0.18 ? Math.sin((p / 0.18) * Math.PI) * 9 : 0;
          const x = landX + (rollEndX - landX) * e;
          const y = landY + (rollEndY - landY) * e - bounce;
          const sc = peakScale + (1.06 - peakScale) * Math.pow(e, 0.82);
          setPose({
            active: true,
            tx: x,
            ty: y,
            scale: sc,
            rot: throwSpin + rollTurns * e,
            armY: 0,
            shX: -34 + 58 * e,
            shY: 4 - 8 * e,
            shScale: 1.65 - 0.72 * e,
            shOpacity: 0.82,
          });
          raf = requestAnimationFrame(step);
          return;
        }

        if (dt < throwMs + rollMs + floatMs) {
          const p = clamp01((dt - throwMs - rollMs) / floatMs);
          const e = easeInOutSine(p);
          const totalRot = throwSpin + rollTurns;
          // Bring rotation cleanly back to 0 (nearest full turn) while floating up
          const restRot = Math.round(totalRot / 360) * 360;
          setPose({
            active: true,
            tx: rollEndX * (1 - e),
            ty: rollEndY * (1 - e),
            scale: 1.06 - 0.06 * e,
            rot: totalRot + (restRot - totalRot) * e,
            armY: p > 0.78 ? Math.sin(((p - 0.78) / 0.22) * Math.PI) * 2.5 : 0,
            shX: 24 * (1 - e),
            shY: -4 * (1 - e),
            shScale: 0.93 + 0.07 * e,
            shOpacity: 0.82 + 0.18 * e,
          });
          raf = requestAnimationFrame(step);
          return;
        }

        setPose(REST_POSE);
        scheduleNext(false);
      };

      raf = requestAnimationFrame(step);
    };

    const scheduleNext = (first: boolean) => {
      if (!alive) return;
      const delay = first ? DROP_MS + 1600 + Math.random() * 2400 : 4200 + Math.random() * 4800;
      timer = window.setTimeout(runToss, delay);
    };

    scheduleNext(true);
    return () => {
      alive = false;
      clearTimeout(dropTimer);
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [active]);

  return { dropped, pose };
}

export function MenuArt() {
  const { s } = useSettings();
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const calm = s.noFlash || reduced;
  const twitch = useTwitch(!calm);
  const { dropped, pose } = useHeadToss(!calm);
  const activeTwitch = pose.active ? 0 : twitch;
  const handShiftX = (activeTwitch * 0.08).toFixed(2);
  const handShiftY = (Math.abs(activeTwitch) * 0.03 + pose.armY).toFixed(2);
  const armRot = (activeTwitch * 0.14).toFixed(2);

  const headNode = (
    <g
      className="door-head"
      data-throwing={pose.active ? "1" : undefined}
      style={{
        transformOrigin: "60px 151px",
        transform: pose.active
          ? `translate(${pose.tx.toFixed(2)}px, ${pose.ty.toFixed(2)}px) scale(${pose.scale.toFixed(3)}) rotate(${pose.rot.toFixed(1)}deg)`
          : `translate(${handShiftX}px, ${handShiftY}px) rotate(${activeTwitch}deg)`,
      }}
      data-twitch={activeTwitch ? "1" : undefined}
    >
      <image
        href={headSilhouette}
        x="41"
        y="132"
        width="38"
        height="38"
        preserveAspectRatio="xMidYMid meet"
        filter="url(#home-black-only)"
      />
      {/* Piercing crimson-red eyes glowing straight through the dark matted-hair silhouette */}
      <g filter="url(#home-eyeglow)" data-art="doorway-eyes">
        <path d="M54.3 148.9L58.4 147.9L58.0 149.4Z" fill="#ff0808" opacity=".95" />
        <path d="M65.7 148.9L61.6 147.9L62.0 149.4Z" fill="#ff0808" opacity=".95" />
        <ellipse cx="56.6" cy="148.8" rx="1.35" ry=".48" fill="#ff2a2a" transform="rotate(-8 56.6 148.8)" />
        <ellipse cx="63.4" cy="148.8" rx="1.35" ry=".48" fill="#ff2a2a" transform="rotate(8 63.4 148.8)" />
        <circle cx="56.6" cy="148.8" r=".28" fill="#ffe0d6" />
        <circle cx="63.4" cy="148.8" r=".28" fill="#ffe0d6" />
      </g>
    </g>
  );

  return (
    <svg className={`home-art ${calm ? "is-calm" : ""}`} viewBox="0 0 120 320" preserveAspectRatio="xMidYMax meet" role="img"
      aria-label="A dark figure hangs upside down in a red doorway holding its own head" style={{ overflow: "visible" }}>
      <defs>
        {/* the spill fades as it travels down and left, away from the threshold */}
        <linearGradient id="home-spill" gradientUnits="userSpaceOnUse" x1="70" y1="270" x2="-150" y2="322">
          <stop offset="0" stopColor="#ff2a2a" stopOpacity="0.92" />
          <stop offset=".35" stopColor="#d01418" stopOpacity="0.58" />
          <stop offset="1" stopColor="#6a0006" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="home-floorshade" gradientUnits="userSpaceOnUse" x1="120" y1="270" x2="120" y2="322">
          <stop offset="0" stopColor="#000" stopOpacity=".65" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        {/* Uniform cast shadow density across legs, torso, arms and head so legs match upper-body darkness */}
        <linearGradient id="home-shadow" gradientUnits="userSpaceOnUse" x1="60" y1="272" x2="-90" y2="320">
          <stop offset="0" stopColor="#000" stopOpacity=".56" />
          <stop offset=".6" stopColor="#000" stopOpacity=".52" />
          <stop offset="1" stopColor="#000" stopOpacity=".24" />
        </linearGradient>
        <filter id="home-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" /></filter>
        {/* the harsh backlight: a hot core behind the silhouette, fading to the frame */}
        <radialGradient id="home-doorglow" cx="50%" cy="46%" r="72%">
          <stop offset="0" stopColor="#ff6852" />
          <stop offset=".48" stopColor="#ff2d2d" />
          <stop offset="1" stopColor="#a6080e" />
        </radialGradient>
        <filter id="home-eyeglow" x="-220%" y="-220%" width="540%" height="540%">
          <feGaussianBlur stdDeviation="1.2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        {/* Converts white (#fff) -> alpha 0, dark cloth/hair -> crisp solid #000, keeping transparent letterbox pixels (A=0) transparent */}
        <filter id="home-black-only" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.8 -1.8 -1.8 4.6 0" />
        </filter>
        <clipPath id="home-doorclip"><rect x="14" y="10" width="92" height="260" /></clipPath>
      </defs>
      {/* the floor: ambient shadow, then the light pouring out down and to the left */}
      <rect x="-170" y="270" width="300" height="52" fill="url(#home-floorshade)" />
      <polygon points="16,270 104,270 70,322 -160,322" fill="url(#home-spill)" data-art="doorway-spill" />
      {/* its shadow: split legs letting doorway light pass between them, hips, torso, bent arms, and head */}
      <g className="door-shadow" filter="url(#home-soft)" data-art="doorway-shadow">
        <g fill="url(#home-shadow)">
          {/* left leg -> thigh/hip */}
          <path d="M50 271 L56 271 C50 278 44 285 37 291 L30 291 C37 285 44 278 50 271 Z" />
          {/* right leg -> thigh/hip (open light gap between the two legs) */}
          <path d="M63 271 L69 271 C63 278 56 286 48 292 L41 291 C49 285 57 278 63 271 Z" />
          {/* pelvis -> narrow waist -> shoulders */}
          <path d="M30 291 L48 292 C42 297 36 302 28 306 L1 308 C5 302 12 296 30 291 Z" />
        </g>
        {/* flared-out bent arms, elbows, and cupping hands — twitch in lockstep with the real arms */}
        <g
          style={{
            transformBox: "view-box",
            transformOrigin: "14px 307px",
            transform: `translate(${(activeTwitch * 0.14).toFixed(2)}px, ${(Math.abs(activeTwitch) * 0.04 + pose.armY * 0.35).toFixed(2)}px) rotate(${(activeTwitch * 0.35).toFixed(1)}deg)`,
          }}
        >
          {/* left flared arm: shoulder -> wide left elbow -> forearm -> cupped left hand */}
          <path
            d="M4 306 C-16 306 -38 306 -58 308 C-62 309 -61 312 -56 313 C-49 314 -43 314 -37 315 L-35 312 C-42 311 -46 310 -44 309 C-32 308 -14 309 2 309 Z"
            fill="url(#home-shadow)"
          />
          {/* right flared arm: shoulder -> wide right elbow -> forearm -> cupped right hand */}
          <path
            d="M27 305 C33 305 39 306 37 308 C31 311 10 313 -14 314 C-19 314 -21 312 -20 311 C-7 310 12 309 24 307 Z"
            fill="url(#home-shadow)"
          />
        </g>
        {/* detached wild-hair head shadow — follows throw/rollback on the floor spill or snaps with twitch */}
        <g
          data-art="doorway-shadow-head"
          data-twitch={activeTwitch ? "1" : undefined}
          style={{
            transformBox: "view-box",
            transformOrigin: "-24px 312px",
            opacity: pose.active ? pose.shOpacity : undefined,
            transform: pose.active
              ? `translate(${pose.shX.toFixed(2)}px, ${pose.shY.toFixed(2)}px) scale(${pose.shScale.toFixed(3)})`
              : `translate(${(activeTwitch * 0.26).toFixed(2)}px, ${(Math.abs(activeTwitch) * 0.08).toFixed(2)}px) rotate(${(activeTwitch * 1.2).toFixed(1)}deg)`,
          }}
        >
          <path
            d="M-19 311 L-24 309 L-29 310 L-36 308 L-41 310 L-48 309 L-52 312 L-59 313 L-53 315 L-56 318 L-47 317 L-42 320 L-35 318 L-28 319 L-24 316 L-18 315 Z"
            fill="url(#home-shadow)"
          />
        </g>
      </g>
      {/* the doorway (straight frame), harshly lit from behind */}
      <rect x="14" y="10" width="92" height="260" fill="url(#home-doorglow)" />
      {/* Body remains clipped at the top lintel; head unclips after drop so it can hurl forward toward the player */}
      <g clipPath="url(#home-doorclip)">
        <g className="door-drop" data-art="doorway-creature">
          <g className="door-sway">
            {/* Lean, straight, NO trench coat body flipped upside down — arms bent cradling the detached head */}
            <g
              className="door-body"
              data-art="doorway-body"
              style={{
                transformBox: "view-box",
                transformOrigin: "60px 10px",
                transform: activeTwitch || pose.armY ? `translate(${handShiftX}px, ${handShiftY}px) rotate(${armRot}deg)` : undefined,
              }}
            >
              <g transform="translate(0 176) scale(1 -1)">
                <image
                  href={bodySilhouette}
                  x="11"
                  y="4"
                  width="98"
                  height="174"
                  preserveAspectRatio="xMidYMid meet"
                  filter="url(#home-black-only)"
                />
              </g>
            </g>
          </g>
        </g>
      </g>
      <g clipPath={dropped ? undefined : "url(#home-doorclip)"}>
        <g className="door-drop">
          <g className="door-sway">
            {headNode}
          </g>
        </g>
      </g>
      {/* the frame edges and the threshold / baseboard line: exactly where the floor begins */}
      <path d="M13 270V9H107V270" fill="none" stroke="#1a0002" strokeWidth="2.5" />
      <path d="M6 270.5H114" stroke="#0c0001" strokeWidth="3.4" strokeLinecap="round" data-art="doorway-threshold" />
      <path d="M14 268.6H106" stroke="#ff6a5a" strokeWidth=".7" opacity=".55" />
    </svg>
  );
}


