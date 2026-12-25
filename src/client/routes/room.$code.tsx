import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { HowToPlay } from "@/components/HowToPlay";
import { SettingsSheet } from "@/components/SettingsSheet";
import { Spinner } from "@/components/Spinner";
import { useAuth } from "@/lib/auth";
import { context, showShareSheet } from "@/lib/devvit-shim";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { HandPointer } from "@/components/HandPointer";
import { Cinematic, RevealFlare } from "@/components/Cinematic";
import { PageCard } from "@/components/PageCard";
import { Deck } from "@/components/Deck";
import { LINES, speak, SPICY_EN, CLEAN_OUTRO_REMATCH, type SpeakDelivery, type SpeakResult } from "@/lib/host";
import { useSettings } from "@/lib/settings";
import { createRoom, useRoom, wordOf, TOTAL_ROUNDS, REACTIONS, REVEAL_BEAT1_SECONDS, SLOT_PERK, SLOT_COOLDOWN_MS, type Ink, type Player, type Reaction, type RoomState, type BellCurve, type BombState } from "@/lib/room";
import type { Word } from "@/lib/words";
import { playClue, playCorrect, playDark, playFinale, playStreak, playSwoosh, playTick, playWrong, setSfxMuted, playHorrorHatchCue } from "@/utils/soundEffects.js";
import { RELATION_LABEL, personalFact } from "@/lib/words";
import { similarity, similaritySentence, type Direction } from "@/lib/content";
import { SiteNav } from "@/components/PageShell";
import { MASTER_AFTER } from "@/lib/api";
import { HINT_COST, HINT_LABEL, HINT_ORDER, ITEM_COST, eliminated, pointsFor, streakBonus, type HintKind } from "@/lib/hints";
import { generateContextSentence, generateLanguageMnemonic, type AiResult } from "@/lib/ai";
import { getDaily, percent, shareDaily, untilNext, type CardStat, type DailyInfo } from "@/lib/daily";
import table from "@/assets/table-felt.jpg";
import { Countdown, Flame, Marks } from "@/components/DailyBits";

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

