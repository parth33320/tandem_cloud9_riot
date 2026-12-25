import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { HowToPlay } from "@/components/HowToPlay";
import { SettingsSheet } from "@/components/SettingsSheet";
import { Spinner } from "@/components/Spinner";
import { useAuth } from "@/lib/auth";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { HandPointer } from "@/components/HandPointer";
import { Cinematic, RevealFlare } from "@/components/Cinematic";
import { PageCard } from "@/components/PageCard";
import { Deck } from "@/components/Deck";
import { LINES, speak } from "@/lib/host";
import { useSettings } from "@/lib/settings";
import { createRoom, useRoom, wordOf, TOTAL_ROUNDS, type RoomState } from "@/lib/room";
import type { Word } from "@/lib/words";
import { playCorrect, playSwoosh, playTick, playWrong, setSfxMuted } from "@/utils/soundEffects.js";
import { RELATION_LABEL, personalFact } from "@/lib/words";
import { similarity, similaritySentence, type Direction } from "@/lib/content";
import { SiteNav } from "@/components/PageShell";
import { MASTER_AFTER } from "@/lib/api";
import { HINT_COST, HINT_LABEL, HINT_ORDER, eliminated, pointsFor, type HintKind } from "@/lib/hints";
import { generateContextSentence, generateLanguageMnemonic, type AiResult } from "@/lib/ai";
import table from "@/assets/table-felt.jpg";

export const Route = createFileRoute("/room/$code")({
  head: ({ params }) => ({
    meta: [
      { title: `Room ${params.code} — Tandem` },
      { name: "description", content: "A live Tandem table: answer together, hear your personal host, and see who wins." },
      { property: "og:title", content: `Room ${params.code} — Tandem` },
      { property: "og:description", content: "Join this live Chinese × Japanese word duel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RoomPage,
});

const LETTERS = ["A", "B", "C", "D"];

/** Small "(left)" tag for a player who closed their tab or lost connection. */
function Left({ p }: { p: { online?: boolean } }) {
  return p.online === false ? <span className="ml-1 text-xs italic opacity-80">(left)</span> : null;
}

/** Remembers this browser's seat (player id + name) per room, so a refresh or reopened tab gets the same seat back. */
function useSeat(code: string, liveName: string) {
  const key = `tandem-seat-${code.toUpperCase()}`;
  const [saved] = useState(() => {
    let s: { id?: string; name?: string } = {};
    try { s = JSON.parse(localStorage.getItem(key) || "{}"); } catch {}
    return { id: s.id || `u-${Math.random().toString(36).slice(2, 10)}`, name: s.name || "" };
  });
  const name = liveName || saved.name;
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify({ id: saved.id, name })); } catch {}
  }, [key, saved.id, name]);
  return { id: saved.id, name };
}

function RoomPage() {
  const { code } = Route.useParams();
  const { s, set } = useSettings();
  const seat = useSeat(code, s.name);
  const name = seat.name || "Guest";
  const me = useMemo(() => ({ id: seat.id, name, dir: s.dir, role: "player" as const, score: 0, choice: null }), [name, seat.id, s.dir]);
  const { state, start, next, hostDone, choose, sendChat, takeHint } = useRoom(code, me);
  const meP = state.players.find((p) => p.id === me.id);
  const isSpectator = meP?.role === "spectator";
  useHostVoice(state, me.id, name, hostDone);
  useSoundEffects(state, me.id);

  return (
    <main className="no-cursor relative min-h-screen overflow-hidden">
      <HandPointer />
      <CineLayer state={state} meId={me.id} />
      <img src={table} alt="" className="camera-push absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-transparent to-background/80" />

      {/* The game is over: show the site menu again. During a game it stays hidden so nobody leaves by accident. */}
      {state.phase === "final" ? <SiteNav /> : (
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
        <Link to="/" className="font-display text-2xl font-bold gold-text">Tandem</Link>
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs sm:gap-3 sm:text-sm">
          <span className="rounded-full bg-success px-3 py-1.5 text-background">● Live room</span>
          <span className="glass rounded-full px-3 py-1.5 tracking-widest sm:px-4">ROOM {code}</span>
          {state.practice && <span className="rounded-full bg-primary/20 px-3 py-1.5 text-primary">🎴 Practice: your trap words</span>}
          {isSpectator && <span className="rounded-full bg-accent px-3 py-1.5 text-accent-foreground">Watching</span>}
          <RulesButton />
          <button onClick={() => set({ muted: !s.muted })} className="glass rounded-full px-3 py-1.5" aria-label={s.muted ? "Turn sound on" : "Turn sound off"}>{s.muted ? "🔇" : "🔊"}</button>
          <SettingsSheet />
        </div>
      </header>
      )}

      <div className="relative z-10">
        {state.phase === "connecting" && <Notice title="Waking up the game server…" body="Free servers can take up to a minute to wake up." spinner />}
        {state.phase === "missing" && <Notice title="Room not found" body="Check the code with your friend, or create a new room." link />}
        {state.phase === "waiting" && <Waiting state={state} onStart={start} isCreator={state.creatorId === me.id} />}
        {(state.phase === "question" || state.phase === "reveal") &&
          (isSpectator
            ? <SpectatorView state={state} meName={name} onChat={sendChat} />
            : <PlayerView state={state} meId={me.id} meName={name} onChoose={choose} onHint={takeHint} />)}
        {state.phase === "reveal" && <NextBar state={state} meId={me.id} onNext={next} />}
        {state.phase !== "final" && !isSpectator && <PlayerChat chat={state.chat} onSend={sendChat} />}
        {state.phase === "final" && <Final state={state} meId={me.id} />}
      </div>
    </main>
  );
}

