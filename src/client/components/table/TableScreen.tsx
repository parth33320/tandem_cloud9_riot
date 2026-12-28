import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Icon, REACTION_ICONS, REACTION_LABEL, type IconName, type ReactionKey } from "@/components/kit/icons";
import { KitButton, Sheet } from "@/components/kit/controls";
import { SettingsSheet } from "@/components/SettingsSheet";
import { useSettings } from "@/lib/settings";
import {
  SLOT_COOLDOWN_MS, TOTAL_ROUNDS, REVEAL_BEAT1_SECONDS,
  type Ink, type Player, type Reaction, type RoomState,
} from "@/lib/room";
import { HINT_COST, ITEM_COST, pointsFor, streakBonus, type HintKind } from "@/lib/hints";
import { PERK_INFO, VOTE_PERKS, FATE_PERKS, perkInfo } from "./perks";

type Hex = "HEAVY_CURSOR" | "INVERTED_CONTROLS" | null;
const LETTERS = ["A", "B", "C", "D"];
const HEX_HOLD_MS = 1500;
const HEX_SWAP_MS = 1500;

export type TableProps = {
  state: RoomState; meId: string; cardTop: ReactNode; ink: Ink;
  used: HintKind[]; gone: number[]; extra?: ReactNode;
  reactions: Reaction[];
  onChoose: (i: number) => void; onHint: (k: HintKind) => void; onBomb: (id: string) => void; onShield: () => void;
  onSpin: () => void; onFireBomb: (lanePct: number) => void; onMovePaddle: (pct: number) => void;
  onSubmitRecall: (w: string) => void; onHitBoss: () => void; onOverclockSpin: () => void; onToggleVow3: (a: boolean) => void;
  onVote: (perk: string, delta: 1 | -1) => void; onNext: () => void;
  onRevealAction: (patch: { lockOnTargetId?: string | null; teamUpId?: string | null }) => void;
  onUsePerk: () => void; onToggleVow2: (a: boolean) => void; onAssignFate: (perk: string) => void; onRespondLetItHit: (a: boolean) => void;
  onSendChat: (t: string) => void; onReact: (k: string) => void;
  /** Spectators watch: no answer rows, no abilities. */
  spectator?: boolean;
};

