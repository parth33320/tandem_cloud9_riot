import "@fontsource/manrope/400.css";
import "@fontsource/manrope/600.css";
import "../styles.css";
import { createRoot } from "react-dom/client";
import { useState } from "react";
import { SettingsProvider } from "../lib/settings";
import { KitDefs } from "../components/kit/controls";
import { TableScreen } from "../components/table/TableScreen";
import { CardTop } from "../components/table/CardTop";
import { WORDS } from "../lib/words";
import type { RoomState, Player } from "../lib/room";

/**
 * TESTS ONLY. Renders the real table screen from fixed state so Playwright can check UI states
 * that a normal two-player game reaches only rarely (Recall, perks, reveal beats, ink, targets).
 * It is not part of the app build (vite builds index.html only) and sends nothing to any server.
 * Game rules are tested against the real server in tests/e2e/stage1.real.spec.ts and tests/*.test.mjs.
 * Calls made by the screen are recorded in window.__calls.
 *
 * Query: s = scene, h = 1 for the horror skin, rs = seconds since the Reveal began.
 * Horror: oil = lantern percent, edges = four breach widths "left,right,top,bottom" (default 1,1,0,0),
 * threat = the edge the monster is at (or 1 = left), slot = which hole on that edge. window.__hz({ ... }) changes this player's horror view live.
 */
const q = new URLSearchParams(location.search);
const scene = q.get("s") ?? "normal";
const horror = q.get("h") === "1";
/** spectator=1 (or spec=1): watch the table (SpectatorPicks). reading=1: the host is reading (clock not started). creator=0: Bob is the host. */
const spectator = q.get("spectator") === "1" || q.get("spec") === "1";
const reading = q.get("reading") === "1";
const recallScene = scene === "recall" || scene === "recall-choice" || scene === "recall-cjk";
const revealAge = Number(q.get("rs") ?? 8);
const now = Date.now();
function fxFor(s: string) {
  const base = { at: Date.now() };
  if (s === "fx-steal") return [{ id: "1", kind: "stealpts", fromId: "me", toId: "p2", amount: 12, ...base }];
  if (s === "fx-hit") return [{ id: "2", kind: "bomb-hit", fromId: "p2", toId: "me", ...base }];
  if (s === "fx-time") return [{ id: "3", kind: "stealtime", fromId: "p2", toId: "me", ...base }];
  return [];
}
const calls: unknown[][] = [];
(window as unknown as { __calls: unknown[][] }).__calls = calls;
const rec = (name: string) => (...a: unknown[]) => { calls.push([name, ...a]); };

const mk = (id: string, name: string, score: number, extra: Partial<Player> = {}): Player => ({ id, name, role: "player", score, choice: null, online: true, ...extra } as Player);
const tierInfo = (id: string) => ({ id, score: 120, zScore: 0, ratio: 1, intraMod: 1, tier: "average", maxTierMultiplier: 1, shopPriceFactor: 1, stealWeight: 0.05, underdogInterest: 0, revealVotes: 3, revealVoteMaxPerk: 3, bombFallSec: 2.4, paddleWidthPct: 30 });

