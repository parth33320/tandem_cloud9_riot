// Live rooms for Tandem on Devvit. Same rules as the original Socket.IO server (room-logic.js), but:
//  - each room is one JSON value in Redis, changed with an optimistic lock (two answers at once both count);
//  - changes reach every seat over Reddit realtime channels;
//  - there are no server timers: the reading time and answer clock are deadlines, checked on every request
//    (each seat sends a heartbeat every few seconds and a nudge when a deadline passes);
//  - "connected" means "sent a heartbeat recently".
import { Hono } from 'hono';
import { context, realtime, redis } from './devvit-shim';
// Plain JS module shared with the original server.
import * as logic from './room-logic.js';
import { WORDS, dealRound, dealWord, dealReverseRecall, reverseEligible } from '../client/lib/content';
import type { Word } from '../client/lib/words';
import { getJSON, mutateJSON, Conflict } from './store';
import { getHintsBatch, type WordHint } from './db/hints-dao.js';
import { drawWords, enrichInBackground } from './db/words-dao.js';
import { classifyArchetype, recordMatchLog, type PlayerMatchSummary } from './db/telemetry-dao.js';
import * as botAi from './bot-ai.js';
import * as H from './horror';
import * as B from '../shared/bombs.js';
import * as K from '../shared/killer.js';
import { getDeterministicHintForWord } from './ai.js';
import {
  HttpError, approvedWords, currentAccount, recordMiss, recordPracticeRight, saveScore, trapWords, accountsById, DIRS, type Direction,
} from './data';
import { fromRow, hash } from '../client/lib/words';
import { DAILY_CARDS, countCard, countGuestPlay, dailyDeck, dailySeed, dayNumber, recordDaily } from './daily';

// The room-logic.js exports are untyped (plain JS); pull the Pass 4/5 helpers off the module.
const {
  EXTENDED_PERKS, ROUND_MS, SLOT_COOLDOWN_MS,
  computeLobbyBellCurve, getScaledShopPrice, computeSpeedMultiplier, computeBellCurveCardPoints,
  resolveCumulativeMultiplier, resolveMicroScoreSteal, resolveTimeSteal,
  resolveShortBet, resolveGamblersLink, resolveMarginLeverage, settleRoundEconomy,
} = logic as any;
// Short local aliases for the Map/array shaped helpers.
const microScoreSteal = resolveMicroScoreSteal;
const timeSteal = resolveTimeSteal;
const shortBet = resolveShortBet;
const gamblersLink = resolveGamblersLink;
const marginLeverage = resolveMarginLeverage;
const cumulativeMultiplier = resolveCumulativeMultiplier;
const settleRoundEconomyLoose = settleRoundEconomy;

type L = {
  ITEM_COST: { bomb: number; shield: number }; INK_MS: number; HIDE_LAST: number; REACTIONS: string[]; HINT_COST: Record<string, number>; MASTER_AFTER: number;
  canBomb: (r: Room, a?: Seat, b?: Seat, cost?: number) => boolean; canShield: (r: Room, p?: Seat, cost?: number) => boolean; bombHits: (a: Seat, b: Seat) => Seat | null;
  scoresHidden: (r: Room, total: number) => boolean; playerView: (p: object, viewerId: string | null, hidden: boolean) => object;
  roundPoints: (used: string[], streak: number, final: boolean) => number; canStart: (r: Room, id: string) => boolean;
  chatChannel: (p: Seat) => 'players' | 'spectators'; canAdvance: (r: Room, id: string) => boolean; nextCreator: (r: Room) => string | null;
  allRead: (r: Room) => boolean; everyoneAnswered: (r: Room) => boolean; featuredRounds: (count: number, total: number) => number[];
  practiceDeck: (traps: Word[], pool: Word[], total: number) => Word[]; rightFor: (r: Room, p: Seat) => number | undefined;
  // Phase 1 rules from room-logic.js (declared here because the JS module is untyped).
  generateRecallIndices: (rng?: () => number) => number[];
  isRecallCard: (cardIndex: number, recallIndices?: number[]) => boolean;
  createRevealState: (opts?: { timedMode?: boolean; now?: number; prevStickyLockOn?: Record<string, string | null>; prevStickyTeamUp?: Record<string, string | null> }) => { timedMode: boolean; revealStartedAt: number; revealDeadline: number | null; stickyLockOn: Record<string, string | null>; stickyTeamUp: Record<string, string | null> };
  resolveDisarm: (targetPlayer: object | null, currentCardIndex: number) => { applied: boolean; reason?: string; disarmedItem?: string; cooldownUntilCard?: number; playerPatch?: { shieldCooldownUntilCard?: number; inkBombCooldownUntilCard?: number } } & Record<string, unknown>;
  resolveMindPeek: (targetPlayer: object | null, now?: number) => { applied: boolean; reason?: string; targetId?: string; peekedChoice?: number; expiresAt?: number } & Record<string, unknown>;
  resolveBodyDoubleHit: (args: { targetId: string; activeDecoys?: object[]; rng?: () => number }) => { hitLanded: boolean; decoyFizzled?: boolean; consumedDecoyId?: string | null } & Record<string, unknown>;
  resolveLuckyBreak: (args: { hasLuckyBreak?: boolean; isCorrect?: boolean; cardIndex?: number; recallIndices?: number[]; pickedChoice?: number }) => { triggered: boolean; consumeLuckyBreak?: boolean; disabledChoice?: number } & Record<string, unknown>;
  PERKS: { DISARM: 'DISARM'; MIND_PEEK: 'MIND_PEEK'; BODY_DOUBLE: 'BODY_DOUBLE'; LUCKY_BREAK: 'LUCKY_BREAK' };
};
const R = logic as unknown as L;

/** Plan 1 BOOKMARK: perks that are never saved as the bookmarked perk (one-shot or self-referential). */
const BOOKMARK_UNSAFE_PERKS = new Set<string>(['MARGIN_LEVERAGE', 'SHORT_BET', 'RANDOM_SPIN_FATE', 'BOOKMARK']);

const READ_CAP_MS = 25000, TOTAL = 10, LEAD_MS = 1500; // TOTAL must match TOTAL_ROUNDS in src/client/lib/room.ts (daily challenges use DAILY_CARDS) // ROUND_MS comes from room-logic.js
/** A seat counts as "at the table" if it sent a heartbeat this recently (seats beat every 4 s). */
const ONLINE_MS = 15000;
/** Rooms are forgotten a day after their last change. */
const ROOM_TTL = 24 * 3600;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

type Content = ReturnType<typeof dealRound>;
type Seat = {
  id: string; name: string; role: 'player' | 'spectator'; dir: Direction; lang: 'ja' | 'zh' | null;
  score: number; choice: number | null; hints: string[]; hintsTotal: number;
  streak?: number; bestStreak?: number; gain?: number; lostStreak?: number; correct?: number; played?: number;
  shield?: boolean; bombRound?: number; itemsUsed?: number; lastReact?: number;
  /** Phase 1 slot perks: consumed when used; LUCKY_BREAK is consumed on its first wrong tap. */
  activePerk?: string | null;
  shieldCooldownUntilCard?: number | undefined;
  inkBombCooldownUntilCard?: number | undefined;
  mindPeekFlash?: { targetId: string; peekedChoice: number; expiresAt: number } | null;
  disabledChoices?: number[];
  /** Daily challenge: 🟩 / 🟥 per card, for the shared result. */
  marks?: string;
  /** Reddit user id of a logged-in player (saves scores and trap words). */
  accountId: string | null;
  /** Last heartbeat. */
  seen: number;
  /** Connected at the last check (room-logic.js reads `socketId`; it is set from this). */
  online: boolean;
  socketId?: string | null;
  /** Pass 4: live Bell-Curve multiplier and margin debt. */
  roundMultiplier?: number;
  marginDebt?: number;
  /** Pass 4: slot spin bookkeeping (lastSpinAt, cooldown and next-card time penalties). */
  lastSpinAt?: number | undefined;
  nextCardTimePenaltyMs?: number | undefined;
  personalDeadline?: number | undefined;
  answeredAt?: number | undefined;
  /** Pass 5: falling bomb shield / immunity flags. */
  hasShield?: boolean;
  level2ImmunityActive?: boolean;
  /** Pass 5: ink (4s click-through) until when this seat was hit by a falling bomb. */
  inkUntil?: number;
  inkBombCount?: number;
  /** Stage 2: the card where a bomb last hit this seat (default bombs skip it until the next card). */
  bombHitRound?: number | undefined;
  /** Stage 2: Wide Catch and Bomb Magnet last for one card. */
  wideCatchRound?: number | undefined;
  magnetRound?: number | undefined;
  /** Stage 2: the answer this seat is pressing (Peek can read it before they lock in). */
  hoveredChoice?: number | null | undefined;
  freeHintAvailable?: boolean;
  freeEliminateAvailable?: boolean;
  freeHints?: string[];
  /** Prompt 1: Auto-Vow restraint pending on this seat. */
  activeVow?: { category: string; rule: string; bonusPts: number; honored: boolean; targetRound: number } | null;
  /** Prompt 1: perk bookmarked via PARALLEL_FUTURE, rounds remaining. */
  bookmarkedPerk?: string | null;
  bookmarkRoundsLeft?: number | undefined;
  /** Prompt 5: Overclock heat (0-100). */
  overclockHeat?: number | undefined;
  lastOverclockCoolAt?: number | undefined;
  /** Prompt 5: seat locked out of spinning when overheat reached 100%. */
  slotLockedCard?: boolean | undefined;
  /** Prompt 5: breakdown rounds remaining. */
  breakdownRoundsLeft?: number | undefined;
  /** Prompt 5: MOOD_FLIP active flag. */
  moodFlipActive?: boolean | undefined;
  /** Plan 1: last safe perk this seat held (BOOKMARK saves it). */
  lastSafePerk?: string | null;
  /** Plan 1: MIND_PEEK anonymous per-option pick/hover counts [A,B,C,D] and expiry. */
  mindPeekCounts?: number[] | null;
  mindPeekUntil?: number | undefined;
  /** rematch credit granted on Card 10. */
  rematchCredit?: boolean | undefined;
  /** Prompt 5: Let It Hit intercept prompt (steal bracket). */
  letItHitPrompt?: { stealAmount: number; netGain: number; expiresAt: number } | null;
  /** Prompt 6: Cursor Hex applied to this seat (HEAVY_CURSOR or INVERTED_CONTROLS). */
  cursorHex?: { type: 'HEAVY_CURSOR' | 'INVERTED_CONTROLS'; until: number } | null;
  /** Plan 1: PARALLEL_FUTURE rewind window expiry (ms). */
  parallelFutureUntil?: number | undefined;
  /** Plan 1: snapshot taken when PARALLEL_FUTURE activated. */
  parallelFutureSnapshot?: {
    score: number;
    lanternPct?: number | null;
    inkUntil?: number | null;
    cursorHex?: { type: string; until: number } | null;
    streak?: number | null;
    pendingScareAt?: number | null;
  } | null;
  /** Prompt 2: assembled word submitted on a Recall card (set instead of an option index). */
  assembledWord?: string | null;
  /** Prompt 5: consecutive whiffing slot spins (resets each round). */
  consecutiveSlotWhiffs?: number | undefined;
  /** v2 Anti-Sandbagging & Balance */
  hexCooldownCard?: number | undefined;
  cleanKnowledgeTotal?: number | undefined;
  /** v2 Selective Nen Vows */
  hasHorrorVow?: boolean | undefined;
  hasVow2Active?: boolean | undefined;
  hasVow3AllIn?: boolean | undefined;
  nextCardOverclockBoost?: number | undefined;
  /** v2 Horror Mode per-player state */
  lanternPct?: number | undefined;
  activePeekSide?: 'none' | 'left' | 'right' | undefined;
  silenceUntil?: number | undefined;
  horrorBlackoutUntil?: number | undefined;
  horrorBonusCanceled?: boolean | undefined;
  mugshotStateCode?: number | undefined;
  /** v2 Random-Spin Fate & Overclock bookkeeping */
  spinCountRound?: number | undefined;
  fatePendingOwner?: boolean | undefined;
  lastHesitationTickAt?: number | undefined;
  isBot?: boolean | undefined;
  /** Horror Mode: this player's own monster and four edge breaches. */
  hz?: H.HzSeat | undefined;
  /** Bots: when they will check an edge next. */
  botHzCheckAt?: number | undefined;
  /** Bots: bell-curve skill and how often this bot has spun the slot. */
  botZ?: number | undefined; spinCount?: number | undefined;
  /** Game Director: this game's split economy and play counters (server only, reset on card 1, sent to telemetry at the end). */
  stats?: SeatStats | undefined;
  /** Anti-cheese: a short guard after several chaos hits in a row, a softer shield and more Disarm / Peek in the slot. */
  chaosGuardUntil?: number | undefined;
  softShieldUntilRound?: number | undefined;
  scoutBoostUntilRound?: number | undefined;
  /** The card this seat last collected a bounty on #1 (one per card). */
  bountyRound?: number | undefined;
};
export type SeatStats = {
  macroPts?: number; aggroPts?: number; bombs?: number; shields?: number; spins?: number;
  hitsLanded?: number; hitsTaken?: number; hitStreak?: number; lastHitRound?: number;
  answerMsSum?: number; answers?: number; perks?: string[]; bounties?: number;
};
type Msg = { id: string; name: string; text: string; channel: 'players' | 'spectators' };
type Stored = {
  code: string; phase: 'waiting' | 'dealing' | 'question' | 'reveal' | 'final'; round: number;
  players: Seat[]; creatorId: string | null; ownerId: string | null; seed: number;
  deadline: number; baseDeadline?: number; readUntil: number; reading: boolean; correct: number; content: Content | null;
  done: string[]; seenIds: number[]; queue: Record<string, Word>; practiceFor: string | null;
  heldChat: Msg[]; games: number; v: number;
  /** Daily challenge number (one player, the day's fixed cards). */
  daily?: number;
  /** Cards in this game (daily challenges are shorter). */
  total?: number;
  /** A past daily challenge replayed from the archive (doesn't count toward streaks, boards or stats). */
  archive?: boolean;
  /** Phase 1: 3 non-adjacent card indices (0-based) within Cards 4-9; [] in Daily/solo rooms. */
  recallIndices?: number[];
  /** This card's Recall kind: "assembly" (build the word from tiles) or "cjkChoice" (Reverse Recall). */
  recallKind?: 'assembly' | 'choice' | 'cjkChoice' | null;
  /** Phase 1: false = casual host-advance fallback; true = 15s auto-advance of the Reveal. */
  timedReveal?: boolean;
  /** Phase 1: when the Reveal phase began (drives the 5s Beat 1 / 5-15s Beat 2 split). */
  revealStartedAt?: number | null;
  /** Phase 1: revealStartedAt + 15000 when timedReveal is enabled; null otherwise. */
  revealDeadline?: number | null;
  /** Phase 1: each player's Lock-On target (attackerId -> targetId), sticky across rounds. */
  stickyLockOn?: Record<string, string | null>;
  /** Phase 1: each player's Team-Up ally (playerId -> allyId), sticky across rounds. */
  stickyTeamUp?: Record<string, string | null>;
  /** Pass 4: overtime gained from Time Steal slot perks (ms). */
  overtimeMs?: number;
  /** Stage 2: bombs in the air. Each is aimed at one player (or the Overclock hazard at everyone). */
  bombs?: B.Bomb[];
  /** Stage 2: each seat's catch ring (card width fraction), speed limited by the server. */
  rings?: Record<string, B.Ring>;
  /** Votes from the last Reveal are in revealTally; the chosen Seal Fate perk is in activeFate (owner only). */
  /** Pass 4: open short bets (cascading puts). */
  shortBets?: Array<Record<string, any>>;
  /** Pass 4: open gambler links. */
  gamblersLinks?: Array<Record<string, any>>;
  /** Pass 4: the last round's economy ledger. */
  lastRoundLedger?: Array<Record<string, any>>;
  /** Snapshot of player scores when Card 10 starts (decides last-place 8% comeback roll). */
  card10StartScores?: Record<string, number>;
  /** Prompt 3: Horror Mode toggles. */
  horrorMode?: boolean;
  lanternPct?: number;
  activePeekSide?: 'left' | 'right' | null;
  mugshotState?: { side: 'left' | 'right' | null; active: boolean; caught: boolean } | null;
  nextMonsterAt?: number | undefined;
  monsterSpawnedAt?: number | undefined;
  wrongPeekCharged?: boolean | undefined;
  nextBotBombAt?: number | undefined;
  /** Who has led after each card, and for how many cards in a row (the Game Director reads it). */
  leadStreak?: { id: string; n: number } | undefined;
  /** Extra random lexicon words drawn with the deck: the Game Director steers the next card from these too. */
  reserve?: Word[] | undefined;
  /** The Game Director's call for the current card (bot-ai.js evaluateDirective). Server-decided, public. */
  director?: Record<string, any> | null | undefined;
  parallelFuturePreview?: { word: string; isGuaranteedRecall?: boolean; cue?: string | undefined; expiresAt: number } | null | undefined;
  /** Prompt 6: Reveal chaos vote per seat (0-5). */
  /** Reveal votes: playerId -> perk -> votes. Each player only ever receives their own. */
  revealVotes?: Record<string, Record<string, number>>;
  /** Votes from the last Reveal, summed per perk. Adds that many extra entries to this card's slot-spin pool. */
  revealTally?: Record<string, number>;
  /** Prompt 1: active predatory / margin loans. */
  predatoryLoans?: Array<{ lenderId: string; borrowerId: string; principal: number }>;
  /** Stage 3: the Killer Bot (appears once per game on card 3, multiplayer only). It is not a player. */
  killer?: K.Killer | null;
  killerSpawned?: boolean;
  /** Horror: when oil last drained for a held hatch. */
  lastPeekTickAt?: number | undefined;
  /** Prompt 1/6: turn-by-turn financial ledger. */
  matchLedger?: Array<{ round: number; playerId: string; playerName?: string; label: string; delta: number }>;
  /** v2 Random-Spin Fate: secret perk forced on rivals' spin #1..#4 next card. */
  activeFate?: { ownerId: string; ownerName?: string; perk: string; targets: Record<string, number>; round: number } | null;
  fateBroadcastMsg?: string | null;
  isDaily?: boolean;
  isSolo?: boolean;
};
/** The room as room-logic.js expects it (players in a Map, `done` as a Set). */
type Room = Omit<Stored, 'players' | 'done'> & { players: Map<string, Seat>; done: Set<string> };

