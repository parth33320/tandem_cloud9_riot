import { useEffect, useState } from "react";
import { useSettings } from "@/lib/settings";

/**
 * The red doorway on the right of the main menu in Horror mode (normal mode shows no doorway at all).
 *
 * A pure-black, hooded figure backlit by the red light. It hangs UPSIDE DOWN from the lintel, straight and rigid
 * (legs hooked at the top, a narrow waist, wide sharp shoulders, no hunch), arms of natural length hanging cleanly at
 * its sides, a little outward. It slowly drops into view, then sways a little. Its head is the
 * wrong way up for its body: RIGHT side up, staring, with two narrow glowing crimson eyes, and now and then it snaps
 * into a sharp twitch. Its shadow on the slanted red floor light darkens and stretches as it comes down.
 * With reduce motion or the No flash switch it simply hangs there, lowered and still.
 * (The photographic creature is kept for the in-game jumpscare, so it stays a surprise.)
 */
const DROP_MS = 3800;

/** Sharp random head twitches: a 10-20 degree jolt for 80-140 ms, sometimes twice, then 1.8-4.5 s dead still. */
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
  return (
    <svg className={`home-art ${calm ? "is-calm" : ""}`} viewBox="0 0 120 320" preserveAspectRatio="xMidYMax meet" role="img"
      aria-label="A dark figure hangs upside down in a red doorway" style={{ overflow: "visible" }}>
      <defs>
        {/* the spill fades as it travels down and left, away from the threshold */}
        <linearGradient id="home-spill" gradientUnits="userSpaceOnUse" x1="70" y1="270" x2="-150" y2="322">
          <stop offset="0" stopColor="#ff2a2a" stopOpacity="0.9" />
          <stop offset=".35" stopColor="#d01418" stopOpacity="0.55" />
          <stop offset="1" stopColor="#6a0006" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="home-floorshade" gradientUnits="userSpaceOnUse" x1="120" y1="270" x2="120" y2="322">
          <stop offset="0" stopColor="#000" stopOpacity=".65" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="home-shadow" gradientUnits="userSpaceOnUse" x1="60" y1="272" x2="-90" y2="320">
          <stop offset="0" stopColor="#000" stopOpacity=".9" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <filter id="home-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" /></filter>
        {/* the harsh backlight: a hot core behind the figure, fading to the frame */}
        <radialGradient id="home-doorglow" cx="50%" cy="46%" r="72%">
          <stop offset="0" stopColor="#ff5a4a" />
          <stop offset=".45" stopColor="#ff3a3a" />
          <stop offset="1" stopColor="#c40c10" />
        </radialGradient>
        {/* a thin red rim where the light wraps around the silhouette's edges */}
        <filter id="home-rim" x="-20%" y="-20%" width="140%" height="140%">
          <feMorphology in="SourceAlpha" operator="dilate" radius=".6" result="d" />
          <feFlood floodColor="#ff4a3a" floodOpacity=".55" />
          <feComposite in2="d" operator="in" result="rim" />
          <feGaussianBlur in="rim" stdDeviation=".5" result="rimb" />
          <feMerge><feMergeNode in="rimb" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="home-eyeglow" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="1.1" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id="home-doorclip"><rect x="14" y="10" width="92" height="260" /></clipPath>
      </defs>
      {/* the floor: ambient shadow, then the light pouring out down and to the left */}
      <rect x="-170" y="270" width="300" height="52" fill="url(#home-floorshade)" />
      <polygon points="16,270 104,270 70,322 -160,322" fill="url(#home-spill)" data-art="doorway-spill" />
      {/* its shadow: faint and short while it is high up, dark and stretched across the spill once it hangs low */}
      <polygon className="door-shadow" points="50,271 70,271 -20,320 -78,320" fill="url(#home-shadow)" filter="url(#home-soft)" data-art="doorway-shadow" />
      {/* the doorway (straight frame), harshly lit from behind */}
      <rect x="14" y="10" width="92" height="260" fill="url(#home-doorglow)" />
      <g clipPath="url(#home-doorclip)">
        <g className="door-drop" data-art="doorway-creature">
          <g className="door-sway" filter="url(#home-rim)">
            <g className="door-body" fill="#000" data-art="doorway-body">
              {/* straight, rigid legs hooked over the lintel, hanging dead vertical to the hips */}
              <path d="M51 6H57L57.5 92H51.5Z" />
              <path d="M63 6H69L68.5 92H62.5Z" />
              {/* the torso, upside down and rigid: narrow waist at the hips, a straight back, wide sharp shoulders at the bottom */}
              <path d="M51 90H69L70.5 108L79.5 146L81 152H39L40.5 146L49.5 108Z" />
              {/* the neck */}
              <path d="M56.5 152H63.5L63 168H57Z" />
              {/* arms of natural length hanging cleanly from the shoulder points, angled a little outward */}
              <path d="M39 151L44 151L39.5 198L35 198Z" />
              <path d="M81 151L76 151L80.5 198L85 198Z" />
              {/* slender fingers */}
              <g stroke="#000" strokeWidth="1" strokeLinecap="round" fill="none">
                <path d="M35.4 197.5L34 208M36.6 198L35.8 210M37.8 198.2L37.8 210.5M39 198L39.8 208.5" />
                <path d="M84.6 197.5L86 208M83.4 198L84.2 210M82.2 198.2L82.2 210.5M81 198L80.2 208.5" />
              </g>
            </g>
            {/* the head, the wrong way up for the body: right side up, staring, with hair and hood falling to the floor */}
            <g className="door-head" style={{ transform: `rotate(${twitch}deg)` }} data-twitch={twitch ? "1" : undefined}>
              <path d="M49 172C49 164 71 164 71 172L72 186C71 196 66 202 60 202C54 202 49 196 48 186Z" fill="#000" />
              {/* the hood's edge and the long hair hanging down past the chin */}
              <path d="M46 170C47 160 73 160 74 170L76 196L72 214L69 204L66 218L62 206L58 220L54 206L51 216L48 204L44 196Z" fill="#000" />
              {/* two narrow, glowing crimson eyes in the hood's shadow */}
              <g filter="url(#home-eyeglow)" data-art="doorway-eyes">
                <path d="M52.6 182.6L57.6 181.4L57.2 183.1Z" fill="#ff0000" opacity=".9" />
                <path d="M67.4 182.6L62.4 181.4L62.8 183.1Z" fill="#ff0000" opacity=".9" />
                <ellipse cx="55.6" cy="182.4" rx="1.5" ry=".55" fill="#ff2424" transform="rotate(-8 55.6 182.4)" />
                <ellipse cx="64.4" cy="182.4" rx="1.5" ry=".55" fill="#ff2424" transform="rotate(8 64.4 182.4)" />
                {/* the glints sit dead centre: the eyes are locked on the player */}
                <circle cx="55.6" cy="182.4" r=".28" fill="#ffd6d0" />
                <circle cx="64.4" cy="182.4" r=".28" fill="#ffd6d0" />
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
