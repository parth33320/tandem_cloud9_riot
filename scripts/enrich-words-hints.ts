/**
 * Write English fill-in-the-blank hint sentences for false friends and half friends in the Neon `words` table.
 * Resumable: each batch is saved as it finishes (clue_status = 'ready' / 'failed'), so re-running continues where it
 * stopped. Rows marked 'failed' are retried.
 *
 *   npx tsx scripts/enrich-words-hints.ts --dry-run --limit=5
 *   npx tsx scripts/enrich-words-hints.ts --limit=500 --batch-size=25 --delay-ms=1500 --relation=false_friend,partial
 *
 * Reads DATABASE_URL, GEMINI_API_KEY and GEMINI_MODEL from the environment (or .env). The key stays on this machine.
 */
import { existsSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
import { DEFAULT_CLUE_MODEL, cluePrompt, generateClues } from '../src/server/lexicon/enrich.js';
import { saveCluesSql } from '../src/server/db/words-dao.js';

if (existsSync('.env')) { try { process.loadEnvFile('.env'); } catch { /* optional */ } }
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
const DRY = process.argv.includes('--dry-run');
const LIMIT = Number(arg('limit') ?? Infinity);
const BATCH = Math.max(1, Number(arg('batch-size') ?? 25));
const DELAY = Math.max(0, Number(arg('delay-ms') ?? 1500));
const RELATIONS = (arg('relation') ?? 'false_friend,partial').split(',').filter((r) => r === 'false_friend' || r === 'partial');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error('DATABASE_URL is not set (environment or .env).');
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key && !DRY) throw new Error('GEMINI_API_KEY is not set (environment or .env).');
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_CLUE_MODEL;
  const sql = neon(url);
  const q = async (text: string, params: unknown[] = []) => (await sql(text, params)) as Record<string, unknown>[];
  const todo = Number((await q(`SELECT count(*)::int AS n FROM words WHERE relation = ANY($1) AND clue_status IN ('none', 'failed')`, [RELATIONS]))[0]?.['n'] ?? 0);
  console.log(`${todo} words need hint sentences (${RELATIONS.join(', ')}); model ${model}${DRY ? ' (dry run)' : ''}`);
  let done = 0, ready = 0, failed = 0, fixed = 0, lastId = 0;
  while (done < LIMIT) {
    const rows = await q(
      `SELECT id, kanji, zh_form, zh_trad, ja_meaning, zh_meaning, relation FROM words
       WHERE relation = ANY($1) AND clue_status IN ('none', 'failed') AND id > $2 ORDER BY id LIMIT $3`,
      [RELATIONS, lastId, Math.min(BATCH, LIMIT - done)],
    );
    if (!rows.length) break;
    for (const r of rows) {
      lastId = Number(r['id']);
      done++;
      const w = { kanji: String(r['kanji']), zh_form: String(r['zh_form']), zh_trad: (r['zh_trad'] as string | null) ?? null, ja_meaning: String(r['ja_meaning']), zh_meaning: String(r['zh_meaning']) };
      if (DRY) { if (done === 1) console.log(`\nprompt for ${w.kanji}:\n${cluePrompt(w)}\n`); continue; }
      try {
        const clues = await generateClues(w, { apiKey: key!, model });
        if (clues) {
          await q(saveCluesSql, [lastId, clues.ja_clue || null, clues.zh_clue || null, clues.fun_fact, clues.relation ?? null]);
          ready++;
          if (clues.relation && clues.relation !== r['relation']) fixed++;
        } else {
          await q(`UPDATE words SET clue_status = 'failed', updated_at = now() WHERE id = $1`, [lastId]);
          failed++;
        }
      } catch (e) {
        await q(`UPDATE words SET clue_status = 'failed', updated_at = now() WHERE id = $1`, [lastId]);
        failed++;
        console.warn(`\n${w.kanji}: ${e instanceof Error ? e.message : e}`);
      }
    }
    process.stdout.write(`\r${done} processed: ${ready} ready, ${failed} failed, ${fixed} relations corrected`);
    if (!DRY) await sleep(DELAY);
  }
  console.log(`\ndone: ${done} processed, ${ready} ready, ${failed} failed (re-run to retry), ${fixed} relations corrected`);
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