/** Horror monster SVG shown inside opened floor hatches and during 0% Lantern blackout. */
function MonsterFace() {
  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24 drop-shadow-[0_0_16px_rgba(239,68,68,0.85)]" aria-hidden="true">
      <defs>
        <radialGradient id="mh-glow" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#3f0d12" />
          <stop offset="70%" stopColor="#120407" />
          <stop offset="100%" stopColor="#050102" />
        </radialGradient>
      </defs>
      <path d="M22 36 L10 10 L34 26 Z" fill="#2a0a0f" stroke="#7f1d1d" strokeWidth="2" />
      <path d="M78 36 L90 10 L66 26 Z" fill="#2a0a0f" stroke="#7f1d1d" strokeWidth="2" />
      <ellipse cx="50" cy="54" rx="34" ry="38" fill="url(#mh-glow)" stroke="#991b1b" strokeWidth="2" />
      <ellipse cx="36" cy="46" rx="8" ry="5" fill="#ef4444" />
      <circle cx="36" cy="46" r="2.2" fill="#fff7ed" />
      <ellipse cx="64" cy="46" rx="8" ry="5" fill="#ef4444" />
      <circle cx="64" cy="46" r="2.2" fill="#fff7ed" />
      <path d="M28 66 Q50 84 72 66 Q50 74 28 66 Z" fill="#450a0a" stroke="#f87171" strokeWidth="1.5" />
      <path d="M34 68 L37 74 L41 69 L45 75 L50 70 L55 75 L59 69 L63 74 L66 68" fill="none" stroke="#fef2f2" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/** Compact Doom-style SVG mugshot portrait reacting to live Horror state codes (0..4):
 *  0 = calm idle, 1 = glance left, 2 = glance right, 3 = stressed/low lantern, 4 = hit/blackout. */
function MugshotFace({ code, lowLantern }: { code: number; lowLantern: boolean }) {
  const pupilShiftX = code === 1 ? -2.8 : code === 2 ? 2.8 : 0;
  const hit = code === 4;
  const stressed = code === 3 || lowLantern;
  const frameStroke = hit ? "#ef4444" : stressed ? "#10b981" : code === 1 || code === 2 ? "#f59e0b" : "#a16207";
  const eyeColor = hit ? "#fca5a5" : stressed ? "#d1fae5" : "#fef3c7";
  return (
    <svg
      viewBox="0 0 48 48"
      className={`h-11 w-11 shrink-0 rounded-lg bg-zinc-950/95 shadow-inner ${hit ? "animate-pulse" : ""}`}
      aria-hidden="true"
      data-testid="horror-mugshot-eyes"
      data-state={code}
      style={{ border: `2px solid ${frameStroke}` }}
    >
      {/* Subtle portrait background glow */}
      <rect x="0" y="0" width="48" height="48" rx="6" fill={hit ? "#3b0a0a" : stressed ? "#052e16" : "#18181b"} />
      {/* Hair / hood silhouette */}
      <path d="M11 22 C11 10, 37 10, 37 22 L37 18 C34 13, 14 13, 11 18 Z" fill="#27272a" />
      {/* Head / face */}
      <ellipse cx="24" cy="25" rx="11.5" ry="13" fill={hit ? "#fca5a5" : stressed ? "#d6c7b2" : "#e7c9a9"} stroke="#52525b" strokeWidth="1" />
      {/* Brows */}
      {stressed || hit ? (
        <>
          <line x1="15" y1="18" x2="21.5" y2="20.5" stroke="#27272a" strokeWidth="2" strokeLinecap="round" />
          <line x1="33" y1="18" x2="26.5" y2="20.5" stroke="#27272a" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <line x1="15.5" y1="19.5" x2="21" y2="19.5" stroke="#3f3f46" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="27" y1="19.5" x2="32.5" y2="19.5" stroke="#3f3f46" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {/* Eyes */}
      {hit ? (
        <>
          <path d="M16.5 21.5 L20.5 25.5 M20.5 21.5 L16.5 25.5" stroke="#991b1b" strokeWidth="2" strokeLinecap="round" />
          <path d="M27.5 21.5 L31.5 25.5 M31.5 21.5 L27.5 25.5" stroke="#991b1b" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="18.5" cy="23.5" rx={stressed ? 3.2 : 2.8} ry={stressed ? 2.8 : 2.1} fill={eyeColor} stroke="#18181b" strokeWidth="0.8" />
          <circle cx={18.5 + pupilShiftX * 0.55} cy="23.5" r={stressed ? 1.15 : 1.35} fill="#09090b" />
          <ellipse cx="29.5" cy="23.5" rx={stressed ? 3.2 : 2.8} ry={stressed ? 2.8 : 2.1} fill={eyeColor} stroke="#18181b" strokeWidth="0.8" />
          <circle cx={29.5 + pupilShiftX * 0.55} cy="23.5" r={stressed ? 1.15 : 1.35} fill="#09090b" />
        </>
      )}
      {/* Nose */}
      <path d="M24 25 L23 28.5 L25 28.5" fill="none" stroke="#92400e" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
      {/* Mouth */}
      {hit ? (
        <ellipse cx="24" cy="33" rx="4.2" ry="2.8" fill="#450a0a" stroke="#991b1b" strokeWidth="1" />
      ) : stressed ? (
        <path d="M19 33 Q24 30.5 29 33 Q24 35.5 19 33 Z" fill="#3f3f46" />
      ) : code === 1 || code === 2 ? (
        <line x1="20.5" y1="32.5" x2="27.5" y2="32.5" stroke="#52525b" strokeWidth="1.5" strokeLinecap="round" />
      ) : (
        <path d="M20 32.5 Q24 34 28 32.5" fill="none" stroke="#52525b" strokeWidth="1.4" strokeLinecap="round" />
      )}
    </svg>
  );
}

function HorrorModeLayer({ state, onPeek }: { state: RoomState; onPeek: (side: "left" | "right" | null) => void }) {
  const isPeekingRef = useRef<"left" | "right" | null>(null);
  if (!state.horrorMode) return null;
  const rawLantern = state.lanternPct ?? 100;
  const lantern = Math.max(0, Math.min(100, rawLantern));
  const lanternDisplay = Math.round(lantern);
  const isReveal = state.phase === "reveal";
  const peekSide = isReveal ? null : (state.activePeekSide ?? null);
  const lowLantern = !isReveal && lantern > 0 && lantern < 25;
  const blackout = !isReveal && lantern === 0;
  const monsterSide = !isReveal && state.mugshotState?.active ? state.mugshotState.side : null;
  const caught = !isReveal && Boolean(state.mugshotState?.caught);
  const mugCode = state.mugshotStateCode ?? (monsterSide === "left" ? 1 : monsterSide === "right" ? 2 : lantern < 25 ? 3 : 0);

  // Continuous progressive outer-edge darkness from 100% -> 0% while keeping the center
  // CJK word card and answer cards readable (per v2 GDD Section 9).
  const darkness = Math.max(0, Math.min(1, (100 - lantern) / 100));
  const vignetteScale = isReveal ? 0.65 : 1;
  const edgeAlpha = Math.min(0.92, darkness * 1.15 * vignetteScale);
  const midAlpha = Math.min(0.68, Math.pow(darkness, 1.15) * 0.85 * vignetteScale);
  const centerAlpha = Math.min(0.28, Math.pow(darkness, 2) * 0.35 * vignetteScale);
  const hue = lantern < 35 ? "2, 22, 14" : "4, 8, 6";

  const startPeek = (side: "left" | "right") => {
    if (isReveal) return;
    isPeekingRef.current = side;
    playHorrorHatchCue(side, "creak");
    onPeek(side);
  };
  const endPeek = () => {
    if (!isPeekingRef.current) return;
    const prev = isPeekingRef.current;
    isPeekingRef.current = null;
    playHorrorHatchCue(prev, "rattle");
    onPeek(null);
  };

  return (
    <>
      {/* Continuous progressive Lantern darkness vignette — visibly darker below 50%, readable center */}
      {lantern < 96 && (
        <div
          aria-hidden
          data-testid="horror-lantern-vignette"
          className="pointer-events-none fixed inset-0 z-20 transition-all duration-300"
          style={{
            background: `radial-gradient(ellipse at 50% 42%, rgba(${hue}, ${centerAlpha.toFixed(3)}) 0%, rgba(${hue}, ${centerAlpha.toFixed(3)}) 28%, rgba(${hue}, ${midAlpha.toFixed(3)}) 62%, rgba(${hue}, ${edgeAlpha.toFixed(3)}) 100%)`,
          }}
        />
      )}

      {/* Centered top Lantern readout + Doom-style SVG mugshot portrait */}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed left-1/2 top-14 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-xl px-3 py-1.5 shadow-lg backdrop-blur-md sm:top-2.5 ${
          lowLantern || blackout
            ? "bg-emerald-950/90 text-emerald-200 ring-1 ring-emerald-400/50"
            : lantern < 50
              ? "bg-zinc-950/90 text-amber-200 ring-1 ring-amber-500/45"
              : "bg-black/65 text-amber-100 ring-1 ring-amber-400/30"
        }`}
      >
        <MugshotFace code={mugCode} lowLantern={lantern < 35} />
        <div className="flex min-w-[110px] flex-col gap-1">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums leading-none">
            <span>Lantern</span>
            <span className={lantern < 35 ? "text-emerald-300" : lantern < 60 ? "text-amber-300" : "text-amber-100"}>
              {lanternDisplay}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className={`h-full transition-all duration-300 ${
                lantern < 25 ? "bg-emerald-400" : lantern < 50 ? "bg-amber-500" : "bg-amber-300"
              }`}
              style={{ width: `${lantern}%` }}
            />
          </div>
          {caught && <span className="text-[10px] font-bold text-emerald-300">+15% Monster caught!</span>}
        </div>
      </div>

      {/* Left/Right edge threat glow so player knows which edge to press-and-hold */}
      {monsterSide === "left" && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-y-0 left-0 z-20 w-20 animate-pulse bg-gradient-to-r from-red-600/55 to-transparent"
        />
      )}
      {monsterSide === "right" && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-y-0 right-0 z-20 w-20 animate-pulse bg-gradient-to-l from-red-600/55 to-transparent"
        />
      )}

      {/* Left & Right edge peek strips + subtle visible Hatch tabs during question phase */}
      {!isReveal && (
        <>
          <div
            aria-label="Hold left hatch to peek for monster"
            data-testid="horror-edge-left"
            title="Hold left hatch to peek for monster"
            onPointerDown={() => startPeek("left")}
            onPointerUp={endPeek}
            onPointerLeave={endPeek}
            onPointerCancel={endPeek}
            className="fixed inset-y-0 left-0 z-40 flex w-12 cursor-pointer touch-none select-none items-center justify-start"
          >
            <span
              className={`pointer-events-none ml-0.5 flex flex-col items-center gap-0.5 rounded-r-lg border border-l-0 px-1 py-3 text-[10px] font-bold uppercase tracking-widest shadow-md backdrop-blur-sm transition ${
                monsterSide === "left"
                  ? "animate-pulse border-red-400 bg-red-950/90 text-red-200"
                  : peekSide === "left"
                    ? "border-amber-400 bg-amber-950/90 text-amber-200"
                    : "border-white/20 bg-black/55 text-white/75"
              }`}
              style={{ writingMode: "vertical-rl" }}
            >
              {monsterSide === "left" ? "⚠ Peek" : "‹ Hatch"}
            </span>
          </div>
          <div
            aria-label="Hold right hatch to peek for monster"
            data-testid="horror-edge-right"
            title="Hold right hatch to peek for monster"
            onPointerDown={() => startPeek("right")}
            onPointerUp={endPeek}
            onPointerLeave={endPeek}
            onPointerCancel={endPeek}
            className="fixed inset-y-0 right-0 z-40 flex w-12 cursor-pointer touch-none select-none items-center justify-end"
          >
            <span
              className={`pointer-events-none mr-0.5 flex flex-col items-center gap-0.5 rounded-l-lg border border-r-0 px-1 py-3 text-[10px] font-bold uppercase tracking-widest shadow-md backdrop-blur-sm transition ${
                monsterSide === "right"
                  ? "animate-pulse border-red-400 bg-red-950/90 text-red-200"
                  : peekSide === "right"
                    ? "border-amber-400 bg-amber-950/90 text-amber-200"
                    : "border-white/20 bg-black/55 text-white/75"
              }`}
              style={{ writingMode: "vertical-rl" }}
            >
              {monsterSide === "right" ? "⚠ Peek" : "Hatch ›"}
            </span>
          </div>
        </>
      )}

      {/* Left Floor Hatch */}
      <div
        aria-hidden
        className={`pointer-events-none fixed bottom-0 left-0 z-30 flex h-48 w-36 flex-col items-center justify-center rounded-tr-3xl border-r-2 border-t-2 border-red-900/70 bg-gradient-to-t from-black via-zinc-950 to-zinc-900/95 shadow-2xl transition-transform duration-200 ${
          peekSide === "left" ? "translate-x-0 translate-y-0" : "-translate-x-full translate-y-full"
        }`}>
        {monsterSide === "left" ? (
          <MonsterFace />
        ) : (
          <span className="text-xs text-muted-foreground">Empty hatch</span>
        )}
      </div>

      {/* Right Floor Hatch */}
      <div
        aria-hidden
        className={`pointer-events-none fixed bottom-0 right-0 z-30 flex h-48 w-36 flex-col items-center justify-center rounded-tl-3xl border-l-2 border-t-2 border-red-900/70 bg-gradient-to-t from-black via-zinc-950 to-zinc-900/95 shadow-2xl transition-transform duration-200 ${
          peekSide === "right" ? "translate-x-0 translate-y-0" : "translate-x-full translate-y-full"
        }`}>
        {monsterSide === "right" ? (
          <MonsterFace />
        ) : (
          <span className="text-xs text-muted-foreground">Empty hatch</span>
        )}
      </div>

      {lowLantern && (
        <div
          aria-hidden
          data-testid="horror-low-lantern-tint"
          className="pointer-events-none fixed inset-0 z-30 bg-emerald-950/30 ring-inset ring-8 ring-emerald-500/25 transition-opacity duration-300"
        />
      )}
      {blackout && (
        <div
          aria-hidden
          data-testid="horror-blackout-overlay"
          className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/85 animate-pulse"
        >
          <MonsterFace />
        </div>
      )}
    </>
  );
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
  const { state, start, next, hostDone, choose, sendChat, takeHint, ink, throwBomb, buyShield, rematch, reactions, react, revealMode, revealAction, usePerk, spinSlot, fireBomb, movePaddle, horrorPeek, submitRecallAssembly, hitRaidBoss, overclockSpin, castRevealVote, toggleVow2, toggleVow3, assignFate, respondLetItHit } = useRoom(code, me);
  const meP = state.players.find((p) => p.id === me.id);
  const isSpectator = meP?.role === "spectator";
  const [chatOpen, setChatOpen] = useChatOpen();
  // A daily challenge is played alone: no table chat.
  const showChat = state.phase !== "final" && state.phase !== "connecting" && state.phase !== "missing" && !isSpectator && !state.daily;
  const activeHex: "HEAVY_CURSOR" | "INVERTED_CONTROLS" | null =
    state.phase === "question" && meP?.choice === null && meP?.cursorHex && Date.now() < meP.cursorHex.until
      ? meP.cursorHex.type : null;
  useHostVoice(state, me.id, name, hostDone);
  useSoundEffects(state, me.id);

  return (
    <main className="no-cursor relative min-h-screen overflow-hidden">
      <HandPointer />
      <HorrorModeLayer state={state} onPeek={horrorPeek} />
      <CineLayer state={state} meId={me.id} />
      <img src={table} alt="" className="camera-push absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-transparent to-background/80" />

      {/* The game is over: show the site menu again. During a game it stays hidden so nobody leaves by accident. */}
      {state.phase === "final" ? <SiteNav /> : (
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <div className="flex items-baseline gap-3">
          <Link to="/" className="font-display text-2xl font-bold gold-text whitespace-nowrap shrink-0">Tandem</Link>
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {state.daily ? (
              <>Daily #{state.daily}{state.archive ? " · Replay" : ""}</>
            ) : (
              <>Room <b className="tracking-wider text-foreground">{code}</b></>
            )}
            {state.practice ? " · Practice" : ""}
            {isSpectator ? " · Watching" : ""}
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <RulesButton />
          <button
            type="button"
            onClick={() => set({ muted: !s.muted })}
            className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
            aria-label={s.muted ? "Turn sound on" : "Turn sound off"}
          >
            {s.muted ? "Muted" : "Sound"}
          </button>
          <SettingsSheet />
        </div>
      </header>
      )}

      {/* Bottom padding below lg so the chat tab and reaction button never sit over the last answers.
          On wide screens the table moves right while the chat is open, so the chat never covers an answer.
          On very wide screens there is room on both sides, so the table stays centred. */}
      <div className={`relative z-10 pb-24 lg:pb-0 ${state.horrorMode ? "pt-12 sm:pt-4" : ""} ${chatOpen && showChat && (state.phase === "question" || state.phase === "reveal") ? "xl:pl-[22rem] 2xl:pr-[22rem]" : ""}`}>
        {state.phase === "connecting" && <Notice title="Connecting…" body="Setting up the table." spinner />}
        {state.phase === "missing" && <Notice title="Room not found" body="Check the code with your friend, or create a new room." link />}
        {state.phase === "waiting" && <Waiting state={state} onStart={start} isCreator={state.creatorId === me.id} />}
        {(state.phase === "question" || state.phase === "reveal") &&
          (isSpectator
            ? <SpectatorView state={state} meName={name} onChat={sendChat} />
            : <PlayerView state={state} meId={me.id} meName={name} onChoose={choose} onHint={takeHint} ink={ink} onBomb={throwBomb} onShield={buyShield} onSpin={spinSlot} onFireBomb={fireBomb} onMovePaddle={movePaddle} hex={activeHex} onSubmitRecallAssembly={submitRecallAssembly} hitRaidBoss={hitRaidBoss} onOverclockSpin={overclockSpin} onToggleVow3={toggleVow3} onVote={castRevealVote} onNext={next} onRevealAction={revealAction} onUsePerk={usePerk} onToggleVow2={toggleVow2} onAssignFate={assignFate} onRespondLetItHit={respondLetItHit} />
        )
        }
        {state.phase === "reveal" && state.daily && !state.archive && <DailyCardStat day={state.daily} round={state.round} relation={state.word?.relation} />}
        {state.phase === "reveal" && isSpectator && <NextBar state={state} meId={me.id} onNext={next} />}
        {showChat && <PlayerChat chat={state.chat} onSend={sendChat} open={chatOpen} setOpen={setChatOpen} />}
        {state.phase === "final" && (state.daily ? <DailyFinal state={state} meId={me.id} /> : <Final state={state} meId={me.id} onRematch={rematch} />)}
      </div>
      {["waiting", "question", "reveal", "final"].includes(state.phase) && !state.daily && <ReactionBar reactions={reactions} onReact={react} />}
    </main>
  );
}

function useHostVoice(state: RoomState, meId: string, name: string, hostDone: (round: number) => void) {
  const { s } = useSettings();
  const L = LINES[s.lang];
  // The card's word is read in the language it's shown in (the Chinese form for Chinese-direction players).
  const say = useCallback(
    (text: string, opts: { isBluffOrTease?: boolean; onDone?: () => void } = {}): Promise<SpeakResult> => {
      if (s.muted) {
        opts.onDone?.();
        return Promise.resolve({ ok: false, usedFallback: false });
      }
      const secondsLeft = state?.deadline ? Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000)) : undefined;
      const delivery: SpeakDelivery = {
        tone: s.hostTone,
        round: state.round,
        totalRounds: state.total ?? 10,
      };
      if (secondsLeft !== undefined) delivery.secondsLeft = secondsLeft;
      const p = speak(text, s.lang, s.voice, s.muted, state.view === "zh" ? "zh" : "ja", delivery, opts.isBluffOrTease);
      opts.onDone?.();
      return p;
    },
    [s.muted, s.hostTone, s.lang, s.voice, state?.deadline, state.round, state.total],
  );

  // Wire SPICY_EN / CLEAN_OUTRO_REMATCH cues on round start, final-5s, reveal, and Card 10.
  const spokenCueRef = useRef<string>("");
  useEffect(() => {
    if (!state || s.muted) return;
    const secondsLeft = state.deadline ? Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000)) : null;
    const isSpicy = s.hostTone === "spicy";

    if (state.phase === "question" && !state.reading && secondsLeft === 5) {
      const key = `${state.code}:${state.round}:final5`;
      if (spokenCueRef.current !== key) {
        spokenCueRef.current = key;
        say(isSpicy ? SPICY_EN.final5s() : "Five seconds left—lock it in!");
      }
    } else if (state.phase === "reveal" && state.word?.relation === "false") {
      const key = `${state.code}:${state.round}:reveal`;
      if (spokenCueRef.current !== key) {
        spokenCueRef.current = key;
        say(isSpicy ? SPICY_EN.trapReveal() : "Classic false friend trap—check the meaning!", { isBluffOrTease: true });
      }
    } else if (state.phase === "final" && state.round >= (state.total ?? 10)) {
      const key = `${state.code}:final:outro`;
      if (spokenCueRef.current !== key) {
        spokenCueRef.current = key;
        say(isSpicy ? SPICY_EN.outroRematch(name) : CLEAN_OUTRO_REMATCH(name));
      }
    }
  }, [state, s.muted, s.hostTone, say]);
  const meP = state.players.find((p) => p.id === meId);
  const prevRole = useRef<string | undefined>(undefined);
  const warned = useRef<string>("");
  // True while the host reads the card aloud: short announcements wait instead of cutting it off.
  const reading = useRef(false);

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
      reading.current = true;
      say(`${L.round(round)} ${L.question(state.view === "zh" ? w.zhForm : w.form, state.options)}`).finally(() => { reading.current = false; hostDone(round); });
    } else if (state.phase === "question") {
      hostDone(state.round);
    }
    if (state.phase !== "question") reading.current = false;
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
  const good = reveal && meP?.role === "player" ? meP.choice === (state.view === "zh" ? (state.zh?.correct ?? -1) : state.correct) : null;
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

const CHAT_EMOJI = ["😀", "😂", "🤣", "😅", "😊", "😍", "😎", "🤔", "😮", "😱", "😭", "😡", "🥳", "🤯", "😴", "🙈", "👍", "👎", "👏", "🙏", "💪", "🔥", "💯", "🎉", "❤️", "💔", "✨", "💣", "🛡️", "🏆", "🍀", "🀄"];

/** An emoji button for the chat box: pick one and it is added to your message. */
function EmojiPicker({ onPick }: { onPick: (e: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Add an emoji" aria-expanded={open}
        className="rounded-lg border border-input px-2 text-lg leading-none hover:bg-secondary">😊</button>
      {open && (
        <div role="dialog" aria-label="Emoji" className="absolute bottom-full left-0 z-50 mb-2 grid w-64 border border-border bg-background/95 backdrop-blur grid-cols-8 gap-0.5 rounded-xl p-2 shadow-xl">
          {CHAT_EMOJI.map((e) => (
            <button key={e} type="button" onClick={() => { onPick(e); setOpen(false); }} aria-label={e}
              className="rounded-md p-1 text-xl transition hover:scale-125 hover:bg-secondary">{e}</button>
          ))}
        </div>
      )}
    </>
  );
}

/** A phone held sideways (matches the `short:` CSS variant). */
function useShortScreen() {
  const [short, setShort] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(orientation: landscape) and (max-height: 500px)");
    const on = () => setShort(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return short;
}

/** Whether the table chat is open. It is open only on wide screens, where the table moves aside for it.
    Inside Reddit the game window can be resized (full screen, desktop, phone), so it follows the width. */
function useChatOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const on = () => setOpen(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return [open, setOpen] as const;
}

function PlayerChat({ chat, onSend, open, setOpen }: { chat: RoomState["chat"]; onSend: (t: string) => void; open: boolean; setOpen: (o: boolean) => void }) {
  const [msg, setMsg] = useState("");
  const list = chat;
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [list.length, open]);
  return (
    <aside className={`glass fixed bottom-4 left-4 z-30 ${open ? "w-[min(20rem,calc(100vw-2rem))] rounded-2xl" : "w-auto rounded-full md:rounded-2xl short:rounded-full!"}`}>
      {/* Closed on a phone it is a small round 💬 button, so it doesn't cover the answers. */}
      {!open && (
        <button type="button" onClick={() => setOpen(true)} aria-label={`Show table chat (${list.length} messages)`}
          className="relative flex h-12 w-12 items-center justify-center text-2xl md:hidden short:flex!">
          💬{list.length > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">{list.length}</span>}
        </button>
      )}
      <button type="button" onClick={() => setOpen(!open)} className={`w-full items-center justify-between gap-4 px-4 py-3 text-left ${open ? "flex" : "hidden md:flex short:hidden!"}`}>
        <span className="font-bold">Table chat</span>
        <span className="text-xs text-muted-foreground">{open ? "Hide" : `Show (${list.length})`}</span>
      </button>
      {open && (
        <div className="px-4 pb-4">
          <div className="h-40 space-y-1.5 overflow-y-auto text-sm">
            {list.length === 0 && <p className="text-muted-foreground">Say hi to the other players.</p>}
            {list.map((c) => <p key={c.id}><b className="text-primary">{c.name}:</b>{c.channel === "spectators" && <span className="text-xs text-muted-foreground"> (watching)</span>} {c.text}</p>)}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (msg.trim()) { onSend(msg.trim()); setMsg(""); } }} className="relative mt-2 flex gap-2">
            <EmojiPicker onPick={(e) => setMsg((m) => (m + e).slice(0, 300))} />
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
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mx-auto mt-10 max-w-lg px-4 text-center sm:mt-16">
      <h2 className="text-4xl font-bold sm:text-5xl">Ready to play</h2>
      <p className="mt-3 text-sm text-muted-foreground">Share code <b className="tracking-widest text-primary">{state.code}</b> with friends.</p>
      <CopyLink code={state.code} />
      <div className="glass mx-auto mt-8 grid grid-cols-2 gap-3 rounded-2xl p-4 sm:p-5">
        {state.players.map((p, i) => (
          <motion.div key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className={`min-w-0 truncate rounded-xl bg-secondary/50 px-3 py-2.5 text-left text-sm sm:px-4 ${p.online === false ? "opacity-50" : ""}`}>{p.name}<Left p={p} /></motion.div>
        ))}
      </div>
      {isCreator ? (
        <button onClick={() => { setSent(true); onStart(); }} disabled={sent} className="mt-8 rounded-xl bg-primary px-10 py-3.5 text-base font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-60">
          {sent ? <Spinner label="Dealing…" /> : "Start game"}
        </button>
      ) : (
        <p className="mt-8 text-sm text-muted-foreground">Waiting for the host to start…</p>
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

function WordFace({ state, meId, meName, aiRound = 0 }: { state: RoomState; meId: string; meName: string; aiRound?: number }) {
  const w = wordOf(state);
  const { s } = useSettings();
  const reveal = state.phase === "reveal";
  const dir = state.players.find((p) => p.id === meId)?.dir ?? s.dir;
  const showZh = (state.view ?? (dir === "ja2zh" ? "zh" : "ja")) === "zh";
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
    } catch (err) {
      console.error("AI sentence failed:", err);
      toast.error(`AI sentence unavailable right now. (${String((err as Error)?.message ?? err).slice(0, 160)})`);
    } finally { setAiBusy(false); }
  };

  // The AI Hint is a paid clue from the Clues tray (it lowers this card's points); show it once it's taken.
  const aiPaid = !reveal && (aiRound === state.round || !!state.players.find((p) => p.id === meId)?.hints?.includes("ai"));
  const aiAsked = useRef(0);
  useEffect(() => {
    if (aiPaid && aiAsked.current !== state.round) { aiAsked.current = state.round; void handleContext(); }
  }, [aiPaid, state.round]);

  const handleMnemonic = async () => {
    setAiBusy(true);
    try {
      const res = await generateLanguageMnemonic(w.form, w.reading, w.pinyin, w.ja, w.zh, w.relation, fact, s.forceCloud);
      setMnemonicOut(res);
    } catch (err) {
      console.error("AI memory trick failed:", err);
      toast.error(`AI memory trick unavailable right now. (${String((err as Error)?.message ?? err).slice(0, 160)})`);
    } finally { setAiBusy(false); }
  };

  return (
    <div dir="ltr" className="flex h-full min-h-0 flex-col p-5 text-center md:p-6">
      {state.round >= (state.total ?? TOTAL_ROUNDS)
        ? <span className="mx-auto animate-pulse rounded-full bg-primary px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest text-primary-foreground">⭐ Final card · double points</span>
        : <span className="text-xs uppercase tracking-[0.3em] opacity-60">Card {state.round} / {state.total ?? TOTAL_ROUNDS}</span>}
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
          {dir !== "en" && <span className="mt-2 text-sm opacity-70">{showZh ? w.pinyin : w.reading}</span>}
          {dir === "en" && w.zhForm !== w.form && (
            <span className="mt-2 text-sm opacity-80">In {showZh ? "Japanese" : "Chinese"} it is written <b className="font-['Noto_Serif_JP'] text-lg">{showZh ? w.form : w.zhForm}</b></span>
          )}
          <span dir="ltr" className="mt-4 px-2 font-display text-lg italic md:text-xl">What does it mean in {showZh ? "Chinese" : "Japanese"}?</span>
        </div>
      )}

      {/* Question Phase only: Spoiler-Free Context Sentence, shown once the player has paid for the AI Hint clue */}
      {!reveal && (aiPaid || sentenceOut) && (
        <div className="mt-3">
          {!sentenceOut && <p className="animate-pulse text-xs font-semibold">✨ AI is writing your hint…</p>}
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

function Stage({ state, meId, meName, children, side, aiRound = 0 }: { state: RoomState; meId: string; meName: string; children: React.ReactNode; side?: React.ReactNode; aiRound?: number }) {
  const [flipped, setFlipped] = useState(false);
  useEffect(() => { setFlipped(false); const t = setTimeout(() => setFlipped(true), 500); return () => clearTimeout(t); }, [state.round]);
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:flex-row">
      {/* Phones held sideways ("short"): word card on the left, answers on the right, so both fit on one screen. */}
      <div className="min-w-0 flex-1 short:grid short:grid-cols-[auto_minmax(0,1fr)] short:items-start short:gap-4">
        <div className="camera-drift flex items-start justify-center gap-4 pt-4 md:gap-10 short:sticky short:top-2 short:gap-2" style={{ transformOrigin: "50% 100%" }}>
          <div className="hidden md:block short:hidden!"><Deck round={state.round} /></div>
          <motion.div key={state.round} initial={{ x: -260, y: -40, rotate: -12, opacity: 0 }} animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}>
            <PageCard flipped={flipped} className="h-[min(360px,62vh)] w-[min(270px,72vw)] md:h-[420px] md:w-[320px] short:h-[min(340px,calc(100vh-24px))]! short:w-[250px]!" front={null} back={<WordFace state={state} meId={meId} meName={meName} aiRound={aiRound} />} />
          </motion.div>
          <Timer deadline={state.deadline} reveal={state.phase === "reveal"} reading={!!state.reading} />
        </div>
        <div className="min-w-0">{children}</div>
      </div>
      {side}
    </div>
  );
}

function PlayerView({ state, meId, meName, onChoose, onHint, ink, onBomb, onShield, onSpin, onFireBomb, onMovePaddle, hex, onSubmitRecallAssembly, hitRaidBoss, onOverclockSpin, onToggleVow3, onVote, onNext, onRevealAction, onUsePerk, onToggleVow2, onAssignFate, onRespondLetItHit }: { state: RoomState; meId: string; meName: string; onChoose: (i: number) => void; onHint: (k: HintKind) => void; ink: Ink; onBomb: (targetId: string) => void; onShield: () => void; onSpin: () => void; onFireBomb: (lanePct: number) => void; onMovePaddle: (lanePct: number) => void; hex: "HEAVY_CURSOR" | "INVERTED_CONTROLS" | null; onSubmitRecallAssembly: (assembled: string) => void; hitRaidBoss: () => void; onOverclockSpin: () => void; onToggleVow3: (active: boolean) => void; onVote: (v: number) => void; onNext: () => void; onRevealAction: (patch: { lockOnTargetId?: string | null; teamUpId?: string | null }) => void; onUsePerk: () => void; onToggleVow2: (active: boolean) => void; onAssignFate: (perk: string) => void; onRespondLetItHit: (accept: boolean) => void }) {
  const meP = state.players.find((p) => p.id === meId);
  const mine = meP?.choice ?? null;
  const myDisabled = meP?.disabledChoices ?? [];
  // The AI Hint starts on this device at once (so Gemini Nano works offline); the charge goes to the server
  // in the same click, and Socket.IO queues it before the answer if the connection is down.
  const [aiRound, setAiRound] = useState(0);
  const serverUsed = meP?.hints ?? [];
  const used: HintKind[] = aiRound === state.round && !serverUsed.includes("ai") ? [...serverUsed, "ai"] : serverUsed;
  const hint = (k: HintKind) => { playClue(); onHint(k); if (k === "ai") setAiRound(state.round); };
  const reveal = state.phase === "reveal";
  const gone = used.includes("eliminate") && !reveal ? (state.drop ?? eliminated(state.code, state.round, state.correct)) : [];
  // Phones show the answers in a 2×2 grid: keep the tilt and lift small so cards never overlap or get mis-tapped.
  const mobile = useIsMobile(), short = useShortScreen(); // both hooks always run
  const narrow = mobile || short;
  const [myLanePct, setMyLanePct] = useState(50);
  const myTierInfo = state.bellCurve?.byId?.[meId ?? ''];
  const myBombCost = myTierInfo ? Math.max(1, Math.round(ITEM_COST.bomb * (myTierInfo.shopPriceFactor ?? 1))) : ITEM_COST.bomb;
  const canDropFallingBomb =
    !state.daily &&
    !state.practice &&
    state.phase === 'question' &&
    !state.reading &&
    meP?.role === "player" &&
    meP?.choice === null &&
    ((meP?.inkBombCount ?? 0) > 0 || ((meP?.score ?? 0) >= myBombCost && (meP?.bombRound ?? 0) !== state.round));
  // Reveal votes bar (only while revealing)
  const myVote = state.revealVotes?.[meId];
  return (
    <Stage state={state} meId={meId} meName={meName} aiRound={aiRound}>
      {state.bellCurve && !reveal && <BombLane state={state} meId={meId} onMovePaddle={onMovePaddle} />}
      {/* Centered action/status pills (HOLD, Lock-On, Team Up, slot perk, Recall, Vow 2) right below the bomb lane */}
      <Phase1Bits state={state} meId={meId} onRevealAction={onRevealAction} onUsePerk={onUsePerk} onToggleVow2={onToggleVow2} onAssignFate={onAssignFate} onRespondLetItHit={onRespondLetItHit} />
      {state.fateBroadcastMsg && (
        <div className="mx-auto mb-1 max-w-md rounded-full bg-purple-950/80 px-4 py-1 text-center text-xs font-medium text-purple-200 ring-1 ring-purple-400/40">
          {state.fateBroadcastMsg}
        </div>
      )}
      {state.bellCurve && <BellCurveBits state={state} meId={meId} />}
      {state.bellCurve && <SpinSlotButton state={state} meId={meId} onSpin={onSpin} />}
      <OverclockBar meP={meP} disabled={mine !== null || reveal} onOverclockSpin={onOverclockSpin} onToggleVow3={onToggleVow3} />
      {/* Falling Bomb & Paddle Controls (normal live rooms during QUESTION phase) */}
      {!state.daily && !state.practice && state.phase === "question" && !state.reading && meP?.role === "player" && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/60 bg-slate-900/80 px-3 py-2 text-xs">
          <label className="flex items-center gap-2 text-slate-200">
            <span>Paddle / Aim ({myLanePct}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={myLanePct}
              onChange={(e) => {
                const next = Number(e.target.value);
                setMyLanePct(next);
                void onMovePaddle(next);
              }}
              className="w-28 accent-amber-400"
            />
          </label>

          <div className="flex items-center gap-2">
            {(state.bombState?.queue?.length ?? 0) > 0 && (
              <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-amber-300">
                💣 +{state.bombState!.queue.length} Queued
              </span>
            )}
            <button
              type="button"
              disabled={!canDropFallingBomb}
              onClick={() => void onFireBomb(myLanePct)}
              className="rounded bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              💣 Drop Bomb ({(meP?.inkBombCount ?? 0) > 0 ? 'Free' : `${myBombCost} pts`})
            </button>
          </div>
        </div>
      )}
      {/* Prompt 4: Raid Boss banner (above the answer grid, never covering answer buttons) */}
      {state.raidBoss?.active && state.phase === "question" && meP?.role === "player" && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-900/90 px-3 py-2 text-xs shadow-lg">
          <div className="flex items-center gap-2 text-rose-200">
            <span className="font-bold">💀 Raid Boss</span>
            <span className="text-xs uppercase tracking-wider opacity-70">Card {state.raidBoss.spawnRound}</span>
          </div>
          <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-rose-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(0, (state.raidBoss.hp / state.raidBoss.maxHp)) * 100}%` }}
            />
          </div>
          <span className="text-xs font-mono text-rose-300">{state.raidBoss.hp}/{state.raidBoss.maxHp} HP</span>
          <button
            type="button"
            disabled={mine !== null}
            onClick={() => void hitRaidBoss()}
            className="rounded bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Hit Boss
          </button>
        </div>
      )}
      {hex ? (
        <CursorHexAnswerGrid state={state} mine={mine} reveal={reveal} gone={gone} hex={{ type: hex, until: Date.now() + 4000 }} onChoose={onChoose} />
      ) : state.recallAssembly?.enabled ? (
        <RecallAssemblyPad assembly={state.recallAssembly} fillBlankPrompt={state.fillBlankPrompt} disabled={mine !== null || reveal} onSubmitWord={(w) => void onSubmitRecallAssembly(w)} />
      ) : (
        <div className="relative mx-auto mt-8 grid w-full max-w-sm grid-cols-2 justify-items-center gap-3 pb-8 [perspective:1200px] md:flex md:max-w-none md:justify-center md:gap-4 short:mt-4 short:grid! short:max-w-md! short:gap-3! short:pb-4">
          <AnimatePresence>{ink && !reveal && <InkSplat key={ink.key} ink={ink} />}</AnimatePresence>
          {state.options.map((opt, i) => {
            const rot = (i - 1.5) * (narrow ? 1.5 : 6);
            const isRight = reveal && i === state.correct;
            const isWrongPick = reveal && mine === i && i !== state.correct;
            return (
              <motion.button key={`${state.round}-${i}`} onClick={() => onChoose(i)} disabled={mine !== null || reveal || gone.includes(i) || myDisabled.includes(i)}
                initial={{ y: 200, opacity: 0, rotate: 0 }}
                animate={{ y: mine === i ? (narrow ? -6 : -30) : narrow ? 0 : Math.abs(i - 1.5) * 10, opacity: gone.includes(i) ? 0.15 : 1, filter: gone.includes(i) ? "grayscale(1) blur(1px)" : "none", rotate: rot, scale: isRight ? 1.08 : 1 }}
                whileHover={mine === null && !reveal && !gone.includes(i) ? { y: -24, rotate: rot / 2, scale: 1.05 } : {}}
                transition={{ delay: 0.9 + i * 0.1, type: "spring", stiffness: 200, damping: 18 }}
                className={`paper-card relative flex h-32 w-full max-w-40 flex-col items-center justify-center overflow-hidden rounded-xl px-3 pb-3 pt-8 text-center sm:h-36 md:h-44 md:w-36 md:px-4 lg:h-48 lg:w-40 short:h-28! short:w-full! short:max-w-52!
                  ${isRight ? "ring-4 ring-success" : ""} ${isWrongPick ? "ring-4 ring-destructive" : ""} ${mine === i && !reveal ? "ring-4 ring-primary" : ""}`}>
                <span className="absolute left-3 top-2 font-display text-2xl font-bold opacity-60">{LETTERS[i]}</span>
                <span className="max-w-full font-display font-semibold leading-tight [hyphens:auto] [overflow-wrap:anywhere]" style={{ fontSize: `clamp(0.85rem, ${opt.length > 14 ? 1.6 : 2.2}vw, ${opt.length > 14 ? "1.05rem" : "1.25rem"})` }}>{opt}</span>
              </motion.button>
            );
          })}
        </div>
      )}
      {!reveal && <CluesTray state={state} used={used} locked={mine !== null} onHint={hint} streak={meP?.streak ?? 0} />}
      {!reveal && meP?.role === "player" && !state.daily && <ItemsTray state={state} me={meP} onBomb={onBomb} onShield={onShield} />}
      {reveal && meP && <RoundResult me={meP} />}
      {reveal && <NextBar state={state} meId={meId} onNext={onNext} />}
      {reveal && <Standings state={state} meId={meId} />}
      {reveal && <RevealVotesBar myVote={myVote} onVote={onVote} />}
    </Stage>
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
          {sent ? "Dealing…" : last ? "See the results" : "Next card →"}
        </motion.button>
      ) : (
        <p className="glass animate-pulse rounded-xl px-5 py-3 text-center text-muted-foreground">Waiting for {creator} to deal the next card…</p>
      )}
    </div>
  );
}

