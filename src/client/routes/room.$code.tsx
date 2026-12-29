import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { HowToPlay } from "@/components/HowToPlay";
import { SettingsSheet } from "@/components/SettingsSheet";
import { Spinner } from "@/components/Spinner";
import { useAuth } from "@/lib/auth";
import { context, showShareSheet } from "@/lib/devvit-shim";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { HandPointer } from "@/components/HandPointer";
import { Cinematic, RevealFlare } from "@/components/Cinematic";
import { KitDefs, KitButton } from "@/components/kit/controls";
import { TableScreen, LobbyTools } from "@/components/table/TableScreen";
import { CardTop } from "@/components/table/CardTop";
import { PageCard } from "@/components/PageCard";
import { Deck } from "@/components/Deck";
import { LINES, speak, speakAfter, cardLine, pickCallout, SPICY_EN, CLEAN_OUTRO_REMATCH, type CalloutKind, type SpeakDelivery, type SpeakResult } from "@/lib/host";
import { useSettings } from "@/lib/settings";
import { createRoom, useRoom, wordOf, TOTAL_ROUNDS, REACTIONS, REVEAL_BEAT1_SECONDS, SLOT_PERK, SLOT_COOLDOWN_MS, type Ink, type Player, type Reaction, type RoomState, type Fx, type BellCurve } from "@/lib/room";
import type { Word } from "@/lib/words";
import { playClue, playCorrect, playDark, playFinale, playStreak, playSwoosh, playTick, playWrong, setSfxMuted, playHorrorHatchCue, playOverheatSizzle } from "@/utils/soundEffects.js";
import { RELATION_LABEL, personalFact } from "@/lib/words";
import { similarity, similaritySentence, type Direction } from "@/lib/content";
import { SiteNav } from "@/components/PageShell";
import { MASTER_AFTER } from "@/lib/api";
import { HINT_COST, HINT_LABEL, HINT_ORDER, ITEM_COST, eliminated, pointsFor, streakBonus, type HintKind } from "@/lib/hints";
import { getDaily, percent, shareDaily, untilNext, type CardStat, type DailyInfo } from "@/lib/daily";
import table from "@/assets/table-felt.svg";
import { Countdown, Flame, Marks } from "@/components/DailyBits";

