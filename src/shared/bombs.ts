/**
 * Falling bombs (Stage 2). One kind of bomb for the shop, the slot machine and bots.
 *
 * - A bomb is aimed at ONE player (or, for the Overclock hazard, everyone).
 * - It enters from the top at an angle, falls toward the thin line and bounces off the two side rails
 *   of the card (at most MAX_BOUNCES times). Positions are fractions of the card width (0 = left rail, 1 = right).
 *   So the path and the timing are the same on a phone and on a wide desktop.
 * - The server decides everything: where the bomb is at any time, how fast the ring may move, and whether a
 *   catch counts. Clients only draw what the server sends.
 * - The catch ring moves in 2D across the whole card. y is measured in heights of the area above the thin line:
 *   y = 0 is the top of the card, y = 1 is the thin line, y > 1 is over the answer rows (there it is the lantern
 *   spotlight). Bombs live only in 0..1, so they never cover the answer rows. The ring catches a bomb anywhere in
 *   the air, or on the line itself.
 */
export type BombSource = 'shop' | 'slot' | 'hazard' | 'return' | 'bot';

export type Bomb = {
  id: string;
  throwerId: string;
  /** null = the hazard bomb, which falls on everyone */
  targetId: string | null;
  source: BombSource;
  /** True for the bomb that a catch sent back to its thrower. It can not be sent back again. */
  returned: boolean;
  spawnedAt: number;
  landAt: number;
  /** Start position and sideways speed (card widths per second, signed) before folding at the rails. */
  x0: number;
  vx: number;
};

/** The ring may move one card width in half a second. */
export const RING_MAX_SPEED = 2;
/** Network jitter allowance when judging how far the ring moved (card widths). */
export const RING_TOLERANCE = 0.08;
export const MAX_BOUNCES = 2;
/** The magnet bends a bomb toward the ring by at most this much (card widths). */
export const MAGNET_PULL = 0.1;
export const WIDE_CATCH_FACTOR = 1.6;
/** Largest half-width the ring can have, however many bonuses stack (card widths). */
export const MAX_RING_RADIUS = 0.45;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Fold an unbounded x back into the card: a ball bouncing between x = 0 and x = 1. */
export function foldX(u: number): number {
  let m = u % 2;
  if (m < 0) m += 2;
  return m <= 1 ? m : 2 - m;
}

/** Where the bomb is (0..1 across the card) at time t. */
export function bombX(b: Pick<Bomb, 'x0' | 'vx' | 'spawnedAt'>, t: number): number {
  return foldX(b.x0 + (b.vx * (t - b.spawnedAt)) / 1000);
}

/** How far down the bomb is (0 = top, 1 = on the thin line). */
export function bombProgress(b: Pick<Bomb, 'spawnedAt' | 'landAt'>, t: number): number {
  return clamp((t - b.spawnedAt) / Math.max(1, b.landAt - b.spawnedAt), 0, 1);
}

/** How many times the bomb has hit a rail by time t. */
export function bounceCount(b: Pick<Bomb, 'x0' | 'vx' | 'spawnedAt'>, t: number): number {
  const u = b.x0 + (b.vx * (t - b.spawnedAt)) / 1000;
  const lo = Math.min(b.x0, u), hi = Math.max(b.x0, u);
  // rails sit at every whole number: count the whole numbers passed
  return Math.max(0, Math.floor(hi) - Math.ceil(lo) + 1);
}

export type SpawnArgs = {
  id: string; throwerId: string; targetId: string | null; source: BombSource; now: number;
  /** Seconds the bomb takes to fall (slower for players who are behind, faster for leaders). */
  fallSec: number; returned?: boolean;
  /** Where a returned bomb starts, and which way it travels. */
  fromX?: number; dir?: 1 | -1;
  rng?: () => number;
};

