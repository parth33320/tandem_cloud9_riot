/**
 * Character glyphs (parts + stroke order) from the Neon `glyphs` table (sql/003_words.sql, scripts/import-glyphs.ts).
 * One indexed lookup per request for the characters not already in a small bounded LRU cache. Without a database
 * (standalone ./devvit-shim mode) every character comes back as "missing" and the Observe panel shows its fallback.
 */
import { neon } from '@neondatabase/serverless';
import type { Glyph } from '../../shared/glyphs.js';
import { isDbConnectionError } from './hints-dao.js';

export type SqlExecutor = (query: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
const TTL_MS = 60 * 60_000;
const state = { executor: null as SqlExecutor | null, custom: false, max: 2000, backoffUntil: 0 };
const cache = new Map<string, { g: Glyph; at: number }>();

export function configureGlyphsDao(o: { executor?: SqlExecutor | null; maxEntries?: number }) {
  if (o.executor !== undefined) { state.executor = o.executor; state.custom = o.executor !== null; }
  if (o.maxEntries !== undefined) state.max = o.maxEntries;
  state.backoffUntil = 0;
  cache.clear();
}
function exec(): SqlExecutor | null {
  if (Date.now() < state.backoffUntil) return null;
  if (state.custom) return state.executor;
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  try { new URL(url); } catch { return null; }
  const sql = neon(url);
  return async (q, p = []) => (await sql(q, p)) as Record<string, unknown>[];
}
const remember = (g: Glyph) => {
  cache.delete(g.ch);
  cache.set(g.ch, { g, at: Date.now() });
  while (cache.size > state.max) cache.delete(cache.keys().next().value!);
};

/** Glyphs for `chars` (already cleaned: Han only, unique, at most 12). */
export async function getGlyphs(chars: string[]): Promise<{ glyphs: Record<string, Glyph>; missing: string[] }> {
  const glyphs: Record<string, Glyph> = {};
  const todo: string[] = [];
  for (const c of chars) {
    const hit = cache.get(c);
    if (hit && Date.now() - hit.at < TTL_MS) { glyphs[c] = hit.g; cache.delete(c); cache.set(c, hit); } else todo.push(c);
  }
  const x = todo.length ? exec() : null;
  if (x) {
    try {
      for (const r of await x(`SELECT ch, components_json, strokes_json FROM glyphs WHERE ch = ANY($1::text[])`, [todo])) {
        const comp = (typeof r['components_json'] === 'string' ? JSON.parse(r['components_json']) : r['components_json']) as { label?: string; parts?: Glyph['parts'] };
        const strokes = (typeof r['strokes_json'] === 'string' ? JSON.parse(r['strokes_json']) : r['strokes_json']) as Glyph['strokes'];
        const g: Glyph = { ch: String(r['ch']), label: comp?.label ?? '', parts: comp?.parts ?? [], strokes };
        glyphs[g.ch] = g;
        remember(g);
      }
    } catch (err) {
      if (isDbConnectionError(err) || state.custom) state.backoffUntil = Date.now() + 60_000;
    }
  }
  return { glyphs, missing: chars.filter((c) => !glyphs[c]) };
}