const me: Record<string, Partial<Player>> = {
  "perk-disarm": { activePerk: "DISARM" },
  "perk-none": { activePerk: "DISARM" },
  "perk-peek-plan": { activePerk: "MIND_PEEK" },
  "perk-peek": { activePerk: null, mindPeekFlash: { targetId: "p2", peekedChoice: 2, expiresAt: now + 2000 } },
  "perk-bodydouble": { activePerk: "BODY_DOUBLE" },
  "perk-luckybreak": { activePerk: "LUCKY_BREAK" },
  vow: { activeVow: { category: "OFFENSIVE", rule: "NO_LIFELINE", bonusPts: 155, honored: true, targetRound: 3 } },
  inverted: { cursorHex: { type: "INVERTED_CONTROLS", until: now + 60000 } },
  heavy: { cursorHex: { type: "HEAVY_CURSOR", until: now + 60000 } },
  hint: { hints: ["ai"] },
  "hint-active": { hints: ["ai"] },
  observe: { hints: ["observe"] },
  chosen: { choice: 1 },
  "dir-en": { dir: "en" },
  "reveal-horror": { choice: 1, gain: 0, streak: 0, fatePendingOwner: true },
  "reveal-timeout": { choice: -1 },
};
const players: Player[] = [
  mk("me", "Alice", scene === "bomb" ? 150 : 120, me[scene] ?? {}),
  mk("p2", "Bob", 300, { choice: scene === "bomb" ? 1 : null }),
  mk("p3", "Kitsune", 90, { online: scene !== "bomb" }),
  mk("p4", "Tanuki", 40), mk("p5", "Neko", 30), mk("p6", "Shiba", 10),
];
const byId: Record<string, ReturnType<typeof tierInfo>> = {};
for (const p of players) byId[p.id] = tierInfo(p.id);
const reveal = scene.startsWith("reveal");
const zeroOilBombs = scene === "bombs-zero-oil";
const state = {
  code: "TEST1", phase: reveal ? "reveal" : "question", round: recallScene ? 4 : scene === "hint-active" ? 10 : 3, total: 10, reading,
  options: scene === "recall-cjk" ? ["盆栽", "手紙", "大家", "汽車"] : ["guidance/tour or invitation", "casting a ballot / voting", "immediate household family", "bonsai / potted dwarf tree"],
  correct: reveal ? 2 : -1, deadline: reading ? 0 : now + 17000, readUntil: reading ? now + 60000 : 0, players, chat: [], word: (scene === "dir-en" && !q.get("w") ? WORDS.find((w) => w.zhForm !== w.form) : WORDS[Number(q.get("w") ?? 4)])!,
  creatorId: q.get("creator") === "0" ? "p2" : "me", view: (q.get("view") === "zh" ? "zh" : "ja"),
  horrorBlackoutUntil: scene === "blackout" ? now + 600000 : 0,
  bellCurve: { mean: 100, stdDev: 50, spread: 300, spreadFactor: 1, byId },
  recallIndices: recallScene ? [3] : [],
  recallKind: scene === "recall" ? "assembly" : scene === "recall-choice" ? "choice" : scene === "recall-cjk" ? "cjkChoice" : null,
  recallAssembly: scene === "recall" ? { enabled: true, targetLength: 3, tiles: ["盆", "栽", "手", "紙", "大", "家", "水", "火", "木", "土"] } : null,
  fillBlankPrompt: scene === "recall" || scene === "recall-choice" ? "Fill in: ___ means bonsai"
    : scene === "recall-cjk" ? "The old man trimmed his _____ every morning on the balcony."
    : scene === "hint-active" ? "She kept every _____ from her pen pal inside a wooden box." : null,
  revealVotes: { MICRO_STEAL: 1 }, revealTally: { SWAP: 2 }, stickyLockOn: {},
  revealStartedAt: now - revealAge * 1000, timedReveal: true, revealDeadline: now - revealAge * 1000 + 15000,
  // Game Director: "bounty" puts the bounty on Bob (#1); "knowledge" is a 2x knowledge card.
  director: scene === "bounty" ? { mode: "anti_macro", leaderId: "p2", bounty: 60, knowledgeMult: 1, bombAtLeaderMult: 0.8 } : scene === "knowledge" ? { mode: "anti_aggro", leaderId: "p2", bounty: 0, knowledgeMult: 2, bombAtLeaderMult: 1 } : null,
  killer: scene.includes("boss") || scene === "reveal-horror" ? { active: true, score: 35, pool: 14, huntedId: scene === "boss-hunted" ? "me" : "p4", huntedName: scene === "boss-hunted" ? "Alice" : "Tanuki", helpers: scene === "boss-joined" ? ["me", "p2"] : ["p2"], hits: scene === "boss-joined" ? 2 : 1, need: 3, spawnRound: 3, gone: null } : null,
  horrorMode: horror,
  lanternPct: Number(q.get("oil") ?? 100),
  mugshotState: q.get("threat") ? { side: q.get("threat"), active: true, caught: false } : null,
  mine: {
    wide: scene === "wide", magnet: false, shortBet: scene === "shortbet", defaultTarget: { id: "p2", name: "Bob" },
    perkPlan: scene === "perk-disarm" ? { perk: "DISARM", target: { id: "p2", name: "Bob" } }
      : scene === "perk-none" ? { perk: "DISARM", target: null, reason: "Nobody holds a shield or a bomb" }
      : scene === "perk-peek-plan" ? { perk: "MIND_PEEK", target: { id: "p2", name: "Bob" } } : null,
    hz: horror ? {
      edges: (() => { const [l, r, t, b] = (q.get("edges") ?? "1,1,0,0").split(",").map(Number); return { left: l ?? 1, right: r ?? 1, top: t ?? 0, bottom: b ?? 0 }; })(),
      threat: !!q.get("threat"),
      threatEdge: q.get("threat") ? (["left", "right", "top", "bottom"].includes(q.get("threat")!) ? q.get("threat") : "left") : null,
      threatSlot: q.get("threat") ? Number(q.get("slot") ?? 0) : null, graceLeftMs: null, scurriedAt: 0,
      threatAgeMs: 0, lingerMs: 8000, glance: null, lunges: 0, lungeAt: 0, lungeEdge: null,
      caughtAt: 0, emptyAt: 0, scareInMs: null, scareKey: 0, scareKind: null,
    } : null,
  },
  bombs: zeroOilBombs ? [
    { id: "b1", fromId: "p2", fromName: "Bob", source: "shop", returned: false, hazard: false, spawnedAt: now - 800, landAt: now + 60000, x0: 0.2, vx: 0 },
    { id: "b2", fromId: "p3", fromName: "Kitsune", source: "return", returned: true, hazard: false, spawnedAt: now - 800, landAt: now + 60000, x0: 0.5, vx: 0 },
    { id: "b3", fromId: "me", fromName: "Overclock", source: "hazard", returned: false, hazard: true, spawnedAt: now - 800, landAt: now + 60000, x0: 0.8, vx: 0 },
  ] : scene === "bombs" ? [
    { id: "b1", fromId: "p2", fromName: "Bob", source: "shop", returned: false, hazard: false, spawnedAt: now - 800, landAt: now + 1600, x0: 0.3, vx: 0.4 },
    { id: "b2", fromId: "p3", fromName: "Kitsune", source: "return", returned: true, hazard: false, spawnedAt: now - 300, landAt: now + 2100, x0: 0.7, vx: -0.3 },
  ] : [],
  fateChosen: scene === "fate-owner" ? "TIME_STEAL" : undefined,
  fateBroadcastMsg: scene === "fate-other" ? "Cy has sealed everyone's fate for the next card" : null,
} as unknown as RoomState;