export const Route = createFileRoute("/room/$code")({
  head: ({ params }) => ({
    meta: [
      { title: `Room ${params.code} â€” Tandem` },
      { name: "description", content: "A live Tandem table: answer together, hear your personal host, and see who wins." },
      { property: "og:title", content: `Room ${params.code} â€” Tandem` },
      { property: "og:description", content: "Join this live Chinese Ã— Japanese word duel." },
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
    // A logged-in Redditor always sits in their own seat; a guest gets a random one, kept in this browser.
    return { id: context.userId ?? (s.id && !s.id.startsWith("t2_") ? s.id : `g_${Math.random().toString(36).slice(2, 10)}`), name: s.name || "" };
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
  const { state, start, next, hostDone, choose, sendChat, takeHint, ink, throwBomb, buyShield, rematch, reactions, react, revealAction, usePerk, spinSlot, moveRing, hover, fx, horrorPeek, horrorCheck, submitRecallAssembly, joinKiller, overclockSpin, castRevealVote, toggleVow2, toggleVow3, assignFate, respondLetItHit } = useRoom(code, me);
  const meP = state.players.find((p) => p.id === me.id);
  const isSpectator = meP?.role === "spectator";
  const [settingsOpen, setSettingsOpen] = useState(false);
  const inTable = state.phase === "question" || state.phase === "reveal";
  useHostVoice(state, me.id, name, hostDone, fx);
  useSoundEffects(state, me.id);
  // Remember if this room was in Horror mode so disconnects / missing rooms keep the horror skin.
  const roomKey = `tandem-horror-room:${code.toUpperCase()}`;
  const wasHorrorRoom = typeof window !== "undefined" && (() => { try { return sessionStorage.getItem(roomKey) === "1"; } catch { return false; } })();
  const effectiveHorror = state.phase === "missing" || state.phase === "connecting" ? (s.horrorMode || wasHorrorRoom) : Boolean(state.horrorMode);
  useEffect(() => {
    document.documentElement.dataset.skin = effectiveHorror ? "horror" : "parlor";
  }, [effectiveHorror]);
  // A horror room turns the menu switch on and records the room code, so reload / Room not found keeps Horror mode.
  useEffect(() => {
    if (state.horrorMode) {
      try { sessionStorage.setItem(roomKey, "1"); } catch {}
      if (!s.horrorMode) set({ horrorMode: true });
    }
  }, [state.horrorMode, roomKey, s.horrorMode]);

  return (
    <MotionConfig reducedMotion="user">
    <main data-skin={effectiveHorror ? "horror" : "parlor"} className="no-cursor relative h-dvh overflow-hidden">
      <KitDefs />
      <HandPointer />
      <CineLayer state={state} meId={me.id} />
      {(!effectiveHorror || inTable) && <img src={table} alt="" className="tbl-felt camera-push absolute inset-0 h-full w-full object-contain opacity-80" />}
      <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-transparent to-background/80" />

      {inTable ? (
        <PlayerTable state={state} meId={me.id} meName={name} spectator={isSpectator} reactions={reactions} ink={ink}
          fx={fx} handlers={{ horrorPeek, horrorCheck, choose, takeHint, throwBomb, buyShield, spinSlot, moveRing, hover, submitRecallAssembly, joinKiller, overclockSpin, toggleVow3, castRevealVote, next, revealAction, usePerk, toggleVow2, assignFate, respondLetItHit, sendChat, react }}
          extra={state.phase === "reveal" && state.daily && !state.archive ? <DailyCardStat day={state.daily} round={state.round} relation={state.word?.relation} /> : null} />
      ) : (
        <div className="relative z-10 h-dvh overflow-y-auto">
          {/* The game is over: show the site menu again. During a game it stays hidden so nobody leaves by accident. */}
          {state.phase === "final" ? <SiteNav /> : (
            <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
              <div className="flex items-baseline gap-3">
                <Link to="/" className="room-brand font-display text-2xl font-bold gold-text whitespace-nowrap shrink-0">Tandem</Link>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {state.daily ? (<>Daily #{state.daily}{state.horrorMode ? " Â· Horror" : state.archive ? " Â· Replay" : ""}</>) : (<>Room <b className="tracking-wider text-foreground">{code}</b></>)}
                  {state.practice ? " Â· Practice" : ""}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <RulesButton />
                <KitButton icon={s.muted ? "mute" : "sound"} name={s.muted ? "Sound off" : "Sound on"} size={44} on={!s.muted} onClick={() => set({ muted: !s.muted })} />
                <KitButton icon="settings" name="Settings" size={44} onClick={() => setSettingsOpen(true)} />
                <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} hideTrigger />
              </div>
            </header>
          )}
          {state.phase === "connecting" && <Notice title="Connectingâ€¦" body="Setting up the table." spinner />}
          {state.phase === "missing" && <Notice title="Room not found" body="Check the code with your friend, or create a new room." link />}
          {state.phase === "waiting" && <Waiting state={state} onStart={start} isCreator={state.creatorId === me.id} />}
          {state.phase === "final" && (state.daily ? <DailyFinal state={state} meId={me.id} /> : <Final state={state} meId={me.id} onRematch={rematch} />)}
          {(state.phase === "waiting" || state.phase === "final") && !state.daily && <LobbyTools state={state} reactions={reactions} onSend={sendChat} onReact={react} />}
        </div>
      )}
    </main>
    </MotionConfig>
  );
}

/** The one-screen table for players and for spectators. */
function PlayerTable({ state, meId, meName, spectator, reactions, ink, handlers, extra, fx }: {
  state: RoomState; meId: string; meName: string; spectator: boolean; reactions: Reaction[]; ink: Ink; extra: React.ReactNode; fx: Fx[];
  handlers: {
    choose: (i: number) => void; takeHint: (k: HintKind) => void; throwBomb: (id: string) => void; buyShield: () => void; spinSlot: () => void;
    moveRing: (x: number) => void; hover: (choice: number | null) => void; submitRecallAssembly: (w: string) => void; joinKiller: () => void;
    overclockSpin: () => void; toggleVow3: (a: boolean) => void; castRevealVote: (perk: string, delta: 1 | -1) => void; next: () => void;
    revealAction: (patch: { lockOnTargetId?: string | null; teamUpId?: string | null }) => void; usePerk: () => void; toggleVow2: (a: boolean) => void;
    assignFate: (perk: string) => void; horrorPeek: (side: "left" | "right" | null) => void; horrorCheck: (edge: "left" | "right" | "top" | "bottom") => void; respondLetItHit: (a: boolean) => void; sendChat: (t: string) => void; react: (k: string) => void;
  };
}) {
  const meP = state.players.find((p) => p.id === meId);
  // The Hint shows at once from the word pool; the charge goes to the server in the same click.
  const [aiRound, setAiRound] = useState(0);
  const serverUsed = meP?.hints ?? [];
  const used: HintKind[] = aiRound === state.round && !serverUsed.includes("ai") ? [...serverUsed, "ai"] : serverUsed;
  const hint = (k: HintKind) => { playClue(); handlers.takeHint(k); if (k === "ai") setAiRound(state.round); };
  const reveal = state.phase === "reveal";
  const gone = used.includes("eliminate") && !reveal ? (state.drop ?? eliminated(state.code, state.round, state.correct)) : [];
  return (
    <TableScreen
      state={state} meId={meId} spectator={spectator} ink={ink} used={used} gone={gone} reactions={reactions} extra={extra}
      cardTop={<CardTop state={state} meId={meId} meName={meName} aiRound={aiRound} />}
      onChoose={handlers.choose} onHint={hint} onBomb={handlers.throwBomb} onShield={handlers.buyShield} onSpin={handlers.spinSlot}
      onMoveRing={handlers.moveRing} onHover={handlers.hover} fx={fx} onSubmitRecall={handlers.submitRecallAssembly} onJoinKiller={handlers.joinKiller}
      onOverclockSpin={handlers.overclockSpin} onToggleVow3={handlers.toggleVow3} onVote={handlers.castRevealVote} onNext={handlers.next}
      onRevealAction={handlers.revealAction} onUsePerk={handlers.usePerk} onPeek={handlers.horrorPeek} onCheck={handlers.horrorCheck} onToggleVow2={handlers.toggleVow2} onAssignFate={handlers.assignFate}
      onRespondLetItHit={handlers.respondLetItHit} onSendChat={handlers.sendChat} onReact={handlers.react}
    />
  );
}

function useHostVoice(state: RoomState, meId: string, name: string, hostDone: (round: number) => void, fx: Fx[] = []) {
  const { s } = useSettings();
  const L = LINES[s.lang];
  // The DJ lines are written in English: other host languages keep their own lines only.
  const en = s.lang === "en";
  const spicy = en && s.hostTone === "spicy";
  const horror = !!state.horrorMode;
  // The card's word is read in the language it's shown in (the Chinese form for Chinese-direction players).
  const say = useCallback(
    (text: string, opts: { isBluffOrTease?: boolean | undefined; queue?: boolean | undefined } = {}): Promise<SpeakResult> => {
      if (s.muted) return Promise.resolve({ ok: false, usedFallback: false });
      const secondsLeft = state?.deadline ? Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000)) : undefined;
      const delivery: SpeakDelivery = { tone: s.hostTone, round: state.round, totalRounds: state.total ?? 10, horror };
      if (secondsLeft !== undefined) delivery.secondsLeft = secondsLeft;
      // A queued line waits for the one being spoken (it no longer cuts the trap line or the outro off).
      const fn = opts.queue ? speakAfter : speak;
      return fn(text, s.lang, s.voice, s.muted, state.view === "zh" ? "zh" : "ja", delivery, opts.isBluffOrTease);
    },
    [s.muted, s.hostTone, s.lang, s.voice, state?.deadline, state.round, state.total, state.view, horror],
  );
  const meP = state.players.find((p) => p.id === meId);
  const prevRole = useRef<string | undefined>(undefined);
  const warned = useRef<string>("");
  // True while the host reads the card aloud: short announcements wait instead of cutting it off.
  const reading = useRef(false);
  // DJ callouts: at most one every 4 seconds, never over the card being read.
  const lastCallout = useRef(0);
  const callout = useCallback((kind: CalloutKind, opts: { queue?: boolean } = {}) => {
    if (!en || reading.current || Date.now() - lastCallout.current < 4000) return;
    lastCallout.current = Date.now();
    void say(pickCallout(kind), { queue: opts.queue, isBluffOrTease: kind === "deadAir" });
  }, [en, say]);

  useEffect(() => {
    if (!meP) return;
    if (prevRole.current === "spectator" && meP.role === "player") say(L.promoted);
    if (prevRole.current === undefined && meP.role === "spectator") say(L.spectate);
    prevRole.current = meP.role;
  }, [meP?.role]);

  // What happened on this card, remembered while it is live, for the Reveal callouts.
  const card = useRef({ round: 0, shield: false, streak: 0, leader: false });
  const ranked = state.players.filter((p) => p.role === "player").slice().sort((a, b) => b.score - a.score);
  if (state.phase === "question" && meP) {
    if (card.current.round !== state.round) card.current = { round: state.round, shield: false, streak: meP.streak ?? 0, leader: ranked[0]?.id === meId };
    if (meP.shield) card.current.shield = true;
  }

  useEffect(() => {
    if (state.phase === "question" && meP?.role === "player" && state.options.length === 4 && s.readCard) {
      const w = wordOf(state);
      const round = state.round;
      // Only the word, nothing else. The countdown starts once this host has finished (the server caps the wait).
      reading.current = true;
      say(cardLine(state.view === "zh" ? w.zhForm : w.form)).finally(() => { reading.current = false; hostDone(round); });
    } else if (state.phase === "question") {
      // Not reading the card aloud: tell the server at once, so the clock waits only for players still listening.
      hostDone(state.round);
    }
    if (state.phase !== "question") reading.current = false;
    if (state.phase === "reveal" && meP?.role === "player") {
      const right = state.view === "zh" ? (state.zh?.correct ?? state.correct) : state.correct;
      const timeUp = meP.choice === null || meP.choice === -1 && !state.recallAssembly?.enabled;
      const good = state.recallAssembly?.enabled ? (meP.assembledWord ?? "") === (state.word?.form ?? "") : meP.choice === right;
      const verdict = timeUp ? (spicy ? SPICY_EN.timeUp : L.timeUp) : good ? (spicy ? SPICY_EN.correct : L.correct) : (spicy ? SPICY_EN.wrong : L.wrong);
      say(`${verdict} ${L.answer(state.options[right] ?? "")}`);
      if (en && state.word?.relation === "false") say(spicy ? SPICY_EN.trapReveal() : "Classic false friend trap. Check the meaning!", { queue: true, isBluffOrTease: true });
      // one DJ callout for what just happened to me, after the verdict
      const c = card.current;
      const nowLeader = ranked[0]?.id === meId;
      const vow = meP.activeVow;
      const kind: CalloutKind | null = !good && c.shield ? "shieldStillMissed"
        : !good && c.streak >= 3 ? "streakLost"
        : vow?.targetRound === state.round ? (vow.honored ? "vowHonored" : "vowBusted")
        : c.leader && !good && state.round >= Math.max(8, (state.total ?? 10) - 2) ? "blindChoke"
        : c.leader !== nowLeader ? "leadChange" : null;
      if (kind && en) { lastCallout.current = 0; callout(kind, { queue: true }); }
    }
    if (state.phase === "final") {
      const top = Math.max(...state.players.map((p) => p.score));
      say(meP && meP.score === top && top > 0 ? L.won(name) : L.lost(name));
      if (en && state.round >= (state.total ?? 10)) say(spicy ? SPICY_EN.outroRematch(name) : CLEAN_OUTRO_REMATCH(name), { queue: true });
    }
  }, [state.phase, state.round]);

  // The last five seconds (spicy tone): a nudge, never over the card being read.
  const final5 = useRef("");
  useEffect(() => {
    if (state.phase !== "question" || state.reading || !state.deadline || !spicy) return;
    const id = setInterval(() => {
      const left = Math.ceil((state.deadline - Date.now()) / 1000);
      const key = `${state.round}`;
      if (left === 5 && final5.current !== key && meP?.choice === null && !reading.current) { final5.current = key; say(SPICY_EN.final5s()); }
    }, 200);
    return () => clearInterval(id);
  }, [state.phase, state.reading, state.round, state.deadline, spicy, meP?.choice]);

  // Bombs on me: caught or hit.
  const seenFx = useRef(new Set<string>());
  useEffect(() => {
    for (const f of fx) {
      if (seenFx.current.has(f.id) || f.toId !== meId) continue;
      seenFx.current.add(f.id);
      if (f.kind === "bomb-catch") callout("bombParried");
      else if (f.kind === "bomb-hit") callout("bombHit");
    }
  }, [fx, meId, callout]);

  // Team Up fell apart: the bot left without being beaten while I was helping.
  const teamUpKey = useRef("");
  useEffect(() => {
    const k = state.killer;
    if (!k || !k.helpers.includes(meId) || (k.gone !== "top" && k.gone !== "time")) return;
    const key = `${state.code}:${k.spawnRound}`;
    if (teamUpKey.current === key) return;
    teamUpKey.current = key;
    callout("teamUpBroken");
  }, [state.killer?.gone, state.killer?.helpers.length]);

  // Horror: dead air, then a whisper, when something climbs into one of my breaches.
  const threat = !!state.mine?.hz?.threat && state.phase === "question";
  const hadThreat = useRef(false);
  useEffect(() => {
    if (horror && threat && !hadThreat.current) callout("deadAir");
    hadThreat.current = threat;
  }, [threat, horror]);

  const usedKey = (meP?.hints ?? []).join(",");
  const spokenHints = useRef<string>("");
  useEffect(() => {
    if (state.phase !== "question") return;
    const list = meP?.hints ?? [];
    const last = list[list.length - 1];
    const key = `${state.round}-${list.length}`;
    if (!last || spokenHints.current === key) return;
    spokenHints.current = key;
    if (reading.current) return; // the clue shows on screen; don't cut the host off mid-card
    const w = wordOf(state);
    if (last === "eliminate") say(L.hintEliminate);
    if (last === "category") say(L.hintCategory(w.category));
  }, [usedKey, state.round]);

  useEffect(() => {
    if (state.phase !== "question" || meP?.role !== "player" || !state.deadline) return;
    const id = setInterval(() => {
      const left = Math.ceil((state.deadline - Date.now()) / 1000);
      const key = `${state.round}-${left}`;
      if ((left === 10 || left === 3) && warned.current !== key && meP.choice === null && !reading.current) {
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
  const good = reveal && meP?.role === "player"
    ? (state.recallAssembly?.enabled ? (meP.assembledWord ?? "") === (state.word?.form ?? "") : meP.choice === (state.view === "zh" ? (state.zh?.correct ?? -1) : state.correct))
    : null;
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

/** A ticking clock for reveal countdowns and peek expiry. */
function useNow(intervalMs = 500) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), intervalMs); return () => clearInterval(id); }, [intervalMs]);
  return now;
}




/** Whether the table chat is open. It is open only on wide screens, where the table moves aside for it.
    Inside Reddit the game window can be resized (full screen, desktop, phone), so it follows the width. */


function Waiting({ state, onStart, isCreator }: { state: RoomState; onStart: () => void; isCreator: boolean }) {
  const [sent, setSent] = useState(false); // one click deals; the button stays off until the cards arrive
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="wait-room" data-testid="waiting-room">
      <h2 className="wait-title">{state.horrorMode ? "Lights are low" : "Ready to play"}</h2>
      <p className="wait-code"><span>Room code</span><b data-testid="wait-code">{state.code}</b></p>
      <CopyLink code={state.code} />
      <ul className="wait-seats kit-panel" aria-label="Players">
        {state.players.map((p, i) => (
          <motion.li key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className={`wait-seat ${p.online === false ? "is-away" : ""}`}>{p.name}<Left p={p} /></motion.li>
        ))}
      </ul>
      {isCreator ? (
        <KitButton variant="seal" name="Start game" testId="start-game" waiting={sent} onClick={() => { setSent(true); onStart(); }}>Start game</KitButton>
      ) : (
        <p className="tbl-small wait-note">Waiting for the host to start.</p>
      )}
    </motion.div>
  );
}






function NextBar({ state, meId, onNext }: { state: RoomState; meId: string; onNext: () => void }) {
  const isCreator = state.creatorId === meId;
  const creator = state.players.find((p) => p.id === state.creatorId)?.name ?? "the room creator";
  const last = state.round >= (state.total ?? TOTAL_ROUNDS);
  const [sentFor, setSentFor] = useState(0); // the round we already asked to advance from
  const sent = sentFor === state.round;
  return (
    <div className="relative z-20 mx-auto mb-5 flex max-w-xl justify-center px-4">
      {isCreator ? (
        <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} onClick={() => { setSentFor(state.round); onNext(); }} disabled={sent}
          className="rounded-xl bg-primary px-10 py-3.5 text-lg font-bold text-primary-foreground shadow-lg hover:brightness-110 disabled:opacity-60">
          {sent ? "Dealingâ€¦" : last ? "See the results" : "Next card â†’"}
        </motion.button>
      ) : (
        <p className="glass animate-pulse rounded-xl px-5 py-3 text-center text-muted-foreground">Waiting for {creator} to deal the next cardâ€¦</p>
      )}
    </div>
  );
}








/** Play again at the same table: the creator starts it, everyone else is told it's coming. */
function Rematch({ state, meId, onRematch }: { state: RoomState; meId: string; onRematch: () => void }) {
  const [sent, setSent] = useState(false);
  const creator = state.players.find((p) => p.id === state.creatorId)?.name ?? "the room creator";
  if (state.players.filter((p) => p.online !== false).length < 2) return null;
  return (
    <div className="mt-6 flex justify-center">
      {state.creatorId === meId ? (
        <button type="button" disabled={sent} onClick={() => { setSent(true); onRematch(); }}
          className="rounded-xl bg-primary px-8 py-4 text-lg font-bold text-primary-foreground shadow-lg hover:brightness-110 disabled:opacity-60">
          {sent ? "Setting the tableâ€¦" : "Rematch: same table, new cards"}
        </button>
      ) : (
        <p className="glass rounded-xl px-5 py-3 text-sm text-muted-foreground">Want a rematch? {creator} can start one for everyone here.</p>
      )}
    </div>
  );
}







/** Expandable turn-by-turn financial ledger on the Final screen. */
function MatchLedgerAccordion({ ledger }: { ledger: Array<{ round: number; playerId: string; playerName?: string; label: string; delta: number }> }) {
  const [open, setOpen] = useState(false);
  if (!ledger.length) return null;
  return (
    <div className="glass mx-auto mt-6 rounded-2xl p-4 text-left text-sm">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex w-full items-center justify-between font-semibold">
        <span>Turn-by-Turn Financial Ledger ({ledger.length} entries)</span>
        <span className="text-xs text-primary">{open ? "â–² Hide" : "â–¼ Expand"}</span>
      </button>
      {open && (
        <ul className="mt-3 max-h-60 divide-y divide-border/40 overflow-y-auto text-xs">
          {ledger.map((row, idx) => (
            <li key={idx} className="flex items-center justify-between gap-2 py-2">
              <span><b className="text-muted-foreground">C{row.round}</b> Â· {row.playerName ?? row.playerId}: {row.label}</span>
              <b className={row.delta >= 0 ? "text-success" : "text-destructive"}>{row.delta >= 0 ? `+${row.delta}` : row.delta}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}



function Final({ state, meId, onRematch }: { state: RoomState; meId: string; onRematch: () => void }) {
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
      <MatchLedgerAccordion ledger={state.matchLedger ?? []} />
      <ol className="glass mt-8 space-y-2 rounded-2xl p-6 text-left">
        {ranked.map((p, i) => (
          <motion.li key={p.id} initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 + i * 0.15 }}
            className={`flex justify-between rounded-lg px-4 py-3 ${p.id === meId ? "bg-primary text-primary-foreground" : "bg-secondary/60"}`}>
            <span>{i + 1}. {p.name}<Left p={p} /></span>
            <span className="flex items-center gap-3">{(p.bestStreak ?? 0) >= 2 && <span className="text-xs opacity-80">best {p.bestStreak}</span>}<span className="text-xs opacity-70">{p.hintsTotal ?? 0} clue{(p.hintsTotal ?? 0) === 1 ? "" : "s"}</span><b>{p.score}</b></span>
          </motion.li>
        ))}
      </ol>
      <Rematch state={state} meId={meId} onRematch={onRematch} />
      <WhatNext dir={me?.dir ?? "zh2ja"} practice={!!state.practice} />
    </motion.div>
  );
}

/** End of a daily challenge: your result card, streak, share to comments, today's top players and what's next. */
function DailyFinal({ state, meId }: { state: RoomState; meId: string }) {
  const { me: account, signIn } = useAuth();
  const [info, setInfo] = useState<DailyInfo | null>(null);
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);
  const meP = state.players.find((p) => p.id === meId);
  useEffect(() => {
    let alive = true;
    const load = () => getDaily(state.daily).then((d) => { if (alive) setInfo(d); }).catch(() => {});
    void load();
    // The server saves the result just after the last card; reload when it says so (and once more, in case that message was missed).
    const again = setTimeout(load, 2500);
    window.addEventListener("tandem-daily-saved", load);
    return () => { alive = false; clearTimeout(again); window.removeEventListener("tandem-daily-saved", load); };
  }, []);
  // An archive replay shows this game's score; a game on the day shows the saved result.
  const archive = !!state.archive;
  const result = archive ? null : info?.me?.result;
  const score = result?.score ?? meP?.score ?? 0;
  const total = result?.total ?? state.total ?? 5;
  const marks = result?.marks ?? meP?.marks ?? "";
  const correct = result?.correct ?? (marks ? Array.from(marks).filter((m) => m === "ðŸŸ©").length : (state.seen?.length ?? total) - (state.missed?.length ?? 0));
  // Use the full deck and the saved marks, so a reload mid-game doesn't shrink the meter or hide missed words.
  const deck = state.deck?.length ? state.deck : state.seen ?? [];
  const markList = Array.from(marks);
  const missed = state.deck?.length && markList.length ? deck.filter((_, i) => markList[i] === "ðŸŸ¥") : state.missed ?? [];
  const share = async () => {
    setSharing(true);
    try { await shareDaily(); setShared(true); toast.success("Shared in the comments! "); }
    catch (e) { toast.error((e as Error).message); }
    finally { setSharing(false); }
  };
  const verdict = correct === total ? "Flawless!" : correct >= total - 1 ? "So close!" : correct >= Math.ceil(total / 2) ? "Nicely done" : "Tricky ones today";
  return (
    <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7 }} className="mx-auto mt-6 max-w-xl px-4 pb-12 text-center">
      <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">Tandem Daily #{state.daily}{info ? ` Â· ${info.date}` : ""}{archive ? " Â· replay" : ""}</p>
      <h2 className="gold-text mt-2 font-display text-6xl font-bold">{verdict}</h2>
      <div className="glass mx-auto mt-6 rounded-3xl p-6">
        <div className="flex items-end justify-center gap-6">
          <div><b className="font-display text-6xl">{correct}<span className="text-3xl text-muted-foreground">/{total}</span></b><p className="text-xs uppercase tracking-widest text-muted-foreground">right</p></div>
          <div><b className="gold-text font-display text-6xl">{score}</b><p className="text-xs uppercase tracking-widest text-muted-foreground">points</p></div>
        </div>
        {marks && <div className="mt-4 flex justify-center"><Marks marks={marks} size="lg" /></div>}
        {archive ? (
          <p className="mt-4 text-sm text-muted-foreground">{state.horrorMode ? "A Horror Daily: it has its own table and no leaderboard. Finishing it keeps your streak." : "A replay from the archive: it doesn't change your streak or the leaderboards."}{info?.me?.result ? <> On the day you scored <b>{info.me.result.correct}/{info.me.result.total}</b> Â· <b>{info.me.result.score}</b> pts.</> : null}</p>
        ) : info?.me && (
          <p className="mt-4 text-lg">
            {info.me.streak >= 1 ? <><Flame n={info.me.streak} label="streak" />{info.me.best > info.me.streak ? <span className="text-sm text-muted-foreground"> Â· best {info.me.best}</span> : null}</> : null}
            {info.me.rank ? <span className="ml-3 text-sm text-muted-foreground">#{info.me.rank} of {info.top.length >= 10 ? "today's players" : info.plays}</span> : null}
          </p>
        )}
        {archive ? (
          <Link to="/daily" className="mt-5 block w-full rounded-xl bg-primary py-4 text-lg font-bold text-primary-foreground shadow-lg hover:brightness-110">â–¶ Today's challenge</Link>
        ) : account ? (
          <button type="button" onClick={share} disabled={sharing || shared || !!info?.me?.shared || !result}
            className="btn-shine mt-5 w-full rounded-xl bg-primary py-4 text-lg font-bold text-primary-foreground shadow-[0_10px_30px_-12px_var(--primary)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60">
            {shared || info?.me?.shared ? "âœ“ Shared in the comments" : sharing ? "Sharingâ€¦" : !result ? "Saving your resultâ€¦" : "Share my result in the comments"}
          </button>
        ) : (
          <button type="button" onClick={() => signIn("/daily")} className="mt-5 w-full rounded-xl border border-primary py-3 font-semibold text-primary">
            Log in to Reddit to keep a streak and share your result
          </button>
        )}
        {info && <p className="mt-3 text-sm text-muted-foreground">Next challenge in <b><Countdown ms={info.nextInMs} /></b>. A new post goes up every day.</p>}
      </div>

      {info && info.top.length > 0 && (
        <div className="glass mx-auto mt-6 rounded-2xl p-5 text-left">
          <h3 className="mb-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">{archive ? `Top players on #${state.daily}` : "Today's top players"} Â· {info.plays} played</h3>
          <ol className="space-y-1.5">
            {info.top.map((r) => (
              <li key={r.id} className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${r.id === account?.id ? "bg-primary/20 ring-1 ring-primary" : "bg-secondary/50"}`}>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="w-6 shrink-0 text-right">{`${r.rank}.`}</span>
                  {r.avatar_url ? <img src={r.avatar_url} alt="" className="h-7 w-7 shrink-0 rounded-full bg-secondary object-cover" /> : <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/30 text-xs font-bold">{r.username.slice(0, 1).toUpperCase()}</span>}
                  <span className="truncate">u/{r.username}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3"><span className="hidden sm:inline"><Marks marks={r.marks} size="sm" animate={false} /></span><b>{r.score}</b></span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {deck.length > 0 && <DailyCards deck={deck} marks={Array.from(marks)} stats={info?.stats ?? []} />}
      {info && info.streaks.length > 0 && <StreakBoard rows={info.streaks} meId={account?.id} />}
      <SimilarityMeter seen={deck} />
      <TrapWords missed={missed} />
      <nav aria-label="What next" className="mt-8 flex flex-wrap justify-center gap-2">
        <Link to="/" className="rounded-xl bg-secondary px-5 py-3 font-semibold hover:ring-2 hover:ring-primary">Play live with friends</Link>
        {account && <Link to="/me" className="glass rounded-xl px-5 py-3 font-semibold hover:ring-2 hover:ring-primary">My trap words</Link>}
        <Link to="/words" className="glass rounded-xl px-5 py-3 font-semibold hover:ring-2 hover:ring-primary">Add a word</Link>
      </nav>
    </motion.div>
  );
}

/** "62% got this right today": how everyone did on the card that was just revealed. */
function DailyCardStat({ day, round, relation }: { day: number; round: number; relation?: string | undefined }) {
  const [stat, setStat] = useState<CardStat | null>(null);
  useEffect(() => {
    let alive = true;
    setStat(null);
    // Your own answer is counted a moment after the reveal.
    const t = setTimeout(() => { void getDaily(day).then((d) => { if (alive) setStat(d.stats[round - 1] ?? null); }).catch(() => {}); }, 900);
    return () => { alive = false; clearTimeout(t); };
  }, [day, round]);
  if (!stat?.n) return null;
  const right = percent(stat.right, stat.n), trap = percent(stat.trap, stat.n);
  return (
    <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass relative z-20 mx-auto mb-4 w-fit max-w-xl rounded-full px-5 py-2 text-center text-sm">
      <b>{right}%</b> of today's players got this right{relation !== "true" && trap ? <> Â· <b>{trap}%</b> fell for the trap</> : null}
    </motion.p>
  );
}

/** Today's five cards with your mark and how everyone did. */
function DailyCards({ deck, marks, stats }: { deck: Word[]; marks: string[]; stats: CardStat[] }) {
  return (
    <div className="glass mx-auto mt-6 rounded-2xl p-5 text-left">
      <h3 className="mb-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">The cards Â· how everyone did</h3>
      <ol className="space-y-3">
        {deck.map((w, i) => {
          const st = stats[i], right = st ? percent(st.right, st.n) : null, trap = st ? percent(st.trap, st.n) : null;
          return (
            <li key={w.id} className="flex items-start gap-3">
              <span className="mt-2 shrink-0">{marks[i] ? <Marks marks={marks[i]!} size="md" animate={false} /> : <span className="block h-5 w-5 rounded-md bg-secondary" />}</span>
              <span className="shrink-0 whitespace-nowrap font-['Noto_Serif_JP'] text-2xl font-semibold">{w.form}</span>
              <span className="min-w-0 text-sm">
                <b>JP</b> {w.ja} Â· <b>ZH</b> {w.zh} <span className="text-muted-foreground">Â· {RELATION_LABEL[w.relation as keyof typeof RELATION_LABEL] ?? w.relation}</span>
                {w.by && <span className="block text-xs text-primary">Community word of the day by u/{w.by}</span>}
                {right !== null && <span className="block text-xs text-muted-foreground">{right}% got it right{w.relation !== "true" && trap ? ` Â· ${trap}% fell for the trap` : ""}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The longest daily streaks. */
function StreakBoard({ rows, meId }: { rows: { rank: number; id: string; username: string; avatar_url: string | null; best: number; current: number }[]; meId?: string | undefined }) {
  return (
    <div className="glass mx-auto mt-6 rounded-2xl p-5 text-left">
      <h3 className="mb-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">Longest streaks</h3>
      <ol className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.id} className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${r.id === meId ? "bg-primary/20 ring-1 ring-primary" : "bg-secondary/50"}`}>
            <span className="flex min-w-0 items-center gap-2">
              <span className="w-6 shrink-0 text-right">{r.rank}.</span>
              {r.avatar_url ? <img src={r.avatar_url} alt="" className="h-7 w-7 shrink-0 rounded-full bg-secondary object-cover" /> : <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/30 text-xs font-bold">{r.username.slice(0, 1).toUpperCase()}</span>}
              <span className="truncate">u/{r.username}</span>
            </span>
            <span className="shrink-0 text-right"><b>{r.best} {r.best === 1 ? "day" : "days"}</b>{r.current > 0 && r.current < r.best ? <span className="text-xs text-muted-foreground"> Â· now {r.current}</span> : null}</span>
          </li>
        ))}
      </ol>
    </div>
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
    <div className="room-notice glass mx-auto mt-20 max-w-md rounded-3xl p-8 text-center">
      {spinner && <div className="mb-4 flex justify-center"><Spinner label="Connecting…" /></div>}
      <h2 className="text-3xl font-bold">{title}</h2>
      <p className="mt-3 text-muted-foreground">{body}</p>
      {link && <Link to="/" className="room-notice-btn mt-6 inline-block rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground">Back to the lobby</Link>}
    </div>
  );
}

/** Swoosh when a card is dealt, ticks in the last 5 seconds, chime or buzzer on the reveal. */
function useSoundEffects(state: RoomState, meId: string) {
  const { s } = useSettings();
  useEffect(() => { setSfxMuted(s.muted); }, [s.muted]);
  const meP = state.players.find((p) => p.id === meId);
  const wasOverheated = useRef(false);
  useEffect(() => {
    if (meP?.slotLockedCard && !wasOverheated.current) {
      playOverheatSizzle();
      wasOverheated.current = true;
    } else if (!meP?.slotLockedCard) {
      wasOverheated.current = false;
    }
  }, [meP?.slotLockedCard]);
  useEffect(() => {
    if (state.phase === "question") {
      playSwoosh();
      if (state.hiddenFrom && state.round === state.hiddenFrom) playDark(); // the scores just went dark
    }
    if (state.phase === "reveal" && meP?.role === "player") {
      const right = state.recallAssembly?.enabled ? (meP.assembledWord ?? "") === (state.word?.form ?? "") : (meP.choice !== null && meP.choice === state.correct);
      if (right) { playCorrect(); if ((meP.streak ?? 0) >= 2) playStreak(meP.streak ?? 2); } else playWrong();
    }
    if (state.phase === "final" && meP) {
      const top = Math.max(...state.players.map((p) => p.score));
      playFinale(meP.score === top && top > 0);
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
      <DialogTrigger className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground">Rules</DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display text-3xl">Rules</DialogTitle></DialogHeader>
        <HowToPlay compact />
      </DialogContent>
    </Dialog>
  );
}

function CopyLink({ code }: { code: string }) {
  const copy = async () => {
    try { await showShareSheet({ data: code, title: "Join my Tandem game", text: `Join my Tandem game â€” room code: ${code}` }); }
    catch { toast(`Room code: ${code}`); }
  };
  return <KitButton variant="plank" icon="chat" name="Copy invite link" testId="copy-invite" onClick={() => void copy()}>Invite</KitButton>;
}

/** The words that tricked this player in this game; signed-in players can practice them. */
/** After the results: play again (main action), or go see the leaderboard, your trap words or the word pool. */
function WhatNext({ dir, practice }: { dir: Direction; practice: boolean }) {
  const { me } = useAuth();
  const link = "glass rounded-xl px-4 py-2.5 text-sm font-semibold transition hover:ring-2 hover:ring-primary";
  return (
    <nav aria-label="What next" className="mt-8 flex flex-col items-center gap-4 pb-10">
      <Link to="/" className="rounded-xl bg-primary px-10 py-4 text-lg font-bold text-primary-foreground shadow-lg hover:brightness-110">Play again</Link>
      <div className="flex flex-wrap justify-center gap-2">
        {/* Opens the board for the direction you just played, where your row is highlighted. */}
        <Link to="/leaderboard" search={{ direction: dir }} className={link}>{me && !practice ? "See your rank" : "Leaderboard"}</Link>
        {me && <Link to="/me" className={link}>My trap words</Link>}
        <Link to="/words" className={link}>Word pool</Link>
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
        <span className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Practice game</span>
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
        <p className="mt-2 text-sm text-success">âœ“ Mastered and off your list: <span className="font-['Noto_Serif_JP'] text-base">{mastered.join("ã€")}</span></p>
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
  if (!missed.length) return <p className="glass mx-auto mt-6 rounded-2xl p-5">Not a single trap caught you. Impressive!</p>;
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
            <span className="min-w-0 text-sm"><b>JP</b> {w.ja} Â· <b>ZH</b> {w.zh}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border/50 pt-4 text-sm">
        {me ? (
          <>
            <span className="text-muted-foreground">Saved to your trap list.</span>
            <button onClick={practice} disabled={busy} className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50">{busy ? "Dealingâ€¦" : isPractice ? "Practice again" : "Practice my traps"}</button>
            <Link to="/me" className="underline">See all</Link>
          </>
        ) : (
          <>
            <span className="text-muted-foreground">Log in to Reddit to save these and practice them later.</span>
            <button onClick={() => signIn("/me")} className="rounded-lg border border-primary px-4 py-2 font-semibold text-primary">Log in to Reddit</button>
          </>
        )}
      </div>
    </div>
  );
}



