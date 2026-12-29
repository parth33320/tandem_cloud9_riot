import { edgeVoiceFor } from "./edge-voices.ts";
import { playDeadAirStatic, playHostGlitchPop, startHostStaticBed, stopHostStaticBed } from "../utils/soundEffects.js";
import type { HostTone } from "./settings";

export type Lang = "en" | "zh" | "ja" | "es" | "ar" | "fr";
// Natural (Edge) voices are switched off inside Reddit; the host uses the device's own voices.
export const EDGE_TTS_ENABLED = false;

export const LANGS: { code: Lang; label: string; bcp: string }[] = [
  { code: "en", label: "English", bcp: "en-US" },
  { code: "zh", label: "中文", bcp: "zh-CN" },
  { code: "ja", label: "日本語", bcp: "ja-JP" },
  { code: "es", label: "Español", bcp: "es-ES" },
  { code: "ar", label: "العربية", bcp: "ar-SA" },
  { code: "fr", label: "Français", bcp: "fr-FR" },
];

type Lines = {
  welcome: (n: string) => string;
  round: (r: number) => string;
  question: (form: string, options: string[]) => string;
  answer: (a: string) => string;
  tenLeft: string;
  threeLeft: string;
  correct: string;
  wrong: string;
  timeUp: string;
  won: (n: string) => string;
  lost: (n: string) => string;
  spectate: string;
  promoted: string;
  privateHost: string;
  hintEliminate: string;
  hintExample: string;
  hintCategory: (c: string) => string;
};

