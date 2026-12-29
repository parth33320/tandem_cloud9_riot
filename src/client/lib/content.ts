// Round content built from the word pool (src/data/wordPool.js).
// The Devvit server (src/server) imports this same file, so client and server always deal the same cards.
import { WORDS, hash, type Word } from "./words";
// The server also needs these (seeding the words table, dealing community words, validating new words).
export { WORDS, WORD_ROWS, fromRow, validateWord } from "./words";

export type OptionSet = { options: string[]; correct: number; drop: number[] };
/** Top-level options = Japanese meaning (Chinese speakers guessing Japanese, and English mode).
 *  `zh` = Chinese meaning (Japanese speakers guessing Chinese). */
export type RoundContent = OptionSet & { word: Word; zh: OptionSet };
export type Direction = "zh2ja" | "ja2zh" | "en";

/** The option set a player sees for their chosen direction. */
export const setFor = (c: Pick<RoundContent, "options" | "correct" | "drop" | "zh">, dir: Direction): OptionSet =>
  dir === "ja2zh" ? c.zh : { options: c.options, correct: c.correct, drop: c.drop };

function pickDrop(correct: number, n: number) {
  const wrong = [0, 1, 2, 3].filter((i) => i !== correct);
  const keep = wrong[n % 3]!;
  return wrong.filter((i) => i !== keep);
}

/** Four English choices. For false/half friends, one wrong choice is always the other language's meaning (the trap). */
export function optionSet(answer: string, trap: string | null, pool: string[], n: number, salt: string): OptionSet {
  const norm = (x: string) => x.trim().toLowerCase();
  const picks: string[] = [];
  if (trap && norm(trap) !== norm(answer)) picks.push(trap);
  let k = hash(`${n}-${salt}-d`);
  for (let tries = 0; picks.length < 3 && tries < 500; tries++) {
    const o = pool[k % pool.length]!;
    if (norm(o) !== norm(answer) && !picks.some((p) => norm(p) === norm(o))) picks.push(o);
    k = (Math.imul(k, 31) + 7) >>> 0;
  }
  const correct = hash(`${n}-${salt}-c`) % 4;
  const options = [...picks];
  options.splice(correct, 0, answer);
  return { options, correct, drop: pickDrop(correct, hash(`${n}-${salt}-e`)) };
}

/** One card from the pool (built-in words by default), skipping word ids already dealt this game (`avoid`). */
export function dealRound(n: number, avoid: number[] = [], pool: Word[] = WORDS): RoundContent {
  let idx = n % pool.length;
  for (let t = 0; t < pool.length && avoid.includes(pool[idx]!.id); t++) idx = (idx + 1) % pool.length;
  return dealWord(pool[idx]!, pool, n);
}

/** The card for one chosen word; wrong choices come from the other words in `pool`. */
export function dealWord(w: Word, pool: Word[], n: number): RoundContent {
  const others = pool.filter((x) => x.id !== w.id);
  const trapJa = w.relation === "true" ? null : w.zh;
  const trapZh = w.relation === "true" ? null : w.ja;
  const ja = optionSet(w.ja, trapJa, others.map((x) => x.ja), n, "ja");
  const zh = optionSet(w.zh, trapZh, others.map((x) => x.zh), n, "zh");
  return { word: { ...w, kind: "falseFriend" }, ...ja, zh };
}

/**
 * Reverse Recall (recallKind "cjkChoice"): an English sentence with the meaning blanked out is the prompt, and the
 * four choices are CJK words in the language being guessed (Japanese forms in the top-level set, Chinese forms in
 * `zh`). No English on the buttons: the player has to recognise the characters. The target is a word already seen
 * earlier in this game, and only one with real clue sentences (never a placeholder).
 */
export type ReverseRecall = RoundContent & { recallKind: "cjkChoice"; prompt: string; zh: OptionSet & { prompt: string } };
const CJK = /^[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff々〆ヶー]+$/;
/** A clue sentence that really blanks the word out (and is not a placeholder like "the target word"). */
export function realClue(s: string | undefined | null): s is string {
  return !!s && s.includes("_____") && !/the target (word|meaning)/i.test(s) && s.replace("_____", "").trim().length > 8;
}
/** Words that can be a Reverse Recall: seen earlier, with real clues in both languages and pure CJK forms. */
export function reverseEligible(seen: Word[]): Word[] {
  return seen.filter((w) => realClue(w.clues?.[0]) && realClue(w.clues?.[1]) && CJK.test(w.form) && CJK.test(w.zhForm || w.form));
}
function cjkOptions(answer: string, form: (w: Word) => string, prefer: Word[], rest: Word[], n: number, salt: string): OptionSet {
  const picks: string[] = [];
  const take = (list: Word[]) => {
    for (const w of list) {
      if (picks.length >= 3) return;
      const f = form(w);
      if (f && f !== answer && CJK.test(f) && !picks.includes(f)) picks.push(f);
    }
  };
  take(prefer);
  // the rest of the deck, in a seeded order, so every card has four distinct choices in the same script
  const k = hash(`${n}-${salt}-r`);
  take(rest.map((w, i) => ({ w, o: (Math.imul(i + 1, 2654435761) ^ k) >>> 0 })).sort((a, b) => a.o - b.o).map((x) => x.w));
  const correct = hash(`${n}-${salt}-c`) % 4;
  const options = [...picks];
  options.splice(correct, 0, answer);
  return { options, correct, drop: pickDrop(correct, hash(`${n}-${salt}-e`)) };
}
/** The Reverse Recall card for `target` (seen earlier). Distractors prefer other words seen this game, then the deck. */
export function dealReverseRecall(target: Word, seenOthers: Word[], pool: Word[], n: number): ReverseRecall {
  const others = seenOthers.filter((w) => w.id !== target.id);
  const rest = pool.filter((w) => w.id !== target.id && !others.some((o) => o.id === w.id));
  const ja = cjkOptions(target.form, (w) => w.form, others, rest, n, "rja");
  const zhForm = (w: Word) => w.zhForm || w.form;
  const zh = cjkOptions(zhForm(target), zhForm, others, rest, n, "rzh");
  return {
    word: { ...target, kind: "falseFriend" }, ...ja, recallKind: "cjkChoice",
    prompt: target.clues![0], zh: { ...zh, prompt: target.clues![1] },
  };
}

/** "Of the 10 words you saw, 3 meant the same in Chinese and Japanese, 1 was a half friend and 6 were false friends." */
export function similaritySentence(m: { total: number; same: number; partial: number; different: number }) {
  const kind = (n: number, one: string, many: string) => (n === 1 ? `1 was ${one}` : `${n} were ${many}`);
  return `Of the ${m.total} word${m.total === 1 ? "" : "s"} you saw, ${m.same} meant the same in Chinese and Japanese, `
    + `${kind(m.partial, "a half friend", "half friends")} and ${kind(m.different, "a false friend", "false friends")}.`;
}

/** Share of the words seen that are true friends (same meaning in both languages). */
export function similarity(seen: { relation: string }[]) {
  const counts = { true: 0, partial: 0, false: 0 } as Record<string, number>;
  for (const w of seen) counts[w.relation] = (counts[w.relation] ?? 0) + 1;
  const same = counts["true"] ?? 0;
  return { total: seen.length, same, partial: counts["partial"] ?? 0, different: counts["false"] ?? 0, pct: seen.length ? Math.round((same / seen.length) * 100) : 0 };
}
