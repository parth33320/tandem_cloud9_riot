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
}

interface WordHintSeed {
  word_key: string;
  lang_pair: string;
  is_false_friend: boolean;
  short_hint: string;
  fill_blank_prompt: string;
  answer_token: string;
  trap_note: string | null;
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

function normalizeEntry(item: WordPoolItem): WordHintSeed | null {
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

  const fillBlankPrompt = item.example && item.example.includes(key)
    ? item.example.replace(key, '___')
    : `Select the CJK term that means "${cleanJp}": ___`;

  const trapNote =
    isFalseFriend && zhMeaning && jpMeaning
      ? `CN: ${zhMeaning} -> JP: ${jpMeaning}`
      : null;

  return {
    word_key: key,
    lang_pair: 'zh-ja',
    is_false_friend: isFalseFriend,
    short_hint: shortHint,
    fill_blank_prompt: fillBlankPrompt,
    answer_token: key,
    trap_note: trapNote,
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
      if (entry.word_key) existingMap.set(entry.word_key, entry);
    }
  } catch {
    // No existing seed file yet; start fresh
  }

  // 2. Import wordPool.js and generate entries for all unseeded words
  const poolMod = await import(pathToFileURL(poolPath).href);
  const rawItems = extractWordPoolArray(poolMod);

  let added = 0;
  for (const item of rawItems) {
    const normalized = normalizeEntry(item);
    if (!normalized) continue;
    if (!existingMap.has(normalized.word_key)) {
      existingMap.set(normalized.word_key, normalized);
      added += 1;
    }
  }

  const merged = Array.from(existingMap.values());
  await fs.mkdir(path.dirname(seedPath), { recursive: true });
  await fs.writeFile(seedPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf-8');

  console.log(
    `Enriched data/hints-seed.json: ${merged.length} total entries (${added} newly generated from wordPool.js, ${merged.length - added} curated preserved).`,
  );
}

main().catch((err) => {
  console.error('Failed to enrich hints-seed.json:', err);
  process.exit(1);
});
