import { useEffect, useRef, useState } from "react";
import { connectRealtime, disconnectRealtime } from "./devvit-shim";
import { WORDS, type Word } from "./words";
import type { HintKind } from "./hints";
import { setFor, type Direction, type OptionSet } from "./content";
import { API_URL, hasServer } from "./config";
import { toast } from "sonner";
import { playBlock, playMessage, playPop, playShieldUp, playSplat, playOverheatSizzle } from "@/utils/soundEffects.js";

export const ROUND_SECONDS = 20;
export const REVEAL_SECONDS = 4;
/** Cards dealt per game. Must match TOTAL in src/server/rooms.ts. */
export const TOTAL_ROUNDS = 10;

export type Role = "player" | "spectator";
export type Player = { id: string; name: string; /** Bots are always at the table (their seats are stored as offline). */ isBot?: boolean; dir?: Direction; lang?: "ja" | "zh" | null; role: Role; score: number; choice: number | null; assembledWord?: string | null | undefined; hints?: HintKind[]; hintsTotal?: number; streak?: number; bestStreak?: number; gain?: number; lostStreak?: number; shield?: boolean; bombRound?: number; itemsUsed?: number; scoreHidden?: boolean; online?: boolean; signedIn?: boolean; marks?: string; /** Phase 1 slot perks and per-card effects. */
  activePerk?: string | null | undefined; shieldCooldownUntilCard?: number | undefined; inkBombCooldownUntilCard?: number | undefined;
  mindPeekFlash?: { targetId: string; peekedChoice: number; expiresAt: number } | null | undefined; disabledChoices?: number[] | undefined;
  /** Pass 4: live Bell-Curve multiplier (CUMULATIVE_MULT perk). */
  roundMultiplier?: number | undefined;
  /** Pass 4: margin debt from MARGIN_LEVERAGE. */
  marginDebt?: number | undefined;
  /** Pass 4: last slot spin time (1s cooldown after a spin). */
  lastSpinAt?: number | undefined;
  /** Pass 5: stacked slot ink bombs (fired for free before the shop cost). */
  inkBombCount?: number | undefined;
  /** Stage 2: the card where a bomb last hit this player (shown as a small splat by their name). */
  bombHitRound?: number | undefined;
  /** Bug #5: free hint/eliminate flags from slot perks. */
  freeHintAvailable?: boolean | undefined;
  freeEliminateAvailable?: boolean | undefined;
  /** Bug #5: hints consumed for free (not deducted from base points). */
  freeHints?: string[] | undefined;
  /** Prompt 1: Auto-Vow restraint pending on this seat. */
  activeVow?: { category: string; rule: string; bonusPts: number; honored: boolean; targetRound: number } | null | undefined;
  /** Prompt 1: perk bookmarked via PARALLEL_FUTURE, rounds remaining. */
  bookmarkedPerk?: string | null | undefined;
  bookmarkRoundsLeft?: number | undefined;
  /** Prompt 5: Overclock heat (0-100). */
  overclockHeat?: number | undefined;
  /** Prompt 5: seat locked out of spinning when overheat reached 100%. */
  slotLockedCard?: boolean | undefined;
  /** Prompt 5: breakdown rounds remaining. */
  breakdownRoundsLeft?: number | undefined;
  /** Prompt 5: Level 2 Immunity active flag. */
  level2ImmunityActive?: boolean | undefined;
  /** Prompt 6: Cursor Hex applied to this seat. */
  cursorHex?: { type: "HEAVY_CURSOR" | "INVERTED_CONTROLS"; until: number } | null | undefined;
  /** Prompt 1: MOOD_FLIP active flag. */
  moodFlipActive?: boolean | undefined;
  /** Plan 1: last safe perk held (BOOKMARK saves it). */
  lastSafePerk?: string | null | undefined;
  /** Plan 1: MIND_PEEK anonymous per-option pick/hover counts [A,B,C,D] and expiry. */
  mindPeekCounts?: number[] | null | undefined;
  mindPeekUntil?: number | undefined;
  /** Plan 1: PARALLEL_FUTURE 10s rewind window expiry. */
  parallelFutureUntil?: number | undefined;
  /** Plan 1: PARALLEL_FUTURE snapshot taken at activation. */
  parallelFutureSnapshot?: { score: number; lanternPct?: number | null; inkUntil?: number | null; cursorHex?: { type: string; until: number } | null; streak?: number | null; pendingScareAt?: number | null } | null | undefined;
  /** rematch credit granted on Card 10. */
  rematchCredit?: boolean | undefined;
  /** Prompt 5: Let It Hit intercept prompt (steal bracket). */
  letItHitPrompt?: { stealAmount: number; netGain: number; expiresAt: number } | null | undefined;
  /** Prompt 5: consecutive whiffing slot spins (resets each round). */
  consecutiveSlotWhiffs?: number | undefined;
  /** v2 Anti-Sandbagging & Balance */
  cleanKnowledgeTotal?: number | undefined;
  /** v2 Selective Nen Vows */
  hasHorrorVow?: boolean | undefined;
  hasVow2Active?: boolean | undefined;
  hasVow3AllIn?: boolean | undefined;
  nextCardOverclockBoost?: number | undefined;
  fatePendingOwner?: boolean | undefined;
  mugshotStateCode?: number | undefined;
};
type ItemEvent =
  | { kind: "bomb"; from: string; fromId: string; to: string; toId: string; blocked: boolean; hitId: string | null; ms: number }
  | { kind: "shield"; from: string; fromId: string };
