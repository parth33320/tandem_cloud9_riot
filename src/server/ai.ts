// Cloud Gemini for the AI hint, the memory trick and word Auto-Fill. Inside Reddit the game page can't call
// Google directly, so the page asks this server, which calls the Gemini API with the app's secret key.
// Set the key once with:  npx devvit settings set geminiApiKey
// Gameplay hints no longer call Gemini: they resolve from the deterministic DB hint cache
// (src/server/db/hints-dao.js) with a clean local fallback when DATABASE_URL is unset or a word is unseeded.
import { Hono } from 'hono';
import { context, redis, settings } from './devvit-shim';
import { HttpError } from './data';
import { getHintByWordKey, warmupHintCache } from './db/hints-dao.js';

// Warm up in-memory hint Map once at module load (non-blocking, safe if DATABASE_URL is unset/unreachable)
warmupHintCache('ja').catch((err) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.info(`[hints-dao] Warmup skipped (using fallback hints): ${msg}`);
});

export interface DeterministicHintResponse {
  hint: string;
  isFalseFriend: boolean;
  trapNote: string | null;
  source: 'db-cache' | 'fallback';
}

export function buildDeterministicFallbackHint(
  wordKey: string,
  meaning?: string,
): DeterministicHintResponse {
  const label = meaning?.trim() || wordKey || 'this character';
  return {
    hint: `Focus on the Japanese usage for "${label}".`,
    isFalseFriend: false,
    trapNote: null,
    source: 'fallback',
  };
}

export async function getDeterministicHintForWord(
  wordKey: string,
  meaning?: string,
): Promise<DeterministicHintResponse> {
  const cleanKey = wordKey.trim();
  if (!cleanKey) {
    return buildDeterministicFallbackHint(wordKey, meaning);
  }

  try {
    const cached = await getHintByWordKey(cleanKey);
    if (cached) {
      return {
        hint: cached.short_hint,
        isFalseFriend: cached.is_false_friend,
        trapNote: cached.trap_note,
        source: 'db-cache',
      };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.info(`[hints-dao] Lookup skipped, falling back to local hint: ${msg}`);
  }

  return buildDeterministicFallbackHint(cleanKey, meaning);
}

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_PROMPT = 4000;
const PER_MINUTE = 30;

export const ai = new Hono();

/** Deterministic gameplay hint: DB cache (Neon) with fallback; never calls Gemini. */
ai.post('/hint', async (c) => {
  const b = ((await c.req.json().catch(() => ({}))) ?? {}) as { wordKey?: unknown; meaning?: unknown };
  const wordKey = String(b.wordKey ?? '').trim();
  const meaning = typeof b.meaning === 'string' ? b.meaning : undefined;
  if (!wordKey && !meaning) throw new HttpError(400, 'Missing wordKey or meaning.');
  return c.json(await getDeterministicHintForWord(wordKey, meaning));
});

ai.post('/generate', async (c) => {
  const b = ((await c.req.json().catch(() => ({}))) ?? {}) as { prompt?: unknown; json?: unknown };
  const prompt = String(b.prompt ?? '').slice(0, MAX_PROMPT);
  if (!prompt.trim()) throw new HttpError(400, 'Empty prompt.');

  // A simple per-player limit so nobody can run up the bill.
  const who = context.userId ?? context.loid ?? 'anon';
  const bucket = `ai:rate:${who}:${Math.floor(Date.now() / 60000)}`;
  const used = await redis.incrBy(bucket, 1);
  if (used === 1) await redis.expire(bucket, 120);
  if (used > PER_MINUTE) throw new HttpError(429, 'Too many AI requests. Try again in a minute.');

  const key = await settings.get<string>('geminiApiKey');
  if (!key) throw new HttpError(503, 'AI isn’t switched on for this community yet.');
  const model = (await settings.get<string>('geminiModel')) || DEFAULT_MODEL;

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      ...(b.json ? { generationConfig: { responseMimeType: 'application/json' } } : {}),
    }),
  });
  if (!res.ok) {
    console.error('Gemini error', res.status, (await res.text()).slice(0, 300));
    throw new HttpError(502, 'The AI didn’t answer. Please try again.');
  }
  const data = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!text) throw new HttpError(502, 'The AI didn’t answer. Please try again.');
  return c.json({ text });
});
