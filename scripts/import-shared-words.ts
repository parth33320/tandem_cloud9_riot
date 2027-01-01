/**
 * Import every shared Japanese/Chinese word from the open dictionaries into the Neon `words` table.
 *
 *   npx tsx scripts/import-shared-words.ts --dry-run --limit=500     # parse, match and report; no database writes
 *   npx tsx scripts/import-shared-words.ts                            # import (DATABASE_URL from the environment or .env)
 *
 * Flags: --dry-run, --limit=<N> (lexicon rows, most common first), --batch-size=<N> (500), --max-mb=<N> (400: stops
 * cleanly before Neon's 512 MB Free Tier limit).
 * Sources, downloaded once into .cache/lexicon/ (gitignored) and reused:
 *   JMdict (EDRDG, CC BY-SA 4.0) https://www.edrdg.org/jmdict/j_jmdict.html
 *   CC-CEDICT (MDBG, CC BY-SA 4.0) https://www.mdbg.net/chinese/dictionary?page=cc-cedict
 * The 340 curated words (src/client/data/wordPool.js) go in first with their own ids, clues and facts; lexicon rows
 * never overwrite them (ON CONFLICT (kanji, zh_form) DO NOTHING). Re-running is safe and only adds what is missing.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { wordPool } from '../src/client/data/wordPool.js';
import { splitMeaning } from '../src/client/lib/words.js';
import { buildNormalizer, matchShared, parseCedict, parseJmdict, type SharedWord } from '../src/server/lexicon/lexicon.js';

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
const DRY = process.argv.includes('--dry-run');
const LIMIT = arg('limit') ? Number(arg('limit')) : Infinity;
const BATCH = Math.max(1, Number(arg('batch-size') ?? 500));
const MAX_MB = Number(arg('max-mb') ?? 400);
const CACHE = path.resolve('.cache/lexicon');
const SOURCES = {
  jmdict: { url: 'https://www.edrdg.org/pub/Nihongo/JMdict_e.gz', file: 'JMdict_e.gz' },
  cedict: { url: 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz', file: 'cedict_1_0_ts_utf-8_mdbg.txt.gz' },
};

if (existsSync('.env')) { try { process.loadEnvFile('.env'); } catch { /* optional */ } }

