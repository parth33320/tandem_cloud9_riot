import type { CSSProperties } from "react";

/**
 * Tandem's own icon set. One style: 24px grid, 1.8px round stroke, small solid dots only.
 * The same drawings are used in both themes; only the material around them changes.
 */
const PATHS = {
  bomb: '<circle cx="10.5" cy="14.5" r="7.2"/><path d="M15.6 9.4l2.2-2.2"/><path d="M17.8 7.2c1.2-1.2 2.2-.8 3.2-2"/><path d="M21.8 2v3M20.3 3.5h3"/><path d="M6.5 14a4 4 0 0 1 2.6-3"/>',
  shield: '<path d="M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="M9 12l2.2 2.2L15.2 10"/>',
  eliminate: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>',
  category: '<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle class="dot" cx="8" cy="9" r="1.4"/>',
  // Observe: a writing brush over a stroke.
  observe: '<path d="M4 20c3 0 5-1 6.5-2.5"/><path d="M10.5 17.5l-2-2 9-9a1.4 1.4 0 0 1 2 2z"/><path d="M15 9l2 2"/>',
  // Note: a folded page with lines.
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h7"/>',
  // Journal: a closed book with a ribbon.
  journal: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v16H6.5A1.5 1.5 0 0 0 5 20.5z"/><path d="M5 20.5A1.5 1.5 0 0 0 6.5 22H19v-3"/><path d="M14 3v7l2-1.5 2 1.5V3"/>',
  ai: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2.2h5.2c0-1 .4-1.7 1-2.2A6 6 0 0 0 12 3z"/><path d="M12 7.5l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z"/>',
  spin: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.5V8h-4.5"/><circle class="dot" cx="12" cy="12" r="1.4"/>',
  overclock: '<path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11.5h-6z"/>',
  peek: '<path d="M2 12s3.7-6.5 10-6.5S22 12 22 12s-3.7 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><circle class="dot" cx="12" cy="12" r="0.9"/>',
  disarm: '<circle cx="6" cy="6.5" r="2.5"/><circle cx="6" cy="17.5" r="2.5"/><path d="M8 8l12 9M8 16L20 7"/>',
  swap: '<path d="M4 8h15M15.5 4.5L19 8l-3.5 3.5"/><path d="M20 16H5M8.5 12.5L5 16l3.5 3.5"/>',
  stealpts: '<circle cx="8" cy="12" r="5"/><path d="M8 9.5v5M6.3 11h3.4"/><path d="M15 12h6.5M18.8 8.8L22 12l-3.2 3.2"/>',
  stealtime: '<path d="M6 3h12M6 21h12"/><path d="M7.5 3c0 5 4.5 6 4.5 9s-4.5 4-4.5 9M16.5 3c0 5-4.5 6-4.5 9s4.5 4 4.5 9"/><path d="M9.5 18.5h5"/>',
  shortbet: '<path d="M3 6.5l6 6 4-4L21 16.5"/><path d="M21 11v5.5h-5.5"/><path d="M3 20h18"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  debt: '<circle cx="9" cy="9" r="6"/><path d="M6 9h6"/><circle cx="16" cy="16" r="1.8"/><circle cx="20" cy="20" r="1.8"/><path d="M13.2 13.2l1.5 1.5"/>',
  cursor: '<path d="M5 3l13.5 6.5-5.8 2-2.2 5.8z"/><path d="M15.5 15.5l4.5 4.5M18.5 14l3 3"/>',
  teamup: '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M2.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5"/><path d="M14.5 14.8c.6-.2 1.2-.3 2-.3 2.8 0 5 2 5 5"/>',
  boss: '<rect x="5" y="7.5" width="14" height="11" rx="2"/><path d="M12 7.5V3.5"/><circle class="dot" cx="12" cy="3" r="1.1"/><path d="M7.5 11l3.2 1.2M16.5 11l-3.2 1.2"/><path d="M9 15.5h6M10.5 15.5v2.5M12 15.5v2.5M13.5 15.5v2.5"/>',
  lantern: '<path d="M9.5 6V4.2a2.5 2.5 0 0 1 5 0V6"/><path d="M7 6h10"/><path d="M7 6l-2 4v8l2.5 2.5h9L19 18v-8l-2-4"/><path d="M9 8v12M15 8v12"/><path d="M12 10.5c1.6 1.6 1.3 3.2 0 4.2-1.3-1-1.6-2.6 0-4.2z"/><path d="M6 22.5h12"/>',
  chat: '<path d="M4 5h16v11h-8.5L6.5 20.5V16H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  react: '<circle cx="12" cy="12" r="9"/><circle class="dot" cx="9" cy="10" r="1.2"/><circle class="dot" cx="15" cy="10" r="1.2"/><path d="M8 14.2c1 1.8 2.5 2.6 4 2.6s3-.8 4-2.6"/>',
  settings: '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="8.5" cy="17" r="2.3"/>',
  mute: '<path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
  sound: '<path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  wide: '<ellipse cx="12" cy="12" rx="6" ry="3.5"/><path d="M2 12h3M19 12h3M4 10l-2 2 2 2M20 10l2 2-2 2"/>',
  magnet: '<path d="M6 3v8a6 6 0 0 0 12 0V3h-4v8a2 2 0 0 1-4 0V3z"/><path d="M6 7h4M14 7h4"/>',
  // extras used by the table screen
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  versus: '<path d="M4 9h13M13 5l4 4-4 4"/><path d="M20 15H7M11 11l-4 4 4 4"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  crown: '<path d="M3.5 18.5l-1-11 5.5 4.5L12 5l4 7 5.5-4.5-1 11z"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle class="dot" cx="4" cy="6" r="1.2"/><circle class="dot" cx="4" cy="12" r="1.2"/><circle class="dot" cx="4" cy="18" r="1.2"/>',
  // reactions (replace the emoji ones)
  laugh: '<circle cx="12" cy="12" r="9"/><path d="M7.5 9.5l3 1.2M16.5 9.5l-3 1.2"/><path d="M7.5 14h9c0 2.5-2 4-4.5 4s-4.5-1.5-4.5-4z"/>',
  shock: '<circle cx="12" cy="12" r="9"/><circle class="dot" cx="9" cy="9.5" r="1.2"/><circle class="dot" cx="15" cy="9.5" r="1.2"/><ellipse cx="12" cy="15.5" rx="2.2" ry="3"/>',
  fire: '<path d="M12 21c-4 0-6.5-2.800-6.500-6 0-3 2-4.500 3-7 1 1.500 2 2 2.500 3 .5-2.500 1.500-5 3.500-6.500.5 3 4 5.500 4 10.500 0 3.500-2.800 6-6.500 6z"/><path d="M12 21c-1.800 0-3-1.200-3-2.800 0-1.800 1.500-2.700 2-4.200 1.200 1 4 2.500 4 4.700 0 1.500-1.200 2.300-3 2.300z"/>',
  clap: '<path d="M4 20l3-7M20 20l-3-7M12 3v5M7 6l2 3M17 6l-2 3"/><path d="M8 20c0-4 1.500-7 4-7s4 3 4 7z"/>',
  cry: '<circle cx="12" cy="12" r="9"/><circle class="dot" cx="9" cy="10" r="1.200"/><circle class="dot" cx="15" cy="10" r="1.200"/><path d="M8.500 17c1-1.500 2.200-2 3.500-2s2.500.5 3.500 2"/><path d="M9 12.500c-.8 2-.8 3.500 0 4.500"/>',
  mind: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/><circle cx="12" cy="12" r="3"/>',
} as const;