/** Create a bomb that enters at an angle and bounces at most MAX_BOUNCES times. */
export function spawnBomb(a: SpawnArgs): Bomb {
  const rng = a.rng ?? Math.random;
  const fall = clamp(a.fallSec, 1.2, 5);
  for (let i = 0; i < 12; i++) {
    const x0 = a.fromX !== undefined ? clamp(a.fromX, 0.05, 0.95) : 0.15 + rng() * 0.7;
    const dir = a.dir ?? (rng() < 0.5 ? -1 : 1);
    const travel = 0.5 + rng() * 1.1; // card widths covered while falling
    const b: Bomb = {
      id: a.id, throwerId: a.throwerId, targetId: a.targetId, source: a.source, returned: !!a.returned,
      spawnedAt: a.now, landAt: a.now + Math.round(fall * 1000), x0, vx: (dir * travel) / fall,
    };
    if (bounceCount(b, b.landAt) <= MAX_BOUNCES) return b;
  }
  // fall back to a straight drop (never happens with the ranges above, but never loop forever)
  return { id: a.id, throwerId: a.throwerId, targetId: a.targetId, source: a.source, returned: !!a.returned, spawnedAt: a.now, landAt: a.now + Math.round(fall * 1000), x0: 0.5, vx: 0 };
}

/** y of the thin line, and the lowest the ring can go (the bottom of the answer rows). */
export const RING_LINE_Y = 1;
export const RING_MAX_Y = 3;
/** Height of the area above the line, in card widths, when the client does not say (a phone is about 0.5). */
export const DEFAULT_ASPECT = 0.5;
/** How long the server remembers where the ring was, to judge catches along a bomb's whole flight. */
export const RING_TRAIL_MS = 6000;
const TRAIL_MAX = 80;

export type RingPoint = { x: number; y: number; t: number };
/**
 * A player's catch ring. `k` = height of the area above the line / card width on that player's screen, so the
 * ring is a true circle on screen. `trail` = earlier positions (oldest first), the ring stayed at each until the next.
 */
export type Ring = { x: number; y?: number | undefined; t: number; k?: number | undefined; trail?: RingPoint[] | undefined };

const ringY = (r: { y?: number | undefined }) => (Number.isFinite(r.y) ? (r.y as number) : RING_LINE_Y);
const aspectOf = (k: unknown) => clamp(Number.isFinite(k as number) ? (k as number) : DEFAULT_ASPECT, 0.25, 1.2);

/**
 * Accept a new ring position from a player. The ring can move at most one card width in 0.5 s (in any direction,
 * measured on screen). A faster move is rejected: the ring only goes as far as the speed limit allows, and
 * `rejected` is true. Leaving out y keeps the ring's height (old clients move it along the line only).
 */
export function stepRing(prev: Ring | undefined, wantX: number, now: number, wantY?: number, aspect?: number): { ring: Ring; rejected: boolean } {
  const k = aspectOf(aspect ?? prev?.k);
  const wx = clamp(Number.isFinite(wantX) ? wantX : prev?.x ?? 0.5, 0, 1);
  const wy = clamp(Number.isFinite(wantY as number) ? (wantY as number) : prev ? ringY(prev) : RING_LINE_Y, 0, RING_MAX_Y);
  if (!prev) return { ring: { x: wx, y: wy, t: now, k, trail: [] }, rejected: false };
  const py = ringY(prev);
  const trail = [...(prev.trail ?? []), { x: prev.x, y: py, t: prev.t }].filter((p) => p.t >= now - RING_TRAIL_MS).slice(-TRAIL_MAX);
  const dt = Math.max(0, now - prev.t) / 1000;
  const allowed = RING_MAX_SPEED * dt + RING_TOLERANCE;
  const dx = wx - prev.x, dy = (wy - py) * k;
  const dist = Math.hypot(dx, dy);
  if (dist <= allowed) return { ring: { x: wx, y: wy, t: now, k, trail }, rejected: false };
  const f = allowed / dist;
  return { ring: { x: clamp(prev.x + dx * f, 0, 1), y: clamp(py + (wy - py) * f, 0, RING_MAX_Y), t: now, k, trail }, rejected: true };
}

/** Where the ring was at time t (it stays at each reported spot until the next one). Undefined before the first. */
export function ringAt(r: Ring, t: number): RingPoint | undefined {
  if (t >= r.t) return { x: r.x, y: ringY(r), t: r.t };
  const trail = r.trail ?? [];
  for (let i = trail.length - 1; i >= 0; i--) if (trail[i]!.t <= t) return trail[i];
  return undefined;
}

/** Is the point (bx, by) inside the ring? The ring is a circle on screen: its y reach is radius / k. */
export function inRing(bx: number, by: number, p: { x: number; y: number }, radius: number, k = DEFAULT_ASPECT): boolean {
  const dx = (bx - p.x) / radius, dy = ((by - p.y) * aspectOf(k)) / radius;
  return dx * dx + dy * dy <= 1;
}