const useTick = (ms: number) => {
  const [n, setN] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return n;
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Who is on the table, best score first. */
function useRanked(state: RoomState) {
  return useMemo(() => state.players.filter((p) => p.role === "player").slice().sort((a, b) => b.score - a.score), [state.players]);
}

export function TableScreen(props: TableProps) {
  const { state, meId, spectator } = props;
  const posRef = useRef(state.paddlePositions?.[meId] ?? 50);
  const meP = state.players.find((p) => p.id === meId);
  const reveal = state.phase === "reveal";
  const ranked = useRanked(state);
  const { s, set } = useSettings();
  const [sheet, setSheet] = useState<null | "chat" | "react" | "full" | "bomb" | "lock" | "votes" | "fate" | "settings">(null);
  const close = useCallback(() => setSheet(null), []);
  const now = useTick(500);
  const left = state.deadline ? Math.max(0, Math.ceil((state.deadline - now) / 1000)) : 0;
  const total = state.total ?? TOTAL_ROUNDS;
  const [seen, setSeen] = useState(0);
  useEffect(() => { if (sheet === "chat") setSeen(state.chat.length); }, [sheet, state.chat.length]);
  const unread = Math.max(0, state.chat.length - seen);
  const hex: Hex = state.phase === "question" && meP?.choice === null && meP.cursorHex && now < meP.cursorHex.until ? meP.cursorHex.type : null;

  return (
    <div className="tbl-shell" data-testid="table-screen">
      <aside className="tbl-side tbl-side-l" aria-label="Table chat">
        <ChatBody chat={state.chat} onSend={props.onSendChat} disabled={!!state.daily} />
      </aside>

      <div className="tbl-col-main">
        <header className="tbl-bar">
          <div className="tbl-id">
            <b>{state.daily ? `Daily ${state.daily}` : state.code}</b>
            <span>{state.round}/{total}</span>
          </div>
          <TimerPlate left={left} reveal={reveal} reading={!!state.reading} />
          <div className="tbl-tools">
            {!state.daily && <span className="tbl-only-small"><KitButton testId="chat-btn" icon="chat" name="Chat" size={44} badge={unread > 0 ? unread : undefined} onClick={() => setSheet("chat")} /></span>}
            {!state.daily && <KitButton testId="react-btn" icon="react" name="Reactions" size={44} onClick={() => setSheet("react")} />}
            <KitButton testId="mute-btn" icon={s.muted ? "mute" : "sound"} name={s.muted ? "Sound off" : "Sound on"} size={44} on={!s.muted} onClick={() => set({ muted: !s.muted })} />
            <KitButton testId="settings-btn" icon="settings" name="Settings" size={44} onClick={() => setSheet("settings")} />
          </div>
        </header>

        <RankStrip state={state} meId={meId} ranked={ranked} onOpen={() => setSheet("full")} reveal={reveal} />

        <div className="tbl-main">
          <Card {...props} hex={hex} meP={meP} posRef={posRef} />
          {!spectator && meP && (reveal ? (
            <RevealPanel {...props} meP={meP} ranked={ranked} open={setSheet} />
          ) : (
            <Abilities {...props} meP={meP} open={setSheet} posRef={posRef} />
          ))}
          {spectator && <p className="tbl-small tbl-center">Watching. You will play next card.</p>}
        </div>
      </div>

      <aside className="tbl-side tbl-side-r" aria-label="Standings">
        <h3 className="tbl-h">Standings</h3>
        <StandList state={state} meId={meId} ranked={ranked} />
      </aside>

      <FloatingReactions reactions={props.reactions} />

      <Sheet open={sheet === "chat"} onClose={close} title="Chat" testId="chat-sheet">
        <ChatBody chat={state.chat} onSend={props.onSendChat} disabled={!!state.daily} />
      </Sheet>
      <Sheet open={sheet === "react"} onClose={close} title="Reactions" testId="react-sheet">
        <div className="tbl-react-grid">
          {REACTION_ICONS.map((k) => (
            <KitButton key={k} icon={k} name={REACTION_LABEL[k]} size={56} onClick={() => { props.onReact(k); close(); }} />
          ))}
        </div>
      </Sheet>
      <Sheet open={sheet === "full"} onClose={close} title="Standings" testId="full-list">
        <StandList state={state} meId={meId} ranked={ranked} />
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

function TimerPlate({ left, reveal, reading }: { left: number; reveal: boolean; reading: boolean }) {
  if (reveal) return <div className="tbl-timer" aria-label="Reveal"><Icon name="peek" size={22} /></div>;
  if (reading) return <div className="tbl-timer" aria-label="The host is reading"><Icon name="sound" size={22} /></div>;
  const low = left <= 5;
  return (
    <div className={`tbl-timer ${low ? "is-low" : ""}`} role="timer" aria-label={`${left} seconds left`} data-testid="timer">
      {low && <Icon name="stealtime" size={16} />}
      <b>{left}</b>
    </div>
  );
}

/** Top players plus me, one chip each. The whole strip opens the full list. */
function RankStrip({ state, meId, ranked, onOpen, reveal }: { state: RoomState; meId: string; ranked: Player[]; onOpen: () => void; reveal: boolean }) {
  if (reveal) return null; // the Reveal shows its own list
  const top = ranked.slice(0, 4);
  const me = ranked.find((p) => p.id === meId);
  const chips = me && !top.some((p) => p.id === me.id) ? [...top.slice(0, 3), me] : top;
  if (!chips.length) return null;
  return (
    <button type="button" className="tbl-strip" onClick={onOpen} aria-label="Open all standings" data-testid="rank-strip">
      {chips.map((p) => {
        const rank = ranked.indexOf(p) + 1;
        return (
          <span key={p.id} className={`tbl-chip ${p.id === meId ? "is-me" : ""} ${p.online === false ? "is-off" : ""}`}>
            <span className="tbl-chip-rank">{rank === 1 ? <Icon name="crown" size={14} /> : rank}</span>
            <span className="tbl-chip-name">{p.name}</span>
            <b>{p.scoreHidden && p.id !== meId ? "?" : p.score}</b>
            {p.choice !== null && state.phase === "question" && <Icon name="check" size={12} />}
            {p.shield && <Icon name="shield" size={12} />}
            {p.cursorHex && Date.now() < p.cursorHex.until && <Icon name="cursor" size={12} />}
          </span>
        );
      })}
    </button>
  );
}

function StandList({ state, meId, ranked, limit }: { state: RoomState; meId: string; ranked: Player[]; limit?: number }) {
  const hidden = ranked.some((p) => p.scoreHidden);
  const list = limit ? topPlusMe(ranked, meId, limit) : ranked;
  return (
    <ol className="tbl-stand" data-testid="standings">
      {list.map((p) => {
        const rank = ranked.indexOf(p) + 1;
        return (
          <li key={p.id} className={`tbl-stand-row ${p.id === meId ? "is-me" : ""} ${p.online === false ? "is-off" : ""}`}>
            <span className="tbl-chip-rank">{rank === 1 ? <Icon name="crown" size={16} /> : rank}</span>
            <span className="tbl-stand-name">{p.name}</span>
            {(p.streak ?? 0) >= 2 && <span className="tbl-streak"><Icon name="overclock" size={14} />{p.streak}</span>}
            {p.shield && <Icon name="shield" size={14} />}
            {(p.gain ?? 0) > 0 && <span className="tbl-gain">+{p.gain}</span>}
            <b>{hidden && p.id !== meId ? "?" : p.score}</b>
          </li>
        );
      })}
    </ol>
  );
}
function topPlusMe(ranked: Player[], meId: string, n: number) {
  const top = ranked.slice(0, n);
  const me = ranked.find((p) => p.id === meId);
  return me && !top.includes(me) ? [...top, me] : top;
}

/* ---------------- the card: word on top, thin line, four rows ---------------- */

function Card(props: TableProps & { hex: Hex; meP: Player | undefined; posRef: React.MutableRefObject<number> }) {
  const { state, meId, meP, ink, spectator, posRef } = props;
  const reveal = state.phase === "reveal";
  const cardRef = useRef<HTMLElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const serverPos = state.paddlePositions?.[meId] ?? 50;
  const sent = useRef({ t: 0, pct: serverPos });
  const moveRef = useRef(props.onMovePaddle);
  moveRef.current = props.onMovePaddle;
  const tier = state.bellCurve?.byId?.[meId];
  const ringPct = tier?.paddleWidthPct ?? 30;
  const live = state.phase === "question" && !state.reading;

  // The catch ring follows the finger or the mouse. It only ever moves sideways, along the thin line.
  useEffect(() => {
    if (!live) return;
    const on = (e: PointerEvent) => {
      const r = cardRef.current?.getBoundingClientRect();
      if (!r || r.width <= 0) return;
      const pct = clamp(((e.clientX - r.left) / r.width) * 100, 0, 100);
      posRef.current = pct;
      if (ringRef.current) ringRef.current.style.left = `${pct}%`;
      const t = Date.now(), rounded = Math.round(pct);
      if (t - sent.current.t >= 120 && Math.abs(rounded - sent.current.pct) >= 2) {
        sent.current = { t, pct: rounded };
        moveRef.current(rounded);
      }
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, [live]);

  // A tap and lift picks an answer. A drag (finger moved) only moves the ring and never picks.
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

  const active = (state.bombState?.active ?? []).slice(0, 3);
  const frame = useRaf(active.length > 0 && !reveal);

  return (
    <section
      ref={cardRef}
      className="tbl-card kit-panel"
      data-testid="card"
      onPointerDownCapture={(e) => { drag.current = { down: true, x: e.clientX, y: e.clientY, moved: false }; }}
      onClickCapture={(e) => { if (drag.current.moved) { drag.current.moved = false; e.stopPropagation(); e.preventDefault(); } }}
    >
      <div className="tbl-top" data-testid="card-top">
        {props.cardTop}
        {!reveal && !spectator && active.map((b) => {
          const spawnedAt = b.spawnedAt ?? frame - 500;
          const landAt = b.landAt ?? spawnedAt + 2400;
          const progress = clamp((frame - spawnedAt) / Math.max(400, landAt - spawnedAt), 0, 1);
          return (
            <span key={b.id} data-testid="falling-bomb" className="tbl-bomb" style={{ left: `${b.lanePct ?? 50}%`, top: `${progress * 100}%` }}>
              <Icon name="bomb" size={30} />
            </span>
          );
        })}
      </div>
      <div className="tbl-line" aria-hidden="true">
        {!reveal && !spectator && live && (
          <div ref={ringRef} data-testid="catch-ring" className="tbl-ring" style={{ left: `${posRef.current}%`, width: `${clamp(ringPct, 18, 46)}%` }} />
        )}
      </div>
      {ink && !reveal && <InkSplat ink={ink} />}
      <div className={`tbl-rows ${reveal ? "" : "is-q"}`} data-testid="answer-rows">
        {reveal ? <ResultRows state={state} meP={meP} /> : spectator ? <SpectatorPicks state={state} /> : <Answers {...props} drag={drag} />}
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
  const blobs = [[16, 28, 34], [42, 52, 40], [72, 26, 34], [86, 64, 30], [28, 78, 28], [58, 14, 24]] as const;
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
    <>
      {order.map((i) => {
        const opt = state.options[i] ?? "";
        const out = gone.includes(i) || disabledByServer.includes(i);
        const heavy = hex === "HEAVY_CURSOR";
        return (
          <div
            key={`${state.round}-${i}`}
            className="tbl-rowwrap"
            onPointerDown={() => {
              if (!heavy || mine !== null || out) return;
              setHold(i);
              holdTimer.current = setTimeout(() => { holdTimer.current = null; setHold(null); if (!props.drag.current.moved) onChoose(i); }, HEX_HOLD_MS);
            }}
            onPointerUp={cancelHold} onPointerLeave={cancelHold} onPointerCancel={cancelHold}
          >
            <KitButton
              variant="tag" letter={LETTERS[i]} name={`Answer ${LETTERS[i]}`} testId={`answer-row-${i}`}
              dataset={{ "choice-idx": i }}
              on={mine === i}
              disabled={out}
              reason={out ? "Removed" : undefined}
              onClick={() => { if (mine === null && !heavy) onChoose(i); }}
              overlay={hold === i ? <span className="kb-hold" aria-hidden="true" /> : undefined}
              badge={out ? <Icon name="eliminate" size={14} /> : mine === i ? <Icon name="check" size={14} /> : heavy && mine === null ? <Icon name="cursor" size={14} /> : undefined}
            >
              {opt}
            </KitButton>
          </div>
        );
      })}
    </>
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
        <KitButton icon="close" name="Undo" size={44} disabled={disabled || !picked.length} onClick={() => setPicked((p) => p.slice(0, -1))} />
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
  const rows = [state.correct, ...(mine !== null && mine !== state.correct ? [mine] : [])];
  return (
    <>
      {rows.map((i) => (
        <KitButton key={i} variant="tag" letter={LETTERS[i]} name={i === state.correct ? "Right answer" : "Your answer"} staticRow on={i === state.correct}
          badge={<Icon name={i === state.correct ? "check" : "close"} size={14} />} testId={i === state.correct ? "result-right" : "result-mine"}>
          {state.options[i] ?? ""}
        </KitButton>
      ))}
      {mine === null && <p className="tbl-small tbl-center">No answer this card</p>}
    </>
  );
}

/* ---------------- abilities (question) ---------------- */

function Abilities(props: TableProps & { meP: Player; open: (s: any) => void; posRef: React.MutableRefObject<number> }) {
  const { state, meP, used, onHint, open } = props;
  const answered = meP.choice !== null;
  const recall = !!state.recallAssembly?.enabled;
  const solo = !!state.daily;
  const others = state.players.filter((p) => p.role === "player" && p.id !== meP.id && p.online !== false);
  const tier = state.bellCurve?.byId?.[meP.id];
  const bombCost = tier ? Math.max(1, Math.round(ITEM_COST.bomb * (tier.shopPriceFactor ?? 1))) : ITEM_COST.bomb;
  const shieldCost = tier ? Math.max(1, Math.round(ITEM_COST.shield * (tier.shopPriceFactor ?? 1))) : ITEM_COST.shield;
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
  const bombReason = state.reading ? "After the clock starts" : thrown ? "One per card" : meP.score < bombCost && !(meP.inkBombCount && meP.inkBombCount > 0) ? `Needs ${bombCost} points` : !others.length ? "Needs another player" : !targets.length ? "Everyone answered" : undefined;
  const shieldReason = meP.shield ? "Shield is up" : meP.score < shieldCost ? `Needs ${shieldCost} points` : !others.length ? "Needs another player" : undefined;
  const spinReason = answered ? "Already answered" : card10 ? "Not on the final card" : overtime ? "Time is up" : spinCool ? "Wait a second" : undefined;
  const ocLocked = answered || !!meP.slotLockedCard || broken;
  const ocReason = answered ? "Already answered" : broken ? `Broken for ${meP.breakdownRoundsLeft} cards` : meP.slotLockedCard ? "Overheated" : undefined;
  const canDrop = !state.daily && !state.practice && !state.reading && !answered && ((meP.inkBombCount ?? 0) > 0 || (meP.score >= bombCost && (meP.bombRound ?? 0) !== state.round));
  const activePerk = meP.activePerk ?? null;
  const usable = activePerk === "DISARM" || activePerk === "MIND_PEEK" || activePerk === "SWAP";
  const isRecall = (state.recallIndices ?? []).includes((state.round ?? 0) - 1);
  const mindPeek = meP.mindPeekFlash && meP.mindPeekFlash.expiresAt > Date.now() ? meP.mindPeekFlash : null;
  const letItHit = meP.letItHitPrompt && meP.letItHitPrompt.expiresAt > Date.now() ? meP.letItHitPrompt : null;
  const boss = state.raidBoss?.active ? state.raidBoss : null;

  return (
    <div className="tbl-abil">
      <div className="kit-rail" role="toolbar" aria-label="Abilities" data-testid="ability-rail">
        {!solo && state.bellCurve && <KitButton testId="ability-spin" icon="spin" name="Spin" size={44} disabled={!!spinReason} reason={spinReason} onClick={props.onSpin} />}
        {!solo && <KitButton testId="ability-overclock" icon="overclock" name="Overclock" size={44} badge={`${heat}`} disabled={ocLocked} reason={ocReason} onClick={props.onOverclockSpin} />}
        <KitButton testId="ability-eliminate" icon="eliminate" name="Eliminate" size={44} badge={`-${HINT_COST.eliminate}`} on={used.includes("eliminate")} disabled={used.includes("eliminate") || !!hintReason} reason={used.includes("eliminate") ? "Already used" : hintReason} onClick={() => onHint("eliminate")} />
        <KitButton testId="ability-category" icon="category" name="Category" size={44} badge={`-${HINT_COST.category}`} on={used.includes("category")} disabled={used.includes("category") || !!hintReason} reason={used.includes("category") ? "Already used" : hintReason} onClick={() => onHint("category")} />
        <KitButton testId="ability-ai" icon="ai" name="AI Hint" size={44} badge={`-${HINT_COST.ai}`} on={used.includes("ai")} disabled={used.includes("ai") || !!hintReason} reason={used.includes("ai") ? "Already used" : hintReason} onClick={() => onHint("ai")} />
        {!solo && <KitButton testId="ability-bomb" icon="bomb" name="Bomb" size={44} badge={`-${bombCost}`} disabled={!!bombReason} reason={bombReason} onClick={() => open("bomb")} />}
        {!solo && <KitButton testId="ability-shield" icon="shield" name="Shield" size={44} badge={`-${shieldCost}`} on={!!meP.shield} disabled={!!shieldReason} reason={shieldReason} onClick={props.onShield} />}
      </div>

      <div className="tbl-status" data-testid="status-row">
        <span className="tbl-info" title="Points if right"><Icon name="check" size={14} />{worth}</span>
        {(meP.streak ?? 0) >= 1 && <span className="tbl-info"><Icon name="overclock" size={14} />{meP.streak}</span>}
        {tier && <span className="tbl-info"><Icon name="crown" size={14} />{String(tier.tier).replace(/_/g, " ").toLowerCase()}</span>}
        {typeof meP.roundMultiplier === "number" && meP.roundMultiplier > 1 && <span className="tbl-info">x{meP.roundMultiplier.toFixed(1)}</span>}
        {(meP.marginDebt ?? 0) > 0 && <span className="tbl-info"><Icon name="debt" size={14} />{meP.marginDebt}</span>}
        {(meP.cleanKnowledgeTotal ?? 0) > 0 && <span className="tbl-info"><Icon name="shield" size={14} />+{meP.cleanKnowledgeTotal}</span>}
        {(meP.nextCardOverclockBoost ?? 0) > 0 && <span className="tbl-info"><Icon name="overclock" size={14} />+{meP.nextCardOverclockBoost}</span>}
        {meP.activeVow?.honored && <span className="tbl-info">HOLD +{meP.activeVow.bonusPts}</span>}
        {mindPeek && <span className="tbl-info is-alert"><Icon name="peek" size={14} />{LETTERS[mindPeek.peekedChoice]}</span>}
        {activePerk && !solo && (
          <span className="tbl-perk"><Icon name={perkInfo(activePerk).icon} size={16} />{perkInfo(activePerk).name}
            {usable && <KitButton testId="use-perk" icon={perkInfo(activePerk).icon} name={`Use ${perkInfo(activePerk).name}`} size={44} onClick={props.onUsePerk} />}
          </span>
        )}
        {isRecall && !answered && <KitButton variant="plank" name="Double down" className="tbl-mini" on={!!meP.hasVow2Active} onClick={() => props.onToggleVow2(!meP.hasVow2Active)}>{meP.hasVow2Active ? "Vow on" : "Double down"}</KitButton>}
        {!solo && !ocLocked && <KitButton variant="plank" name="All in" className="tbl-mini" on={!!meP.hasVow3AllIn} onClick={() => props.onToggleVow3(!meP.hasVow3AllIn)}>{meP.hasVow3AllIn ? "All in on" : "All in"}</KitButton>}
        {canDrop && <KitButton testId="drop-bomb" icon="bomb" name="Drop bomb at ring" size={44} onClick={() => props.onFireBomb(Math.round(props.posRef.current))} />}
        {boss && (
          <span className="tbl-boss"><Icon name="boss" size={16} />
            <span className="tbl-hp"><i style={{ width: `${Math.max(0, boss.hp / boss.maxHp) * 100}%` }} /></span>
            <KitButton icon="teamup" name="Hit the boss" size={44} disabled={answered} reason="Already answered" onClick={props.onHitBoss} />
          </span>
        )}
        {letItHit && <KitButton variant="plank" name="Let it hit" className="tbl-mini" onClick={() => props.onRespondLetItHit(true)}>Let it hit +{letItHit.netGain}</KitButton>}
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
      <StandList state={state} meId={meId} ranked={ranked} limit={4} />
      {props.extra}
      <div className="tbl-actions">
        <KitButton testId="full-list-btn" icon="list" name="Full standings" size={44} onClick={() => open("full")} />
        {!solo && beat2 && <KitButton testId="votes-btn" icon="spin" name="Reveal votes" size={44} badge={voteLeft} onClick={() => open("votes")} />}
        {!solo && beat2 && <KitButton testId="lock-btn" icon="cursor" name={lockName ? `Lock on: ${lockName}` : "Lock on"} size={44} on={!!lock} onClick={() => open("lock")} />}
        {meP.fatePendingOwner && <KitButton testId="fate-btn" icon="peek" name="Seal fate" size={44} onClick={() => open("fate")} />}
      </div>
      <div className="tbl-next">
        {isCreator ? (
          <KitButton variant="seal" testId="next-card" icon="next" name="Next card" waiting={sent} onClick={() => { setSentFor(state.round); props.onNext(); }}>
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
    else if (p.online === false) reason = "Offline";
    else if (mode === "bomb" && p.choice !== null) reason = "Already answered";
    return { p, rank: i + 1, reason };
  });
  const hidden = ranked.some((p) => p.scoreHidden);
  return (
    <Sheet open={open} onClose={onClose} title={title} testId={`${mode}-sheet`}>
      <div className="tbl-targets">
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
          <KitButton variant="plank" name="Clear lock on" onClick={() => { onPick(""); }}>Clear</KitButton>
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
    <Sheet open={open} onClose={onClose} title="Vote for next card" testId="votes-sheet">
      <p className="tbl-small" data-testid="votes-left">{budget === 0 ? "Your rank has no votes" : `${leftAll} of ${budget} votes left`}</p>
      <div className="tbl-votes">
        {VOTE_PERKS.map((perk) => {
          const n = mine[perk] ?? 0;
          const info = PERK_INFO[perk]!;
          const tally = state.revealTally?.[perk] ?? 0;
          return (
            <div key={perk} className="tbl-vote-row" data-testid={`vote-${perk}`}>
              <Icon name={info.icon} size={22} />
              <span className="tbl-vote-name">{info.name}<small data-testid={`vote-text-${perk}`}>{n} of {cap}, {leftAll} left</small></span>
              <KitButton icon="close" name={`Remove a vote from ${info.name}`} size={44} disabled={n <= 0} reason="No votes here" onClick={() => onVote(perk, -1)} />
              <KitButton icon="check" name={`Add a vote to ${info.name}`} size={44} disabled={leftAll <= 0 || n >= cap} reason={leftAll <= 0 ? "No votes left" : "Most for this perk"} onClick={() => onVote(perk, 1)} />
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
          <KitButton key={perk} variant="plank" icon={perkInfo(perk).icon} name={perkInfo(perk).name} onClick={() => onPick(perk)}>{perkInfo(perk).name}</KitButton>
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
        <KitButton icon="next" name="Send" size={44} onClick={() => { if (msg.trim()) { onSend(msg.trim()); setMsg(""); } }} />
      </form>
    </div>
  );
}

function FloatingReactions({ reactions }: { reactions: Reaction[] }) {
  return (
    <div className="tbl-floats" aria-live="polite">
      {reactions.map((r, i) => (
        <motion.div key={r.id} initial={{ y: 0, opacity: 0, scale: 0.7 }} animate={{ y: -220, opacity: [0, 1, 1, 0], scale: 1 }} transition={{ duration: 2.4, ease: "easeOut" }}
          className="tbl-float" style={{ right: `${(i * 23) % 70}px` }}>
          <Icon name={(REACTION_ICONS as readonly string[]).includes(r.emoji) ? (r.emoji as ReactionKey) : "react"} size={34} />
          <span>{r.name}</span>
        </motion.div>
      ))}
    </div>
  );
}

/** Chat and reactions for the waiting room and the final screen. */
export function LobbyTools({ state, reactions, onSend, onReact }: { state: RoomState; reactions: Reaction[]; onSend: (t: string) => void; onReact: (k: string) => void }) {
  const [sheet, setSheet] = useState<null | "chat" | "react">(null);
  return (
    <>
      <div className="tbl-lobby">
        <KitButton testId="lobby-chat" icon="chat" name="Chat" size={44} badge={state.chat.length > 0 ? state.chat.length : undefined} onClick={() => setSheet("chat")} />
        <KitButton testId="lobby-react" icon="react" name="Reactions" size={44} onClick={() => setSheet("react")} />
      </div>
      <FloatingReactions reactions={reactions} />
      <Sheet open={sheet === "chat"} onClose={() => setSheet(null)} title="Chat" testId="chat-sheet"><ChatBody chat={state.chat} onSend={onSend} /></Sheet>
      <Sheet open={sheet === "react"} onClose={() => setSheet(null)} title="Reactions" testId="react-sheet">
        <div className="tbl-react-grid">
          {REACTION_ICONS.map((k) => <KitButton key={k} icon={k} name={REACTION_LABEL[k]} size={56} onClick={() => { onReact(k); setSheet(null); }} />)}
        </div>
      </Sheet>
    </>
  );
}