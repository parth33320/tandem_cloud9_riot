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
  MOOD_FLIP: { icon: "shield", name: "Mood flip" },
  PARALLEL_FUTURE: { icon: "peek", name: "Parallel future" },
  BOOKMARK: { icon: "category", name: "Bookmark" },
  TIME_SKIP: { icon: "stealtime", name: "Time skip" },
  RANDOM_SPIN_FATE: { icon: "spin", name: "Random fate" },
  INK_BOMB: { icon: "bomb", name: "Ink bomb" },
  WIDE_CATCH: { icon: "wide", name: "Wide catch" },
  BOMB_MAGNET: { icon: "magnet", name: "Bomb magnet" },
};
/** What each perk does, in one line (the vote sheet and tooltips). */
export const PERK_WHAT: Record<string, string> = {
  MICRO_STEAL: "Take a few points from a rival", TIME_STEAL: "Take seconds off a rival's clock", SHORT_BET: "Bet that a rival misses",
  GAMBLERS_LINK: "Share a rival's result this card", DISARM: "Break a rival's shield or bomb", MIND_PEEK: "See what a rival picked",
  SWAP: "Hand your hex or ink to a rival", HEAVY_CURSOR: "A rival's taps need a long press", INVERTED_CONTROLS: "A rival's rows flip around",
  CUMULATIVE_MULT: "Raise your points multiplier", MARGIN_LEVERAGE: "Borrow points now, repay later", BODY_DOUBLE: "A decoy takes the next hit",
  LUCKY_BREAK: "A wrong tap gets one more try", MOOD_FLIP: "The next scare or ink turns harmless", PARALLEL_FUTURE: "A glimpse of the next card",
  BOOKMARK: "Save this card for later", TIME_SKIP: "Skip ahead on the clock", SPIN_ALL: "Everyone spins again",
  RANDOM_SPIN_FATE: "A random perk for someone", INK_BOMB: "A free ink bomb", WIDE_CATCH: "A bigger catch ring", BOMB_MAGNET: "Bombs bend toward your ring",
};

/** Every playable perk in the slot spin. Must match VOTE_PERKS in src/server/rooms.ts. */
export const VOTE_PERKS = ["MICRO_STEAL", "TIME_STEAL", "SHORT_BET", "GAMBLERS_LINK", "DISARM", "MIND_PEEK", "SWAP", "HEAVY_CURSOR", "INVERTED_CONTROLS", "CUMULATIVE_MULT", "MARGIN_LEVERAGE", "BODY_DOUBLE", "LUCKY_BREAK", "MOOD_FLIP", "PARALLEL_FUTURE", "BOOKMARK", "TIME_SKIP", "SPIN_ALL", "RANDOM_SPIN_FATE", "INK_BOMB", "WIDE_CATCH", "BOMB_MAGNET"] as const;

/** Perks a player can seal as another player's fate for the next card. */
export const FATE_PERKS = ["MICRO_STEAL", "TIME_STEAL", "HEAVY_CURSOR", "INVERTED_CONTROLS", "SPIN_ALL", "CUMULATIVE_MULT"] as const;

export const perkInfo = (id: string): { icon: IconName; name: string } =>
  PERK_INFO[id] ?? { icon: "spin", name: id.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) };
