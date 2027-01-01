import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { ObserveWriting } from "@/components/table/ObserveWriting";
import { useGlyphs } from "@/lib/glyphs";
import { filterJournal, loadJournal, type JournalEntry } from "@/lib/journal";
import { useSettings } from "@/lib/settings";
import { RELATION_LABEL, type Relation } from "@/lib/words";

export const Route = createFileRoute("/journal")({
  head: () => ({ meta: [{ title: "Word Journal — Tandem" }] }),
  component: Journal,
});

const FILTERS: Array<{ id: Relation | "all"; label: string }> = [
  { id: "all", label: "All" }, { id: "false", label: "False friends" }, { id: "partial", label: "Half friends" }, { id: "true", label: "True friends" },
];

/** Every word this device has seen, with both meanings, readings, the full note, the hint sentences and how it is written. */
function Journal() {
  const [all] = useState(() => loadJournal());
  const [q, setQ] = useState("");
  const [relation, setRelation] = useState<Relation | "all">("all");
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => filterJournal(all, { q, relation }), [all, q, relation]);
  return (
    <PageShell title="Word Journal" subtitle="Every word you have seen at the table, with both meanings, the story behind it and how it is written.">
      <div className="journal-bar" role="search">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 手紙, letter, tegami…" aria-label="Search the journal" className="journal-search" />
        <div className="journal-filters" role="group" aria-label="Show">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={relation === f.id} className={`journal-filter ${relation === f.id ? "is-on" : ""}`} onClick={() => setRelation(f.id)}>{f.label}</button>
          ))}
        </div>
      </div>
      {!all.length ? (
        <p className="journal-empty" data-testid="journal-empty">No words yet. Every word you see in a Reveal shows up here.</p>
      ) : !list.length ? (
        <p className="journal-empty">No words match.</p>
      ) : (
        <ol className="journal-list" data-testid="journal-list">
          {list.map((e) => {
            const key = `${e.form}|${e.zhForm}`;
            return <Entry key={key} e={e} open={open === key} onToggle={() => setOpen(open === key ? null : key)} />;
          })}
        </ol>
      )}
    </PageShell>
  );
}

function Entry({ e, open, onToggle }: { e: JournalEntry; open: boolean; onToggle: () => void }) {
  const { s } = useSettings();
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const glyphs = useGlyphs(e.form, open);
  return (
    <li className="journal-entry" data-testid="journal-entry">
      <button type="button" className="journal-head" aria-expanded={open} onClick={onToggle}>
        <span className="journal-form" lang="ja">{e.form}{e.zhForm && e.zhForm !== e.form ? <span className="journal-zh" lang="zh-Hans"> / {e.zhForm}</span> : null}</span>
        <span className="journal-tag" data-relation={e.relation}>{RELATION_LABEL[e.relation]}</span>
        <span className="journal-short">{e.ja}</span>
      </button>
      {open && (
        <div className="journal-body" data-testid="journal-body">
          <div className="journal-means">
            <p><b>JP</b> <span className="tbl-reading">{e.reading}</span> — {e.ja}</p>
            <p><b>ZH</b> <span className="tbl-reading">{e.pinyin}</span> — {e.zh}</p>
          </div>
          {e.fact && <p className="journal-fact">{e.fact}</p>}
          {e.clues && (
            <ul className="journal-clues" aria-label="Hint sentences">
              <li><b>JP</b> {e.clues[0]}</li>
              <li><b>ZH</b> {e.clues[1]}</li>
            </ul>
          )}
          <ObserveWriting word={e.form} glyphs={glyphs} calm={s.noFlash || reduced} className="is-journal" />
          <p className="journal-seen">Seen {e.count} {e.count === 1 ? "time" : "times"}</p>
        </div>
      )}
    </li>
  );
}
