import type { CSSProperties } from "react";

/**
 * Original horror art for Tandem (drawn here, not copied from anywhere).
 *
 * The monster: grey-white cracked skin, dark rings around pink-red eyes, a wound on the forehead, long stringy hair,
 * a wide open mouth with uneven yellow teeth, and pale thick-knuckled hands.
 * The hatch: old wooden boards, a lid that lifts a little to show a black gap, a thick rusty chain across the front
 * and up one side.
 */

/** The monster's face. viewBox 0 0 120 140. `eyesOnly` draws just the glowing eyes (the first warning). */
type Box = { x?: number; y?: number; width?: number; height?: number };
export function MonsterFace({ className = "", eyesOnly = false, style, ...box }: { className?: string; eyesOnly?: boolean; style?: CSSProperties } & Box) {
  const hair = [
    "M30 30C14 58 18 92 12 132", "M36 26C24 56 26 94 22 136", "M44 22C36 50 38 92 34 138", "M26 40C8 66 10 98 4 128",
    "M90 30C106 58 102 92 108 132", "M84 26C96 56 94 94 98 136", "M76 22C84 50 82 92 86 138", "M94 40C112 66 110 98 116 128",
    "M52 18C50 40 48 60 50 80", "M68 18C70 40 72 60 70 80",
  ];
  if (eyesOnly) {
    return (
      <svg viewBox="0 0 120 140" className={className} style={style} aria-hidden="true" {...box}>
        <ellipse cx="42" cy="62" rx="13" ry="10" fill="#14080b" opacity=".85" />
        <ellipse cx="78" cy="62" rx="13" ry="10" fill="#14080b" opacity=".85" />
        <ellipse cx="42" cy="62" rx="6" ry="4.5" fill="#ff7a86" />
        <ellipse cx="78" cy="62" rx="6" ry="4.5" fill="#ff7a86" />
        <circle cx="42" cy="62" r="2" fill="#3a0006" /><circle cx="78" cy="62" r="2" fill="#3a0006" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 140" className={className} style={style} aria-hidden="true" {...box}>
      {/* long stringy hair, behind everything */}
      <g fill="none" stroke="#2a2420" strokeLinecap="round">
        {hair.map((d, i) => <path key={i} d={d} strokeWidth={i % 3 === 0 ? 3.4 : 2.2} opacity={0.9 - (i % 4) * 0.08} />)}
      </g>
      <path d="M26 44C26 14 94 14 94 44L92 70L28 70Z" fill="#241d1a" />
      {/* head: grey-white skin */}
      <path d="M32 40C32 20 88 20 88 40L86 86C84 108 72 120 60 120C48 120 36 108 34 86Z" fill="#cdd0c5" />
      <path d="M34 86C36 108 48 120 60 120C72 120 84 108 86 86L84 100C80 114 70 116 60 116C50 116 40 114 36 100Z" fill="#9fa597" opacity=".7" />
      {/* cracks in the skin */}
      <g fill="none" stroke="#5d5f55" strokeWidth="0.9" strokeLinecap="round">
        <path d="M60 22L56 36L62 46L57 58" /><path d="M40 52L47 60L44 72" /><path d="M82 50L74 58L79 72" />
        <path d="M46 98L42 108" /><path d="M76 94L80 106" /><path d="M36 74L30 80" />
      </g>
      {/* forehead wound */}
      <path d="M66 26L80 30L86 40L78 38L72 44L68 36L62 34Z" fill="#8c1420" />
      <path d="M68 29L78 32L74 36L70 33Z" fill="#c42a3a" />
      <path d="M66 26L80 30L86 40" fill="none" stroke="#3a0a10" strokeWidth="1.1" />
      {/* eyes: dark rings, pink-red eyes */}
      <ellipse cx="42" cy="62" rx="14" ry="11" fill="#2a2127" /><ellipse cx="78" cy="62" rx="14" ry="11" fill="#2a2127" />
      <ellipse cx="42" cy="62" rx="9" ry="6.5" fill="#f1a3aa" /><ellipse cx="78" cy="62" rx="9" ry="6.5" fill="#f1a3aa" />
      <ellipse cx="43" cy="62" rx="5" ry="4.6" fill="#e0505f" /><ellipse cx="77" cy="62" rx="5" ry="4.6" fill="#e0505f" />
      <circle cx="43" cy="62" r="1.8" fill="#2a0006" /><circle cx="77" cy="62" r="1.8" fill="#2a0006" />
      {/* nose */}
      <path d="M57 70L55 80L60 82L65 80L63 70" fill="none" stroke="#6c6e63" strokeWidth="1.2" strokeLinecap="round" />
      {/* wide open mouth with uneven yellow teeth */}
      <path d="M38 88C44 84 76 84 82 88C84 104 74 126 60 126C46 126 36 104 38 88Z" fill="#1d0508" />
      <path d="M46 106C52 112 68 112 74 106C70 118 50 118 46 106Z" fill="#7a1220" />
      <g fill="#cdb44a" stroke="#6b5a1a" strokeWidth=".5">
        <path d="M40 89L44 88L45 98L41 96Z" /><path d="M46 88L52 88L51 100L47 98Z" /><path d="M54 88L58 88L57 96L55 99Z" />
        <path d="M62 88L68 88L66 99L63 96Z" /><path d="M70 88L75 88L73 97L69 100Z" /><path d="M77 88L81 89L79 96L76 98Z" />
        <path d="M44 116L48 108L51 118Z" /><path d="M56 120L60 110L65 120Z" /><path d="M68 117L72 109L76 115Z" />
      </g>
    </svg>
  );
}

/** A pale, thick-knuckled hand gripping the edge of a board. viewBox 0 0 44 30. `flip` mirrors it. */
export function MonsterHand({ className = "", style, ...box }: { className?: string; style?: CSSProperties } & Box) {
  return (
    <svg viewBox="0 0 44 30" className={className} style={style} aria-hidden="true" {...box}>
      <path d="M2 30C2 20 6 16 12 14L40 14L40 30Z" fill="#c9cabd" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path d={`M${10 + i * 8} 15C${10 + i * 8} 6 ${14 + i * 8} 3 ${16 + i * 8} 8C${17 + i * 8} 12 ${15 + i * 8} 16 ${15 + i * 8} 17Z`} fill="#d6d7ca" stroke="#5d5f55" strokeWidth=".7" />
          <circle cx={13.5 + i * 8} cy="8.5" r="3.1" fill="#bfc0b2" stroke="#5d5f55" strokeWidth=".6" />
        </g>
      ))}
      <path d="M8 18L38 18" stroke="#6c6e63" strokeWidth=".7" /><path d="M5 24L30 22" stroke="#6c6e63" strokeWidth=".6" opacity=".6" />
      <path d="M24 5L26 11" stroke="#8c1420" strokeWidth="1.2" opacity=".8" />
    </svg>
  );
}

