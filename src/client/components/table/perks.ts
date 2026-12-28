import type { IconName } from "@/components/kit/icons";

/** Names and icons for the perks players see. VOTE_PERKS must match VOTE_PERKS in src/server/rooms.ts. */
export const PERK_INFO: Record<string, { icon: IconName; name: string }> = {
  MICRO_STEAL: { icon: "stealpts", name: "Steal points" },
  TIME_STEAL: { icon: "stealtime", name: "Steal time" },
  SHORT_BET: { icon: "shortbet", name: "Short bet" },
  GAMBLERS_LINK: { icon: "link", name: "Link" },
  DISARM: { icon: "disarm", name: "Disarm" },
  MIND_PEEK: { icon: "peek", name: "Peek" },
  SWAP: { icon: "swap", name: "Swap" },
  HEAVY_CURSOR: { icon: "cursor", name: "Heavy cursor" },
  INVERTED_CONTROLS: { icon: "cursor", name: "Inverted controls" },
  MARGIN_LEVERAGE: { icon: "debt", name: "Margin" },
  CUMULATIVE_MULT: { icon: "overclock", name: "Multiplier" },
  SPIN_ALL: { icon: "spin", name: "Spin all" },
  BODY_DOUBLE: { icon: "teamup", name: "Body double" },
  LUCKY_BREAK: { icon: "spin", name: "Lucky break" },
};

export const VOTE_PERKS = ["MICRO_STEAL", "TIME_STEAL", "SHORT_BET", "GAMBLERS_LINK", "DISARM", "MIND_PEEK", "SWAP", "HEAVY_CURSOR", "INVERTED_CONTROLS"] as const;

/** Perks a player can seal as another player's fate for the next card. */
export const FATE_PERKS = ["MICRO_STEAL", "TIME_STEAL", "HEAVY_CURSOR", "INVERTED_CONTROLS", "SPIN_ALL", "CUMULATIVE_MULT"] as const;

export const perkInfo = (id: string): { icon: IconName; name: string } =>
  PERK_INFO[id] ?? { icon: "spin", name: id.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) };
