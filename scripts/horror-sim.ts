/**
 * Horror balance simulation: plays many 10-card games for typical players through the real rules
 * (src/server/horror.ts + applyHorrorEvent) and reports how often the oil runs out.
 * Run: npx tsx scripts/horror-sim.ts
 */
import * as H from '../src/server/horror';
import * as logic from '../src/server/room-logic.js';

type Profile = { name: string; z: number; acc: number; spins: number; lifelines: number; bombHits: number; react: [number, number] };
export const PROFILES: Profile[] = [
  { name: 'behind', z: -1.2, acc: 0.45, spins: 0.6, lifelines: 0.5, bombHits: 0.5, react: [2200, 4200] },
  { name: 'average', z: 0, acc: 0.62, spins: 0.4, lifelines: 0.3, bombHits: 0.4, react: [1600, 3400] },
  { name: 'strong', z: 1.3, acc: 0.8, spins: 0.3, lifelines: 0.15, bombHits: 0.3, react: [1100, 2600] },
];
const ROUND_MS = 20000, STEP = 250;

export function simulate(pr: Profile, games = 400, seed = 7) {
  let s = seed;
  const rng = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const ev = (p: any, event: string, now: number, extra: Record<string, unknown> = {}) => {
    const r = (logic as any).applyHorrorEvent(p, { phase: 'question', event, now, rng, ...extra });
    return r?.blackoutTriggered ? 1 : 0;
  };
  let blackouts = 0, lunges = 0, catches = 0, empties = 0, minOil = 0;
  for (let g = 0; g < games; g++) {
    const p: any = { hasHorrorVow: true, lanternPct: 100 };
    const hz = H.newHz(pr.z, 0, 1, rng);
    let low = 100;
    for (let round = 1; round <= 10; round++) {
      const t0 = round * 100000;
      const answerAt = t0 + 5000 + rng() * 10000;
      const spinAt = rng() < pr.spins ? t0 + 1500 + rng() * 6000 : -1;
      const hintAt = rng() < pr.lifelines ? t0 + 2000 + rng() * 6000 : -1;
      const bombAt = rng() < pr.bombHits ? t0 + 2500 + rng() * 9000 : -1;
      let answered = false, nextTry = 0, lastHes = t0 + 10000;
      for (let now = t0; now < t0 + ROUND_MS; now += STEP) {
        if (!answered && now >= answerAt) {
          answered = true;
          const right = rng() < pr.acc;
          blackouts += ev(p, right ? 'RIGHT_ANSWER' : 'WRONG_ANSWER', now, { answerMs: now - t0 });
          if (!right) H.widen(hz, pr.z);
        }
        if (spinAt > 0 && now >= spinAt && now < spinAt + STEP && !answered) { blackouts += ev(p, 'SLOT_SPIN', now); H.widen(hz, pr.z); }
        if (hintAt > 0 && now >= hintAt && now < hintAt + STEP && !answered) H.widen(hz, pr.z);
        if (bombAt > 0 && now >= bombAt && now < bombAt + STEP && !answered) blackouts += ev(p, 'BOMB_HIT', now);
        if (!answered && now >= t0 + 10000 && now - lastHes >= 500) { blackouts += ev(p, 'HESITATION_TICK', now, { deltaMs: now - lastHes }); lastHes = now; }
        const res = H.tick(hz, { now, round, z: pr.z, live: true, answered });
        if (res === 'lunge') { lunges++; blackouts += ev(p, 'LUNGE', now); }
        if (res === 'spawn') nextTry = now + pr.react[0] + rng() * (pr.react[1] - pr.react[0]);
        // The player checks blind: a random open edge, unless the face glanced toward the right one.
        if (hz.monster && !answered && now >= nextTry) {
          const open = H.openEdges(hz);
          const g2 = H.glance(hz, now, pr.z);
          const edge = g2 && rng() < 0.85 ? g2 : open[Math.floor(rng() * open.length)]!;
          const r2 = H.check(hz, edge, now, true, rng);
          if (r2 === 'caught') { catches++; blackouts += ev(p, 'VALID_EDGE_TAP', now); }
          else if (r2 === 'empty') { empties++; blackouts += ev(p, 'EMPTY_EDGE_TAP', now); }
          nextTry = now + 900;
        }
        low = Math.min(low, p.lanternPct);
      }
    }
    minOil += low;
  }
  return { name: pr.name, blackoutsPerGame: blackouts / games, lungesPerGame: lunges / games, catchesPerGame: catches / games, emptiesPerGame: empties / games, avgLowestOil: minOil / games };
}

if (process.argv[1]?.includes('horror-sim')) for (const pr of PROFILES) console.log(JSON.stringify(simulate(pr)));
