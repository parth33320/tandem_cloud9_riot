/**
 * Horror Mode, per player (Stage 5 rework). Pure rules, no network: rooms.ts calls these and tests run them directly.
 *
 * - Each player has their own monster and four edge breaches around their card: left and right (chains),
 *   top (the overhead hook and grate) and bottom (the iron floor bar). A breach is closed (0) or open 1..3 wide.
 * - The first card opens one or two narrow breaches. A wrong guess, a slot spin or a paid lifeline widens one
 *   (or opens the next edge, left, right, top, bottom). Catching the monster or a clean Recall narrows the widest.
 * - The monster climbs into an open breach (wider breaches are likelier). The player cannot see where: they tap an
 *   edge to check it. Right edge: caught (+15 oil). Empty edge: -5 oil.
 * - Left alone it lunges after its linger time: -20 oil and the +0.4x Horror bonus is lost for the card. At most two
 *   lunges a card, at least 2 s apart.
 * - Linger time and how wide breaches can get follow the player's bell-curve z: behind players get 1.5 s more and
 *   narrower breaches, strong players 1.5 s less (never under 3.8 s).
 * - Jumpscares are owed, not instant: the penalty lands at once, the scare comes 1.5 to 6 s later. Nothing new
 *   starts in the Reveal, but a scare already owed may still fire there.
 */
export type Edge = 'left' | 'right' | 'top' | 'bottom';
export const EDGES: Edge[] = ['left', 'right', 'top', 'bottom'];
export type Bucket = 'behind' | 'average' | 'strong';
export type ScareKind = 'lunge' | 'blackout' | 'breakdown';

export type HzSeat = {
  edges: Record<Edge, number>;
  monster: { edge: Edge; slot: number; at: number; linger: number; revealedAt?: number | undefined; graceMs?: number | undefined } | null;
  /** When the monster last scurried to another hole (it was spotted and the player waited too long). */
  scurriedAt?: number | undefined;
  /** When the next monster may climb in. */
  nextAt: number;
  /** Card these counters belong to. */
  round: number;
  lunges: number;
  lungeAt: number;
  /** Where the last lunge came from (told to the player only after it happened). */
  lungeEdge?: Edge | null | undefined;
  caughtAt: number;
  emptyAt: number;
  lastCheckAt: number;
  /** A jumpscare owed to this player: when it fires (0 = none), and why. */
  pendingScareAt: number;
  pendingKind: ScareKind | null;
};

export const CATCH_OIL = 15;
export const EMPTY_OIL = 5;
export const LUNGE_OIL = 20;
export const MAX_LUNGES = 2;
export const LUNGE_COOLDOWN_MS = 2000;
/** Taps on edges closer together than this are ignored (no machine-gun scanning). */
export const CHECK_COOLDOWN_MS = 350;
export const MIN_LINGER_MS = 3800;
export const SCARE_DELAY_MIN_MS = 1500;
export const SCARE_DELAY_MAX_MS = 6000;
/** Behind and average players see a nervous glance toward the monster in the last 35 percent of its linger. */
export const GLANCE_FROM = 0.65;
/** After the lantern first lights the monster, the player has this long (1.2 to 2.0 s) to strike before it scurries. */
export const GRACE_MIN_MS = 1200;
export const GRACE_MAX_MS = 2000;

const BASE_LINGER = (round: number) => (round <= 3 ? 8500 : round <= 7 ? 7000 : 5500);
const SPAWN = (round: number): [number, number] => (round <= 3 ? [3200, 4800] : round <= 7 ? [2400, 3800] : [1600, 2800]);

export function bucketOf(z: number | undefined | null): Bucket {
  const v = Number.isFinite(z as number) ? (z as number) : 0;
  return v < -0.5 ? 'behind' : v > 0.75 ? 'strong' : 'average';
}
/** How long the monster waits in a breach before it lunges. */
export function lingerFor(round: number, z?: number | null): number {
  const b = bucketOf(z);
  return Math.max(MIN_LINGER_MS, BASE_LINGER(round) + (b === 'behind' ? 1500 : b === 'strong' ? -1500 : 0));
}
/** How wide a breach can get: behind players are spared the widest openings. */
export const maxWidth = (z?: number | null) => (bucketOf(z) === 'behind' ? 2 : 3);

