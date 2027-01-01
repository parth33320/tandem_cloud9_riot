/**
 * Build the Neon `glyphs` table (parts + stroke order) for the characters the game uses.
 *
 *   npx tsx scripts/import-glyphs.ts --dry-run --limit=50
 *   npx tsx scripts/import-glyphs.ts                          # DATABASE_URL from the environment or .env
 *
 * Characters: every character of the 340 curated words, plus (with a database) every character in the `words` table.
 * Sources, downloaded once into .cache/glyphs/ (gitignored):
 *   KanjiVG (Ulrich Apel, CC BY-SA 3.0) https://kanjivg.tagaini.net  — Japanese forms: stroke paths and parts
 *   Make Me a Hanzi (Shaunak Kishore) https://github.com/skishore/makemeahanzi — Chinese forms: stroke medians
 *     (from Arphic fonts, Arphic Public License) and the dictionary of parts and definitions (LGPL)
 * Flags: --dry-run, --limit=<N> characters, --batch-size=<N> (200).
 */
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { wordPool } from '../src/client/data/wordPool.js';
import { buildGlyph, parseKanjiVG, type DictEntry, type Glyph } from '../src/shared/glyphs.js';

if (existsSync('.env')) { try { process.loadEnvFile('.env'); } catch { /* optional */ } }
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
const DRY = process.argv.includes('--dry-run');
const LIMIT = Number(arg('limit') ?? Infinity);
const BATCH = Math.max(1, Number(arg('batch-size') ?? 200));
const CACHE = path.resolve('.cache/glyphs');
const HAN = /\p{Script=Han}/u;

async function fetchTo(url: string, file: string): Promise<string> {
  const dest = path.join(CACHE, file);
  if (existsSync(dest) && statSync(dest).size > 0) { console.log(`cached  ${file} (${(statSync(dest).size / 1e6).toFixed(1)} MB)`); return dest; }
  mkdirSync(CACHE, { recursive: true });
  console.log(`download ${url}`);
  const res = await fetch(url, { headers: { 'user-agent': 'tandem-import-glyphs' } });
  if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(`${dest}.part`, buf);
  renameSync(`${dest}.part`, dest);
  return dest;
}
async function kanjivgUrl(): Promise<{ url: string; file: string }> {
  const fallback = { url: 'https://github.com/KanjiVG/kanjivg/releases/download/r20260714/kanjivg-20260714.xml.gz', file: 'kanjivg.xml.gz' };
  if (existsSync(path.join(CACHE, fallback.file))) return fallback;
  try {
    const r = await fetch('https://api.github.com/repos/KanjiVG/kanjivg/releases/latest', { headers: { 'user-agent': 'tandem-import-glyphs' } });
    const a = ((await r.json()) as { assets?: Array<{ name: string; browser_download_url: string }> }).assets?.find((x) => /^kanjivg-\d+\.xml\.gz$/.test(x.name));
    return a ? { url: a.browser_download_url, file: fallback.file } : fallback;
  } catch { return fallback; }
}

