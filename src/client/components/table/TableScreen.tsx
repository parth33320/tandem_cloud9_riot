import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Icon, type IconName } from "@/components/kit/icons";
import { KitButton, KitTipAnchor, Sheet } from "@/components/kit/controls";
import { SettingsSheet } from "@/components/SettingsSheet";
import { useSettings } from "@/lib/settings";
import {
  SLOT_COOLDOWN_MS, TOTAL_ROUNDS, REVEAL_BEAT1_SECONDS,
  type Ink, type Player, type Reaction, type RoomState, type Fx,
} from "@/lib/room";
import { HINT_COST, ITEM_COST, pointsFor, streakBonus, type HintKind } from "@/lib/hints";
import { PERK_INFO, PERK_WHAT, VOTE_PERKS, FATE_PERKS, perkInfo } from "./perks";
import { playHeartbeat } from "@/utils/soundEffects.js";
import { HorrorLayer } from "@/components/horror/HorrorLayer";
import { EdgeBreaches, LanternHud, RailFace } from "@/components/horror/Breaches";
import type { HorrorEdge } from "@/lib/room";
import { useHorror, type Horror } from "@/components/horror/useHorror";
import { bombX, bombProgress, ringRadius, inRing, BOMB_PAD, RING_LINE_Y, RING_MAX_SPEED, RING_MAX_Y, MAGNET_PULL } from "../../../shared/bombs";
import { playBlock } from "@/utils/soundEffects.js";

type Hex = "HEAVY_CURSOR" | "INVERTED_CONTROLS" | null;
const LETTERS = ["A", "B", "C", "D"];
const HEX_HOLD_MS = 1500;
const HEX_SWAP_MS = 1500;

export type TableProps = {
  state: RoomState; meId: string; cardTop: ReactNode; ink: Ink;
  used: HintKind[]; gone: number[]; extra?: ReactNode;
  reactions: Reaction[]; fx: Fx[];
  onChoose: (i: number) => void; onHint: (k: HintKind) => void; onBomb: (id: string) => void; onShield: () => void;
  onSpin: () => void; onMoveRing: (x: number, y?: number, k?: number) => void; onHover: (choice: number | null) => void;
  onSubmitRecall: (w: string) => void; onJoinKiller: () => void; onOverclockSpin: () => void; onToggleVow3: (a: boolean) => void;
  onVote: (perk: string, delta: 1 | -1) => void; onNext: () => void;
  onRevealAction: (patch: { lockOnTargetId?: string | null; teamUpId?: string | null }) => void;
  onUsePerk: () => void; onToggleVow2: (a: boolean) => void; onAssignFate: (perk: string) => void; onRespondLetItHit: (a: boolean) => void;
  onSendChat: (t: string) => void; onReact: (k: string) => void;
  /** Horror Mode: tap a hole on an edge to strike it (slot = which hole on that edge). */
  onCheck?: (edge: HorrorEdge, slot?: number) => void;
  /** Horror Mode: the lantern is shining on this hole (free). */
  onLight?: (edge: HorrorEdge, slot: number) => void;
  /** Old two-hatch callers. */
  onPeek?: (side: "left" | "right" | null) => void;
  /** Spectators watch: no answer rows, no abilities. */
  spectator?: boolean;
};