/** Realtime messages must be plain JSON (no undefined values). */
const push = (channel: string, msg: unknown) => realtime.send(channel, JSON.parse(JSON.stringify(msg)) as Parameters<typeof realtime.send>[1]);
const roomKey = (code: string) => `room:${code}`;
const chatKey = (code: string) => `chat:${code}`;
const safe = (s: string) => s.replace(/[^a-zA-Z0-9_]/g, '');
const tableChannel = (code: string) => `tandem_${safe(code)}`;
const watcherChannel = (code: string) => `tandem_${safe(code)}_w`;
const seatChannel = (code: string, id: string) => `tandem_${safe(code)}_p_${safe(id)}`;
const tot = (r: { total?: number | undefined }) => r.total ?? TOTAL;
/** Daily challenges are played alone, so scores never "go dark". */
const hiddenNow = (r: Room) => !r.daily && R.scoresHidden(r, tot(r));
/** A daily game counts (streak, boards, card stats) only when played on its own day, not from the archive. */
const counts = (r: { daily?: number | undefined; archive?: boolean | undefined }) => !!r.daily && !r.archive && r.daily === dayNumber();
/** A Horror Daily keeps the streak alive but has no board and no card stats, so its +0.4x bonus never touches normal scores. */
const onBoard = (r: { daily?: number | undefined; archive?: boolean | undefined; horrorMode?: boolean | undefined }) => counts(r) && !r.horrorMode;
const cleanCode = (c: unknown) => String(c ?? '').slice(0, 8).toUpperCase().replace(/[^A-Z0-9]/g, '');

function newRoom(code: string): Stored {
  return {
    code, phase: 'waiting', round: 0, players: [], creatorId: null, ownerId: null, seed: Math.floor(Math.random() * 1e9) + 1,
    deadline: 0, readUntil: 0, reading: false, correct: -1, content: null, done: [], seenIds: [], queue: {}, practiceFor: null,
    heldChat: [], games: 1, v: 1,
    recallIndices: [], timedReveal: false, revealStartedAt: null, revealDeadline: null, stickyLockOn: {}, stickyTeamUp: {},
    overtimeMs: 0, bombs: [], rings: {}, shortBets: [], gamblersLinks: [], lastRoundLedger: [], card10StartScores: {},
    horrorMode: false, lanternPct: 100, activePeekSide: null, mugshotState: null, revealVotes: {}, predatoryLoans: [], killer: null, killerSpawned: false, matchLedger: [],
  };
}
const hydrate = (s: Stored): Room => ({ ...s, players: new Map(s.players.map((p) => [p.id, { ...p, socketId: p.online ? 'live' : null }])), done: new Set(s.done) });
const dehydrate = (r: Room): Stored => ({ ...r, players: [...r.players.values()].map(({ socketId: _s, ...p }) => p), done: [...r.done] });
/** The parts of a room everyone sees change (heartbeat times don't count). */
const fingerprint = (s: Stored) => JSON.stringify({ ...s, v: 0, players: s.players.map(({ seen: _s, lastReact: _l, ...p }) => p) });

/** Who is sending this request: a logged-in Redditor is always their own Reddit id; a guest keeps the id their browser made. */
function seatId(body: { playerId?: unknown }): string {
  if (context.userId) return context.userId;
  const id = String(body.playerId ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  if (!id || id.startsWith('t2_')) throw new HttpError(400, 'Missing seat id.');
  return id;
}

/** Things to do after a change is saved (never inside the retried write). */
type Effect = () => Promise<unknown>;

// Serve the current card, applying the Recall prompt swap for Recall cards.
function buildServedCard(r: Room) {
  const c = r.content!;
  const base = { word: c.word, options: c.options, drop: c.drop, zh: { options: c.zh.options, drop: c.zh.drop } };
  const cardIndex = (r.round ?? 1) - 1;
  const recallIndices = r.recallIndices ?? [];
  if (recallIndices.includes(cardIndex) && r.recallKind === 'cjkChoice') {
    const rc = c as unknown as { prompt: string; zh: { prompt: string } };
    // During the question the word is the answer: send only what the card shows (the sentence and the choices).
    const word = r.phase === 'question' ? { id: 0, form: '', zhForm: '', reading: '', pinyin: '', ja: '', zh: '', relation: c.word.relation, category: '', facts: [] } : c.word;
    return { ...base, word, prompt: rc.prompt, fillBlankPrompt: rc.prompt, zh: { ...base.zh, prompt: rc.zh.prompt }, isRecall: true, recallKind: 'cjkChoice' as const, recallAssembly: null };
  }
  if (recallIndices.includes(cardIndex)) {
    // The prompt names the real meaning (Japanese first, else Chinese), never a placeholder.
    const cardLike: Record<string, any> = { ...base, prompt: undefined, meaning: c.word.ja || c.word.zh || undefined };
    const applied = applyRecallPromptIfNeeded(cardLike, cardIndex, recallIndices);
    const seenWords = (r.seenIds ?? [])
      .filter((id) => id !== c.word.id)
      .map((id) => WORDS.find((w) => w.id === id)?.form ?? Object.values(r.queue ?? {}).find((w) => w.id === id)?.form)
      .filter((f): f is string => typeof f === 'string' && f.length > 0 && f !== c.word.form);
    const recallAssembly = logic.buildRecallAssembly(c.word.form, seenWords);
    return { ...base, prompt: applied.prompt, fillBlankPrompt: applied.prompt, isRecall: applied.isRecall, recallAssembly };
  }
  return base;
}

function publicState(r: Room, viewerId: string | null = null) {
  const hidden = hiddenNow(r);
  const viewer = viewerId ? r.players.get(viewerId) : null;
  const sharedDeadline = r.deadline
    ? (r.baseDeadline ?? r.deadline) + (r.overtimeMs ?? 0)
    : 0;
  const viewerDeadline = viewer?.personalDeadline ?? sharedDeadline;
  const personalDeadlines: Record<string, number> = {};
  for (const p of r.players.values()) {
    if (p.personalDeadline) personalDeadlines[p.id] = p.personalDeadline;
  }
  return {
    v: r.v, code: r.code, phase: r.phase === 'dealing' ? 'waiting' : r.phase, round: r.round, deadline: viewerDeadline, reading: !!r.reading,
    personalDeadlines: Object.keys(personalDeadlines).length ? personalDeadlines : undefined,
    readUntil: r.readUntil, creatorId: r.creatorId ?? undefined, practice: !!r.practiceFor, total: tot(r), daily: r.daily,
    // Pass 3/4/5: live Bell-Curve, falling bombs, paddle positions and the round economy ledger.
    bellCurve: getRoomBellCurve(r) ?? null,
    // Only the player a bomb is aimed at (or everyone, for the Overclock hazard) is told about it.
    bombs: viewerId ? bombsFor(r, viewerId) : [],
    ring: viewerId ? (r.rings?.[viewerId]?.x ?? null) : null,
    ringY: viewerId ? (r.rings?.[viewerId]?.y ?? null) : null,
    mine: viewerId ? mineView(r, viewerId) : undefined,
    // Seal Fate: only the owner learns the perk. Everyone else only gets the warning in fateBroadcastMsg.
    fateChosen: fateChosenFor(r, viewerId),
    lastRoundLedger: r.lastRoundLedger ?? [],
    // Phase 1: Recall cards, timed Reveal, sticky lock-on / team-up.
    recallIndices: r.recallIndices ?? undefined,
    timedReveal: r.timedReveal ?? undefined,
    revealStartedAt: r.revealStartedAt ?? undefined,
    revealDeadline: r.revealDeadline ?? undefined,
    stickyLockOn: r.stickyLockOn ?? undefined,
    stickyTeamUp: r.stickyTeamUp ?? undefined,
    // Pass 6: Horror Mode, reveal votes, and turn-by-turn financial ledger.
    horrorMode: Boolean(r.horrorMode),
    lanternPct: r.horrorMode ? (viewer?.lanternPct ?? r.lanternPct ?? 100) : undefined,
    activePeekSide: r.horrorMode ? (r.activePeekSide ?? null) : undefined,
    mugshotState: r.horrorMode ? (r.mugshotState ?? null) : undefined,
    mugshotStateCode: r.horrorMode ? (viewer?.mugshotStateCode ?? 0) : undefined,
    silenceUntil: r.horrorMode ? (viewer?.silenceUntil ?? 0) : undefined,
    horrorBlackoutUntil: r.horrorMode ? (viewer?.horrorBlackoutUntil ?? 0) : undefined,
    fateBroadcastMsg: r.fateBroadcastMsg ?? null,
    // Only your own votes; everyone sees the same tally of what the table voted for.
    revealVotes: viewerId ? (r.revealVotes?.[viewerId] ?? {}) : undefined,
    revealTally: r.revealTally && Object.keys(r.revealTally).length ? r.revealTally : undefined,
    matchLedger: r.matchLedger?.length ? r.matchLedger : undefined,
    parallelFuturePreview: r.parallelFuturePreview && r.parallelFuturePreview.expiresAt > Date.now() ? r.parallelFuturePreview : null,
    // The daily result screen lists every card of the game, even if this browser joined partway through.
    deck: r.daily && r.phase === 'final' ? r.seenIds.map((id) => WORDS.find((w) => w.id === id) ?? Object.values(r.queue).find((w) => w.id === id)).filter(Boolean) : undefined,
    archive: r.daily ? !onBoard(r) : undefined,
    // Same card for everyone; the right answers stay hidden until the reveal.
    content: r.content ? buildServedCard(r) : undefined,
    recallKind: r.phase === 'question' || r.phase === 'reveal' ? (r.recallKind ?? null) : null,
    correct: r.phase === 'question' ? -1 : r.correct,
    correctZh: r.phase === 'question' || !r.content ? -1 : r.content.zh.correct,
    // The Killer Bot is public: everyone sees where it stands, who it hunts and how many have teamed up.
    killer: K.view(r.killer, [...r.players.values()] as any[]),
    // The Game Director's public levers for this card (bounty on #1, knowledge card). Same for every viewer.
    director: directorView(r),
    hiddenFrom: r.daily ? undefined : tot(r) - R.HIDE_LAST + 1,
    players: [...r.players.values()].map(({ socketId: _s, accountId, seen: _seen, online, lastReact: _l, ...p }) => {
      const viewed = R.playerView({ ...p, signedIn: !!accountId, online }, viewerId, hidden) as Record<string, any>;
      // v2 Section 13.4: never leak opponent cleanKnowledgeTotal on dark-score cards (Cards 8-10).
      if (hidden && p.id !== viewerId) delete viewed['cleanKnowledgeTotal'];
      // Director counters stay on the server (they go to telemetry at the end of the game).
      delete viewed['stats'];
      redactForViewer(viewed, p.id, viewerId, viewer?.role ?? null, r.phase);
      return Object.assign(viewed, {
        freeHintAvailable: Boolean(p.freeHintAvailable),
        freeEliminateAvailable: Boolean(p.freeEliminateAvailable),
      });
    }),
  };
}

// ---- Game flow (mirrors the original server) -----------------------------------------------

/** Words dealt earlier in this game (cards 0..round-2), oldest first. */
function seenWords(r: Room): Word[] {
  return (r.seenIds ?? []).map((id) => WORDS.find((w) => w.id === id) ?? Object.values(r.queue ?? {}).find((w) => w.id === id)).filter((w): w is Word => !!w);
}
/**
 * Half of the Recall cards (seeded) are Reverse Recall, when an earlier word has real clue sentences.
 * Exported so the rule can be tested without a server. `force` skips the coin flip.
 */
export function reverseRecallFor(r: Room, round: number, pool: Word[], n: number, force = false) {
  if (r.daily || r.practiceFor || !R.isRecallCard(round - 1, r.recallIndices ?? [])) return null;
  if (!force && n % 2 !== 0) return null;
  const seen = seenWords(r);
  const eligible = reverseEligible(seen);
  if (!eligible.length) return null;
  const target = eligible[n % eligible.length]!;
  return dealReverseRecall(target, seen, pool, n);
}
/** Is this an assembly Recall card (build the word from tiles)? Older rooms without a kind: words of 2+ characters. */
export function isAssemblyCard(r: Room): boolean {
  if (!R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? [])) return false;
  if (r.recallKind) return r.recallKind === 'assembly';
  return [...(r.content?.word?.form ?? '')].length >= 2;
}
/** Is this seat right on this card? Assembly Recall compares the built word; every other card compares the choice. */
export function isAnswerRight(r: Room, p: Seat): boolean {
  if (isAssemblyCard(r)) return (p.assembledWord ?? '') === (r.content?.word?.form ?? '');
  return p.choice !== null && p.choice !== undefined && p.choice === R.rightFor(r, p);
}
/** The unstealable Clean-Knowledge Bonus: any Recall card (assembly or Reverse) answered right, +40 or +80 with Vow 2. */
export function cleanBonusFor(r: Room, p: Seat, right: boolean): number {
  const recall = R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? []);
  if (!right || !recall || r.daily || r.practiceFor) return 0;
  return p.hasVow2Active ? (logic as any).RECALL_CLEAN_BONUS_VOW2 : (logic as any).RECALL_CLEAN_BONUS_BASE;
}