/** Ink on this player's answers: who threw it, and whether it bounced off a shield back at them. */
export type Ink = { by: string; bounced: boolean; key: number } | null;
export type Chat = { id: string; name: string; text: string; channel?: "players" | "spectators" };
export type Phase = "connecting" | "missing" | "waiting" | "question" | "reveal" | "final";
export type RoomState = {
  code: string;
  phase: Phase;
  round: number;
  options: string[];
  correct: number;
  deadline: number;
  personalDeadlines?: Record<string, number>;
  /** True while the hosts are still reading the question; the clock hasn't started. */
  reading?: boolean;
  players: Player[];
  chat: Chat[];
  creatorId?: string | undefined;
  /** Current card. */
  word?: Word | undefined;
  /** Option indexes the Eliminate clue removes this round. */
  drop?: number[] | undefined;
  /** Chinese-meaning option set (Japanese speakers guessing Chinese). */
  zh?: (OptionSet & { prompt?: string | undefined }) | undefined;
  /** Which language this player is guessing on the current card ("know neither" players get a random one per card). */
  view?: "ja" | "zh" | undefined;
  /** Words dealt this game, for the similarity meter. */
  seen?: Word[] | undefined;
  /** Daily challenge: every card of the game, in order (sent on the final screen). */
  deck?: Word[] | undefined;
  /** A past daily challenge replayed from the archive (doesn't count). */
  archive?: boolean | undefined;
  /** Words this player got wrong (or ran out of time on) this game. */
  missed?: Word[] | undefined;
  /** A practice room deals the creator's trap words. */
  practice?: boolean | undefined;
  /** Phase 1: Recall card indices (0-based) within Cards 4-9; [] in Daily/solo rooms. */
  recallIndices?: number[] | undefined;
  /** Phase 1: false = casual host-advance fallback; true = 15s auto-advance of the Reveal. */
  timedReveal?: boolean | undefined;
  /** Phase 1: when the Reveal phase began. */
  revealStartedAt?: number | null | undefined;
  /** Phase 1: revealStartedAt + 15000 when timedReveal is enabled. */
  revealDeadline?: number | null | undefined;
  /** Phase 1: each player's Lock-On target (playerId -> targetId), sticky across rounds. */
  stickyLockOn?: Record<string, string | null> | undefined;
  /** Phase 1: each player's Team-Up ally (playerId -> allyId), sticky across rounds. */
  stickyTeamUp?: Record<string, string | null> | undefined;
  /** Trap words this player mastered during this practice game (off their list now). */
  mastered?: string[] | undefined;
  /** From this card on, other players' scores are hidden until the final results. */
  hiddenFrom?: number | undefined;
  /** Cards in this game (a daily challenge is shorter). */
  total?: number | undefined;
  /** Tandem Daily number, for a daily challenge table. */
  daily?: number | undefined;
  /** Pass 3/4: live Bell-Curve (null in Daily/solo rooms). */
  bellCurve?: BellCurve | null | undefined;
  /** Stage 2: bombs aimed at me, my own private view of perks, and the perk I sealed with Seal Fate. */
  bombs?: ClientBomb[] | undefined;
  mine?: Mine | undefined;
  fateChosen?: string | undefined;
  /** Pass 4: the last round's economy ledger. */
  lastRoundLedger?: LedgerEntry[] | null | undefined;
  /** Prompt 3: Horror Mode toggles. */
  horrorMode?: boolean | undefined;
  lanternPct?: number | undefined;
  activePeekSide?: "left" | "right" | null | undefined;
  mugshotState?: { side: "left" | "right" | null; active: boolean; caught: boolean } | null | undefined;
  /** Prompt 6: Reveal chaos vote per seat (0-5). */
  revealVotes?: Record<string, number> | undefined;
  /** What the table voted for last Reveal, summed per perk (same for everyone). */
  revealTally?: Record<string, number> | undefined;
  /** Prompt 1/6: turn-by-turn financial ledger. */
  matchLedger?: Array<{ round: number; playerId: string; playerName?: string; label: string; delta: number }> | undefined;
  /** Prompt 1: PARALLEL_FUTURE 3s private preview of next card. */
  parallelFuturePreview?: { word: string; isGuaranteedRecall?: boolean; cue?: string; expiresAt: number } | null | undefined;
  /** Prompt 2: Recall Character Assembly for 2+ char Recall words. */
  recallAssembly?: { enabled: boolean; targetLength: number; tiles: string[] } | null | undefined;
  /** Prompt 2: Fill-in-the-blank prompt for Recall cards. */
  fillBlankPrompt?: string | null;
  /** This card's Recall kind: "assembly" (tiles) or "cjkChoice" (Reverse Recall: English sentence, CJK choices). */
  recallKind?: "assembly" | "choice" | "cjkChoice" | null | undefined;
  /** Prompt 5: [Let It Hit] intercept prompt. */
  letItHitPrompt?: { stealAmount: number; netGain: number; expiresAt: number } | null | undefined;
  /** Stage 3: the Killer Bot. Public to everyone at the table. */
  killer?: KillerView | null | undefined;
  /** The Game Director's public levers for this card: a bounty on #1 and the knowledge card multiplier (server-decided). */
  director?: DirectorView | null | undefined;
  /** v2 Horror compact mugshot integer (0..4) & fate broadcast */
  mugshotStateCode?: number | undefined;
  silenceUntil?: number | undefined;
  horrorBlackoutUntil?: number | undefined;
  fateBroadcastMsg?: string | null | undefined;
};
/** What the Game Director shows everyone (see directorView in src/server/rooms.ts). */
export type DirectorView = { mode: string; leaderId: string | null; bounty: number; knowledgeMult: number; bombAtLeaderMult: number };
/** One seat's Bell-Curve tier (Pass 3; see src/server/room-logic.js). */
export type BellTierInfo = {
  id: string; score: number; zScore: number; ratio: number; intraMod: number;
  tier: string; maxTierMultiplier: number; shopPriceFactor: number; stealWeight: number;
  underdogInterest: number; revealVotes: number; revealVoteMaxPerk: number; bombFallSec: number; paddleWidthPct: number;
  /** The Director's shield price multiplier for this seat (leader tax, or the softer shield after chaos hits). */
  shieldPriceMult?: number | undefined;
};
/** The live lobby Bell-Curve for a normal (non-Daily/solo) room. */
export type BellCurve = { mean: number; stdDev: number; spread: number; spreadFactor: number; byId: Record<string, BellTierInfo> };
/** A bomb aimed at me (or the Overclock hazard, which falls on everyone). The path is computed from x0 and vx, see src/shared/bombs.ts. */
export type ClientBomb = { id: string; fromId: string; fromName: string; source: string; returned: boolean; hazard: boolean; spawnedAt: number; landAt: number; x0: number; vx: number };
/** Things only this player is told: who a bomb or perk would go to, catch bonuses, a short bet. */
export type Mine = {
  wide: boolean; magnet: boolean; shortBet: boolean;
  defaultTarget: { id: string; name: string } | null;
  perkPlan: { perk: string; target: { id: string; name: string } | null; reason?: string } | null;
  /** Horror Mode, this player only: breach widths and what the monster is doing (never where it is). */
  hz?: HzView | null | undefined;
};
export type HorrorEdge = "left" | "right" | "top" | "bottom";
/** Mirrors hzView in src/server/horror.ts. */
export type HzView = {
  edges: Record<HorrorEdge, number>;
  threat: boolean;
  threatEdge?: HorrorEdge | null;
  threatSlot?: number | null;
  threatAgeMs: number; lingerMs: number;
  /** The lantern lit it: ms left to strike before it scurries (null = not spotted yet). */
  graceLeftMs?: number | null; scurriedAt?: number;
  /** A late nervous glance toward the monster (behind and average players only). */
  glance: HorrorEdge | null;
  lunges: number; lungeAt: number; lungeEdge: HorrorEdge | null; caughtAt: number; emptyAt: number;
  /** A jumpscare owed to me: fires this many ms after the server sent it (null = none). */
  scareInMs: number | null; scareKey: number; scareKind: "lunge" | "blackout" | "breakdown" | null;
};
/** The Killer Bot as every client sees it (it is not a player). */
export type KillerView = { active: boolean; score: number; pool: number; huntedId: string | null; huntedName: string | null; helpers: string[]; hits: number; need: number; spawnRound: number; gone: null | "defeated" | "top" | "time" };
/** A small animation on a player's name: who did what to whom. Gone after two seconds. */
export type Fx = { id: string; kind: string; fromId: string | null; toId: string | null; amount?: number; hex?: string; hazard?: boolean; at: number };
/** A round economy ledger entry (Pass 4). */
export type LedgerEntry = Record<string, unknown>;