const useTick = (ms: number) => {
  const [n, setN] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return n;
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** The drawn lane is inset 4% from each side so a bomb at the rail is never cut off. Bombs and the ring use the same mapping. */
const lane = (x: number) => `${4 + x * 92}%`;

/** A seed for the horror ambience: the same table and game always sound the same. */
const seedOf = (code: string, game: number) => [...`${code}-${game}`].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** Who is on the table, best score first. */
function useRanked(state: RoomState) {
  return useMemo(() => state.players.filter((p) => p.role === "player").slice().sort((a, b) => b.score - a.score), [state.players]);
}

export function TableScreen(props: TableProps) {
  const { state, meId, spectator } = props;
  const posRef = useRef(0.5);
  // Height of the ring on the card (1 = the thin line). Shared with the face in the rail, whose eyes follow the ring.
  const posYRef = useRef(RING_LINE_Y);
  // The lantern ring lives in a fixed layer above the edge breaches; the card moves it.
  const ringRef = useRef<HTMLDivElement | null>(null);
  const meP = state.players.find((p) => p.id === meId);
  const reveal = state.phase === "reveal";
  const ranked = useRanked(state);
  const { s, set } = useSettings();
  const h = useHorror(state, s.noFlash);
  const [sheet, setSheet] = useState<null | "chat" | "react" | "full" | "bomb" | "lock" | "votes" | "fate" | "settings">(null);
  const close = useCallback(() => setSheet(null), []);
  const now = useTick(500);
  const left = state.deadline ? Math.max(0, Math.ceil((state.deadline - now) / 1000)) : 0;
  const total = state.total ?? TOTAL_ROUNDS;
  const [seen, setSeen] = useState(0);
  useEffect(() => { if (sheet === "chat") setSeen(state.chat.length); }, [sheet, state.chat.length]);
  const unread = Math.max(0, state.chat.length - seen);
  const hunted = !!state.killer?.active && state.killer.huntedId === meId && state.phase === "question" && !state.reading;
  useEffect(() => {
    if (!hunted) return;
    playHeartbeat();
    const id = setInterval(playHeartbeat, 1100);
    return () => clearInterval(id);
  }, [hunted]);
  const hex: Hex = state.phase === "question" && meP?.choice === null && meP.cursorHex && now < meP.cursorHex.until ? meP.cursorHex.type : null;
  // Horror: on normal cards the lantern ring is there from the start (also while the host reads, and for watchers).
  const ringOn = ringShown(state, h, !!spectator);
  // Room darkness for the card backing and the answer mask (never the flicker: that stays on the room background).
  const shellStyle = h.on ? ({ "--hz-dim": String(h.veilOpacity), "--hz-mask": String(h.veilOpacity) } as React.CSSProperties) : undefined;

  return (
    <div className={`tbl-shell ${h.nightVision ? "hz-nv" : ""}`} data-testid="table-screen" data-night-vision={h.nightVision || undefined} data-blackout={h.blackout || undefined} style={shellStyle}>
      {h.on && <HorrorLayer h={h} muted={s.muted} seed={seedOf(state.code, state.daily ?? 1)} />}
      {/* Horror: the four edge breaches at the table's real edges (above the card, under the ring and the scare). */}
      {h.on && !reveal && !spectator && (
        <EdgeBreaches h={h} onLight={props.onLight}
          onCheck={(e, slot) => { if (props.onCheck) props.onCheck(e, slot); else if (e === "left" || e === "right") props.onPeek?.(e); }} />
      )}
      {/* One ring for the whole card: above the line it catches bombs, below it is the lantern spotlight. Taps pass through it. */}
      {ringOn && (
        <div ref={ringRef} data-testid="catch-ring" aria-hidden="true" className={`tbl-ring ${state.mine?.wide ? "is-wide" : ""}`} />
      )}
      <aside className="tbl-side tbl-side-l" aria-label="Table chat">
        <ChatBody chat={state.chat} onSend={props.onSendChat} disabled={!!state.daily} />
      </aside>

      <div className={`tbl-col-main ${hunted ? "is-hunted" : ""}`}>
        <header className="tbl-bar">
          {h.on && <LanternHud h={h} />}
          <div className="tbl-id">
            <b>{state.daily ? `Daily ${state.daily}` : state.code}</b>
            <span>{state.round}/{total}</span>
          </div>
          {(state.director?.bounty ?? 0) > 0 && (
            <span className="tbl-tag is-bounty" data-testid="bounty-badge" title={`Bounty on #1: +${state.director!.bounty} for a bomb or steal that lands on the leader`}>
              <Icon name="bomb" size={11} />BOUNTY ON #1
            </span>
          )}
          {(state.director?.knowledgeMult ?? 1) > 1 && (
            <span className="tbl-tag is-know" data-testid="knowledge-badge" title={`Knowledge card: a right answer pays ${state.director!.knowledgeMult}x`} aria-label={`Knowledge card: right answers pay ${state.director!.knowledgeMult} times`}>
              <Icon name="check" size={11} />{state.director!.knowledgeMult}x KNOWLEDGE
            </span>
          )}
          <TimerPlate left={left} reveal={reveal} reading={!!state.reading} flash={props.fx.some((f) => f.kind === "stealtime" && f.toId === meId)} />
          <div className="tbl-tools">
            {!state.daily && <span className="tbl-only-small"><KitButton testId="chat-btn" description={"Table chat"} icon="chat" name="Chat" size={44} badge={unread > 0 ? unread : undefined} onClick={() => setSheet("chat")} /></span>}
            <KitButton testId="mute-btn" description={"Turn all sound on or off"} icon={s.muted ? "mute" : "sound"} name={s.muted ? "Sound off" : "Sound on"} size={44} on={!s.muted} onClick={() => set({ muted: !s.muted })} />
            <KitButton testId="settings-btn" description={"Sound, voice, horror and your face"} icon="settings" name="Settings" size={44} onClick={() => setSheet("settings")} />
          </div>
        </header>

        {state.killer?.active && <KillerBanner killer={state.killer} meId={meId} players={state.players} calm={h.calm} />}
        <RankStrip state={state} meId={meId} ranked={ranked} onOpen={() => setSheet("full")} reveal={reveal} fx={props.fx} />

        <div className="tbl-main">
          <Card {...props} hex={hex} meP={meP} posRef={posRef} posYRef={posYRef} ringRef={ringRef} h={h} />
          {!spectator && meP && (reveal ? (
            <RevealPanel {...props} meP={meP} ranked={ranked} open={setSheet} />
          ) : (
            <Abilities {...props} meP={meP} open={setSheet} h={h} posRef={posRef} posYRef={posYRef} />
          ))}
          {spectator && <p className="tbl-small tbl-center">Watching. You will play next card.</p>}
        </div>
      </div>

      <aside className="tbl-side tbl-side-r" aria-label="Standings">
        <h3 className="tbl-h">Standings</h3>
        <StandList state={state} meId={meId} ranked={ranked} fx={props.fx} />
      </aside>

      <Sheet open={sheet === "chat"} onClose={close} title="Chat" testId="chat-sheet">
        <ChatBody chat={state.chat} onSend={props.onSendChat} disabled={!!state.daily} />
      </Sheet>
      <Sheet open={sheet === "full"} onClose={close} title="Standings" testId="full-list">
        <StandList state={state} meId={meId} ranked={ranked} fx={props.fx} />
      </Sheet>
      <SettingsSheet open={sheet === "settings"} onOpenChange={(o) => setSheet(o ? "settings" : null)} hideTrigger />
      {!spectator && meP && (
        <>
          <TargetSheet open={sheet === "bomb"} onClose={close} title="Throw a bomb at" {...props} meP={meP} ranked={ranked} mode="bomb" onPick={(id) => { props.onBomb(id); close(); }} />
          <TargetSheet open={sheet === "lock"} onClose={close} title="Lock on to" {...props} meP={meP} ranked={ranked} mode="lock" onPick={(id) => { props.onRevealAction({ lockOnTargetId: id || null }); close(); }} />
          <VotesSheet open={sheet === "votes"} onClose={close} state={state} meId={meId} onVote={props.onVote} />
          <FateSheet open={sheet === "fate"} onClose={close} onPick={(p) => { props.onAssignFate(p); close(); }} />
        </>
      )}
    </div>
  );
}

/** Is the lantern / catch ring on screen? Players: whenever the clock runs. Horror normal cards: also while the host
 * reads and for watchers, so everyone can peek at the answers in the dark. */
function ringShown(state: RoomState, h: Horror, spectator: boolean): boolean {
  if (state.phase !== "question") return false;
  const recall = (state.recallIndices ?? []).includes((state.round ?? 0) - 1);
  if (h.on && !recall) return true;
  return !spectator && !state.reading;
}

function TimerPlate({ left, reveal, reading, flash }: { left: number; reveal: boolean; reading: boolean; flash: boolean }) {
  if (reveal) return null;
  if (reading) return <div className="tbl-timer is-label" aria-label="The host is reading the word" title="The host is reading the word" data-testid="timer-reading"><Icon name="sound" size={16} /><small>READING</small></div>;
  const low = left <= 5;
  return (
    <div className={`tbl-timer ${low ? "is-low" : ""} ${flash ? "is-stolen" : ""}`} role="timer" aria-label={`${left} seconds left`} data-testid="timer">
      {low && <Icon name="stealtime" size={16} />}
      <b>{left}</b>
    </div>
  );
}

/**
 * The Killer Bot, in words: who it is hunting, what it is holding and how far Team Up has got. Slim (one line), so
 * nothing scrolls on a phone. When I am the one hunted it turns darker and pulses (not with reduce motion or No flash),
 * and when it locks onto somebody new the line announces it (a new key restarts the pulse).
 */
function KillerBanner({ killer, meId, players, calm }: { killer: NonNullable<RoomState["killer"]>; meId: string; players: Player[]; calm: boolean }) {
  const mine = killer.huntedId === meId;
  const name = mine ? "YOU" : (killer.huntedName ?? players.find((p) => p.id === killer.huntedId)?.name ?? "nobody");
  const joined = killer.helpers.includes(meId);
  return (
    <div key={killer.huntedId ?? "none"} className={`tbl-killer ${mine ? "is-me" : ""} ${calm ? "is-calm" : ""}`} role="status" aria-live="polite" data-testid="killer-banner" data-hunted={killer.huntedId ?? ""}>
      <Icon name="boss" size={14} />
      <span className="tbl-tag">BOSS</span>
      <span className="tbl-killer-text">Killer hunting <b className="tbl-killer-name">{name}</b></span>
      <span className="tbl-killer-meta" title="Points the Killer Bot holds">Pool {killer.pool}</span>
      <span className="tbl-killer-meta" title="Team Up helpers: three beat it" data-testid="killer-hits">{killer.hits}/{killer.need}</span>
      {!joined && !mine ? <span className="tbl-killer-cue">Tap Team Up</span> : joined ? <span className="tbl-killer-cue">You joined</span> : null}
    </div>
  );
}

/** The Game Director put a bounty on this player (the runaway #1). */
function bountyOn(state: RoomState, id: string): boolean {
  return (state.director?.bounty ?? 0) > 0 && state.director?.leaderId === id;
}

/** Top players plus me, one chip each. The whole strip opens the full list. */
function RankStrip({ state, meId, ranked, onOpen, reveal, fx }: { state: RoomState; meId: string; ranked: Player[]; onOpen: () => void; reveal: boolean; fx: Fx[] }) {
  if (reveal) return null; // the Reveal shows its own list
  const killer = state.killer?.active ? state.killer : null;
  const me = ranked.find((p) => p.id === meId);
  let chips: Player[];
  if (killer) {
    // With the bot around: the leader, the player it hunts, the bot itself just below them, and me.
    const want = new Set<string>([ranked[0]?.id ?? "", killer.huntedId ?? "", meId]);
    chips = ranked.filter((p) => want.has(p.id)).slice(0, 3);
  } else {
    const top = ranked.slice(0, 4);
    chips = me && !top.some((p) => p.id === me.id) ? [...top.slice(0, 3), me] : top;
  }
  if (!chips.length) return null;
  const nodes: React.ReactNode[] = [];
  let bossDone = !killer;
  const bossChip = killer ? (
    <span key="killer" data-testid="killer-chip" className="tbl-chip is-boss" title="Killer Bot: it hunts the player just above it" aria-label={`Killer Bot, holding ${killer.pool} points`}>
      <Icon name="boss" size={14} />
      <span className="tbl-tag">BOSS</span>
      <span className="tbl-chip-name">Killer</span>
      <b>{killer.pool}</b>
      <FxMarks fx={fx} id="killer" players={state.players} />
    </span>
  ) : null;
  for (const p of chips) {
    // the bot sits above everyone with a lower score than its own
    if (!bossDone && killer && p.score < killer.score) { nodes.push(bossChip); bossDone = true; }
    const rank = ranked.indexOf(p) + 1;
    const isHunted = !!killer && killer.huntedId === p.id;
    nodes.push(
      <span key={p.id} className={`tbl-chip ${p.id === meId ? "is-me" : ""} ${p.online === false ? "is-off" : ""} ${isHunted ? "is-hunted" : ""}`}>
        <span className="tbl-chip-rank">{rank === 1 ? <Icon name="crown" size={14} /> : rank}</span>
        <span className="tbl-chip-name">{p.name}</span>
        <b>{p.scoreHidden && p.id !== meId ? "?" : p.score}</b>
        {isHunted && <span className="tbl-hunt" title="Hunted by the Killer Bot"><Icon name="boss" size={12} /><span className="tbl-tag is-hunt">HUNTED</span></span>}
        {bountyOn(state, p.id) && <span className="tbl-bounty-mark" data-testid="bounty-tag" role="img" aria-label={`Bounty on this player: +${state.director!.bounty}`} title={`Bounty on #1: +${state.director!.bounty} for a bomb or steal that lands`}><Icon name="bomb" size={11} /></span>}
        {p.choice !== null && state.phase === "question" && <Icon name="check" size={12} />}
        {p.shield && <Icon name="shield" size={12} />}
        {p.cursorHex && Date.now() < p.cursorHex.until && <Icon name="cursor" size={12} />}
        {p.bombHitRound === state.round && <span className="tbl-splat" title="Hit by a bomb"><Icon name="bomb" size={11} /></span>}
        <FxMarks fx={fx} id={p.id} players={state.players} />
      </span>,
    );
  }
  if (!bossDone) nodes.push(bossChip);
  return (
    <button type="button" className="tbl-strip" onClick={onOpen} aria-label="Open all standings" data-testid="rank-strip">
      {nodes}
    </button>
  );
}

function StandList({ state, meId, ranked, limit, fx = [] }: { state: RoomState; meId: string; ranked: Player[]; limit?: number; fx?: Fx[] }) {
  const hidden = ranked.some((p) => p.scoreHidden);
  const list = limit ? topPlusMe(ranked, meId, limit) : ranked;
  const killer = state.killer?.active ? state.killer : null;
  // the Killer Bot ranks above everyone whose score is lower than its own
  const bossAt = killer ? (list.findIndex((p) => p.score < killer.score) === -1 ? list.length : list.findIndex((p) => p.score < killer.score)) : -1;
  const bossRow = killer ? (
    <li key="killer" className="tbl-stand-row is-boss" data-testid="killer-row">
      <span className="tbl-chip-rank"><Icon name="boss" size={16} /></span>
      <span className="tbl-stand-name">Killer Bot</span>
      <span className="tbl-tag">BOSS</span>
      <span className="tbl-small">hunting {killer.huntedName ?? "nobody"}</span>
      <b title="Points it holds">{killer.pool}</b>
    </li>
  ) : null;
  return (
    <ol className="tbl-stand" data-testid="standings">
      {list.flatMap((p, i) => {
        const rank = ranked.indexOf(p) + 1;
        const huntedRow = !!killer && killer.huntedId === p.id;
        const row = (
          <li key={p.id} className={`tbl-stand-row ${p.id === meId ? "is-me" : ""} ${p.online === false ? "is-off" : ""} ${huntedRow ? "is-hunted" : ""}`}>
            <span className="tbl-chip-rank">{rank === 1 ? <Icon name="crown" size={16} /> : rank}</span>
            <span className="tbl-stand-name">{p.name}</span>
            {huntedRow && <span className="tbl-tag is-hunt" title="Hunted by the Killer Bot"><Icon name="boss" size={11} />HUNTED</span>}
            {bountyOn(state, p.id) && <span className="tbl-tag is-bounty" title="Bounty on #1: a bomb or steal that lands pays this"><Icon name="bomb" size={11} />BOUNTY +{state.director!.bounty}</span>}
            {(p.streak ?? 0) >= 2 && <span className="tbl-streak"><Icon name="overclock" size={14} />{p.streak}</span>}
            {p.shield && <Icon name="shield" size={14} />}
            {(p.gain ?? 0) > 0 && <span className="tbl-gain">+{p.gain}</span>}
            <b>{hidden && p.id !== meId ? "?" : p.score}</b>
            {p.bombHitRound === state.round && <span className="tbl-splat" title="Hit by a bomb"><Icon name="bomb" size={12} /></span>}
            <FxMarks fx={fx} id={p.id} players={state.players} />
          </li>
        );
        return i === bossAt ? [bossRow, row] : [row];
      })}
      {killer && bossAt === list.length ? bossRow : null}
    </ol>
  );
}
function topPlusMe(ranked: Player[], meId: string, n: number) {
  const top = ranked.slice(0, n);
  const me = ranked.find((p) => p.id === meId);
  return me && !top.includes(me) ? [...top, me] : top;
}

/* ---------------- the card: word on top, thin line, four rows ---------------- */

function Card(props: TableProps & { hex: Hex; meP: Player | undefined; posRef: React.MutableRefObject<number>; posYRef: React.MutableRefObject<number>; ringRef: React.MutableRefObject<HTMLDivElement | null>; h: Horror }) {
  const { state, meId, meP, ink, spectator, posRef, posYRef, ringRef } = props;
  const { s: settings } = useSettings();
  const reveal = state.phase === "reveal";
  const cardRef = useRef<HTMLElement | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);
  // Bombs this screen has already seen the ring catch (they pop at once; the server confirms).
  const caughtRef = useRef(new Set<string>());
  const [caughtTick, setCaughtTick] = useState(0);
  const bombsRef = useRef(state.bombs ?? []);
  bombsRef.current = state.bombs ?? [];
  const magnetRef = useRef(!!state.mine?.magnet);
  magnetRef.current = !!state.mine?.magnet;
  // The ring moves in 2D: x across the card (0..1), y down it in heights of the area above the thin line
  // (0 = top, 1 = the line, more = over the answer rows, where it is the lantern spotlight).
  const rowsRef = useRef<HTMLDivElement | null>(null);
  const aimRef = useRef({ x: posRef.current, y: RING_LINE_Y });
  const sent = useRef({ t: 0, x: posRef.current, y: RING_LINE_Y });
  const moveRef = useRef(props.onMoveRing);
  moveRef.current = props.onMoveRing;
  const tier = state.bellCurve?.byId?.[meId];
  // Players who are behind get a bigger ring; Wide Catch makes it 1.6 times wider (the server uses the same numbers).
  const radius = ringRadius(tier?.paddleWidthPct ?? 30, !!state.mine?.wide);
  const radiusRef = useRef(radius);
  radiusRef.current = radius;
  const live = ringShown(state, props.h, !!spectator);
  // Only a seated player with the clock running tells the server where the ring is (watchers and the reading stay local).
  const reportRef = useRef(false);
  reportRef.current = !spectator && !state.reading;

  // The finger or mouse sets where the ring wants to be. The ring follows at most one card width per half second, in any direction.
  useEffect(() => {
    if (!live) return;
    // Card geometry, read once per frame: the lane is the top area inset 4% each side.
    const geo = () => {
      const card = cardRef.current?.getBoundingClientRect(), top = topRef.current?.getBoundingClientRect();
      if (!card || !top || top.width <= 0 || top.height <= 0) return null;
      const col = cardRef.current?.closest(".tbl-col-main")?.getBoundingClientRect() ?? card;
      const frameLeft = Math.max(0, col.left);
      const frameRight = Math.min(window.innerWidth, col.right);
      const frameTop = Math.max(0, col.top);
      const frameBottom = Math.min(window.innerHeight, col.bottom);
      const laneW = top.width * 0.92;
      return {
        card,
        top,
        laneW,
        k: top.height / laneW,
        minX: clamp(((frameLeft + 8 - top.left) / top.width - 0.04) / 0.92, -0.5, 0),
        maxX: clamp(((frameRight - 8 - top.left) / top.width - 0.04) / 0.92, 1, 1.5),
        minY: clamp((frameTop + 8 - top.top) / top.height, -3, 0),
        maxY: clamp((frameBottom - 8 - top.top) / top.height, (card.bottom - 8 - top.top) / top.height, 8),
      };
    };
    const on = (e: PointerEvent) => {
      const g = geo();
      if (!g) return;
      aimRef.current = {
        x: clamp(((e.clientX - g.top.left) / g.top.width - 0.04) / 0.92, g.minX, g.maxX),
        y: clamp((e.clientY - g.top.top) / g.top.height, g.minY, g.maxY),
      };
    };
    window.addEventListener("pointermove", on, { passive: true });
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      // The first frame time can be a little before the effect ran: never step backwards.
      const dt = clamp((now - last) / 1000, 0, 0.05);
      last = now;
      const g = geo();
      if (g) {
        // Move toward the aim at most RING_MAX_SPEED card widths per second, measured on screen.
        const dx = aimRef.current.x - posRef.current, dy = (aimRef.current.y - posYRef.current) * g.k;
        const dist = Math.hypot(dx, dy), step = RING_MAX_SPEED * dt;
        const f = dist > step && dist > 0 ? step / dist : 1;
        posRef.current = clamp(posRef.current + dx * f, g.minX, g.maxX);
        posYRef.current = clamp(posYRef.current + (dy / g.k) * f, g.minY, g.maxY);
        const px = g.top.left - g.card.left + g.top.width * 0.04 + posRef.current * g.laneW;
        const py = g.top.top - g.card.top + posYRef.current * g.top.height;
        const d = 2 * radiusRef.current * g.laneW;
        const el = ringRef.current;
        // The ring is in a fixed layer: place it in screen pixels.
        if (el) { el.style.left = `${g.card.left + px}px`; el.style.top = `${g.card.top + py}px`; el.style.width = `${d}px`; el.style.height = `${d}px`; }
        // Mid-air catch, at once: a bomb that enters the ring (with a little padding for the bomb icon) pops right away.
        const t0 = Date.now();
        const sx = clamp(posRef.current, 0, 1);
        const sy = clamp(posYRef.current, 0, RING_MAX_Y);
        for (const b of bombsRef.current) {
          if (caughtRef.current.has(b.id) || t0 < b.spawnedAt) continue;
          let bx = bombX(b, Math.min(t0, b.landAt));
          const by = bombProgress(b, t0);
          if (magnetRef.current && by > 0.6) bx += clamp(posRef.current - bx, -MAGNET_PULL, MAGNET_PULL) * ((by - 0.6) / 0.4);
          if (inRing(bx, by, { x: posRef.current, y: posYRef.current }, radiusRef.current + BOMB_PAD, g.k)) {
            caughtRef.current.add(b.id);
            setCaughtTick((n) => n + 1);
            playBlock();
            if (el) { el.classList.remove("is-catch"); void el.offsetWidth; el.classList.add("is-catch"); }
            // Flush the catch ring position to the server immediately (even if hovering steady without further pointer movement).
            sent.current = { t: t0, x: sx, y: sy };
            if (reportRef.current) moveRef.current(Math.round(sx * 1000) / 1000, Math.round(sy * 1000) / 1000, Math.round(g.k * 1000) / 1000);
          }
        }
        // The Horror spotlight and the Dark-Room mask read these.
        const cs = cardRef.current?.style;
        if (cs) { cs.setProperty("--ring-x", `${px}px`); cs.setProperty("--ring-y", `${py}px`); cs.setProperty("--ring-r", `${d / 2}px`); }
        // The same spot measured from the answer area, for the Dark-Room Recall mask.
        const rows = rowsRef.current?.getBoundingClientRect();
        if (cs && rows) { cs.setProperty("--ring-rx", `${px - (rows.left - g.card.left)}px`); cs.setProperty("--ring-ry", `${py - (rows.top - g.card.top)}px`); }
        const t = Date.now();
        const moved = Math.hypot(sx - sent.current.x, (sy - sent.current.y) * g.k);
        // While a bomb is falling the ring reports twice as often.
        const every = bombsRef.current.length ? 50 : 100;
        if (reportRef.current && t - sent.current.t >= every && moved >= 0.008) {
          sent.current = { t, x: sx, y: sy };
          moveRef.current(Math.round(sx * 1000) / 1000, Math.round(sy * 1000) / 1000, Math.round(g.k * 1000) / 1000);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener("pointermove", on); cancelAnimationFrame(raf); };
  }, [live, posRef, ringRef]);

  // A tap and lift picks an answer. A drag (finger moved) only moves the ring and never picks an answer.
  const drag = useRef({ down: false, x: 0, y: 0, moved: false });
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (d.down && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) d.moved = true;
    };
    const up = () => { drag.current.down = false; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, []);

  const bombs = state.bombs ?? [];
  const frame = useRaf(bombs.length > 0 && !reveal);

  const isRecall = (state.recallIndices ?? []).includes((state.round ?? 0) - 1);
  return (
    <section
      ref={cardRef}
      className={`tbl-card kit-panel ${isRecall ? "is-recall-card" : ""} ${reveal ? "is-reveal" : ""}`}
      data-testid="card"
      onPointerDownCapture={(e) => { if (reveal) return; drag.current = { down: true, x: e.clientX, y: e.clientY, moved: false }; }}
      onClickCapture={(e) => { if (!reveal && drag.current.moved) { drag.current.moved = false; e.stopPropagation(); e.preventDefault(); } }}
    >
      <div className="tbl-top" data-testid="card-top" ref={topRef}>
        {props.cardTop}
        {/* Bombs and the ring are in a front layer: above the word, stopping at the thin line, never over the answer rows. */}
        {!reveal && !spectator && bombs.filter((b) => caughtTick >= 0 && !caughtRef.current.has(b.id)).map((b) => {
          const prog = bombProgress(b, frame);
          let x = bombX(b, frame);
          // Bomb Magnet: in the last part of the fall the bomb bends toward the ring (the server applies the same small pull).
          if (state.mine?.magnet && prog > 0.6) x += clamp(posRef.current - x, -MAGNET_PULL, MAGNET_PULL) * ((prog - 0.6) / 0.4);
          return (
            <span key={b.id} data-testid="falling-bomb" data-bomb-id={b.id} data-returned={b.returned || undefined} data-hazard={b.hazard || undefined}
              className={`tbl-bomb ${b.hazard ? "is-hazard" : ""} ${b.returned ? "is-returned" : ""}`} style={{ left: lane(x), top: `${prog * 100}%` }}>
              <Icon name="bomb" size={30} />
              <small>{b.hazard ? "Overclock" : b.fromName}</small>
            </span>
          );
        })}
      </div>
      <div className={`tbl-line ${reveal ? "is-reveal" : ""}`} aria-hidden={!props.h.on || reveal || spectator || undefined}>
        {props.h.on && !reveal && !spectator && <RailFace h={props.h} avatar={settings.avatar} posRef={posRef} posYRef={posYRef} />}
      </div>
      <div ref={rowsRef} className={`tbl-rows ${reveal ? "" : "is-q"}`} data-testid="answer-rows">
        {reveal ? <ResultRows state={state} meP={meP} /> : spectator ? <SpectatorPicks state={state} /> : <Answers {...props} drag={drag} />}
        {/* Ink lands on the answers themselves (taps pass straight through, gone after 4 s) */}
        {ink && !reveal && <InkSplat ink={ink} />}
        {/* Horror normal cards: the English answers sit in the dark except inside the lantern ring (also for watchers).
            Never on Recall cards or in the Reveal. Taps pass straight through; the ink and my locked-in row sit above it. */}
        {props.h.darkRoom && !reveal && <div aria-hidden="true" data-testid="hz-darkroom" className="hz-darkroom" />}
      </div>
    </section>
  );
}