/** Half-width of the ring in card widths. `widthPct` is the tier width (bigger for players who are behind). */
export function ringRadius(widthPct: number, wide: boolean): number {
  const base = clamp(widthPct, 10, 60) / 200;
  return Math.min(MAX_RING_RADIUS, base * (wide ? WIDE_CATCH_FACTOR : 1));
}

/** Extra reach (card widths) so the bomb icon, not just its centre point, counts as inside the ring. */
export const BOMB_PAD = 0.04;
/** Time step for checking a bomb's flight against the ring (ms). */
const FLIGHT_STEP_MS = 20;

/**
 * Does the ring catch the bomb? A plain number is a ring that sat on the thin line at that x the whole time
 * (the old rule: judged where the bomb lands). A Ring is checked along the bomb's whole flight, using where
 * the ring really was at each moment, so a catch in the air counts as well as one on the line.
 * Returns the time of the catch, or 0 for a miss.
 */
export function catchTime(b: Pick<Bomb, 'x0' | 'vx' | 'spawnedAt' | 'landAt'>, ring: number | Ring | undefined, radius: number, magnet: boolean, until?: number): number {
  if (ring === undefined) return 0;
  const landX = bombX(b, b.landAt);
  if (typeof ring === 'number') {
    let bx = landX;
    if (magnet) bx += clamp(ring - bx, -MAGNET_PULL, MAGNET_PULL);
    return Math.abs(bx - ring) <= radius ? b.landAt : 0;
  }
  const k = aspectOf(ring.k);
  const end = Math.min(b.landAt, until ?? b.landAt);
  for (let t = b.spawnedAt; t <= end + FLIGHT_STEP_MS / 2; t += FLIGHT_STEP_MS) {
    const tt = Math.min(t, end);
    const p = ringAt(ring, tt);
    if (!p) continue;
    let bx = bombX(b, tt);
    const by = bombProgress(b, tt);
    // The magnet bends the bomb toward the ring in the last part of its fall.
    if (magnet && by > 0.6) bx += clamp(p.x - bx, -MAGNET_PULL, MAGNET_PULL) * ((by - 0.6) / 0.4);
    if (inRing(bx, by, p, radius + BOMB_PAD, k)) return tt;
  }
  return 0;
}
export function isCaught(b: Pick<Bomb, 'x0' | 'vx' | 'spawnedAt' | 'landAt'>, ring: number | Ring, radius: number, magnet: boolean): boolean {
  return catchTime(b, ring, radius, magnet) > 0;
}

/** Bots are always at the table, even though their seats are stored as offline. */
export const here = (p: { online?: boolean; isBot?: boolean }) => p.online !== false || !!p.isBot;
export type Targetable = { id: string; role?: string; online?: boolean; isBot?: boolean; score: number; choice: number | null; bombHitRound?: number | undefined };

/**
 * The player a bomb goes to when nobody is chosen: the highest ranked player who can be hit, never the thrower.
 * Players who were already hit this card are skipped until the next card.
 */
export function defaultTarget<T extends Targetable>(players: T[], attackerId: string, round: number): T | null {
  const ranked = players.filter((p) => p.role === 'player' && here(p)).sort((a, b) => b.score - a.score);
  return ranked.find((p) => p.id !== attackerId && p.choice === null && p.bombHitRound !== round) ?? null;
}

/** Can this player be hit right now? Gives the reason when not (shown greyed in the target list). */
export function whyNotTargetable(p: Targetable, attackerId: string): string | null {
  if (p.id === attackerId) return 'That is you';
  if (p.role !== 'player') return 'Watching';
  if (!here(p)) return 'Offline';
  if (p.choice !== null) return 'Already answered';
  return null;
}

export type CatchOutcome = 'caught' | 'hit' | 'shield' | 'fizzled';

/**
 * Decide one bomb against one player when it lands. The catch comes first, then the shield, then the hit.
 * A bomb that lands on a player who has already answered does nothing.
 */
export function judge(args: {
  bomb: Bomb; target: { choice: number | null; shield?: boolean | undefined };
  ring: Ring | undefined; radius: number; magnet: boolean; botCatches?: boolean | undefined;
}): CatchOutcome {
  const { bomb, target } = args;
  if (target.choice !== null) return 'fizzled';
  const caught = args.botCatches !== undefined ? args.botCatches : !!args.ring && isCaught(bomb, args.ring, args.radius, args.magnet);
  if (caught) return 'caught';
  if (target.shield) return 'shield';
  return 'hit';
}