/** Phase 1 + v2 table bits: Recall badge, Vow 2 toggle, Clean Bonus badge, Fate picker, Let It Hit prompt, timed Reveal countdown. */
function Phase1Bits({ state, meId, onRevealAction, onUsePerk, onToggleVow2, onAssignFate, onRespondLetItHit }: {
  state: RoomState; meId: string;
  onRevealAction: (patch: { lockOnTargetId?: string | null; teamUpId?: string | null }) => void;
  onUsePerk: () => void;
  onToggleVow2: (active: boolean) => void;
  onAssignFate: (perk: string) => void;
  onRespondLetItHit: (accept: boolean) => void;
}) {
  const now = useNow(500);
  const recallIndices = state.recallIndices ?? [];
  const isRecall = state.phase !== "waiting" && recallIndices.includes((state.round ?? 0) - 1);
  const revealRemaining = state.phase === "reveal" && state.timedReveal && state.revealDeadline ? Math.max(0, Math.ceil((state.revealDeadline - now) / 1000)) : null;
  const revealElapsed = state.phase === "reveal" && state.revealStartedAt ? Math.max(0, (now - state.revealStartedAt) / 1000) : 0;
  const isRevealBeat2 = state.phase === "reveal" && (!state.timedReveal || revealElapsed >= REVEAL_BEAT1_SECONDS);
  const me = state.players.find((p) => p.id === meId);
  const activePerk = me?.activePerk ?? null;
  const mindPeek = me?.mindPeekFlash && me.mindPeekFlash.expiresAt > now ? me.mindPeekFlash : null;
  const letItHit = me?.letItHitPrompt && me.letItHitPrompt.expiresAt > now ? me.letItHitPrompt : null;
  const rivals = state.players.filter((p) => p.id !== meId && p.role === "player");
  return (
    <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 px-4 py-2 text-xs">
      {isRecall && <span className="rounded-full bg-amber-500/20 px-3 py-1 text-amber-300">Recall Card</span>}
      {isRecall && state.phase === "question" && me?.choice === null && (
        <button
          type="button"
          onClick={() => onToggleVow2(!me.hasVow2Active)}
          className={`rounded-full px-3 py-1 font-semibold transition ${
            me.hasVow2Active
              ? "bg-amber-500 text-black ring-2 ring-amber-300"
              : "border border-amber-400/50 text-amber-200 hover:bg-amber-500/20"
          }`}
        >
          {me.hasVow2Active ? "Vow 2 ON (+80 clean)" : "Double-Down (+80 clean)"}
        </button>
      )}
      {(me?.cleanKnowledgeTotal ?? 0) > 0 && (
        <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-medium text-emerald-300">
          Safe: +{me!.cleanKnowledgeTotal}
        </span>
      )}
      {(me?.nextCardOverclockBoost ?? 0) > 0 && (
        <span className="rounded-full bg-orange-500/20 px-3 py-1 font-semibold text-orange-300">
          +{me!.nextCardOverclockBoost}× Boost
        </span>
      )}
      {me?.activeVow?.honored && (
        <span className="rounded-full border border-primary/50 px-3 py-1 font-bold tracking-wider text-primary">
          HOLD: +{me.activeVow.bonusPts} pts
        </span>
      )}
      {state.phase === "reveal" && me?.fatePendingOwner && (
        <select
          aria-label="Assign Random-Spin Fate"
          defaultValue=""
          onChange={(e) => { if (e.target.value) onAssignFate(e.target.value); }}
          className="rounded-full bg-purple-700 px-3 py-1 font-semibold text-white"
        >
          <option value="">👁️ Seal Fate…</option>
          <option value="MICRO_STEAL">Micro Steal</option>
          <option value="TIME_STEAL">Time Steal</option>
          <option value="HEAVY_CURSOR">Heavy Cursor</option>
          <option value="INVERTED_CONTROLS">Inverted Controls</option>
          <option value="SPIN_ALL">Spin-All</option>
          <option value="CUMULATIVE_MULT">Multiplier</option>
        </select>
      )}
      {letItHit && (
        <button
          type="button"
          onClick={() => onRespondLetItHit(true)}
          className="animate-pulse rounded-full bg-cyan-500 px-3 py-1 font-bold text-black"
        >
          Let It Hit (+{letItHit.netGain} net)
        </button>
      )}
      {state.phase === "reveal" && revealRemaining !== null && (
        <span className="glass rounded-full px-3 py-1">Next card in {revealRemaining}s</span>
      )}
      {!state.daily && state.phase === "reveal" && isRevealBeat2 && (
        <div className="flex items-center gap-2">
          <select aria-label="Sticky Lock-On Target" value={state.stickyLockOn?.[meId] ?? ""} onChange={(e) => void onRevealAction({ lockOnTargetId: e.target.value || null })}
            className="rounded bg-slate-800 px-2 py-1 text-slate-100">
            <option value="">Lock-On: None</option>
            {rivals.map((opp) => (<option key={opp.id} value={opp.id}>{opp.name}</option>))}
          </select>
          <select aria-label="Sticky Team Up" value={state.stickyTeamUp?.[meId] ?? ""} onChange={(e) => void onRevealAction({ teamUpId: e.target.value || null })}
            className="rounded bg-slate-800 px-2 py-1 text-slate-100">
            <option value="">Team Up: Solo</option>
            {rivals.map((opp) => (<option key={opp.id} value={opp.id}>{opp.name}</option>))}
          </select>
        </div>
      )}
      {activePerk && !state.daily && (
        <div className="flex items-center gap-1.5">
          <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-indigo-200">{activePerk.replace(/_/g, " ")}</span>
          {(activePerk === SLOT_PERK.DISARM || activePerk === SLOT_PERK.MIND_PEEK || activePerk === "SWAP") && (
            <button type="button" onClick={onUsePerk} className="rounded bg-indigo-600 px-2 py-0.5 text-white hover:bg-indigo-500">Use</button>
          )}
        </div>
      )}
      {mindPeek && (
        <div className="rounded border border-cyan-400/40 bg-cyan-950/80 px-2.5 py-1 text-cyan-200">Peeked choice: Option {mindPeek.peekedChoice + 1}</div>
      )}
    </div>
  );
}