function useRaf(on: boolean) {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    let id = 0;
    const tick = () => { setT(Date.now()); id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on]);
  return t;
}

/** Ink stays 4 seconds, you can see it, and taps pass straight through. It never locks a button. */
function InkSplat({ ink }: { ink: NonNullable<Ink> }) {
  // [x %, y %, size % of the width]: three per answer band (12.5, 37.5, 62.5, 87.5 percent down), plus a few strays
  const blobs = [
    [18, 12, 22], [50, 14, 26], [80, 11, 20],
    [26, 38, 24], [60, 36, 28], [88, 40, 18],
    [14, 63, 20], [46, 62, 26], [76, 64, 24],
    [30, 88, 22], [62, 87, 26], [90, 86, 16],
    [38, 25, 12], [70, 50, 12], [22, 75, 12],
  ] as const;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="tbl-ink" aria-live="polite" data-testid="ink-splat">
      {blobs.map(([x, y, sz], i) => (
        <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.04, type: "spring", stiffness: 300, damping: 14 }}
          style={{ left: `${x}%`, top: `${y}%`, width: `${sz}%`, rotate: `${i * 47}deg` }} />
      ))}
      <span className="tbl-ink-by"><Icon name={ink.bounced ? "shield" : "bomb"} size={18} />{ink.by}</span>
    </motion.div>
  );
}