export function startRound(r: Room, round: number, lead: number, pool: Word[]) {
  // Daily challenges deal the same answer order to everyone.
  const n = r.daily ? dailySeed(r.daily, round) : Math.floor(Math.random() * 1e9);
  botAi.reconcileBotRoster(r);
  const pick = r.queue[String(round)];
  // Recall cards: some become Reverse Recall, on a word seen earlier this game (it is not dealt again as new).
  const recall = R.isRecallCard(round - 1, r.recallIndices ?? []);
  const reverse = recall ? reverseRecallFor(r, round, pool, n) : null;
  const seen = seenWords(r);
  // Recall rounds strictly reuse words seen earlier in this game; normal rounds pick unseen words.
  const content = reverse ?? (recall && seen.length > 0
    ? dealWord(seen[n % seen.length]!, pool, n)
    : (pick && !r.seenIds.includes(pick.id) ? dealWord(pick, pool, n) : dealRound(n, r.seenIds, pool)));
  // A one-character word cannot be built from tiles: that Recall card is answered by picking (English choices).
  r.recallKind = reverse ? 'cjkChoice' : recall ? ([...content.word.form].length >= 2 ? 'assembly' : 'choice') : null;
  if (!r.seenIds.includes(content.word.id)) r.seenIds.push(content.word.id);
  // The clock waits for the hosts to finish reading (at most READ_CAP_MS, long enough to read four long answers aloud).
  // Votes cast in the Reveal steer this card's spin pool, then reset.
  const tally: Record<string, number> = {};
  // Game Director: while the leader is under pressure, trailing seats' votes count double in the public tally.
  const voteW = Number(r.director?.['trailingVoteWeight'] ?? 1);
  const voters = [...r.players.values()];
  for (const [vid, mine] of Object.entries(r.revealVotes ?? {})) {
    const w = voteW > 1 && (botAi as any).isTrailingSeat(voters, vid) ? voteW : 1;
    for (const [perk, n] of Object.entries(mine)) tally[perk] = (tally[perk] ?? 0) + n * w;
  }
  r.revealTally = tally; r.revealVotes = {};
  r.bombs = [];
  if (round === 1) { r.killer = null; r.killerSpawned = false; r.director = null; }
  Object.assign(r, { round, phase: 'question', content, correct: content.correct, deadline: 0, reading: true, readUntil: Date.now() + lead + READ_CAP_MS, done: new Set() });
  if (K.shouldSpawn({ round, spawned: !!r.killerSpawned, daily: !!r.daily, practice: !!r.practiceFor, players: [...r.players.values()] as any[] })) {
    r.killer = K.spawnKiller(round, [...r.players.values()] as any[], Date.now());
    r.killerSpawned = true;
  }
  if (round === tot(r)) {
    const snap: Record<string, number> = {};
    for (const p of r.players.values()) {
      if (p.role === 'player') snap[p.id] = Number(p.score ?? 0);
    }
    r.card10StartScores = snap;
  }
  // Promote any activeFate set during the previous Reveal to apply to this round.
  if (r.activeFate && r.activeFate.round !== round) {
    r.activeFate = null;
    r.fateBroadcastMsg = null;
  }
  for (const p of r.players.values()) {
    p.choice = null; p.hints = []; p.lang = null; p.gain = 0; p.lostStreak = 0;
    p.freeHints = [];
    // A new game starts the Director's counters, guard and bounty bookkeeping again.
    if (round === 1) { p.stats = {}; p.chaosGuardUntil = undefined; p.softShieldUntilRound = undefined; p.scoutBoostUntilRound = undefined; p.bountyRound = undefined; }
    p.answeredAt = undefined;
    p.personalDeadline = undefined;
    p.disabledChoices = []; p.mindPeekFlash = null; p.hoveredChoice = null;
    p.mindPeekCounts = null; p.mindPeekUntil = undefined;
    p.shieldCooldownUntilCard = undefined; p.inkBombCooldownUntilCard = undefined;
    p.slotLockedCard = false; p.overclockHeat = 40; p.lastOverclockCoolAt = undefined; p.cursorHex = null; p.assembledWord = null; p.consecutiveSlotWhiffs = 0; p.hasVow2Active = false; p.hasVow3AllIn = false; p.horrorBonusCanceled = false; p.spinCountRound = 0; p.lastHesitationTickAt = undefined;
    if (p.role === 'spectator') p.role = 'player';
    // Plan 1: PARALLEL_FUTURE window closes with the card; BOOKMARK refills activePerk on the next 2 Question rounds.
    if (p.parallelFutureUntil && Date.now() >= p.parallelFutureUntil) { p.parallelFutureUntil = undefined; p.parallelFutureSnapshot = null; }
    if ((p.bookmarkRoundsLeft ?? 0) > 0) {
      if (p.bookmarkedPerk && !p.activePerk) p.activePerk = p.bookmarkedPerk;
      p.bookmarkRoundsLeft = (p.bookmarkRoundsLeft ?? 0) - 1;
      if (p.bookmarkRoundsLeft <= 0) p.bookmarkedPerk = null;
    }
    if (r.horrorMode) {
      // Humans opt in automatically on Horror rooms; ~20% of bots join Horror pacing.
      if (p.hasHorrorVow === undefined) {
        p.hasHorrorVow = p.isBot ? Math.random() < 0.2 : true;
      }
      // The oil starts at 100 only when a new game starts (Round 1). After that it carries over from card to card and
      // through every Reveal; it only rises again by catching the monster (+15) and falls by misses, lunges and hits.
      if (round === 1 || p.lanternPct === undefined) p.lanternPct = 100;
      p.horrorBlackoutUntil = undefined;
      p.activePeekSide = 'none';
      p.mugshotStateCode = 0;
    }
    r.nextBotBombAt = undefined;
    // "Know neither" players get a random language on each card. They can't switch, because comparing
    // the Japanese and Chinese answer lists would give the answer away.
    if (p.dir === 'en') p.lang = (r.daily ? hash(`${n}-lang`) % 2 === 0 : Math.random() < 0.5) ? 'ja' : 'zh';
  }
  if (r.horrorMode) {
    if (round === 1 || r.lanternPct === undefined) r.lanternPct = 100;
    r.activePeekSide = null;
    r.mugshotState = null;
    r.nextMonsterAt = undefined;
    r.monsterSpawnedAt = undefined;
    r.wrongPeekCharged = false;
  }
}
function beginClock(r: Room) {
  if (r.phase !== 'question' || !r.reading) return;
  const now = Date.now();
  r.reading = false; r.readUntil = 0;
  const base = now + ROUND_MS;
  r.baseDeadline = base;
  r.deadline = base;
  for (const p of r.players.values()) {
    const penalty = p.nextCardTimePenaltyMs ?? 0;
    if (penalty > 0) {
      p.personalDeadline = Math.max(now + 1000, base - penalty);
      p.nextCardTimePenaltyMs = 0;
    } else {
      p.personalDeadline = undefined;
    }
    // Game Director: a runaway leader's clock is a little shorter (at most clockTrimMs, never under 80 percent).
    const trim = Number(r.director?.['clockTrimMs'] ?? 0);
    if (trim > 0 && p.id === r.director?.['leaderId'] && p.role === 'player') p.personalDeadline = trimmedDeadline(p.personalDeadline ?? base, now, trim);
  }
}
/** The runaway leader's trimmed deadline: at most `trim` ms earlier, never under 80 percent of the clock. */
export function trimmedDeadline(current: number, clockStart: number, trim: number): number {
  const floor = clockStart + Math.round(ROUND_MS * (botAi as any).DIRECTOR_LIMITS.clockFloorFrac);
  const t = Math.min(Math.max(0, trim), (botAi as any).DIRECTOR_LIMITS.clockTrimMaxMs);
  return current <= floor ? current : Math.max(floor, current - t);
}
function endRound(r: Room, fx: Effect[]) {
  if (r.phase !== 'question') return;
  const clueCostOf = (hints: string[], freeHints: string[] = []) => {
    const freeSet = new Set(freeHints);
    return hints.reduce((sum, h) => sum + (freeSet.has(h) ? 0 : (R.HINT_COST[h] ?? 0)), 0);
  };
  const streakBonusOf = (streak: number) => Math.min(60, Math.max(0, (streak - 1) * 20));

  // Pass 4 + v2: settle the round economy (gambler links, short bets, margin debt) before the Reveal.
  const isRecallNow = R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? []);
  const roundEarningsById: Record<string, number> = {};
  const cleanBonusById: Record<string, number> = {};
  const correctById: Record<string, boolean> = {};
  for (const p of r.players.values()) {
    const isCorrect = isAnswerRight(r, p);
    correctById[p.id] = isCorrect;
    let streak = p.streak ?? 0;
    if (isCorrect) streak = streak + 1;
    const stealablePts = isCorrect
      ? calculateAnswerPoints({
          room: r,
          player: p,
          baseAndCluePoints: Math.max(0, 100 - clueCostOf(p.hints, p.freeHints)),
          streakBonus: streakBonusOf(streak),
          answeredAt: p.answeredAt ?? Date.now(),
        })
      : 0;
    // v2 unstealable Clean-Knowledge Bonus on Recall cards (+40 base, +80 with Vow 2).
    const cleanBonus = isRecallNow ? cleanBonusFor(r, p, isCorrect) : 0;
    cleanBonusById[p.id] = cleanBonus;
    roundEarningsById[p.id] = Math.round(stealablePts * knowledgeMultFor(r));
    if (p.role === 'player' && p.choice !== null && p.answeredAt && r.baseDeadline) {
      const s = (p.stats ??= {});
      s.answerMsSum = (s.answerMsSum ?? 0) + Math.max(0, p.answeredAt - (r.baseDeadline - ROUND_MS));
      s.answers = (s.answers ?? 0) + 1;
    }
  }
  finalizeLiveRoundEconomy(r, roundEarningsById, correctById);
  r.phase = 'reveal'; r.reading = false; r.deadline = 0; r.baseDeadline = 0; r.readUntil = 0;
  r.bombs = [];
  r.nextBotBombAt = undefined;
  for (const p of r.players.values()) {
    p.personalDeadline = undefined; p.cursorHex = null;
    // v2 Section 8.4: freeze Horror drain & clear active edge peeks during Reveal.
    if (r.horrorMode) {
      p.activePeekSide = 'none';
      if (p.mugshotStateCode !== 4) p.mugshotStateCode = 0;
    }
  }
  // Phase 1: create the Reveal state (timed 15s mode when enabled, host-advance fallback otherwise).
  const revealState = R.createRevealState({
    timedMode: Boolean(r.timedReveal) && !r.daily && !r.practiceFor,
    now: Date.now(),
    prevStickyLockOn: r.stickyLockOn ?? {},
    prevStickyTeamUp: r.stickyTeamUp ?? {},
  });
  r.revealStartedAt = revealState.revealStartedAt;
  r.revealDeadline = revealState.revealDeadline;
  r.stickyLockOn = revealState.stickyLockOn;
  r.stickyTeamUp = revealState.stickyTeamUp;
  // Watchers' messages sent while the card was open reach the players only now, so nobody can leak the answer.
  const held = r.heldChat; r.heldChat = [];
  for (const m of held) fx.push(() => push(tableChannel(r.code), { t: 'chat', m }));
  const word = r.content?.word;
  const live = counts(r);
  for (const p of r.players.values()) {
    if (p.role !== 'player') continue;
    p.played = (p.played ?? 0) + 1;
    const isRecallCard = R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? []);
    const isCorrect = isAnswerRight(r, p);
    const isRight = isCorrect;
    if (live && !r.horrorMode && word && r.content) {
      const zh = p.dir === 'ja2zh' || (p.dir === 'en' && p.lang === 'zh');
      const options = zh ? r.content.zh.options : r.content.options;
      const trapText = word.relation === 'true' ? null : zh ? word.ja : word.zh;
      const trap = !isCorrect && p.choice !== null && !!trapText && options[p.choice] === trapText;
      const n = r.daily!, round = r.round;
      fx.push(() => countCard(n, round, isCorrect, trap));
    }
    if (r.horrorMode && p.hasHorrorVow && isRecallCard && isCorrect && !(p.hints ?? []).length && p.hz) H.narrow(p.hz);
    if (isCorrect || isRight) {
      p.streak = (p.streak ?? 0) + 1; p.bestStreak = Math.max(p.bestStreak ?? 0, p.streak);
      const cleanBonus = cleanBonusById[p.id] ?? 0;
      p.gain = (roundEarningsById[p.id] ?? 0) + cleanBonus;
      p.score += p.gain; p.correct = (p.correct ?? 0) + 1;
      (p.stats ??= {}).macroPts = (p.stats.macroPts ?? 0) + p.gain;
      if (cleanBonus > 0) {
        p.cleanKnowledgeTotal = (p.cleanKnowledgeTotal ?? 0) + cleanBonus;
        r.matchLedger = r.matchLedger ?? [];
        r.matchLedger.push({ round: r.round, playerId: p.id, playerName: p.name, label: p.hasVow2Active ? 'Clean Knowledge (Vow 2)' : 'Clean Knowledge', delta: cleanBonus });
      }
      if (r.daily) p.marks = (p.marks ?? '') + '🟩';
      if (r.practiceFor && p.accountId && word) fx.push(() => practiceRight(r.code, p, word));
    } else {
      p.lostStreak = p.streak ?? 0; p.streak = 0; p.gain = 0;
      if (r.daily) p.marks = (p.marks ?? '') + '🟥';
      if (p.accountId && word) { const uid = p.accountId; fx.push(() => recordMiss(uid, word.id)); }
    }

    // v2 Vow 3 carry-over: surviving All-In Overclock without Stage 2 Breakdown grants +0.5x next card.
    if (p.hasVow3AllIn) {
      p.nextCardOverclockBoost = (logic as any).VOW3_NEXT_CARD_BOOST;
      p.hasVow3AllIn = false;
      r.matchLedger = r.matchLedger ?? [];
      r.matchLedger.push({ round: r.round, playerId: p.id, playerName: p.name, label: 'Vow 3 Survived (+0.5x next)', delta: 0 });
    } else {
      p.nextCardOverclockBoost = 0;
    }

    // Prompt 1: resolve Auto-Vow for BOTH right and wrong answers and record to matchLedger
    const vowRes = logic.resolveAutoVow(p, r.round);
    if (vowRes.awarded > 0 || vowRes.category) {
      r.matchLedger = r.matchLedger ?? [];
      r.matchLedger.push({ round: r.round, playerId: p.id, playerName: p.name, label: `${vowRes.category} ${vowRes.honored ? 'honored' : 'broken'}`, delta: vowRes.awarded });
    }

    // Prompt 5: breakdown countdown (runs for ALL players)
    if ((p.breakdownRoundsLeft ?? 0) > 0) {
      p.breakdownRoundsLeft = (p.breakdownRoundsLeft ?? 0) - 1;
    }
  }

  // Game Director bounty: outscoring the runaway leader on a False Friend card pays the visible bounty.
  if (r.director?.['leaderBountyActive'] && word?.relation === 'false') {
    const lead = r.players.get(String(r.director['leaderId'] ?? ''));
    if (lead) for (const p of r.players.values()) {
      if (p.role === 'player' && p.id !== lead.id && (p.gain ?? 0) > (lead.gain ?? 0)) payBounty(r, fx, p, lead, 'Bounty: outscored #1 on a False Friend');
    }
  }
  (botAi as any).settleChaosStreaks([...r.players.values()], r.round);
  // Stage 3: the Killer Bot takes its share from the player it hunts, then moves above them.
  if (r.killer?.active) killerAtReveal(r, fx);
  // AI Game Director: remember who leads, and steer upcoming cards.
  botAi.updateLeadStreak(r);
  botAi.evaluateGameDirector(r, [...WORDS, ...(r.reserve ?? [])]);
}
function finish(r: Room, fx: Effect[]) {
  r.phase = 'final';
  const activeSeats = [...r.players.values()].filter((p) => p.role === 'player');
  const sortedLeaderboard = [...activeSeats]
    .sort((a, b) => Number(b.score ?? 0) - Number(a.score ?? 0))
    .map((p, idx) => ({ id: p.id, score: Number(p.score ?? 0), rank: idx + 1 }));
  const mode = r.daily ? 'daily' : r.practiceFor ? 'practice' : 'live';
  const startSnap = r.card10StartScores ?? {};

  fx.push(() =>
    recordMatchLog({
      room_code: r.code,
      mode,
      player_count: activeSeats.length,
      winner_id: sortedLeaderboard[0]?.id ?? null,
      rules_version: 'v2.0-bell-curve',
      summary_json: {
        perCardScores: [],
        players: activeSeats.map((p) => {
          const s = p.stats ?? {};
          const entry: PlayerMatchSummary = {
            id: p.id,
            name: p.name,
            finalScore: Number(p.score ?? 0),
            bombsBought: Number(s.bombs ?? 0),
            bombsBounced: 0,
            shieldsBought: Number(s.shields ?? 0),
            spinsMade: Number(s.spins ?? 0),
            chaosHitsLanded: Number(s.hitsLanded ?? 0),
            chaosHitsTaken: Number(s.hitsTaken ?? 0),
            correctAnswers: Number(p.correct ?? 0),
            cardsPlayed: Number(p.played ?? 0),
            macroPts: Math.round(Number(s.macroPts ?? 0)),
            aggroPts: Math.round(Number(s.aggroPts ?? 0)),
            bounties: Number(s.bounties ?? 0),
            avgAnswerMs: s.answers ? Math.round(Number(s.answerMsSum ?? 0) / s.answers) : null,
            quitRound: p.online || p.isBot ? null : r.round,
            quitAfterEffect: null,
            perksTriggered: [...(s.perks ?? [])],
            isBot: !!p.isBot,
          };
          if (p.id in startSnap) entry.card10StartScore = Number(startSnap[p.id]);
          entry.archetype = classifyArchetype(entry);
          return entry;
        }),
        leaderboard: sortedLeaderboard,
      },
    }),
  );

  // Logged-in players' games go on the leaderboard. Practice games don't: they're made of your hardest words.
  if (r.practiceFor) return;
  if (r.daily) { finishDaily(r, fx); return; }
  for (const p of r.players.values()) {
    if (!p.accountId || !p.played) continue;
    const seat = { ...p };
    fx.push(async () => {
      const acc = (await accountsById([seat.accountId!])).get(seat.accountId!);
      if (!acc) return;
      await saveScore(acc, DIRS.includes(seat.dir) ? seat.dir : 'zh2ja', Math.max(0, seat.score), seat.correct ?? 0, seat.played ?? 1);
      await push(seatChannel(r.code, seat.id), { t: 'saved', score: seat.score });
    });
  }
}
/** Daily challenge: the player's result goes on today's board, streak and flair (once per day). */
function finishDaily(r: Room, fx: Effect[]) {
  const n = r.daily!, horror = !!r.horrorMode;
  if (!counts(r)) return; // archive replays are just for fun
  for (const p of r.players.values()) {
    if (p.role !== 'player' || !p.played) continue;
    const seat = { ...p };
    fx.push(async () => {
      if (!seat.accountId) return horror ? undefined : countGuestPlay(n);
      const acc = (await accountsById([seat.accountId])).get(seat.accountId);
      if (acc) await recordDaily(acc, n, { score: seat.score, correct: seat.correct ?? 0, marks: seat.marks ?? '', dir: seat.dir }, horror);
      return push(seatChannel(r.code, seat.id), { t: 'daily' });
    });
  }
}
async function practiceRight(code: string, p: Seat, word: Word) {
  const res = await recordPracticeRight(p.accountId!, word.id, R.MASTER_AFTER);
  if (res) await push(seatChannel(code, p.id), { t: 'trap', wordId: word.id, form: word.form, streak: res.streak, mastered: res.mastered, needed: R.MASTER_AFTER });
}

/** Someone stopped sending heartbeats or closed the page. */
function onLeave(r: Room, id: string, fx: Effect[]) {
  if (r.creatorId === id) r.creatorId = R.nextCreator(r) ?? id;
  if (r.phase === 'question') {
    // Don't keep waiting for someone who left: end the round if everyone still here has answered.
    if (R.everyoneAnswered(r)) endRound(r, fx);
    else if (r.reading && R.allRead(r)) beginClock(r);
  }
}
/** Who is still here, and whether a deadline has passed. Runs on every request. */
/** z-score of a seat on the room's bell curve (0 when there is none). */
const zOf = (r: Room, id: string): number => Number(getRoomBellCurve(r)?.byId?.[id]?.zScore ?? 0);
/** A horror oil event for one player. A blackout (oil hit 0, reset to 30) owes them a delayed jumpscare. */
export function hzEvent(r: Room, p: Seat, event: string, now = Date.now(), extra: Record<string, unknown> = {}) {
  if (!r.horrorMode || !p.hasHorrorVow) return null;
  const res = (logic as any).applyHorrorEvent(p, { phase: r.phase, event, now, ...extra });
  if (res?.blackoutTriggered) {
    // Plan 1 MOOD_FLIP: the blackout hit becomes +30 pts (+15% Lantern) instead of an owed jumpscare.
    if (tryMoodFlip(r, p)) return res;
    p.hz ??= H.newHz(zOf(r, p.id), now, r.round); H.owe(p.hz, now, 'blackout');
  }
  if (res?.lanternPct !== undefined && !p.isBot) r.lanternPct = res.lanternPct;
  return res;
}
/** Plan 1 MOOD_FLIP: turns the next landed hit (ink bomb, cursor hex, jumpscare/blackout) into +30 pts (+15% Lantern in Horror). */
export function tryMoodFlip(r: Room, p: Seat): boolean {
  if (!p.moodFlipActive) return false;
  p.moodFlipActive = false;
  p.score = (p.score ?? 0) + 30;
  if (r.horrorMode) {
    p.lanternPct = Math.min(100, (p.lanternPct ?? 100) + 15);
    r.lanternPct = p.lanternPct;
  }
  ledgerPush(r, p, 'Mood flip (+30)', 30);
  return true;
}
/** Plan 1 PARALLEL_FUTURE: inside the 10s window, rewind the seat to the snapshot taken at activation. */
export function rewindParallelFuture(r: Room, p: Seat, now = Date.now()): boolean {
  if (!p.parallelFutureUntil || now >= p.parallelFutureUntil || !p.parallelFutureSnapshot) return false;
  const snap = p.parallelFutureSnapshot;
  p.score = snap.score;
  if (r.horrorMode && snap.lanternPct !== undefined && snap.lanternPct !== null) {
    p.lanternPct = snap.lanternPct;
    r.lanternPct = snap.lanternPct;
  }
  p.inkUntil = snap.inkUntil ?? 0;
  p.cursorHex = snap.cursorHex ? { type: snap.cursorHex.type as 'HEAVY_CURSOR' | 'INVERTED_CONTROLS', until: snap.cursorHex.until } : null;
  if (snap.streak !== undefined && snap.streak !== null) p.streak = snap.streak;
  if (p.hz) p.hz.pendingScareAt = snap.pendingScareAt ?? 0;
  p.parallelFutureUntil = undefined;
  p.parallelFutureSnapshot = null;
  return true;
}
/** Widen one of this player's breaches (wrong guess, slot spin, paid lifeline). */
export function hzWiden(r: Room, p: Seat) {
  if (!r.horrorMode || !p.hasHorrorVow) return;
  p.hz ??= H.newHz(zOf(r, p.id), Date.now(), r.round);
  H.widen(p.hz, zOf(r, p.id));
}
/** Per-player horror loop, run on every room update. */
export function horrorTick(r: Room, now = Date.now()) {
  const live = r.phase === 'question' && !r.reading;
  const roundStart = r.baseDeadline ? r.baseDeadline - ROUND_MS : now;
  const elapsedMs = Math.max(0, now - roundStart);
  for (const p of r.players.values()) {
    if (!p.hasHorrorVow || p.role !== 'player') continue;
    const z = zOf(r, p.id);
    p.hz ??= H.newHz(z, now, r.round);
    const answered = p.choice !== null && p.choice !== undefined;
    // Hesitation drain past 10 s (time-based, not per request).
    if (live && !answered && elapsedMs >= (logic as any).HORROR_HESITATION_START_MS) {
      const lastTick = p.lastHesitationTickAt ?? (roundStart + (logic as any).HORROR_HESITATION_START_MS);
      const dt = Math.max(0, now - lastTick);
      if (dt >= 500) { p.lastHesitationTickAt = now; hzEvent(r, p, 'HESITATION_TICK', now, { deltaMs: dt }); }
    }
    const silenced = (p.silenceUntil ?? 0) > now;
    const res = H.tick(p.hz, { now, round: r.round, z, live: live && !silenced, answered });
    if (res === 'lunge') hzEvent(r, p, 'LUNGE', now);
    // Bots check edges like people: after a skill-scaled pause, usually the right edge.
    if (p.isBot && live && p.hz.monster) {
      if (!p.botHzCheckAt) p.botHzCheckAt = p.hz.monster.at + (botAi as any).botEdgeCheckDelayMs(z);
      else if (now >= p.botHzCheckAt) {
        const edge = (botAi as any).botPickEdge(p.hz.monster.edge, H.openEdges(p.hz), z) as H.Edge;
        horrorCheck(r, p, edge, now);
        p.botHzCheckAt = p.hz.monster ? now + 900 : undefined;
      }
    } else if (p.isBot) p.botHzCheckAt = undefined;
  }
}
/** The lantern ring shines on one hole (free). The server only notes when it first lights the monster. */
export function horrorLight(r: Room, p: Seat, edge: H.Edge, slot: number, now = Date.now()): H.LightResult {
  if (!r.horrorMode || !p.hasHorrorVow || p.role !== 'player' || !p.hz) return 'off';
  const live = r.phase === 'question' && !r.reading && (p.choice === null || p.choice === undefined);
  return H.light(p.hz, edge, slot, now, live);
}
/** One tap on an edge (and optionally a specific hole `slot`). */
export function horrorCheck(r: Room, p: Seat, edge: H.Edge, now = Date.now(), slot?: number): H.CheckResult {
  if (!r.horrorMode || !p.hasHorrorVow || p.role !== 'player') return 'off';
  p.hz ??= H.newHz(zOf(r, p.id), now, r.round);
  const live = r.phase === 'question' && !r.reading && (p.choice === null || p.choice === undefined);
  const res = H.check(p.hz, edge, now, live, Math.random, slot);
  if (res === 'caught') {
    // Plan 1 MOOD_FLIP: the jumpscare is converted into +30 pts (+15% Lantern) and never fires.
    if (tryMoodFlip(r, p)) return 'empty';
    hzEvent(r, p, 'VALID_EDGE_TAP', now);
  } else if (res === 'empty') hzEvent(r, p, 'EMPTY_EDGE_TAP', now);
  return res;
}

