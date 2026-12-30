import type { CSSProperties, MutableRefObject } from "react";
import type { ScareVariant } from "./scareDirector";

export type ScareRigParts = {
  head: SVGGElement | null;
  jaw: SVGGElement | null;
  hairL: SVGGElement | null;
  hairR: SVGGElement | null;
  armL: SVGGElement | null;
  armR: SVGGElement | null;
  legL: SVGGElement | null;
  legR: SVGGElement | null;
  pupils: SVGGElement | null;
};

/**
 * Original horror art for Tandem, drawn here in SVG (nothing copied or traced; reference stills were mood only).
 *
 * The creature: grey-white cracked skin, heavy dark sockets around milky pale-pink eyes with no pupils, dark scratch
 * lines across the face, a gash with stitch marks, matted curly hair, a screaming mouth with uneven yellow teeth,
 * and pale thick-knuckled hands that grip the boards. It peers up from under floorboards through rusty chains.
 * The four edge props: chains on the left and right rails, an iron hook and grate overhead, an iron floor bar below.
 */

type Box = { x?: number; y?: number; width?: number; height?: number };
const CURLS = Array.from({ length: 46 }, (_, i) => {
  // curls packed around the top and sides of the head, seeded by index so the drawing never changes
  const a = Math.PI * (0.92 + (i / 45) * 1.16);
  const r = 86 + ((i * 37) % 17);
  const x = 100 + Math.cos(a) * r * 0.92, y = 110 + Math.sin(a) * r;
  const s = 7 + ((i * 13) % 6);
  return { x, y, s, k: i % 3 };
});
const STRANDS = [
  "M28 96C18 132 26 170 14 214", "M36 84C22 124 34 168 26 216", "M172 96C182 132 174 170 186 214", "M164 84C178 124 166 168 174 216",
  "M46 70C34 108 44 150 38 204", "M154 70C166 108 156 150 162 204", "M60 44C52 70 58 96 54 120", "M140 44C148 70 142 96 146 120",
];

/** The creature's face, viewBox 0 0 200 220. `peer` draws only the top (eyes and brow) for peeking out of a gap. */
export function MonsterFace({ className = "", style, peer = false, ...box }: { className?: string; style?: CSSProperties; peer?: boolean } & Box) {
  return (
    <svg viewBox={peer ? "0 20 200 120" : "0 0 200 220"} className={className} style={style} aria-hidden="true" data-art="monster" {...box}>
      <defs>
        <radialGradient id="mf-skin" cx="50%" cy="44%" r="62%">
          <stop offset="0" stopColor="#e4e2d8" /><stop offset=".55" stopColor="#c9c7bb" /><stop offset=".85" stopColor="#9b9a8e" /><stop offset="1" stopColor="#6d6c63" />
        </radialGradient>
        <radialGradient id="mf-socket" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#1a1218" /><stop offset=".55" stopColor="#3a2d36" stopOpacity=".95" /><stop offset="1" stopColor="#6a5f66" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="mf-eye" cx="46%" cy="40%" r="60%">
          <stop offset="0" stopColor="#fbe3dc" /><stop offset=".45" stopColor="#efb3ad" /><stop offset=".8" stopColor="#c86f73" /><stop offset="1" stopColor="#7d3239" />
        </radialGradient>
        <radialGradient id="mf-mouth" cx="50%" cy="38%" r="70%">
          <stop offset="0" stopColor="#7a1016" /><stop offset=".5" stopColor="#3d0509" /><stop offset="1" stopColor="#120103" />
        </radialGradient>
        <linearGradient id="mf-tooth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e5d396" /><stop offset=".7" stopColor="#bfa055" /><stop offset="1" stopColor="#7d6127" /></linearGradient>
        <filter id="mf-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.29  0 0 0 0 0.26  0 0 0 0.45 0" result="g" />
          <feComposite in="g" in2="SourceGraphic" operator="in" result="gi" />
          <feBlend in="SourceGraphic" in2="gi" mode="multiply" />
        </filter>
        <filter id="mf-glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {/* matted hair behind the head */}
      <path d="M22 120C10 60 50 14 100 14C150 14 190 60 178 120L186 216H14Z" fill="#2c1f17" />
      <g fill="none" strokeLinecap="round">
        {STRANDS.map((d, i) => <path key={i} d={d} stroke={i % 2 ? "#4b3526" : "#3a281c"} strokeWidth={i < 4 ? 5 : 3.5} />)}
      </g>
      {/* the head */}
      <g filter="url(#mf-grain)">
        <path d="M100 30C140 30 162 60 160 102C158 142 146 178 118 198C108 205 92 205 82 198C54 178 42 142 40 102C38 60 60 30 100 30Z" fill="url(#mf-skin)" />
        {/* grey make-up shadow pooling around the eyes and down the cheeks */}
        <ellipse cx="70" cy="94" rx="30" ry="24" fill="url(#mf-socket)" opacity=".9" />
        <ellipse cx="130" cy="94" rx="30" ry="24" fill="url(#mf-socket)" opacity=".9" />
        <path d="M48 112C56 132 64 140 72 142L66 126Z" fill="#5d5a55" opacity=".35" />
        <path d="M152 112C144 132 136 140 128 142L134 126Z" fill="#5d5a55" opacity=".35" />
        <path d="M44 108C40 150 60 184 84 198L70 170C56 150 50 130 44 108Z" fill="#59584f" opacity=".3" />
        <path d="M156 108C160 150 140 184 116 198L130 170C144 150 150 130 156 108Z" fill="#59584f" opacity=".3" />
      </g>
      {/* scratch lines across the face, dark with a red edge */}
      <g fill="none" strokeLinecap="round">
        {["M52 58L84 120", "M60 50L98 124", "M120 40L104 70", "M146 60L118 116", "M58 140L74 176", "M138 144L128 170", "M84 36L92 58"].map((d, i) => (
          <g key={i}><path d={d} stroke="#3a2a24" strokeWidth={i < 2 ? 1.8 : 1.3} opacity=".85" /><path d={d} stroke="#8c2a2a" strokeWidth=".6" transform="translate(1 0)" opacity=".7" /></g>
        ))}
      </g>
      {/* a gash on the forehead with stitch marks */}
      <path d="M112 46L140 58L134 64L108 52Z" fill="#6b1a1c" />
      <path d="M114 48L136 58" stroke="#2a0a0b" strokeWidth="1.4" />
      <g stroke="#2a1a16" strokeWidth="1.1">{[0, 1, 2, 3].map((i) => <path key={i} d={`M${116 + i * 6} ${43 + i * 2.6}l3 11`} />)}</g>
      {/* milky pale eyes, no pupils, rolled a little up */}
      <g filter="url(#mf-glow)">
        <ellipse cx="72" cy="92" rx="14" ry="8.5" transform="rotate(-8 72 92)" fill="url(#mf-eye)" />
        <ellipse cx="128" cy="92" rx="14" ry="8.5" transform="rotate(8 128 92)" fill="url(#mf-eye)" />
      </g>
      <g stroke="#a6474e" strokeWidth=".5" opacity=".7" fill="none">
        <path d="M60 92l6 1M62 96l5-1M84 90l-5 2" /><path d="M140 92l-6 1M138 96l-5-1M116 90l5 2" />
      </g>
      <path d="M56 86C64 80 80 80 88 86" stroke="#1d1418" strokeWidth="2.2" fill="none" />
      <path d="M144 86C136 80 120 80 112 86" stroke="#1d1418" strokeWidth="2.2" fill="none" />
      {!peer && (
        <>
          {/* nose */}
          <path d="M98 100C96 112 92 120 90 126C94 130 106 130 110 126C108 120 104 112 102 100" fill="#b5b3a8" stroke="#6a6860" strokeWidth="1" />
          <path d="M92 126C95 128 97 127 98 125M108 126C105 128 103 127 102 125" stroke="#3a3430" strokeWidth="1.4" fill="none" />
          {/* the screaming mouth */}
          <path d="M66 146C74 132 126 132 134 146C140 172 124 200 100 202C76 200 60 172 66 146Z" fill="url(#mf-mouth)" />
          <path d="M66 146C74 132 126 132 134 146C140 172 124 200 100 202C76 200 60 172 66 146Z" fill="none" stroke="#5a1418" strokeWidth="4" />
          <g fill="url(#mf-tooth)" stroke="#5e4618" strokeWidth=".6">
            <path d="M72 141L80 138L79 152L73 149Z" /><path d="M81 138L89 136L87 153L82 151Z" /><path d="M90 136L98 135L96 150L91 152Z" />
            <path d="M100 135L108 136L107 152L101 149Z" /><path d="M109 136L117 138L114 151L110 153Z" /><path d="M118 138L127 141L123 150L118 151Z" />
            <path d="M80 194L86 182L90 196Z" /><path d="M93 198L99 184L104 199Z" /><path d="M108 196L113 183L118 193Z" />
          </g>
          <path d="M80 160C90 168 110 168 120 160C116 176 84 176 80 160Z" fill="#8c1a22" opacity=".8" />
        </>
      )}
    </svg>
  );
}