export function newHz(z?: number | null, now = 0, round = 1, rng = Math.random): HzSeat {
  const strong = bucketOf(z) !== 'behind';
  return {
    edges: { left: 1, right: strong ? 1 : 0, top: 0, bottom: 0 },
    monster: null, nextAt: now + spawnDelay(round, rng), round, lunges: 0, lungeAt: 0, caughtAt: 0, emptyAt: 0, lastCheckAt: 0,
    pendingScareAt: 0, pendingKind: null,
  };
}
export function spawnDelay(round: number, rng = Math.random): number {
  const [a, b] = SPAWN(round);
  return a + Math.floor(rng() * (b - a));
}
export const openEdges = (hz: HzSeat) => EDGES.filter((e) => hz.edges[e] > 0);

/** A wrong guess, a slot spin or a paid lifeline: widen an open breach to 2, else open the next edge, else widen to the cap. */
export function widen(hz: HzSeat, z?: number | null): Edge | null {
  const cap = maxWidth(z);
  const narrow = EDGES.find((e) => hz.edges[e] > 0 && hz.edges[e] < Math.min(2, cap));
  if (narrow) { hz.edges[narrow]++; return narrow; }
  const closed = EDGES.find((e) => hz.edges[e] === 0);
  if (closed) { hz.edges[closed] = 1; return closed; }
  const room = EDGES.find((e) => hz.edges[e] < cap);
  if (room) { hz.edges[room]++; return room; }
  return null;
}
/** A catch or a clean Recall: the widest breach closes up by one (the last open breach never closes). */
export function narrow(hz: HzSeat): Edge | null {
  let best: Edge | null = null;
  for (const e of EDGES) if (hz.edges[e] > 0 && (!best || hz.edges[e] >= hz.edges[best])) best = e;
  if (!best) return null;
  if (hz.edges[best] === 1 && openEdges(hz).length <= 1) return null;
  hz.edges[best]--;
  return best;
}
/** Pick the breach the monster climbs into, wider ones more often. */
export function pickEdge(hz: HzSeat, rng = Math.random): Edge {
  const open = openEdges(hz);
  if (!open.length) return 'left';
  const total = open.reduce((s, e) => s + hz.edges[e], 0);
  let roll = rng() * total;
  for (const e of open) { roll -= hz.edges[e]; if (roll < 0) return e; }
  return open[open.length - 1]!;
}
/** Owe this player a jumpscare (the penalty was already applied). One owed scare at a time. */
export function owe(hz: HzSeat, now: number, kind: ScareKind, rng = Math.random): boolean {
  if (hz.pendingScareAt > now) return false;
  hz.pendingScareAt = now + SCARE_DELAY_MIN_MS + Math.floor(rng() * (SCARE_DELAY_MAX_MS - SCARE_DELAY_MIN_MS));
  hz.pendingKind = kind;
  return true;
}

export type TickCtx = { now: number; round: number; z?: number | null; live: boolean; answered: boolean };
/** Move one player's monster along. Returns 'lunge' when it lunged on this tick, 'spawn' when it climbed in. */
/** Every hole that is open now: each open edge has as many holes as it is wide (1 to 3). */
export function holes(hz: HzSeat): { edge: Edge; slot: number }[] {
  const out: { edge: Edge; slot: number }[] = [];
  for (const e of EDGES) for (let s = 0; s < hz.edges[e]; s++) out.push({ edge: e, slot: s });
  return out;
}
/** Move the monster to a different open hole (same linger clock). False when there is nowhere else to go. */
export function scurry(hz: HzSeat, now: number, rng = Math.random): boolean {
  const m = hz.monster;
  if (!m) return false;
  const others = holes(hz).filter((h) => h.edge !== m.edge || h.slot !== m.slot);
  m.revealedAt = undefined; m.graceMs = undefined;
  if (!others.length) return false;
  const to = others[Math.floor(rng() * others.length)]!;
  m.edge = to.edge; m.slot = to.slot;
  hz.scurriedAt = now;
  return true;
}
export type LightResult = 'revealed' | 'seen' | 'empty' | 'off';
/**
 * The lantern ring shines on one hole: free (no oil, never a miss). If the monster is in it, its eyes show and the
 * first time starts a short grace window; strike within it, or it scurries.
 */
export function light(hz: HzSeat, edge: Edge, slot: number, now: number, live: boolean, rng = Math.random): LightResult {
  if (!live || !hz.monster) return live ? 'empty' : 'off';
  if (hz.monster.edge !== edge || hz.monster.slot !== slot) return 'empty';
  if (hz.monster.revealedAt) return 'seen';
  hz.monster.revealedAt = now;
  hz.monster.graceMs = GRACE_MIN_MS + Math.floor(rng() * (GRACE_MAX_MS - GRACE_MIN_MS));
  return 'revealed';
}

