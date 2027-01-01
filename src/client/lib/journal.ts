/**
 * The Word Journal: every word this device has seen in a Reveal, kept on the device (localStorage) so guests and the
 * standalone game have it too. Safe when storage is blocked or full (the journal is just empty then).
 */
import type { Relation, Word } from "./words";

export const JOURNAL_KEY = "tandem-journal";
/** Older entries beyond this are dropped (the oldest seen first). */
export const JOURNAL_MAX = 400;
export type JournalEntry = {
  id: number; form: string; zhForm: string; reading: string; pinyin: string; ja: string; zh: string; relation: Relation;
  fact: string; clues?: [string, string] | undefined; seenAt: number; count: number;
};
type Store = Pick<Storage, "getItem" | "setItem">;
const device = (): Store | null => { try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; } };

export function loadJournal(storage: Store | null = device()): JournalEntry[] {
  if (!storage) return [];
  try {
    const list = JSON.parse(storage.getItem(JOURNAL_KEY) ?? "[]") as unknown;
    return Array.isArray(list) ? (list.filter((e) => e && typeof e === "object" && typeof (e as JournalEntry).form === "string") as JournalEntry[]) : [];
  } catch { return []; }
}

/** Remember a word (once; a repeat moves it to the top and counts it). */
export function recordJournal(w: Word, storage: Store | null = device(), now = Date.now()): void {
  if (!storage || !w?.form) return;
  try {
    const list = loadJournal(storage);
    const key = `${w.form}|${w.zhForm}`;
    const prev = list.find((e) => `${e.form}|${e.zhForm}` === key);
    const entry: JournalEntry = {
      id: w.id, form: w.form, zhForm: w.zhForm, reading: w.reading, pinyin: w.pinyin, ja: w.ja, zh: w.zh, relation: w.relation,
      fact: w.facts?.[0] ?? "", clues: w.clues, seenAt: now, count: (prev?.count ?? 0) + 1,
    };
    const next = [entry, ...list.filter((e) => e !== prev)].slice(0, JOURNAL_MAX);
    storage.setItem(JOURNAL_KEY, JSON.stringify(next));
  } catch { /* storage blocked or full: the game goes on */ }
}

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Search (characters, readings, meanings; accents ignored) and filter by relation. */
export function filterJournal(list: JournalEntry[], { q = "", relation = "all" }: { q?: string; relation?: Relation | "all" }): JournalEntry[] {
  const needle = fold(q.trim());
  return list.filter((e) => (relation === "all" || e.relation === relation)
    && (!needle || [e.form, e.zhForm, e.reading, e.pinyin, e.ja, e.zh].some((f) => fold(f ?? "").includes(needle))));
}