export const LINES: Record<Lang, Lines> = {
  en: {
    welcome: (n) => `Welcome to the table, ${n}. I'm your personal host tonight. Shall we deal?`,
    round: (r) => `Round ${r}. Read the card carefully.`,
    question: (form, o) => `The word is ${form}. Is it A, ${o[0]}? B, ${o[1]}? C, ${o[2]}? Or D, ${o[3]}?`,
    answer: (a) => `The correct answer is ${a}.`,
    tenLeft: "Ten seconds left.", threeLeft: "Hurry, 3 seconds left!",
    correct: "Correct! Beautifully played.", wrong: "Not quite. That one was a trap.", timeUp: "Time's up.",
    won: (n) => `Congratulations, ${n}. You won the game!`, lost: (n) => `Well fought, ${n}, but you did not win this time.`,
    spectate: "The game is already underway. Watch this round, and you'll join the next one.",
    promoted: "You're in! Take your seat.",
    hintEliminate: "Two wrong cards are gone.", hintExample: "Here is how it's read.", hintCategory: (c) => `Category: ${c}.`,
    privateHost: "Every player has their own private host. Your voice and language can differ from everyone else's.",
  },
  zh: {
    welcome: (n) => `欢迎入座，${n}。我是你今晚的专属主持人。我们开始发牌吧？`,
    round: (r) => `第${r}轮。请仔细阅读卡片。`,
    question: (form, o) => `这个词是${form}。是A，${o[0]}？B，${o[1]}？C，${o[2]}？还是D，${o[3]}？`,
    answer: (a) => `正确答案是${a}。`,
    tenLeft: "还剩十秒。", threeLeft: "快点，还剩三秒！",
    correct: "答对了！漂亮。", wrong: "不对哦，那是个陷阱。", timeUp: "时间到。",
    won: (n) => `恭喜你，${n}，你赢了！`, lost: (n) => `${n}，打得不错，但这次没有赢。`,
    spectate: "游戏已经开始。先观看这一轮，下一轮你就能加入。",
    promoted: "轮到你了！请入座。",
    hintEliminate: "两张错误的卡片已移除。", hintExample: "这是它的读音。", hintCategory: (c) => `类别：${c}。`,
    privateHost: "每位玩家都有自己的专属主持人，声音和语言都可以不同。",
  },
  ja: {
    welcome: (n) => `ようこそ、${n}さん。今夜のあなた専属のホストです。さあ、カードを配りましょう。`,
    round: (r) => `第${r}ラウンド。カードをよく読んでください。`,
    question: (form, o) => `言葉は${form}です。A、${o[0]}？B、${o[1]}？C、${o[2]}？それともD、${o[3]}？`,
    answer: (a) => `正解は${a}です。`,
    tenLeft: "残り十秒です。", threeLeft: "急いで、残り三秒！",
    correct: "正解！お見事です。", wrong: "残念、それは罠でした。", timeUp: "時間切れです。",
    won: (n) => `おめでとうございます、${n}さん。あなたの勝ちです！`, lost: (n) => `${n}さん、健闘しましたが、今回は負けです。`,
    spectate: "ゲームはすでに始まっています。このラウンドを観戦して、次から参加しましょう。",
    promoted: "参加できます！席についてください。",
    hintEliminate: "間違いのカードを二枚消しました。", hintExample: "読み方はこちらです。", hintCategory: (c) => `カテゴリー：${c}。`,
    privateHost: "プレイヤーごとに専属ホストがいます。声も言語も人によって違っていいのです。",
  },
  es: {
    welcome: (n) => `Bienvenido a la mesa, ${n}. Soy tu anfitrión personal esta noche. ¿Repartimos?`,
    round: (r) => `Ronda ${r}. Lee la carta con atención.`,
    question: (form, o) => `La palabra es ${form}. ¿Es A, ${o[0]}? ¿B, ${o[1]}? ¿C, ${o[2]}? ¿O D, ${o[3]}?`,
    answer: (a) => `La respuesta correcta es ${a}.`,
    tenLeft: "Quedan diez segundos.", threeLeft: "¡Rápido, quedan 3 segundos!",
    correct: "¡Correcto! Muy bien jugado.", wrong: "No exactamente. Era una trampa.", timeUp: "Se acabó el tiempo.",
    won: (n) => `¡Felicidades, ${n}! ¡Has ganado!`, lost: (n) => `Buena partida, ${n}, pero esta vez no ganaste.`,
    spectate: "La partida ya empezó. Mira esta ronda y entrarás en la siguiente.",
    promoted: "¡Ya estás dentro! Toma asiento.",
    hintEliminate: "Dos cartas incorrectas han desaparecido.", hintExample: "Así se pronuncia.", hintCategory: (c) => `Categoría: ${c}.`,
    privateHost: "Cada jugador tiene su propio anfitrión privado, con voz e idioma distintos.",
  },
  ar: {
    welcome: (n) => `أهلاً بك على الطاولة يا ${n}. أنا مضيفك الخاص الليلة. هل نبدأ التوزيع؟`,
    round: (r) => `الجولة ${r}. اقرأ البطاقة بعناية.`,
    question: (form, o) => `الكلمة هي ${form}. هل هي A، ${o[0]}؟ B، ${o[1]}؟ C، ${o[2]}؟ أم D، ${o[3]}؟`,
    answer: (a) => `الإجابة الصحيحة هي ${a}.`,
    tenLeft: "بقيت عشر ثوانٍ.", threeLeft: "أسرع، بقيت ثلاث ثوانٍ!",
    correct: "إجابة صحيحة! أحسنت.", wrong: "ليس تماماً. كانت تلك خدعة.", timeUp: "انتهى الوقت.",
    won: (n) => `تهانينا يا ${n}، لقد فزت!`, lost: (n) => `أداء جيد يا ${n}، لكنك لم تفز هذه المرة.`,
    spectate: "اللعبة بدأت بالفعل. شاهد هذه الجولة وستنضم في الجولة التالية.",
    promoted: "حان دورك! تفضل بالجلوس.",
    hintEliminate: "تمت إزالة بطاقتين خاطئتين.", hintExample: "هكذا تُقرأ.", hintCategory: (c) => `الفئة: ${c}.`,
    privateHost: "لكل لاعب مضيف خاص، ويمكن أن يختلف الصوت واللغة من لاعب لآخر.",
  },
  fr: {
    welcome: (n) => `Bienvenue à la table, ${n}. Je suis votre hôte personnel ce soir. On distribue ?`,
    round: (r) => `Manche ${r}. Lisez bien la carte.`,
    question: (form, o) => `Le mot est ${form}. Est-ce A, ${o[0]} ? B, ${o[1]} ? C, ${o[2]} ? Ou D, ${o[3]} ?`,
    answer: (a) => `La bonne réponse est ${a}.`,
    tenLeft: "Plus que dix secondes.", threeLeft: "Vite, plus que 3 secondes !",
    correct: "Exact ! Joliment joué.", wrong: "Pas tout à fait. C'était un piège.", timeUp: "Temps écoulé.",
    won: (n) => `Félicitations, ${n}, vous avez gagné !`, lost: (n) => `Bien joué, ${n}, mais pas de victoire cette fois.`,
    spectate: "La partie a commencé. Regardez cette manche, vous jouerez la suivante.",
    promoted: "C'est à vous ! Prenez place.",
    hintEliminate: "Deux mauvaises cartes ont disparu.", hintExample: "Voici comment il se lit.", hintCategory: (c) => `Catégorie : ${c}.`,
    privateHost: "Chaque joueur a son propre hôte privé, avec une voix et une langue différentes.",
  },
};