function catchUp(r: Room, fx: Effect[]) {
  const now = Date.now();
  for (const p of r.players.values()) {
    const online = now - p.seen < ONLINE_MS;
    if (online !== p.online) {
      p.online = online; p.socketId = online ? 'live' : null;
      if (!online) onLeave(r, p.id, fx);
    }
  }
  if (r.phase === 'question' && r.reading && now >= r.readUntil) beginClock(r);
  if (r.phase === 'question' && !r.reading && r.deadline) {
    for (const p of r.players.values()) {
      if (p.role === 'player' && p.choice === null && p.personalDeadline && now >= p.personalDeadline) {
        p.choice = -1;
      }
    }
    const effectiveDeadline = (r.baseDeadline ?? r.deadline) + (r.overtimeMs ?? 0);
    if (now >= effectiveDeadline || R.everyoneAnswered(r)) {
      endRound(r, fx);
    }
  }
  // Phase 1: a timed Reveal auto-advances (15s) once its deadline passes; casual rooms rely on the host "Next card".
  if (r.phase === 'reveal' && r.timedReveal && r.revealDeadline && now >= r.revealDeadline) {
    if (r.round >= tot(r)) finish(r, fx);
    else startRound(r, r.round + 1, LEAD_MS, [...WORDS]);
  }
  // Prompt 6: simulate bot answers, falling bombs, Vow 2/3 & Horror edge checks
  if (r.phase === 'question') {
    botAi.tickBotsQuestion(r, now, R.rightFor);
    botAi.tickBotsBombs(r, now, (bomb: Record<string, unknown>) => {
      const b = launchBomb(r, now, { throwerId: String(bomb['throwerId']), source: 'bot' });
      if (b) r.nextBotBombAt = now + Math.round((4500 + Math.floor(Math.random() * 3500)) * (1 - 0.45 * (botAi as any).directorState([...r.players.values()], r.leadStreak).pressure));
    });
    if (r.killer?.active) for (const id of K.botsReadyToJoin(r.killer, now)) killerJoin(r, fx, id);
    const isRecallNow = R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? []);
    (botAi as any).tickBotsVowsAndHorror(r, now, isRecallNow, getRoomBellCurve(r));
  }
  if (r.phase === 'question' || r.phase === 'reveal') tickBotsHuman(r, fx, now);
  // Horror Mode: each player's own monster and breaches, the hesitation drain past 10 s, and owed jumpscares.
  if (r.horrorMode) horrorTick(r, now);
  // Clear expired cursorHexes
  for (const p of r.players.values()) {
    if (p.cursorHex && now >= p.cursorHex.until) p.cursorHex = null;
  }
  // Pass 5: resolve falling bombs only during active question phase.
  if (r.phase === 'question') {
    resolveBombs(r, fx, now);
    // Claude design: Pausing Overclock cools randomly (-10% to -30% / sec)
    for (const p of r.players.values()) {
      if (p.role === 'player' && (p.overclockHeat ?? 0) > 0) {
        const lastSpin = p.lastSpinAt ?? 0;
        if (now - lastSpin >= 800) {
          const lastCool = p.lastOverclockCoolAt ?? lastSpin;
          if (now - lastCool >= 250) {
            const dtSec = Math.min(1.0, Math.max(0.1, (now - lastCool) / 1000));
            p.lastOverclockCoolAt = now;
            (logic as any).stepOverclockCool(p, dtSec);
          }
        }
      }
    }
  }
}

/** True when a timed Reveal's 15s deadline has passed (deadline-driven; no server timers). */
export function checkAutoAdvanceReveal(r: Room, now = Date.now()) {
  return r.phase === 'reveal' && Boolean(r.timedReveal) && !!r.revealDeadline && now >= r.revealDeadline;
}

/**
 * Load a room, let `act` change it, save it, then tell everyone.
 * `act` may return false to say "nothing to do" (the room is still checked for leavers and deadlines).
 */
async function withRoom(code: string, playerId: string | null, act: (r: Room, fx: Effect[]) => boolean | void, before?: () => Promise<void>) {
  await before?.();
  let fx: Effect[] = [];
  let changed = false;
  const { value } = await mutateJSON<Stored>(roomKey(code), (stored) => {
    if (!stored) throw new HttpError(404, 'Room not found.');
    fx = []; changed = false;
    const r = hydrate(stored);
    if (playerId) { const p = r.players.get(playerId); if (p) { p.seen = Date.now(); if (!p.online) { p.online = true; p.socketId = 'live'; } } }
    catchUp(r, fx);
    act(r, fx);
    const next = dehydrate(r);
    changed = fingerprint(next) !== fingerprint(stored);
    if (changed) next.v = stored.v + 1;
    return next;
  }, ROOM_TTL);
  const r = hydrate(value!);
  if (changed) {
    // While scores are hidden each seat must get its own copy: ask everyone to fetch theirs.
    const msg = hiddenNow(r) ? { t: 'sync' } : { t: 'state', s: publicState(r) };
    fx.unshift(() => push(tableChannel(code), msg));
    // Bombs, perk targets and Seal Fate are private: each seat gets only its own on its own channel.
    for (const p of r.players.values()) {
      if (p.isBot || p.online === false) continue;
      if (p.role === 'spectator') fx.push(() => push(seatChannel(code, p.id), { t: 'state', s: publicState(r, p.id) }));
      else fx.push(() => push(seatChannel(code, p.id), { t: 'mine', m: privateView(r, p.id) }));
    }
  }
  await Promise.allSettled(fx.map((f) => f().catch((e: unknown) => console.error('Room follow-up failed:', e))));
  return { room: r, state: publicState(r, playerId) };
}

/** The deck for one game: the built-in words plus community words with enough votes.
 *  Normal games feature up to 2 community words; practice games deal the creator's trap words first. */
/** Random lexicon cards per game, plus this many spare ones for the Game Director to steer with. */
const DECK_RESERVE = 8;
async function buildDeck(practiceFor: string | null): Promise<{ pool: Word[]; queue: Record<string, Word>; reserve: Word[] }> {
  const community = await approvedWords().catch(() => [] as Word[]);
  const pool = [...WORDS, ...community];
  const queue: Record<string, Word> = {};
  let reserve: Word[] = [];
  if (practiceFor) {
    const traps = (await trapWords(practiceFor)).slice(0, TOTAL).map(({ row }) => fromRow(row));
    R.practiceDeck(traps, pool, TOTAL).forEach((w, i) => { queue[String(i + 1)] = w; });
  } else {
    const picks = [...community].sort(() => Math.random() - 0.5);
    R.featuredRounds(picks.length, TOTAL).forEach((round, i) => { if (picks[i]) queue[String(round)] = picks[i]!; });
    // Random cards from the whole shared-word lexicon in Neon (sql/003_words.sql). Without a database (or when it is
    // down or empty) this adds nothing and the game deals from the 340 built-in words exactly as before.
    const drawn = await drawWords(TOTAL + DECK_RESERVE, pool.map((w) => w.id)).catch(() => [] as Word[]);
    let k = 0;
    for (let round = 1; round <= TOTAL && k < drawn.length; round++) if (!queue[String(round)]) queue[String(round)] = { ...drawn[k++]!, drawn: true } as Word;
    reserve = drawn.slice(k).map((w) => ({ ...w, drawn: true }) as Word);
    // False / half friends without hint sentences get them written in the background for later games (never awaited).
    enrichInBackground(drawn);
    pool.push(...drawn);
  }
  return { pool, queue, reserve };
}

// ---- Pass 4 / Pass 5: slot perks, live economy settlement, falling bombs & paddle ----

/** The room's seats as a list (seats are stored in a Map). */
function seatListOf(room: Record<string, any>): Array<Record<string, any>> {
  const ps = room.players;
  if (ps instanceof Map) return Array.from(ps.values()) as Array<Record<string, any>>;
  if (Array.isArray(ps)) return ps as Array<Record<string, any>>;
  if (ps && typeof ps === 'object') return Object.values(ps) as Array<Record<string, any>>;
  return [];
}

/** A seat by id (seats may be a Map or a plain object). */
function seatByIdOf(room: Record<string, any>, id: string): Record<string, any> | undefined {
  return seatListOf(room).find((p) => p.id === id);
}

/** The current card's 0-based index (cards are 1-based on the client). */
const cardIndexOf = (room: Record<string, any>) => room.cardIndex ?? (room.round ?? 1) - 1;
/** The total number of cards in this game (TOTAL for normal games). */
const totalCardsOf = (room: Record<string, any>) => room.totalCards ?? room.total ?? TOTAL;
/** True on Card 10 (the last card) of a game. */
const isCard10Room = (room: Record<string, any>) => cardIndexOf(room) === totalCardsOf(room) - 1;

/** The shape the Pass 3 bell curve exposes (room-logic.js is untyped). */
type BellCurveData = {
  mean: number; stdDev: number; spread: number; spreadFactor: number;
  byId: Record<string, any>;
};

export function getRoomBellCurve(room: Record<string, any>): BellCurveData | null {
  if (room.isDaily || (room.isSolo && !room.practiceFor)) return null;
  const list = seatListOf(room);
  const curve = computeLobbyBellCurve(list as Array<{ id: string; score: number }>) as unknown as BellCurveData;
  // The Game Director shifts Reveal vote power: trailing players get more, a runaway leader gets none.
  const ds = (botAi as any).directorState(list, room.leadStreak);
  for (const [id, tier] of Object.entries(curve.byId)) {
    const v = (botAi as any).directorVoteBudget(Number((tier as any).revealVotes ?? 0), Number((tier as any).revealVoteMaxPerk ?? 0), ds, id);
    (tier as any).revealVotes = v.budget; (tier as any).revealVoteMaxPerk = v.perPerk;
    // The client shows the real shield price: the leader's turtle tax and the anti-cheese discount are in it.
    (tier as any).shieldPriceMult = shieldMultFor(room, id);
  }
  return curve;
}

/** Shield price multiplier: a runaway leader pays the Director's tax; a seat just guarded after chaos hits pays less. */
export function shieldMultFor(room: Record<string, any>, playerId: string): number {
  const d = room.director;
  let m = d && d.leaderId === playerId ? Math.min((botAi as any).DIRECTOR_LIMITS.shieldTaxMax, Math.max(1, Number(d.shieldTaxMult ?? 1))) : 1;
  const seat = seatByIdOf(room, playerId);
  if (seat && Number(seat.softShieldUntilRound ?? -1) >= Number(room.round ?? 0)) m *= (botAi as any).DIRECTOR_LIMITS.chaosShieldSoftMult;
  return Number(m.toFixed(3));
}
/** Bomb price multiplier: cheaper for a rival throwing at the runaway leader while the bounty is on. */
export function bombMultFor(room: Record<string, any>, playerId: string, targetId: string | null | undefined): number {
  const d = room.director;
  if (!d?.leaderBountyActive || !targetId || targetId !== d.leaderId || playerId === d.leaderId) return 1;
  return Math.max((botAi as any).DIRECTOR_LIMITS.bombDiscountMin, Math.min(1, Number(d.bombDiscountMult ?? 1)));
}
/** A right answer's multiplier on the Director's high-stakes knowledge card (never on top of the Card 10 double). */
export function knowledgeMultFor(room: Record<string, any>): number {
  if (isCard10Room(room)) return 1;
  return Math.max(1, Math.min((botAi as any).DIRECTOR_LIMITS.knowledgeBonusMax, Number(room.director?.knowledgeBonusMult ?? 1)));
}

/** Price of a shop item for this seat: bell-curve factor, then the Director's shield tax / bomb-at-#1 discount. */
export function getPlayerItemCost(room: Record<string, any>, playerId: string, basePrice: number, targetId?: string | null) {
  const curve = getRoomBellCurve(room);
  let mult = 1;
  if (basePrice === R.ITEM_COST.shield) mult *= shieldMultFor(room, playerId);
  if (basePrice === R.ITEM_COST.bomb) mult *= bombMultFor(room, playerId, targetId);
  const scaled = curve ? getScaledShopPrice(basePrice, curve.byId[playerId]) : basePrice;
  if (mult === 1) return scaled;
  const factor = curve?.byId?.[playerId]?.shopPriceFactor ?? 1;
  return Math.max(1, Math.round(basePrice * factor * mult));
}

export function calculateAnswerPoints({
  room,
  player,
  baseAndCluePoints = 100,
  streakBonus = 0,
  answeredAt = Date.now(),
  rng = Math.random,
}: {
  room: Record<string, any>;
  player: Record<string, any>;
  baseAndCluePoints?: number;
  streakBonus?: number;
  answeredAt?: number;
  rng?: () => number;
}) {
  const isCard10 = isCard10Room(room);
  const curve = getRoomBellCurve(room);

  if (!curve) {
    const mult = isCard10 ? 2 : 1;
    return Math.round((baseAndCluePoints + streakBonus) * mult);
  }

  if (isCard10) {
    const activePlayers = seatListOf(room).filter((s) => s.role === 'player');
    const startSnap: Record<string, number> = room.card10StartScores ?? {};
    const hasSnap = Object.keys(startSnap).length > 0;
    const scoreFor = (s: Record<string, any>) =>
      hasSnap && s.id in startSnap ? Number(startSnap[s.id]) : Number(s.score ?? 0);

    const scores = activePlayers.map(scoreFor);
    const minScore = scores.length ? Math.min(...scores) : 0;
    const maxScore = scores.length ? Math.max(...scores) : 0;
    const isStrictLastPlace =
      activePlayers.length >= 2 &&
      maxScore > minScore &&
      (!hasSnap || player.id in startSnap) &&
      scoreFor(player) === minScore;
    const lastPlaceBonusMult = isStrictLastPlace && rng() < 0.08 ? 5 : 1;
    return Math.round((baseAndCluePoints + streakBonus) * 2 * lastPlaceBonusMult);
  }

  const tierInfo = curve.byId[player.id];
  const maxCap = tierInfo?.maxTierMultiplier ?? 1.0;
  const liveTierMultiplier = Math.min(maxCap, Math.max(1.0, player.roundMultiplier ?? 1.0));

  const speedMult = computeSpeedMultiplier({
    baseDeadline: player.personalDeadline ?? room.baseDeadline,
    answeredAt,
    roundMs: ROUND_MS,
    spreadFactor: curve.spreadFactor,
  });

  return computeBellCurveCardPoints({
    baseAndCluePoints,
    streakBonus,
    isCard10,
    liveTierMultiplier,
    speedMult,
    hasHorrorVow: Boolean(player.hasHorrorVow),
    horrorBonusCanceled: Boolean(player.horrorBonusCanceled),
    nextCardOverclockBoost: Number(player.nextCardOverclockBoost ?? 0),
  });
}

