/**
 * The doorway on the right of the main menu. Same layout in both themes, different drawing:
 * normal = a warm door with a card dealer; horror = a red door with a tall black creature.
 * Original art. The creature is our own design (long arms, stringy hair, ragged shirt).
 */
export function MenuArt({ horror }: { horror: boolean }) {
  const door = horror ? "#ff1414" : "#f6c76a";
  const spill = horror ? "#ff1414" : "#f6c76a";
  return (
    <svg className="home-art" viewBox="0 0 120 320" preserveAspectRatio="xMidYMax meet" role="img" aria-label={horror ? "A creature stands in a red doorway" : "A card dealer stands in a lit doorway"}>
      <defs>
        <linearGradient id="home-spill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={spill} stopOpacity="0.95" />
          <stop offset="1" stopColor={spill} stopOpacity="0.15" />
        </linearGradient>
        <radialGradient id="home-doorglow" cx="50%" cy="40%" r="70%">
          <stop offset="0" stopColor={horror ? "#ff3a3a" : "#fff0c2"} />
          <stop offset="1" stopColor={door} />
        </radialGradient>
      </defs>
      <polygon points="14,270 106,270 120,320 0,320" fill="url(#home-spill)" />
      <rect x="14" y="10" width="92" height="260" fill="url(#home-doorglow)" />
      {horror ? <Creature /> : <Dealer />}
    </svg>
  );
}

function Creature() {
  return (
    <g fill="#000" stroke="#000" strokeLinejoin="round" strokeLinecap="round">
      {/* stringy hair */}
      <path d="M47 52C38 74 41 104 43 132" fill="none" strokeWidth="1.6" />
      <path d="M50 54C45 80 47 110 48 140" fill="none" strokeWidth="1.4" />
      <path d="M44 58C34 80 37 100 35 124" fill="none" strokeWidth="1.3" />
      <path d="M73 52C82 74 79 104 77 132" fill="none" strokeWidth="1.6" />
      <path d="M70 54C75 80 73 110 72 140" fill="none" strokeWidth="1.4" />
      <path d="M76 58C86 80 83 100 85 124" fill="none" strokeWidth="1.3" />
      {/* head leaning forward */}
      <ellipse cx="60" cy="64" rx="14" ry="17" stroke="none" />
      <path d="M54 80h12v12H54z" stroke="none" />
      {/* shoulders and torn shirt */}
      <path d="M33 98C38 88 82 88 87 98L84 172l-4 6-4-5-5 7-6-7-5 8-5-8-5 7-4-6-5 5-4-6z" stroke="none" />
      {/* long arms with big knuckled hands */}
      <path d="M34 98C26 124 24 156 26 196l7 1c0-34 3-66 10-92z" stroke="none" />
      <path d="M86 98C94 124 96 156 94 196l-7 1c0-34-3-66-10-92z" stroke="none" />
      <path d="M22 196l-3 14M26 198l-1 16M30 198l1 15M34 196l3 12" fill="none" strokeWidth="2.4" />
      <path d="M98 196l3 14M94 198l1 16M90 198l-1 15M86 196l-3 12" fill="none" strokeWidth="2.4" />
      <ellipse cx="28" cy="196" rx="7" ry="5" stroke="none" />
      <ellipse cx="92" cy="196" rx="7" ry="5" stroke="none" />
      {/* legs */}
      <path d="M46 176l-1 90h9l3-90z" stroke="none" />
      <path d="M62 176l3 90h9l-1-90z" stroke="none" />
      {/* two tiny white eyes */}
      <g fill="#fff" stroke="none"><circle cx="55" cy="62" r="1.5" /><circle cx="65" cy="62" r="1.5" /></g>
    </g>
  );
}

function Dealer() {
  const ink = "#1b1209";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* door frame and floor shadow */}
      <g fill="none" stroke="#5a3519" strokeWidth="4"><path d="M12 270V8h96v262" /></g>
      <path d="M12 8h96" stroke="#e0b878" strokeWidth="1.2" opacity="0.5" />
      <ellipse cx="60" cy="268" rx="26" ry="4" fill="#000" opacity="0.35" />
      <g fill={ink} stroke={ink}>
        {/* legs and shoes */}
        <path d="M46 176l-1 86h10l3-86z" stroke="none" />
        <path d="M62 176l3 86h10l-1-86z" stroke="none" />
        <path d="M42 262h16l1 6H41zM64 262h16l1 6H63z" stroke="none" />
        {/* jacket body with tails */}
        <path d="M32 100C38 90 82 90 88 100L90 182H30z" stroke="none" />
        <path d="M34 102c-6 20-8 44-6 70l8 1c-1-24 1-46 6-66z" stroke="none" />
        {/* head, visor cap */}
        <ellipse cx="60" cy="66" rx="13" ry="16" stroke="none" />
        <path d="M46 60c2-12 26-12 28 0z" stroke="none" />
        <path d="M44 60h32l4 3H40z" stroke="none" />
        <path d="M54 80h12v10H54z" stroke="none" />
      </g>
      {/* shirt front, vest, buttons, bow tie */}
      <path d="M50 92h20l-3 56H53z" fill="#f4ead0" />
      <path d="M50 92l10 20 10-20" fill="none" stroke={ink} strokeWidth="1.4" />
      <path d="M53 148l7-34 7 34z" fill="#7a1f24" />
      <g fill="#e2c36d"><circle cx="60" cy="122" r="1.4" /><circle cx="60" cy="132" r="1.4" /><circle cx="60" cy="142" r="1.4" /></g>
      <path d="M60 92l-9-5v9zM60 92l9-5v9z" fill="#7a1f24" />
      {/* arm, cuff and a fan of cards */}
      <path d="M86 102c8 14 14 24 20 34l-6 5c-8-8-16-20-24-32z" fill={ink} stroke="none" />
      <path d="M99 136l8-4 3 6-8 4z" fill="#f4ead0" />
      <g stroke={ink} strokeWidth="0.8" fill="#fff3d6">
        <rect x="96" y="108" width="11" height="17" transform="rotate(-26 101 126)" />
        <rect x="98" y="106" width="11" height="17" transform="rotate(-6 103 124)" />
        <rect x="100" y="106" width="11" height="17" transform="rotate(14 105 124)" />
      </g>
      <g fill="none" stroke="#7a1f24" strokeWidth="1"><path d="M104 112l3 3-3 3-3-3z" /></g>
      {/* eyes */}
      <g fill="#fff"><circle cx="55" cy="65" r="1.4" /><circle cx="65" cy="65" r="1.4" /></g>
    </g>
  );
}