async function download(name: keyof typeof SOURCES): Promise<string> {
  const { url, file } = SOURCES[name];
  const dest = path.join(CACHE, file);
  if (existsSync(dest) && statSync(dest).size > 0) { console.log(`cached  ${file} (${(statSync(dest).size / 1e6).toFixed(1)} MB)`); return dest; }
  mkdirSync(CACHE, { recursive: true });
  console.log(`download ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(`${dest}.part`, buf);
  renameSync(`${dest}.part`, dest);
  console.log(`saved   ${file} (${(buf.length / 1e6).toFixed(1)} MB)`);
  return dest;
}

type Row = SharedWord & { id?: number; source: 'curated' | 'lexicon'; fun_fact: string | null; ja_clue: string | null; zh_clue: string | null; clue_status: 'none' | 'ready' };
const REL = { true_friend: 'true_friend', false_friend: 'false_friend', half_friend: 'partial' } as const;
/** Rough on-disk bytes for one row: tuple header and alignment, the text columns, the unique index and the todo index. */
export const estimateBytes = (r: Row) => 40 + [r.kanji, r.zh_form, r.zh_trad ?? '', r.norm_key, r.jp_reading, r.zh_pinyin, r.ja_meaning, r.zh_meaning, r.relation, r.source, r.fun_fact ?? '', r.ja_clue ?? '', r.zh_clue ?? '', r.clue_status]
  .reduce((s, x) => s + Buffer.byteLength(x) + 1, 0) + 16 + Buffer.byteLength(r.kanji) + Buffer.byteLength(r.zh_form) + 24 + (r.relation !== 'true_friend' && r.clue_status === 'none' ? 24 : 0);

async function main() {
  const t0 = Date.now();
  const [jmPath, cePath] = await Promise.all([download('jmdict'), download('cedict')]);
  const jmXml = gunzipSync(readFileSync(jmPath)).toString('utf8');
  const cedict = parseCedict(gunzipSync(readFileSync(cePath)).toString('utf8'));
  const jm = parseJmdict(jmXml);
  console.log(`parsed  JMdict ${jm.length} kanji headwords, CC-CEDICT ${cedict.length} entries`);
  const norm = buildNormalizer(cedict, jmXml);
  const matched = matchShared(jm, cedict, norm).sort((a, b) => a.freq_tier - b.freq_tier || a.kanji.localeCompare(b.kanji));

  const curated: Row[] = wordPool.map((p) => {
    const { ja, zh } = splitMeaning(p.meaning_en);
    return {
      id: p.id, kanji: p.kanji, zh_form: p.zh_form || p.kanji, zh_trad: null, norm_key: norm(p.kanji), jp_reading: p.jp_reading, zh_pinyin: p.zh_pinyin,
      ja_meaning: ja, zh_meaning: zh, relation: REL[p.relation], freq_tier: 1, exact: (p.zh_form || p.kanji) === p.kanji,
      source: 'curated', fun_fact: p.fun_fact, ja_clue: p.clues[0], zh_clue: p.clues[1], clue_status: 'ready',
    };
  });
  const curatedKeys = new Set(curated.map((c) => `${c.kanji}|${c.zh_form}`));
  const lexicon: Row[] = matched.filter((m) => !curatedKeys.has(`${m.kanji}|${m.zh_form}`)).slice(0, LIMIT)
    .map((m) => ({ ...m, source: 'lexicon', fun_fact: null, ja_clue: null, zh_clue: null, clue_status: 'none' }));

  const count = (rows: Row[], k: keyof Row, v: unknown) => rows.filter((r) => r[k] === v).length;
  console.log('\nmatches (after curated dedupe' + (Number.isFinite(LIMIT) ? `, --limit=${LIMIT}` : '') + ')');
  console.log(`  total shared pairs found   ${matched.length}`);
  console.log(`  exact same characters      ${count(lexicon, 'exact', true)}`);
  console.log(`  Shinjitai/Trad/Simp match  ${count(lexicon, 'exact', false)}`);
  console.log(`  false_friend ${count(lexicon, 'relation', 'false_friend')}   partial ${count(lexicon, 'relation', 'partial')}   true_friend ${count(lexicon, 'relation', 'true_friend')}`);
  console.log(`  tiers: common ${count(lexicon, 'freq_tier', 1)}   medium ${count(lexicon, 'freq_tier', 2)}   rare ${count(lexicon, 'freq_tier', 3)}`);
  const sample = lexicon.filter((r) => !r.exact).slice(0, 5).map((r) => `${r.kanji}=${r.zh_form}`).join('  ');
  if (sample) console.log(`  converted examples: ${sample}`);
  const estMb = [...curated, ...lexicon].reduce((s, r) => s + estimateBytes(r), 0) / 1024 / 1024;
  console.log(`  estimated size: ${estMb.toFixed(1)} MB for ${curated.length + lexicon.length} rows (limit ${MAX_MB} MB)`);

  if (DRY) { console.log(`\ndry run: nothing written (${((Date.now() - t0) / 1000).toFixed(1)} s)`); return; }
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error('DATABASE_URL is not set (environment or .env). Use --dry-run to test without a database.');
  const sql = neon(url);
  const q = async (text: string, params: unknown[] = []) => (await sql(text, params)) as Record<string, unknown>[];
  const sizeBytes = async () => Number((await q(`SELECT pg_total_relation_size('words') AS b`))[0]?.['b'] ?? 0);

  for (const stmt of readFileSync('sql/003_words.sql', 'utf8').split(/;\s*(?:\n|$)/).map((s) => s.replace(/--.*$/gm, '').trim()).filter(Boolean)) await q(stmt);
  const cols = ['kanji', 'zh_form', 'zh_trad', 'norm_key', 'jp_reading', 'zh_pinyin', 'ja_meaning', 'zh_meaning', 'relation', 'freq_tier', 'source', 'fun_fact', 'ja_clue', 'zh_clue', 'clue_status'] as const;
  const insert = async (rows: Row[], withId: boolean) => {
    const keys = withId ? (['id', ...cols] as const) : cols;
    const arrays = keys.map((k) => rows.map((r) => (r as Record<string, unknown>)[k] ?? null));
    const types = keys.map((k) => (k === 'id' ? 'int' : k === 'freq_tier' ? 'smallint' : 'text'));
    const res = await q(
      `INSERT INTO words (${keys.join(', ')}) SELECT * FROM UNNEST(${types.map((t, i) => `$${i + 1}::${t}[]`).join(', ')})
       ON CONFLICT (kanji, zh_form) DO NOTHING RETURNING id`, arrays);
    return res.length;
  };
  let inserted = await insert(curated, true);
  // New rows get ids after the curated ones (dense ids for the random draw).
  await q(`SELECT setval(pg_get_serial_sequence('words', 'id'), GREATEST((SELECT max(id) FROM words), 1000))`);
  console.log(`\ncurated: ${inserted} inserted, ${curated.length - inserted} already there`);
  let lexInserted = 0, stopped = false;
  for (let i = 0; i < lexicon.length; i += BATCH) {
    if ((await sizeBytes()) / 1024 / 1024 >= MAX_MB) { console.log(`stopping: the words table reached --max-mb=${MAX_MB}`); stopped = true; break; }
    lexInserted += await insert(lexicon.slice(i, i + BATCH), false);
    process.stdout.write(`\rlexicon: ${Math.min(i + BATCH, lexicon.length)}/${lexicon.length} processed, ${lexInserted} inserted`);
  }
  console.log(`\nlexicon: ${lexInserted} inserted, ${lexicon.length - lexInserted} skipped (already there)${stopped ? ' (stopped at the size limit)' : ''}`);
  for (const r of await q(`SELECT relation, source, count(*)::int AS n FROM words GROUP BY 1, 2 ORDER BY 2, 1`)) console.log(`  ${r['source']} ${r['relation']}: ${r['n']}`);
  const size = (await q(`SELECT pg_size_pretty(pg_total_relation_size('words')) AS pretty, pg_total_relation_size('words') AS bytes`))[0]!;
  console.log(`words table: ${size['pretty']} (${size['bytes']} bytes) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