export type SpeakDelivery = {
  tone?: HostTone;
  secondsLeft?: number;
  round?: number;
  totalRounds?: number;
  isBluff?: boolean;
  /** Horror rooms: a low, slow, quiet voice that glitches. */
  horror?: boolean;
  /** Random numbers for the horror voice (tests pass a fixed one). */
  rng?: () => number;
};

/** What the host says when it reads a card: only the word itself (no card number, no English choices). */
export const cardLine = (form: string) => form;

/**
 * Late-night DJ callouts: short (one or two seconds), clean, two or three takes each, never the same take twice in a row.
 */
export const CALLOUTS = {
  shieldStillMissed: ["Shield up, answer down. Ouch.", "Bought the armor, missed the word.", "All that shield and still a miss."],
  streakLost: ["And the streak is over.", "There goes the hot hand.", "Streak snapped. Back to zero."],
  teamUpBroken: ["Team Up fell apart.", "The crew scattered. The bot walks.", "No backup. The bot gets away."],
  bombParried: ["Caught it clean!", "Sent it right back.", "Nice hands on that bomb."],
  bombHit: ["Direct hit. Wipe your screen.", "That ink is going to sting.", "Splat. Shake it off."],
  leadChange: ["New name on top!", "The lead just changed hands.", "Somebody grabbed the crown."],
  blindChoke: ["Leader stumbles in the dark.", "Blind round, big slip.", "Lights off, lead wobbling."],
  vowHonored: ["Vow kept. Pay the player.", "Promise held. Bonus earned."],
  vowBusted: ["Vow broken. No bonus.", "Promise busted."],
  deadAir: ["Did you hear that?", "Something moved.", "Stay very quiet."],
} as const;
export type CalloutKind = keyof typeof CALLOUTS;
const lastTake: Partial<Record<CalloutKind, number>> = {};
/** One take for this callout, never the same as the last one. */
export function pickCallout(kind: CalloutKind, rng: () => number = Math.random): string {
  const pool = CALLOUTS[kind];
  let i = Math.floor(rng() * pool.length);
  if (pool.length > 1 && i === lastTake[kind]) i = (i + 1) % pool.length;
  lastTake[kind] = i;
  return pool[i]!;
}