/** Pass 3/4: this seat's live tier, active Bell-Curve multiplier, and margin debt (normal live rooms only). */
function BellCurveBits({ state, meId }: { state: RoomState; meId: string }) {
  const curve = state.bellCurve;
  if (!curve) return null;
  const me = state.players.find((p) => p.id === meId);
  if (!me) return null;
  const tierInfo = curve.byId[me.id];
  return (
    <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 px-4 py-2 text-xs">
      {tierInfo && <span className="glass rounded-full px-3 py-1">Tier: {tierInfo.tier}</span>}
      {typeof me.roundMultiplier === "number" && me.roundMultiplier > 1 && (
        <span className="glass rounded-full px-3 py-1">{me.roundMultiplier.toFixed(1)}x</span>
      )}
      {(me.marginDebt ?? 0) > 0 && <span className="glass rounded-full px-3 py-1">Debt: {me.marginDebt}</span>}
    </div>
  );
}

/** Pass 4: spin a random slot perk; disabled after an answer, in overtime, on Card 10, or during the 1s cooldown. */
function SpinSlotButton({ state, meId, onSpin }: { state: RoomState; meId: string; onSpin: () => void }) {
  const me = state.players.find((p) => p.id === meId);
  if (!me || !state.bellCurve || state.phase !== "question") return null;
  const answered = me.choice !== null;
  const total = state.total ?? TOTAL_ROUNDS;
  const card10 = (state.round ?? 0) >= total;
  const overtime = !!state.deadline && Date.now() >= state.deadline;
  const cooldown = typeof me.lastSpinAt === "number" && Date.now() - me.lastSpinAt < SLOT_COOLDOWN_MS;
  const disabled = answered || overtime || card10 || cooldown;
  return (
    <div className="relative z-10 flex justify-center px-4 pb-2">
      <button type="button" onClick={onSpin} disabled={disabled}
        className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60">
        🎰 Spin Slot
      </button>
    </div>
  );
}