/** A pale, thick-knuckled hand curled over an edge. viewBox 0 0 60 40. */
export function MonsterHand({ className = "", style, ...box }: { className?: string; style?: CSSProperties } & Box) {
  return (
    <svg viewBox="0 0 60 40" className={className} style={style} aria-hidden="true" {...box}>
      <path d="M4 40C4 28 8 22 16 20L54 18L56 40Z" fill="#c5c3b6" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path d={`M${14 + i * 10} 21C${13 + i * 10} 10 ${18 + i * 10} 4 ${22 + i * 10} 8C${24 + i * 10} 12 ${22 + i * 10} 19 ${22 + i * 10} 22Z`} fill="#d9d6ca" stroke="#5f5d55" strokeWidth=".8" />
          <ellipse cx={18.5 + i * 10} cy="9.5" rx="3.6" ry="3.2" fill="#c3c0b2" stroke="#5f5d55" strokeWidth=".6" />
          <path d={`M${15 + i * 10} 14q3 1.5 6 0`} stroke="#7d7a70" strokeWidth=".6" fill="none" />
          <path d={`M${17 + i * 10} 5.5q2 -1 3.5 .5`} stroke="#5b2a24" strokeWidth=".8" fill="none" opacity=".6" />
        </g>
      ))}
      <path d="M10 26L52 24M8 32L40 30" stroke="#77756b" strokeWidth=".7" opacity=".6" />
      <path d="M30 12l2 8" stroke="#7c2224" strokeWidth="1.2" opacity=".6" />
    </svg>
  );
}

/** One forged weathered steel chain link. */
function Link({ x, y, w, h, tilt = false }: { x: number; y: number; w: number; h: number; tilt?: boolean }) {
  return (
    <g transform={tilt ? `rotate(90 ${x + w / 2} ${y + h / 2})` : undefined}>
      <rect x={x + 0.6} y={y + 0.9} width={w} height={h} rx={h / 2.2} fill="none" stroke="rgba(0,0,0,.78)" strokeWidth="4.6" />
      <rect x={x} y={y} width={w} height={h} rx={h / 2.2} fill="none" stroke="#181b1f" strokeWidth="4.1" />
      <rect x={x} y={y} width={w} height={h} rx={h / 2.2} fill="none" stroke="#6f7a83" strokeWidth="2.6" />
      <rect x={x + 0.8} y={y + 0.7} width={w - 1.6} height={h - 1.4} rx={h / 2.4} fill="none" stroke="#e9f1f7" strokeWidth=".9" opacity=".88" />
    </g>
  );
}

export type BreachEdge = "left" | "right" | "top" | "bottom";
export type BreachArtProps = {
  edge: BreachEdge;
  /** 0 = sealed, 1 to 3 = how wide the gap is. */
  width: number;
  /** The player just found it here: its eyes and fingers show in the gap for a moment. */
  caught?: boolean;
  /** It lunged out of this breach. */
  lunge?: boolean;
  className?: string;
};

/**
 * One edge breach with its prop. Side rails (left, right) are 44 x 120 with a hanging chain; the top is a plank
 * with an iron hook and grate (120 x 44); the bottom is a floor gap held by an iron bar with bolted hinges (120 x 44).
 * The gap opens wider with `width`. Nothing in it is visible until the player checks (no eyes in advance).
 */