function useHostVoice(state: RoomState, meId: string, name: string, hostDone: (round: number) => void) {
  const { s } = useSettings();
  const L = LINES[s.lang];
  const say = (t: string) => speak(t, s.lang, s.voice, s.muted);
  const meP = state.players.find((p) => p.id === meId);
  const prevRole = useRef<string | undefined>(undefined);
  const warned = useRef<string>("");

  useEffect(() => {
    if (!meP) return;
    if (prevRole.current === "spectator" && meP.role === "player") say(L.promoted);
    if (prevRole.current === undefined && meP.role === "spectator") say(L.spectate);
    prevRole.current = meP.role;
  }, [meP?.role]);

  useEffect(() => {
    if (state.phase === "question" && meP?.role === "player" && state.options.length === 4) {
      const w = wordOf(state);
      const round = state.round;
      // The countdown only starts once this host has finished reading (the server caps the wait).
      say(`${L.round(round)} ${L.question(s.dir === "ja2zh" ? w.zhForm : w.form, state.options)}`).finally(() => hostDone(round));
    } else if (state.phase === "question") {
      hostDone(state.round);
    }
    if (state.phase === "reveal" && meP?.role === "player") {
      const verdict = meP.choice === null ? L.timeUp : meP.choice === state.correct ? L.correct : L.wrong;
      say(`${verdict} ${L.answer(state.options[state.correct] ?? "")}`);
    }
    if (state.phase === "final") {
      const top = Math.max(...state.players.map((p) => p.score));
      say(meP && meP.score === top && top > 0 ? L.won(name) : L.lost(name));
    }
  }, [state.phase, state.round]);

  const usedKey = (meP?.hints ?? []).join(",");
  const spokenHints = useRef<string>("");
  useEffect(() => {
    if (state.phase !== "question") return;
    const list = meP?.hints ?? [];
    const last = list[list.length - 1];
    const key = `${state.round}-${list.length}`;
    if (!last || spokenHints.current === key) return;
    spokenHints.current = key;
    const w = wordOf(state);
    if (last === "eliminate") say(L.hintEliminate);
    if (last === "example") say(`${L.hintExample} ${w.example}`);
    if (last === "category") say(L.hintCategory(w.category));
  }, [usedKey, state.round]);

  useEffect(() => {
    if (state.phase !== "question" || meP?.role !== "player" || !state.deadline) return;
    const id = setInterval(() => {
      const left = Math.ceil((state.deadline - Date.now()) / 1000);
      const key = `${state.round}-${left}`;
      if ((left === 10 || left === 3) && warned.current !== key && meP.choice === null) {
        warned.current = key;
        say(left === 10 ? L.tenLeft : L.threeLeft);
      }
    }, 200);
    return () => clearInterval(id);
  }, [state.phase, state.round, state.deadline, meP?.choice, meP?.role]);
}

function CineLayer({ state, meId }: { state: RoomState; meId: string }) {
  const left = useSecondsLeft(state.deadline);
  const meP = state.players.find((p) => p.id === meId);
  const tension = state.phase === "question" && !!state.deadline && left > 0 && left <= 5;
  const reveal = state.phase === "reveal";
  const good = reveal && meP?.role === "player" ? meP.choice === (meP.dir === "ja2zh" ? (state.zh?.correct ?? -1) : state.correct) : null;
  return (
    <>
      <Cinematic tension={tension} />
      <RevealFlare show={reveal} good={good} />
    </>
  );
}

