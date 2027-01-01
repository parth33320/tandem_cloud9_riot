// GET /api/glyphs?chars=手紙 — how characters are written (parts + stroke order) for the Observe panel and the Word Journal.
// Public reference data: the characters are already on the card. No room messages, nothing per player.
import { Hono } from 'hono';
import { cleanGlyphChars } from '../shared/glyphs.js';
import { getGlyphs } from './db/glyphs-dao.js';

export const glyphs = new Hono();
glyphs.get('/', async (c) => {
  const raw = String(c.req.query('chars') ?? '');
  if (raw.length > 64) return c.json({ error: 'Too many characters (at most 12).' }, 400);
  const chars = cleanGlyphChars(raw);
  if (!chars.length) return c.json({ error: 'Send up to 12 Chinese or Japanese characters in ?chars=.' }, 400);
  const out = await getGlyphs(chars);
  // Glyph data never changes for a character: browsers and caches may keep it for a day.
  c.header('Cache-Control', out.missing.length ? 'public, max-age=300' : 'public, max-age=86400');
  return c.json(out);
});