/** A floating emoji someone at the table sent. */
export type Reaction = { id: string; name: string; emoji: string };
export const REACTIONS = ["laugh", "shock", "fire", "clap", "cry", "mind"] as const; // must match server/room-logic.js

export { API_URL, hasServer };

export const wordOf = (s: RoomState): Word => s.word ?? WORDS[0]!;

/** Realtime channel names may only use letters, numbers and underscores. */
const safe = (s: string) => s.replace(/[^a-zA-Z0-9_]/g, "");
/** Everyone at the table. */
export const tableChannel = (code: string) => `tandem_${safe(code)}`;
/** Watchers only: their messages sent during a card, which players get after the reveal. */
export const watcherChannel = (code: string) => `tandem_${safe(code)}_w`;
/** One player only (practice progress, "score saved"). */
export const seatChannel = (code: string, playerId: string) => `tandem_${safe(code)}_p_${safe(playerId)}`;

async function call<T>(path: string, method: "GET" | "POST", body?: unknown, keepalive = false): Promise<T> {
  const r = await fetch(`${API_URL}/api${path}`, {
    method,
    credentials: "include",
    ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    ...(keepalive && { keepalive: true }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((data as { error?: string }).error || `Server error ${r.status}`), { status: r.status });
  return data as T;
}

/** Creates a room on the server and returns its code.
 *  `practice` (logged in) deals the words you keep missing.
 *  `horrorMode` enables the minimalist edge-peek Horror Mode layer. */
export async function createRoom({ practice = false, horrorMode = false } = {}): Promise<string> {
  return (await call<{ code: string }>("/rooms", "POST", { practice, horrorMode })).code;
}
/** Looks a room up before joining. */
export async function findRoom(code: string): Promise<{ exists: boolean; phase?: string }> {
  try { return await call<{ exists: boolean; phase?: string }>(`/rooms/${encodeURIComponent(code.toUpperCase())}`, "GET"); }
  catch (e) { if ((e as { status?: number }).status === 404) return { exists: false }; throw e; }
}

type ServerState = Omit<RoomState, "chat" | "word" | "options" | "drop" | "zh" | "seen"> & {
  content?: { word: Word; options: string[]; drop: number[]; zh: { options: string[]; drop: number[] }; recallAssembly?: { enabled: boolean; targetLength: number; tiles: string[] } | null; fillBlankPrompt?: string | null };
  correctZh?: number;
  /** Increases on every change, so an older copy never overwrites a newer one. */
  v?: number;
  /** While the hosts read: when the server starts the clock anyway. */
  readUntil?: number;
};
type TableMessage =
  | { t: "fx"; f: Omit<Fx, "at"> }
  | { t: "state"; s: ServerState }
  | { t: "sync" }
  | { t: "chat"; m: Chat }
  | { t: "react"; r: Reaction }
  | { t: "item"; e: ItemEvent };
type SeatMessage =
  | { t: "mine"; m: { v: number; bombs: ClientBomb[]; mine: Mine | undefined; fateChosen: string | undefined } }
  | { t: "state"; s: ServerState }
  | { t: "trap"; form: string; streak: number; mastered: boolean; needed: number }
  | { t: "saved"; score: number }
  | { t: "daily" };

/** How often each seat tells the server it is still here (and picks up the latest state). */
const HEARTBEAT_MS = 4000;

/** Live room on the Devvit server. Everyone gets the same card at the same moment: the server
 *  pushes changes over Reddit's realtime channels, and each seat's heartbeat keeps it in sync. */
export function useRoom(code: string, me: Player) {
  const [state, setState] = useState<RoomState>({
    code, phase: hasServer ? "connecting" : "missing", round: 0, options: [], correct: -1, deadline: 0, players: [], chat: [],
  });
  const [ink, setInk] = useState<Ink>(null);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [fx, setFx] = useState<Fx[]>([]);
  const version = useRef(0);
  const timing = useRef<{ readUntil: number; deadline: number }>({ readUntil: 0, deadline: 0 });
  const [tickAt, setTickAt] = useState(0);
  const send = (action: string, body: Record<string, unknown> = {}) =>
    call<{ state?: ServerState }>(`/rooms/${encodeURIComponent(code)}/${action}`, "POST", { ...body, playerId: me.id, name: me.name, dir: me.dir })
      .then((r) => { if (r.state) apply(r.state); })
      .catch((e: Error & { status?: number }) => {
        if (e.status === 404) setState((p) => ({ ...p, phase: "missing" }));
        else if (action !== "ping" && action !== "leave") toast.error(e.message);
      });

  const refresh = () => call<{ state: ServerState }>(`/rooms/${encodeURIComponent(code)}/state?playerId=${encodeURIComponent(me.id)}`, "GET")
    .then((r) => apply(r.state)).catch(() => {});

  // The server deals each card once and hides the right answers (-1) until the reveal.
  const apply = (st: ServerState) => {
    if ((st.v ?? 0) < version.current) return; // an older copy arrived late
    version.current = st.v ?? 0;
    const { content, correctZh, v: _v, readUntil, ...rest } = st;
    timing.current = { readUntil: st.reading ? (readUntil ?? 0) : 0, deadline: st.phase === "question" ? st.deadline : 0 };
    setTickAt(st.reading ? (readUntil ?? 0) : st.phase === "question" ? st.deadline : 0);
    setState((prev0) => {
      // A rematch starts a new game at the same table: forget the last game's words.
      const prev = st.phase === "waiting" && prev0.phase === "final" ? { ...prev0, seen: [], missed: [], mastered: [] } : prev0;
      const seen = content && !(prev.seen ?? []).some((w) => w.id === content.word.id) ? [...(prev.seen ?? []), content.word] : prev.seen;
      // At the reveal, remember the card if this player got it wrong (judged in their own direction).
      let missed = prev.missed;
      const mine = st.players.find((p) => p.id === me.id);
      if (st.phase === "reveal" && content && mine?.role === "player" && !(missed ?? []).some((w) => w.id === content.word.id)) {
        const dir = mine.dir ?? me.dir;
        const right = dir === "ja2zh" || (dir === "en" && mine.lang === "zh") ? correctZh : st.correct;
        const isRight = content.recallAssembly?.enabled ? (mine.assembledWord ?? "") === content.word.form : mine.choice === right;
        if (!isRight) missed = [...(missed ?? []), content.word];
      }
      return { ...prev, ...rest, seen, missed, word: content?.word, options: content?.options ?? [], drop: content?.drop, zh: content ? { ...content.zh, correct: correctZh ?? -1 } : undefined, fillBlankPrompt: content?.fillBlankPrompt ?? null, recallAssembly: content?.recallAssembly ?? null, recallKind: (content as { recallKind?: RoomState["recallKind"] } | undefined)?.recallKind ?? st.recallKind ?? null };
    });
  };
  const addChat = (m: Chat) => {
    if (m.name !== me.name) playMessage(); // a soft ping for messages from others
    setState((prev) => (prev.chat.some((c) => c.id === m.id) ? prev : { ...prev, chat: [...prev.chat, m].slice(-100) }));
  };

  useEffect(() => {
    if (!hasServer) return;
    let inkTimer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;
    // A hit is shown as ink on the card of the player who was hit (4 seconds, taps pass through) and a splat by their name. No toasts.
    const onItem = (e: ItemEvent) => {
      if (e.kind !== "bomb" || !e.hitId) return;
      playSplat(e.hitId === me.id);
      if (e.hitId === me.id) {
        setInk({ by: e.from, bounced: false, key: Date.now() });
        clearTimeout(inkTimer); inkTimer = setTimeout(() => setInk(null), e.ms);
      }
    };
    const table = tableChannel(code), seat = seatChannel(code, me.id);
    connectRealtime({
      channel: table,
      onMessage: (raw) => {
        const msg = raw as unknown as TableMessage;
        if (msg.t === "state") {
          const incoming = msg.s;
          const myPersonal = incoming.personalDeadlines?.[me.id];
          // The shared copy never carries anything private (bombs, perk targets, Seal Fate): those arrive on my own channel.
          const { bombs: _b, mine: _m, fateChosen: _f, ...shared } = incoming as ServerState & { bombs?: unknown; mine?: unknown; fateChosen?: unknown };
          apply(myPersonal ? { ...shared, deadline: myPersonal } : shared);
        }
        else if (msg.t === "fx") {
          const f: Fx = { ...msg.f, at: Date.now() };
          setFx((prev) => [...prev, f].slice(-14));
          setTimeout(() => setFx((prev) => prev.filter((x) => x.id !== f.id)), 2200);
        }
        else if (msg.t === "sync") void refresh(); // scores are hidden: fetch this seat's own copy
        else if (msg.t === "chat") addChat(msg.m);
        else if (msg.t === "item") onItem(msg.e);
        else if (msg.t === "react") {
          const r = msg.r;
          playPop();
          setReactions((prev) => [...prev, r].slice(-12));
          setTimeout(() => setReactions((prev) => prev.filter((x) => x.id !== r.id)), 2600);
        }
      },
    });
    connectRealtime({
      channel: seat,
      onMessage: (raw) => {
        const msg = raw as unknown as SeatMessage;
        if (msg.t === "mine") {
          if (msg.m.v >= version.current) setState((prev) => ({ ...prev, bombs: msg.m.bombs, mine: msg.m.mine, fateChosen: msg.m.fateChosen }));
        } else if (msg.t === "state") apply(msg.s); // watchers get live picks
        else if (msg.t === "saved") toast.success(`Score saved to the leaderboard: ${msg.score} points`);
        // Daily challenge: the result, streak and today's board are saved; the result card reloads them.
        else if (msg.t === "daily") window.dispatchEvent(new Event("tandem-daily-saved"));
        // Practice games: each right answer on a trap word counts toward mastering it.
        else if (msg.t === "trap") {
          if (msg.mastered) {
            toast.success(`${msg.form} mastered! It's off your trap list.`);
            setState((prev) => ({ ...prev, mastered: [...new Set([...(prev.mastered ?? []), msg.form])] }));
          } else toast(`${msg.form}: ${msg.needed - msg.streak} more right answer${msg.needed - msg.streak === 1 ? "" : "s"} to master it.`);
        }
      },
    });

    // Take a seat (or get the same seat back), then load the table chat.
    (async () => {
      try {
        const r = await call<{ state: ServerState; chat: Chat[] }>(`/rooms/${encodeURIComponent(code)}/join`, "POST", { playerId: me.id, name: me.name, dir: me.dir });
        if (!alive) return;
        apply(r.state);
        setState((prev) => ({ ...prev, chat: r.chat }));
      } catch (e) {
        if (alive) setState((p) => ({ ...p, phase: (e as { status?: number }).status === 404 ? "missing" : p.phase }));
        if ((e as { status?: number }).status !== 404) toast.error((e as Error).message);
      }
    })();
    const beat = setInterval(() => void send("ping"), HEARTBEAT_MS);

    // Tell the server right away when the page closes, so the host role moves instantly.
    const leave = () => { void call(`/rooms/${encodeURIComponent(code)}/leave`, "POST", { playerId: me.id }, true).catch(() => {}); };
    const back = () => { if (document.visibilityState === "visible") void send("ping"); };
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", back);
    return () => {
      alive = false;
      clearTimeout(inkTimer);
      clearInterval(beat);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", back);
      disconnectRealtime(table);
      disconnectRealtime(seat);
      leave();
    };
  }, [code, me.id]);

  // Watchers also hear other watchers' messages while a card is open (players get them after the reveal).
  const myRole = state.players.find((p) => p.id === me.id)?.role;
  useEffect(() => {
    if (myRole !== "spectator") return;
    const ch = watcherChannel(code);
    connectRealtime({ channel: ch, onMessage: (raw) => addChat((raw as unknown as { m: Chat }).m) });
    return () => disconnectRealtime(ch);
  }, [code, myRole]);

  // When the reading time or the answer clock runs out, nudge the server so the table moves on right away.
  useEffect(() => {
    if (!tickAt) return;
    const t = setTimeout(() => void send("ping"), Math.max(0, tickAt - Date.now()) + 250);
    return () => clearTimeout(t);
  }, [tickAt]);

  // Resolve falling bombs promptly as they reach the thin line so they never linger un-resolved.
  const nextBombLandAt = state.phase === "question" && state.bombs?.length ? Math.min(...state.bombs.map((b) => b.landAt)) : 0;
  useEffect(() => {
    if (!nextBombLandAt) return;
    const t = setTimeout(() => void send("ping"), Math.max(40, nextBombLandAt - Date.now() + 50));
    return () => clearTimeout(t);
  }, [nextBombLandAt]);

  // "Know neither" players get a random language on each card; the server picks it when it deals.
  const mineP = state.players.find((p) => p.id === me.id);
  const dir = me.dir ?? "zh2ja";
  const view: "ja" | "zh" = dir === "ja2zh" ? "zh" : dir === "en" ? (mineP?.lang ?? "ja") : "ja";

  // Show this player the choices for the language they are guessing.
  const set = state.zh ? setFor({ options: state.options, correct: state.correct, drop: state.drop ?? [], zh: state.zh }, view === "zh" ? "ja2zh" : "zh2ja") : null;
  // Reverse Recall: the sentence for the language this player is guessing.
  const prompt = state.recallKind === "cjkChoice" && view === "zh" && state.zh?.prompt ? state.zh.prompt : state.fillBlankPrompt;
  return {
    view,
    state: set ? { ...state, view, options: set.options, correct: set.correct, drop: set.drop, fillBlankPrompt: prompt ?? null } : { ...state, view },
    start: () => void send("start"),
    next: () => void send("next"),
    hostDone: (round: number) => void send("host-done", { round }),
    choose: (i: number) => void send("answer", { choice: i, lang: view }),
    sendChat: (text: string) => void send("chat", { text }),
    takeHint: (kind: HintKind) => void send("hint", { kind }),
    // Phase 1: toggle the 15s Timed Reveal (host), set sticky Beat 2 lock-on / team-up, use a perk.
    revealMode: (timed: boolean) => void send("reveal-mode", { timedReveal: timed }),
    revealAction: (patch: { lockOnTargetId?: string | null; teamUpId?: string | null }) => void send("reveal-action", patch),
    usePerk: () => void send("perk/use"),
    // Pass 4/5: spin a slot perk, throw a falling bomb at a lane, move your paddle.
    spinSlot: () => {
      void fetch(`${API_URL}/api/rooms/${encodeURIComponent(code.toUpperCase())}/spin`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: me.id }),
      })
        .then(async (r) => {
          const data = (await r.json().catch(() => ({}))) as {
            state?: RoomState;
            spinResult?: { perk?: string; newMult?: number; stolen?: number; refundedOnCard10?: boolean; bonusPts?: number };
            error?: string;
          };
          if (!r.ok) {
            if (data.error) toast.error(data.error);
            return;
          }
          if (data.state) setState((prev) => ({ ...prev, ...data.state! }));
          // No toast: what a perk did shows as a small animation on the affected player's name.
        })
        .catch(() => {});
    },
    /** Catch ring position: x across the card (0..1), y down it (1 = the thin line), k = this screen's top area shape. The server limits its speed. */
    moveRing: (x: number, y?: number, k?: number) => {
      void fetch(`${API_URL}/api/rooms/${encodeURIComponent(code.toUpperCase())}/ring`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: me.id, x, y, k }),
      }).catch(() => {});
    },
    /** The answer I am pressing, so Peek can read it before I lock in. Other players never receive it. */
    hover: (choice: number | null) => void send("hover", { choice }),
    fx,
    // Ink washes off when the card changes.
    ink: state.phase === "question" ? ink : null,
    /** Empty target = the default target (highest ranked player who can be hit). */
    throwBomb: (targetId: string) => void send("bomb", { targetId }),
    buyShield: () => void send("shield"),
    rematch: () => void send("rematch"),
    reactions,
    react: (emoji: string) => void send("react", { emoji }),
    // Prompt 3: Horror Mode Amnesia Peek.
    /** Tap one edge to check it for the monster (the server decides what was there). */
    horrorCheck: (edge: HorrorEdge, slot?: number) => void send("horror-check", slot !== undefined ? { edge, slot } : { edge }),
    /** The lantern ring is shining on this hole (free; the server starts the grace window when it lights the monster). */
    horrorLight: (edge: HorrorEdge, slot: number) => void send("horror-light", { edge, slot }),
    /** Old name kept for callers that still hold a hatch: a press is now a check. */
    horrorPeek: (side: "left" | "right" | null) => { if (side) void send("horror-check", { edge: side }); },
    // Prompt 5 + v2: Overclock rapid spin (rolls a perk & tracks heat / hazard bomb).
    overclockSpin: () => {
      void fetch(`${API_URL}/api/rooms/${encodeURIComponent(code.toUpperCase())}/overclock`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: me.id }),
      })
        .then(async (r) => {
          const data = (await r.json().catch(() => ({}))) as {
            state?: ServerState;
            spinResult?: { perk?: string; newMult?: number; stolen?: number };
            heatResult?: { heatPct?: number; overheated?: boolean };
          };
          if (data.heatResult?.overheated) {
            playOverheatSizzle();
          }
          if (data.state) apply(data.state);
        })
        .catch(() => {});
    },
    // v2 Selective Nen Vows & Random-Spin Fate
    toggleVow2: (active: boolean) => void send("vow2", { active }),
    toggleVow3: (active: boolean) => void send("vow3", { active }),
    assignFate: (perk: string) => void send("fate", { perk }),
    // Prompt 5: Reveal chaos vote (0-5).
    castRevealVote: (perk: string, delta: 1 | -1) => void send("reveal-vote", { perk, delta }),
    // Prompt 5: Level 2 Immunity toggle.
    toggleImmunity: () => void send("immunity/toggle"),
    // Prompt 5: [Let It Hit] intercept accept/reject.
    respondLetItHit: (accept: boolean) => void send("immunity/let-it-hit", { accept }),
    // Prompt 2: Submit assembled Recall word.
    submitRecallAssembly: (assembledWord: string) => void send("answer", { assembledWord, lang: view }),
    /** One tap on Team Up joins the fight against the Killer Bot. */
    joinKiller: () => void send("killer/join"),
  };
}