export type IconName = keyof typeof PATHS;

export const ICON_NAMES: Record<string, string> = {
  bomb: "Bomb", shield: "Shield", eliminate: "Eliminate", category: "Category", ai: "Hint", spin: "Spin",
  overclock: "Overclock", peek: "Peek", disarm: "Disarm", swap: "Swap", stealpts: "Steal points", stealtime: "Steal time",
  shortbet: "Short bet", link: "Link", debt: "Debt", cursor: "Cursor trick", teamup: "Team up", boss: "Boss",
  wide: "Wide catch", magnet: "Bomb magnet", lantern: "Lantern", chat: "Chat", react: "Reactions", settings: "Settings", mute: "Mute", sound: "Sound",
};

export function Icon({ name, size = 24, className = "", style }: { name: IconName; size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg
      className={`kit-ic ${className}`}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      style={style}
      dangerouslySetInnerHTML={{ __html: PATHS[name] }}
    />
  );
}

/** Reaction keys the server accepts (must match REACTIONS in src/server/room-logic.js). */
export const REACTION_ICONS = ["laugh", "shock", "fire", "clap", "cry", "mind"] as const;
export type ReactionKey = (typeof REACTION_ICONS)[number];
export const REACTION_LABEL: Record<ReactionKey, string> = { laugh: "Laugh", shock: "Shock", fire: "Fire", clap: "Clap", cry: "Cry", mind: "Mind blown" };