export function executeSlotSpin(
  room: Record<string, any>,
  playerId: string,
  now = Date.now(),
  { bypassCooldown = false }: { bypassCooldown?: boolean } = {},
) {
  if (room.isDaily || (room.isSolo && !room.practiceFor)) throw new Error('SLOT_DISABLED_IN_MODE');
  if (room.phase !== 'question') throw new Error('NOT_IN_QUESTION_PHASE');
  if (isCard10Room(room)) throw new Error('SLOT_LOCKED_ON_CARD_10');

  const player = seatByIdOf(room, playerId);
  if (!player) throw new Error('PLAYER_NOT_FOUND');
  if (player.choice !== null && player.choice !== undefined) throw new Error('ALREADY_ANSWERED');
  if (player.slotLockedCard) throw new Error('SLOT_OVERHEATED');
  if ((player.breakdownRoundsLeft ?? 0) > 0) throw new Error('SLOT_BROKEN_DOWN');

  const baseDeadline = player.personalDeadline ?? room.baseDeadline;
  if (baseDeadline && now >= baseDeadline) throw new Error('LOCKED_IN_OVERTIME');
  if (!bypassCooldown && player.lastSpinAt && now - player.lastSpinAt < SLOT_COOLDOWN_MS) throw new Error('SLOT_COOLDOWN');

  player.lastSpinAt = now;
  player.spinCountRound = (player.spinCountRound ?? 0) + 1;
  if (!bypassCooldown) { const s = (player.stats ??= {}); s.spins = (s.spins ?? 0) + 1; }

  // v2 Horror Mode slot spin drain (-10..-15%)
  if (room.horrorMode && player.hasHorrorVow) {
    hzEvent(room as Room, player as Seat, 'SLOT_SPIN', now);
    hzWiden(room as Room, player as Seat);
  }

  const curve = getRoomBellCurve(room);
  if (!curve) throw new Error('BELL_CURVE_MISSING');
  const tierInfo = curve.byId[playerId];
  const stickyTargetId = room.stickyLockOn?.[playerId] ?? null;
  const players = seatListOf(room);

  const pool = [
    EXTENDED_PERKS.CUMULATIVE_MULT,
    EXTENDED_PERKS.MICRO_STEAL,
    EXTENDED_PERKS.TIME_STEAL,
    EXTENDED_PERKS.SHORT_BET,
    EXTENDED_PERKS.GAMBLERS_LINK,
    EXTENDED_PERKS.MARGIN_LEVERAGE,
    EXTENDED_PERKS.DISARM,
    EXTENDED_PERKS.MIND_PEEK,
    EXTENDED_PERKS.BODY_DOUBLE,
    EXTENDED_PERKS.LUCKY_BREAK,
    'HEAVY_CURSOR',
    'INVERTED_CONTROLS',
    'MOOD_FLIP',
    'PARALLEL_FUTURE',
    'BOOKMARK',
    'SWAP',
    'SPIN_ALL',
    'RANDOM_SPIN_FATE',
    'INK_BOMB',
    'WIDE_CATCH',
    'BOMB_MAGNET',
  ];
  // A runaway leader makes attack perks more common in everyone's spin (same pool for all).
  if ((botAi as any).directorState(seatListOf(room), room.leadStreak).pressure >= 0.5) pool.push('MICRO_STEAL', 'TIME_STEAL', 'SHORT_BET', 'MICRO_STEAL');
  // Anti-cheese: a seat that was just guarded after several chaos hits finds Disarm and Peek more often (its own spins only).
  if (Number(player.scoutBoostUntilRound ?? -1) >= Number(room.round ?? 0)) pool.push(EXTENDED_PERKS.DISARM, EXTENDED_PERKS.MIND_PEEK, EXTENDED_PERKS.DISARM, EXTENDED_PERKS.MIND_PEEK);
  // Reveal votes add extra entries for the voted perks (small, public, same rule for everyone).
  for (const [perk, n] of Object.entries((room.revealTally ?? {}) as Record<string, number>)) { if (pool.includes(perk)) for (let i = 0; i < n; i++) pool.push(perk); }
  // Prompt 5: 3-miss pity guarantee for last place in slot spins.
  const isStrictLastPlace = () => {
    const scores = players.map((p) => p.score ?? 0);
    const minScore = Math.min(...scores);
    const maxScore = Math.max(...scores);
    return players.length >= 2 && maxScore > minScore && (player.score ?? 0) === minScore;
  };

  // Already rolled? determine whiff first before granting anything.
  // Game Director: trailing seats whiff a little less while the leader is under pressure.
  const trailingWhiff = Number(room.director?.trailingWhiffMult ?? 1) < 1 && (botAi as any).isTrailingSeat(players, playerId) ? Number(room.director.trailingWhiffMult) : 1;
  const whiffRate = (tierInfo.whiffRate ?? 0) * trailingWhiff;
  const whiffRng = Math.random();
  const willWhiff = whiffRng < whiffRate;

  const alreadyWhiffed = (player.consecutiveSlotWhiffs ?? 0) >= 3;
  const pityGuarantee = willWhiff && isStrictLastPlace() && alreadyWhiffed;

  // v2 Random-Spin Fate override: if this rival hits their secret target spin #1..#4, guarantee that perk.
  const fatedTargetSpin = room.activeFate?.targets?.[playerId];
  let rolled = (fatedTargetSpin && player.spinCountRound === fatedTargetSpin)
    ? String(room.activeFate.perk)
    : (pool[Math.floor(Math.random() * pool.length)] ?? '');
  if (fatedTargetSpin && player.spinCountRound === fatedTargetSpin && room.activeFate?.targets) {
    delete room.activeFate.targets[playerId];
  }

  if (pityGuarantee) {
    // Force a non-whiff: any real perk is fine here; keep the roll.
    player.consecutiveSlotWhiffs = 0;
  } else if (willWhiff) {
    player.consecutiveSlotWhiffs = (player.consecutiveSlotWhiffs ?? 0) + 1;
    return { perk: null, whiff: true };
  } else {
    player.consecutiveSlotWhiffs = 0;
  }
  { const s = (player.stats ??= {}); s.perks = [...(s.perks ?? []), rolled].slice(-60); }

  // Stamp Auto-Vow for next round if none active yet
  if (!player.activeVow && !isCard10Room(room)) {
    const leaderScore = Math.max(0, ...players.map((p) => Number(p.score ?? 0)));
    player.activeVow = (logic as any).createAutoVow({
      perk: rolled,
      playerScore: Number(player.score ?? 0),
      leaderScore,
      targetRound: (room.round ?? 1) + 1,
    });
  }

  if (rolled === EXTENDED_PERKS.CUMULATIVE_MULT) {
    const res = cumulativeMultiplier({ currentMult: player.roundMultiplier ?? 1.0, tierInfo });
    player.roundMultiplier = res.newMult;
    return { perk: rolled, ...res };
  }

  if (rolled === EXTENDED_PERKS.MICRO_STEAL) {
    const res = microScoreSteal({ players, thiefId: playerId, bellCurve: curve, stickyTargetId });
    if (res.victimId && res.stolen > 0) {
      const victim = seatByIdOf(room, res.victimId);
      if (victim && (botAi as any).chaosGuarded(victim, now)) return { perk: rolled, ...res, stolen: 0, guarded: true };
      if (victim) {
        victim.score -= res.stolen;
        player.score += res.stolen;
        const s = (player.stats ??= {}); s.aggroPts = (s.aggroPts ?? 0) + res.stolen;
        const guardOn = (botAi as any).noteChaosHit(victim, player, room.round, now) as boolean;
        const bounty = isBountyTarget(room, victim) ? payBounty(room as Room, null, player as Seat, victim as Seat, 'Bounty: steal on #1') : 0;
        return { perk: rolled, ...res, bounty, guardOn };
      }
    }
    return { perk: rolled, ...res };
  }

  if (rolled === EXTENDED_PERKS.TIME_STEAL) {
    const res = timeSteal({ players, thiefId: playerId, baseDeadline: room.baseDeadline, currentOvertimeMs: room.overtimeMs ?? 0, now, stickyTargetId });
    if (res.applied && res.targetId && (botAi as any).chaosGuarded(seatByIdOf(room, res.targetId), now)) return { perk: rolled, ...res, applied: false, guarded: true };
    if (res.applied && res.targetId) {
      room.overtimeMs = res.newOvertimeMs;
      const target = seatByIdOf(room, res.targetId);
      if (target) (botAi as any).noteChaosHit(target, player, room.round, now);
      if (res.mode === 'LIVE_CLOCK') {
        if (target && res.targetPersonalDeadline !== undefined) target.personalDeadline = res.targetPersonalDeadline;
      } else {
        if (target && res.nextCardTimePenaltyMs !== undefined) target.nextCardTimePenaltyMs = res.nextCardTimePenaltyMs;
      }
    }
    return { perk: rolled, ...res };
  }

  if (rolled === EXTENDED_PERKS.SHORT_BET) {
    room.shortBets = room.shortBets ?? [];
    const res = shortBet({ players, bettorId: playerId, existingShorts: room.shortBets, spread: curve.spread, stickyTargetId });
    if (res.applied && res.bet) {
      room.shortBets.push(res.bet);
    }
    return { perk: rolled, ...res };
  }

  if (rolled === EXTENDED_PERKS.GAMBLERS_LINK) {
    room.gamblersLinks = room.gamblersLinks ?? [];
    const res = gamblersLink({ players, ownerId: playerId, existingLinks: room.gamblersLinks, stickyTargetId });
    if (res.applied && res.link) {
      room.gamblersLinks.push(res.link);
    }
    return { perk: rolled, ...res };
  }

  if (rolled === EXTENDED_PERKS.MARGIN_LEVERAGE) {
    const res = marginLeverage({ player, spread: curve.spread, tierInfo });
    if (res.applied) {
      player.score += res.borrowedAmount;
      player.marginDebt = res.newDebt;
      player.freeHintAvailable = true;
      if (res.grantEliminate) player.freeEliminateAvailable = true;
    }
    return { perk: rolled, ...res };
  }

  // Prompt 6: Cursor Hex (HEAVY_CURSOR / INVERTED_CONTROLS) with v2 1-card cooldown
  if (rolled === 'HEAVY_CURSOR' || rolled === 'INVERTED_CONTROLS') {
    const curCardIdx = cardIndexOf(room);
    const res = (logic as any).resolveCursorHex({
      players,
      actorId: playerId,
      hexType: rolled,
      stickyTargetId,
      cardIndex: curCardIdx,
      now,
    });
    if (res.applied && res.targetId && res.cursorHex) {
      const target = seatByIdOf(room, res.targetId);
      if (target && (botAi as any).chaosGuarded(target, now)) return { perk: rolled, ...res, applied: false, guarded: true };
      if (target && target.choice === null) {
        // Plan 1 MOOD_FLIP / PARALLEL_FUTURE defend against the cursor hex hit.
        if (tryMoodFlip(room as Room, target as Seat)) return { perk: rolled, ...res, applied: false, moodFlipped: true };
        if (rewindParallelFuture(room as Room, target as Seat, now)) return { perk: rolled, ...res, applied: false, rewound: true };
        (botAi as any).noteChaosHit(target, player, room.round, now);
        target.cursorHex = res.cursorHex;
        if (res.hexCooldownCard >= 0) target.hexCooldownCard = res.hexCooldownCard;
      }
    }
    return { perk: rolled, ...res };
  }

  // Stage 2: the slot bomb is the same bomb as the shop bomb, and it fires on its own at the default target.
  if (rolled === 'INK_BOMB') {
    const b = launchBomb(room as Room, now, { throwerId: playerId, source: 'slot' });
    return { perk: rolled, fired: !!b, targetId: b?.targetId ?? null };
  }
  if (rolled === 'WIDE_CATCH') { player.wideCatchRound = room.round; return { perk: rolled, active: true }; }
  if (rolled === 'BOMB_MAGNET') { player.magnetRound = room.round; return { perk: rolled, active: true }; }
  // v2 SPIN_ALL (Table Roulette): instant cooldown-free spin for every unanswered rival
  if (rolled === 'SPIN_ALL') {
    const targets = (logic as any).getSpinAllTargets(players, playerId);
    const triggered: string[] = [];
    for (const t of targets) {
      try {
        executeSlotSpin(room, t.id, now, { bypassCooldown: true });
        triggered.push(t.id);
      } catch {
        // skip ineligible targets
      }
    }
    // Plan 1: caster edge — cool Overclock heat by 25 (clears overheat risk), +10% Lantern oil in Horror.
    const heat = Number(player.overclockHeat ?? 40);
    player.overclockHeat = Math.max(0, heat - 25);
    if (player.slotLockedCard) player.slotLockedCard = false;
    if (room.horrorMode) player.lanternPct = Math.min(100, (player.lanternPct ?? 100) + 10);
    return { perk: rolled, spunCount: triggered.length, cooledHeat: 25, lanternPct: room.horrorMode ? player.lanternPct : null };
  }

  // v2 RANDOM_SPIN_FATE: flag owner to assign a hidden guaranteed perk during Reveal
  if (rolled === 'RANDOM_SPIN_FATE') {
    player.fatePendingOwner = true;
    return { perk: rolled, assignInReveal: true };
  }

  // Prompt 1: MOOD_FLIP, PARALLEL_FUTURE, BOOKMARK
  if (rolled === 'MOOD_FLIP') {
    player.moodFlipActive = true;
    return { perk: rolled, active: true };
  }
  if (rolled === 'BOOKMARK') {
    // Plan 1: save the last safe perk this seat held (or LUCKY_BREAK if none), refilled on the next 2 Question rounds.
    const saved = player.lastSafePerk && player.lastSafePerk !== 'BOOKMARK' ? player.lastSafePerk : null;
    const pin = saved ?? EXTENDED_PERKS.LUCKY_BREAK;
    player.bookmarkedPerk = pin;
    player.bookmarkRoundsLeft = 2;
    return { perk: rolled, bookmarkedPerk: pin, roundsLeft: 2 };
  }
  if (rolled === 'PARALLEL_FUTURE') {
    // Plan 1: private 10s rewind window. Capture a snapshot; no extra clock time.
    if (player.parallelFutureUntil && now >= player.parallelFutureUntil) { player.parallelFutureUntil = undefined; player.parallelFutureSnapshot = null; }
    player.parallelFutureUntil = now + 10_000;
    player.parallelFutureSnapshot = {
      score: player.score ?? 0,
      lanternPct: room.horrorMode ? (player.lanternPct ?? 100) : null,
      inkUntil: player.inkUntil ?? 0,
      cursorHex: player.cursorHex ?? null,
      streak: player.streak ?? 0,
      pendingScareAt: player.hz?.pendingScareAt ?? 0,
    };
    return { perk: rolled, rewindSec: 10, snapshot: true };
  }

  player.activePerk = rolled;
  if (!BOOKMARK_UNSAFE_PERKS.has(rolled)) player.lastSafePerk = rolled;
  return { perk: rolled, storedInSlot: true };
}

export function finalizeLiveRoundEconomy(
  room: Record<string, any>,
  roundEarningsById: Record<string, number>,
  correctById: Record<string, boolean>,
) {
  const curve = getRoomBellCurve(room);
  if (!curve) return [];

  const isCard10 = isCard10Room(room);
  const players: Record<string, Record<string, any>> = {};
  for (const p of seatListOf(room)) players[p.id] = p;

  const ledger = settleRoundEconomyLoose({
    players,
    roundEarningsById,
    correctById,
    shortBets: room.shortBets ?? [],
    gamblersLinks: room.gamblersLinks ?? [],
    bellCurve: curve,
    isCard10,
  });

  room.shortBets = [];
  room.gamblersLinks = [];
  room.overtimeMs = 0;
  for (const p of Object.values(players)) {
    p.roundMultiplier = 1.0;
  }

  room.lastRoundLedger = ledger;
  return ledger;
}

