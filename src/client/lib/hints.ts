import { hash } from "./words";

export type HintKind = "eliminate" | "ai" | "category";
// Must match HINT_COST in server/room-logic.js.
// The AI Hint costs the most: its example sentence is the strongest help.
export const HINT_COST: Record<HintKind, number> = { eliminate: 20, category: 50, ai: 60 };
export const HINT_ORDER: HintKind[] = ["eliminate", "category", "ai"];
export const BASE_POINTS = 100;
// Must match server/room-logic.js.
export const STREAK_STEP = 20;
export const STREAK_MAX = 60;

/** Points a correct answer earns after the clues used this round. */
export function pointsFor(used: HintKind[]): number {
  const cost = [...new Set(used)].reduce((s, k) => s + (HINT_COST[k] ?? 0), 0);
  return Math.max(0, BASE_POINTS - cost);
}

/** Items bought with your own points. Must match ITEM_COST in server/room-logic.js. */
export const ITEM_COST = { bomb: 40, shield: 20 } as const;

/** Bonus for right answers in a row: +20 for 2 in a row, +40 for 3, capped at +60. */
export const streakBonus = (streak: number) => Math.min(STREAK_MAX, Math.max(0, streak - 1) * STREAK_STEP);

/** Two wrong option indexes to remove, the same for everyone in a room/round. */
export function eliminated(code: string, round: number, correct: number): number[] {
  const wrong = [0, 1, 2, 3].filter((i) => i !== correct);
  const keep = wrong[hash(`${code}-${round}-elim`) % wrong.length]!;
  return wrong.filter((i) => i !== keep);
}

export const HINT_LABEL: Record<HintKind, { icon: string; title: string; what: string }> = {
  eliminate: { icon: "eliminate", title: "Eliminate", what: "removes two wrong answers" },
  ai: { icon: "", title: "AI Hint", what: "writes an example sentence with the word left blank (Gemini, on your device when it can)" },
  category: { icon: "category", title: "Category", what: "tells you if it's a true, false or half friend" },
};