/** Pass 5: the falling-bomb lane — your paddle smoothly follows your mouse/touch across the
 *  table (throttled sync to server), and up to 3 falling bombs animate smoothly downward. */
function BombLane({ state, meId, onMovePaddle }: { state: RoomState; meId: string; onMovePaddle: (lanePct: number) => void }) {
  const curve = state.bellCurve;
  const laneRef = useRef<HTMLDivElement | null>(null);
  const paddleElRef = useRef<HTMLDivElement | null>(null);
  const onMovePaddleRef = useRef(onMovePaddle);
  onMovePaddleRef.current = onMovePaddle;
  const serverMyPos = state.paddlePositions?.[meId] ?? 50;
  const localPosRef = useRef(serverMyPos);
  const [frameNow, setFrameNow] = useState(() => Date.now());
  const lastSentRef = useRef(0);
  const lastSentPctRef = useRef(serverMyPos);
  const active = (state.bombState?.active ?? []).slice(0, 3);
  const queueLen = state.bombState?.queue?.length ?? 0;

  // Keep paddle aligned with server when not actively moving.
  useEffect(() => {
    if (Date.now() - lastSentRef.current > 800) {
      localPosRef.current = serverMyPos;
      if (paddleElRef.current) paddleElRef.current.style.left = `${serverMyPos}%`;
    }
  }, [serverMyPos]);

  // Smoothly animate falling bombs while any bomb is airborne.
  useEffect(() => {
    if (active.length === 0) return;
    let raf = 0;
    const tick = () => {
      setFrameNow(Date.now());
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [active.length]);

  // Move your paddle directly via DOM ref (zero React re-renders per mouse pixel!)
  // and sync to the server gently (at most every 260ms and >= 4% change).
  useEffect(() => {
    if (state.phase !== "question" || state.reading) return;
    const onMove = (e: PointerEvent) => {
      const rect = laneRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      localPosRef.current = pct;
      if (paddleElRef.current) paddleElRef.current.style.left = `${pct}%`;
      const t = Date.now();
      const rounded = Math.round(pct);
      if (t - lastSentRef.current >= 260 && Math.abs(rounded - lastSentPctRef.current) >= 4) {
        lastSentRef.current = t;
        lastSentPctRef.current = rounded;
        onMovePaddleRef.current(rounded);
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [state.phase, state.reading]);

  if (!curve) return null;

  const updateFromClientX = (clientX: number) => {
    const rect = laneRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    localPosRef.current = pct;
    if (paddleElRef.current) paddleElRef.current.style.left = `${pct}%`;
    const rounded = Math.round(pct);
    lastSentRef.current = Date.now();
    lastSentPctRef.current = rounded;
    onMovePaddleRef.current(rounded);
  };

  const myTier = curve.byId[meId];
  const myWidthPct = myTier?.paddleWidthPct ?? 34;

  return (
    <div
      ref={laneRef}
      data-testid="bomb-lane"
      onPointerDown={(e) => updateFromClientX(e.clientX)}
      className="relative mx-auto mb-3 h-24 w-full max-w-2xl cursor-crosshair overflow-hidden rounded-2xl border border-white/10 bg-black/30 px-4 text-xs backdrop-blur-sm"
    >
      {/* Subtle lane guide line */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 h-px bg-white/10" />

      {/* Queue badge */}
      {queueLen > 0 && (
        <span className="glass pointer-events-none absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px]">
          +{queueLen} Queued
        </span>
      )}

      {/* Quiet rival/bot paddles */}
      {state.players
        .filter((p) => p.id !== meId && p.role === "player")
        .slice(0, 6)
        .map((p) => {
          const tierInfo = curve.byId[p.id];
          const pos = state.paddlePositions?.[p.id] ?? 50;
          const widthPct = tierInfo?.paddleWidthPct ?? 24;
          return (
            <div
              key={p.id}
              className="pointer-events-none absolute bottom-2 h-1.5 -translate-x-1/2 rounded-full bg-white/15"
              style={{ left: `${pos}%`, width: `${widthPct}%` }}
            />
          );
        })}

      {/* Your highlighted paddle */}
      <div
        ref={paddleElRef}
        data-testid="my-paddle"
        className="pointer-events-none absolute bottom-2 z-10 h-3 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_12px_var(--primary)] ring-2 ring-white/60"
        style={{ left: `${localPosRef.current}%`, width: `${myWidthPct}%` }}
        title="Your paddle — move mouse to catch & parry bombs"
      />

      {/* Up to 3 active falling bombs animating downward */}
      {active.map((b) => {
        const spawnedAt = (b as { spawnedAt?: number }).spawnedAt ?? frameNow - 500;
        const landAt = (b as { landAt?: number }).landAt ?? spawnedAt + 2400;
        const span = Math.max(400, landAt - spawnedAt);
        const progress = Math.max(0, Math.min(1, (frameNow - spawnedAt) / span));
        const topPct = 6 + progress * 72;
        return (
          <div
            key={b.id}
            data-testid="falling-bomb"
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 text-2xl drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]"
            style={{ left: `${b.lanePct ?? 50}%`, top: `${topPct}%` }}
          >
            💣
          </div>
        );
      })}

      {active.length === 0 && (
        <span className="pointer-events-none absolute inset-x-0 top-2 text-center text-[10px] text-muted-foreground/60">
          Move mouse to steer paddle
        </span>
      )}
    </div>
  );
}

/** Your result for this card: points won (with streak / final-card bonus) or the streak you just lost. */
function RoundResult({ me }: { me: Player }) {
  const gain = me.gain ?? 0, streak = me.streak ?? 0, lost = me.lostStreak ?? 0;
  if (me.role !== "player") return null;
  return (
    <motion.div initial={{ scale: 0.4, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.4 }}
      className="mx-auto -mt-2 mb-4 flex flex-col items-center gap-1 text-center">
      {gain > 0 ? (
        <>
          <span className="gold-text font-display text-5xl font-bold">+{gain}</span>
          {streak >= 2 && <span className="rounded-full bg-orange-500/90 px-3 py-1 text-sm font-bold text-white shadow">🔥 {streak} in a row! +{streakBonus(streak)} bonus</span>}
        </>
      ) : (
        <span className="font-display text-2xl text-muted-foreground">{lost >= 2 ? `💨 Streak of ${lost} lost` : "No points this card"}</span>
      )}
    </motion.div>
  );
}

/** Ink from a bomb: blobs over your answer cards for a few seconds, and who threw it. Clicks still go through. */
function InkSplat({ ink }: { ink: NonNullable<Ink> }) {
  const blobs = [[18, 30, 34], [42, 55, 40], [70, 28, 36], [86, 62, 30], [30, 75, 28], [58, 12, 24]] as const;
  const shapes = ["63% 37% 54% 46% / 55% 48% 52% 45%", "40% 60% 70% 30% / 40% 50% 60% 50%", "55% 45% 35% 65% / 60% 35% 65% 40%"];
  const drops = [[25, 8], [50, 6], [64, 9], [78, 7], [12, 6], [92, 5], [36, 5]] as const;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }}
      className="pointer-events-none absolute inset-0 z-20" aria-live="assertive" data-testid="ink-splat">
      {blobs.map(([x, y, s], i) => (
        <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.05, type: "spring", stiffness: 300, damping: 12 }}
          className="absolute" style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, aspectRatio: "1", translate: "-50% -50%", rotate: `${i * 47}deg`,
            borderRadius: shapes[i % shapes.length], background: "radial-gradient(circle at 38% 32%, #1c1a24 0%, #07060b 55%, #020204 100%)",
            boxShadow: "inset -6px -8px 14px rgba(255,255,255,0.06)" }} />
      ))}
      {drops.map(([x, s], i) => (
        <motion.span key={`d${i}`} initial={{ scale: 0, y: 0 }} animate={{ scale: 1, y: [0, 14] }} transition={{ delay: 0.25 + i * 0.04, duration: 0.5 }}
          className="absolute rounded-full bg-[#07060b]" style={{ left: `${x}%`, top: `${20 + ((i * 37) % 60)}%`, width: `${s}%`, aspectRatio: "1" }} />
      ))}
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/80 px-4 py-2 text-sm font-bold text-white shadow-lg md:text-base">
        {ink.bounced ? `🛡 ${ink.by}'s shield bounced your bomb back!` : `💣 ${ink.by} inked you!`}
      </span>
    </motion.div>
  );
}