/** Fields other players must never receive: what someone is pressing, their held perk, their Peek result. */
const PRIVATE_FIELDS = ['hoveredChoice', 'mindPeekFlash', 'mindPeekCounts', 'mindPeekUntil', 'activePerk', 'disabledChoices', 'letItHitPrompt', 'activeVow', 'bookmarkedPerk', 'lastSafePerk', 'parallelFutureUntil', 'parallelFutureSnapshot', 'hints'];
/** During a card, other players only show as answered or not (-1 = answered); spectators watch live picks as before. */
export function redactForViewer(view: Record<string, any>, seatId: string, viewerId: string | null, viewerRole: string | null, phase: string) {
  if (seatId === viewerId) return view;
  for (const k of PRIVATE_FIELDS) delete view[k];
  if (phase === 'question' && (viewerRole === 'player' || viewerId === null) && view['choice'] !== null && view['choice'] !== undefined) view['choice'] = -1;
  return view;
}
/** Everything a seat may know that other seats may not. Sent on that seat's own channel. */
export function privateView(r: Room, id: string) {
  return { v: r.v, bombs: bombsFor(r, id), mine: mineView(r, id), fateChosen: fateChosenFor(r, id) };
}
function ledgerPush(r: Room, p: { id: string; name: string } | undefined, label: string, delta: number) {
  (r.matchLedger ??= []).push({ round: r.round, playerId: p?.id ?? 'killer', playerName: p?.name ?? 'Killer Bot', label, delta });
}
/** Is this seat the runaway leader with a bounty on them right now (and still #1)? */
export function isBountyTarget(room: Record<string, any>, t: Record<string, any> | undefined): boolean {
  const d = room.director;
  if (!t || !d?.leaderBountyActive || t.id !== d.leaderId) return false;
  return seatListOf(room).every((s) => s.id === t.id || s.role !== 'player' || Number(s.score ?? 0) <= Number(t.score ?? 0));
}
/** Pay the visible bounty on #1 to `p` (once per card per seat). Shown on the chips and in the ledger. */
export function payBounty(r: Room, fx: Effect[] | null, p: Seat, lead: Seat, label: string): number {
  const amount = Math.round(Number(r.director?.['bountyPts'] ?? 0));
  if (amount <= 0 || p.bountyRound === r.round || p.id === lead.id) return 0;
  p.bountyRound = r.round;
  p.score += amount;
  const s = (p.stats ??= {}); s.aggroPts = (s.aggroPts ?? 0) + amount; s.bounties = (s.bounties ?? 0) + 1;
  if (fx) fxPush(r, fx, 'bounty', p.id, lead.id, { amount });
  ledgerPush(r, p, label, amount);
  return amount;
}
/** The Director's public levers for clients: a bounty on #1 and the knowledge card multiplier. */
export function directorView(r: Room) {
  const d = r.director;
  if (!d || r.daily || r.practiceFor || (r.phase !== 'question' && r.phase !== 'reveal')) return null;
  const knowledgeMult = knowledgeMultFor(r);
  const bounty = d['leaderBountyActive'] ? Number(d['bountyPts'] ?? 0) : 0;
  if (!bounty && knowledgeMult <= 1) return null;
  return { mode: String(d['mode']), leaderId: (d['leaderId'] as string | null) ?? null, bounty, knowledgeMult, bombAtLeaderMult: Number(d['bombDiscountMult'] ?? 1) };
}
/** At the Reveal the Killer Bot takes 10 percent from the player it hunts and moves above them (or leaves). */
export function killerAtReveal(r: Room, fx: Effect[]) {
  const res = K.atReveal(r.killer!, r.round, [...r.players.values()] as any[]);
  if (res.took && res.took.amount > 0) {
    fxPush(r, fx, 'boss-take', 'killer', res.took.victimId, { amount: res.took.amount });
    ledgerPush(r, r.players.get(res.took.victimId), 'Killer Bot took 10 percent', -res.took.amount);
  }
  if (res.left) fxPush(r, fx, 'boss-leave', 'killer', null, { reason: res.left });
}
/** One tap on Team Up (a person or a bot). Three helpers defeat the bot and share the points it took. */
export function killerJoin(r: Room, fx: Effect[], id: string): boolean {
  if (!r.killer?.active || (r.phase !== 'question' && r.phase !== 'reveal')) return false;
  const res = K.join(r.killer, id, [...r.players.values()] as any[]);
  if (!res.joined) return false;
  fxPush(r, fx, 'boss-join', id, 'killer', { hits: res.hits });
  if (res.defeated) {
    fxPush(r, fx, 'boss-defeat', null, 'killer');
    for (const [hid, amount] of Object.entries(res.payouts)) {
      if (amount > 0) { fxPush(r, fx, 'boss-pay', 'killer', hid, { amount }); ledgerPush(r, r.players.get(hid), 'Killer Bot defeated: shared points', amount); }
    }
  }
  return true;
}
/** Seal Fate: the chosen perk is known only to the player who sealed it. Everyone else only gets the warning message. */
export function fateChosenFor(r: Pick<Room, 'activeFate'>, viewerId: string | null): string | undefined {
  return viewerId && r.activeFate?.ownerId === viewerId ? String(r.activeFate.perk) : undefined;
}
/** What a seat can see: only bombs aimed at it (or the hazard, which falls on everyone). */
export function bombsFor(r: Room, viewerId: string) {
  return (r.bombs ?? []).filter((b) => b.targetId === viewerId || b.targetId === null).map((b) => ({
    id: b.id, fromId: b.throwerId, fromName: r.players.get(b.throwerId)?.name ?? 'Overclock', source: b.source, returned: b.returned,
    hazard: b.targetId === null, spawnedAt: b.spawnedAt, landAt: b.landAt, x0: b.x0, vx: b.vx,
  }));
}
/** Which language a seat is guessing this card. */
function guessLang(p: Seat): 'ja' | 'zh' { return p.dir === 'ja2zh' ? 'zh' : p.dir === 'zh2ja' ? 'ja' : (p.lang ?? 'ja'); }
/** The right option index on this seat's own card. */
function correctFor(r: Room, p: Seat): number { return guessLang(p) === 'zh' ? (r.content?.zh?.correct ?? r.correct) : r.correct; }
type PerkPlan = { perk: string; target: { id: string; name: string } | null; reason?: string };
/** Plan 1 SWAP: does this seat hold a negative status worth handing off? */
function swapHasStatus(r: Room, me: Seat, now: number): boolean {
  return (!!me.cursorHex && me.cursorHex.until > now) || (me.inkUntil ?? 0) > now || (me.nextCardTimePenaltyMs ?? 0) > 0;
}
/** Plan 1 SWAP: is a bomb aimed at this seat still in flight (can be deflected)? */
function swapHasIncomingBomb(r: Room, me: Seat, now: number): boolean {
  return (r.bombs ?? []).some((b) => b.targetId === me.id && b.landAt > now);
}
/** Which player a Peek / Disarm / Swap would go to right now: a chosen lock-on wins, else the highest ranked player it works on. */
export function perkPlan(r: Room, me: Seat): PerkPlan | null {
  const perk = me.activePerk;
  if (!perk || (perk !== R.PERKS.DISARM && perk !== R.PERKS.MIND_PEEK && perk !== 'SWAP')) return null;
  const now = Date.now();
  const works = (t: Seat): boolean => {
    if (t.id === me.id || t.role !== 'player' || !B.here(t as any)) return false;
    if (perk === R.PERKS.DISARM) return !!t.shield || !!t.hasShield || (t.inkBombCount ?? 0) > 0 || (r.bombs ?? []).some((b) => b.throwerId === t.id && !b.returned);
    if (perk === 'SWAP') return t.choice === null && (swapHasStatus(r, me, now) || swapHasIncomingBomb(r, me, now));
    // Plan 1 MIND_PEEK: anonymous counts work with any rival's pick/hover; if nobody has picked, it removes one wrong answer on my own card.
    if (me.choice === null) return true;
    return (t.choice ?? null) !== null || (t.hoveredChoice ?? null) !== null;
  };
  const ranked = [...r.players.values()].sort((a, b) => b.score - a.score);
  const locked = r.stickyLockOn?.[me.id] ? r.players.get(r.stickyLockOn[me.id]!) : undefined;
  const target = locked && works(locked) ? locked : ranked.find(works);
  if (target) return { perk, target: { id: target.id, name: target.name } };
  const reason = perk === R.PERKS.DISARM ? 'Nobody holds a shield or a bomb'
    : perk === 'SWAP' ? ((swapHasStatus(r, me, now) || swapHasIncomingBomb(r, me, now)) ? 'Nobody to swap with' : 'You have nothing to swap')
    : 'Nobody has picked yet';
  return { perk, target: null, reason };
}
/** Things only this seat should know: its perk target, its catch bonuses, its short bet and who a bomb would go to. */
export function mineView(r: Room, viewerId: string) {
  const me = r.players.get(viewerId);
  if (!me) return undefined;
  const def = B.defaultTarget([...r.players.values()] as any[], viewerId, r.round);
  return {
    wide: me.wideCatchRound === r.round, magnet: me.magnetRound === r.round,
    shortBet: (r.shortBets ?? []).some((s) => s.bettorId === viewerId),
    defaultTarget: def ? { id: def.id, name: def.name } : null,
    perkPlan: perkPlan(r, me),
    // Only a seated player has a monster: a watcher's snapshot carries no private horror view.
    hz: r.horrorMode && me.hasHorrorVow && me.role === 'player' ? H.hzView(me.hz, Date.now(), zOf(r, me.id)) : null,
  };
}
function fxPush(r: Room, fx: Effect[], kind: string, fromId: string | null, toId: string | null, extra: Record<string, unknown> = {}) {
  const f = { id: `${kind}_${Date.now()}_${Math.floor(Math.random() * 1e5)}`, kind, fromId, toId, ...extra };
  fx.push(() => push(tableChannel(r.code), { t: 'fx', f }));
}
/** Animations for slot perks, shown on the affected player's chip with who did it. */
function spinFx(r: Room, fx: Effect[], id: string, res: Record<string, any> | null) {
  const perk = res?.['perk'];
  if (!perk || !res) return;
  if (res['bounty'] > 0 && res['victimId']) fxPush(r, fx, 'bounty', id, res['victimId'], { amount: res['bounty'] });
  if (res['guardOn'] && res['victimId']) fxPush(r, fx, 'guard', res['victimId'], res['victimId']);
  if (res['guarded']) fxPush(r, fx, 'guard-block', id, res['victimId'] ?? res['targetId'] ?? null);
  if (perk === 'MICRO_STEAL' && res['victimId'] && res['stolen'] > 0) fxPush(r, fx, 'stealpts', id, res['victimId'], { amount: res['stolen'] });
  else if (perk === 'TIME_STEAL' && res['applied'] && res['targetId']) fxPush(r, fx, 'stealtime', id, res['targetId']);
  else if ((perk === 'HEAVY_CURSOR' || perk === 'INVERTED_CONTROLS') && res['applied'] && res['targetId']) fxPush(r, fx, 'cursor', id, res['targetId'], { hex: perk });
  else if (perk === 'GAMBLERS_LINK' && res['applied']) { const t = res['link']?.targetId ?? res['targetId']; if (t) fxPush(r, fx, 'link', id, t); }
}
/** Throw one bomb. The same bomb for the shop, the slot machine and bots. Returns null if nobody can be hit. */
export function launchBomb(r: Room, now: number, o: { throwerId: string; targetId?: string | undefined; source: B.BombSource }): B.Bomb | null {
  const seats = [...r.players.values()];
  const target = o.targetId ? r.players.get(o.targetId) : B.defaultTarget(seats as any[], o.throwerId, r.round);
  if (!target || B.whyNotTargetable(target as any, o.throwerId)) return null;
  const curve = getRoomBellCurve(r);
  // A runaway leader gets bombs that fall faster (the Game Director).
  const fallSec = (botAi as any).directorFallSec(curve?.byId?.[target.id]?.bombFallSec ?? 2.4, (botAi as any).directorState(seatListOf(r), r.leadStreak), target.id) as number;
  const bomb = B.spawnBomb({ id: `bomb_${now}_${Math.floor(Math.random() * 1e6)}`, throwerId: o.throwerId, targetId: target.id, source: o.source, now, fallSec });
  (r.bombs ??= []).push(bomb);
  return bomb;
}
/** Bombs that reached the thin line: catch, shield, or hit. A catch sends the bomb back to the thrower once. */
export function resolveBombs(r: Room, fx: Effect[], now: number) {
  const all = r.bombs ?? [];
  const curve = getRoomBellCurve(r);
  // Mid-air: a bomb aimed at a person that has already entered their ring is caught now, not when it lands.
  const midAir = new Set<string>();
  for (const b of all) {
    if (now >= b.landAt || !b.targetId) continue;
    const t = r.players.get(b.targetId);
    if (!t || t.isBot || t.choice !== null) continue;
    const ring = r.rings?.[t.id];
    if (!ring) continue;
    const radius = B.ringRadius(curve?.byId?.[t.id]?.paddleWidthPct ?? 30, t.wideCatchRound === r.round);
    if (B.catchTime(b, ring, radius, t.magnetRound === r.round, now) > 0) midAir.add(b.id);
  }
  const due = all.filter((b) => now >= b.landAt || midAir.has(b.id));
  if (!due.length) return;
  r.bombs = all.filter((b) => now < b.landAt && !midAir.has(b.id));
  for (const bomb of due) {
    const hazard = bomb.targetId === null;
    const thrower = r.players.get(bomb.throwerId);
    const victims = hazard ? [...r.players.values()].filter((p) => p.role === 'player') : [r.players.get(bomb.targetId!)].filter((p): p is Seat => !!p);
    for (const t of victims) {
      const tier = curve?.byId?.[t.id];
      const radius = B.ringRadius(tier?.paddleWidthPct ?? 30, t.wideCatchRound === r.round);
      // A hexed or splatted bot catches worse, as a person would.
      const botCatches = t.isBot ? Math.random() < 0.3 + ((tier?.paddleWidthPct ?? 24) - 14) / 100 - (botAi as any).botCatchPenalty(t, now) : undefined;
      const ring = r.rings?.[t.id];
      const mag = t.magnetRound === r.round;
      const hoveredOnLine = !t.isBot && t.choice === null && !!ring && now >= bomb.landAt && (ring.t ?? 0) >= bomb.landAt && B.inRing((() => { let bx = B.bombX(bomb, bomb.landAt); if (mag) bx += Math.max(-B.MAGNET_PULL, Math.min(B.MAGNET_PULL, ring.x - bx)); return bx; })(), B.RING_LINE_Y, { x: ring.x, y: ring.y ?? B.RING_LINE_Y }, radius + B.BOMB_PAD, ring.k);
      const out = midAir.has(bomb.id) || hoveredOnLine ? 'caught' : B.judge({ bomb, target: t, ring, radius, magnet: mag, botCatches });
      if (out === 'caught') {
        fxPush(r, fx, 'bomb-catch', bomb.throwerId, t.id);
        hzEvent(r, t, 'PADDLE_PARRY', now);
        // The catch sends it back to the thrower, once. A hazard bomb is just stopped.
        if (!hazard && !bomb.returned && thrower && thrower.role === 'player' && B.here(thrower as any) && thrower.id !== t.id) {
          const back = B.spawnBomb({ id: `${bomb.id}_back`, throwerId: t.id, targetId: thrower.id, source: 'return', returned: true, now,
            fallSec: curve?.byId?.[thrower.id]?.bombFallSec ?? 2.4, fromX: B.bombX(bomb, bomb.landAt), dir: bomb.vx > 0 ? -1 : 1 });
          (r.bombs ??= []).push(back);
        }
      } else if (out === 'shield') {
        t.shield = false; t.hasShield = false;
        fxPush(r, fx, 'shield-crack', bomb.throwerId, t.id);
      } else if (out === 'hit' && !hazard && (botAi as any).chaosGuarded(t, now)) {
        // Anti-cheese guard: after several chaos hits in a row the next bombs fizzle for a few seconds.
        fxPush(r, fx, 'guard-block', bomb.throwerId, t.id);
      } else if (out === 'hit' && tryMoodFlip(r, t)) {
        // Plan 1 MOOD_FLIP: the ink bomb hit becomes +30 pts (+15% Lantern in Horror) instead of ink.
        fxPush(r, fx, 'mood-flip', bomb.throwerId, t.id, { pts: 30 });
      } else if (out === 'hit' && rewindParallelFuture(r, t, now)) {
        // Plan 1 PARALLEL_FUTURE: the hit is rewound to the snapshot taken at activation.
        fxPush(r, fx, 'parallel-rewind', bomb.throwerId, t.id);
      } else if (out === 'hit') {
        t.inkUntil = now + logic.INK_DURATION_MS;
        t.bombHitRound = r.round;
        // A bomb that hits a runaway leader also takes points, which go to whoever threw it (same rule for everyone).
        const taken = hazard ? 0 : (botAi as any).leaderStealAmount(t.score ?? 0, t.cleanKnowledgeTotal ?? 0, (botAi as any).directorState(seatListOf(r), r.leadStreak), t.id) as number;
        if (taken > 0) {
          t.score -= taken;
          if (thrower && thrower.role === 'player') thrower.score += taken;
          fxPush(r, fx, 'stealpts', bomb.throwerId, t.id, { amount: taken });
          ledgerPush(r, t, 'Leader hit by a bomb', -taken);
          if (thrower) ledgerPush(r, thrower, 'Bomb hit the leader', taken);
          if (thrower) { const s = (thrower.stats ??= {}); s.aggroPts = (s.aggroPts ?? 0) + taken; }
        }
        if (!hazard && thrower && thrower.role === 'player' && thrower.id !== t.id && isBountyTarget(r, t)) payBounty(r, fx, thrower, t, 'Bounty: bomb on #1');
        if (!hazard && (botAi as any).noteChaosHit(t, thrower ?? null, r.round, now)) fxPush(r, fx, 'guard', t.id, t.id);
        hzEvent(r, t, 'BOMB_HIT', now);
        if (hazard) {
          const bd = (logic as any).triggerStage2Breakdown(t, now);
          // The breakdown hits at once; its jumpscare comes a little later.
          if (bd?.jumpscare && r.horrorMode) { t.hz ??= H.newHz(zOf(r, t.id), now, r.round); H.owe(t.hz, now, 'breakdown'); }
        }
        fxPush(r, fx, 'bomb-hit', bomb.throwerId, t.id, { hazard });
        // The player who got hit sees the ink on their own card for four seconds (taps pass through).
        fx.push(() => push(tableChannel(r.code), { t: 'item', e: { kind: 'bomb', from: hazard ? 'Overclock' : (thrower?.name ?? ''), fromId: bomb.throwerId, to: t.name, toId: t.id, blocked: false, hitId: t.id, ms: logic.INK_DURATION_MS } }));
      }
    }
  }
}
// ---- HTTP routes -----------------------------------------------------------------------

export const rooms = new Hono();
type Body = Record<string, unknown>;
const body = async (c: { req: { json: () => Promise<unknown> } }): Promise<Body> => ((await c.req.json().catch(() => ({}))) ?? {}) as Body;

// Create a room. { "practice": true } (logged in) deals the words you keep missing first.
rooms.post('/', async (c) => {
  const b = await body(c);
  const account = await currentAccount();
  if (b['practice'] && !account) throw new HttpError(401, 'Log in to Reddit to practice your trap words.');
  let code = '';
  for (let i = 0; i < 20; i++) {
    code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
    if (!(await redis.exists(roomKey(code)))) break;
  }
  const room = newRoom(code);
  if (b['practice'] && account) room.practiceFor = account.id;
  if (b['horrorMode']) room.horrorMode = true;
  if (!room.practiceFor) room.recallIndices = R.generateRecallIndices(); // Recall cards only for normal games
  await redis.set(roomKey(code), JSON.stringify(room), { expiration: new Date(Date.now() + ROOM_TTL * 1000) });
  return c.json({ code, practice: !!room.practiceFor }, 201);
});

// Today's daily challenge for this player: one table per player per day, with the day's fixed cards.
// Coming back later the same day reopens the same table (or its result).
rooms.post('/daily', async (c) => {
  const b = await body(c), id = seatId(b);
  const today = dayNumber(), want = Number(b['day']);
  // An earlier day can be replayed from the archive.
  const n = Number.isInteger(want) && want >= 1 && want < today ? want : today;
  // Horror dailies get their own table code: they keep the streak alive but have no board.
  const horror = b['horrorMode'] === true;
  const code = (horror ? (n < today ? 'B' : 'H') : (n < today ? 'A' : 'D')) + (hash(`daily-${n}-${id}${horror ? '-h' : ''}`) % 32 ** 6).toString(32).toUpperCase().padStart(6, '0').replace(/[^A-Z0-9]/g, '');
  if (!(await redis.exists(roomKey(code)))) {
    const room = newRoom(code);
    room.daily = n; room.isDaily = true; room.total = DAILY_CARDS; room.archive = n < today;
    if (horror) room.horrorMode = true;
    (await dailyDeck(n)).forEach((w, i) => { room.queue[String(i + 1)] = w; });
    // Only the first request creates it, so two taps can't make two different tables.
    await redis.set(roomKey(code), JSON.stringify(room), { expiration: new Date(Date.now() + ROOM_TTL * 1000), nx: true });
  }
  return c.json({ code, day: n });
});