export function tick(hz: HzSeat, c: TickCtx, rng = Math.random): 'lunge' | 'spawn' | 'scurry' | null {
  // An owed scare that has fired is cleared a moment later (it may fire in the Question or the Reveal).
  if (hz.pendingScareAt && c.now > hz.pendingScareAt + 1500) { hz.pendingScareAt = 0; hz.pendingKind = null; }
  if (hz.round !== c.round) {
    hz.round = c.round; hz.lunges = 0; hz.monster = null; hz.nextAt = c.now + spawnDelay(c.round, rng);
  }
  // Reveal, the hosts reading, or already answered: nothing new starts and nothing drains.
  if (!c.live || c.answered) { hz.monster = null; return null; }
  if (hz.monster) {
    // Spotted and left too long: it scurries to another hole (a late strike now misses).
    if (hz.monster.revealedAt && c.now >= hz.monster.revealedAt + (hz.monster.graceMs ?? GRACE_MIN_MS) && c.now - hz.monster.at < hz.monster.linger) {
      if (scurry(hz, c.now, rng)) return 'scurry';
    }
    if (c.now - hz.monster.at < hz.monster.linger) return null;
    hz.lungeEdge = hz.monster.edge;
    hz.monster = null;
    hz.lunges++;
    hz.lungeAt = c.now;
    hz.nextAt = c.now + Math.max(LUNGE_COOLDOWN_MS, spawnDelay(c.round, rng));
    owe(hz, c.now, 'lunge', rng);
    return 'lunge';
  }
  if (hz.lunges >= MAX_LUNGES || c.now < hz.nextAt || !openEdges(hz).length) return null;
  const edge = pickEdge(hz, rng);
  const holes = Math.max(1, hz.edges[edge] || 1);
  const slot = Math.min(holes - 1, Math.floor(rng() * holes));
  hz.monster = { edge, slot, at: c.now, linger: lingerFor(c.round, c.z) };
  return 'spawn';
}

export type CheckResult = 'caught' | 'empty' | 'closed' | 'cooldown' | 'off';
/** The player checks an edge (and optionally a specific hole `slot` inside that edge). */
export function check(hz: HzSeat, edge: Edge, now: number, live: boolean, rng = Math.random, slot?: number): CheckResult {
  if (!live) return 'off';
  if (!EDGES.includes(edge) || hz.edges[edge] === 0) return 'closed';
  if (now - hz.lastCheckAt < CHECK_COOLDOWN_MS) return 'cooldown';
  hz.lastCheckAt = now;
  const hitEdge = hz.monster?.edge === edge;
  const hitSlot = slot === undefined || slot === (hz.monster?.slot ?? 0);
  if (hitEdge && hitSlot) {
    hz.monster = null;
    hz.caughtAt = now;
    narrow(hz);
    hz.nextAt = now + 3800 + Math.floor(rng() * 2600);
    return 'caught';
  }
  hz.emptyAt = now;
  return 'empty';
}

/** Behind and average players get a brief glance toward the monster late in its linger. Strong players never do. */
export function glance(hz: HzSeat, now: number, z?: number | null): Edge | null {
  if (!hz.monster || bucketOf(z) === 'strong') return null;
  return now - hz.monster.at >= hz.monster.linger * GLANCE_FROM ? hz.monster.edge : null;
}

/** What this player's screen gets, including which edge prop is rattling and which hole holds the monster (revealed only when lit). */
export function hzView(hz: HzSeat | undefined, now: number, z?: number | null) {
  if (!hz) return null;
  return {
    edges: { ...hz.edges },
    threat: !!hz.monster,
    threatEdge: hz.monster ? hz.monster.edge : null,
    threatSlot: hz.monster ? (hz.monster.slot ?? 0) : null,
    threatAgeMs: hz.monster ? now - hz.monster.at : 0,
    /** The lantern has lit it: ms left before it scurries (null when not spotted yet). */
    graceLeftMs: hz.monster?.revealedAt ? Math.max(0, hz.monster.revealedAt + (hz.monster.graceMs ?? GRACE_MIN_MS) - now) : null,
    scurriedAt: hz.scurriedAt ?? 0,
    lingerMs: hz.monster?.linger ?? 0,
    glance: glance(hz, now, z),
    lunges: hz.lunges,
    lungeAt: hz.lungeAt,
    lungeEdge: hz.lungeAt ? hz.lungeEdge ?? null : null,
    caughtAt: hz.caughtAt,
    emptyAt: hz.emptyAt,
    scareInMs: hz.pendingScareAt > 0 ? hz.pendingScareAt - now : null,
    scareKey: hz.pendingScareAt || 0,
    scareKind: hz.pendingKind,
  };
}
export type HzView = NonNullable<ReturnType<typeof hzView>>;