function SpectatorPicks({ state }: { state: RoomState }) {
  return (
    <>
      {state.players.filter((p) => p.role === "player").map((p) => (
        <KitButton key={p.id} variant="tag" name={p.name} letter={p.choice === null ? "" : LETTERS[p.choice]} staticRow>
          {p.name}{p.choice === null ? "" : `: ${state.options[p.choice] ?? ""}`}
        </KitButton>
      ))}
    </>
  );
}

/** Four full-width rows A to D. Recall cards swap them for word tiles in the same space. */
function Answers(props: TableProps & { hex: Hex; meP: Player | undefined; drag: React.MutableRefObject<{ moved: boolean }> }) {
  const { state, meP, hex, gone, onChoose } = props;
  const mine = meP?.choice ?? null;
  const disabledByServer = meP?.disabledChoices ?? [];
  const peekCounts = meP?.mindPeekCounts && (meP.mindPeekUntil ?? 0) > Date.now() ? meP.mindPeekCounts : null;
  const [swap, setSwap] = useState(0);
  const [hold, setHold] = useState<number | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelHold = () => { if (holdTimer.current) { clearTimeout(holdTimer.current); holdTimer.current = null; } setHold(null); };
  useEffect(() => cancelHold, []);
  useEffect(() => { cancelHold(); }, [state.round, mine, hex]);

  // Inverted controls reorder the four rows. They flip every 1.5 s so you must read before you tap.
  useEffect(() => {
    if (hex !== "INVERTED_CONTROLS" || mine !== null) { setSwap(0); return; }
    const id = setInterval(() => setSwap((n) => n + 1), HEX_SWAP_MS);
    return () => clearInterval(id);
  }, [hex, mine]);
  const order = hex === "INVERTED_CONTROLS" && swap % 2 === 0 ? [3, 2, 1, 0] : [0, 1, 2, 3];

  if (state.recallAssembly?.enabled) {
    return <RecallTiles assembly={state.recallAssembly} disabled={mine !== null} onSubmit={props.onSubmitRecall} />;
  }
  return (
    <div className="tbl-answers-unified" role="group" aria-label="Answer choices">
      {order.map((i) => {
        const opt = state.options[i] ?? "";
        const out = gone.includes(i) || disabledByServer.includes(i);
        const heavy = hex === "HEAVY_CURSOR";
        const isFirst = i === order[0];
        const isLast = i === order[order.length - 1];
        return (
          <div
            key={`${state.round}-${i}`}
            className={`${state.recallKind === "cjkChoice" ? `tbl-cjk-row ${state.view === "zh" ? "f-zh" : "f-ja"}` : ""} ${mine === i ? "is-mine" : ""} ${out ? "is-removed" : ""} ${!isFirst ? "has-divider" : ""} ${!isLast ? "not-last" : ""}`}
            onPointerDown={() => {
              if (!heavy || mine !== null || out) return;
              setHold(i);
              holdTimer.current = setTimeout(() => { holdTimer.current = null; setHold(null); if (!props.drag.current.moved) onChoose(i); }, HEX_HOLD_MS);
            }}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            onPointerDownCapture={() => { if (mine === null && !out) props.onHover(i); }}
          >
            <KitButton
              className={`${state.recallKind === "cjkChoice" ? `tbl-cjk-row ${state.view === "zh" ? "f-zh" : "f-ja"}` : ""} ${mine === i ? "is-mine" : ""} ${out ? "is-removed" : ""} ${!isFirst ? "has-divider" : ""} ${!isLast ? "not-last" : ""}`}
              variant="tag"
              letter={LETTERS[i]}
              name={`Answer ${LETTERS[i]}`}
              testId={`answer-row-${i}`}
              dataset={{ "choice-idx": i }}
              on={mine === i}
              disabled={out}
              reason={out ? "Removed" : undefined}
              onClick={() => { if (mine === null && !heavy) onChoose(i); }}
              overlay={hold === i ? <span className="kb-hold" aria-hidden="true" /> : undefined}
              badge={out ? <Icon name="eliminate" size={14} /> : mine === i ? <Icon name="check" size={14} /> : heavy && mine === null ? <Icon name="cursor" size={14} /> : undefined}
            >
              {opt}
              {peekCounts && (
                <span className="tbl-peek-count" data-testid={`peek-count-${i}`} title={`${peekCounts[i] ?? 0} rival(s) picked ${LETTERS[i]}`}>
                  <span className="tbl-peek-bar" style={{ width: `${Math.min(100, (peekCounts[i] ?? 0) * 25)}%` }} aria-hidden="true" />
                  {peekCounts[i] ?? 0}
                </span>
              )}
            </KitButton>
          </div>
        );
      })}
    </div>
  );
}

