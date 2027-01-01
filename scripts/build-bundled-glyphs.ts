/**
 * Build the bundled glyphs JSON for all built-in deck characters.
 *   npx tsx scripts/build-bundled-glyphs.ts
 * Output: src/server/data/bundled-glyphs.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, renameSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import path from 'node:path';
import { wordPool } from '../src/client/data/wordPool.js';
import { buildGlyph, parseKanjiVG, type DictEntry, type Glyph } from '../src/shared/glyphs.js';

const CACHE = path.resolve('.cache/glyphs');
const OUT = path.resolve('src/server/data/bundled-glyphs.json');
const HAN = /\p{Script=Han}/u;

async function fetchTo(url: string, file: string): Promise<string> {
  const dest = path.join(CACHE, file);
  if (existsSync(dest) && readFileSync(dest).length > 0) {
    console.log(`cached  ${file} (${(statSync(dest).size / 1e6).toFixed(1)} MB)`);
    return dest;
  }
  mkdirSync(CACHE, { recursive: true });
  console.log(`download ${url}`);
  const res = await fetch(url, { headers: { 'user-agent': 'tandem-bundle-glyphs' } });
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
    const r = await fetch('https://api.github.com/repos/KanjiVG/kanjivg/releases/latest', { headers: { 'user-agent': 'tandem-bundle-glyphs' } });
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
  const chars = [...wanted];
  const built: Glyph[] = [];
  const missing: string[] = [];
  let fromKvg = 0;
  for (const c of chars) {
    const g = buildGlyph(c, kvg, medians, dict);
    if (g) {
      built.push(g);
      if (g.strokes.v === '0 0 109 109') fromKvg++;
    } else missing.push(c);
  }
  const bytes = built.reduce((s, g) => s + Buffer.byteLength(JSON.stringify({ label: g.label, parts: g.parts })) + Buffer.byteLength(JSON.stringify(g.strokes)) + 40, 0);
  console.log(`\ncharacters ${chars.length} (of ${wanted.size} used)`);
  console.log(`  with strokes ${built.length} (KanjiVG ${fromKvg}, Make Me a Hanzi ${built.length - fromKvg}); missing ${missing.length}${missing.length ? `: ${missing.slice(0, 20).join('')}` : ''}`);
  console.log(`  with parts ${built.filter((g) => g.parts.length).length}; with an English label ${built.filter((g) => g.label).length}`);
  console.log(`  estimated size ${(bytes / 1024 / 1024).toFixed(2)} MB`);
  const sample = built.find((g) => g.parts.length >= 2);
  if (sample) console.log(`  example ${sample.ch} "${sample.label}": ${sample.parts.map((p) => `${p.ch} ${p.label}`).join(', ')} (${sample.strokes.p.length} strokes)`);

  const outObj: Record<string, Glyph> = Object.fromEntries(built.map((g) => [g.ch, g]));
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(outObj));
  console.log(`\nwritten ${OUT} (${(bytes / 1024).toFixed(1)} KB) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });