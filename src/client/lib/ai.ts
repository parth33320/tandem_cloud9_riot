import { pickFirstNewWord, api } from "@/lib/api";

// Cloud Gemini runs on the game server (src/server/ai.ts): inside Reddit the page can't call Google directly.
async function cloudText(prompt: string, json = false): Promise<string> {
  return (await api<{ text: string }>("/ai/generate", { method: "POST", body: { prompt, json } })).text;
}

export type InferenceSource = "on-device" | "cloud";
export type AiResult<T> = { data: T; source: InferenceSource; ms: number };

type ChromeLanguageModelSession = { prompt: (input: string) => Promise<string>; destroy?: () => void };
/** Chrome asks every Prompt API call to declare its output language; all our prompts ask for English output. */
const LM_OPTIONS = { expectedOutputs: [{ type: "text", languages: ["en"] }] };
type ChromeLanguageModelAPI = {
  availability: (options?: typeof LM_OPTIONS) => Promise<string>;
  create: (options?: typeof LM_OPTIONS) => Promise<ChromeLanguageModelSession>;
};

function getOnDeviceAPI(): ChromeLanguageModelAPI | null {
  const g = globalThis as unknown as {
    LanguageModel?: ChromeLanguageModelAPI;
    ai?: { languageModel?: ChromeLanguageModelAPI };
  };
  return g.LanguageModel ?? g.ai?.languageModel ?? null;
}

let cachedSession: ChromeLanguageModelSession | null = null;
let sessionPromise: Promise<ChromeLanguageModelSession | null> | null = null;

async function getOrCreateSession(): Promise<ChromeLanguageModelSession | null> {
  if (cachedSession) return cachedSession;
  if (!sessionPromise) {
    sessionPromise = (async () => {
      try {
        const lm = getOnDeviceAPI();
        if (!lm || (await lm.availability(LM_OPTIONS)) !== "available") return null;
        cachedSession = await lm.create(LM_OPTIONS);
        await cachedSession.prompt("Hi");
        return cachedSession;
      } catch {
        return null;
      } finally {
        sessionPromise = null;
      }
    })();
  }
  return sessionPromise;
}

/** Pre-warms Gemini Nano in the background on a user click so Card 1 has zero cold-start delay. */
export function warmUpOnDeviceModel(): void {
  void getOrCreateSession().catch(() => {});
}

const cleanAiText = (raw: string) => raw.replace(/\*\*/g, "").trim();

async function runHybridPrompt(prompt: string, forceCloud: boolean): Promise<AiResult<string>> {
  const start = performance.now();
  if (!forceCloud) {
    const session = await getOrCreateSession();
    if (session) {
      const text = await session.prompt(prompt);
      return { data: cleanAiText(text), source: "on-device", ms: Math.round(performance.now() - start) };
    }
  }

  const text = await cloudText(prompt);
  return { data: cleanAiText(text), source: "cloud", ms: Math.round(performance.now() - start) };
}

/** 1. ON-DEVICE (Nano): Direction-aware, spoiler-free fill-in-the-blank example sentence. */
export async function generateContextSentence(
  word: string,
  reading: string,
  targetMeaning: string,
  _trapMeaning: string,
  targetLang: "Japanese" | "Chinese",
  forceCloud = false
): Promise<AiResult<string>> {
  const primaryMeaning = targetMeaning.split("/")[0]?.trim() || targetMeaning;
  const prompt = `Write ONE short, natural everyday English sentence (under 15 words) where the missing word "_____" means "${primaryMeaning}".
Rules:
- The blank "_____" MUST be a natural synonym or exact fit for "${primaryMeaning}".
- NEVER write the word "${primaryMeaning}" itself; put "_____" in its place.
- Do NOT write a dictionary definition ("A thing that..." or "Used for...").
Example for "letter": "I checked the mailbox this morning and found a _____ from my sister."
Output ONLY that single sentence.`;

  let res = await runHybridPrompt(prompt, forceCloud);
  // Small on-device models sometimes ignore the task (e.g. "Please ask your question"); with no blank it is useless, so retry once in the cloud.
  if (res.source === "on-device" && !res.data.includes("_____")) res = await runHybridPrompt(prompt, true);

  // Hard spoiler guard: redact core leaked words from targetMeaning (skipping common filler adjectives)
  const STOP_WORDS = new Set(["the", "and", "for", "with", "from", "into", "small", "large", "big", "old", "new", "traditional", "modern", "type", "kind", "person", "thing", "object", "act", "action"]);
  let safeText = res.data;
  const bannedWords = targetMeaning
    .split(/[/,;()\s-]+/)
    .map((w) => w.trim().toLowerCase())
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));

  for (const root of bannedWords) {
    const escaped = root.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    safeText = safeText.replace(new RegExp(`\\b${escaped}\\w*\\b`, "gi"), "_____");
  }
  return { ...res, data: safeText };
}

/** 2. ON-DEVICE (Nano): Short English-only post-reveal memory hook. */
export async function generateLanguageMnemonic(
  word: string,
  reading: string,
  pinyin: string,
  jaMeaning: string,
  zhMeaning: string,
  relation: "true" | "false" | "partial",
  fact: string,
  forceCloud = false
): Promise<AiResult<string>> {
  const prompt =
    relation === "true"
      ? `Based on: "${fact}". Write ONE short English sentence (under 18 words) helping remember "${word}" means "${jaMeaning}" in both Japanese and Chinese. No Chinese/Japanese characters or asterisks.`
      : `Based on: "${fact}". Write ONE short English sentence (under 20 words) contrasting Japanese "${jaMeaning}" vs Chinese "${zhMeaning}" for "${word}". No Chinese/Japanese characters or asterisks.`;

  return runHybridPrompt(prompt, forceCloud);
}

const DISCOVERY_TOPICS = [
  "food & cooking", "travel & transit", "medicine & health", "law & government",
  "school & academia", "business & finance", "emotions & personality",
  "nature & weather", "household objects", "clothing & daily life",
];

type EnrichedWord = {
  form: string;
  /** Simplified Chinese spelling (same as form when identical). */
  zh_form?: string;
  reading: string;
  pinyin: string;
  meaning_ja: string;
  meaning_zh: string;
  relation: "true" | "false" | "partial";
  note: string;
};

const cleanReading = (r: unknown) =>
  String(r || "").replace(/\([^)]*\)/g, "").split(/[/,;]/)[0]?.trim() ?? "";

const RELATION_RULES: Record<"true" | "false" | "partial", string> = {
  false:
    'STRICT False friends where Japanese and Chinese have COMPLETELY DIFFERENT, unrelated meanings with ZERO shared English words (e.g. 汽車 = train in JP vs. car in CN; 湯 = hot water in JP vs. soup in CN; 娘 = daughter in JP vs. mother in CN)',
  partial:
    'Half friends where Japanese and Chinese share one core meaning, plus a distinct secondary meaning in one language (e.g. 新聞 = newspaper in JP vs. news in CN)',
  true:
    'True friends where Japanese and Chinese have the EXACT SAME English meaning (e.g. 図書館 = library in both)',
};

/** 3. CLOUD-ONLY (Gemini Flash): AI Linguistics Referee (batch-verified against DB in 1 call). */
export async function verifyAndEnrichWord(
  form: string,
  desiredRelation: "true" | "false" | "partial" = "false",
  extraExclude: string[] = []
): Promise<AiResult<EnrichedWord>> {
  const start = performance.now();
  // Ask Gemini for strict JSON: without this it sometimes returns malformed JSON and Auto-Fill fails.
  const trimmed = form.trim();

  if (trimmed) {
    await pickFirstNewWord([{ form: trimmed }]);

    const prompt = `Analyze the CJK word "${trimmed}" in both Japanese and Mandarin Chinese.
Return ONLY valid JSON:
{
  "form": "${trimmed}",
  "zh_form": "the simplified Chinese spelling of this word (hanzi only, e.g. 汽车; repeat the word if it is spelled the same)",
  "reading": "single clean Japanese romaji reading (letters/spaces/hyphens only, no parentheses)",
  "pinyin": "Mandarin pinyin with tone marks",
  "meaning_ja": "ENGLISH ONLY (2-40 chars, NO Japanese/Chinese characters)",
  "meaning_zh": "ENGLISH ONLY (2-40 chars, NO Japanese/Chinese characters)",
  "relation": "true" | "false" | "partial",
  "note": "1-sentence fun linguistic fact explaining why they match or differ"
}`;
    const raw = await cloudText(prompt, true);
    const match = raw.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : raw.trim()) as EnrichedWord;
    parsed.form = trimmed;
    parsed.reading = cleanReading(parsed.reading);
    return { data: parsed, source: "cloud", ms: Math.round(performance.now() - start) };
  }

  const topic = DISCOVERY_TOPICS[Math.floor(Math.random() * DISCOVERY_TOPICS.length)];
  const skipNote = extraExclude.length ? ` Exclude: ${extraExclude.slice(-6).join(", ")}.` : "";
  const prompt = `List 5 lesser-known 2-character Japanese-Chinese ${RELATION_RULES[desiredRelation]} related to "${topic}".${skipNote}
Return ONLY a valid JSON array of 5 objects with exact keys:
[{"form":"...","zh_form":"simplified Chinese hanzi spelling (repeat the word if identical)","reading":"clean romaji without parentheses","pinyin":"...","meaning_ja":"ENGLISH ONLY (2-40 chars, NO Japanese/Chinese characters)","meaning_zh":"ENGLISH ONLY (2-40 chars, NO Japanese/Chinese characters)","relation":"${desiredRelation}","note":"..."}]`;

  const raw = await cloudText(prompt, true);
  const match = raw.match(/\[[\s\S]*\]/);
  const hasCJK = (s: unknown) => /[\u3040-\u30ff\u4e00-\u9faf]/.test(String(s || ""));
  const list = (JSON.parse(match ? match[0] : raw.trim()) as EnrichedWord[])
    .filter((item) => !hasCJK(item.meaning_ja) && !hasCJK(item.meaning_zh))
    .map((item) => ({
      ...item,
      form: String(item.form || "").trim(),
      reading: cleanReading(item.reading),
      relation: desiredRelation,
    }));

  const chosen = await pickFirstNewWord(list);
  return { data: chosen, source: "cloud", ms: Math.round(performance.now() - start) };
}