/**
 * English fill-in-the-blank hint sentences for false friends and half friends, written by Gemini on the server.
 * Shared by scripts/enrich-words-hints.ts (batch) and words-dao (lazy, one word at a time). The API key is read
 * by the caller from process.env.GEMINI_API_KEY / settings.get('geminiApiKey') and never reaches a client.
 * Every sentence is checked by validateClue: one blank, no Chinese or Japanese characters, never the answer word.
 */
import { validateClue, type ClueWord, type Relation } from './lexicon.js';

/** Validated sentences plus the model's verdict on the two meanings (it corrects synonym "false friends"). */
export type Clues = { ja_clue: string; zh_clue: string; fun_fact: string | null; relation?: Relation };
export type GenerateOptions = { apiKey: string; model?: string | undefined; fetchImpl?: typeof fetch; retries?: number; sleep?: (ms: number) => Promise<void> };
export const DEFAULT_CLUE_MODEL = 'gemini-3.5-flash-lite';

export function cluePrompt(w: ClueWord & { relation?: string }): string {
  return [
    'You write clues for a language game about Chinese/Japanese false friends.',
    `The word ${w.kanji} (Chinese ${w.zh_form}) means "${w.ja_meaning}" in Japanese and "${w.zh_meaning}" in Chinese.`,
    'Write two short English sentences (8-20 words each) with exactly one blank "_____" where the English meaning fits:',
    '- ja_clue: the blank is the Japanese meaning; the sentence context must clearly fit only that meaning.',
    '- zh_clue: the blank is the Chinese meaning; the sentence context must clearly fit only that meaning.',
    'Rules: English only, no Chinese or Japanese characters, never write the meaning words themselves, one sentence each.',
    'Also write fun_fact: one sentence on why the meanings differ (or null if unsure).',
    'Also judge the meanings: "same" (they mean the same thing, e.g. synonyms), "related" (overlapping) or "different".',
    'If they are "same", ja_clue and zh_clue may be empty.',
    'Answer as JSON: {"ja_clue": "...", "zh_clue": "...", "fun_fact": "...", "meanings": "same|related|different"}',
  ].join('\n');
}

const RETRYABLE = new Set([429, 500, 502, 503]);
/** One Gemini call with exponential backoff and jitter on 429/5xx. Returns validated clues, or null. */
export async function generateClues(w: ClueWord, o: GenerateOptions): Promise<Clues | null> {
  const f = o.fetchImpl ?? fetch;
  const sleep = o.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const model = o.model || DEFAULT_CLUE_MODEL;
  const retries = o.retries ?? 4;
  for (let attempt = 0; ; attempt++) {
    const res = await f(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': o.apiKey },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: cluePrompt(w) }] }], generationConfig: { responseMimeType: 'application/json' } }),
    });
    if (!res.ok) {
      if (RETRYABLE.has(res.status) && attempt < retries) { await sleep(1000 * 2 ** attempt + Math.floor(Math.random() * 500)); continue; }
      throw Object.assign(new Error(`Gemini HTTP ${res.status}`), { status: res.status });
    }
    const data = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    return parseClues(data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '', w);
  }
}

/** The model's JSON -> clues, only if both sentences pass the anti-leak check. */
export function parseClues(text: string, w: ClueWord): Clues | null {
  let j: Record<string, unknown>;
  try { j = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')) as Record<string, unknown>; } catch { return null; }
  const ja = typeof j['ja_clue'] === 'string' ? j['ja_clue'].trim() : '';
  const zh = typeof j['zh_clue'] === 'string' ? j['zh_clue'].trim() : '';
  const fact = typeof j['fun_fact'] === 'string' && j['fun_fact'].trim() ? j['fun_fact'].trim().slice(0, 280) : null;
  const verdict = j['meanings'] === 'same' ? 'true_friend' : j['meanings'] === 'related' ? 'partial' : j['meanings'] === 'different' ? 'false_friend' : undefined;
  // Synonyms: a true friend needs no hint sentences, only the corrected relation.
  if (verdict === 'true_friend') return { ja_clue: '', zh_clue: '', fun_fact: fact, relation: verdict };
  if (!validateClue(ja, w, 'ja').ok || !validateClue(zh, w, 'zh').ok) return null;
  return { ja_clue: ja.replace(/_{5,}/, '_____'), zh_clue: zh.replace(/_{5,}/, '_____'), fun_fact: fact, ...(verdict ? { relation: verdict } : {}) };
}
