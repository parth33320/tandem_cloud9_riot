// Tandem Daily: today's challenge, your result and streak, and today's top players.
import { context } from "@devvit/web/client";
import { api } from "./api";
import type { Direction } from "./content";

export type DailyResult = { username: string; avatar_url: string | null; score: number; correct: number; total: number; marks: string; dir: string; at: string };
export type DailyRow = { rank: number; id: string; username: string; avatar_url: string | null; score: number; correct: number; total: number; marks: string };
export type DailyInfo = {
  day: number; date: string; cards: number; nextInMs: number; plays: number;
  me: { result: DailyResult | null; streak: number; best: number; rank: number | null; shared: boolean } | null;
  top: DailyRow[];
};

export const getDaily = () => api<DailyInfo>("/daily");
export const shareDaily = () => api<{ ok: true }>("/daily/share", { method: "POST" });

/** This browser's player id: a logged-in Redditor's own id, or a guest id kept in this browser. */
export function playerId(): string {
  if (context.userId) return context.userId;
  let id = "";
  try { id = localStorage.getItem("tandem-guest-id") ?? ""; } catch {}
  if (!id || id.startsWith("t2_")) {
    id = `g_${Math.random().toString(36).slice(2, 10)}`;
    try { localStorage.setItem("tandem-guest-id", id); } catch {}
  }
  return id;
}

/** Opens today's table for this player and returns its room code (the same code all day). */
export async function openDaily(name: string, dir: Direction): Promise<string> {
  const id = playerId();
  const { code } = await api<{ code: string }>("/rooms/daily", { method: "POST", body: { playerId: id, name, dir } });
  // The room page reuses this seat, so the table knows it's you.
  try { localStorage.setItem(`tandem-seat-${code}`, JSON.stringify({ id, name })); } catch {}
  return code;
}

/** "5h 12m" until the next challenge. */
export function untilNext(ms: number) {
  const m = Math.max(0, Math.round(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}

/** The splash card asks the full game to open straight into today's challenge. */
export const OPEN_DAILY_KEY = "tandem-open-daily";
