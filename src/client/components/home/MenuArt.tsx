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

export function MenuArt() {
  const { s } = useSettings();
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const calm = s.noFlash || reduced;
  const twitch = useTwitch(!calm);
  const handShiftX = (twitch * 0.08).toFixed(2);
  const handShiftY = (Math.abs(twitch) * 0.03).toFixed(2);
  const armRot = (twitch * 0.14).toFixed(2);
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
        <linearGradient id="home-shadow" gradientUnits="userSpaceOnUse" x1="60" y1="272" x2="-90" y2="320">
          <stop offset="0" stopColor="#000" stopOpacity=".92" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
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
      {/* its shadow: matches the lean body, wide flared-out bent elbows, cupped hands, and rough-haired head across the red spill */}
      <g className="door-shadow" filter="url(#home-soft)" data-art="doorway-shadow">
        {/* legs -> hips -> narrow waist -> torso anchored at the threshold */}
        <path
          d="M52 271 L68 271 C64 278 58 286 50 293 C44 298 37 302 28 306 L1 308 C4 303 9 299 14 294 C22 287 38 278 52 271 Z"
          fill="url(#home-shadow)"
        />
        {/* flared-out bent arms, elbows, and cupping hands — twitch subtly in lockstep with the real arms */}
        <g
          style={{
            transformBox: "view-box",
            transformOrigin: "14px 307px",
            transform: twitch ? `translate(${(twitch * 0.14).toFixed(2)}px, ${(Math.abs(twitch) * 0.04).toFixed(2)}px) rotate(${(twitch * 0.35).toFixed(1)}deg)` : undefined,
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
        {/* detached wild-hair head shadow cradled between the cupped shadow hands — snaps in lockstep with twitch */}
        <g
          data-art="doorway-shadow-head"
          data-twitch={twitch ? "1" : undefined}
          style={{
            transformBox: "view-box",
            transformOrigin: "-24px 312px",
            transform: `translate(${(twitch * 0.26).toFixed(2)}px, ${(Math.abs(twitch) * 0.08).toFixed(2)}px) rotate(${(twitch * 1.2).toFixed(1)}deg)`,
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
      <g clipPath="url(#home-doorclip)">
        <g className="door-drop" data-art="doorway-creature">
          <g className="door-sway">
            {/* Lean, straight, NO trench coat body flipped upside down — arms bent cradling the detached head; hands twitch with the head */}
            <g
              className="door-body"
              data-art="doorway-body"
              style={{
                transformBox: "view-box",
                transformOrigin: "60px 10px",
                transform: twitch ? `translate(${handShiftX}px, ${handShiftY}px) rotate(${armRot}deg)` : undefined,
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
            {/* Detached right-side-up monster head with wild matted hair cradled between the cupped hands — snaps sharply with the hands */}
            <g
              className="door-head"
              style={{ transform: `translate(${handShiftX}px, ${handShiftY}px) rotate(${twitch}deg)` }}
              data-twitch={twitch ? "1" : undefined}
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


