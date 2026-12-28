/**
 * The Killer Bot (Stage 3): a raid boss that hunts its way up the table.
 *
 * - Appears once per game, in live multiplayer games only, at the start of card 3. Gone by the end of card 8.
 * - Starts in last place. Each card it hunts the player just above it, takes 10 percent of their points at the
 *   Reveal and moves above them. At the top it leaves.
 * - It is not a player: it is left out of the z-score, tiers and catch-up rules, and it can never win.
 * - Players team up against it with one tap. Three helpers defeat it, and the points it took are shared
 *   between the helpers.
 */
export const KILLER_SPAWN_CARD = 3;
export const KILLER_LAST_CARD = 8;
export const KILLER_TAKE = 0.1;
export const KILLER_HITS_TO_DEFEAT = 3;
/** Bots may supply at most this many of the hits. */
export const KILLER_BOT_HELPERS = 2;

export type KillerSeat = { id: string; name: string; score: number; role?: string; online?: boolean; isBot?: boolean };

export type Killer = {
  active: boolean;
  /** Where the bot stands on the table. It sits between players (never equal to a player's score). */
  score: number;
  /** Points it has taken and is holding. */
  pool: number;
  huntedId: string | null;
  spawnRound: number;
  /** Players who tapped Team Up. */
  helpers: string[];
  /** When each bot teammate will tap Team Up (ms timestamp). */
  botJoinAt: Record<string, number>;
  /** Why it is gone, once it is. */
  gone: null | 'defeated' | 'top' | 'time';
};

const live = <T extends KillerSeat>(players: T[]) => players.filter((p) => p.role === undefined || p.role === 'player');

/** Does a killer appear now? Once per game, card 3, live multiplayer games only (not Daily, not practice). */
export function shouldSpawn(o: { round: number; spawned: boolean; daily: boolean; practice: boolean; players: KillerSeat[] }): boolean {
  return !o.spawned && o.round === KILLER_SPAWN_CARD && !o.daily && !o.practice && live(o.players).length >= 2;
}

/** The player just above the bot: the lowest score that is higher than the bot's. Ties go to whoever sits first. */
export function pickHunted<T extends KillerSeat>(bot: Pick<Killer, 'score'>, players: T[]): T | null {
  let best: T | null = null;
  for (const p of live(players)) if (p.score > bot.score && (best === null || p.score < best.score)) best = p;
  return best;
}

/** The bot appears in last place and picks the player just above it. */
export function spawnKiller(round: number, players: KillerSeat[], now: number, rng: () => number = Math.random): Killer {
  const ps = live(players);
  const lowest = Math.min(...ps.map((p) => p.score));
  const k: Killer = { active: true, score: lowest - 0.5, pool: 0, huntedId: null, spawnRound: round, helpers: [], botJoinAt: {}, gone: null };
  k.huntedId = pickHunted(k, ps)?.id ?? null;
  // Up to two bots help, each tapping Team Up at its own time just like a person. They can never finish it alone:
  // the third hit has to come from a player, so the fight is about the people at the table.
  const bots = ps.filter((p) => p.isBot).map((p) => ({ id: p.id, r: rng() })).sort((x, y) => x.r - y.r).slice(0, KILLER_BOT_HELPERS);
  for (const b of bots) k.botJoinAt[b.id] = now + 3000 + Math.floor(rng() * 27000);
  return k;
}

export type RevealResult = { took: { victimId: string; amount: number } | null; left: Killer['gone'] };

/**
 * At the Reveal of a card the bot takes 10 percent from the player it hunts, moves above them, and picks the next
 * one. It leaves when nobody is above it or after card 8. `players` must already include this card's points.
 */
export function atReveal(k: Killer, round: number, players: KillerSeat[]): RevealResult {
  if (!k.active) return { took: null, left: null };
  const victim = k.huntedId ? live(players).find((p) => p.id === k.huntedId) : undefined;
  let took: RevealResult['took'] = null;
  if (victim) {
    const amount = Math.max(0, Math.floor(victim.score * KILLER_TAKE));
    victim.score -= amount;
    k.pool += amount;
    k.score = victim.score + 0.5; // now above them
    took = { victimId: victim.id, amount };
  }
  const next = pickHunted(k, players);
  if (!next) { k.active = false; k.gone = 'top'; k.huntedId = null; return { took, left: 'top' }; }
  if (round >= KILLER_LAST_CARD) { k.active = false; k.gone = 'time'; k.huntedId = null; return { took, left: 'time' }; }
  k.huntedId = next.id;
  return { took, left: null };
}

export type JoinResult = { joined: boolean; hits: number; defeated: boolean; payouts: Record<string, number> };

/** A player (or a bot) taps Team Up. One tap joins; the third helper defeats it and the points are shared. */
export function join(k: Killer, id: string, players: KillerSeat[]): JoinResult {
  const none: JoinResult = { joined: false, hits: k.helpers.length, defeated: false, payouts: {} };
  const p = live(players).find((q) => q.id === id);
  if (!k.active || !p || (p.online === false && !p.isBot) || k.helpers.includes(id)) return none;
  k.helpers.push(id);
  if (k.helpers.length < KILLER_HITS_TO_DEFEAT) return { joined: true, hits: k.helpers.length, defeated: false, payouts: {} };
  k.active = false; k.gone = 'defeated'; k.huntedId = null;
  const payouts: Record<string, number> = {};
  const each = Math.floor(k.pool / k.helpers.length);
  let rest = k.pool - each * k.helpers.length;
  // any leftover points go one by one to the helpers who are furthest behind
  const order = [...k.helpers].sort((a, b) => (players.find((x) => x.id === a)?.score ?? 0) - (players.find((x) => x.id === b)?.score ?? 0));
  for (const hid of k.helpers) payouts[hid] = each;
  for (const hid of order) { if (rest <= 0) break; payouts[hid] = (payouts[hid] ?? 0) + 1; rest--; }
  for (const [hid, amt] of Object.entries(payouts)) { const h = players.find((x) => x.id === hid); if (h) h.score += amt; }
  k.pool = 0;
  return { joined: true, hits: k.helpers.length, defeated: true, payouts };
}

/** Bot teammates whose time has come. */
export function botsReadyToJoin(k: Killer, now: number): string[] {
  return k.active ? Object.entries(k.botJoinAt).filter(([id, at]) => now >= at && !k.helpers.includes(id)).map(([id]) => id) : [];
}

/** What every client is told. The bot is public, like a player on the table. */
export function view(k: Killer | null | undefined, players: KillerSeat[]) {
  if (!k) return null;
  const hunted = k.huntedId ? players.find((p) => p.id === k.huntedId) : undefined;
  return {
    active: k.active, score: k.score, pool: k.pool, huntedId: k.huntedId, huntedName: hunted?.name ?? null,
    helpers: [...k.helpers], hits: k.helpers.length, need: KILLER_HITS_TO_DEFEAT, spawnRound: k.spawnRound, gone: k.gone,
  };
}