// --- Phase 1: Timed Reveal, Recall & Slot Perk Constants ---
export const REVEAL_TIMED_SECONDS = 15;
export const REVEAL_BEAT1_SECONDS = 5; // 0-5s clean word reveal + trap flash
export const REVEAL_BEAT2_SECONDS = 10; // 5-15s action bar (Lock-On, Team Up, Votes)

export const RECALL_COUNT = 3;
export const RECALL_MIN_CARD = 4; // 1-indexed Card 4
export const RECALL_MAX_CARD = 9; // 1-indexed Card 9

export const INK_MS = 4000; // 4s visual ink with pointer-events-none click-through (no button lockout)
export const SLOT_COOLDOWN_MS = 1000; // 1s cooldown between slot spins (server/room-logic.js)

export const SLOT_PERK = {
  DISARM: 'DISARM',
  MIND_PEEK: 'MIND_PEEK',
  BODY_DOUBLE: 'BODY_DOUBLE',
  LUCKY_BREAK: 'LUCKY_BREAK',
} as const;

export type SlotPerkType = (typeof SLOT_PERK)[keyof typeof SLOT_PERK];

export interface RevealState {
  timedMode: boolean; // false = casual host-advance fallback; true = 15s auto-advance
  revealStartedAt: number | null;
  revealDeadline: number | null;
  stickyLockOn: Record<string, string | null>; // attackerId -> targetId
  stickyTeamUp: Record<string, string | null>; // playerId -> allyId
}


