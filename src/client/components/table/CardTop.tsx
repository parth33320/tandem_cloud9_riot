import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Icon, type IconName } from "@/components/kit/icons";
import { KitButton, Sheet, KitTipAnchor } from "@/components/kit/controls";
import { useSettings } from "@/lib/settings";
import { wordOf, type RoomState } from "@/lib/room";
import { RELATION_LABEL, WORDS, type Word } from "@/lib/words";
import { generateLanguageMnemonic, type AiResult } from "@/lib/ai";
import { useGlyphs } from "@/lib/glyphs";
import { recordJournal } from "@/lib/journal";
import { ObserveWriting } from "./ObserveWriting";

const REL_ICON: Record<string, IconName> = { true: "link", false: "eliminate", partial: "swap" };

/**
 * The paid Hint: a sentence with the meaning blanked out, read from the word pool (no network, no quota).
 * clues[0] hints the Japanese meaning, clues[1] the Chinese one. A community word has no sentences,
 * so it gets the first letter and length of the meaning instead.
 */
export function hintFor(w: Word, showZh: boolean): string {
  const built = w.clues ?? WORDS.find((x) => x.id === w.id && x.form === w.form)?.clues;
  if (built) return showZh ? built[1] : built[0];
  const m = (showZh ? w.zh : w.ja).split(/[/,;]/)[0]!.trim();
  return m ? `Starts with "${m[0]!.toUpperCase()}", ${m.length} letters` : "";
}