/** Recall: word tiles replace the answer rows. At most two rows of tiles. */
function RecallTiles({ assembly, disabled, onSubmit }: { assembly: { targetLength: number; tiles: string[] }; disabled: boolean; onSubmit: (w: string) => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  useEffect(() => setPicked([]), [assembly.tiles]);
  const cols = Math.max(1, Math.ceil(assembly.tiles.length / 2));
  const toggle = (idx: number) => {
    if (disabled) return;
    setPicked((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= assembly.targetLength) return prev;
      const next = [...prev, idx];
      if (next.length >= assembly.targetLength) onSubmit(next.map((i) => assembly.tiles[i] ?? "").join(""));
      return next;
    });
  };
  return (
    <div className="tbl-recall" data-testid="recall-tiles">
      <div className="tbl-slots" aria-live="polite">
        {Array.from({ length: assembly.targetLength }).map((_, i) => (
          <span key={i} className={`tbl-slot ${picked[i] !== undefined ? "is-full" : ""}`}>{picked[i] !== undefined ? assembly.tiles[picked[i]!] : ""}</span>
        ))}
        <KitButton icon="close" name="Undo" description="Take back the last tile" size={44} disabled={disabled || !picked.length} onClick={() => setPicked((p) => p.slice(0, -1))} />
      </div>
      <div className="tbl-tiles" style={{ gridTemplateColumns: `repeat(${cols}, minmax(44px, 1fr))` }}>
        {assembly.tiles.map((tile, idx) => (
          <KitButton key={`${idx}-${tile}`} variant="plank" name={`Tile ${tile}`} on={picked.includes(idx)} disabled={disabled} onClick={() => toggle(idx)}>{tile}</KitButton>
        ))}
      </div>
    </div>
  );
}

/** Reveal: only the right answer and my wrong pick, each with a mark and a word. */
function ResultRows({ state, meP }: { state: RoomState; meP: Player | undefined }) {
  const mine = meP?.choice ?? null;
  const hasValidCorrect = state.correct >= 0 && state.correct < state.options.length;
  const hasValidMine = mine !== null && mine >= 0 && mine < state.options.length;
  const assembled = state.recallAssembly?.enabled ? (meP?.assembledWord ?? null) : null;
  const rightForm = state.word?.form ?? "";
  const wrongAssembly = assembled !== null && rightForm !== "" && assembled !== rightForm;
  const rows = [
    ...(hasValidCorrect ? [state.correct] : []),
    ...(hasValidMine && mine !== state.correct ? [mine] : []),
  ];
  return (
    <>
      {rows.map((i) => (
        <KitButton key={i} variant="tag" letter={LETTERS[i]} name={i === state.correct ? "Right answer" : "Your answer"} staticRow on={i === state.correct}
          badge={<Icon name={i === state.correct ? "check" : "close"} size={14} />} testId={i === state.correct ? "result-right" : "result-mine"}>
          {state.options[i] ?? ""}
        </KitButton>
      ))}
      {wrongAssembly && (
        <KitButton key="assembled-mine" variant="tag" name="Your answer" staticRow
          badge={<Icon name="close" size={14} />} testId="result-mine">
          {assembled}
        </KitButton>
      )}
      {!hasValidMine && assembled === null && <p className="tbl-small tbl-center">No answer this card</p>}
    </>
  );
}