function useSecondsLeft(deadline: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(id); }, []);
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

function PlayerChat({ chat, onSend }: { chat: RoomState["chat"]; onSend: (t: string) => void }) {
  const [open, setOpen] = useState(true);
  const [msg, setMsg] = useState("");
  const list = chat.filter((c) => c.channel !== "spectators");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [list.length, open]);
  return (
    <aside className="glass fixed bottom-4 left-4 z-30 w-[min(20rem,calc(100vw-2rem))] rounded-2xl">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-4 py-3 text-left">
        <span className="font-bold">Table chat</span>
        <span className="text-xs text-muted-foreground">{open ? "Hide" : `Show (${list.length})`}</span>
      </button>
      {open && (
        <div className="px-4 pb-4">
          <div className="h-40 space-y-1.5 overflow-y-auto text-sm">
            {list.length === 0 && <p className="text-muted-foreground">Say hi to the other players.</p>}
            {list.map((c) => <p key={c.id}><b className="text-primary">{c.name}:</b> {c.text}</p>)}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (msg.trim()) { onSend(msg.trim()); setMsg(""); } }} className="mt-2 flex gap-2">
            <input value={msg} maxLength={300} onChange={(e) => setMsg(e.target.value)} placeholder="Message players…" className="min-w-0 flex-1 rounded-lg border border-input bg-background/60 px-3 py-2 text-sm" />
            <button className="rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground">Send</button>
          </form>
        </div>
      )}
    </aside>
  );
}

function Waiting({ state, onStart, isCreator }: { state: RoomState; onStart: () => void; isCreator: boolean }) {
  const [sent, setSent] = useState(false); // one click deals; the button stays off until the cards arrive
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mx-auto mt-16 max-w-xl text-center">
      <h2 className="text-5xl font-bold">The table is set</h2>
      <p className="mt-3 text-muted-foreground">Share code <b className="tracking-widest text-primary">{state.code}</b> so friends can join.</p>
      <CopyLink code={state.code} />
      <div className="glass mx-auto mt-8 grid grid-cols-2 gap-3 rounded-2xl p-6">
        {state.players.map((p, i) => (
          <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.15 }}
            className={`rounded-xl bg-secondary/60 px-4 py-3 text-left ${p.online === false ? "opacity-50" : ""}`}>🎴 {p.name}<Left p={p} /></motion.div>
        ))}
      </div>
      {isCreator ? (
        <button onClick={() => { setSent(true); onStart(); }} disabled={sent} className="mt-8 rounded-xl bg-primary px-10 py-4 text-lg font-bold text-primary-foreground hover:brightness-110 disabled:opacity-60">
          {sent ? <Spinner label="Shuffling the deck…" /> : "Deal the cards for everyone"}
        </button>
      ) : (
        <p className="mt-8 animate-pulse text-lg text-muted-foreground">Waiting for the room creator to deal the cards…</p>
      )}
    </motion.div>
  );
}

function Timer({ deadline, reveal, reading }: { deadline: number; reveal: boolean; reading: boolean }) {
  const left = useSecondsLeft(deadline);
  if (reading && !reveal) return (
    <div title="The host is reading" className="glass flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-xl text-primary md:h-20 md:w-20 md:text-2xl"><span className="animate-pulse">🎙</span></div>
  );
  return (
    <div className={`glass flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-display text-2xl font-bold md:h-20 md:w-20 md:text-4xl ${!reveal && left <= 5 ? "text-destructive" : "text-primary"}`}>
      {reveal ? "—" : left}
    </div>
  );
}