// Look a room up before joining.
rooms.get('/:code', async (c) => {
  const r = await getJSON<Stored>(roomKey(cleanCode(c.req.param('code'))));
  if (!r) return c.json({ exists: false }, 404);
  return c.json({ exists: true, phase: r.phase === 'dealing' ? 'waiting' : r.phase });
});

// This seat's own copy of the room (used while other players' scores are hidden).
rooms.get('/:code/state', async (c) => {
  const code = cleanCode(c.req.param('code'));
  const stored = await getJSON<Stored>(roomKey(code));
  if (!stored) return c.json({ error: 'Room not found.' }, 404);
  const id = context.userId ?? (c.req.query('playerId') || null);
  return c.json({ state: publicState(hydrate(stored), id) });
});

// Take a seat (or get yours back), and the table chat so far.
rooms.post('/:code/join', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const account = await currentAccount();
  const { room, state } = await withRoom(code, null, (r) => {
    r.creatorId ??= id;
    r.ownerId ??= id;
    // The room's original creator gets the host role back when they return.
    if (id === r.ownerId) r.creatorId = id;
    const late = r.phase !== 'waiting';
    const p: Seat = r.players.get(id) ?? {
      id, name: String(b['name'] ?? 'Guest').trim().slice(0, 24) || 'Guest', role: late ? 'spectator' : 'player', dir: 'zh2ja', lang: null,
      score: 0, choice: null, hints: [], hintsTotal: 0, accountId: null, seen: 0, online: false,
    };
    p.name = String(b['name'] ?? p.name).trim().slice(0, 24) || p.name;
    p.dir = DIRS.includes(b['dir'] as Direction) ? (b['dir'] as Direction) : 'zh2ja';
    p.accountId = account?.id ?? null; // logged-in seats save scores and trap words
    p.seen = Date.now(); p.online = true; p.socketId = 'live';
    r.players.set(id, p);
    // A daily challenge starts as soon as its player sits down: no lobby, no waiting.
    if (r.daily && r.phase === 'waiting' && id === r.ownerId) startRound(r, 1, LEAD_MS, WORDS);
  });
  // Earlier messages from everyone at the table (players and watchers share one chat).
  const me = room.players.get(id);
  const hideWatchers = room.phase === 'question' && me?.role === 'player'; // no answer leaks through chat history either
  const raw = await redis.zRange(chatKey(code), -50, -1, { by: 'rank' }).catch(() => []);
  const chat = raw.map((m) => { try { return JSON.parse(m.member) as Msg; } catch { return null; } })
    .filter((m): m is Msg => !!m && !(hideWatchers && m.channel === 'spectators' && room.heldChat.some((h) => h.id === m.id)));
  return c.json({ state, chat });
});

// Heartbeat: "I'm still here". Also moves the table on when a deadline has passed.
rooms.post('/:code/ping', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  return c.json({ state: (await withRoom(code, id, () => {})).state });
});

rooms.post('/:code/leave', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  await withRoom(code, null, (r, fx) => {
    const p = r.players.get(id);
    if (!p || !p.online) return false;
    p.online = false; p.socketId = null; p.seen = 0;
    onLeave(r, id, fx);
  }).catch(() => {});
  return c.json({ ok: true });
});

rooms.post('/:code/start', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  const stored = await getJSON<Stored>(roomKey(code));
  if (!stored) throw new HttpError(404, 'Room not found.');
  const deck = await buildDeck(stored.practiceFor);
  return c.json({ state: (await withRoom(code, id, (r) => {
    if (!R.canStart(r, id)) return false;
    r.queue = deck.queue;
    r.reserve = deck.reserve;
    startRound(r, 1, LEAD_MS, deck.pool);
  })).state });
});

rooms.post('/:code/host-done', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r) => {
    if (r.phase !== 'question' || !r.reading || Number(b['round']) !== r.round) return false;
    r.done.add(id);
    if (R.allRead(r)) beginClock(r);
  })).state });
});

rooms.post('/:code/next', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  const stored = await getJSON<Stored>(roomKey(code));
  if (!stored) throw new HttpError(404, 'Room not found.');
  const pool = !stored.daily && stored.round < tot(stored) ? [...WORDS, ...(await approvedWords().catch(() => []))] : WORDS;
  return c.json({ state: (await withRoom(code, id, (r, fx) => {
    if (!R.canAdvance(r, id)) return false;
    if (r.round >= tot(r)) finish(r, fx);
    else startRound(r, r.round + 1, LEAD_MS, pool);
  })).state });
});

rooms.post('/:code/answer', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r, fx) => {
    const p = r.players.get(id);
    if (!p || r.phase !== 'question' || p.role !== 'player' || p.choice !== null) return false;
    if (p.personalDeadline && Date.now() >= p.personalDeadline) return false;
    const isRecallCard = R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? []);
    if (isRecallCard && isAssemblyCard(r)) {
      if (typeof b['assembledWord'] !== 'string') return false;
      // Recall card: player assembles the word from component tiles; compare server-side.
      p.assembledWord = String(b['assembledWord']);
      p.choice = -1; // mark answered via word assembly (no option index)
    } else {
      p.choice = Math.max(0, Math.min(3, Number(b['choice']) | 0));
    }
    p.cursorHex = null;
    p.answeredAt = Date.now();
    if (p.dir === 'en' && !p.lang) p.lang = b['lang'] === 'zh' ? 'zh' : 'ja';
    // Plan 1 PARALLEL_FUTURE: inside the 10s rewind window, a wrong tap cancels the pick,
    // crosses out that option, and lets the player pick again.
    if (p.parallelFutureUntil && Date.now() < p.parallelFutureUntil && p.choice !== null && p.choice !== -1 && !isRecallCard) {
      const right = R.rightFor(r, p);
      if (p.choice !== right) {
        const tapped = p.choice;
        p.choice = null;
        p.answeredAt = undefined;
        p.disabledChoices = [...(p.disabledChoices ?? []), tapped];
        return true;
      }
    }
    // Phase 1 LUCKY_BREAK: on a wrong tap of a non-Recall card, the wrong choice is disabled and the player must repick.
    if (p.choice !== null && p.activePerk === R.PERKS.LUCKY_BREAK && !R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? [])) {
      const right = R.rightFor(r, p);
      if (p.choice !== right) {
        const luckyRes = R.resolveLuckyBreak({
          hasLuckyBreak: true,
          isCorrect: false,
          cardIndex: (r.round ?? 1) - 1,
          recallIndices: r.recallIndices ?? [],
          pickedChoice: p.choice,
        });
        if (luckyRes.triggered) {
          p.activePerk = null;
          const disabled = luckyRes.disabledChoice ?? p.choice;
          if (disabled !== undefined) p.disabledChoices = [...(p.disabledChoices ?? []), disabled];
          p.choice = null;
          p.answeredAt = undefined;
        }
      }
    }
    // v2 Horror Mode right/wrong/fast answer Lantern recovery & recoil
    if (p.choice !== null && r.horrorMode && p.hasHorrorVow) {
      const nowMs = Date.now();
      const roundStart = r.baseDeadline ? r.baseDeadline - ROUND_MS : nowMs;
      const answerMs = Math.max(0, (p.answeredAt ?? nowMs) - roundStart);
      const isRight = isAnswerRight(r, p);
      hzEvent(r, p, isRight ? 'RIGHT_ANSWER' : 'WRONG_ANSWER', nowMs, { answerMs });
      if (!isRight && p.choice !== -1) hzWiden(r, p);
    }
    if (R.everyoneAnswered(r)) endRound(r, fx);
  })).state });
});

rooms.post('/:code/hint', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const kind = String(b['kind']);
  return c.json({ state: (await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p || r.phase !== 'question' || p.role !== 'player' || p.choice !== null || !Object.hasOwn(R.HINT_COST, kind) || p.hints.includes(kind)) return false;
    const isRecallCard = R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? []);
    // Observe shows how the word is written: on a Recall card that would give the answer away, so it is a lifeline too.
    const isLifeline = kind === 'ai' || kind === 'hint' || kind === 'elim' || kind === 'eliminate' || kind === 'observe';
    if (isRecallCard && isLifeline && p.activeVow && p.activeVow.rule === 'NO_LIFELINE') p.activeVow.honored = false;
    if (isRecallCard && isLifeline) return false;
    const isAiHint = kind === 'ai' || kind === 'hint';
    const isEliminate = kind === 'elim' || kind === 'eliminate';
    if (isAiHint && p.freeHintAvailable) {
      p.freeHintAvailable = false;
      p.freeHints = [...(p.freeHints ?? []), kind];
    } else if (isEliminate && p.freeEliminateAvailable) {
      p.freeEliminateAvailable = false;
      p.freeHints = [...(p.freeHints ?? []), kind];
    }
    p.hints.push(kind); p.hintsTotal = (p.hintsTotal ?? 0) + 1;
    // A free hint (from a loan) does not open the dark any wider.
    if (!(p.freeHints ?? []).includes(kind)) hzWiden(r, p);
  })).state });
});

// Rematch: the creator starts a new game at the same table, with the same people and fresh scores.
rooms.post('/:code/rematch', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  return c.json({ state: (await withRoom(code, id, (r) => {
    if (r.phase !== 'final' || r.creatorId !== id || r.daily) return false;
    Object.assign(r, { phase: 'waiting', round: 0, content: null, correct: -1, deadline: 0, readUntil: 0, reading: false, heldChat: [], seenIds: [], queue: {}, games: (r.games ?? 1) + 1, recallIndices: R.generateRecallIndices(), timedReveal: false, revealStartedAt: null, revealDeadline: null, stickyLockOn: {}, stickyTeamUp: {}, card10StartScores: {} });
    for (const p of r.players.values()) {
      Object.assign(p, { score: 0, choice: null, hints: [], hintsTotal: 0, streak: 0, bestStreak: 0, gain: 0, lostStreak: 0, correct: 0, played: 0, shield: false, bombRound: 0, itemsUsed: 0, lang: null, cursorHex: null, assembledWord: null });
      if (p.role === 'spectator') p.role = 'player';
    }
  })).state });
});

// Emoji reactions: anyone at the table, at most one every 1.2 seconds each.
rooms.post('/:code/react', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const emoji = String(b['emoji']);
  let sent: { id: string; name: string; emoji: string } | null = null;
  const res = await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    sent = null;
    if (!p || !R.REACTIONS.includes(emoji) || Date.now() - (p.lastReact ?? 0) < 1200) return false;
    p.lastReact = Date.now();
    sent = { id: `${p.lastReact}-${p.id}`, name: p.name, emoji };
  });
  if (sent) await push(tableChannel(code), { t: 'react', r: sent });
  return c.json({ state: res.state });
});

// Shop bomb: the same falling bomb as the slot bomb, aimed at ONE player. No target chosen = the default target.
rooms.post('/:code/bomb', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p || p.role !== 'player' || r.daily || r.phase !== 'question' || r.reading) return false;
    const chosen = String(b['targetId'] ?? '');
    const t = chosen ? r.players.get(chosen) : B.defaultTarget([...r.players.values()] as any[], id, r.round) as Seat | null;
    if (!t) return false;
    const cost = getPlayerItemCost(r, p.id, R.ITEM_COST.bomb, t.id);
    if (!R.canBomb(r, p, t, cost) || B.whyNotTargetable(t as any, id)) return false;
    // Phase 1 BODY_DOUBLE: an attack fizzles against a decoy (1/N hit chance) instead of hurting anyone.
    const activeDecoys = [...r.players.values()].filter((pp) => pp.id !== t.id && pp.activePerk === R.PERKS.BODY_DOUBLE);
    const bdRes = R.resolveBodyDoubleHit({ targetId: t.id, activeDecoys });
    if (!bdRes.hitLanded) {
      if (bdRes.consumedDecoyId) { const decoy = r.players.get(bdRes.consumedDecoyId); if (decoy) decoy.activePerk = null; }
      return false;
    }
    p.score -= cost; p.bombRound = r.round; p.itemsUsed = (p.itemsUsed ?? 0) + 1;
    { const s = (p.stats ??= {}); s.bombs = (s.bombs ?? 0) + 1; }
    return !!launchBomb(r, Date.now(), { throwerId: id, targetId: t.id, source: 'shop' });
  })).state });
});
rooms.post('/:code/shield', async (c) => {
  const code = cleanCode(c.req.param('code')), id = seatId(await body(c));
  return c.json({ state: (await withRoom(code, id, (r, fx) => {
    const p = r.players.get(id);
    if (!p) return false;
    const cost = getPlayerItemCost(r, p.id, R.ITEM_COST.shield);
    if (!R.canShield(r, p, cost)) return false;
    p.score -= cost; p.shield = true; p.hasShield = true; p.itemsUsed = (p.itemsUsed ?? 0) + 1;
    { const s = (p.stats ??= {}); s.shields = (s.shields ?? 0) + 1; }
    fxPush(r, fx, 'shield-up', p.id, p.id);
  })).state });
});

// One chat for the whole table; a message carries its channel so the client can mark watchers. Watchers' messages wait for the reveal.
rooms.post('/:code/chat', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  // No emoji in table chat (typed ones are dropped).
  const clean = String(b['text'] ?? '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim().slice(0, 300);
  if (!clean) return c.json({ ok: true });
  let msg: Msg | null = null, held = false;
  await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    msg = null; held = false;
    if (!p) return false;
    msg = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: p.name, text: clean, channel: R.chatChannel(p) };
    if (p.role === 'spectator' && r.phase === 'question') { r.heldChat.push(msg); held = true; } // held back until the reveal
  });
  const m = msg as Msg | null;
  if (!m) throw new HttpError(403, 'Take a seat at this table first.');
  await Promise.all([
    push(held ? watcherChannel(code) : tableChannel(code), { t: 'chat', m }),
    redis.zAdd(chatKey(code), { member: JSON.stringify(m), score: Date.now() })
      .then(() => redis.zRemRangeByRank(chatKey(code), 0, -51))
      .then(() => redis.expire(chatKey(code), ROOM_TTL)),
  ]);
  return c.json({ ok: true });
});

// Phase 1: host toggles the 15s Timed Reveal (casual rooms keep the host-advance fallback).
rooms.post('/:code/reveal-mode', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r) => {
    if (r.creatorId !== id) return false;
    if (r.daily || r.practiceFor) throw new HttpError(400, 'Timed Reveal is only for normal games.');
    r.timedReveal = Boolean(b['timedReveal']);
    return true;
  })).state });
});

// Phase 1: Reveal Beat 2 (5-15s in timed mode) sticky Lock-On / Team-Up, keyed by playerId.
rooms.post('/:code/reveal-action', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p) return false;
    if (b['lockOnTargetId'] !== undefined) {
      const prev = r.stickyLockOn ?? {};
      r.stickyLockOn = { ...prev, [id]: (b['lockOnTargetId'] as string | null) ?? null };
    }
    if (b['teamUpId'] !== undefined) {
      const prev = r.stickyTeamUp ?? {};
      r.stickyTeamUp = { ...prev, [id]: (b['teamUpId'] as string | null) ?? null };
    }
    return true;
  })).state });
});

/** Use the seat's active Disarm / Peek / Swap perk. Exported so the rules can be tested without a server. */
export function applyPerk(r: Room, fx: Effect[], id: string): boolean {
  const p = r.players.get(id);
  if (!p || !p.activePerk || r.daily || r.practiceFor) return false;
  const plan = perkPlan(r, p);
  if (!plan || !plan.target) return false;
  const target = r.players.get(plan.target.id)!;
  const now = Date.now();
  if (plan.perk === 'SWAP') {
    // Plan 1: also deflects/redirects any bomb aimed at this seat in flight to the swap target.
    const swapRes = (logic as any).resolveSwapPerk(p, target, now, r);
    if (!swapRes.swapped) return false;
    p.activePerk = null;
    fxPush(r, fx, 'swap', id, target.id);
    return true;
  }
  if (plan.perk === R.PERKS.DISARM) {
    let broke = false;
    if (target.shield || target.hasShield) { target.shield = false; target.hasShield = false; target.shieldCooldownUntilCard = (r.round ?? 1); broke = true; }
    if ((target.inkBombCount ?? 0) > 0) { target.inkBombCount = 0; target.inkBombCooldownUntilCard = (r.round ?? 1); broke = true; }
    // Bombs the target already threw are still "held" in the air: they break too.
    const before = (r.bombs ?? []).length;
    r.bombs = (r.bombs ?? []).filter((bb) => !(bb.throwerId === target.id && !bb.returned));
    if ((r.bombs ?? []).length !== before) broke = true;
    if (!broke) return false;
    p.activePerk = null;
    fxPush(r, fx, 'disarm', id, target.id);
    return true;
  }
  // Plan 1 MIND_PEEK: anonymous per-option pick/hover counts from every active rival this card (never names, never the right answer).
  if (plan.perk === R.PERKS.MIND_PEEK) {
    const counts = [0, 0, 0, 0];
    for (const t of r.players.values()) {
      if (t.id === p.id || t.role !== 'player' || !B.here(t as any)) continue;
      const c = t.choice ?? t.hoveredChoice ?? null;
      if (c !== null && c >= 0 && c <= 3) counts[c] = (counts[c] ?? 0) + 1;
    }
    if (counts.some((n) => n > 0)) {
      p.mindPeekCounts = counts;
      p.mindPeekUntil = now + 30_000;
    } else {
      // No rival picked or pressed an option yet: eliminate one wrong answer from this seat's own card instead.
      if (p.choice !== null) return false;
      const right = correctFor(r, p);
      const wrong = [0, 1, 2, 3].filter((i) => i !== right && !(p.disabledChoices ?? []).includes(i));
      if (!wrong.length) return false;
      p.disabledChoices = [...(p.disabledChoices ?? []), wrong[Math.floor(Math.random() * wrong.length)]!];
    }
    p.activePerk = null;
    return true;
  }
  p.activePerk = null;
  return true;
}
// Use an active DISARM / MIND_PEEK / SWAP perk (one tap). It goes to the chosen lock-on, else the highest ranked player it works on.
rooms.post('/:code/perk/use', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r, fx) => {
  return applyPerk(r, fx, id);
  })).state });
});
// The answer a player is pressing, so Peek can read it before they lock in (POST /:code/hover). Never sent to anyone else.
rooms.post('/:code/hover', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const raw = b['choice'];
  const choice = raw === null || raw === undefined ? null : Number(raw);
  if (choice !== null && !(choice >= 0 && choice <= 3)) return c.json({ ok: false });
  return c.json({ ok: true, state: (await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p || p.role !== 'player' || r.phase !== 'question' || p.choice !== null) return false;
    if ((p.hoveredChoice ?? null) === choice) return false;
    p.hoveredChoice = choice;
    return true;
  })).state });
});
// Pass 4: Spin Slot — roll a random slot perk for this seat (POST /:code/spin).
rooms.post('/:code/spin', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  let spinResult: Record<string, unknown> | null = null;
  try {
    const { state } = await withRoom(code, id, (r, fx) => {
      spinResult = executeSlotSpin(r, id, Date.now());
      spinFx(r, fx, id, spinResult);
    });
    return c.json({ state, spinResult });
  } catch (e) {
    if (e instanceof HttpError || e instanceof Conflict) throw e;
    throw new HttpError(400, e instanceof Error ? e.message : String(e));
  }
});