export const SPICY_EN = {
  welcome: (n: string) => `You're on the midnight frequency with ${n}. Keep your chips close and your ego closer—let's deal.`,
  round: (r: number) => `Card ${r}. Don't blink, or that false friend will take your lunch money.`,
  correct: "Clean read! Somebody actually studied instead of guessing.",
  wrong: "Ouch. Walked straight into the trap with confidence too.",
  timeUp: "Clock's dead. Silence on the airwaves.",
  bluff: "Wait—are you sure about that pick, or are you bluffing the table?",
  final5s: () => "Five seconds left—lock it in!",
  trapReveal: () => "Classic false friend trap—check the meaning!",
  outroRematch: (n: string) => `That's a wrap on Card 10, ${n}. Run it back for a rematch while the table's still hot!`,
};

export const CLEAN_OUTRO_REMATCH = (n: string) =>
  `That's the final card, ${n}! Ready for a rematch at the same table?`;

export function computeUtteranceProsody(delivery?: SpeakDelivery) {
  const isFinal5s =
    typeof delivery?.secondsLeft === "number" && delivery.secondsLeft > 0 && delivery.secondsLeft <= 5;
  const round = delivery?.round ?? 1;
  const total = delivery?.totalRounds ?? 10;
  const isBlindRound = round >= Math.max(8, total - 2); // Cards 8–10

  if (delivery?.horror) {
    // Scary cellar baritone: very low pitch (0.08–0.32), slow crawl (0.58–0.72), loud & present (0.80–0.95).
    const r = delivery.rng ?? Math.random;
    return { rate: 0.58 + r() * 0.14, volume: 0.8 + r() * 0.15, pitch: 0.08 + r() * 0.24, isBlindRound, isFinal5s };
  }
  return {
    rate: isFinal5s ? 1.18 : 0.98,
    volume: isBlindRound ? 0.45 : 1.0,
    pitch: isBlindRound ? 0.92 : 1.0,
    isBlindRound,
    isFinal5s,
  };
}

export function voicesFor(lang: Lang): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang));
}

// Voices that failed during this visit only. (They used to be remembered for good, so one slow start
// could silence the Chinese or Japanese word on every card from then on.)
const failedNow = new Set<string>();
try { localStorage.removeItem("tandem.failedVoices.v2"); } catch { /* Storage can be disabled. */ }
export function failedVoices(): string[] {
  return [...failedNow];
}
function markFailed(name: string) {
  failedNow.add(name);
}

/** Split long text into sentence-sized chunks so browsers don't cut speech off. */
export function splitSentences(text: string, max = 160): string[] {
  const parts = text.match(/[^.!?。！？؟…]+[.!?。！？؟…]*/g)?.map((p) => p.trim()).filter(Boolean) ?? [];
  const out: string[] = [];
  for (const p of parts.length ? parts : [text.trim()]) {
    if (p.length <= max) { out.push(p); continue; }
    for (const c of p.split(/(?<=[,，、;；])\s*/)) {
      for (let i = 0; i < c.length; i += max) out.push(c.slice(i, i + max));
    }
  }
  return out.filter(Boolean);
}

type VoiceLike = { name: string; localService: boolean };
const DEEP_VOICE_RE = /\b(fred|daniel|george|arthur|oliver|ryan|mark|david|james|thomas|paul|guy|male|bass|baritone|whisper|deep|otoya|ichiro|kangkang|yunxi|yunjian|keita|daichi|naoki)\b|uk english male/i;
const HIGH_VOICE_RE = /\b(samantha|victoria|zira|susan|karen|fiona|female|moira|tessa|allison|ava|haruka|ayumi|kyoko|huihui|yaoyao|xiaoxiao|nanami|mei)\b|uk english female/i;
/** Prefer the deepest/lowest installed voice for Horror mode (falls back cleanly to localService). */
export function pickDeepHorrorVoice<T extends VoiceLike>(voices: T[], failed: string[] = []): T | undefined {
  const ok = voices.filter((v) => !failed.includes(v.name));
  if (!ok.length) return undefined;
  let best = ok[0]!;
  let bestScore = -999;
  for (const v of ok) {
    const score = (DEEP_VOICE_RE.test(v.name) ? 4 : 0) - (HIGH_VOICE_RE.test(v.name) ? 3 : 0) + (v.localService ? 1 : 0);
    if (score > bestScore) { bestScore = score; best = v; }
  }
  return best;
}
/** Pick a reliable backup: an on-device voice that isn't the failing one and hasn't failed before. */
export function pickFallback<T extends VoiceLike>(voices: T[], failing: string, failed: string[] = []): T | undefined {
  const ok = voices.filter((v) => v.name !== failing && !failed.includes(v.name));
  return ok.find((v) => v.localService) ?? ok[0];
}