/** One chain link, drawn as a thick rusty rounded ring. */
function Link({ x, y, w, h, tilt = false }: { x: number; y: number; w: number; h: number; tilt?: boolean }) {
  return (
    <g transform={tilt ? `rotate(90 ${x + w / 2} ${y + h / 2})` : undefined}>
      <rect x={x} y={y} width={w} height={h} rx={h / 2.2} fill="none" stroke="#2b160b" strokeWidth="4.4" />
      <rect x={x} y={y} width={w} height={h} rx={h / 2.2} fill="none" stroke="#8d4a22" strokeWidth="3" />
      <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={h / 2.4} fill="none" stroke="#c07a43" strokeWidth=".8" opacity=".7" />
    </g>
  );
}

export type HatchProps = {
  side: "left" | "right";
  /** Lid cracked open (held down by the player). */
  open?: boolean;
  /** 0 = nothing, up to 1 = the monster has risen all the way (face, eyes, fingers). */
  rise?: number;
  /** The monster is caught: it drops back down. */
  caught?: boolean;
  className?: string;
};

/**
 * A chained floor hatch seen from the front, about 110 by 64. Old boards, a lid that lifts a little to show a black gap,
 * a thick rusty chain across the front and up one side (the side toward the screen edge).
 */
export function Hatch({ side, open = false, rise = 0, caught = false, className = "" }: HatchProps) {
  // how far the lid is lifted: a little when closed, more when cracked open (held)
  const lift = open ? 17 : rise > 0.05 ? 5 + rise * 4 : 4;
  const lidY = 20 - lift;
  const edgeX = side === "left" ? 4 : 96;
  const faceUp = rise >= 0.5 || (open && rise > 0.05);
  // the face climbs from behind the lid; the eyes glow first
  const climb = caught ? 0 : Math.min(1, Math.max(0, (rise - 0.2) / 0.8));
  const faceY = 22 - climb * 44;
  return (
    <svg viewBox="0 0 110 64" className={className} role="img" aria-label={`${side} hatch`} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={`wood-${side}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6b4a2b" /><stop offset="1" stopColor="#3d2815" /></linearGradient>
        <filter id={`glow-${side}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {/* the black gap under the lid */}
      <rect x="8" y={lidY + 12} width="94" height={Math.max(2, lift + 4)} fill="#020102" />
      {/* the monster, behind the lid: the glow of its eyes first, then the whole face */}
      {rise > 0.08 && !faceUp && (
        <g opacity={Math.min(1, rise * 2.2)} filter={`url(#glow-${side})`}>
          <ellipse cx="44" cy={lidY - 1} rx="4.4" ry="2.4" fill="#ff6f7c" /><ellipse cx="66" cy={lidY - 1} rx="4.4" ry="2.4" fill="#ff6f7c" />
        </g>
      )}
      {faceUp && <MonsterFace x={27} y={faceY} width={56} height={65} />}
      {/* thick-knuckled fingers gripping the boards */}
      {faceUp && !caught && (
        <>
          <MonsterHand x={-2} y={lidY - 12} width={30} height={20} />
          <g transform="translate(110 0) scale(-1 1)"><MonsterHand x={-2} y={lidY - 12} width={30} height={20} /></g>
        </>
      )}
      {/* the lid: boards, tilted up a little when cracked */}
      <g transform={`translate(0 ${-lift}) skewX(${side === "left" ? -3 : 3})`}>
        <rect x="6" y="20" width="98" height="16" fill={`url(#wood-${side})`} stroke="#1a0f08" strokeWidth="1.6" />
        <path d="M30 20V36M54 20V36M78 20V36" stroke="#1a0f08" strokeWidth="1.2" />
        <path d="M10 26H28M34 30H52M58 25H76M82 29H100" stroke="#2a1a0d" strokeWidth=".8" opacity=".8" />
      </g>
      {/* the front boards */}
      <rect x="6" y="34" width="98" height="26" fill={`url(#wood-${side})`} stroke="#1a0f08" strokeWidth="1.6" />
      <path d="M22 34V60M40 34V60M58 34V60M76 34V60M92 34V60" stroke="#1a0f08" strokeWidth="1.2" />
      <path d="M9 41H20M26 47H38M44 40H56M62 50H74M80 43H90M95 52H102" stroke="#2a1a0d" strokeWidth=".9" opacity=".8" />
      <g fill="#8a8f93">{[[12, 38], [30, 56], [48, 38], [66, 56], [84, 38], [98, 56]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="1.3" />)}</g>
      {/* thick rusty chain across the front */}
      <g>{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Link key={i} x={8 + i * 12} y={i % 2 ? 41 : 43} w={i % 2 ? 9 : 14} h={i % 2 ? 11 : 8} />)}</g>
      {/* and up one side (the side at the edge of the screen) */}
      <g>{[0, 1, 2, 3].map((i) => <Link key={i} x={edgeX} y={34 - i * 10} w={i % 2 ? 8 : 12} h={i % 2 ? 12 : 8} tilt />)}</g>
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
      {/* the glass, lit by the flame */}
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

/** A small face for the corner of the card. It looks toward the threat (left, right, or ahead when it is quiet). */
export function ThreatFace({ look, alarmed }: { look: "left" | "right" | null; alarmed: boolean }) {
  const dx = look === "left" ? -2.6 : look === "right" ? 2.6 : 0;
  return (
    <svg viewBox="0 0 32 32" className="hz-face" role="img" aria-label={look ? `Something is coming from the ${look}` : "Quiet"} data-look={look ?? "none"}>
      <ellipse cx="16" cy="17" rx="10" ry="12" fill="#cdd0c5" stroke="#3b3d36" strokeWidth="1" />
      <path d="M6 12C8 3 24 3 26 12C22 8 10 8 6 12Z" fill="#241d1a" />
      <ellipse cx="11.5" cy="16" rx="3.6" ry="3" fill="#2a2127" /><ellipse cx="20.5" cy="16" rx="3.6" ry="3" fill="#2a2127" />
      <circle cx={11.5 + dx} cy="16" r="1.7" fill={alarmed ? "#ff7a86" : "#e6dede"} /><circle cx={20.5 + dx} cy="16" r="1.7" fill={alarmed ? "#ff7a86" : "#e6dede"} />
      <path d={alarmed ? "M11 25C13 22 19 22 21 25C19 28 13 28 11 25Z" : "M12 25H20"} fill={alarmed ? "#1d0508" : "none"} stroke="#3b3d36" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}
