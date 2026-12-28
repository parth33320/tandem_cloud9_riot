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
import { LINES, speak, SPICY_EN, CLEAN_OUTRO_REMATCH, type SpeakDelivery, type SpeakResult } from "@/lib/host";
import { useSettings } from "@/lib/settings";
import { createRoom, useRoom, wordOf, TOTAL_ROUNDS, REACTIONS, REVEAL_BEAT1_SECONDS, SLOT_PERK, SLOT_COOLDOWN_MS, type Ink, type Player, type Reaction, type RoomState, type Fx, type BellCurve } from "@/lib/room";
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
              {monsterSide === "left" ? "Peek" : "‹ Hatch"}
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
              {monsterSide === "right" ? "Peek" : "Hatch ›"}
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
  const { state, start, next, hostDone, choose, sendChat, takeHint, ink, throwBomb, buyShield, rematch, reactions, react, revealAction, usePerk, spinSlot, moveRing, hover, fx, horrorPeek, submitRecallAssembly, hitRaidBoss, overclockSpin, castRevealVote, toggleVow2, toggleVow3, assignFate, respondLetItHit } = useRoom(code, me);
  const meP = state.players.find((p) => p.id === me.id);
  const isSpectator = meP?.role === "spectator";
  const [settingsOpen, setSettingsOpen] = useState(false);
  const inTable = state.phase === "question" || state.phase === "reveal";
  useHostVoice(state, me.id, name, hostDone);
  useSoundEffects(state, me.id);

  return (
    <MotionConfig reducedMotion="user">
    <main data-skin={state.horrorMode ? "horror" : "parlor"} className="no-cursor relative h-dvh overflow-hidden">
      <KitDefs />
      <HandPointer />
      <HorrorModeLayer state={state} onPeek={horrorPeek} />
      <CineLayer state={state} meId={me.id} />
      <img src={table} alt="" className="camera-push absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-transparent to-background/80" />

      {inTable ? (
        <PlayerTable state={state} meId={me.id} meName={name} spectator={isSpectator} reactions={reactions} ink={ink}
          fx={fx} handlers={{ choose, takeHint, throwBomb, buyShield, spinSlot, moveRing, hover, submitRecallAssembly, hitRaidBoss, overclockSpin, toggleVow3, castRevealVote, next, revealAction, usePerk, toggleVow2, assignFate, respondLetItHit, sendChat, react }}
          extra={state.phase === "reveal" && state.daily && !state.archive ? <DailyCardStat day={state.daily} round={state.round} relation={state.word?.relation} /> : null} />
      ) : (
        <div className="relative z-10 h-dvh overflow-y-auto">
          {/* The game is over: show the site menu again. During a game it stays hidden so nobody leaves by accident. */}
          {state.phase === "final" ? <SiteNav /> : (
            <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
              <div className="flex items-baseline gap-3">
                <Link to="/" className="font-display text-2xl font-bold gold-text whitespace-nowrap shrink-0">Tandem</Link>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {state.daily ? (<>Daily #{state.daily}{state.archive ? " · Replay" : ""}</>) : (<>Room <b className="tracking-wider text-foreground">{code}</b></>)}
                  {state.practice ? " · Practice" : ""}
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
          {state.phase === "connecting" && <Notice title="Connecting…" body="Setting up the table." spinner />}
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
    moveRing: (x: number) => void; hover: (choice: number | null) => void; submitRecallAssembly: (w: string) => void; hitRaidBoss: () => void;
    overclockSpin: () => void; toggleVow3: (a: boolean) => void; castRevealVote: (perk: string, delta: 1 | -1) => void; next: () => void;
    revealAction: (patch: { lockOnTargetId?: string | null; teamUpId?: string | null }) => void; usePerk: () => void; toggleVow2: (a: boolean) => void;
    assignFate: (perk: string) => void; respondLetItHit: (a: boolean) => void; sendChat: (t: string) => void; react: (k: string) => void;
  };
}) {
  const meP = state.players.find((p) => p.id === meId);
  // The AI Hint starts on this device at once (so Gemini Nano works offline); the charge goes to the server in the same click.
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
      onMoveRing={handlers.moveRing} onHover={handlers.hover} fx={fx} onSubmitRecall={handlers.submitRecallAssembly} onHitBoss={handlers.hitRaidBoss}
      onOverclockSpin={handlers.overclockSpin} onToggleVow3={handlers.toggleVow3} onVote={handlers.castRevealVote} onNext={handlers.next}
      onRevealAction={handlers.revealAction} onUsePerk={handlers.usePerk} onToggleVow2={handlers.toggleVow2} onAssignFate={handlers.assignFate}
      onRespondLetItHit={handlers.respondLetItHit} onSendChat={handlers.sendChat} onReact={handlers.react}
    />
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




/** Whether the table chat is open. It is open only on wide screens, where the table moves aside for it.
    Inside Reddit the game window can be resized (full screen, desktop, phone), so it follows the width. */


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
          {sent ? "Setting the table…" : "Rematch: same table, new cards"}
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
  const correct = result?.correct ?? (marks ? Array.from(marks).filter((m) => m === "🟩").length : (state.seen?.length ?? total) - (state.missed?.length ?? 0));
  // Use the full deck and the saved marks, so a reload mid-game doesn't shrink the meter or hide missed words.
  const deck = state.deck?.length ? state.deck : state.seen ?? [];
  const markList = Array.from(marks);
  const missed = state.deck?.length && markList.length ? deck.filter((_, i) => markList[i] === "🟥") : state.missed ?? [];
  const share = async () => {
    setSharing(true);
    try { await shareDaily(); setShared(true); toast.success("Shared in the comments! "); }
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
            {shared || info?.me?.shared ? "✓ Shared in the comments" : sharing ? "Sharing…" : !result ? "Saving your result…" : "Share my result in the comments"}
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
      <b>{right}%</b> of today's players got this right{relation !== "true" && trap ? <> · <b>{trap}%</b> fell for the trap</> : null}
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
      <h3 className="mb-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">Longest streaks</h3>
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
            <span className="min-w-0 text-sm"><b>JP</b> {w.ja} · <b>ZH</b> {w.zh}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border/50 pt-4 text-sm">
        {me ? (
          <>
            <span className="text-muted-foreground">Saved to your trap list.</span>
            <button onClick={practice} disabled={busy} className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50">{busy ? "Dealing…" : isPractice ? "Practice again" : "Practice my traps"}</button>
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



