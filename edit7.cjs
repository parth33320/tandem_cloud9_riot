const fs = require("fs");
function edit(P, fn) {
  const raw = fs.readFileSync(P, "utf8"); const crlf = raw.includes("\r\n");
  let t = raw.replace(/\r\n/g, "\n"); const log = [];
  const api = {
    rep: (a, b) => { if (!t.includes(a)) { log.push("MISSING: " + a.slice(0, 70)); process.exitCode = 1; } t = t.replace(a, () => b); },
    rx: (re, b) => { if (!re.test(t)) { log.push("MISSING rx: " + re); process.exitCode = 1; } t = t.replace(re, () => b); },
    cut: (s, e, r) => { const i = t.indexOf(s); const j = e === null ? t.length : t.indexOf(e, i + 1); if (i < 0 || j < 0) { log.push("MISSING cut: " + s.slice(0, 60)); process.exitCode = 1; return; } t = t.slice(0, i) + r + t.slice(j); },
  };
  fn(api);
  fs.writeFileSync(P, crlf ? t.replace(/\n/g, "\r\n") : t);
  if (log.length) console.log(P, "\n" + log.join("\n"));
}

// ---------- bot-ai.js: the old "mark the leader" boss goes; bots tap Team Up like people do
edit("src/server/bot-ai.js", ({ rx, rep, cut }) => {
  rx(/^ \* - Spawns Raid Boss.*\n/m, "");
  rep("  if (!players.length) return { steerRelation: null, raidBoss: null };", "  if (!players.length) return { steerRelation: null };");
  cut("  // Raid Boss spawn on Cards", null, "  return { steerRelation, topAccuracy, chaosRatio };\n}\n");
});

// ---------- rooms.ts
edit("src/server/rooms.ts", ({ rep, rx, cut }) => {
  rep("import * as B from '../shared/bombs.js';", "import * as B from '../shared/bombs.js';\nimport * as K from '../shared/killer.js';");
  rx(/  \/\*\* Prompt 6: active Raid Boss\. \*\/\n  raidBoss\?:[^\n]*\n/, "  /** Stage 3: the Killer Bot (appears once per game on card 3, multiplayer only). It is not a player. */\n  killer?: K.Killer | null;\n  killerSpawned?: boolean;\n");
  rep("predatoryLoans: [], raidBoss: null,", "predatoryLoans: [], killer: null, killerSpawned: false,");
  rep("    raidBoss: r.raidBoss ?? undefined,\n", "    // The Killer Bot is public: everyone sees where it stands, who it hunts and how many have teamed up.\n    killer: K.view(r.killer, [...r.players.values()]),\n");
  // spawn at the start of card 3 (and clear it when a new game starts)
  rep("  r.bombs = [];\n  Object.assign(r, { round, phase: 'question', content,", "  r.bombs = [];\n  if (round === 1) { r.killer = null; r.killerSpawned = false; }\n  Object.assign(r, { round, phase: 'question', content,");
  rep("  if (round === tot(r)) {\n    const snap: Record<string, number> = {};", "  if (K.shouldSpawn({ round, spawned: !!r.killerSpawned, daily: !!r.daily, practice: !!r.practiceFor, players: [...r.players.values()] })) {\n    r.killer = K.spawnKiller(round, [...r.players.values()], Date.now());\n    r.killerSpawned = true;\n  }\n  if (round === tot(r)) {\n    const snap: Record<string, number> = {};");
  // take points at the Reveal
  rep("  // Prompt 6: AI Game Director - steer upcoming cards and spawn Raid Bosses\n  botAi.evaluateGameDirector(r, [...WORDS]);", "  // Stage 3: the Killer Bot takes its share from the player it hunts, then moves above them.\n  if (r.killer?.active) killerAtReveal(r, fx);\n  // AI Game Director: steer upcoming cards.\n  botAi.evaluateGameDirector(r, [...WORDS]);");
  // bots tap Team Up on a timer
  rep("    const isRecallNow = R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? []);\n    (botAi as any).tickBotsVowsAndHorror", "    if (r.killer?.active) for (const id of K.botsReadyToJoin(r.killer, now)) killerJoin(r, fx, id);\n    const isRecallNow = R.isRecallCard((r.round ?? 1) - 1, r.recallIndices ?? []);\n    (botAi as any).tickBotsVowsAndHorror");
  // helpers next to the bomb helpers
  rep("/** Seal Fate: the chosen perk is known only to the player who sealed it.", `function ledgerPush(r: Room, p: { id: string; name: string } | undefined, label: string, delta: number) {
  (r.matchLedger ??= []).push({ round: r.round, playerId: p?.id ?? 'killer', playerName: p?.name ?? 'Killer Bot', label, delta });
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
/** Seal Fate: the chosen perk is known only to the player who sealed it.`);
  // the route
  cut("// Prompt 6: Raid Boss hit (POST /:code/raid-hit).", "export { Conflict };", `// Team Up against the Killer Bot (POST /:code/killer/join). One tap joins; no choosing anyone.
rooms.post('/:code/killer/join', async (c) => {
  const code = cleanCode(c.req.param('code')), b = await body(c), id = seatId(b);
  return c.json({ state: (await withRoom(code, id, (r, fx) => killerJoin(r, fx, id))).state });
});
`);
});

// ---------- the two old unit tests that exercised the old boss
edit("tests/pass6-full-match-sim.test.mjs", ({ rep, rx, cut }) => {
  rep("  evaluateGameDirector,\n  hitRaidBoss,\n} from '../src/server/bot-ai.js';", "  evaluateGameDirector,\n} from '../src/server/bot-ai.js';");
  rep("Director, Raid Boss, Breakdown", "Director, Breakdown");
  rep("Director steers False Friend & spawns Raid Boss ---", "Director steers False Friend ---");
  rep("  assert.equal(dirR3.raidBoss?.active, true);\n  assert.equal(dirR3.raidBoss?.targetId, 'human1');\n", "");
  cut("  // --- ROUND 4: Raid Boss takedown", "  // --- ROUND 5:", "  // --- ROUND 4: (the Killer Bot has its own tests in tests/killer.test.ts) ---\n  room.round = 4;\n  alice.score = 450;\n  bob.score = 350;\n  assert.equal(alice.score, 450);\n  assert.equal(bob.score, 350);\n");
  rx(/^ \* 5\. Raid Boss spawn.*\n/m, "");
});
edit("tests/pass6-vows-perks.test.mjs", ({ rep, rx, cut }) => {
  rep(" * - hitRaidBoss(room, attackerId)\n", "");
  rep("  evaluateGameDirector,\n  hitRaidBoss,\n} from '../src/server/bot-ai.js';", "  evaluateGameDirector,\n} from '../src/server/bot-ai.js';");
  rep("human join eviction + loan refund, and Raid Boss scatter'", "human join eviction + loan refund'");
  cut("  assert.equal(director.raidBoss.targetId, 'human1');", "});\n// --- Prompt 4: Voice Host", "");
  // keep the closing of the test
});
console.log("edits done");