async function main() {
  const t0 = Date.now();
  const kv = await kanjivgUrl();
  const [kvPath, grPath, dictPath] = await Promise.all([
    fetchTo(kv.url, kv.file),
    fetchTo('https://raw.githubusercontent.com/skishore/makemeahanzi/master/graphics.txt', 'mmah-graphics.txt'),
    fetchTo('https://raw.githubusercontent.com/skishore/makemeahanzi/master/dictionary.txt', 'mmah-dictionary.txt'),
  ]);
  const kvg = parseKanjiVG(gunzipSync(readFileSync(kvPath)).toString('utf8'));
  const medians = new Map<string, number[][][]>();
  for (const line of readFileSync(grPath, 'utf8').split('\n')) { if (!line.trim()) continue; const j = JSON.parse(line) as { character: string; medians: number[][][] }; medians.set(j.character, j.medians); }
  const dict = new Map<string, DictEntry>();
  for (const line of readFileSync(dictPath, 'utf8').split('\n')) { if (!line.trim()) continue; const j = JSON.parse(line) as { character: string } & DictEntry; dict.set(j.character, j); }
  console.log(`parsed  KanjiVG ${kvg.size}, Make Me a Hanzi ${medians.size} graphics / ${dict.size} dictionary entries`);

  const wanted = new Set<string>();
  for (const w of wordPool) for (const c of `${w.kanji}${w.zh_form}`) if (HAN.test(c)) wanted.add(c);
  const url = process.env.DATABASE_URL?.trim();
  const sql = url ? neon(url) : null;
  const q = async (text: string, params: unknown[] = []) => (await sql!(text, params)) as Record<string, unknown>[];
  if (sql) {
    try { for (const r of await q(`SELECT string_agg(kanji || zh_form || coalesce(zh_trad, ''), '') AS s FROM words`)) for (const c of String(r['s'] ?? '')) if (HAN.test(c)) wanted.add(c); }
    catch (e) { console.warn(`words table not readable (${e instanceof Error ? e.message : e}); using the curated words only`); }
  } else console.log('no DATABASE_URL: using the characters of the 340 curated words');
  const chars = [...wanted].slice(0, LIMIT);
  const built: Glyph[] = [];
  const missing: string[] = [];
  let fromKvg = 0;
  for (const c of chars) { const g = buildGlyph(c, kvg, medians, dict); if (g) { built.push(g); if (g.strokes.v === '0 0 109 109') fromKvg++; } else missing.push(c); }
  const bytes = built.reduce((s, g) => s + Buffer.byteLength(JSON.stringify({ label: g.label, parts: g.parts })) + Buffer.byteLength(JSON.stringify(g.strokes)) + 40, 0);
  console.log(`\ncharacters ${chars.length} (of ${wanted.size} used)${Number.isFinite(LIMIT) ? `, --limit=${LIMIT}` : ''}`);
  console.log(`  with strokes ${built.length} (KanjiVG ${fromKvg}, Make Me a Hanzi ${built.length - fromKvg}); missing ${missing.length}${missing.length ? `: ${missing.slice(0, 20).join('')}` : ''}`);
  console.log(`  with parts ${built.filter((g) => g.parts.length).length}; with an English label ${built.filter((g) => g.label).length}`);
  console.log(`  estimated size ${(bytes / 1024 / 1024).toFixed(2)} MB`);
  const sample = built.find((g) => g.parts.length >= 2);
  if (sample) console.log(`  example ${sample.ch} "${sample.label}": ${sample.parts.map((p) => `${p.ch} ${p.label}`).join(', ')} (${sample.strokes.p.length} strokes)`);
  if (DRY) { console.log(`\ndry run: nothing written (${((Date.now() - t0) / 1000).toFixed(1)} s)`); return; }
  if (!sql) throw new Error('DATABASE_URL is not set (environment or .env). Use --dry-run to test without a database.');
  for (const stmt of readFileSync('sql/003_words.sql', 'utf8').split(/;\s*(?:\n|$)/).map((s) => s.replace(/--.*$/gm, '').trim()).filter(Boolean)) await q(stmt);
  let n = 0;
  for (let i = 0; i < built.length; i += BATCH) {
    const b = built.slice(i, i + BATCH);
    await q(`INSERT INTO glyphs (ch, components_json, strokes_json)
      SELECT * FROM UNNEST($1::text[], $2::jsonb[], $3::jsonb[])
      ON CONFLICT (ch) DO UPDATE SET components_json = EXCLUDED.components_json, strokes_json = EXCLUDED.strokes_json`,
    [b.map((g) => g.ch), b.map((g) => JSON.stringify({ label: g.label, parts: g.parts })), b.map((g) => JSON.stringify(g.strokes))]);
    n += b.length;
    process.stdout.write(`\rsaved ${n}/${built.length}`);
  }
  const size = (await q(`SELECT pg_size_pretty(pg_total_relation_size('glyphs')) AS pretty`))[0]!;
  console.log(`\nglyphs table: ${size['pretty']} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