/* ---------------- abilities (question) ---------------- */

function Abilities(props: TableProps & { meP: Player; open: (s: any) => void; h: Horror; posRef: React.MutableRefObject<number>; posYRef: React.MutableRefObject<number> }) {
  const { s: settings } = useSettings();
  const { state, meP, used, onHint, open } = props;
  const now = useTick(500);
  const answered = meP.choice !== null;
  const recall = !!state.recallAssembly?.enabled;
  const solo = !!state.daily;
  // Bots are stored as offline but are always at the table.
  const others = state.players.filter((p) => p.role === "player" && p.id !== meP.id && (p.online !== false || p.isBot));
  const tier = state.bellCurve?.byId?.[meP.id];
  const bombCost = tier ? Math.max(1, Math.round(ITEM_COST.bomb * (tier.shopPriceFactor ?? 1))) : ITEM_COST.bomb;
  const shieldCost = tier ? Math.max(1, Math.round(ITEM_COST.shield * (tier.shopPriceFactor ?? 1) * (tier.shieldPriceMult ?? 1))) : ITEM_COST.shield;
  // While the bounty is on, a bomb at #1 is cheaper (the server charges this; it is shown so the button is honest).
  const dir = state.director;
  const leaderBombCost = dir && dir.bounty > 0 && dir.leaderId && dir.leaderId !== meP.id && dir.bombAtLeaderMult < 1
    ? Math.max(1, Math.round(ITEM_COST.bomb * (tier?.shopPriceFactor ?? 1) * dir.bombAtLeaderMult)) : null;
  const cheapestBomb = leaderBombCost !== null && others.some((p) => p.id === dir?.leaderId && p.choice === null) ? Math.min(bombCost, leaderBombCost) : bombCost;
  const total = state.total ?? TOTAL_ROUNDS;
  const card10 = state.round >= total;
  const overtime = !!state.deadline && Date.now() >= state.deadline;
  const spinCool = typeof meP.lastSpinAt === "number" && Date.now() - meP.lastSpinAt < SLOT_COOLDOWN_MS;
  const heat = meP.overclockHeat ?? 40;
  const broken = (meP.breakdownRoundsLeft ?? 0) > 0;
  const finalCard = card10;
  const worth = (pointsFor(used) + streakBonus((meP.streak ?? 0) + 1)) * (finalCard ? 2 : 1);

  const hintReason = answered ? "Already answered" : recall ? "Not on recall cards" : undefined;
  const thrown = meP.bombRound === state.round;
  const targets = others.filter((p) => p.choice === null);
  const bombReason = state.reading ? "After the clock starts" : thrown ? "One per card" : meP.score < cheapestBomb && !(meP.inkBombCount && meP.inkBombCount > 0) ? `Needs ${cheapestBomb} points` : !others.length ? "Needs another player" : !targets.length ? "Everyone answered" : undefined;
  const shieldReason = meP.shield ? "Shield is up" : meP.score < shieldCost ? `Needs ${shieldCost} points` : !others.length ? "Needs another player" : undefined;
  const spinReason = answered ? "Already answered" : card10 ? "Not on the final card" : overtime ? "Time is up" : spinCool ? "Wait a second" : undefined;
  const ocLocked = answered || !!meP.slotLockedCard || broken;
  const ocReason = answered ? "Already answered" : broken ? `Broken for ${meP.breakdownRoundsLeft} cards` : meP.slotLockedCard ? "Overheated (100% Heat)" : undefined;
  // Plain words, no emoji: HOT when the slot overheated, BRK (broken) with the cards left.
  const ocBadge = meP.slotLockedCard ? "100% HOT" : broken ? `${meP.breakdownRoundsLeft} BRK` : `${heat}%`;
  const activePerk = meP.activePerk ?? null;
  const plan = state.mine?.perkPlan ?? null;
  const usable = !!plan;
  const isRecall = (state.recallIndices ?? []).includes((state.round ?? 0) - 1);
  const mindPeek = meP.mindPeekFlash && meP.mindPeekFlash.expiresAt > Date.now() ? meP.mindPeekFlash : null;
  const parallelLeft = meP.parallelFutureUntil && meP.parallelFutureUntil > now ? Math.ceil((meP.parallelFutureUntil - now) / 1000) : 0;
  const bookmarkPerk = meP.bookmarkedPerk ?? null;
  const bookmarkLeft = meP.bookmarkRoundsLeft ?? 0;
  const letItHit = meP.letItHitPrompt && meP.letItHitPrompt.expiresAt > Date.now() ? meP.letItHitPrompt : null;
  const killer = state.killer?.active ? state.killer : null;
  const joined = !!killer?.helpers.includes(meP.id);

  return (
    <div className="tbl-abil">
      <div className="kit-rail" role="toolbar" aria-label="Abilities" data-testid="ability-rail">
        {!solo && state.bellCurve && <KitButton testId="ability-spin" description={"Spin the slot for a random perk (once every few seconds)"} icon="spin" name="Spin" size={44} disabled={!!spinReason} reason={spinReason} onClick={props.onSpin} />}
        {!solo && <KitButton testId="ability-overclock" description={"Spin fast for a perk; heat builds and can break your slot"} icon="overclock" name="Overclock" size={44} badge={ocBadge} disabled={ocLocked} reason={ocReason} onClick={props.onOverclockSpin} />}
        <KitButton testId="ability-eliminate" description={`Remove two wrong answers (-${HINT_COST.eliminate} points if right)`} icon="eliminate" name="Eliminate" size={44} badge={`-${HINT_COST.eliminate}`} on={used.includes("eliminate")} disabled={used.includes("eliminate") || !!hintReason} reason={used.includes("eliminate") ? "Already used" : hintReason} onClick={() => onHint("eliminate")} />
        <KitButton testId="ability-observe" description={`See how the word is written: its parts and strokes (-${HINT_COST.observe} if right)`} icon="observe" name="Observe" size={44} badge={`-${HINT_COST.observe}`} on={used.includes("observe")} disabled={used.includes("observe") || !!hintReason} reason={used.includes("observe") ? "Already used" : hintReason} onClick={() => onHint("observe")} />
        <KitButton testId="ability-ai" description={`A sentence with the meaning blanked out (-${HINT_COST.ai})`} icon="ai" name="Hint" size={44} badge={`-${HINT_COST.ai}`} on={used.includes("ai")} disabled={used.includes("ai") || !!hintReason} reason={used.includes("ai") ? "Already used" : hintReason} onClick={() => onHint("ai")} />
        {!solo && <KitButton testId="ability-bomb" description={leaderBombCost !== null ? `Throw an ink bomb at a rival (${bombCost} points, ${leaderBombCost} at #1 during the bounty)` : `Throw an ink bomb at a rival (${bombCost} points)`} icon="bomb" name="Bomb" size={44} badge={`-${bombCost}`} disabled={!!bombReason} reason={bombReason} onClick={() => open("bomb")} />}
        {!solo && <KitButton testId="ability-shield" description={`Block the next bomb aimed at you (${shieldCost} points)`} icon="shield" name="Shield" size={44} badge={`-${shieldCost}`} on={!!meP.shield} disabled={!!shieldReason} reason={shieldReason} onClick={props.onShield} />}
      </div>

      <div className="tbl-status" data-testid="status-row">
        <span className="tbl-info" title="Points if right"><Icon name="check" size={14} />{worth}</span>
        {(meP.streak ?? 0) >= 1 && <span className="tbl-info"><Icon name="overclock" size={14} />{meP.streak}</span>}
        {/* The tier only when it is not the usual "average" (a default chip says nothing). */}
        {tier && String(tier.tier).toLowerCase() !== "average" && <span className="tbl-info"><Icon name="crown" size={14} />{String(tier.tier).replace(/_/g, " ").toLowerCase()}</span>}
        {typeof meP.roundMultiplier === "number" && meP.roundMultiplier > 1 && <span className="tbl-info">x{meP.roundMultiplier.toFixed(1)}</span>}
        {(meP.marginDebt ?? 0) > 0 && <span className="tbl-info"><Icon name="debt" size={14} />{meP.marginDebt}</span>}
        {(meP.cleanKnowledgeTotal ?? 0) > 0 && <span className="tbl-info"><Icon name="shield" size={14} />+{meP.cleanKnowledgeTotal}</span>}
        {(meP.nextCardOverclockBoost ?? 0) > 0 && <span className="tbl-info"><Icon name="overclock" size={14} />+{meP.nextCardOverclockBoost}</span>}
        {meP.activeVow?.honored && <span className="tbl-info">HOLD +{meP.activeVow.bonusPts}</span>}
        {mindPeek && <span className="tbl-info is-alert"><Icon name="peek" size={14} />{LETTERS[mindPeek.peekedChoice]}</span>}
        {parallelLeft > 0 && <span className="tbl-info is-alert" data-testid="parallel-chip" title="Parallel future: a wrong tap or hit inside the window rewinds"><Icon name="peek" size={14} />Parallel future {parallelLeft}s</span>}
        {bookmarkPerk && bookmarkLeft > 0 && <span className="tbl-info" data-testid="bookmark-chip" title="Bookmarked perk refills on the next Question rounds"><Icon name={perkInfo(bookmarkPerk).icon} size={14} />Bookmark: {perkInfo(bookmarkPerk).name} ({bookmarkLeft})</span>}
        {state.mine?.shortBet && <span className="tbl-info" title="You have a short bet open"><Icon name="shortbet" size={14} /></span>}
        {state.mine?.wide && <span className="tbl-info" title="Wide catch: a bigger ring this card"><Icon name="wide" size={14} /></span>}
        {state.mine?.magnet && <span className="tbl-info" title="Bomb magnet: bombs bend toward your ring this card"><Icon name="magnet" size={14} /></span>}
        {state.fateChosen && <span className="tbl-info is-alert" title="You sealed a fate"><Icon name={perkInfo(state.fateChosen).icon} size={14} />Fate: {perkInfo(state.fateChosen).name}</span>}
        {!state.fateChosen && state.fateBroadcastMsg && <span className="tbl-info is-alert" title={state.fateBroadcastMsg}><Icon name="peek" size={14} />Fate sealed</span>}
        {activePerk && !solo && (
          <span className="tbl-perk" data-testid="perk-chip"><Icon name={perkInfo(activePerk).icon} size={16} />{perkInfo(activePerk).name}
            {plan?.target ? <span className="tbl-small" data-testid="perk-target"> to {plan.target.name}</span> : null}
            {plan && (
              <KitButton testId="use-perk" icon={perkInfo(activePerk).icon} name={`Use ${perkInfo(activePerk).name}`} description={PERK_WHAT[activePerk] ?? "Use the perk you won"} size={44}
                disabled={!plan.target} reason={plan.reason ?? "Nobody to use it on"} onClick={props.onUsePerk} />
            )}
          </span>
        )}
        {isRecall && !answered && <KitButton variant="plank" name="Double down" description="Vow to use no lifelines: +80 instead of +40 if right" className="tbl-mini" on={!!meP.hasVow2Active} onClick={() => props.onToggleVow2(!meP.hasVow2Active)}>{meP.hasVow2Active ? "Vow on" : "Double down"}</KitButton>}
        {!solo && !ocLocked && <KitButton variant="plank" name="All in" description="Bet on Overclock: survive it for +0.5x next card" className="tbl-mini" on={!!meP.hasVow3AllIn} onClick={() => props.onToggleVow3(!meP.hasVow3AllIn)}>{meP.hasVow3AllIn ? "All in on" : "All in"}</KitButton>}
        {killer && <TeamUp killer={killer} joined={joined} onJoin={props.onJoinKiller} />}
        {letItHit && <KitButton variant="plank" name="Let it hit" description="Take the steal and keep the points shown" className="tbl-mini" onClick={() => props.onRespondLetItHit(true)}>Let it hit +{letItHit.netGain}</KitButton>}
      </div>
    </div>
  );
}