export function BreachArt({ edge, width, caught = false, lunge = false, className = "" }: BreachArtProps) {
  const w = Math.max(0, Math.min(3, width));
  const side = edge === "left" || edge === "right";
  const show = caught || lunge;
  if (side) {
    const gap = w === 0 ? 0 : 24 + w * 16;
    const gy = 60 - gap / 2;
    const mirror = edge === "right" ? "translate(44 0) scale(-1 1)" : undefined;
    return (
      <svg viewBox="0 0 44 120" className={className} aria-hidden="true" data-art={`breach-${edge}`}>
        <g transform={mirror}>
          <rect x="4" y="0" width="22" height="120" fill="#3a2414" stroke="#160b05" strokeWidth="1.4" />
          <path d="M10 0V120M18 0V120" stroke="#24150b" strokeWidth=".8" opacity=".8" />
          {gap > 0 && <path d={`M4 ${gy}L26 ${gy - 4}L26 ${gy + gap + 3}L4 ${gy + gap}Z`} fill="#030102" stroke="#6b0f14" strokeWidth="1.4" />}
          {show && gap > 0 && (
            <g>
              <ellipse cx="17" cy={gy + gap * 0.42} rx="5" ry="3" fill="#f0b4ae" />
              <ellipse cx="17" cy={gy + gap * 0.42} rx="2.4" ry="1.5" fill="#fbe3dc" />
              <MonsterHand x={-2} y={gy + gap - 14} width={26} height={18} />
            </g>
          )}
          {/* the chain hanging down the rail */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Link key={i} x={i % 2 ? 29 : 27} y={i * 15} w={i % 2 ? 9 : 13} h={i % 2 ? 14 : 10} />)}
          <path d="M30 2L33 14" stroke="#dfe6ea" strokeWidth=".9" opacity=".7" />
          {w === 0 && <path d="M6 52L24 68M24 52L6 68" stroke="#6d7276" strokeWidth="2.2" />}
        </g>
      </svg>
    );
  }
  const gap = w === 0 ? 0 : 6 + w * 6;
  if (edge === "top") {
    return (
      <svg viewBox="0 0 120 44" className={className} aria-hidden="true" data-art="breach-top">
        <rect x="0" y="0" width="120" height="14" fill="#3a2414" stroke="#160b05" strokeWidth="1.2" />
        {gap > 0 && <rect x="20" y="14" width="80" height={gap} fill="#030102" stroke="#6b0f14" strokeWidth="1.2" />}
        {show && gap > 0 && <><ellipse cx="50" cy={14 + gap / 2} rx="5" ry="2.6" fill="#f0b4ae" /><ellipse cx="70" cy={14 + gap / 2} rx="5" ry="2.6" fill="#f0b4ae" /></>}
        {/* the grate over the gap */}
        <g stroke="#4c5357" strokeWidth="2.2">{[28, 40, 52, 64, 76, 88].map((x) => <path key={x} d={`M${x} 12V${16 + Math.max(gap, 4)}`} />)}</g>
        <path d="M22 14H98" stroke="#7d868b" strokeWidth="1.8" />
        {/* the iron hook */}
        <path d="M60 0V18C60 30 48 30 48 22" fill="none" stroke="#2a2f33" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M60 0V18C60 30 48 30 48 22" fill="none" stroke="#7e878c" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M61 3V16" stroke="#e6eef2" strokeWidth=".8" opacity=".8" />
        {w === 0 && <path d="M34 20L86 20" stroke="#6d7276" strokeWidth="3" />}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 44" className={className} aria-hidden="true" data-art="breach-bottom">
      <rect x="0" y="22" width="120" height="22" fill="#3a2414" stroke="#160b05" strokeWidth="1.2" />
      <path d="M30 22V44M60 22V44M90 22V44" stroke="#24150b" strokeWidth=".9" />
      {gap > 0 && <rect x="14" y={22 - gap} width="92" height={gap + 2} fill="#030102" stroke="#6b0f14" strokeWidth="1.2" />}
      {show && gap > 0 && (
        <>
          <ellipse cx="48" cy={22 - gap / 2} rx="5" ry="2.6" fill="#f0b4ae" /><ellipse cx="72" cy={22 - gap / 2} rx="5" ry="2.6" fill="#f0b4ae" />
          <MonsterHand x={78} y={6} width={28} height={18} />
        </>
      )}
      {/* the iron floor bar and its bolted hinges */}
      <rect x="6" y="18" width="108" height="7" rx="1.5" fill="#3b4044" stroke="#15181a" strokeWidth="1" />
      <path d="M8 19.5H112" stroke="#c9d2d6" strokeWidth=".8" opacity=".75" />
      {[10, 110].map((x) => (
        <g key={x}><rect x={x - 7} y="14" width="14" height="15" rx="1.5" fill="#2e3235" stroke="#111" strokeWidth=".8" /><circle cx={x - 3} cy="18" r="1.5" fill="#8b9499" /><circle cx={x + 3} cy="25" r="1.5" fill="#8b9499" /></g>
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => <Link key={i} x={22 + i * 13} y={i % 2 ? 30 : 32} w={i % 2 ? 9 : 14} h={i % 2 ? 10 : 7} />)}
      {w === 0 && <path d="M30 10L90 10" stroke="#6d7276" strokeWidth="3" />}
    </svg>
  );
}

/**
 * The photorealistic worn-metal props framing the 4 display edges:
 * - Left & right: forged pitted steel hanging chains with rust patina & articulated links
 * - Top: scratched brushed-steel overhead grate with 3 individually swinging butcher hooks
 * - Bottom: bolted wrought-steel floor latch bar with rust/oil wear, hinged clasps & hanging iron padlock
 */
export function EdgeProp({ edge, className = "" }: { edge: BreachEdge; className?: string }) {
  if (edge === "left" || edge === "right") {
    const gSide = `hz-chain-side-${edge}`;
    const gFace = `hz-chain-face-${edge}`;
    return (
      <svg viewBox="0 0 24 320" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" data-art={`prop-${edge}`}>
        <defs>
          <linearGradient id={gSide} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1b1f24" />
            <stop offset="35%" stopColor="#9aa5ae" />
            <stop offset="52%" stopColor="#ffffff" />
            <stop offset="72%" stopColor="#4f5860" />
            <stop offset="100%" stopColor="#121518" />
          </linearGradient>
          <linearGradient id={gFace} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#eef5fa" />
            <stop offset="40%" stopColor="#7c8791" />
            <stop offset="78%" stopColor="#3c434a" />
            <stop offset="100%" stopColor="#14171b" />
          </linearGradient>
        </defs>
        {/* Top forged wall bracket anchor */}
        <rect x="4" y="0" width="16" height="9" rx="1" fill="#2c3238" stroke="#0d0f12" strokeWidth="1" />
        <path d="M5 1.2H19" stroke="#aeb8c0" strokeWidth=".8" opacity=".75" />
        <circle cx="8" cy="4.5" r="1.4" fill="#636d75" stroke="#111" strokeWidth=".6" />
        <circle cx="16" cy="4.5" r="1.4" fill="#636d75" stroke="#111" strokeWidth=".6" />
        <ellipse cx="12" cy="8.5" rx="4" ry="2.2" fill="#3a2012" opacity=".55" />
        {/* Articulated hanging forged chain links */}
        {Array.from({ length: 19 }, (_, i) => {
          const y = 7 + i * 16;
          const isSide = i % 2 === 1;
          const rust = i % 3 === 0 || i % 7 === 0;
          return (
            <g key={i} className="hz-chain-seg" style={{ transformOrigin: `12px ${Math.max(4, y)}px`, ["--ci" as string]: i }}>
              {isSide ? (
                <g>
                  <rect x="9.6" y={y + 0.8} width="5.6" height="17.5" rx="2.8" fill="rgba(0,0,0,.78)" />
                  <rect x="9.2" y={y} width="5.6" height="17.2" rx="2.8" fill={`url(#${gSide})`} stroke="#101316" strokeWidth="1" />
                  <path d={`M11.1 ${y + 2}V${y + 14.5}`} stroke="#ffffff" strokeWidth=".85" opacity=".88" strokeLinecap="round" />
                  <path d={`M9.5 ${y + 8.5}H14.5`} stroke="#111417" strokeWidth=".7" opacity=".65" />
                  {rust && <ellipse cx="12" cy={y + 11.5} rx="2.2" ry="2.8" fill="#5e2a12" opacity=".48" />}
                </g>
              ) : (
                <g>
                  <rect x="5.4" y={y + 0.8} width="13.8" height="13.6" rx="6.2" fill="none" stroke="rgba(0,0,0,.8)" strokeWidth="4.6" />
                  <rect x="5" y={y} width="14" height="13.6" rx="6.2" fill="none" stroke="#13161a" strokeWidth="4.1" />
                  <rect x="5" y={y} width="14" height="13.6" rx="6.2" fill="none" stroke={`url(#${gFace})`} strokeWidth="2.7" />
                  <path d={`M7.5 ${y + 1.2}A4.6 4.6 0 0 1 16.5 ${y + 1.4}`} fill="none" stroke="#ffffff" strokeWidth=".95" opacity=".9" strokeLinecap="round" />
                  <path d={`M4.6 ${y + 6.8}L6.8 ${y + 6.8}M17.2 ${y + 6.8}L19.4 ${y + 6.8}`} stroke="#23272c" strokeWidth=".8" />
                  {rust && <ellipse cx="6.2" cy={y + 9.2} rx="2.4" ry="1.8" fill="#682d13" opacity=".52" />}
                </g>
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  if (edge === "top") {
    return (
      <svg viewBox="0 0 320 30" preserveAspectRatio="none" className={className} aria-hidden="true" data-art="prop-top">
        <defs>
          <linearGradient id="hz-steel-top" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#353b40" />
            <stop offset="16%" stopColor="#8d99a2" />
            <stop offset="28%" stopColor="#eef5fa" />
            <stop offset="44%" stopColor="#464e55" />
            <stop offset="68%" stopColor="#adb9c2" />
            <stop offset="80%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#3a4147" />
          </linearGradient>
          <linearGradient id="hz-hook-steel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="42%" stopColor="#9aa6af" />
            <stop offset="80%" stopColor="#3c4349" />
            <stop offset="100%" stopColor="#14171a" />
          </linearGradient>
          <filter id="hz-wear-top" x="-2%" y="-2%" width="104%" height="104%">
            <feTurbulence type="fractalNoise" baseFrequency="0.18 0.45" numOctaves="2" seed="7" result="noise" />
            <feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 0 0.06  0 0 0 0.22 0" in="noise" result="patina" />
            <feComposite in="patina" in2="SourceGraphic" operator="atop" />
          </filter>
        </defs>
        {/* Grate assembly (rattles slightly as a unit) */}
        <g className="hz-grate-body" filter="url(#hz-wear-top)">
          {/* Deep cast shadow under overhead lintel */}
          <rect x="0" y="5" width="320" height="4" fill="#000" opacity=".62" />
          {/* Top brushed-steel lintel beam with wear scratches & rust */}
          <rect x="0" y="0" width="320" height="6.5" fill="url(#hz-steel-top)" stroke="#0d0f11" strokeWidth=".8" />
          <path d="M0 1.2H320" stroke="#ffffff" strokeWidth=".95" opacity=".78" />
          {/* Wear scratches & rust stains on the beam */}
          <path d="M36 1.5L45 5.2M118 2L126 5M210 1L202 5.5M278 1.5L289 4.8" stroke="#181b1e" strokeWidth=".7" opacity=".65" />
          <ellipse cx="64" cy="4" rx="14" ry="2.2" fill="#5e2a12" opacity=".36" />
          <ellipse cx="195" cy="3.5" rx="18" ry="2.4" fill="#4f220e" opacity=".32" />
          <ellipse cx="268" cy="4.2" rx="11" ry="2" fill="#5e2a12" opacity=".34" />
          {/* Bottom horizontal steel grate bar */}
          <rect x="0" y="14" width="320" height="3.5" fill="url(#hz-steel-top)" stroke="#111417" strokeWidth=".8" />
          <path d="M0 14.9H320" stroke="#f0f6fa" strokeWidth=".7" opacity=".78" />
          {/* Wrought steel vertical grate bars with shadow & bevel */}
          <g stroke="#0c0e10" strokeWidth="4.2">
            {Array.from({ length: 19 }, (_, i) => <path key={`s${i}`} d={`M${8 + i * 16.8} 4V18`} />)}
          </g>
          <g stroke="#78838c" strokeWidth="2.2">
            {Array.from({ length: 19 }, (_, i) => <path key={`b${i}`} d={`M${8 + i * 16.8} 4V17.4`} />)}
          </g>
          <g stroke="#eef6fb" strokeWidth=".75" opacity=".82">
            {Array.from({ length: 19 }, (_, i) => <path key={`h${i}`} d={`M${7.2 + i * 16.8} 5.2V15`} />)}
          </g>
          {/* Corner hex bolts */}
          {[9, 311].map((x) => (
            <g key={x}>
              <circle cx={x} cy="3.3" r="2.1" fill="#9da8b0" stroke="#121518" strokeWidth=".7" />
              <path d={`M${x - 1} 3.3H${x + 1}`} stroke="#1f2326" strokeWidth=".7" />
            </g>
          ))}
        </g>
        {/* Three forged hanging butcher hooks suspended from bolted shackles (swing independently) */}
        {[80, 160, 240].map((x, idx) => (
          <g key={x}>
            <rect x={x - 5} y="1" width="10" height="5.5" rx="1" fill="#2c3238" stroke="#0d0f12" strokeWidth=".8" />
            <circle cx={x} cy="4.2" r="2" fill="#8b97a0" stroke="#121518" strokeWidth=".8" />
            <g className={`hz-hook hz-hook-${idx}`} style={{ transformOrigin: `${x}px 4.2px` }}>
              {/* Hook shadow */}
              <path d={`M${x + 1} 5.2V18.5C${x + 1} 27.2 ${x - 11} 27.2 ${x - 11} 19.5`} fill="none" stroke="rgba(0,0,0,.8)" strokeWidth="5.4" strokeLinecap="round" />
              {/* Forged hook outer casing + metallic body */}
              <path d={`M${x} 4.2V18C${x} 26.5 ${x - 11.5} 26.5 ${x - 11.5} 18.8C${x - 11.5} 16.5 ${x - 10} 15 ${x - 9.2} 14.2`} fill="none" stroke="#121518" strokeWidth="4.4" strokeLinecap="round" />
              <path d={`M${x} 4.2V18C${x} 26.5 ${x - 11.5} 26.5 ${x - 11.5} 18.8C${x - 11.5} 16.5 ${x - 10} 15 ${x - 9.2} 14.2`} fill="none" stroke="url(#hz-hook-steel)" strokeWidth="2.4" strokeLinecap="round" />
              {/* Specular edge + dried rust/grime stain near curve */}
              <path d={`M${x + 0.6} 6V17.5C${x + 0.6} 23.8 ${x - 6.5} 25 ${x - 9.6} 22.5`} fill="none" stroke="#ffffff" strokeWidth=".9" opacity=".92" strokeLinecap="round" />
              <circle cx={x - 6} cy="24.4" r="1.4" fill="#5e1b13" opacity=".62" />
            </g>
          </g>
        ))}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 24" preserveAspectRatio="none" className={className} aria-hidden="true" data-art="prop-bottom">
      <defs>
        <linearGradient id="hz-steel-bot" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#383e44" />
          <stop offset="18%" stopColor="#a7b3bc" />
          <stop offset="28%" stopColor="#f3f8fc" />
          <stop offset="48%" stopColor="#4c555d" />
          <stop offset="74%" stopColor="#b8c4cd" />
          <stop offset="86%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#394047" />
        </linearGradient>
        <linearGradient id="hz-lock-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#cfd9e0" />
          <stop offset="48%" stopColor="#58626a" />
          <stop offset="100%" stopColor="#1b2024" />
        </linearGradient>
      </defs>
      {/* Recessed floor threshold shadow */}
      <rect x="0" y="0" width="320" height="6" fill="#040202" opacity=".7" />
      <g className="hz-floor-bar">
        {/* Forged steel floor security latch bar */}
        <rect x="0" y="8" width="320" height="9" rx="1" fill="url(#hz-steel-bot)" stroke="#0f1215" strokeWidth="1" />
        <path d="M0 9.5H320" stroke="#ffffff" strokeWidth=".95" opacity=".84" />
        <path d="M0 15.6H320" stroke="#111518" strokeWidth="1.3" opacity=".8" />
        {/* Worn rust blotches & diagonal metal gouges */}
        <ellipse cx="48" cy="13" rx="16" ry="3" fill="#5e2812" opacity=".42" />
        <ellipse cx="182" cy="11.5" rx="22" ry="2.8" fill="#4f210e" opacity=".38" />
        <ellipse cx="272" cy="14" rx="14" ry="2.5" fill="#5e2812" opacity=".4" />
        <path d="M62 8.5L70 16M134 9L127 16M246 8.5L254 15.5" stroke="#16191d" strokeWidth=".85" opacity=".7" />
        {/* Bolted steel hinge plates with hex bolts & rust rings */}
        {[14, 108, 212, 306].map((x) => (
          <g key={x}>
            <rect x={x - 7.5} y="5" width="15" height="15" rx="1" fill="#3b434a" stroke="#0d1013" strokeWidth="1" />
            <path d={`M${x - 6.5} 6H${x + 6.5}`} stroke="#dce6ed" strokeWidth=".75" opacity=".85" />
            <circle cx={x - 3.2} cy="9" r="1.5" fill="#eef5fa" stroke="#1a1e22" strokeWidth=".5" />
            <circle cx={x + 3.2} cy="15.5" r="1.5" fill="#cdd8e0" stroke="#1a1e22" strokeWidth=".5" />
            <circle cx={x - 3.2} cy="9" r="2.6" fill="none" stroke="#632b14" strokeWidth=".6" opacity=".45" />
          </g>
        ))}
        {/* Hinged iron latch clasps at 80 and 240 */}
        {[80, 240].map((x, idx) => (
          <g key={x} className="hz-clasp" style={{ transformOrigin: `${x}px 7px`, ["--li" as string]: idx }}>
            <rect x={x - 4} y="5" width="8" height="14" rx="1.2" fill="#4f5860" stroke="#0e1114" strokeWidth=".9" />
            <path d={`M${x - 2.8} 6.2H${x + 2.8}`} stroke="#ffffff" strokeWidth=".7" opacity=".8" />
            <circle cx={x} cy="15" r="1.7" fill="#181c20" stroke="#c3ced6" strokeWidth=".6" />
          </g>
        ))}
        {/* Center bolted hasp & dangling weathered iron padlock */}
        <rect x="153" y="4" width="14" height="7" rx="1" fill="#2e343a" stroke="#0c0e11" strokeWidth=".9" />
        <circle cx="160" cy="7.5" r="2" fill="#b4c0c8" stroke="#121518" strokeWidth=".7" />
        <g className="hz-padlock" style={{ transformOrigin: "160px 7.5px" }}>
          <path d="M156.5 8V5.5a3.5 3.5 0 0 1 7 0V8" fill="none" stroke="#9aa6af" strokeWidth="1.9" />
          <path d="M156.5 7.5V5.5a3.5 3.5 0 0 1 7 0V7.5" fill="none" stroke="#ffffff" strokeWidth=".6" opacity=".8" />
          <rect x="154" y="8.5" width="12" height="12" rx="1.5" fill="url(#hz-lock-steel)" stroke="#0d1013" strokeWidth="1" />
          <path d="M155 9.8H165" stroke="#ffffff" strokeWidth=".7" opacity=".78" />
          <circle cx="160" cy="13.5" r="1.3" fill="#0d0f11" />
          <path d="M160 14.5V17.5" stroke="#0d0f11" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="163" cy="17.5" rx="2.2" ry="1.8" fill="#5c2711" opacity=".55" />
        </g>
      </g>
    </svg>
  );
}

type RiftGeom = { w: number; h: number; outer: string; inner: string; spurs: string[] };

function makeRiftGeom(edge: BreachEdge, slot: number, seed = 0): RiftGeom {
  const v = edge === "left" || edge === "right";
  const w = v ? 44 : 64;
  const h = v ? 52 : 44;
  let s =
    ((edge === "left" ? 17 : edge === "right" ? 53 : edge === "top" ? 89 : 131) +
      slot * 197 +
      seed * 313) >>>
    0;
  const rng = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const cx = w * (0.46 + rng() * 0.08);
  const cy = h * (0.46 + rng() * 0.08);
  const rx = w * 0.41;
  const ry = h * 0.41;
  const count = 13 + (slot % 3);
  const angleOffset = rng() * Math.PI * 2;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < count; i++) {
    const a = angleOffset + (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.24;
    // Jagged teeth alternating in depth for a torn dimensional fracture rather than a box or smooth oval
    const jagged = i % 2 === 0 ? 0.72 + rng() * 0.42 : 0.48 + rng() * 0.34;
    const x = Math.max(1.5, Math.min(w - 1.5, cx + Math.cos(a) * rx * jagged));
    const y = Math.max(1.5, Math.min(h - 1.5, cy + Math.sin(a) * ry * jagged));
    pts.push([Number(x.toFixed(1)), Number(y.toFixed(1))]);
  }
  const outer = `M${pts.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
  const inner = `M${pts
    .map(([x, y]) => `${(cx + (x - cx) * 0.74).toFixed(1)} ${(cy + (y - cy) * 0.74).toFixed(1)}`)
    .join("L")}Z`;
  const spurs: string[] = [];
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(rng() * pts.length);
    const [px, py] = pts[idx]!;
    const a = Math.atan2(py - cy, px - cx) + (rng() - 0.5) * 0.75;
    const l1 = 3.5 + rng() * 4.5;
    const l2 = 2.5 + rng() * 4;
    const mx = px + Math.cos(a) * l1;
    const my = py + Math.sin(a) * l1;
    const tx = mx + Math.cos(a + (rng() - 0.5) * 1.1) * l2;
    const ty = my + Math.sin(a + (rng() - 0.5) * 1.1) * l2;
    spurs.push(`M${px} ${py}L${mx.toFixed(1)} ${my.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}`);
  }
  return { w, h, outer, inner, spurs };
}

/** One rift's dark jagged interior tear and weathered depth. Sealed rifts have crossed planks nailed over them. */
export function HoleFrame({ edge, slot = 0, seed = 0, sealed = false, className = "" }: { edge: BreachEdge; slot?: number; seed?: number; sealed?: boolean; className?: string }) {
  const g = makeRiftGeom(edge, slot, seed);
  return (
    <svg viewBox={`0 0 ${g.w} ${g.h}`} className={className} aria-hidden="true" overflow="visible">
      {/* Dark torn fracture collar */}
      <path d={g.outer} fill="#140507" stroke="#040102" strokeWidth="2.2" strokeLinejoin="miter" />
      {/* Pitch-black abyss inside the crack */}
      <path d={g.inner} fill="#020102" />
      {sealed && (
        <g>
          <path d={`M4 ${g.h * 0.25}L${g.w - 4} ${g.h * 0.44}L${g.w - 5} ${g.h * 0.56}L3 ${g.h * 0.37}Z`} fill="#4d321f" stroke="#180e07" strokeWidth="1" />
          <path d={`M3 ${g.h * 0.64}L${g.w - 5} ${g.h * 0.48}L${g.w - 4} ${g.h * 0.6}L4 ${g.h * 0.76}Z`} fill="#3e2718" stroke="#180e07" strokeWidth="1" />
          <circle cx="8" cy={g.h * 0.33} r="1.1" fill="#9ea6ab" />
          <circle cx={g.w - 8} cy={g.h * 0.49} r="1.1" fill="#9ea6ab" />
          <circle cx="8" cy={g.h * 0.68} r="1.1" fill="#9ea6ab" />
          <circle cx={g.w - 8} cy={g.h * 0.54} r="1.1" fill="#9ea6ab" />
        </g>
      )}
    </svg>
  );
}

/** Crimson jagged rift outline rendered separately from the dimmed void so the red tear contour stays visible in darkness. */
export function HoleRim({ edge, slot = 0, seed = 0, sealed = false, className = "" }: { edge: BreachEdge; slot?: number; seed?: number; sealed?: boolean; className?: string }) {
  const g = makeRiftGeom(edge, slot, seed);
  return (
    <svg viewBox={`0 0 ${g.w} ${g.h}`} className={className} aria-hidden="true" overflow="visible" data-sealed={sealed || undefined}>
      <path d={g.outer} fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinejoin="miter" opacity=".26" />
      <path d={g.outer} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="miter" />
      {g.spurs.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" opacity=".88" />
      ))}
    </svg>
  );
}

/** Vector assets are inline and instantaneous; kept as a no-op for caller compatibility. */
export function preloadJumpscareFrames() {
  /* no-op: backgroundless vector horror models render immediately at any zoom */
}

/**
 * Razor-sharp, backgroundless peeking horror creature for the edge rifts.
 * High-contrast skeletal brow, glaring crimson-veined pale eyes with darting pinpoint pupils,
 * pinched bony nose, bleeding stitched gash, snarling fanged jaw, and two flexing clawed hands
 * gripping the edge of the rift.
 */
export function MonsterRiftPeek({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg
      viewBox="0 0 180 140"
      className={className}
      style={style}
      aria-hidden="true"
      data-art="monster-rift-peek"
      overflow="visible"
    >
      <defs>
        <radialGradient id="mrp-skin" cx="50%" cy="44%" r="58%">
          <stop offset="0%" stopColor="#efeadd" />
          <stop offset="58%" stopColor="#bcb8aa" />
          <stop offset="100%" stopColor="#5e5c54" />
        </radialGradient>
        <radialGradient id="mrp-socket" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#050203" />
          <stop offset="70%" stopColor="#160a0d" />
          <stop offset="100%" stopColor="rgba(22,10,13,0)" />
        </radialGradient>
        <radialGradient id="mrp-eye" cx="50%" cy="48%" r="52%">
          <stop offset="0%" stopColor="#fff7e6" />
          <stop offset="48%" stopColor="#ff9a6a" />
          <stop offset="82%" stopColor="#c92026" />
          <stop offset="100%" stopColor="#3d0408" />
        </radialGradient>
        <linearGradient id="mrp-tooth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3e6be" />
          <stop offset="70%" stopColor="#b99c58" />
          <stop offset="100%" stopColor="#5c471b" />
        </linearGradient>
      </defs>

      {/* Peeking head group (bobs & tilts menacingly) */}
      <g className="hz-rift-head" style={{ transformOrigin: "90px 104px" }}>
        {/* Whipping matted hair strands (no background fill) */}
        <g className="hz-rift-hair" stroke="#16100d" strokeLinecap="round" fill="none">
          <path d="M40 72C26 52 24 32 32 16" strokeWidth="5.5" />
          <path d="M48 56C36 38 42 20 52 8" strokeWidth="4.2" />
          <path d="M140 72C154 52 156 32 148 16" strokeWidth="5.5" />
          <path d="M132 56C144 38 138 20 128 8" strokeWidth="4.2" />
          <path d="M62 34C58 20 66 8 78 6" strokeWidth="3.2" />
          <path d="M118 34C122 20 114 8 102 6" strokeWidth="3.2" />
          <path d="M44 68C48 22 66 10 90 10C114 10 132 22 136 68L130 98H50Z" fill="#181210" stroke="none" />
        </g>

        {/* Cracked gaunt skull */}
        <path
          d="M90 16C118 16 135 36 134 65C133 84 123 102 106 112C99 116 81 116 74 112C57 102 47 84 46 65C45 36 62 16 90 16Z"
          fill="url(#mrp-skin)"
          stroke="#181312"
          strokeWidth="2.2"
        />
        {/* Hollow cheekbone shadows */}
        <path d="M51 74C57 88 64 94 72 95L62 80Z" fill="#3a3330" opacity=".68" />
        <path d="M129 74C123 88 116 94 108 95L118 80Z" fill="#3a3330" opacity=".68" />
        {/* Deep dark brow creases & cheek cracks */}
        <path d="M56 36L78 64M124 38L104 64M62 82L70 98M118 82L110 98" stroke="#2c1816" strokeWidth="1.5" strokeLinecap="round" opacity=".82" />

        {/* Bleeding stitched gash on forehead */}
        <path d="M102 25L124 36L119 42L98 31Z" fill="#7d1014" />
        <path d="M103 27L121 36" stroke="#ff6b6b" strokeWidth=".9" opacity=".75" />
        <g stroke="#1b0908" strokeWidth="1.4">
          <path d="M105 24L107 34" /><path d="M111 27L113 37" /><path d="M117 30L119 40" />
        </g>

        {/* Deep pitch-dark eye sockets */}
        <ellipse cx="70" cy="58" rx="19" ry="14" fill="url(#mrp-socket)" />
        <ellipse cx="110" cy="58" rx="19" ry="14" fill="url(#mrp-socket)" />

        {/* Glaring glowing eyes with darting pupils */}
        <g className="hz-rift-eyes">
          <path d="M54 57Q70 46 84 58Q70 68 54 57Z" fill="url(#mrp-eye)" stroke="#140708" strokeWidth="1.6" />
          <path d="M126 57Q110 46 96 58Q110 68 126 57Z" fill="url(#mrp-eye)" stroke="#140708" strokeWidth="1.6" />
          <g className="hz-rift-pupil">
            <circle cx="70" cy="57" r="4.1" fill="#1a0204" />
            <circle cx="110" cy="57" r="4.1" fill="#1a0204" />
            <circle cx="71.2" cy="55.6" r="1.4" fill="#fff6ea" />
            <circle cx="111.2" cy="55.6" r="1.4" fill="#fff6ea" />
          </g>
        </g>
        {/* Sharp angry brow ridge */}
        <path d="M52 49C62 46 74 49 84 54M128 49C118 46 106 49 96 54" stroke="#130d0c" strokeWidth="3.2" strokeLinecap="round" fill="none" />

        {/* Pinched skeletal nose & nostrils */}
        <path d="M88 60L84 74L90 77L96 74L92 60" fill="#9a9588" stroke="#302b28" strokeWidth="1.2" strokeLinejoin="round" />
        <ellipse cx="86.5" cy="74.5" rx="2.1" ry="1.4" fill="#150809" />
        <ellipse cx="93.5" cy="74.5" rx="2.1" ry="1.4" fill="#150809" />

        {/* Upper lip + teeth + articulated lower jaw */}
        <path d="M68 86Q90 78 112 86L109 94Q90 88 71 94Z" fill="#2d0407" stroke="#180506" strokeWidth="1.4" />
        <g fill="url(#mrp-tooth)" stroke="#3d2d0c" strokeWidth=".6">
          <path d="M72 86L77 95L80 85Z" /><path d="M80 85L84 96L88 84Z" /><path d="M88 84L90 95L93 84Z" />
          <path d="M93 84L96 96L100 85Z" /><path d="M100 85L103 95L108 86Z" />
        </g>
        <g className="hz-rift-jaw" style={{ transformOrigin: "90px 92px" }}>
          <path d="M69 91C75 110 105 110 111 91C103 102 77 102 69 91Z" fill="#1c0204" stroke="#5c1317" strokeWidth="1.5" />
          <g fill="url(#mrp-tooth)" stroke="#3d2d0c" strokeWidth=".6">
            <path d="M74 98L78 89L82 99Z" /><path d="M85 101L90 90L94 101Z" /><path d="M98 99L102 89L106 98Z" />
          </g>
        </g>
      </g>

      {/* Left & Right pale gaunt clawed hands gripping and crawling over the rift rim */}
      <g className="hz-rift-hand-l" style={{ transformOrigin: "30px 128px" }}>
        <path d="M4 134C6 116 14 106 28 104L56 105L54 134Z" fill="#bdb9aa" stroke="#1a1614" strokeWidth="1.8" />
        {[0, 1, 2, 3].map((i) => {
          const fx = 14 + i * 10;
          return (
            <g key={i}>
              <path d={`M${fx} 106C${fx - 2} 92 ${fx + 2} 84 ${fx + 6} 88C${fx + 8} 92 ${fx + 7} 102 ${fx + 7} 107Z`} fill="#dcd7c8" stroke="#1f1a18" strokeWidth="1.3" />
              <path d={`M${fx + 1} 88L${fx + 3} 79L${fx + 5.5} 88Z`} fill="#3b3228" stroke="#15100d" strokeWidth=".8" />
            </g>
          );
        })}
      </g>
      <g className="hz-rift-hand-r" style={{ transformOrigin: "150px 128px" }}>
        <path d="M176 134C174 116 166 106 152 104L124 105L126 134Z" fill="#bdb9aa" stroke="#1a1614" strokeWidth="1.8" />
        {[0, 1, 2, 3].map((i) => {
          const fx = 128 + i * 10;
          return (
            <g key={i}>
              <path d={`M${fx} 107C${fx} 98 ${fx - 1} 90 ${fx + 2} 87C${fx + 6} 84 ${fx + 10} 92 ${fx + 7} 106Z`} fill="#dcd7c8" stroke="#1f1a18" strokeWidth="1.3" />
              <path d={`M${fx + 2} 88L${fx + 4.5} 79L${fx + 6.5} 88Z`} fill="#3b3228" stroke="#15100d" strokeWidth=".8" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/**
 * Full-screen backgroundless articulated horror monster rig for jumpscares.
 * Zero background square; every bone (hair, jaw, arms, legs, pupils) animates smoothly on RAF at 60fps
 * and stays razor-sharp even at extreme close-up zoom.
 */
export function MonsterScareRig({
  variant,
  partsRef,
  className = "",
  style,
}: {
  variant: ScareVariant;
  partsRef: MutableRefObject<ScareRigParts>;
  className?: string;
  style?: CSSProperties;
}) {
  const headOnly = variant === "head-toss";
  const crawling = variant === "ceiling-drop" || variant === "wall-crawl";
  return (
    <svg
      viewBox={headOnly ? "60 10 300 320" : "0 0 420 580"}
      preserveAspectRatio="xMidYMid meet"
      className={className}
      style={style}
      aria-hidden="true"
      data-art="monster-jumpscare"
      overflow="visible"
    >
      <defs>
        <radialGradient id="msr-skin" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#ebe6d8" />
          <stop offset="55%" stopColor="#aba79a" />
          <stop offset="100%" stopColor="#46433e" />
        </radialGradient>
        <linearGradient id="msr-limb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d9d4c6" />
          <stop offset="60%" stopColor="#827e74" />
          <stop offset="100%" stopColor="#2c2926" />
        </linearGradient>
        <radialGradient id="msr-socket" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#040102" />
          <stop offset="72%" stopColor="#1c080b" />
          <stop offset="100%" stopColor="rgba(28,8,11,0)" />
        </radialGradient>
        <radialGradient id="msr-eye" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8ea" />
          <stop offset="45%" stopColor="#ff8858" />
          <stop offset="85%" stopColor="#d41c24" />
          <stop offset="100%" stopColor="#3c0206" />
        </radialGradient>
        <linearGradient id="msr-tooth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5e6ba" />
          <stop offset="72%" stopColor="#b89850" />
          <stop offset="100%" stopColor="#4a3814" />
        </linearGradient>
        <linearGradient id="msr-rag" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#251d1e" />
          <stop offset="100%" stopColor="#0d090a" />
        </linearGradient>
      </defs>

      {!headOnly && (
        <g transform={crawling ? "translate(0 28) scale(1.06 0.9)" : undefined}>
          {/* Sprinting gaunt legs behind torso */}
          <g ref={(el) => { partsRef.current.legL = el; }} style={{ transformOrigin: "176px 340px" }}>
            <path d="M168 338L142 435L156 530L178 528L174 440L192 346Z" fill="url(#msr-limb)" stroke="#120f0e" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M148 528L134 554L146 558L154 542L160 562L170 558L172 540L184 552L186 528Z" fill="#9c978a" stroke="#14100f" strokeWidth="2" />
            <path d="M150 412L172 426M156 472L172 486" stroke="#362825" strokeWidth="1.8" />
          </g>
          <g ref={(el) => { partsRef.current.legR = el; }} style={{ transformOrigin: "244px 340px" }}>
            <path d="M228 346L246 440L242 528L264 530L278 435L252 338Z" fill="url(#msr-limb)" stroke="#120f0e" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M234 528L236 552L248 540L250 558L260 562L266 542L274 558L286 554L272 528Z" fill="#9c978a" stroke="#14100f" strokeWidth="2" />
            <path d="M248 426L270 412M248 486L264 472" stroke="#362825" strokeWidth="1.8" />
          </g>

          {/* Emaciated torso, collarbones, ribs, and shredded dark rags */}
          <path d="M148 188C164 176 256 176 272 188L262 316L252 356L168 356L158 316Z" fill="url(#msr-limb)" stroke="#14100f" strokeWidth="2.6" />
          {/* Collarbones & ribs */}
          <g stroke="#4a443e" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".82">
            <path d="M158 198Q184 208 206 202M262 198Q236 208 214 202" />
            <path d="M170 232Q194 242 206 236M250 232Q226 242 214 236" />
            <path d="M172 252Q194 260 206 255M248 252Q226 260 214 255" />
            <path d="M176 272Q196 278 206 274M244 272Q224 278 214 274" />
          </g>
          {/* Tattered cloth shreds */}
          <path d="M154 210L178 242L166 294L198 282L212 318L234 282L262 300L252 240L268 208L244 196L210 214L176 196Z" fill="url(#msr-rag)" stroke="#070505" strokeWidth="2" />
          <path d="M164 318L256 318L270 388L244 368L228 396L210 364L190 398L176 370L150 388Z" fill="url(#msr-rag)" stroke="#070505" strokeWidth="2" />

          {/* Articulated Left & Right clawed arms reaching forward */}
          <g ref={(el) => { partsRef.current.armL = el; }} style={{ transformOrigin: "152px 202px" }}>
            <path d="M156 194L108 232L64 294L84 310L128 252L166 218Z" fill="url(#msr-limb)" stroke="#120e0d" strokeWidth="2.5" strokeLinejoin="round" />
            {/* Bloody cloth forearm wrap */}
            <path d="M88 262L108 278L94 298L74 282Z" fill="#46372c" stroke="#18110e" strokeWidth="1.6" />
            <path d="M82 276L100 286" stroke="#6c1416" strokeWidth="2" opacity=".75" />
            {/* 5 splayed sharp-clawed foreground fingers */}
            <g>
              <path d="M62 292L38 308L22 332L32 336L48 316L68 304Z" fill="#dcd7c8" stroke="#14100f" strokeWidth="1.8" />
              <path d="M68 298L48 324L38 354L49 356L58 328L76 306Z" fill="#dcd7c8" stroke="#14100f" strokeWidth="1.8" />
              <path d="M74 302L62 334L60 364L70 363L74 334L84 308Z" fill="#e5dfd0" stroke="#14100f" strokeWidth="1.8" />
              <path d="M80 304L78 336L82 362L92 358L89 332L88 306Z" fill="#dcd7c8" stroke="#14100f" strokeWidth="1.8" />
              <path d="M85 300L96 322L108 338L114 330L100 312L88 296Z" fill="#ccc7b8" stroke="#14100f" strokeWidth="1.6" />
              {/* Talon tips */}
              <path d="M22 332L14 344L29 336ZM38 354L33 368L48 356ZM60 364L59 378L69 364ZM82 362L86 376L91 359Z" fill="#2e241d" />
            </g>
          </g>
          <g ref={(el) => { partsRef.current.armR = el; }} style={{ transformOrigin: "268px 202px" }}>
            <path d="M264 194L312 232L356 294L336 310L292 252L254 218Z" fill="url(#msr-limb)" stroke="#120e0d" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M332 262L312 278L326 298L346 282Z" fill="#46372c" stroke="#18110e" strokeWidth="1.6" />
            <path d="M338 276L320 286" stroke="#6c1416" strokeWidth="2" opacity=".75" />
            <g>
              <path d="M358 292L382 308L398 332L388 336L372 316L352 304Z" fill="#dcd7c8" stroke="#14100f" strokeWidth="1.8" />
              <path d="M352 298L372 324L382 354L371 356L362 328L344 306Z" fill="#dcd7c8" stroke="#14100f" strokeWidth="1.8" />
              <path d="M346 302L358 334L360 364L350 363L346 334L336 308Z" fill="#e5dfd0" stroke="#14100f" strokeWidth="1.8" />
              <path d="M340 304L342 336L338 362L328 358L331 332L332 306Z" fill="#dcd7c8" stroke="#14100f" strokeWidth="1.8" />
              <path d="M335 300L324 322L312 338L306 330L320 312L332 296Z" fill="#ccc7b8" stroke="#14100f" strokeWidth="1.6" />
              <path d="M398 332L406 344L391 336ZM382 354L387 368L372 356ZM360 364L361 378L351 364ZM338 362L334 376L329 359Z" fill="#2e241d" />
            </g>
          </g>
        </g>
      )}

      {/* Severed neck sinews when thrown as detached head */}
      {headOnly && (
        <path d="M168 238L158 292L176 268L188 308L204 274L218 312L232 272L248 298L252 238Z" fill="#4f0b10" stroke="#160305" strokeWidth="2.4" />
      )}

      {/* Articulated screaming head + whipping hair + hinged jaw */}
      <g ref={(el) => { partsRef.current.head = el; }} style={{ transformOrigin: "210px 140px" }}>
        {/* Left & right whipping hair clusters */}
        <g ref={(el) => { partsRef.current.hairL = el; }} style={{ transformOrigin: "170px 90px" }} fill="none" stroke="#15100d" strokeLinecap="round">
          <path d="M156 122C118 112 88 94 64 62" strokeWidth="7" />
          <path d="M152 140C106 138 78 124 46 100" strokeWidth="5.5" />
          <path d="M158 158C118 166 94 166 64 152" strokeWidth="4.8" />
          <path d="M166 86C136 62 114 42 98 18" strokeWidth="5.5" />
          <path d="M178 74C162 46 154 28 150 10" strokeWidth="4" />
        </g>
        <g ref={(el) => { partsRef.current.hairR = el; }} style={{ transformOrigin: "250px 90px" }} fill="none" stroke="#15100d" strokeLinecap="round">
          <path d="M264 122C302 112 332 94 356 62" strokeWidth="7" />
          <path d="M268 140C314 138 342 124 374 100" strokeWidth="5.5" />
          <path d="M262 158C302 166 326 166 356 152" strokeWidth="4.8" />
          <path d="M254 86C284 62 306 42 322 18" strokeWidth="5.5" />
          <path d="M242 74C258 46 266 28 270 10" strokeWidth="4" />
        </g>

        {/* Scalp & upper cranium */}
        <path
          d="M210 52C248 52 272 80 270 124C268 154 256 178 238 194H182C164 178 152 154 150 124C148 80 172 52 210 52Z"
          fill="url(#msr-skin)"
          stroke="#140f0e"
          strokeWidth="2.8"
        />
        {/* Gaunt sunken cheeks & temporal veins */}
        <path d="M156 138C164 158 176 168 188 172L174 146Z" fill="#3a3330" opacity=".68" />
        <path d="M264 138C256 158 244 168 232 172L246 146Z" fill="#3a3330" opacity=".68" />
        <path d="M164 84L188 118M256 86L234 118M170 68L182 94M250 70L238 96" stroke="#2d1c19" strokeWidth="2" strokeLinecap="round" opacity=".82" />

        {/* Bleeding stitched forehead gash */}
        <path d="M222 66L252 80L246 88L216 74Z" fill="#821015" />
        <path d="M223 69L248 81" stroke="#ff6e6e" strokeWidth="1.2" opacity=".75" />
        <g stroke="#1c0807" strokeWidth="1.9">
          <path d="M226 64L229 78" /><path d="M234 68L237 82" /><path d="M242 72L245 86" />
        </g>

        {/* Deep sockets & glaring fiery-crimson bloodshot eyes */}
        <ellipse cx="182" cy="116" rx="26" ry="19" fill="url(#msr-socket)" />
        <ellipse cx="238" cy="116" rx="26" ry="19" fill="url(#msr-socket)" />
        <path d="M160 115Q182 100 202 117Q182 130 160 115Z" fill="url(#msr-eye)" stroke="#140708" strokeWidth="2" />
        <path d="M260 115Q238 100 218 117Q238 130 260 115Z" fill="url(#msr-eye)" stroke="#140708" strokeWidth="2" />
        <g ref={(el) => { partsRef.current.pupils = el; }} style={{ transformOrigin: "210px 116px" }}>
          <circle cx="182" cy="115" r="5.6" fill="#170103" />
          <circle cx="238" cy="115" r="5.6" fill="#170103" />
          <circle cx="183.6" cy="113" r="1.9" fill="#fff7ec" />
          <circle cx="239.6" cy="113" r="1.9" fill="#fff7ec" />
        </g>
        <path d="M158 104C170 98 188 102 202 110M262 104C250 98 232 102 218 110" stroke="#130c0b" strokeWidth="4.2" strokeLinecap="round" fill="none" />

        {/* Skeletal pinched nose */}
        <path d="M207 118L201 140L210 144L219 140L213 118" fill="#a29d90" stroke="#2c2724" strokeWidth="1.6" strokeLinejoin="round" />
        <ellipse cx="205" cy="141" rx="3" ry="2.2" fill="#160607" />
        <ellipse cx="215" cy="141" rx="3" ry="2.2" fill="#160607" />

        {/* Deep gaping crimson throat cavity + upper fangs */}
        <path d="M174 156C184 146 236 146 246 156C250 184 236 226 210 228C184 226 170 184 174 156Z" fill="#2a0206" stroke="#160405" strokeWidth="2.4" />
        <path d="M188 184Q210 198 232 184Q224 214 210 216Q196 214 188 184Z" fill="#700d15" />
        <g fill="url(#msr-tooth)" stroke="#402f0d" strokeWidth=".9">
          <path d="M178 156L184 174L189 154Z" /><path d="M190 154L195 171L200 152Z" />
          <path d="M201 152L206 168L210 152Z" /><path d="M210 152L214 168L219 152Z" />
          <path d="M220 152L225 171L230 154Z" /><path d="M231 154L236 174L242 156Z" />
        </g>

        {/* Articulated lower jaw (snaps open on approach!) */}
        <g ref={(el) => { partsRef.current.jaw = el; }} style={{ transformOrigin: "210px 168px" }}>
          <path d="M172 178C178 216 194 242 210 244C226 242 242 216 248 178L238 192C230 220 190 220 182 192Z" fill="url(#msr-skin)" stroke="#160f0e" strokeWidth="2.4" />
          <path d="M182 192C190 220 230 220 238 192" fill="none" stroke="#5d0e13" strokeWidth="4" />
          <g fill="url(#msr-tooth)" stroke="#402f0d" strokeWidth=".9">
            <path d="M183 196L188 179L193 198Z" /><path d="M195 201L200 185L205 203Z" />
            <path d="M206 203L210 187L214 203Z" /><path d="M215 203L220 185L225 201Z" />
            <path d="M227 198L232 179L237 196Z" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** Backgroundless gripping monster claw clamping onto a screen border during jumpscares. */
export function MonsterGrabClaw({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 180 140" className={className} style={style} aria-hidden="true" overflow="visible">
      <defs>
        <linearGradient id="mgc-arm" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#35322d" />
          <stop offset="55%" stopColor="#aba799" />
          <stop offset="100%" stopColor="#e2ddd0" />
        </linearGradient>
      </defs>
      {/* Gaunt forearm & dirty cloth wrap */}
      <path d="M-12 52L62 48L86 64L82 94L52 98L-12 94Z" fill="url(#mgc-arm)" stroke="#14100f" strokeWidth="2.4" />
      <path d="M14 48L34 49L28 97L8 96Z" fill="#46362b" stroke="#18110e" strokeWidth="1.6" />
      <path d="M18 68L32 76" stroke="#751518" strokeWidth="2" opacity=".75" />
      {/* 5 flexed hooked fingers + dark claws */}
      <g>
        <path d="M68 50L106 24L138 18L134 28L106 36L78 58Z" fill="#dcd7c8" stroke="#14100f" strokeWidth="1.8" />
        <path d="M78 58L124 44L160 46L154 56L122 56L84 68Z" fill="#e5dfd0" stroke="#14100f" strokeWidth="1.8" />
        <path d="M82 70L132 68L166 78L158 88L126 80L82 80Z" fill="#dcd7c8" stroke="#14100f" strokeWidth="1.8" />
        <path d="M78 82L122 92L150 110L140 116L114 102L72 90Z" fill="#ccc7b8" stroke="#14100f" strokeWidth="1.8" />
        <path d="M56 92L88 112L108 132L96 134L78 118L48 96Z" fill="#bbb6a8" stroke="#14100f" strokeWidth="1.6" />
        <path d="M138 18L152 14L135 28ZM160 46L176 48L154 56ZM166 78L180 86L158 88ZM150 110L162 122L140 116ZM108 132L116 142L96 134Z" fill="#2c221b" />
      </g>
    </svg>
  );
}

/** The lantern: a drawn object with a flame that shrinks with the oil. viewBox 0 0 40 52. */
export function LanternArt({ oil, className = "" }: { oil: number; className?: string }) {
  const o = Math.max(0, Math.min(100, oil));
  const flame = o <= 0 ? 0 : 0.35 + (o / 100) * 0.65;
  return (
    <svg viewBox="0 0 40 52" className={className} aria-hidden="true">
      <path d="M13 8V6a7 7 0 0 1 14 0v2" fill="none" stroke="#6c5a3a" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="9" y="8" width="22" height="4" rx="1" fill="#5a4a2f" />
      <path d="M10 12L7 18V38L10 42H30L33 38V18L30 12Z" fill="#2a2418" stroke="#8a7648" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 14L10 19V37L12 40H28L30 37V19L28 14Z" fill={o > 0 ? "#ffcf6b" : "#1a1710"} opacity={o > 0 ? 0.25 + o / 200 : 0.9} />
      <path d="M15 14V40M25 14V40" stroke="#8a7648" strokeWidth="1.3" />
      {o > 0 && (
        <g transform={`translate(20 36) scale(${flame}) translate(-20 -36)`}>
          <path d="M20 22C25 27 24 32 20 35C16 32 15 27 20 22Z" fill="#ff9d2e" />
          <path d="M20 27C22.5 29.5 22 32.5 20 34C18 32.5 17.5 29.5 20 27Z" fill="#fff0b0" />
        </g>
      )}
      {o <= 0 && <path d="M20 34C19 30 21 28 20 25" stroke="#8a8a8a" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity=".7" />}
      <rect x="9" y="42" width="22" height="5" rx="1" fill="#5a4a2f" />
      <rect x="14" y="47" width="12" height="3" rx="1" fill="#3a2f1d" />
    </svg>
  );
}

/* ---------------- the player's mugshot (Doom style) ---------------- */

export type Mood = "calm" | "strained" | "agitated" | "flinch" | "relief";
export type Avatar = { style: number; skin: number; hair: number; glasses: number; hat: number };
export const DEFAULT_AVATAR: Avatar = { style: 0, skin: 1, hair: 1, glasses: 0, hat: 0 };
export const AVATAR_STYLES = ["Classic", "Round", "Long", "Square", "Scarred"] as const;
export const AVATAR_SKINS = [
  { name: "Porcelain", fill: "#f3d9c4", shade: "#d9b69b" }, { name: "Sand", fill: "#e5bd94", shade: "#c99a6f" },
  { name: "Olive", fill: "#c8996b", shade: "#a77a4f" }, { name: "Bronze", fill: "#a36f45", shade: "#7f5432" },
  { name: "Umber", fill: "#6f4a2f", shade: "#523520" },
] as const;
export const AVATAR_HAIR = ["None", "Short", "Mop", "Spikes", "Long", "Bun"] as const;
export const AVATAR_GLASSES = ["None", "Round", "Square", "Shades"] as const;
export const AVATAR_HATS = ["None", "Cap", "Beanie", "Bandana", "Fedora"] as const;

const HEADS = [
  "M16 4C24 4 28 10 28 17C28 25 23 30 16 30C9 30 4 25 4 17C4 10 8 4 16 4Z",
  "M16 4C25 4 29 10 29 18C29 26 23 30 16 30C9 30 3 26 3 18C3 10 7 4 16 4Z",
  "M16 3C23 3 26 9 26 17C26 26 21 31 16 31C11 31 6 26 6 17C6 9 9 3 16 3Z",
  "M8 5H24C27 5 28 8 28 11V24C28 28 24 30 16 30C8 30 4 28 4 24V11C4 8 5 5 8 5Z",
  "M16 4C24 4 28 10 28 17C28 25 23 30 16 30C9 30 4 25 4 17C4 10 8 4 16 4Z",
];
const HAIR_PATHS: (string | null)[] = [
  null,
  "M5 14C5 6 10 3 16 3C22 3 27 6 27 14C24 10 20 9 16 9C12 9 8 10 5 14Z",
  "M4 16C3 6 9 2 16 2C23 2 29 6 28 16C26 12 25 10 22 9C21 12 18 12 16 10C14 12 11 12 10 9C7 10 6 12 4 16Z",
  "M5 13L7 5L10 9L12 2L15 8L17 1L19 8L22 2L23 9L26 5L27 13C23 10 9 10 5 13Z",
  "M4 22C2 10 8 2 16 2C24 2 30 10 28 22C27 16 26 12 24 10C20 9 12 9 8 10C6 12 5 16 4 22Z",
  "M5 14C5 6 10 4 16 4C22 4 27 6 27 14C24 10 20 9 16 9C12 9 8 10 5 14ZM12 3C12 -1 20 -1 20 3Z",
];

/**
 * The player's own face in the middle of the ability rail, Doom style. Calm, strained (oil under 40),
 * agitated (something is in a breach, or a scare is owed: sweat and a tremble), flinch (it lunged, or the light
 * went out) and relief (caught it). The eyes follow the player's own ring (`gaze`, -1..1 each way); a nervous
 * `look` toward an edge overrides them for a moment. It never looks toward the monster unless the game allows it.
 */
export function ThreatFace({ look = null, gaze = null, mood = "calm", avatar = DEFAULT_AVATAR, size = 40, alarmed }: {
  look?: BreachEdge | null; gaze?: { x: number; y: number } | null; mood?: Mood; avatar?: Avatar; size?: number;
  /** Older callers: true means agitated. */
  alarmed?: boolean;
}) {
  const m: Mood = alarmed && mood === "calm" ? "agitated" : mood;
  const skin = AVATAR_SKINS[avatar.skin % AVATAR_SKINS.length]!;
  const head = HEADS[avatar.style % HEADS.length]!;
  const hair = HAIR_PATHS[avatar.hair % HAIR_PATHS.length] ?? null;
  const dir = look === "left" ? { x: -1, y: 0 } : look === "right" ? { x: 1, y: 0 } : look === "top" ? { x: 0, y: -1 } : look === "bottom" ? { x: 0, y: 1 } : gaze ?? { x: 0, y: 0 };
  const dx = Math.max(-1, Math.min(1, dir.x)) * 1.7, dy = Math.max(-1, Math.min(1, dir.y)) * 1.3;
  const eyeY = 16;
  const open = m === "agitated" ? 2.6 : m === "strained" ? 1.4 : m === "relief" ? 1.6 : 2.1;
  const brow = m === "strained" ? "M8 11L14 12.5M24 11L18 12.5" : m === "agitated" ? "M8 10.5L14 9.5M24 10.5L18 9.5" : m === "relief" ? "M8 11Q11 9.5 14 11M18 11Q21 9.5 24 11" : "M8 11.5H14M18 11.5H24";
  const mouth = m === "agitated" ? <ellipse cx="16" cy="24.5" rx="3" ry="2.4" fill="#2a0c0c" />
    : m === "flinch" ? <path d="M11 24.5Q16 21 21 24.5Q16 27.5 11 24.5Z" fill="#2a0c0c" />
    : m === "relief" ? <path d="M11 23Q16 27.5 21 23" fill="none" stroke="#3a2318" strokeWidth="1.3" strokeLinecap="round" />
    : m === "strained" ? <path d="M11 24H21M12.5 24V25.4M15 24V25.4M17.5 24V25.4M20 24V25.4" stroke="#3a2318" strokeWidth="1" />
    : <path d="M12 24.3H20" stroke="#3a2318" strokeWidth="1.2" strokeLinecap="round" />;
  const label = `Your face: ${m}${look ? `, glancing ${look}` : ""}`;
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={`hz-face is-${m}`} role="img" aria-label={label} data-look={look ?? "none"} data-mood={m}>
      {m === "flinch" && <rect x="0" y="0" width="32" height="32" fill="#7a0f14" opacity=".35" />}
      {avatar.hair === 4 && hair && <path d="M4 18C3 26 6 30 9 31H23C26 30 29 26 28 18Z" fill="#2b1d14" />}
      <g transform={m === "flinch" ? "rotate(-8 16 18)" : undefined}>
        <path d={head} fill={skin.fill} stroke="#2a1d14" strokeWidth="1" />
        <path d="M6 22C8 28 12 30 16 30C20 30 24 28 26 22C24 26 20 28 16 28C12 28 8 26 6 22Z" fill={skin.shade} opacity=".7" />
        {avatar.style === 4 && <path d="M21 7L25 15M22 9.5L24 8.5M23 12L25.2 11" stroke="#8c2a2a" strokeWidth="1" />}
        {hair && <path d={hair} fill="#2b1d14" />}
        {/* eyes */}
        {m === "flinch" ? (
          <path d="M8.5 16.5L13 15.5M8.5 15L13 16.5M19 15.5L23.5 16.5M19 16.5L23.5 15" stroke="#1a1210" strokeWidth="1.1" />
        ) : (
          <g>
            <ellipse cx="11" cy={eyeY} rx="2.8" ry={open} fill="#f6f1e6" />
            <ellipse cx="21" cy={eyeY} rx="2.8" ry={open} fill="#f6f1e6" />
            <circle cx={11 + dx} cy={eyeY + dy} r="1.25" fill="#1a1210" data-pupil="l" />
            <circle cx={21 + dx} cy={eyeY + dy} r="1.25" fill="#1a1210" data-pupil="r" />
          </g>
        )}
        <path d={brow} stroke="#2b1d14" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        <path d="M16 17.5L15 21H17" fill="none" stroke={skin.shade} strokeWidth="1" />
        {mouth}
        {(m === "agitated" || m === "strained") && <path d="M26 12C27.5 14 27.5 15.5 26 16C24.8 15.5 24.8 14 26 12Z" fill="#9fd4f0" stroke="#3a6a86" strokeWidth=".4" />}
        {m === "agitated" && <path d="M5.5 14C6.6 15.6 6.6 16.8 5.5 17.2C4.6 16.8 4.6 15.6 5.5 14Z" fill="#9fd4f0" stroke="#3a6a86" strokeWidth=".4" />}
        {/* glasses */}
        {avatar.glasses === 1 && <g fill="none" stroke="#1f1a16" strokeWidth="1"><circle cx="11" cy="16" r="3.6" /><circle cx="21" cy="16" r="3.6" /><path d="M14.6 16H17.4" /></g>}
        {avatar.glasses === 2 && <g fill="none" stroke="#1f1a16" strokeWidth="1"><rect x="7" y="13" width="8" height="6" /><rect x="17" y="13" width="8" height="6" /><path d="M15 16H17" /></g>}
        {avatar.glasses === 3 && <g><path d="M6.5 13.5H15L14 18.5H8Z M17 13.5H25.5L24 18.5H18Z" fill="#141414" /><path d="M15 14.5H17" stroke="#141414" strokeWidth="1" /></g>}
        {/* hats */}
        {avatar.hat === 1 && <path d="M5 11C5 4 10 2 16 2C22 2 27 4 27 11ZM16 11H31V13H16Z" fill="#7a1f24" stroke="#2a0c0c" strokeWidth=".8" />}
        {avatar.hat === 2 && <path d="M4.5 12C4.5 4 10 1.5 16 1.5C22 1.5 27.5 4 27.5 12ZM4 10.5H28V13.5H4Z" fill="#3a4a5a" stroke="#141c24" strokeWidth=".8" />}
        {avatar.hat === 3 && <path d="M5 11C6 5 11 4 16 4C21 4 26 5 27 11ZM27 9L31 12L28 13Z" fill="#a8282e" stroke="#3a0c0c" strokeWidth=".8" />}
        {avatar.hat === 4 && <path d="M8 9C8 3 11 1.5 16 1.5C21 1.5 24 3 24 9ZM2 9.5H30L28 12H4Z" fill="#2a2420" stroke="#0e0b09" strokeWidth=".8" />}
      </g>
    </svg>
  );
}
