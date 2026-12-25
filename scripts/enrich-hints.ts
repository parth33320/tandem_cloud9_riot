import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

interface WordPoolItem {
  id?: string | number;
  word?: string;
  kanji?: string;
  hanzi?: string;
  zh?: string;
  ja?: string;
  meaning?: string;
  en?: string;
  jaMeaning?: string;
  zhMeaning?: string;
  relation?: string;
  type?: string;
  isFalseFriend?: boolean;
  example?: string;
  fun_fact?: string;
}

interface WordHintSeed {
  word_key: string;
  target_lang: 'ja' | 'zh';
  is_false_friend: boolean;
  short_hint: string;
  fill_blank_prompt: string;
  answer_token: string;
  trap_note: string | null;
}

const BATCH_SIZE = 40;
const INTER_BATCH_DELAY_MS = 1500;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 4): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err: any) {
      attempt += 1;
      const status = err?.status ?? err?.response?.status;
      const retryable = status === 429 || status === 503 || status === 500;
      if (!retryable || attempt > maxRetries) throw err;

      const backoffMs = 1000 * 2 ** attempt + Math.floor(Math.random() * 500);
      console.warn(`[enrich-hints] Rate-limited (${status}), retrying in ${backoffMs}ms...`);
      await sleep(backoffMs);
    }
  }
}

function extractWordPoolArray(mod: Record<string, unknown>): WordPoolItem[] {
  if (Array.isArray(mod.default)) return mod.default as WordPoolItem[];
  if (Array.isArray(mod.wordPool)) return mod.wordPool as WordPoolItem[];
  if (Array.isArray(mod.WORDS)) return mod.WORDS as WordPoolItem[];
  for (const val of Object.values(mod)) {
    if (Array.isArray(val) && val.length > 0) {
      return val as WordPoolItem[];
    }
  }
  throw new Error('Could not find exported word array in src/client/data/wordPool.js');
}

function buildFillBlankPrompt(item: WordPoolItem, targetLang: 'ja' | 'zh'): string {
  const key = String(item.word || item.kanji || item.ja || item.hanzi || '').trim();
  const example = String(item.example || '');
  if (example && example.includes(key)) {
    return example.replace(key, '___');
  }
  const meaning = targetLang === 'zh'
    ? String(item.zhMeaning || item.meaning || item.zh || key).trim()
    : String(item.jaMeaning || item.meaning || item.ja || key).trim();
  return `Select the CJK term that means "${meaning}": ___`;
}

function normalizeEntry(item: WordPoolItem, targetLang: 'ja' | 'zh'): WordHintSeed | null {
  const key = String(item.word || item.kanji || item.ja || item.hanzi || '').trim();
  if (!key) return null;

  const jpMeaning = String(item.jaMeaning || item.meaning || item.en || '').trim();
  const zhMeaning = String(item.zhMeaning || '').trim();
  const relation = String(item.relation || item.type || '').toLowerCase();
  const isFalseFriend =
    Boolean(item.isFalseFriend) ||
    relation.includes('false') ||
    (Boolean(zhMeaning) && Boolean(jpMeaning) && zhMeaning.toLowerCase() !== jpMeaning.toLowerCase());

  const cleanJp = jpMeaning || 'the target Japanese meaning';
  const shortHint = isFalseFriend && zhMeaning
    ? `Watch the trap: in Japanese this means "${cleanJp}", not "${zhMeaning}".`
    : `Focus on the Japanese meaning "${cleanJp}" (${key.length} character${key.length === 1 ? '' : 's'}).`;

  const fillBlankPrompt = buildFillBlankPrompt(item, targetLang);

  // Validate: prompt must NOT contain the answer token
  if (fillBlankPrompt.includes(key)) {
    // Fallback to a clean blank template that never leaks the answer
    const fallbackMeaning = targetLang === 'zh' ? (zhMeaning || jpMeaning || key) : (jpMeaning || key);
    return {
      word_key: key,
      target_lang: targetLang,
      is_false_friend,
      short_hint: `Focus on the meaning "${fallbackMeaning}"`,
      fill_blank_prompt: `Select the CJK term that means "${fallbackMeaning}": ___`,
      answer_token: key,
      trap_note: isFalseFriend && zhMeaning && jpMeaning ? `CN: ${zhMeaning} -> JP: ${jpMeaning}` : null,
    };
  }

  return {
    word_key: key,
    target_lang: targetLang,
    is_false_friend,
    short_hint,
    fill_blank_prompt,
    answer_token: key,
    trap_note: isFalseFriend && zhMeaning && jpMeaning ? `CN: ${zhMeaning} -> JP: ${jpMeaning}` : null,
  };
}

async function main() {
  const root = process.cwd();
  const poolPath = path.resolve(root, 'src/client/data/wordPool.js');
  const seedPath = path.resolve(root, 'data/hints-seed.json');

  // 1. Load existing curated hints so hand-crafted entries are preserved
  const existingMap = new Map<string, WordHintSeed>();
  try {
    const existingRaw = await fs.readFile(seedPath, 'utf-8');
    const existingList = JSON.parse(existingRaw) as WordHintSeed[];
    for (const entry of existingList) {
      if (entry.word_key) existingMap.set(`${entry.word_key}:${entry.target_lang}`, entry);
    }
  } catch {
    // No existing seed file yet; start fresh
  }

  // 2. Import wordPool.js and generate entries for all unseeded words (both ja and zh)
  const poolMod = await import(pathToFileURL(poolPath).href);
  const rawItems = extractWordPoolArray(poolMod);

  let added = 0;
  const targetLangs: ('ja' | 'zh')[] = ['ja', 'zh'];

  for (const lang of targetLangs) {
    const unseeded = rawItems.filter((item) => {
      const key = String(item.word || item.kanji || item.ja || item.hanzi || '').trim();
      return key && !existingMap.has(`${key}:${lang}`);
    });

    for (let i = 0; i < unseeded.length; i += BATCH_SIZE) {
      const batch = unseeded.slice(i, i + BATCH_SIZE);
      const batchSeeds: WordHintSeed[] = [];
      for (const item of batch) {
        const normalized = normalizeEntry(item, lang);
        if (!normalized) continue;
        batchSeeds.push(normalized);
        added += 1;
        existingMap.set(`${normalized.word_key}:${normalized.target_lang}`, normalized);
      }

      // Checkpoint-save after every batch
      const merged = Array.from(existingMap.values());
      await fs.mkdir(path.dirname(seedPath), { recursive: true });
      await fs.writeFile(seedPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf-8');

      if (i + BATCH_SIZE < unseeded.length) {
        await sleep(INTER_BATCH_DELAY_MS);
      }
    }
  }

  const merged = Array.from(existingMap.values());
  console.log(
    `Enriched data/hints-seed.json: ${merged.length} total entries (${added} newly generated for ja+zh, ${merged.length - added} curated preserved).`,
  );
}

main().catch((err) => {
  console.error('Failed to enrich hints-seed.json:', err);
  process.exit(1);
});
