import creatureImg from "../../../assets/images/monster_fullbody_jumpscare_1798534399195.jpg";

/**
 * The red doorway on the right of the main menu in Horror mode. The creature (an original photographic image)
 * stands in the doorway, cropped to the frame and sunk into the crimson glow so it reads as a shadow coming out
 * of the red light. Normal mode shows no doorway: the menu sits centred over the pool table.
 *
 * Depth: the frame stays straight; a dark threshold line marks where the floor starts, and the red light pours out
 * of the doorway as a skewed spill sweeping down and to the LEFT (toward the menu), narrow at the threshold and
 * fading out toward the bottom-left. The creature's long shadow falls across that spill in the same direction.
 * The spill and shadow paint past the left of the drawing (overflow visible) onto the floor under the menu.
 */
export function MenuArt() {
  const door = "#ff1414";
  return (
    <svg className="home-art" viewBox="0 0 120 320" preserveAspectRatio="xMidYMax meet" role="img" aria-label="A creature stands in a red doorway" style={{ overflow: "visible" }}>
      <defs>
        {/* the spill fades as it travels down and left, away from the threshold */}
        <linearGradient id="home-spill" gradientUnits="userSpaceOnUse" x1="70" y1="270" x2="-150" y2="322">
          <stop offset="0" stopColor="#ff2a2a" stopOpacity="0.9" />
          <stop offset=".35" stopColor="#d01418" stopOpacity="0.55" />
          <stop offset="1" stopColor="#6a0006" stopOpacity="0" />
        </linearGradient>
        {/* the floor away from the light is darker (ambient shadow along the wall and floor) */}
        <linearGradient id="home-floorshade" gradientUnits="userSpaceOnUse" x1="120" y1="270" x2="120" y2="322">
          <stop offset="0" stopColor="#000" stopOpacity=".65" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="home-shadow" gradientUnits="userSpaceOnUse" x1="60" y1="272" x2="-90" y2="320">
          <stop offset="0" stopColor="#000" stopOpacity=".85" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <filter id="home-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" /></filter>
        <radialGradient id="home-doorvignette" cx="50%" cy="38%" r="72%">
          <stop offset="0" stopColor="#3a0004" stopOpacity="0" />
          <stop offset=".65" stopColor="#2a0003" stopOpacity=".45" />
          <stop offset="1" stopColor="#120001" stopOpacity=".95" />
        </radialGradient>
        <clipPath id="home-doorclip"><rect x="14" y="10" width="92" height="260" /></clipPath>
        <radialGradient id="home-doorglow" cx="50%" cy="40%" r="70%">
          <stop offset="0" stopColor="#ff3a3a" />
          <stop offset="1" stopColor={door} />
        </radialGradient>
      </defs>
      {/* the floor: ambient shadow, then the light pouring out down and to the left */}
      <rect x="-170" y="270" width="300" height="52" fill="url(#home-floorshade)" />
      <polygon points="16,270 104,270 70,322 -160,322" fill="url(#home-spill)" data-art="doorway-spill" />
      {/* the creature's long shadow, offset a little from its feet, falling across the spill toward the left */}
      <polygon points="50,271 70,271 -20,320 -78,320" fill="url(#home-shadow)" filter="url(#home-soft)" data-art="doorway-shadow" />
      {/* the doorway (straight frame) */}
      <rect x="14" y="10" width="92" height="260" fill="url(#home-doorglow)" />
      {/* the creature: covers the doorway (like object-fit: cover, anchored near the top), luminosity-blended into the red */}
      <g clipPath="url(#home-doorclip)">
        <image href={creatureImg} x="14" y="10" width="92" height="260" preserveAspectRatio="xMidYMin slice"
          style={{ mixBlendMode: "luminosity", filter: "brightness(.72) contrast(1.15)" }} data-art="doorway-creature" />
        <rect x="14" y="10" width="92" height="260" fill="url(#home-doorvignette)" />
      </g>
      {/* the frame edges and the threshold / baseboard line: exactly where the floor begins */}
      <path d="M13 270V9H107V270" fill="none" stroke="#1a0002" strokeWidth="2.5" />
      <path d="M6 270.5H114" stroke="#0c0001" strokeWidth="3.4" strokeLinecap="round" data-art="doorway-threshold" />
      <path d="M14 268.6H106" stroke="#ff6a5a" strokeWidth=".7" opacity=".55" />
    </svg>
  );
}