/** Tests change the state while the page is open: window.__patch({ lanternPct: 20 }). */
function Harness() {
  const [st, setSt] = useState<RoomState>(state);
  (window as unknown as { __patch: (p: Partial<RoomState> | ((s: RoomState) => Partial<RoomState>)) => void }).__patch = (p) => setSt((s) => ({ ...s, ...(typeof p === "function" ? p(s) : p) }));
  (window as unknown as { __hz: (p: Record<string, unknown>) => void }).__hz = (p) => setSt((s) => ({ ...s, mine: { ...s.mine!, hz: { ...s.mine!.hz!, ...p } } }));
  return (
    <main data-skin={horror ? "horror" : "parlor"} style={{ height: "100dvh", background: horror ? "#000" : "#143022" }}>
      <KitDefs />
      <TableScreen
        state={st} meId="me" spectator={spectator} ink={scene === "ink" ? { by: "Bob", bounced: false, key: 1 } : null}
        used={scene === "eliminate" ? ["eliminate"] : []} gone={scene === "eliminate" ? [0, 2] : []} reactions={[]}
        cardTop={<CardTop state={st} meId="me" meName="Alice" />}
        onChoose={rec("choose")} onHint={rec("hint")} onBomb={rec("bomb")} onShield={rec("shield")} onSpin={rec("spin")}
        onMoveRing={rec("ring")} onHover={rec("hover")} fx={(window as unknown as { __fx?: never[] }).__fx ?? fxFor(scene)} onSubmitRecall={rec("recall")} onJoinKiller={rec("killer")} onOverclockSpin={rec("overclock")}
        onToggleVow3={rec("vow3")} onVote={rec("vote")} onNext={rec("next")} onRevealAction={rec("lock")} onUsePerk={rec("perk")}
        onToggleVow2={rec("vow2")} onAssignFate={rec("fate")} onRespondLetItHit={rec("letithit")} onSendChat={rec("chat")} onReact={rec("react")}
        onPeek={rec("peek")} onCheck={rec("check")} onLight={rec("light")}
      />
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<SettingsProvider><Harness /></SettingsProvider>);