/* ---------------- reveal ---------------- */
function RevealPanel(props: TableProps & { meP: Player; ranked: Player[]; open: (s: any) => void }) {
  const { state, meP, meId, ranked, open } = props;
  const now = useTick(500);
  const isCreator = state.creatorId === meId;
  const creator = state.players.find((p) => p.id === state.creatorId)?.name ?? "the host";
  const last = state.round >= (state.total ?? TOTAL_ROUNDS);
  const [sentFor, setSentFor] = useState(0);
  const sent = sentFor === state.round;
  const remaining = state.timedReveal && state.revealDeadline ? Math.max(0, Math.ceil((state.revealDeadline - now) / 1000)) : null;
  const elapsed = state.revealStartedAt ? Math.max(0, (now - state.revealStartedAt) / 1000) : 0;
  const beat2 = !state.timedReveal || elapsed >= REVEAL_BEAT1_SECONDS;
  const gain = meP.gain ?? 0, streak = meP.streak ?? 0;
  const myVotes = state.revealVotes ?? {};
  const voteLeft = Math.max(0, (state.bellCurve?.byId?.[meId]?.revealVotes ?? 0) - Object.values(myVotes).reduce((a, n) => a + n, 0));
  const lock = state.stickyLockOn?.[meId] ?? null;
  const lockName = lock ? state.players.find((p) => p.id === lock)?.name : null;
  const solo = !!state.daily;

  return (
    <div className="tbl-reveal-panel">
      <div className="tbl-result">
        {gain > 0 ? <b className="tbl-gain-big" data-testid="gain">+{gain}</b> : <span className="tbl-small"><Icon name="close" size={14} /> No points</span>}
        {streak >= 2 && <span className="tbl-info"><Icon name="overclock" size={14} />{streak}</span>}
      </div>
      <StandList state={state} meId={meId} ranked={ranked} limit={4} fx={props.fx} />
      {props.extra}
      <div className="tbl-actions">
        <KitButton testId="full-list-btn" icon="list" name="Full standings" description="Everyone's score and rank" size={44} onClick={() => open("full")} />
        {!solo && beat2 && <KitButton testId="votes-btn" description={"Vote on which perks show up in the next spin"} icon="spin" name="Reveal votes" size={44} badge={voteLeft} onClick={() => open("votes")} />}
        {state.killer?.active && <TeamUp killer={state.killer} joined={state.killer.helpers.includes(meId)} onJoin={props.onJoinKiller} />}
        {!solo && beat2 && <KitButton testId="lock-btn" description={"Choose who your perks and bombs go to"} icon="cursor" name={lockName ? `Lock on: ${lockName}` : "Lock on"} size={44} on={!!lock} onClick={() => open("lock")} />}
        {meP.fatePendingOwner && <KitButton testId="fate-btn" description={"Seal a perk as someone's fate for the next card"} icon="peek" name="Seal fate" size={44} onClick={() => open("fate")} />}
      </div>
      <div className="tbl-next">
        {isCreator ? (
          <KitButton variant="seal" testId="next-card" description={"Deal the next card"} icon="next" name="Next card" waiting={sent} onClick={() => { setSentFor(state.round); props.onNext(); }}>
            {last ? "Results" : "Next"}
          </KitButton>
        ) : (
          <KitButton variant="plank" name="Waiting for the host" waiting disabled reason={`Waiting for ${creator}`} testId="next-wait">{`Waiting for ${creator}`}</KitButton>
        )}
        {remaining !== null && <span className="tbl-small" aria-live="off">{remaining}s</span>}
      </div>
    </div>
  );
}

/* ---------------- sheets ---------------- */