/** Items you buy with your own points: an ink bomb for another player, or a shield that bounces one back. */
function ItemsTray({ state, me, onBomb, onShield }: { state: RoomState; me: Player; onBomb: (id: string) => void; onShield: () => void }) {
  const [aiming, setAiming] = useState(false);
  const rivals = state.players.filter((p) => p.role === "player" && p.id !== me.id && p.online !== false);
  // Pass 3: tier-scaled item prices (only in rooms with a live Bell-Curve).
  const myTier = state.bellCurve?.byId?.[me.id];
  const bombCost = myTier ? Math.max(1, Math.round(ITEM_COST.bomb * myTier.shopPriceFactor)) : ITEM_COST.bomb;
  const shieldCost = myTier ? Math.max(1, Math.round(ITEM_COST.shield * myTier.shopPriceFactor)) : ITEM_COST.shield;
  // Playing alone: show what the items are, so people know to bring a friend.
  if (!rivals.length) return (
    <div className="glass mx-auto -mt-6 mb-10 max-w-2xl rounded-2xl p-4 text-center opacity-80">
      <h3 className="mb-2 text-xs uppercase tracking-[0.3em] text-muted-foreground">Items</h3>
      <p className="text-sm">💣 Ink bomb · 🛡 Shield</p>
      <p className="mt-1 text-xs text-muted-foreground">Invite a friend with your room code to throw ink bombs and raise shields.</p>
    </div>
  );
  const targets = rivals.filter((p) => p.choice === null);
  const thrown = me.bombRound === state.round;
  const bombOff = !!state.reading || thrown || me.score < bombCost || !targets.length;
  const why = state.reading ? "after the clock starts" : thrown ? "one per card" : me.score < bombCost ? `needs ${bombCost} points` : !targets.length ? "everyone answered" : "";
  return (
    <div className="glass mx-auto -mt-6 mb-10 max-w-2xl rounded-2xl p-4">
      <h3 className="mb-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">Items · paid with your points</h3>
      <div className="mx-auto grid max-w-lg grid-cols-2 gap-2">
        <button type="button" disabled={bombOff} onClick={() => setAiming((a) => !a)}
          className={`rounded-xl border px-2 py-3 text-center text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${aiming && !bombOff ? "border-destructive bg-destructive/15" : "border-input hover:bg-secondary"}`}>
          <span className="block text-lg">💣</span><span className="block font-semibold">Ink bomb</span>
          <span className="block text-xs text-muted-foreground">−{bombCost}{why && ` · ${why}`}</span>
        </button>
          <button type="button" disabled={!!me.shield || me.score < shieldCost} onClick={onShield}
            className={`rounded-xl border px-2 py-3 text-center text-sm transition disabled:cursor-not-allowed ${me.shield ? "border-primary bg-primary/15" : "border-input hover:bg-secondary disabled:opacity-40"}`}>
          <span className="block text-lg">🛡</span><span className="block font-semibold">{me.shield ? "Shield up" : "Shield"}</span>
          <span className="block text-xs text-muted-foreground">{me.shield ? "blocks the next bomb" : `−${shieldCost}${me.score < shieldCost ? ` · needs ${shieldCost} points` : ""}`}</span>
        </button>
      </div>
      <AnimatePresence>
        {aiming && !bombOff && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">Throw at</span>
            {targets.map((p) => (
              <button key={p.id} type="button" onClick={() => { onBomb(p.id); setAiming(false); }}
                className="rounded-full bg-destructive px-4 py-1.5 text-sm font-bold text-destructive-foreground hover:brightness-110">
                💣 {p.name}{p.shield ? " 🛡" : ""}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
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
          {sent ? "Setting the table…" : "🔁 Rematch: same table, new cards"}
        </button>
      ) : (
        <p className="glass rounded-xl px-5 py-3 text-sm text-muted-foreground">Want a rematch? {creator} can start one for everyone here.</p>
      )}
    </div>
  );
}

/** Quick emoji reactions: they float up the screen with the sender's name. Works in any language. */
function ReactionBar({ reactions, onReact }: { reactions: Reaction[]; onReact: (e: string) => void }) {
  const [open, setOpen] = useState(false); // phones: the reactions stay folded behind one button
  const buttons = REACTIONS.map((e) => (
    <button key={e} type="button" onClick={() => onReact(e)} aria-label={`React ${e}`}
      className="rounded-full p-1.5 text-xl transition hover:scale-125 active:scale-90">{e}</button>
  ));
  return (
    <>
      <div className="pointer-events-none fixed bottom-24 right-4 z-40 h-80 w-40 md:right-20">
        <AnimatePresence>
          {reactions.map((r, i) => (
            <motion.div key={r.id} initial={{ y: 0, opacity: 0, scale: 0.6 }} animate={{ y: -240, opacity: [0, 1, 1, 0], scale: 1 }} transition={{ duration: 2.5, ease: "easeOut" }}
              className="absolute bottom-0 flex flex-col items-center" style={{ right: `${(i * 23) % 70}px` }}>
              <span className="text-4xl drop-shadow">{r.emoji}</span>
              <span className="rounded-full bg-black/60 px-2 text-[10px] font-semibold text-white">{r.name}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div role="group" aria-label="Send a reaction" className="glass fixed right-2 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-1 rounded-full p-1.5 md:flex short:hidden!">
        {buttons}
      </div>
      {/* Phones: one button at the bottom right, so the bar never covers the word card or the answers. */}
      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-center gap-2 md:hidden short:flex!">
        {open && <div role="group" aria-label="Send a reaction" className="glass flex flex-col gap-1 rounded-full p-1.5">{buttons}</div>}
        <button type="button" onClick={() => setOpen((o) => !o)} aria-label={open ? "Close reactions" : "Open reactions"} aria-expanded={open}
          className="glass flex h-12 w-12 items-center justify-center rounded-full text-2xl">{open ? "✕" : "😀"}</button>
      </div>
    </>
  );
}

/** Live standings after every card, so everyone knows who's ahead. */
function Standings({ state, meId }: { state: RoomState; meId: string }) {
  const ranked = state.players.filter((p) => p.role === "player").sort((a, b) => b.score - a.score);
  if (ranked.length < 2) return null;
  const hidden = ranked.some((p) => p.scoreHidden);
  const me = ranked.find((p) => p.id === meId);
  const left = (state.total ?? TOTAL_ROUNDS) - state.round;
  if (hidden) return (
    <div className="glass mx-auto mb-6 max-w-md rounded-2xl p-5 text-center">
      <p className="font-display text-2xl">🙈 Scores are hidden</p>
      <p className="mt-1 text-sm text-muted-foreground">{left > 0 ? `${left} card${left === 1 ? "" : "s"} left.` : "Last card played."} Who's winning? Find out at the end.</p>
      {me && <p className="mt-3 text-sm">Your score: <b className="text-primary">{me.score}</b></p>}
    </div>
  );
  const goingDark = state.hiddenFrom !== undefined && state.round === state.hiddenFrom - 1;
  return (
    <div className="glass mx-auto mb-6 max-w-md rounded-2xl p-4">
      <h3 className="mb-2 text-xs uppercase tracking-[0.3em] text-muted-foreground">Standings</h3>
      {goingDark && <p className="mb-2 animate-pulse rounded-lg bg-primary/15 px-3 py-2 text-center text-sm font-semibold text-primary">🙈 Last look! Scores go dark for the final {(state.total ?? TOTAL_ROUNDS) - state.round} cards.</p>}
      <ol className="space-y-1.5">
        {ranked.map((p, i) => (
          <motion.li key={p.id} layout className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${p.id === meId ? "bg-primary/20 ring-1 ring-primary" : "bg-secondary/50"}`}>
            <span>{i === 0 ? "👑" : `${i + 1}.`} {p.name}{(p.streak ?? 0) >= 2 && <span className="ml-1.5 text-orange-400">🔥{p.streak}</span>}{p.shield && <span className="ml-1" title="Shield up">🛡</span>}</span>
            <span className="flex items-center gap-2">{(p.gain ?? 0) > 0 && <span className="text-xs text-success">+{p.gain}</span>}<b>{p.score}</b></span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

function CluesTray({ state, used, locked, onHint, streak }: { state: RoomState; used: HintKind[]; locked: boolean; onHint: (k: HintKind) => void; streak: number }) {
  const w = wordOf(state);
  const final = state.round >= (state.total ?? TOTAL_ROUNDS);
  const worth = (pointsFor(used) + streakBonus(streak + 1)) * (final ? 2 : 1);
  return (
    <div className="glass mx-auto mb-10 max-w-2xl rounded-2xl p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Clues</h3>
        {streak >= 1 && <span className="text-xs font-semibold text-orange-400">🔥 {streak} in a row · next right answer +{streakBonus(streak + 1)}</span>}
        <span className="text-sm">Worth <b className="text-primary">{worth}</b> if correct{final && " (×2!)"}</span>
      </div>
      <div className="mx-auto grid max-w-lg grid-cols-3 gap-2">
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
          <p className="text-xs text-muted-foreground">Everyone at the table sees this chat. You'll join as a player next round.</p>
          <div className="mt-3 flex-1 space-y-2 overflow-y-auto text-sm">
            {state.chat.map((c) => <p key={c.id}><b className="text-primary">{c.name}:</b> {c.text}</p>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (msg.trim()) { onChat(msg.trim()); setMsg(""); } }} className="relative mt-2 flex gap-2">
            <EmojiPicker onPick={(e) => setMsg((m) => (m + e).slice(0, 300))} />
            <input value={msg} maxLength={300} onChange={(e) => setMsg(e.target.value)} placeholder="Say something…" className="min-w-0 flex-1 rounded-lg border border-input bg-background/60 px-3 py-2 text-sm" />
            <button className="rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground">Send</button>
          </form>
        </aside>
      }>
      <div className="glass mx-auto mt-8 max-w-2xl rounded-2xl p-5">
        <h3 className="mb-3 text-xl font-bold">Live picks</h3>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {active.map((p) => (
            <motion.li key={p.id} layout className={`flex justify-between gap-3 rounded-lg bg-secondary/60 px-3 py-2 text-sm ${p.online === false ? "opacity-50" : ""}`}>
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

/** Overclock 0.3s rapid spin control (40% baseline -> 100% overheat lock) + Vow 3 All-In toggle. */
function OverclockBar({ meP, disabled, onOverclockSpin, onToggleVow3 }: { meP: Player | undefined; disabled: boolean; onOverclockSpin: () => void; onToggleVow3: (active: boolean) => void }) {
  if (!meP) return null;
  const heat = meP.overclockHeat ?? 40;
  const broken = (meP.breakdownRoundsLeft ?? 0) > 0;
  const locked = disabled || Boolean(meP.slotLockedCard) || broken;
  return (
    <div className="glass mx-auto mt-3 flex max-w-md flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2 text-xs">
      <div className="min-w-[140px] flex-1">
        <div className="flex justify-between">
          <span className="uppercase tracking-wider text-muted-foreground">Overclock Heat</span>
          <b className={heat >= 85 ? "text-destructive" : "text-primary"}>{heat}%</b>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
          <div className="h-full bg-primary transition-all duration-150" style={{ width: `${heat}%` }} />
        </div>
      </div>
      {!locked && (
        <button
          type="button"
          onClick={() => onToggleVow3(!meP.hasVow3AllIn)}
          className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
            meP.hasVow3AllIn
              ? "bg-rose-600 text-white ring-1 ring-rose-300"
              : "border border-rose-500/40 text-rose-300 hover:bg-rose-500/20"
          }`}
          title="Survive Overclock for +0.5× next card; Stage 2 Breakdown resets multiplier to 1.0×"
        >
          {meP.hasVow3AllIn ? "All-In ON" : "All-In"}
        </button>
      )}
      <button type="button" disabled={locked} onClick={onOverclockSpin}
        className="rounded-lg bg-primary px-3 py-1.5 font-bold text-primary-foreground disabled:opacity-40">
        {broken ? `BROKEN (${meP.breakdownRoundsLeft}r)` : meP.slotLockedCard ? "OVERHEATED" : "⚡ Spin (0.3s)"}
      </button>
    </div>
  );
}

/** Reveal Votes UI (0-5 tier votes adjusting next-card perk weights & whiff rate). */
function RevealVotesBar({ myVote, onVote }: { myVote: number | undefined; onVote: (tier: number) => void }) {
  return (
    <div className="glass mx-auto mb-4 flex max-w-md items-center justify-between gap-2 rounded-xl px-4 py-2 text-xs">
      <span className="text-muted-foreground">Chaos Vote:</span>
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4, 5].map((v) => (
          <button key={v} type="button" onClick={() => onVote(v)}
            className={`h-7 w-7 rounded-md border font-bold transition ${myVote === v ? "border-primary bg-primary text-primary-foreground" : "border-input hover:bg-secondary"}`}>
            {v}
          </button>
        ))}
      </div>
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
        <span>📒 Turn-by-Turn Financial Ledger ({ledger.length} entries)</span>
        <span className="text-xs text-primary">{open ? "▲ Hide" : "▼ Expand"}</span>
      </button>
      {open && (
        <ul className="mt-3 max-h-60 divide-y divide-border/40 overflow-y-auto text-xs">
          {ledger.map((row, idx) => (
            <li key={idx} className="flex items-center justify-between gap-2 py-2">
              <span><b className="text-muted-foreground">C{row.round}</b> · {row.playerName ?? row.playerId}: {row.label}</span>
              <b className={row.delta >= 0 ? "text-success" : "text-destructive"}>{row.delta >= 0 ? `+${row.delta}` : row.delta}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Cursor Hex answer grid: HEAVY_CURSOR needs 1.5s press-and-hold; INVERTED_CONTROLS mirrors
 *  the fingertip (desktop) or swaps the 2x2 grid every 1.5s (mobile). Clears on lock-in/expiry. */
function CursorHexAnswerGrid({ state, mine, reveal, gone, hex, onChoose }: {
  state: RoomState; mine: number | null; reveal: boolean; gone: number[];
  hex: { type: "HEAVY_CURSOR" | "INVERTED_CONTROLS"; until: number } | null | undefined; onChoose: (i: number) => void }) {
  const [isTouch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  const [now, setNow] = useState(() => Date.now());
  const [swapTick, setSwapTick] = useState(0);
  const [holdState, setHoldState] = useState<{ idx: number; progress: number } | null>(null);
  const isPointerDownRef = useRef(false);
  const holdRafRef = useRef<number | null>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([null, null, null, null]);
  const activeHex = mine === null && !reveal && hex && now < hex.until ? hex : null;
  const HEX_HOLD_MS = 1500, HEX_SWAP_MS = 1500;

  useEffect(() => {
    if (!hex || mine !== null || reveal) return;
    const remaining = hex.until - Date.now();
    if (remaining <= 0) { setNow(Date.now()); return; }
    const timer = setTimeout(() => setNow(Date.now()), remaining + 20);
    return () => clearTimeout(timer);
  }, [hex, mine, reveal]);

  useEffect(() => {
    if (!isTouch || activeHex?.type !== "INVERTED_CONTROLS") { setSwapTick(0); return; }
    const id = setInterval(() => { if (!isPointerDownRef.current) setSwapTick((t) => t + 1); }, HEX_SWAP_MS);
    return () => clearInterval(id);
  }, [isTouch, activeHex?.type]);

  const cancelHold = () => { isPointerDownRef.current = false; if (holdRafRef.current !== null) { cancelAnimationFrame(holdRafRef.current); holdRafRef.current = null; } setHoldState(null); };
  useEffect(() => { if (mine !== null || reveal || !activeHex) cancelHold(); return cancelHold; }, [mine, reveal, activeHex?.type]);

  const displayOrder = useMemo(() => {
    const base = [0, 1, 2, 3];
    if (!isTouch || activeHex?.type !== "INVERTED_CONTROLS" || swapTick === 0) return base;
    return swapTick % 2 === 1 ? [3, 2, 1, 0] : base;
  }, [isTouch, activeHex?.type, swapTick]);

  const handleDesktopClick = (e: React.MouseEvent<HTMLButtonElement>, directIdx: number) => {
    if (mine !== null || reveal) return;
    if (!isTouch && activeHex?.type === "INVERTED_CONTROLS") {
      e.preventDefault();
      const mirrorX = window.innerWidth - e.clientX, mirrorY = window.innerHeight - e.clientY;
      for (let i = 0; i < 4; i++) {
        const el = buttonRefs.current[i];
        if (!el || el.disabled) continue;
        const rect = el.getBoundingClientRect();
        if (mirrorX >= rect.left && mirrorX <= rect.right && mirrorY >= rect.top && mirrorY <= rect.bottom) { onChoose(i); return; }
      }
      return;
    }
    if (!isTouch || activeHex?.type !== "HEAVY_CURSOR") onChoose(directIdx);
  };

  const handlePointerDown = (idx: number, disabled: boolean) => {
    if (disabled) return;
    isPointerDownRef.current = true;
    if (!isTouch || activeHex?.type !== "HEAVY_CURSOR") return;
    const startedAt = performance.now();
    setHoldState({ idx, progress: 0 });
    const step = (ts: number) => {
      if (!isPointerDownRef.current) return;
      const pct = Math.min(1, (ts - startedAt) / HEX_HOLD_MS);
      setHoldState({ idx, progress: pct });
      if (pct >= 1) { cancelHold(); onChoose(idx); }
      else holdRafRef.current = requestAnimationFrame(step);
    };
    holdRafRef.current = requestAnimationFrame(step);
  };

  return (
    <div className="mx-auto mt-8 grid w-full max-w-sm grid-cols-2 justify-items-center gap-3 pb-8 [perspective:1200px] md:flex md:max-w-none md:justify-center md:gap-4">
      {displayOrder.map((optIdx, slotPos) => {
        const opt = state.options[optIdx] ?? "";
        const rot = (slotPos - 1.5) * 6;
        const isRight = reveal && optIdx === state.correct;
        const isWrongPick = reveal && mine === optIdx && optIdx !== state.correct;
        const disabled = mine !== null || reveal || gone.includes(optIdx);
        const holdPct = holdState?.idx === optIdx ? Math.round(holdState.progress * 100) : 0;
        return (
          <button key={`${state.round}-${optIdx}`} ref={(el) => { buttonRefs.current[optIdx] = el; }}
            data-choice-idx={optIdx} disabled={disabled}
            onClick={(e) => handleDesktopClick(e, optIdx)}
            onPointerDown={() => handlePointerDown(optIdx, disabled)}
            onPointerUp={cancelHold} onPointerLeave={cancelHold} onPointerCancel={cancelHold}
            className={`paper-card relative flex h-32 w-full max-w-40 flex-col items-center justify-center overflow-hidden rounded-xl px-3 pb-3 pt-8 text-center sm:h-36 md:h-44 md:w-36 md:px-4 lg:h-48 lg:w-40
              ${isRight ? "ring-4 ring-success" : ""} ${isWrongPick ? "ring-4 ring-destructive" : ""} ${mine === optIdx && !reveal ? "ring-4 ring-primary" : ""}`}>
            {holdPct > 0 && <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 bg-primary/30 transition-none" style={{ height: `${holdPct}%` }} />}
            <span className="absolute left-3 top-2 font-display text-2xl font-bold opacity-60">{LETTERS[optIdx]}</span>
            {isTouch && activeHex?.type === "HEAVY_CURSOR" && !disabled && <span className="absolute right-2 top-2 text-[10px] font-bold uppercase tracking-wider text-primary">Hold 1.5s</span>}
            <span className="relative z-10 max-w-full font-display font-semibold leading-tight [hyphens:auto] [overflow-wrap:anywhere]"
              style={{ fontSize: `clamp(0.85rem, ${opt.length > 14 ? 1.6 : 2.2}vw, ${opt.length > 14 ? "1.05rem" : "1.25rem"})` }}>{opt}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Prompt 2: Recall Character Assembly pad — assemble the target word from component tiles.
 *  Lifelines and LUCKY_BREAK are disabled on Recall cards (enforced server-side too). */
function RecallAssemblyPad({ assembly, fillBlankPrompt, disabled, onSubmitWord }: {
  assembly: { enabled: boolean; targetLength: number; tiles: string[] };
  fillBlankPrompt: string | null | undefined;
  disabled: boolean;
  onSubmitWord: (assembled: string) => void;
}) {
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  useEffect(() => setPickedIndices([]), [assembly.tiles]);

  const assembled = pickedIndices.map((idx) => assembly.tiles[idx] ?? "").join("");
  const isComplete = pickedIndices.length >= assembly.targetLength;

  const handleToggleTile = useCallback((idx: number) => {
    if (disabled) return;
    setPickedIndices((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= assembly.targetLength) return prev;
      const next = [...prev, idx];
      if (next.length >= assembly.targetLength) {
        const word = next.map((i) => assembly.tiles[i] ?? "").join("");
        onSubmitWord(word);
      }
      return next;
    });
  }, [disabled, assembly.targetLength, assembly.tiles, onSubmitWord]);

  if (!assembly.enabled) return null;

  return (
    <section aria-label="Character Component Assembly" className="mt-3 rounded-xl border border-amber-400/30 bg-slate-900/90 p-3.5 shadow-lg">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-amber-300">Recall Assembly ({assembly.targetLength} chars)</span>
        <span role="status" className="rounded-full border border-rose-400/30 bg-rose-950/70 px-2.5 py-0.5 text-[11px] font-medium text-rose-200">Lifelines & Lucky Break Disabled</span>
      </div>
      {fillBlankPrompt && <p className="mb-3 rounded-lg bg-slate-800/80 px-3 py-2 text-sm text-slate-100">{fillBlankPrompt}</p>}
      <div className="mb-3 flex items-center justify-center gap-2" aria-live="polite">
        {Array.from({ length: assembly.targetLength }).map((_, slotIdx) => {
          const tileIdx = pickedIndices[slotIdx];
          const char = tileIdx !== undefined ? assembly.tiles[tileIdx] : "";
          return (
            <motion.div key={slotIdx} layout className={`flex h-12 w-12 items-center justify-center rounded-lg border-2 text-xl font-bold ${char ? "border-amber-400 bg-amber-500/20 text-amber-100" : "border-dashed border-slate-600 bg-slate-800/40 text-slate-500"}`}>
              <AnimatePresence mode="popLayout">{char && <motion.span key={`${slotIdx}-${char}`} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }} transition={{ duration: 0.14 }}>{char}</motion.span>}</AnimatePresence>
            </motion.div>
          );
        })}
      </div>
      <div role="group" aria-label="Character tiles" className="flex flex-wrap justify-center gap-2">
        {assembly.tiles.map((tile, idx) => {
          const used = pickedIndices.includes(idx);
          return (
            <motion.button key={`${idx}-${tile}`} type="button" whileTap={{ scale: 0.93 }} disabled={disabled || (used && !isComplete)} aria-pressed={used} aria-label={`Tile ${idx + 1}: ${tile}`} onClick={() => handleToggleTile(idx)}
              className={`min-h-[44px] min-w-[44px] touch-manipulation rounded-lg border px-3 py-2 text-lg font-bold transition ${used ? "border-slate-700 bg-slate-800/40 text-slate-500 opacity-50" : "border-slate-600 bg-slate-800 text-white hover:border-amber-400 hover:bg-slate-700"}`}
            >{tile}</motion.button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-slate-400">{assembled ? `Assembled: ${assembled}` : "Tap tiles or press 1–9"}</span>
        <div className="flex gap-2">
          <button type="button" disabled={disabled || pickedIndices.length === 0} onClick={() => setPickedIndices((prev) => prev.slice(0, -1))} className="rounded bg-slate-800 px-2.5 py-1 font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40">Undo</button>
          <button type="button" disabled={disabled || pickedIndices.length === 0} onClick={() => setPickedIndices([])} className="rounded bg-slate-800 px-2.5 py-1 font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40">Clear</button>
        </div>
      </div>
    </section>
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
            <span className="flex items-center gap-3">{(p.bestStreak ?? 0) >= 2 && <span className="text-xs opacity-80">🔥 best {p.bestStreak}</span>}<span className="text-xs opacity-70">{p.hintsTotal ?? 0} clue{(p.hintsTotal ?? 0) === 1 ? "" : "s"}</span><b>{p.score}</b></span>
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
  const correct = result?.correct ?? (marks ? Array.from(marks).filter((m) => m === "🟩").length : (state.seen?.length ?? total) - (state.missed?.length ?? 0));
  // Use the full deck and the saved marks, so a reload mid-game doesn't shrink the meter or hide missed words.
  const deck = state.deck?.length ? state.deck : state.seen ?? [];
  const markList = Array.from(marks);
  const missed = state.deck?.length && markList.length ? deck.filter((_, i) => markList[i] === "🟥") : state.missed ?? [];
  const share = async () => {
    setSharing(true);
    try { await shareDaily(); setShared(true); toast.success("Shared in the comments! 💬"); }
    catch (e) { toast.error((e as Error).message); }
    finally { setSharing(false); }
  };
  const verdict = correct === total ? "Flawless!" : correct >= total - 1 ? "So close!" : correct >= Math.ceil(total / 2) ? "Nicely done" : "Tricky ones today";
  return (
    <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7 }} className="mx-auto mt-6 max-w-xl px-4 pb-12 text-center">
      <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">Tandem Daily #{state.daily}{info ? ` · ${info.date}` : ""}{archive ? " · replay" : ""}</p>
      <h2 className="gold-text mt-2 font-display text-6xl font-bold">{verdict}</h2>
      <div className="glass mx-auto mt-6 rounded-3xl p-6">
        <div className="flex items-end justify-center gap-6">
          <div><b className="font-display text-6xl">{correct}<span className="text-3xl text-muted-foreground">/{total}</span></b><p className="text-xs uppercase tracking-widest text-muted-foreground">right</p></div>
          <div><b className="gold-text font-display text-6xl">{score}</b><p className="text-xs uppercase tracking-widest text-muted-foreground">points</p></div>
        </div>
        {marks && <div className="mt-4 flex justify-center"><Marks marks={marks} size="lg" /></div>}
        {archive ? (
          <p className="mt-4 text-sm text-muted-foreground">A replay from the archive: it doesn't change your streak or the leaderboards.{info?.me?.result ? <> On the day you scored <b>{info.me.result.correct}/{info.me.result.total}</b> · <b>{info.me.result.score}</b> pts.</> : null}</p>
        ) : info?.me && (
          <p className="mt-4 text-lg">
            {info.me.streak >= 1 ? <><Flame n={info.me.streak} label="streak" />{info.me.best > info.me.streak ? <span className="text-sm text-muted-foreground"> · best {info.me.best}</span> : null}</> : null}
            {info.me.rank ? <span className="ml-3 text-sm text-muted-foreground">#{info.me.rank} of {info.top.length >= 10 ? "today's players" : info.plays}</span> : null}
          </p>
        )}
        {archive ? (
          <Link to="/daily" className="mt-5 block w-full rounded-xl bg-primary py-4 text-lg font-bold text-primary-foreground shadow-lg hover:brightness-110">▶ Today's challenge</Link>
        ) : account ? (
          <button type="button" onClick={share} disabled={sharing || shared || !!info?.me?.shared || !result}
            className="btn-shine mt-5 w-full rounded-xl bg-primary py-4 text-lg font-bold text-primary-foreground shadow-[0_10px_30px_-12px_var(--primary)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60">
            {shared || info?.me?.shared ? "✓ Shared in the comments" : sharing ? "Sharing…" : !result ? "Saving your result…" : "💬 Share my result in the comments"}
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
          <h3 className="mb-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">{archive ? `Top players on #${state.daily}` : "Today's top players"} · {info.plays} played</h3>
          <ol className="space-y-1.5">
            {info.top.map((r) => (
              <li key={r.id} className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${r.id === account?.id ? "bg-primary/20 ring-1 ring-primary" : "bg-secondary/50"}`}>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="w-6 shrink-0 text-right">{r.rank === 1 ? "👑" : `${r.rank}.`}</span>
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
        <Link to="/" className="rounded-xl bg-secondary px-5 py-3 font-semibold hover:ring-2 hover:ring-primary">🎴 Play live with friends</Link>
        {account && <Link to="/me" className="glass rounded-xl px-5 py-3 font-semibold hover:ring-2 hover:ring-primary">🪤 My trap words</Link>}
        <Link to="/words" className="glass rounded-xl px-5 py-3 font-semibold hover:ring-2 hover:ring-primary">📚 Add a word</Link>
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
      👥 <b>{right}%</b> of today's players got this right{relation !== "true" && trap ? <> · <b>{trap}%</b> fell for the trap</> : null}
    </motion.p>
  );
}

/** Today's five cards with your mark and how everyone did. */
function DailyCards({ deck, marks, stats }: { deck: Word[]; marks: string[]; stats: CardStat[] }) {
  return (
    <div className="glass mx-auto mt-6 rounded-2xl p-5 text-left">
      <h3 className="mb-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">The cards · how everyone did</h3>
      <ol className="space-y-3">
        {deck.map((w, i) => {
          const st = stats[i], right = st ? percent(st.right, st.n) : null, trap = st ? percent(st.trap, st.n) : null;
          return (
            <li key={w.id} className="flex items-start gap-3">
              <span className="mt-2 shrink-0">{marks[i] ? <Marks marks={marks[i]!} size="md" animate={false} /> : <span className="block h-5 w-5 rounded-md bg-secondary" />}</span>
              <span className="shrink-0 whitespace-nowrap font-['Noto_Serif_JP'] text-2xl font-semibold">{w.form}</span>
              <span className="min-w-0 text-sm">
                <b>JP</b> {w.ja} · <b>ZH</b> {w.zh} <span className="text-muted-foreground">· {RELATION_LABEL[w.relation as keyof typeof RELATION_LABEL] ?? w.relation}</span>
                {w.by && <span className="block text-xs text-primary">Community word of the day by u/{w.by}</span>}
                {right !== null && <span className="block text-xs text-muted-foreground">{right}% got it right{w.relation !== "true" && trap ? ` · ${trap}% fell for the trap` : ""}</span>}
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
      <h3 className="mb-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">🔥 Longest streaks</h3>
      <ol className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.id} className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${r.id === meId ? "bg-primary/20 ring-1 ring-primary" : "bg-secondary/50"}`}>
            <span className="flex min-w-0 items-center gap-2">
              <span className="w-6 shrink-0 text-right">{r.rank}.</span>
              {r.avatar_url ? <img src={r.avatar_url} alt="" className="h-7 w-7 shrink-0 rounded-full bg-secondary object-cover" /> : <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/30 text-xs font-bold">{r.username.slice(0, 1).toUpperCase()}</span>}
              <span className="truncate">u/{r.username}</span>
            </span>
            <span className="shrink-0 text-right"><b>{r.best} {r.best === 1 ? "day" : "days"}</b>{r.current > 0 && r.current < r.best ? <span className="text-xs text-muted-foreground"> · now {r.current}</span> : null}</span>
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
    if (state.phase === "question") {
      playSwoosh();
      if (state.hiddenFrom && state.round === state.hiddenFrom) playDark(); // the scores just went dark
    }
    if (state.phase === "reveal" && meP?.role === "player") {
      if (meP.choice !== null && meP.choice === state.correct) { playCorrect(); if ((meP.streak ?? 0) >= 2) playStreak(meP.streak ?? 2); } else playWrong();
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
    try { await showShareSheet({ data: code, title: "Join my Tandem game", text: `Join my Tandem game — room code: ${code}` }); }
    catch { toast(`Room code: ${code}`); }
  };
  return <button type="button" onClick={copy} className="mt-4 rounded-lg border border-input px-4 py-2 text-sm text-foreground transition-colors hover:bg-secondary">Copy invite link</button>;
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
            <span className="text-muted-foreground">Log in to Reddit to save these and practice them later.</span>
            <button onClick={() => signIn("/me")} className="rounded-lg border border-primary px-4 py-2 font-semibold text-primary">Log in to Reddit</button>
          </>
        )}
      </div>
    </div>
  );
}