function WordFace({ state, meId, meName }: { state: RoomState; meId: string; meName: string }) {
  const w = wordOf(state);
  const { s } = useSettings();
  const reveal = state.phase === "reveal";
  const dir = state.players.find((p) => p.id === meId)?.dir ?? s.dir;
  const showZh = dir === "ja2zh";
  const fact = personalFact(w, meName, state.round);
  const [sentenceOut, setSentenceOut] = useState<AiResult<string> | null>(null);
  const [mnemonicOut, setMnemonicOut] = useState<AiResult<string> | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  // Reset AI outputs cleanly only when a new card is dealt
  useEffect(() => {
    setSentenceOut(null);
    setMnemonicOut(null);
    setAiBusy(false);
  }, [state.round]);

  const handleContext = async () => {
    setAiBusy(true);
    const targetMeaning = showZh ? w.zh : w.ja;
    const trapMeaning = showZh ? w.ja : w.zh;
    try {
      const res = await generateContextSentence(
        showZh ? w.zhForm : w.form,
        showZh ? w.pinyin : w.reading,
        targetMeaning,
        trapMeaning,
        showZh ? "Chinese" : "Japanese",
        s.forceCloud
      );
      setSentenceOut(res);
    } catch {
      toast.error("AI sentence unavailable right now.");
    } finally { setAiBusy(false); }
  };

  const handleMnemonic = async () => {
    setAiBusy(true);
    try {
      const res = await generateLanguageMnemonic(w.form, w.reading, w.pinyin, w.ja, w.zh, w.relation, fact, s.forceCloud);
      setMnemonicOut(res);
    } catch {
      toast.error("AI memory trick unavailable right now.");
    } finally { setAiBusy(false); }
  };

  return (
    <div dir="ltr" className="flex h-full min-h-0 flex-col p-5 text-center md:p-6">
      <span className="text-xs uppercase tracking-[0.3em] opacity-60">Card {state.round} / {TOTAL_ROUNDS}</span>
      {reveal ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-widest text-accent-foreground">{RELATION_LABEL[w.relation]}</span>
          {w.by && <span className="text-[10px] uppercase tracking-widest opacity-60">Community word by @{w.by}</span>}
          <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2">
            <div>
              <span className="block text-[10px] uppercase tracking-widest opacity-60">Japanese</span>
              <span className="block font-['Noto_Serif_JP'] text-2xl font-semibold [overflow-wrap:anywhere] md:text-4xl">{w.form}</span>
              <span className="block text-xs opacity-70">{w.reading}</span>
              <span className="mt-1 block text-xs font-semibold [overflow-wrap:anywhere] md:text-sm">{w.ja}</span>
            </div>
            <span className="pt-6 text-xl opacity-50">↔</span>
            <div>
              <span className="block text-[10px] uppercase tracking-widest opacity-60">Chinese</span>
              <span className="block font-['Noto_Serif_JP'] text-2xl font-semibold [overflow-wrap:anywhere] md:text-4xl">{w.zhForm}</span>
              <span className="block text-xs opacity-70">{w.pinyin}</span>
              <span className="mt-1 block text-xs font-semibold [overflow-wrap:anywhere] md:text-sm">{w.zh}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center">
          <span className="max-w-full font-['Noto_Serif_JP'] font-semibold [overflow-wrap:anywhere]" style={{ fontSize: "clamp(2.5rem, 7vw, 4.5rem)" }}>{showZh ? w.zhForm : w.form}</span>
          <span className="mt-2 text-sm opacity-70">{showZh ? w.pinyin : w.reading}</span>
          <span dir="ltr" className="mt-4 px-2 font-display text-lg italic md:text-xl">What does it mean in {showZh ? "Chinese" : "Japanese"}?</span>
        </div>
      )}

      {/* Question Phase only: Spoiler-Free Context Sentence */}
      {!reveal && (
        <div className="mt-3">
          <button
            type="button"
            onClick={handleContext}
            disabled={aiBusy}
            className="rounded-full border border-paper-ink/30 px-3 py-1 text-xs font-semibold hover:bg-paper-ink/10 disabled:opacity-50"
          >
            {aiBusy ? "Thinking…" : "✨ AI Hint"}
          </button>
          {sentenceOut && (
            <div className="mt-2 rounded-lg bg-paper-ink/10 p-2 text-xs">
              <p className="font-['Noto_Serif_JP'] text-sm font-semibold">{sentenceOut.data}</p>
              <span className="mt-1 inline-block text-[10px] uppercase tracking-wider opacity-70">
                {sentenceOut.source === "on-device" ? "⚡ On-Device (Nano)" : "☁️ Cloud (Gemini)"} · {sentenceOut.ms}ms
              </span>
            </div>
          )}
        </div>
      )}

      {/* Reveal Phase only: Fun Fact + Integrated AI Memory Trick */}
      {reveal && (
        <div className="mt-2 rounded-lg border border-paper-ink/20 p-2.5 text-center text-[11px] leading-snug [overflow-wrap:anywhere] md:text-xs">
          {!mnemonicOut ? (
            <div className="flex flex-col items-center">
              <p className="italic">✦ For {meName}: {fact}</p>
              <button
                type="button"
                onClick={handleMnemonic}
                disabled={aiBusy}
                className="mt-2 rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground disabled:opacity-50"
              >
                {aiBusy ? "Generating…" : "✨ Turn into AI Memory Trick"}
              </button>
            </div>
          ) : (
            <>
              <p className="font-semibold">✨ {mnemonicOut.data}</p>
              <span className="mt-1 inline-block text-[10px] uppercase tracking-wider opacity-70">
                {mnemonicOut.source === "on-device" ? "⚡ On-Device (Nano)" : "☁️ Cloud (Gemini)"} · {mnemonicOut.ms}ms
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Stage({ state, meId, meName, children, side }: { state: RoomState; meId: string; meName: string; children: React.ReactNode; side?: React.ReactNode }) {
  const [flipped, setFlipped] = useState(false);
  useEffect(() => { setFlipped(false); const t = setTimeout(() => setFlipped(true), 500); return () => clearTimeout(t); }, [state.round]);
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:flex-row">
      <div className="min-w-0 flex-1">
        <div className="camera-drift flex items-start justify-center gap-4 pt-4 md:gap-10" style={{ transformOrigin: "50% 100%" }}>
          <div className="hidden md:block"><Deck round={state.round} /></div>
          <motion.div key={state.round} initial={{ x: -260, y: -40, rotate: -12, opacity: 0 }} animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}>
            <PageCard flipped={flipped} className="h-[min(360px,62vh)] w-[min(270px,72vw)] md:h-[420px] md:w-[320px]" front={null} back={<WordFace state={state} meId={meId} meName={meName} />} />
          </motion.div>
          <Timer deadline={state.deadline} reveal={state.phase === "reveal"} reading={!!state.reading} />
        </div>
        {children}
      </div>
      {side}
    </div>
  );
}

function PlayerView({ state, meId, meName, onChoose, onHint }: { state: RoomState; meId: string; meName: string; onChoose: (i: number) => void; onHint: (k: HintKind) => void }) {
  const meP = state.players.find((p) => p.id === meId);
  const mine = meP?.choice ?? null;
  const used = meP?.hints ?? [];
  const reveal = state.phase === "reveal";
  const gone = used.includes("eliminate") && !reveal ? (state.drop ?? eliminated(state.code, state.round, state.correct)) : [];
  return (
    <Stage state={state} meId={meId} meName={meName}>
      <div className="mx-auto mt-8 grid w-full max-w-sm grid-cols-2 justify-items-center gap-3 pb-8 [perspective:1200px] md:flex md:max-w-none md:justify-center md:gap-4">
        {state.options.map((opt, i) => {
          const rot = (i - 1.5) * 6;
          const isRight = reveal && i === state.correct;
          const isWrongPick = reveal && mine === i && i !== state.correct;
          return (
            <motion.button key={`${state.round}-${i}`} onClick={() => onChoose(i)} disabled={mine !== null || reveal || gone.includes(i)}
              initial={{ y: 200, opacity: 0, rotate: 0 }}
              animate={{ y: mine === i ? -30 : Math.abs(i - 1.5) * 10, opacity: gone.includes(i) ? 0.15 : 1, filter: gone.includes(i) ? "grayscale(1) blur(1px)" : "none", rotate: rot, scale: isRight ? 1.08 : 1 }}
              whileHover={mine === null && !reveal && !gone.includes(i) ? { y: -24, rotate: rot / 2, scale: 1.05 } : {}}
              transition={{ delay: 0.9 + i * 0.1, type: "spring", stiffness: 200, damping: 18 }}
              className={`paper-card relative flex h-32 w-full max-w-40 flex-col items-center justify-center overflow-hidden rounded-xl px-3 pb-3 pt-8 text-center sm:h-36 md:h-44 md:w-36 md:px-4 lg:h-48 lg:w-40
                ${isRight ? "ring-4 ring-success" : ""} ${isWrongPick ? "ring-4 ring-destructive" : ""} ${mine === i && !reveal ? "ring-4 ring-primary" : ""}`}>
              <span className="absolute left-3 top-2 font-display text-2xl font-bold opacity-60">{LETTERS[i]}</span>
              <span className="max-w-full font-display font-semibold leading-tight [hyphens:auto] [overflow-wrap:anywhere]" style={{ fontSize: `clamp(0.85rem, ${opt.length > 14 ? 1.6 : 2.2}vw, ${opt.length > 14 ? "1.05rem" : "1.25rem"})` }}>{opt}</span>
            </motion.button>
          );
        })}
      </div>
      {!reveal && <CluesTray state={state} used={used} locked={mine !== null} onHint={onHint} />}
    </Stage>
  );
}


function NextBar({ state, meId, onNext }: { state: RoomState; meId: string; onNext: () => void }) {
  const isCreator = state.creatorId === meId;
  const creator = state.players.find((p) => p.id === state.creatorId)?.name ?? "the room creator";
  const last = state.round >= TOTAL_ROUNDS;
  const [sentFor, setSentFor] = useState(0); // the round we already asked to advance from
  const sent = sentFor === state.round;
  return (
    <div className="relative z-20 mx-auto mb-40 flex max-w-xl justify-center px-4 lg:mb-10">
      {isCreator ? (
        <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }} onClick={() => { setSentFor(state.round); onNext(); }} disabled={sent}
          className="rounded-xl bg-primary px-10 py-4 text-lg font-bold text-primary-foreground shadow-lg hover:brightness-110 disabled:opacity-60">
          {sent ? "Dealing…" : last ? "See the results" : "Next card →"}
        </motion.button>
      ) : (
        <p className="glass animate-pulse rounded-xl px-5 py-3 text-center text-muted-foreground">Waiting for {creator} to deal the next card…</p>
      )}
    </div>
  );
}

function CluesTray({ state, used, locked, onHint }: { state: RoomState; used: HintKind[]; locked: boolean; onHint: (k: HintKind) => void }) {
  const w = wordOf(state);
  return (
    <div className="glass mx-auto mb-10 max-w-2xl rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Clues</h3>
        <span className="text-sm">Worth <b className="text-primary">{pointsFor(used)}</b> if correct</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {HINT_ORDER.map((k) => {
          const on = used.includes(k);
          return (
            <button key={k} type="button" disabled={on || locked} onClick={() => onHint(k)}
              className={`rounded-xl border px-2 py-3 text-center text-sm transition disabled:cursor-not-allowed ${on ? "border-primary bg-primary/15" : "border-input hover:bg-secondary disabled:opacity-40"}`}>
              <span className="block text-lg">{HINT_LABEL[k].icon}</span>
              <span className="block font-semibold">{HINT_LABEL[k].title}</span>
              <span className="block text-xs text-muted-foreground">−{HINT_COST[k]}</span>
            </button>
          );
        })}
      </div>
      <AnimatePresence>
        {used.includes("example") && (
          <motion.p key="ex" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-lg bg-secondary/50 p-3 text-center">
            <span className="mr-2 text-xs uppercase tracking-widest text-muted-foreground">Reading</span>
            <span className="font-['Noto_Serif_JP'] text-xl">{w.example}</span>
          </motion.p>
        )}
        {used.includes("category") && (
          <motion.p key="cat" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-lg bg-secondary/50 p-3 text-center">
            <span className="mr-2 text-xs uppercase tracking-widest text-muted-foreground">Category</span>
            <span className="font-display text-xl italic">“{w.category}”</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function SpectatorView({ state, meName, onChat }: { state: RoomState; meName: string; onChat: (t: string) => void }) {
  const [msg, setMsg] = useState("");
  const active = state.players.filter((p) => p.role === "player");
  return (
    <Stage state={state} meId="" meName={meName}
      side={
        <aside className="glass flex h-80 w-full flex-col rounded-2xl p-4 lg:h-[calc(100vh-110px)] lg:w-80">
          <h3 className="text-2xl font-bold">Spectator lounge</h3>
          <p className="text-xs text-muted-foreground">Only watchers see this chat. You'll join as a player next round.</p>
          <div className="mt-3 flex-1 space-y-2 overflow-y-auto text-sm">
            {state.chat.filter((c) => c.channel !== "players").map((c) => <p key={c.id}><b className="text-primary">{c.name}:</b> {c.text}</p>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (msg.trim()) { onChat(msg.trim()); setMsg(""); } }} className="mt-2 flex gap-2">
            <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Say something…" className="flex-1 rounded-lg border border-input bg-background/60 px-3 py-2 text-sm" />
            <button className="rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground">Send</button>
          </form>
        </aside>
      }>
      <div className="glass mx-auto mt-8 max-w-2xl rounded-2xl p-5">
        <h3 className="mb-3 text-xl font-bold">Live picks</h3>
        <ul className="grid grid-cols-2 gap-2">
          {active.map((p) => (
            <motion.li key={p.id} layout className={`flex justify-between rounded-lg bg-secondary/60 px-3 py-2 text-sm ${p.online === false ? "opacity-50" : ""}`}>
              <span>{p.name}<Left p={p} /></span>
              <AnimatePresence mode="wait">
                <motion.span key={String(p.choice)} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="font-semibold text-primary">
                  {p.choice === null ? "thinking…" : `chose ${LETTERS[p.choice]}: ${state.options[p.choice]}`}
                </motion.span>
              </AnimatePresence>
            </motion.li>
          ))}
        </ul>
      </div>
    </Stage>
  );
}

function Final({ state, meId }: { state: RoomState; meId: string }) {
  const ranked = [...state.players].sort((a, b) => b.score - a.score);
  const top = ranked[0]?.score ?? 0;
  const me = state.players.find((p) => p.id === meId);
  const won = !!me && me.score === top && top > 0;
  return (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }}
      className="mx-auto mt-10 max-w-xl text-center">
      <h2 className={`text-7xl font-bold ${won ? "gold-text" : "text-foreground"}`}>{won ? "Victory" : "Defeat"}</h2>
      {state.practice && <PracticeSummary state={state} mine={state.creatorId === meId} />}
      <SimilarityMeter seen={state.seen ?? []} />
      <TrapWords missed={state.missed ?? []} isPractice={!!state.practice} />
      <ol className="glass mt-8 space-y-2 rounded-2xl p-6 text-left">
        {ranked.map((p, i) => (
          <motion.li key={p.id} initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 + i * 0.15 }}
            className={`flex justify-between rounded-lg px-4 py-3 ${p.id === meId ? "bg-primary text-primary-foreground" : "bg-secondary/60"}`}>
            <span>{i + 1}. {p.name}<Left p={p} /></span>
            <span className="flex items-center gap-3"><span className="text-xs opacity-70">{p.hintsTotal ?? 0} clue{(p.hintsTotal ?? 0) === 1 ? "" : "s"}</span><b>{p.score}</b></span>
          </motion.li>
        ))}
      </ol>
      <WhatNext dir={me?.dir ?? "zh2ja"} practice={!!state.practice} />
    </motion.div>
  );
}

function SimilarityMeter({ seen }: { seen: { kind?: string; relation: string }[] }) {
  const m = similarity(seen);
  if (!m.total) return null;
  return (
    <div className="glass mx-auto mt-6 rounded-2xl p-5 text-left">
      <div className="flex items-baseline justify-between">
        <span className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Similarity meter</span>
        <b className="font-display text-3xl">{m.pct}%</b>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-secondary">
        <motion.div className="h-full bg-primary" initial={{ width: 0 }} animate={{ width: `${m.pct}%` }} transition={{ duration: 1.2, delay: 0.4 }} />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {similaritySentence(m)}
      </p>
    </div>
  );
}

function Notice({ title, body, link, spinner }: { title: string; body: string; link?: boolean; spinner?: boolean }) {
  return (
    <div className="glass mx-auto mt-20 max-w-md rounded-3xl p-8 text-center">
      {spinner && <div className="mb-4 flex justify-center"><Spinner label="Connecting…" /></div>}
      <h2 className="text-3xl font-bold">{title}</h2>
      <p className="mt-3 text-muted-foreground">{body}</p>
      {link && <Link to="/" className="mt-6 inline-block rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground">Back to the lobby</Link>}
    </div>
  );
}

/** Swoosh when a card is dealt, ticks in the last 5 seconds, chime or buzzer on the reveal. */
function useSoundEffects(state: RoomState, meId: string) {
  const { s } = useSettings();
  useEffect(() => { setSfxMuted(s.muted); }, [s.muted]);
  const meP = state.players.find((p) => p.id === meId);
  useEffect(() => {
    if (state.phase === "question") playSwoosh();
    if (state.phase === "reveal" && meP?.role === "player") {
      if (meP.choice !== null && meP.choice === state.correct) playCorrect(); else playWrong();
    }
  }, [state.phase, state.round]);
  useEffect(() => {
    if (state.phase !== "question" || !state.deadline) return;
    let last = -1;
    const id = setInterval(() => {
      const left = Math.ceil((state.deadline - Date.now()) / 1000);
      if (left <= 5 && left > 0 && left !== last) { last = left; playTick(); }
    }, 100);
    return () => clearInterval(id);
  }, [state.phase, state.round, state.deadline]);
}

/** "How to play" pop-up, so nobody has to leave the table to read the rules. */
function RulesButton() {
  return (
    <Dialog>
      <DialogTrigger className="glass rounded-full px-3 py-1.5">❔ How to play</DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display text-3xl">How to play</DialogTitle></DialogHeader>
        <HowToPlay compact />
      </DialogContent>
    </Dialog>
  );
}

function CopyLink({ code }: { code: string }) {
  const copy = async () => {
    const url = `${window.location.origin}/room/${code}`;
    try { await navigator.clipboard.writeText(url); toast.success("Invite link copied. Send it to your friends!"); }
    catch { toast(`Share this link: ${url}`); }
  };
  return <button onClick={copy} className="mt-3 rounded-full border border-input px-4 py-1.5 text-sm hover:bg-secondary">🔗 Copy invite link</button>;
}

/** The words that tricked this player in this game; signed-in players can practice them. */
/** After the results: play again (main action), or go see the leaderboard, your trap words or the word pool. */
function WhatNext({ dir, practice }: { dir: Direction; practice: boolean }) {
  const { me } = useAuth();
  const link = "glass rounded-xl px-4 py-2.5 text-sm font-semibold transition hover:ring-2 hover:ring-primary";
  return (
    <nav aria-label="What next" className="mt-8 flex flex-col items-center gap-4 pb-10">
      <Link to="/" className="rounded-xl bg-primary px-10 py-4 text-lg font-bold text-primary-foreground shadow-lg hover:brightness-110">🎴 Play again</Link>
      <div className="flex flex-wrap justify-center gap-2">
        {/* Opens the board for the direction you just played, where your row is highlighted. */}
        <Link to="/leaderboard" search={{ direction: dir }} className={link}>🏆 {me && !practice ? "See your rank" : "Leaderboard"}</Link>
        {me && <Link to="/me" className={link}>🪤 My trap words</Link>}
        <Link to="/words" className={link}>📚 Word pool</Link>
      </div>
    </nav>
  );
}

/** End of a practice game: how many trap words you beat, and which ones you mastered. */
function PracticeSummary({ state, mine }: { state: RoomState; mine: boolean }) {
  const traps = (state.seen ?? []).filter((w) => w.trap);
  const missed = new Set((state.missed ?? []).map((w) => w.id));
  const beaten = traps.filter((w) => !missed.has(w.id)).length;
  const mastered = state.mastered ?? [];
  const pct = traps.length ? Math.round((beaten / traps.length) * 100) : 0;
  return (
    <div className="glass mx-auto mt-6 rounded-2xl p-5 text-left">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs uppercase tracking-[0.25em] text-muted-foreground">🎴 Practice game</span>
        <b className="font-display text-3xl">{beaten} / {traps.length}</b>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-secondary">
        <motion.div className="h-full bg-success" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1.2, delay: 0.4 }} />
      </div>
      <p className="mt-3 text-sm">
        {traps.length === 0 ? "This game had no trap words." : `You beat ${beaten} of ${mine ? "your" : "the"} ${traps.length} trap word${traps.length === 1 ? "" : "s"}.`}
        {" "}The other cards were neighbors: the same kind of word, often sharing a character.
      </p>
      {mastered.length > 0 ? (
        <p className="mt-2 text-sm text-success">✓ Mastered and off your list: <span className="font-['Noto_Serif_JP'] text-base">{mastered.join("、")}</span></p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Get a trap word right {MASTER_AFTER} practice games in a row to take it off your list.</p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">Practice games don't count on the leaderboard.</p>
    </div>
  );
}

function TrapWords({ missed, isPractice = false }: { missed: Word[]; isPractice?: boolean }) {
  const { me, signIn } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  if (!missed.length) return <p className="glass mx-auto mt-6 rounded-2xl p-5">🎯 Not a single trap caught you. Impressive!</p>;
  const practice = async () => {
    setBusy(true);
    try { const code = await createRoom({ practice: true }); await nav({ to: "/room/$code", params: { code } }); }
    catch (e) { toast.error((e as Error).message); setBusy(false); }
  };
  return (
    <div className="glass mx-auto mt-6 rounded-2xl p-5 text-left">
      <h3 className="text-xs uppercase tracking-[0.25em] text-muted-foreground">{isPractice ? "Still tricky" : "Words that tricked you"}</h3>
      <ul className="mt-3 space-y-2">
        {missed.map((w) => (
          <li key={w.id} className="flex items-baseline gap-3">
            <span className="shrink-0 whitespace-nowrap font-['Noto_Serif_JP'] text-2xl font-semibold">{w.form}</span>
            <span className="min-w-0 text-sm"><b>JP</b> {w.ja} · <b>ZH</b> {w.zh}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border/50 pt-4 text-sm">
        {me ? (
          <>
            <span className="text-muted-foreground">Saved to your trap list.</span>
            <button onClick={practice} disabled={busy} className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50">{busy ? "Dealing…" : isPractice ? "🎴 Practice again" : "🎴 Practice my traps"}</button>
            <Link to="/me" className="underline">See all</Link>
          </>
        ) : (
          <>
            <span className="text-muted-foreground">Sign in to save these and practice them later.</span>
            <button onClick={() => signIn("/me")} className="rounded-lg border border-primary px-4 py-2 font-semibold text-primary">Sign in with GitHub</button>
          </>
        )}
      </div>
    </div>
  );
}