export type SpeakResult = { ok: boolean; usedFallback: boolean; voice?: string | undefined };
let token = 0;
let currentAudio: HTMLAudioElement | null = null;
let currentRequest: AbortController | null = null;
let finishCurrent: (() => void) | null = null;

const CJK = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uff66-\uff9f]/;
/** Split text into runs of CJK characters vs everything else, so each run can use a voice that can actually say it. */
export function splitScripts(text: string): { text: string; cjk: boolean }[] {
  const out: { text: string; cjk: boolean }[] = [];
  let buf = "", mode: boolean | null = null;
  for (const ch of text) {
    const isC: boolean = CJK.test(ch) || (mode === true && /[\u3000-\u303f\uff01-\uff0f\uff1a-\uff1f、。！？]/.test(ch));
    if (mode === null || isC === mode) { buf += ch; mode = mode ?? isC; continue; }
    if (buf.trim()) out.push({ text: buf.trim(), cjk: mode });
    buf = ch; mode = isC;
  }
  if (buf.trim()) out.push({ text: buf.trim(), cjk: !!mode });
  return out;
}

async function playEdge(text: string, lang: Lang, preferred: string | undefined, my: number): Promise<boolean> {
  const base = (import.meta.env["VITE_API_URL"] as string | undefined)?.replace(/\/$/, "");
  if (!base || my !== token) return false;
  const controller = new AbortController();
  currentRequest = controller;
  const timeout = setTimeout(() => controller.abort(), 20000);
  let url: string | undefined;
  try {
    const response = await fetch(`${base}/api/tts`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang, voice: edgeVoiceFor(lang, preferred) }), signal: controller.signal,
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("audio/")) return false;
    const blob = await response.blob();
    if (!blob.size || my !== token) return false;
    url = URL.createObjectURL(blob);
    return await new Promise<boolean>((resolve) => {
      const audio = new Audio(url);
      currentAudio = audio;
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(playbackTimeout);
        audio.pause();
        audio.onended = null;
        audio.onerror = null;
        if (currentAudio === audio) { currentAudio = null; finishCurrent = null; }
        resolve(ok);
      };
      const playbackTimeout = setTimeout(() => finish(false), 60000);
      finishCurrent = () => finish(false);
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.play().catch(() => finish(false));
    });
  } catch { return false; }
  finally {
    clearTimeout(timeout);
    if (currentRequest === controller) currentRequest = null;
    if (url) URL.revokeObjectURL(url);
  }
}

