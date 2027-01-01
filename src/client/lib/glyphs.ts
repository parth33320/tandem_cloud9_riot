/**
 * Glyphs (parts + stroke order) for the Observe panel and the Word Journal, fetched from GET /api/glyphs and kept in
 * memory and on the device (localStorage, capped). Plain HTTP: no room messages, nothing in the game bundle.
 */
import { useEffect, useState } from "react";
import type { Glyph } from "../../shared/glyphs";
import { api } from "./api";

const KEY = "tandem-glyphs";
const MAX_STORED = 300;
const mem = new Map<string, Glyph>();
const tried = new Set<string>();
let loaded = false;
function fromDevice() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { for (const g of JSON.parse(localStorage.getItem(KEY) ?? "[]") as Glyph[]) if (g?.ch && g.strokes) mem.set(g.ch, g); } catch { /* blocked or broken storage */ }
}
function toDevice() {
  try { localStorage.setItem(KEY, JSON.stringify([...mem.values()].slice(-MAX_STORED))); } catch { /* full or blocked */ }
}
const HAN = /\p{Script=Han}/u;

/** Synchronously return already-cached glyphs for `text` (no network). Used to render immediately without flash. */
export function peekGlyphs(text: string): Record<string, Glyph> {
  if (typeof window === "undefined") return {};
  fromDevice();
  const out: Record<string, Glyph> = {};
  for (const c of [...new Set([...text].filter((c) => HAN.test(c)))].slice(0, 12)) {
    const g = mem.get(c);
    if (g) out[c] = g;
  }
  return out;
}

/** Glyphs for the Han characters of `text` (12 at most per request). Missing ones are simply left out. */
export async function fetchGlyphs(text: string): Promise<Record<string, Glyph>> {
  fromDevice();
  const chars = [...new Set([...text].filter((c) => HAN.test(c)))].slice(0, 12);
  const todo = chars.filter((c) => !mem.has(c) && !tried.has(c));
  if (todo.length) {
    todo.forEach((c) => tried.add(c));
    try {
      const res = await api<{ glyphs: Record<string, Glyph> }>(`/glyphs?chars=${encodeURIComponent(todo.join(""))}`);
      for (const g of Object.values(res.glyphs ?? {})) mem.set(g.ch, g);
      toDevice();
    } catch { todo.forEach((c) => tried.delete(c)); }
  }
  const out: Record<string, Glyph> = {};
  for (const c of chars) { const g = mem.get(c); if (g) out[c] = g; }
  return out;
}

/** React: the glyphs for `text` once `on` (e.g. the lifeline is bought, or the Reveal is showing). */
export function useGlyphs(text: string, on = true): Record<string, Glyph> {
  const [g, setG] = useState<Record<string, Glyph>>(() => peekGlyphs(text));
  useEffect(() => {
    if (!on || !text) return;
    let live = true;
    void fetchGlyphs(text).then((r) => { if (live) setG(r); });
    return () => { live = false; };
  }, [text, on]);
  return g;
}