// Move your catch ring (POST /:code/ring). Lightweight fast path: no version bump and no full-room broadcast.
// The ring may move one card width in half a second; a faster move is rejected and clamped by the server.
rooms.post('/:code/ring', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const want = Number(b['x']);
  // y and k are optional: y = height on the card (1 = the thin line), k = this screen's top area height / card width.
  const wantY = b['y'] === undefined ? undefined : Number(b['y']);
  const aspect = b['k'] === undefined ? undefined : Number(b['k']);
  let result: { x: number; y: number; rejected: boolean } | null = null;
  let catchNow = false;
  try {
    await mutateJSON<Stored>(roomKey(code), (stored) => {
      if (!stored) return undefined;
      const seat = stored.players.find((p) => p.id === id);
      if (!seat || stored.phase !== 'question') return undefined;
      seat.seen = Date.now();
      stored.rings = stored.rings ?? {};
      const step = B.stepRing(stored.rings[id], want, Date.now(), wantY, aspect);
      stored.rings[id] = step.ring;
      result = { x: step.ring.x, y: step.ring.y ?? B.RING_LINE_Y, rejected: step.rejected };
      // A bomb aimed at me has entered the ring (or already reached the line): resolve it right away.
      const t = Date.now();
      const curve = getRoomBellCurve(stored as any);
      const rad = B.ringRadius(curve?.byId?.[id]?.paddleWidthPct ?? 30, seat.wideCatchRound === stored.round);
      const mag = seat.magnetRound === stored.round;
      catchNow = (stored.bombs ?? []).some((bb) => (bb.targetId === id || bb.targetId === null) && (t >= bb.landAt || B.catchTime(bb, step.ring, rad, mag, t) > 0));
      return stored;
    }, ROOM_TTL);
  } catch (e) {
    if (e instanceof Conflict) return c.json({ ok: false, busy: true }, 200);
    throw e;
  }
  if (catchNow) await withRoom(code, id, () => true).catch(() => {});
  return c.json({ ok: true, ...(result ?? {}) });
});
// Prompt 3 + v2: Horror Mode Amnesia Peek & 1-Tap Edge Check (POST /:code/horror-peek).
const horrorCheckRoute = async (c: any) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const raw = String(b['edge'] ?? b['side'] ?? '');
  const slot = typeof b['slot'] === 'number' && Number.isInteger(b['slot']) && b['slot'] >= 0 ? (b['slot'] as number) : undefined;
  if (!(H.EDGES as string[]).includes(raw)) return c.json({ ok: false, result: 'closed' });
  let result: H.CheckResult = 'off';
  const { state } = await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p) return false;
    result = horrorCheck(r, p, raw as H.Edge, Date.now(), slot);
    return result === 'caught' || result === 'empty';
  });
  return c.json({ ok: true, result, state });
};
rooms.post('/:code/horror-check', horrorCheckRoute);
// The lantern ring passed over a hole (POST /:code/horror-light { edge, slot }). Costs nothing.
rooms.post('/:code/horror-light', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const edge = String(b['edge'] ?? ''), slot = Number(b['slot']);
  if (!(H.EDGES as string[]).includes(edge) || !Number.isInteger(slot) || slot < 0 || slot > 2) return c.json({ ok: false });
  let result: H.LightResult = 'off';
  const { state } = await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p) return false;
    result = horrorLight(r, p, edge as H.Edge, slot);
    return result === 'revealed';
  });
  return c.json({ ok: true, result, state });
});
rooms.post('/:code/horror-peek', horrorCheckRoute);

// Prompt 5 + v2: Overclock rapid spin (0.3s cooldown, rolls a perk & adds heat / hazard bomb) (POST /:code/overclock).
rooms.post('/:code/overclock', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  let spinResult: Record<string, unknown> | null = null;
  let heatResult: Record<string, unknown> | null = null;
  const { state } = await withRoom(code, id, (r, fx) => {
    const p = r.players.get(id);
    if (!p || r.phase !== 'question' || p.choice !== null || p.role !== 'player') return false;
    if (p.slotLockedCard || (p.breakdownRoundsLeft ?? 0) > 0) return false;
    const now = Date.now();
    if (p.lastSpinAt && now - p.lastSpinAt < (logic as any).OVERCLOCK_COOLDOWN_MS) return false;
    const ocRes = logic.stepOverclockHeat(p);
    heatResult = ocRes;
    try {
      spinResult = executeSlotSpin(r, id, now, { bypassCooldown: true });
      spinFx(r, fx, id, spinResult);
    } catch {
      spinResult = null;
    }
    // Overheating drops a hazard bomb that falls on everyone (including the owner).
    if (ocRes.overheated && !r.daily && !r.practiceFor) {
      (r.bombs ??= []).push(B.spawnBomb({ id: `hazard_${now}_${Math.floor(Math.random() * 1e4)}`, throwerId: id, targetId: null, source: 'hazard', now, fallSec: 2.2 }));
    }
    p.lastSpinAt = now;
    p.lastOverclockCoolAt = now;
    return true;
  });
  return c.json({ state, spinResult, heatResult });
});

// v2 Vow 2: Recall Double-Down toggle on Recall cards (POST /:code/vow2).
rooms.post('/:code/vow2', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p || r.phase !== 'question' || p.choice !== null || p.role !== 'player') return false;
    if (!R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? [])) return false;
    p.hasVow2Active = Boolean(b['active'] ?? !p.hasVow2Active);
    return true;
  })).state });
});

// v2 Vow 3: All-In Overclock toggle during active Overclock (POST /:code/vow3).
rooms.post('/:code/vow3', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p || r.phase !== 'question' || p.choice !== null || p.role !== 'player') return false;
    p.hasVow3AllIn = Boolean(b['active'] ?? !p.hasVow3AllIn);
    return true;
  })).state });
});

// v2 Random-Spin Fate: assign a hidden guaranteed perk during Reveal for next card (POST /:code/fate).
rooms.post('/:code/fate', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const perk = String(b['perk'] ?? '');
  return c.json({ state: (await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p || r.phase !== 'reveal' || !p.fatePendingOwner || !perk) return false;
    const rivals = [...r.players.values()].filter((pp) => pp.id !== id && pp.role === 'player');
    const fate = (logic as any).buildRandomSpinFate(id, perk, rivals);
    r.activeFate = { ownerId: id, ownerName: p.name, perk, targets: fate.targets, round: (r.round ?? 1) + 1 };
    r.fateBroadcastMsg = `${p.name} has sealed everyone's fate for the next card…`;
    p.fatePendingOwner = false;
    return true;
  })).state });
});

/** Perks players can vote on in the Reveal. Must match PERK_INFO on the client. */
// Every playable perk in the slot spin can be voted for (votes add extra chances of it in the next card's spin).
const VOTE_PERKS = ['MICRO_STEAL', 'TIME_STEAL', 'SHORT_BET', 'GAMBLERS_LINK', 'DISARM', 'MIND_PEEK', 'SWAP', 'HEAVY_CURSOR', 'INVERTED_CONTROLS', 'CUMULATIVE_MULT', 'MARGIN_LEVERAGE', 'BODY_DOUBLE', 'LUCKY_BREAK', 'MOOD_FLIP', 'PARALLEL_FUTURE', 'BOOKMARK', 'SPIN_ALL', 'RANDOM_SPIN_FATE', 'INK_BOMB', 'WIDE_CATCH', 'BOMB_MAGNET'];
// Prompt 5: Reveal vote (POST /:code/reveal-vote).
/** One Reveal vote (+1 or -1) within the seat's bell-curve budget. Humans and bots use the same rule. */
export function castVote(r: Room, id: string, perk: string, delta: number): boolean {
  const p = r.players.get(id);
  if (!p || p.role !== 'player' || r.phase !== 'reveal' || !VOTE_PERKS.includes(perk) || (delta !== 1 && delta !== -1)) return false;
  const tier = getRoomBellCurve(r)?.byId?.[id];
  const budget = Number(tier?.revealVotes ?? 0), perPerk = Number(tier?.revealVoteMaxPerk ?? 0);
  r.revealVotes = r.revealVotes ?? {};
  const mine = (r.revealVotes[id] = r.revealVotes[id] ?? {});
  const used = Object.values(mine).reduce((s, n) => s + n, 0);
  const now = mine[perk] ?? 0;
  if (delta === 1 && (used >= budget || now >= perPerk)) return false;
  if (delta === -1 && now <= 0) return false;
  mine[perk] = now + delta;
  if (mine[perk] === 0) delete mine[perk];
  return true;
}
rooms.post('/:code/reveal-vote', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r) => castVote(r, id, String(b['perk'] ?? ''), Number(b['delta'])))).state });
});

/**
 * Bots play like people: spin the slot, buy shields and bombs, use slot perks and vote in the Reveal.
 * Each intent goes through the same rule a human request would, so costs and cooldowns always apply.
 * At most 3 bot actions per room per tick, so a full table never floods the server.
 */
export function tickBotsHuman(r: Room, fx: Effect[], now = Date.now(), rng = Math.random): number {
  if (r.daily || r.practiceFor || r.isDaily) return 0;
  const bots = [...r.players.values()].filter((p) => p.isBot && p.role === 'player');
  if (!bots.length) return 0;
  const curve = getRoomBellCurve(r);
  const ds = (botAi as any).directorState([...r.players.values()], r.leadStreak);
  let acted = 0;
  if (r.phase === 'question' && !r.reading && r.baseDeadline) {
    const elapsed = now - (r.baseDeadline - ROUND_MS);
    for (const p of bots) {
      if (acted >= 3) break;
      const incoming = (r.bombs ?? []).some((bb) => bb.targetId === p.id && !bb.returned);
      const plan = perkPlan(r, p);
      const intent = (botAi as any).planBotTurn(p, {
        now, elapsed, round: r.round, z: curve?.byId?.[p.id]?.zScore ?? p.botZ ?? 0, score: p.score,
        pressure: ds.pressure, isLeader: ds.leaderId === p.id, trailing: (ds.rankOf[p.id] ?? 0) >= Math.ceil(ds.count * 0.6),
        shieldCost: getPlayerItemCost(r, p.id, R.ITEM_COST.shield), bombCost: getPlayerItemCost(r, p.id, R.ITEM_COST.bomb),
        hasShield: !!(p.shield || p.hasShield), incoming, activePerk: p.activePerk ?? null, perkReady: !!plan?.target,
        answered: p.choice !== null, canSpin: !p.lastSpinAt || now - p.lastSpinAt >= SLOT_COOLDOWN_MS,
      }, rng);
      if (!intent) continue;
      let ok = false;
      if (intent === 'perk') ok = applyPerk(r, fx, p.id);
      else if (intent === 'shield') {
        const cost = getPlayerItemCost(r, p.id, R.ITEM_COST.shield);
        if (R.canShield(r, p, cost)) { p.score -= cost; p.shield = true; p.hasShield = true; p.itemsUsed = (p.itemsUsed ?? 0) + 1; const s = (p.stats ??= {}); s.shields = (s.shields ?? 0) + 1; fxPush(r, fx, 'shield-up', p.id, p.id); ok = true; }
      } else if (intent === 'spin') {
        try { spinFx(r, fx, p.id, executeSlotSpin(r, p.id, now)); p.spinCount = (p.spinCount ?? 0) + 1; ok = true; } catch { ok = false; }
      } else if (intent === 'bomb') {
        const t = B.defaultTarget([...r.players.values()] as any[], p.id, r.round) as Seat | null;
        const cost = getPlayerItemCost(r, p.id, R.ITEM_COST.bomb, t?.id);
        if (t && R.canBomb(r, p, t, cost) && !B.whyNotTargetable(t as any, p.id)) {
          p.score -= cost; p.bombRound = r.round; p.itemsUsed = (p.itemsUsed ?? 0) + 1;
          { const s = (p.stats ??= {}); s.bombs = (s.bombs ?? 0) + 1; }
          ok = !!launchBomb(r, now, { throwerId: p.id, targetId: t.id, source: 'shop' });
        }
      }
      if (ok) acted++;
    }
  }
  if (r.phase === 'reveal' && r.revealStartedAt) {
    const elapsed = now - r.revealStartedAt;
    for (const p of bots) {
      const tier = curve?.byId?.[p.id];
      const picks: string[] = (botAi as any).planBotVotes(p, {
        round: r.round, elapsed, budget: Number(tier?.revealVotes ?? 0), perPerk: Number(tier?.revealVoteMaxPerk ?? 0), perks: VOTE_PERKS,
      }, rng);
      for (const perk of picks) if (castVote(r, p.id, perk, 1)) acted++;
    }
  }
  return acted;
}

// Prompt 5: Level 2 Immunity toggle (POST /:code/immunity/toggle).
rooms.post('/:code/immunity/toggle', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p || p.role !== 'player' || p.choice !== null) return false;
    p.level2ImmunityActive = !p.level2ImmunityActive;
    return true;
  })).state });
});

// Prompt 5: [Let It Hit] intercept (POST /:code/immunity/let-it-hit).
rooms.post('/:code/immunity/let-it-hit', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  const accept = Boolean(b['accept']);
  return c.json({ state: (await withRoom(code, id, (r) => {
    const p = r.players.get(id);
    if (!p || p.role !== 'player' || p.choice !== null) return false;
    if (!accept) { p.level2ImmunityActive = false; return true; }
    const prompt = p.letItHitPrompt;
    if (!prompt || prompt.expiresAt < Date.now()) return false;
    // Accepting the steal bracket: apply netGain as score delta and clear prompt.
    p.score = (p.score ?? 0) + prompt.netGain;
    p.level2ImmunityActive = false;
    p.letItHitPrompt = null;
    return true;
  })).state });
});

// Team Up against the Killer Bot (POST /:code/killer/join). One tap joins; no choosing anyone.
rooms.post('/:code/killer/join', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r, fx) => killerJoin(r, fx, id))).state });
});
export { Conflict };

// ---- Phase 1 / deterministic DB hint & Recall card helpers -------------------------------

export interface HydratedCardHintFields {
  shortHint: string;
  fillBlankPrompt: string;
  answerToken: string;
  trapNote: string | null;
  isFalseFriend: boolean;
}

export function buildFallbackCardHintFields(card: {
  wordKey?: string;
  word?: string;
  prompt?: string;
  meaning?: string;
  isFalseFriend?: boolean;
}): HydratedCardHintFields {
  const key = card.wordKey || card.word || card.prompt || '';
  const meaning = card.meaning?.trim();
  return {
    shortHint: meaning ? `Focus on the Japanese context for "${meaning}".` : 'Focus on the Japanese context.',
    fillBlankPrompt: meaning ? `Select the CJK term that means "${meaning}": ___` : 'Build the word from the tiles: ___',
    answerToken: key,
    trapNote: null,
    isFalseFriend: Boolean(card.isFalseFriend),
  };
}

export async function hydrateDeckHints<T extends Record<string, any>>(
  deck: T[],
): Promise<Array<T & HydratedCardHintFields>> {
  const keys = deck
    .map((c) => c.wordKey || c.word || c.prompt)
    .filter((k): k is string => typeof k === 'string' && k.length > 0);

  let hintsMap: Record<string, WordHint> = {};
  try {
    hintsMap = await getHintsBatch(keys);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.info(`[hints-dao] Batch deck hydration skipped, using fallbacks: ${msg}`);
  }

  return deck.map((card) => {
    const key = card.wordKey || card.word || card.prompt || '';
    const dbHint = key ? hintsMap[key] : undefined;
    if (dbHint) {
      return {
        ...card,
        shortHint: dbHint.short_hint,
        fillBlankPrompt: dbHint.fill_blank_prompt,
        answerToken: dbHint.answer_token,
        trapNote: dbHint.trap_note,
        isFalseFriend: dbHint.is_false_friend || Boolean(card.isFalseFriend),
      };
    }
    return {
      ...card,
      ...buildFallbackCardHintFields(card),
    };
  });
}

export function applyRecallPromptIfNeeded<T extends Record<string, any>>(
  card: T,
  cardIndex: number,
  recallIndices: number[] = [],
): T & { isRecall: boolean } {
  const onRecall = recallIndices.includes(cardIndex);
  if (!onRecall) {
    return { ...card, isRecall: false };
  }
  const fallbackPrompt =
    card.fillBlankPrompt ||
    (card.meaning ? `Select the CJK term that means "${card.meaning}": ___` : 'Build the word from the tiles: ___');
  return {
    ...card,
    isRecall: true,
    prompt: fallbackPrompt,
  };
}

export async function resolveRoomHintLifeline(card: {
  wordKey?: string;
  word?: string;
  prompt?: string;
  meaning?: string;
  shortHint?: string;
  isFalseFriend?: boolean;
  trapNote?: string | null;
}) {
  if (card.shortHint) {
    return {
      hint: card.shortHint,
      isFalseFriend: Boolean(card.isFalseFriend),
      trapNote: card.trapNote ?? null,
      source: 'db-cache' as const,
    };
  }
  const key = card.wordKey || card.word || card.prompt || '';
  return getDeterministicHintForWord(key, card.meaning);
}