function sayOnce(text: string, bcp: string, voice: SpeechSynthesisVoice | undefined, my: number, delivery?: SpeakDelivery): Promise<boolean> {
  return new Promise((resolve) => {
    if (my !== token) return resolve(false);
    // Automated test browsers: the OS speech engine ignores the browser's mute, so say nothing and finish at once.
    if (typeof navigator !== "undefined" && navigator.webdriver) { setTimeout(() => resolve(true), 50); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang ?? bcp;
    if (voice) u.voice = voice;
    const p = computeUtteranceProsody(delivery);
    u.rate = p.rate;
    u.volume = p.volume;
    u.pitch = p.pitch;
    const t0 = Date.now();
    let started = false, done = false;
    const finish = (ok: boolean) => { if (!done) { done = true; clearTimeout(t); clearTimeout(endTimeout); if (finishCurrent === cancel) finishCurrent = null; resolve(ok); } };
    const cancel = () => finish(false);
    finishCurrent = cancel;
    // Online voices can take a few seconds to start.
    const t = setTimeout(() => { if (!started) { finish(false); window.speechSynthesis.cancel(); } }, 9000);
    const endTimeout = setTimeout(() => { finish(false); window.speechSynthesis.cancel(); }, 60000);
    u.onstart = () => { started = true; };
    // Some online voices never fire onstart; treat a real-length playback as success.
    u.onend = () => finish(started || Date.now() - t0 > 400 || my !== token);
    u.onerror = () => finish(false);
    try { window.speechSynthesis.speak(u); } catch { finish(false); }
  });
}

/** Natural voice first when switched on; same-language device voice as backup. */
async function sayIn(text: string, lang: Lang, preferred: string | undefined, my: number, delivery?: SpeakDelivery): Promise<{ ok: boolean; fallback: boolean }> {
  if (EDGE_TTS_ENABLED && await playEdge(text, lang, preferred, my)) return { ok: true, fallback: false };
  if (my !== token) return { ok: false, fallback: false };
  const bcp = LANGS.find((l) => l.code === lang)?.bcp ?? "en-US";
  const all = voicesFor(lang);
  const failed = failedVoices();
  const voice = (delivery?.horror && !preferred ? pickDeepHorrorVoice(all, failed) : undefined)
    ?? all.find((x) => x.name === preferred && !failed.includes(x.name))
    ?? (delivery?.horror ? pickDeepHorrorVoice(all, failed) : undefined)
    ?? all.find((x) => x.localService && !failed.includes(x.name))
    ?? all.find((x) => !failed.includes(x.name));
  if (voice) {
    if (await sayOnce(text, bcp, voice, my, delivery)) return { ok: true, fallback: EDGE_TTS_ENABLED || (voice.name !== preferred && !!preferred) };
    if (my !== token) return { ok: true, fallback: false };
    markFailed(voice.name);
    const backup = pickFallback(all, voice.name, failedVoices());
    if (backup && (await sayOnce(text, bcp, backup, my, delivery))) return { ok: true, fallback: true };
    if (backup) markFailed(backup.name);
  }
  if (my !== token) return { ok: true, fallback: false };
  // Last resort: let the browser choose any voice for this language.
  if (await sayOnce(text, bcp, undefined, my, delivery)) return { ok: true, fallback: true };
  if (my !== token) return { ok: true, fallback: false };
  return { ok: false, fallback: true };
}

/** The line being spoken now (queued lines wait for it). */
let current: Promise<unknown> = Promise.resolve();
/**
 * Say a line after the one being spoken has finished, instead of cutting it off (the Reveal's trap line,
 * the rematch outro). A later normal speak() still interrupts both.
 */
export function speakAfter(...args: Parameters<typeof speak>): Promise<SpeakResult> {
  const mine = token;
  // Skipped if anything else was said in the meantime (that line already took over).
  return current.catch(() => undefined).then(() => (token === mine ? speak(...args) : { ok: false, usedFallback: false }));
}

export function stopSpeaking() {
  token++;
  currentRequest?.abort();
  currentRequest = null;
  finishCurrent?.();
  finishCurrent = null;
  currentAudio?.pause();
  currentAudio = null;
  stopHostStaticBed();
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

/** `cjkLang`: which language reads the Chinese/Japanese characters in a host line (the card's word). */
export function speak(text: string, lang: Lang, voiceName?: string, muted?: boolean, cjkLang: "ja" | "zh" = "ja", delivery?: SpeakDelivery, isBluffOrTease?: boolean): Promise<SpeakResult> {
  const p = speakNow(text, lang, voiceName, muted, cjkLang, delivery, isBluffOrTease);
  current = p;
  return p;
}
async function speakNow(text: string, lang: Lang, voiceName?: string, muted?: boolean, cjkLang: "ja" | "zh" = "ja", delivery?: SpeakDelivery, isBluffOrTease?: boolean): Promise<SpeakResult> {
  if (typeof window === "undefined") return { ok: false, usedFallback: false };
  // Tests read what the host said (only under automation, where nothing is spoken out loud).
  if (navigator.webdriver && !muted) { const w = window as unknown as { __tandemSpoken?: string[] }; (w.__tandemSpoken ??= []).push(text); }
  const synth = window.speechSynthesis;
  const wasSpeaking = synth?.speaking || synth?.pending;
  stopSpeaking();
  if (muted) return { ok: false, usedFallback: false };
  const my = token;
  if (wasSpeaking) {
    await new Promise((r) => setTimeout(r, 150));
  }
  const rng = delivery?.rng ?? Math.random;
  if (delivery?.horror) startHostStaticBed();
  try {
    if (isBluffOrTease) {
      await playDeadAirStatic(0.35, delivery?.horror ? (rng() < 0.5 ? -0.8 : 0.8) : 0);
      if (my !== token) return { ok: true, usedFallback: false };
    }
    // Horror voice: frequent mid-line stutter / signal-drop glitch (including short lines and zh/ja).
    const trimmed = text.trim();
    if (delivery?.horror && trimmed.length >= 2 && rng() < 0.85) {
      const cutLen = trimmed.length <= 4 ? 1 : Math.max(2, Math.floor(trimmed.length * (0.24 + rng() * 0.16)));
      const cut = trimmed.slice(0, cutLen);
      const glitchPan = rng() < 0.5 ? -0.9 : 0.9;
      await Promise.race([sayIn(cut, lang, voiceName, my, delivery), new Promise((r) => setTimeout(r, 290))]);
      if (my !== token) return { ok: true, usedFallback: false };
      window.speechSynthesis?.cancel();
      finishCurrent?.();
      playHostGlitchPop(glitchPan);
      await playDeadAirStatic(0.14, glitchPan);
      if (my !== token) return { ok: true, usedFallback: false };
      // Second corrupted stutter echo at an even lower pitch & slower crawl
      if (trimmed.length >= 4 && rng() < 0.7) {
        const lowerDelivery: SpeakDelivery = { ...delivery, rng: () => 0 };
        await Promise.race([sayIn(cut, lang, voiceName, my, lowerDelivery), new Promise((r) => setTimeout(r, 240))]);
        if (my !== token) return { ok: true, usedFallback: false };
        window.speechSynthesis?.cancel();
        finishCurrent?.();
        playHostGlitchPop(-glitchPan);
        await new Promise((r) => setTimeout(r, 70));
        if (my !== token) return { ok: true, usedFallback: false };
      }
    }
    const hostIsCjk = lang === "zh" || lang === "ja";
    let ok = true, usedFallback = false;
    for (const run of hostIsCjk ? [{ text, cjk: false }] : splitScripts(text)) {
      // Characters inside a non-CJK host line are the card's word: read them in the language the card shows
      // (Japanese by default, Chinese for the Chinese form of the word).
      const runLang: Lang = run.cjk ? (/[぀-ヿ]/.test(run.text) ? "ja" : cjkLang) : lang;
      const runVoice = run.cjk ? undefined : voiceName;
      for (const chunk of splitSentences(run.text)) {
        if (my !== token) return { ok: true, usedFallback };
        let r = await sayIn(chunk, runLang, runVoice, my, delivery);
        // No voice for that language on this device: try the other one (most characters are shared).
        if (run.cjk && !r.ok && my === token) r = await sayIn(chunk, runLang === "ja" ? "zh" : "ja", undefined, my, delivery);
        if (!run.cjk) usedFallback ||= r.fallback;
        ok &&= r.ok;
      }
    }
    return { ok, usedFallback, voice: voiceName };
  } finally {
    if (delivery?.horror && my === token) stopHostStaticBed();
  }
}