type TargetRow = { p: Player; rank: number; reason?: string | undefined };
function TargetSheet({ open, onClose, title, state, meP, ranked, mode, onPick }: TableProps & { open: boolean; onClose: () => void; title: string; meP: Player; ranked: Player[]; mode: "bomb" | "lock"; onPick: (id: string) => void }) {
  const rows: TargetRow[] = ranked.map((p, i) => {
    let reason: string | undefined;
    if (p.id === meP.id) reason = "That is you";
    else if (p.online === false && !p.isBot) reason = "Offline";
    else if (mode === "bomb" && p.choice !== null) reason = "Already answered";
    return { p, rank: i + 1, reason };
  });
  const hidden = ranked.some((p) => p.scoreHidden);
  return (
    <Sheet open={open} onClose={onClose} title={title} testId={`${mode}-sheet`}>
      <div className="tbl-targets">
        {mode === "bomb" && (
          <KitButton variant="plank" icon="bomb" name="Default target" description="The best ranked player who can be hit" testId="target-default" disabled={!state.mine?.defaultTarget} reason="Nobody can be hit" onClick={() => onPick("")}>
            {state.mine?.defaultTarget ? `Default: ${state.mine.defaultTarget.name}` : "Default: nobody"}
          </KitButton>
        )}
        {rows.map(({ p, rank, reason }) => (
          <KitButton key={p.id} variant="tag" letter={String(rank)} name={p.name} testId={`target-${p.id}`}
            disabled={!!reason} reason={reason} on={mode === "lock" && state.stickyLockOn?.[meP.id] === p.id}
            badge={p.shield ? <Icon name="shield" size={14} /> : undefined}
            onClick={() => onPick(p.id)}>
            {p.name} <b>{hidden && p.id !== meP.id ? "?" : p.score}</b>
            {reason && <span className="tbl-reason"> {reason}</span>}
          </KitButton>
        ))}
        {mode === "lock" && state.stickyLockOn?.[meP.id] && (
          <KitButton variant="plank" name="Clear lock on" description="Go back to the default target" onClick={() => { onPick(""); }}>Clear</KitButton>
        )}
      </div>
    </Sheet>
  );
}

function VotesSheet({ open, onClose, state, meId, onVote }: { open: boolean; onClose: () => void; state: RoomState; meId: string; onVote: (perk: string, delta: 1 | -1) => void }) {
  const tier = state.bellCurve?.byId?.[meId];
  const budget = tier?.revealVotes ?? 0, cap = tier?.revealVoteMaxPerk ?? 0;
  const mine = state.revealVotes ?? {};
  const used = Object.values(mine).reduce((a, n) => a + n, 0);
  const leftAll = Math.max(0, budget - used);
  return (
    <Sheet open={open} onClose={onClose} title={`Vote for next card's perks (${VOTE_PERKS.length})`} testId="votes-sheet">
      <p className="tbl-small" data-testid="votes-what">Votes make a perk more likely in the next card's slot spin.</p>
      <p className="tbl-small" data-testid="votes-left">{budget === 0 ? "Your rank has no votes" : `${leftAll} of ${budget} votes left`}</p>
      <div className="tbl-votes">
        {VOTE_PERKS.map((perk) => {
          const n = mine[perk] ?? 0;
          const info = PERK_INFO[perk]!;
          const tally = state.revealTally?.[perk] ?? 0;
          return (
            <div key={perk} className="tbl-vote-row" data-testid={`vote-${perk}`}>
              <KitTipAnchor className="tbl-vote-info" text={PERK_WHAT[perk] ? `${info.name}: ${PERK_WHAT[perk]}` : info.name}>
                <Icon name={info.icon} size={22} />
                <span className="tbl-vote-name">{info.name}<small data-testid={`vote-text-${perk}`}>{n} of {cap}, {leftAll} left</small></span>
              </KitTipAnchor>
              <KitButton icon="close" name={`Remove a vote from ${info.name}`} description={PERK_WHAT[perk]} size={44} disabled={n <= 0} reason="No votes here" onClick={() => onVote(perk, -1)} />
              <KitButton icon="check" name={`Add a vote to ${info.name}`} description={PERK_WHAT[perk]} size={44} disabled={leftAll <= 0 || n >= cap} reason={leftAll <= 0 ? "No votes left" : "Most for this perk"} onClick={() => onVote(perk, 1)} />
              {tally > 0 && <span className="tbl-tally" title="Votes from the table"><Icon name="teamup" size={14} />{tally}</span>}
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

function FateSheet({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (perk: string) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Seal everyone's fate" testId="fate-sheet">
      <div className="tbl-targets">
        {FATE_PERKS.map((perk) => (
          <KitButton key={perk} variant="plank" icon={perkInfo(perk).icon} name={perkInfo(perk).name} description={PERK_WHAT[perk]} onClick={() => onPick(perk)}>{perkInfo(perk).name}</KitButton>
        ))}
      </div>
    </Sheet>
  );
}

function ChatBody({ chat, onSend, disabled }: { chat: RoomState["chat"]; onSend: (t: string) => void; disabled?: boolean }) {
  const [msg, setMsg] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [chat.length]);
  if (disabled) return <p className="tbl-small">Daily is a solo game.</p>;
  return (
    <div className="tbl-chat">
      <div className="tbl-chat-log" data-testid="chat-log">
        {chat.length === 0 && <p className="tbl-small">Say hi to the table.</p>}
        {chat.map((c) => <p key={c.id}><b>{c.name}</b>{c.channel === "spectators" && <small> (watching)</small>} {c.text}</p>)}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (msg.trim()) { onSend(msg.trim()); setMsg(""); } }} className="tbl-chat-form">
        <input value={msg} maxLength={300} onChange={(e) => setMsg(e.target.value)} placeholder="Message" aria-label="Message" data-testid="chat-input" />
        <KitButton icon="next" name="Send" description="Send your message to the table" size={44} onClick={() => { if (msg.trim()) { onSend(msg.trim()); setMsg(""); } }} />
      </form>
    </div>
  );
}

/** Chat for the waiting room and the final screen. (reactions and onReact are kept for callers; reactions are gone.) */
export function LobbyTools({ state, onSend }: { state: RoomState; reactions?: Reaction[]; onSend: (t: string) => void; onReact?: (k: string) => void }) {
  const [sheet, setSheet] = useState<null | "chat">(null);
  return (
    <>
      <div className="tbl-lobby">
        <KitButton testId="lobby-chat" icon="chat" name="Chat" description="Table chat" size={44} badge={state.chat.length > 0 ? state.chat.length : undefined} onClick={() => setSheet("chat")} />
      </div>
      <Sheet open={sheet === "chat"} onClose={() => setSheet(null)} title="Chat" testId="chat-sheet"><ChatBody chat={state.chat} onSend={onSend} /></Sheet>
    </>
  );
}
/** What a perk or bomb just did, drawn on the affected player's name with who did it. Gone after two seconds. */
const FX_ICON: Record<string, IconName> = {
  stealpts: "stealpts", stealtime: "stealtime", cursor: "cursor", link: "link", disarm: "disarm", swap: "swap",
  "bomb-hit": "bomb", "bomb-catch": "bomb", "shield-crack": "shield", "shield-up": "shield",
  bounty: "stealpts", guard: "shield", "guard-block": "shield", "boss-take": "boss", "boss-join": "teamup", "boss-pay": "stealpts", "boss-defeat": "boss", "boss-leave": "boss",
};
function FxMarks({ fx, id, players }: { fx: Fx[]; id: string; players: Player[] }) {
  const mine = fx.filter((f) => f.toId === id || f.fromId === id);
  if (!mine.length) return null;
  const nameOf = (pid: string | null) => players.find((p) => p.id === pid)?.name.slice(0, 7) ?? "";
  return (
    <>
      {mine.map((f) => {
        const to = f.toId === id;
        const self = f.fromId === f.toId;
        return (
          <span key={f.id} data-testid={`fx-${f.kind}`} className={`tbl-fx tbl-fx-${f.kind} ${to ? "is-to" : "is-from"}`} aria-hidden="true">
            <Icon name={FX_ICON[f.kind] ?? "spin"} size={14} />
            {f.amount ? <small>{to ? "-" : "+"}{f.amount}</small> : null}
            {to && !self && f.fromId ? <small>{nameOf(f.fromId)}</small> : null}
          </span>
        );
      })}
    </>
  );
}

/** The one Team Up button. It exists only while the Killer Bot is at the table. One tap joins; three helpers defeat it. */
function TeamUp({ killer, joined, onJoin }: { killer: NonNullable<RoomState["killer"]>; joined: boolean; onJoin: () => void }) {
  return (
    <KitButton testId="team-up" icon="teamup" name="Team up against the Killer Bot" description="Three helpers beat it and share what it took" size={44} badge={`${killer.hits}/${killer.need}`}
      on={joined} disabled={joined} reason="You are on the team" onClick={onJoin} />
  );
}
