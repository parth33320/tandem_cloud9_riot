import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Icon, type IconName } from "@/components/kit/icons";
import { KitButton, Sheet } from "@/components/kit/controls";
import { useSettings } from "@/lib/settings";
import { wordOf, type RoomState } from "@/lib/room";
import { RELATION_LABEL } from "@/lib/words";
import { generateContextSentence, generateLanguageMnemonic, type AiResult } from "@/lib/ai";

const REL_ICON: Record<string, IconName> = { true: "link", false: "eliminate", partial: "swap" };

/** The top of the single card: the word and its reading, or on Reveal the two meanings side by side. */
export function CardTop({ state, meId, meName, aiRound = 0 }: { state: RoomState; meId: string; meName: string; aiRound?: number }) {
  const w = wordOf(state);
  const { s } = useSettings();
  const reveal = state.phase === "reveal";
  const me = state.players.find((p) => p.id === meId);
  const dir = me?.dir ?? s.dir;
  const showZh = (state.view ?? (dir === "ja2zh" ? "zh" : "ja")) === "zh";
  const [sentenceOut, setSentenceOut] = useState<AiResult<string> | null>(null);
  const [mnemonicOut, setMnemonicOut] = useState<AiResult<string> | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const fact = w.facts[0] ?? "";

  useEffect(() => { setSentenceOut(null); setMnemonicOut(null); setAiBusy(false); setNoteOpen(false); }, [state.round]);

  const handleContext = async () => {
    setAiBusy(true);
    try {
      const res = await generateContextSentence(
        showZh ? w.zhForm : w.form, showZh ? w.pinyin : w.reading, showZh ? w.zh : w.ja, showZh ? w.ja : w.zh,
        showZh ? "Chinese" : "Japanese", s.forceCloud,
      );
      setSentenceOut(res);
    } catch (err) {
      console.error("AI sentence failed:", err);
      toast.error("The AI hint is not available right now.");
    } finally { setAiBusy(false); }
  };

  // The AI Hint is a paid clue; show its sentence once it has been taken.
  const aiPaid = !reveal && (aiRound === state.round || !!me?.hints?.includes("ai"));
  const aiAsked = useRef(0);
  useEffect(() => {
    if (aiPaid && aiAsked.current !== state.round) { aiAsked.current = state.round; void handleContext(); }
  }, [aiPaid, state.round]);

  const handleMnemonic = async () => {
    setAiBusy(true);
    try { setMnemonicOut(await generateLanguageMnemonic(w.form, w.reading, w.pinyin, w.ja, w.zh, w.relation, fact, s.forceCloud)); }
    catch (err) { console.error("AI memory trick failed:", err); toast.error("The memory trick is not available right now."); }
    finally { setAiBusy(false); }
  };

  const total = state.total ?? 10;
  const finalCard = state.round >= total;

  if (!reveal) {
    const text = showZh ? w.zhForm : w.form;
    return (
      <div className="tbl-word">
        <div className="tbl-word-main">
          <span lang={showZh ? "zh-Hans" : "ja"} className={`tbl-word-text ${showZh ? "f-zh" : "f-ja"}`} style={{ fontSize: text.length > 3 ? "2.1rem" : "2.9rem" }}>{text}</span>
          {dir !== "en" && <span className="tbl-reading">{showZh ? w.pinyin : w.reading}</span>}
          {dir === "en" && w.zhForm !== w.form && (
            <span className="tbl-reading">{showZh ? "JP" : "ZH"} <b lang={showZh ? "ja" : "zh-Hans"} className={showZh ? "f-ja" : "f-zh"}>{showZh ? w.form : w.zhForm}</b></span>
          )}
        </div>
        {state.fillBlankPrompt && <p className="tbl-prompt">{state.fillBlankPrompt}</p>}
        {(aiPaid || sentenceOut) && (
          <div className="tbl-ai" role="status">
            {!sentenceOut ? <span className="tbl-ai-wait"><Icon name="ai" size={16} /> Writing your hint</span> : <span lang={showZh ? "zh-Hans" : "ja"} className={showZh ? "f-zh" : "f-ja"}>{sentenceOut.data}</span>}
          </div>
        )}
        {finalCard && <span className="tbl-final"><Icon name="crown" size={16} /> x2</span>}
      </div>
    );
  }

  // Reveal: JP and ZH side by side. A true friend shares one meaning, shown once.
  const shared = w.relation === "true";
  const sameForm = w.form === w.zhForm;
  return (
    <div className="tbl-reveal">
      <div className="tbl-rel"><Icon name={REL_ICON[w.relation] ?? "swap"} size={18} /><b>{RELATION_LABEL[w.relation]}</b>{w.by && <span className="tbl-by">by @{w.by}</span>}{finalCard && <span className="tbl-final"><Icon name="crown" size={16} /> x2</span>}</div>
      {shared ? (
        <div className="tbl-mean-one">
          <div className="tbl-forms">
            <span lang="ja" className="tbl-form f-ja">{w.form}</span>
            {!sameForm && <><Icon name="versus" size={18} /><span lang="zh-Hans" className="tbl-form f-zh">{w.zhForm}</span></>}
          </div>
          <span className="tbl-reading">{w.reading}{!sameForm || w.pinyin !== w.reading ? ` / ${w.pinyin}` : ""}</span>
          <b className="tbl-meaning">{w.ja}</b>
        </div>
      ) : (
        <div className="tbl-mean-two">
          <div className="tbl-col">
            <span className="tbl-lang">JP</span>
            <span lang="ja" className="tbl-form f-ja">{w.form}</span>
            <span className="tbl-reading">{w.reading}</span>
            <b className="tbl-meaning" lang="en">{w.ja}</b>
          </div>
          <div className="tbl-col">
            <span className="tbl-lang">ZH</span>
            <span lang="zh-Hans" className="tbl-form f-zh">{w.zhForm}</span>
            <span className="tbl-reading">{w.pinyin}</span>
            <b className="tbl-meaning" lang="en">{w.zh}</b>
          </div>
        </div>
      )}
      <button type="button" className="tbl-note" onClick={() => setNoteOpen(true)} aria-label="Open the full note">
        <span>{fact}</span>
      </button>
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