/** The top of the single card: the word and its reading, or on Reveal the two meanings side by side. */
export function CardTop({ state, meId, meName, aiRound = 0 }: { state: RoomState; meId: string; meName: string; aiRound?: number }) {
  const w = wordOf(state);
  const { s } = useSettings();
  const reveal = state.phase === "reveal";
  const me = state.players.find((p) => p.id === meId);
  const dir = me?.dir ?? s.dir;
  const showZh = (state.view ?? (dir === "ja2zh" ? "zh" : "ja")) === "zh";
  const [mnemonicOut, setMnemonicOut] = useState<AiResult<string> | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const fact = w.facts[0] ?? "";

  useEffect(() => { setMnemonicOut(null); setAiBusy(false); setNoteOpen(false); }, [state.round]);
  // Every word seen in a Reveal goes into this device's Word Journal (menu > Journal).
  useEffect(() => { if (reveal && w.form) recordJournal(w); }, [reveal, w.id, w.form]);
  // Observe: bought in the question (never on a Recall card), free in the Reveal. Calm = No flash or reduce motion.
  const isRecall = (state.recallIndices ?? []).includes((state.round ?? 0) - 1);
  const observeOn = !reveal && !isRecall && !!me?.hints?.includes("observe");
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const calm = s.noFlash || reduced;
  const glyphText = reveal ? (showZh ? (w.zhForm || w.form) : w.form) : (showZh ? w.zhForm : w.form);
  const glyphs = useGlyphs(glyphText, observeOn || reveal);

  // The Hint is a paid clue; show its sentence once it has been taken.
  const aiPaid = !reveal && (aiRound === state.round || !!me?.hints?.includes("ai"));

  const handleMnemonic = async () => {
    setAiBusy(true);
    try { setMnemonicOut(await generateLanguageMnemonic(w.form, w.reading, w.pinyin, w.ja, w.zh, w.relation, fact, s.forceCloud)); }
    catch (err) { console.error("AI memory trick failed:", err); toast.error("The memory trick is not available right now."); }
    finally { setAiBusy(false); }
  };

  const total = state.total ?? 10;
  const finalCard = state.round >= total;

  // Reverse Recall: only the English sentence; the word itself is what the player must pick.
  if (!reveal && state.recallKind === "cjkChoice") {
    return (
      <div className="tbl-word is-reverse" data-testid="reverse-recall">
        <div className="tbl-qcard has-prose" data-testid="question-card">
          <span className="tbl-lang">Which word fits?</span>
          <p className="tbl-prompt is-main" lang="en">{state.fillBlankPrompt}</p>
          {finalCard && <span className="tbl-final"><Icon name="crown" size={16} /> x2</span>}
        </div>
      </div>
    );
  }
  if (!reveal) {
    const text = showZh ? w.zhForm : w.form;
    const hasProse = Boolean(state.fillBlankPrompt || aiPaid);
    const wordSize =
      text.length >= 4 ? "1.18rem" :
      text.length === 3 ? "1.48rem" :
      text.length === 2 ? "2.0rem" : "2.4rem";
    return (
      <div className={`tbl-word ${observeOn ? "has-observe" : ""}`}>
        <div className={`tbl-qcard ${hasProse ? "has-prose" : ""}`} data-testid="question-card">
          <div className="tbl-word-main">
            <span lang={showZh ? "zh-Hans" : "ja"} className={`tbl-word-text ${showZh ? "f-zh" : "f-ja"}`} style={{ fontSize: wordSize }}>{text}</span>
            {dir !== "en" && <span className="tbl-reading">{showZh ? w.pinyin : w.reading}</span>}
            {dir === "en" && w.zhForm !== w.form && (
              <span className="tbl-reading">{showZh ? "JP" : "ZH"} <b lang={showZh ? "ja" : "zh-Hans"} className={showZh ? "f-ja" : "f-zh"}>{showZh ? w.form : w.zhForm}</b></span>
            )}
          </div>
          {state.fillBlankPrompt && <p className="tbl-prompt">{state.fillBlankPrompt}</p>}
          {aiPaid && (
            <div className="tbl-ai" role="status" data-testid="hint-text">
              <span lang="en">{hintFor(w, showZh)}</span>
            </div>
          )}
          {finalCard && <span className="tbl-final"><Icon name="crown" size={16} /> x2</span>}
        </div>
        {observeOn && <ObserveWriting word={text} glyphs={glyphs} calm={calm} className="is-question" variant="question" />}
      </div>
    );
  }

  // Reveal: show the CJK word once, then the JP and ZH meanings (shared once for true friends, side by side otherwise).
  const shared = w.relation === "true";
  const headForm = showZh ? (w.zhForm || w.form) : w.form;
  return (
    <div className="tbl-reveal">
      <div className="tbl-rel"><Icon name={REL_ICON[w.relation] ?? "swap"} size={18} /><b>{RELATION_LABEL[w.relation]}</b>{w.by && <span className="tbl-by">by @{w.by}</span>}{finalCard && <span className="tbl-final"><Icon name="crown" size={16} /> x2</span>}</div>
      {shared ? (
        <div className="tbl-mean-one">
          <div className="tbl-forms">
            <span lang={showZh ? "zh-Hans" : "ja"} className={`tbl-form ${showZh ? "f-zh" : "f-ja"}`}>{headForm}</span>
          </div>
          <span className="tbl-reading">{w.reading}{w.pinyin !== w.reading ? ` / ${w.pinyin}` : ""}</span>
          <b className="tbl-meaning">{w.ja}</b>
        </div>
      ) : (
        <>
          <div className="tbl-forms">
            <span lang={showZh ? "zh-Hans" : "ja"} className={`tbl-form ${showZh ? "f-zh" : "f-ja"}`}>{headForm}</span>
          </div>
          <div className="tbl-mean-two">
            <div className="tbl-col">
              <span className="tbl-lang">JP</span>
              <span className="tbl-reading">{w.reading}</span>
              <b className="tbl-meaning" lang="en">{w.ja}</b>
            </div>
            <div className="tbl-col">
              <span className="tbl-lang">ZH</span>
              <span className="tbl-reading">{w.pinyin}</span>
              <b className="tbl-meaning" lang="en">{w.zh}</b>
            </div>
          </div>
        </>
      )}
      {/* Free in the Reveal: how the word is written. The full note (fun fact) opens from the Note button and lives in the Journal. */}
      <div className="tbl-reveal-tools">
        <ObserveWriting word={headForm} glyphs={glyphs} calm={calm} className="is-reveal" variant="reveal" />
        <KitTipAnchor
          className="tbl-note-tooltip"
          text={fact || "No fact available for this word."}
        >
          <KitButton testId="note-btn" icon="note" name="Note" description="The story behind this word" size={44} onClick={() => setNoteOpen(true)} />
        </KitTipAnchor>
      </div>
      <Sheet open={noteOpen} onClose={() => setNoteOpen(false)} title="Note">
        <p className="tbl-note-full">{fact}</p>
        {mnemonicOut ? (
          <p className="tbl-note-full"><b>{mnemonicOut.data}</b></p>
        ) : (
          <KitButton variant="plank" icon="ai" name="Memory trick" waiting={aiBusy} onClick={() => void handleMnemonic()}>Memory trick</KitButton>
        )}
        <p className="tbl-small">For {meName}</p>
      </Sheet>
    </div>
  );
}
