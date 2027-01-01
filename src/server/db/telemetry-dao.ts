import { neon } from '@neondatabase/serverless';

export type MatchMode = 'live' | 'practice' | 'daily';

export type ExperimentStatus = 'pending' | 'approved' | 'rejected' | 'reverted';

export interface PlayerMatchSummary {
  id: string;
  name?: string;
  finalScore: number;
  card10StartScore?: number;
  bombsBought: number;
  bombsBounced: number;
  shieldsBought: number;
  avgAnswerMs: number | null;
  quitRound?: number | null;
  quitAfterEffect?: 'time_steal' | 'ink_bomb' | null;
  perksTriggered: string[];
  /** Game Director counters for the whole game (optional: older rows do not have them). */
  spinsMade?: number;
  chaosHitsLanded?: number;
  chaosHitsTaken?: number;
  correctAnswers?: number;
  cardsPlayed?: number;
  /** Points from answers and streaks (macro) vs bombs, steals and bounties (aggro). */
  macroPts?: number;
  aggroPts?: number;
  bounties?: number;
  isBot?: boolean;
  archetype?: Archetype;
}
/** How a seat won its points: reading (macro), chaos (aggro) or a mix. */
export type Archetype = 'macro' | 'aggro' | 'hybrid';

export interface MatchSummaryJson {
  perCardScores: Array<Record<string, number>>;
  players: PlayerMatchSummary[];
  leaderboard: Array<{ id: string; score: number; rank: number }>;
}

export interface MatchTelemetryPayload {
  room_code: string;
  mode: MatchMode;
  player_count: number;
  winner_id: string | null;
  rules_version: string;
  summary_json: MatchSummaryJson;
}

export interface FairnessMetrics {
  total_matches: number;
  comeback_rate_500_behind_card10: number;
  bomb_buyer_win_rate: number;
  mid_game_quit_rate: number;
  quits_after_time_steal: number;
  quits_after_ink_bomb: number;
}

/** Layer 1: Hard numeric fairness targets & strict parameter clamps (offline tuning only). */
export const DIRECTOR_GUARDRAILS = Object.freeze({
  MIN_MATCHES_FOR_PATTERN: 200,
  targets: {
    comeback_rate_min: 0.08,
    comeback_rate_max: 0.30,
    bomb_buyer_win_min: 0.15,
    bomb_buyer_win_max: 0.45,
    mid_game_quit_max: 0.12,
  },
  rollbackDeltas: {
    max_quit_rate_increase: 0.04,
    max_bomb_win_skew_increase: 0.10,
    max_comeback_rate_drop: 0.08,
  },
  clamps: {
    bomb_cost: { min: 20, max: 80 },
    shield_cost: { min: 10, max: 50 },
    outlier_strong_whiff_rate: { min: 0.30, max: 0.80 },
    max_global_tier_multiplier: { min: 2.0, max: 4.5 },
    // Game Director levers (bot-ai.js DIRECTOR_LIMITS must stay inside these).
    shield_tax_max: { min: 1.0, max: 2.0 },
    bounty_multiplier: { min: 1.0, max: 3.0 },
    chaos_protection_threshold: { min: 2, max: 6 },
    knowledge_bonus_mult: { min: 1.0, max: 3.0 },
    bomb_discount_min: { min: 0.5, max: 1.0 },
  } as Record<string, { min: number; max: number }>,
  /** Macro vs aggro balance: look at this many live matches, and act only past this win rate. */
  archetype: { MIN_MATCHES: 100, WINDOW: 200, MAX_WIN_RATE: 0.55 },
});
/** The Director's live tuning (mirror of DIRECTOR_LIMITS in bot-ai.js; a unit test keeps them equal). */
export const DIRECTOR_TUNING_DEFAULTS = Object.freeze({
  shield_tax_max: 1.6,
  bounty_multiplier: 2,
  chaos_protection_threshold: 3,
  knowledge_bonus_mult: 2,
  bomb_discount_min: 0.7,
});
export type DirectorTuning = { -readonly [K in keyof typeof DIRECTOR_TUNING_DEFAULTS]: number };

export interface RollbackComparisonReport {
  old_version: string;
  new_version: string;
  old_metrics: FairnessMetrics;
  new_metrics: FairnessMetrics;
  deltas: {
    comeback_rate: number;
    bomb_buyer_win_rate: number;
    mid_game_quit_rate: number;
  };
  sample_sufficient: boolean;
  should_rollback: boolean;
  reasons: string[];
}

export interface DirectorExperiment {
  id: number;
  param_name: string;
  old_value: unknown;
  proposed_value: unknown;
  min_clamp: number | null;
  max_clamp: number | null;
  reason: string;
  sim_result_json: Record<string, unknown> | null;
  status: ExperimentStatus;
  outcome_note: string | null;
  created_at: string;
  decided_at: string | null;
}

export interface ProposeExperimentInput {
  param_name: string;
  old_value: unknown;
  proposed_value: unknown;
  min_clamp?: number | null;
  max_clamp?: number | null;
  reason: string;
  sim_result_json?: Record<string, unknown> | null;
}

export type SqlExecutor = (
  query: string,
  params?: unknown[],
) => Promise<Record<string, unknown>[]>;

let customExecutor: SqlExecutor | null = null;

// In-memory fallback store used only when DATABASE_URL is absent
const memoryMatchLogs: Array<MatchTelemetryPayload & { created_at: string }> = [];
const memoryExperiments: DirectorExperiment[] = [];
let memoryExpSeq = 1;

let telemetryBackoffUntil = 0;
let telemetryUnreachableLogged = false;
const TELEMETRY_RETRY_BACKOFF_MS = 60_000;

function isConnError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { message?: string; code?: string; sourceError?: unknown; cause?: unknown };
  const msg = String(e.message ?? '');
  const code = String(e.code ?? '');
  if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'EAI_AGAIN', 'ECONNRESET'].includes(code)) return true;
  if (/fetch failed|error connecting to database|econnrefused|enotfound|etimedout/i.test(msg)) return true;
  if (e.sourceError && isConnError(e.sourceError)) return true;
  if (e.cause && isConnError(e.cause)) return true;
  return false;
}

export function configureTelemetryDao(options: {
  executor?: SqlExecutor | null;
  resetMemory?: boolean;
}) {
  if (options.executor !== undefined) {
    customExecutor = options.executor;
    telemetryBackoffUntil = 0;
    telemetryUnreachableLogged = false;
  }
  if (options.resetMemory) {
    memoryMatchLogs.length = 0;
    memoryExperiments.length = 0;
    memoryExpSeq = 1;
  }
}

function getExecutor(): SqlExecutor | null {
  if (customExecutor) return customExecutor;
  if (Date.now() < telemetryBackoffUntil) return null;
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  try {
    new URL(url);
  } catch {
    return null;
  }
  const sql = neon(url);
  return async (query: string, params: unknown[] = []) => {
    try {
      const rows = await sql(query, params);
      return rows as Record<string, unknown>[];
    } catch (err) {
      if (isConnError(err)) {
        telemetryBackoffUntil = Date.now() + TELEMETRY_RETRY_BACKOFF_MS;
        if (!telemetryUnreachableLogged) {
          telemetryUnreachableLogged = true;
          console.info('[telemetry-dao] Optional Postgres unreachable; using in-memory fallback.');
        }
      }
      throw err;
    }
  };
}

/**
 * Fire-and-forget match recorder. Catches and logs all errors so DB issues
 * never slow down or break a game room.
 */
export async function recordMatchLog(payload: MatchTelemetryPayload): Promise<void> {
  try {
    const exec = getExecutor();
    if (!exec) {
      memoryMatchLogs.unshift({
        ...payload,
        created_at: new Date().toISOString(),
      });
      if (memoryMatchLogs.length > 500) memoryMatchLogs.length = 500;
      return;
    }

    await exec(
      `INSERT INTO match_logs (
         room_code, mode, player_count, winner_id, rules_version, summary_json
       ) VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
      [
        payload.room_code,
        payload.mode,
        payload.player_count,
        payload.winner_id,
        payload.rules_version,
        JSON.stringify(payload.summary_json),
      ],
    );
  } catch (err) {
    console.error('[telemetry-dao] recordMatchLog failed (non-blocking):', err);
  }
}

/**
 * Pure deterministic fairness computation across a list of match records.
 */
export function computeFairnessMetrics(
  records: Array<{ winner_id: string | null; summary_json: MatchSummaryJson }>,
): FairnessMetrics {
  const total_matches = records.length;
  if (total_matches === 0) {
    return {
      total_matches: 0,
      comeback_rate_500_behind_card10: 0,
      bomb_buyer_win_rate: 0,
      mid_game_quit_rate: 0,
      quits_after_time_steal: 0,
      quits_after_ink_bomb: 0,
    };
  }

  let eligibleComebackMatches = 0;
  let comebackWins = 0;

  let bombBuyerAppearances = 0;
  let bombBuyerWins = 0;

  let totalPlayerSeats = 0;
  let midGameQuits = 0;
  let quits_after_time_steal = 0;
  let quits_after_ink_bomb = 0;

  for (const rec of records) {
    const players = rec.summary_json?.players ?? [];
    if (!players.length) continue;

    // 1. Comeback rate when >= 500 pts behind the leader at Card 10 start
    const withCard10 = players.filter((p) => typeof p.card10StartScore === 'number');
    if (withCard10.length >= 2) {
      const leaderCard10 = Math.max(...withCard10.map((p) => p.card10StartScore!));
      const trailing500 = withCard10.filter((p) => leaderCard10 - p.card10StartScore! >= 500);
      if (trailing500.length > 0) {
        eligibleComebackMatches += 1;
        if (rec.winner_id && trailing500.some((p) => p.id === rec.winner_id)) {
          comebackWins += 1;
        }
      }
    }

    // 2. Bomb buyer win rate & 3. Mid-game quits
    for (const p of players) {
      totalPlayerSeats += 1;
      if ((p.bombsBought ?? 0) > 0) {
        bombBuyerAppearances += 1;
        if (rec.winner_id && p.id === rec.winner_id) {
          bombBuyerWins += 1;
        }
      }
      if (typeof p.quitRound === 'number' && p.quitRound > 0) {
        midGameQuits += 1;
        if (p.quitAfterEffect === 'time_steal') quits_after_time_steal += 1;
        if (p.quitAfterEffect === 'ink_bomb') quits_after_ink_bomb += 1;
      }
    }
  }

  const round4 = (num: number) => Number(num.toFixed(4));

  return {
    total_matches,
    comeback_rate_500_behind_card10:
      eligibleComebackMatches > 0 ? round4(comebackWins / eligibleComebackMatches) : 0,
    bomb_buyer_win_rate:
      bombBuyerAppearances > 0 ? round4(bombBuyerWins / bombBuyerAppearances) : 0,
    mid_game_quit_rate:
      totalPlayerSeats > 0 ? round4(midGameQuits / totalPlayerSeats) : 0,
    quits_after_time_steal,
    quits_after_ink_bomb,
  };
}

/**
 * Classify a seat from its game counters. Pure.
 * - aggro: at least 35 percent of its points came from bombs, steals and bounties, or it played chaos heavily
 *   (1.5+ bombs/spins/hits per card) while answering under 60 percent right.
 * - macro: under 15 percent chaos points, little chaos play (under 0.8 per card) and at least half its answers right.
 * - hybrid: everything in between.
 */
export function classifyArchetype(p: Partial<PlayerMatchSummary>): Archetype {
  const macro = Math.max(0, Number(p.macroPts ?? 0));
  const aggro = Math.max(0, Number(p.aggroPts ?? 0));
  const share = macro + aggro > 0 ? aggro / (macro + aggro) : 0;
  const cards = Math.max(1, Number(p.cardsPlayed ?? 0));
  const chaosPerCard = (Number(p.bombsBought ?? 0) + Number(p.spinsMade ?? 0) + Number(p.chaosHitsLanded ?? 0)) / cards;
  const accuracy = Number(p.correctAnswers ?? 0) / cards;
  if (share >= 0.35 || (chaosPerCard >= 1.5 && accuracy < 0.6)) return 'aggro';
  if (share < 0.15 && chaosPerCard < 0.8 && accuracy >= 0.5) return 'macro';
  return 'hybrid';
}
export interface ArchetypeMatchupMetrics {
  total_matches: number;
  /** Matches with at least one macro seat and one aggro seat. */
  matchups: number;
  macro_wins: number;
  aggro_wins: number;
  /** Head to head: macro_wins / (macro_wins + aggro_wins), and the same for aggro. 0.5 each is the target. */
  macro_win_rate: number;
  aggro_win_rate: number;
  sample_sufficient: boolean;
}
/** Macro vs aggro win rates over match records. Seats without an archetype are classified from their counters. Pure. */
export function computeArchetypeMatchup(
  records: Array<{ winner_id: string | null; summary_json: MatchSummaryJson }>,
  minMatchups: number = DIRECTOR_GUARDRAILS.archetype.MIN_MATCHES,
): ArchetypeMatchupMetrics {
  let matchups = 0, macro_wins = 0, aggro_wins = 0;
  for (const rec of records) {
    const players = rec.summary_json?.players ?? [];
    const kinds = new Map(players.map((p) => [p.id, p.archetype ?? classifyArchetype(p)] as const));
    const has = (k: Archetype) => [...kinds.values()].includes(k);
    if (!has('macro') || !has('aggro')) continue;
    matchups += 1;
    const w = rec.winner_id ? kinds.get(rec.winner_id) : undefined;
    if (w === 'macro') macro_wins += 1;
    else if (w === 'aggro') aggro_wins += 1;
  }
  const decided = macro_wins + aggro_wins;
  const r4 = (n: number) => Number(n.toFixed(4));
  return {
    total_matches: records.length,
    matchups,
    macro_wins,
    aggro_wins,
    macro_win_rate: decided ? r4(macro_wins / decided) : 0,
    aggro_win_rate: decided ? r4(aggro_wins / decided) : 0,
    sample_sufficient: matchups >= minMatchups,
  };
}
export async function getArchetypeReport(windowMatches: number = DIRECTOR_GUARDRAILS.archetype.WINDOW): Promise<ArchetypeMatchupMetrics> {
  const limit = Math.max(1, Math.min(2000, Math.floor(windowMatches)));
  const exec = getExecutor();
  if (!exec) return computeArchetypeMatchup(memoryMatchLogs.filter((m) => m.mode === 'live').slice(0, limit));
  const rows = await exec(
    `SELECT winner_id, summary_json
     FROM match_logs
     WHERE mode = 'live'
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit],
  );
  return computeArchetypeMatchup(rows.map((r) => ({
    winner_id: r.winner_id != null ? String(r.winner_id) : null,
    summary_json: typeof r.summary_json === 'string' ? (JSON.parse(r.summary_json) as MatchSummaryJson) : (r.summary_json as MatchSummaryJson),
  })));
}
/**
 * Plan clamped tuning tweaks when either archetype wins more than 55 percent of head-to-head matches. Pure: it only
 * returns proposals (each inside DIRECTOR_GUARDRAILS.clamps); nothing changes live until a person approves one.
 * - macro too strong: a bigger bounty on #1 and a higher shield tax ceiling.
 * - aggro too strong: a bigger knowledge card and an earlier chaos guard.
 */
export function planArchetypeTuning(m: ArchetypeMatchupMetrics, current: DirectorTuning = { ...DIRECTOR_TUNING_DEFAULTS }): ProposeExperimentInput[] {
  const max = DIRECTOR_GUARDRAILS.archetype.MAX_WIN_RATE;
  if (!m.sample_sufficient) return [];
  const out: ProposeExperimentInput[] = [];
  const step = (param: keyof DirectorTuning, delta: number, reason: string) => {
    const c = DIRECTOR_GUARDRAILS.clamps[param]!;
    const old = current[param];
    const next = Number(Math.min(c.max, Math.max(c.min, old + delta)).toFixed(3));
    if (next === old) return;
    out.push({ param_name: param, old_value: old, proposed_value: next, min_clamp: c.min, max_clamp: c.max, reason, sim_result_json: { ...m } });
  };
  const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
  if (m.macro_win_rate > max) {
    const why = `Macro wins ${pct(m.macro_win_rate)} of ${m.matchups} macro-vs-aggro matches (target 50%, limit ${pct(max)})`;
    step('bounty_multiplier', 0.25, why);
    step('shield_tax_max', 0.1, why);
  } else if (m.aggro_win_rate > max) {
    const why = `Aggro wins ${pct(m.aggro_win_rate)} of ${m.matchups} macro-vs-aggro matches (target 50%, limit ${pct(max)})`;
    step('knowledge_bonus_mult', 0.25, why);
    step('chaos_protection_threshold', -1, why);
  }
  return out;
}
/** Read the archetype report and file any planned tweaks as pending experiments (never auto-applied). */
export async function proposeArchetypeTuning(windowMatches?: number, current?: DirectorTuning): Promise<DirectorExperiment[]> {
  const report = await getArchetypeReport(windowMatches);
  const plans = planArchetypeTuning(report, current);
  const made: DirectorExperiment[] = [];
  for (const p of plans) made.push(await proposeExperiment(p));
  return made;
}
export async function getFairnessReport(
  windowMatches = 200,
  rulesVersion?: string,
): Promise<FairnessMetrics> {
  const limit = Math.max(1, Math.min(2000, Math.floor(windowMatches)));
  const exec = getExecutor();

  if (!exec) {
    const filtered = rulesVersion
      ? memoryMatchLogs.filter((m) => m.rules_version === rulesVersion)
      : memoryMatchLogs;
    return computeFairnessMetrics(filtered.slice(0, limit));
  }

  const rows = rulesVersion
    ? await exec(
        `SELECT winner_id, summary_json
         FROM match_logs
         WHERE mode = 'live' AND rules_version = $2
         ORDER BY created_at DESC
         LIMIT $1`,
        [limit, rulesVersion],
      )
    : await exec(
        `SELECT winner_id, summary_json
         FROM match_logs
         WHERE mode = 'live'
         ORDER BY created_at DESC
         LIMIT $1`,
        [limit],
      );

  const parsed = rows.map((r) => ({
    winner_id: r.winner_id != null ? String(r.winner_id) : null,
    summary_json:
      typeof r.summary_json === 'string'
        ? (JSON.parse(r.summary_json) as MatchSummaryJson)
        : (r.summary_json as MatchSummaryJson),
  }));

  return computeFairnessMetrics(parsed);
}

/** Layer 11: Post-release rollback check comparing new rules_version against old rules_version. */
export async function compareRulesVersions(
  oldVersion: string,
  newVersion: string,
  windowMatches = 200,
  minSamples = DIRECTOR_GUARDRAILS.MIN_MATCHES_FOR_PATTERN,
): Promise<RollbackComparisonReport> {
  const [oldMetrics, newMetrics] = await Promise.all([
    getFairnessReport(windowMatches, oldVersion),
    getFairnessReport(windowMatches, newVersion),
  ]);

  const round4 = (n: number) => Number(n.toFixed(4));
  const deltas = {
    comeback_rate: round4(newMetrics.comeback_rate_500_behind_card10 - oldMetrics.comeback_rate_500_behind_card10),
    bomb_buyer_win_rate: round4(newMetrics.bomb_buyer_win_rate - oldMetrics.bomb_buyer_win_rate),
    mid_game_quit_rate: round4(newMetrics.mid_game_quit_rate - oldMetrics.mid_game_quit_rate),
  };

  const sample_sufficient = oldMetrics.total_matches >= minSamples && newMetrics.total_matches >= minSamples;
  const reasons: string[] = [];

  if (sample_sufficient) {
    if (deltas.mid_game_quit_rate > DIRECTOR_GUARDRAILS.rollbackDeltas.max_quit_rate_increase) {
      reasons.push(`Quit rate worsened by +${(deltas.mid_game_quit_rate * 100).toFixed(1)}pp`);
    }
    if (deltas.bomb_buyer_win_rate > DIRECTOR_GUARDRAILS.rollbackDeltas.max_bomb_win_skew_increase) {
      reasons.push(`Bomb-buyer win skew jumped +${(deltas.bomb_buyer_win_rate * 100).toFixed(1)}pp`);
    }
    if (deltas.comeback_rate < -DIRECTOR_GUARDRAILS.rollbackDeltas.max_comeback_rate_drop) {
      reasons.push(`Comeback rate dropped ${(deltas.comeback_rate * 100).toFixed(1)}pp`);
    }
  }

  return {
    old_version: oldVersion,
    new_version: newVersion,
    old_metrics: oldMetrics,
    new_metrics: newMetrics,
    deltas,
    sample_sufficient,
    should_rollback: sample_sufficient && reasons.length > 0,
    reasons,
  };
}

function validateClamp(
  proposed: unknown,
  minClamp: number | null | undefined,
  maxClamp: number | null | undefined,
): void {
  if (typeof proposed !== 'number' || !Number.isFinite(proposed)) return;
  if (minClamp != null && proposed < minClamp) {
    throw new Error(`PROPOSED_VALUE_BELOW_MIN_CLAMP (${proposed} < ${minClamp})`);
  }
  if (maxClamp != null && proposed > maxClamp) {
    throw new Error(`PROPOSED_VALUE_ABOVE_MAX_CLAMP (${proposed} > ${maxClamp})`);
  }
}

function mapExperimentRow(row: Record<string, unknown>): DirectorExperiment {
  return {
    id: Number(row.id),
    param_name: String(row.param_name),
    old_value: row.old_value,
    proposed_value: row.proposed_value,
    min_clamp: row.min_clamp != null ? Number(row.min_clamp) : null,
    max_clamp: row.max_clamp != null ? Number(row.max_clamp) : null,
    reason: String(row.reason),
    sim_result_json: (row.sim_result_json as Record<string, unknown>) ?? null,
    status: String(row.status) as ExperimentStatus,
    outcome_note: row.outcome_note != null ? String(row.outcome_note) : null,
    created_at: String(row.created_at),
    decided_at: row.decided_at != null ? String(row.decided_at) : null,
  };
}

export async function proposeExperiment(
  input: ProposeExperimentInput,
): Promise<DirectorExperiment> {
  validateClamp(input.proposed_value, input.min_clamp, input.max_clamp);

  const exec = getExecutor();
  if (!exec) {
    const created: DirectorExperiment = {
      id: memoryExpSeq++,
      param_name: input.param_name,
      old_value: input.old_value,
      proposed_value: input.proposed_value,
      min_clamp: input.min_clamp ?? null,
      max_clamp: input.max_clamp ?? null,
      reason: input.reason,
      sim_result_json: input.sim_result_json ?? null,
      status: 'pending',
      outcome_note: null,
      created_at: new Date().toISOString(),
      decided_at: null,
    };
    memoryExperiments.unshift(created);
    return created;
  }

  const rows = await exec(
    `INSERT INTO director_experiments (
       param_name, old_value, proposed_value, min_clamp, max_clamp, reason, sim_result_json, status
     ) VALUES ($1, $2::jsonb, $3::jsonb, $4, $5, $6, $7::jsonb, 'pending')
     RETURNING *`,
    [
      input.param_name,
      JSON.stringify(input.old_value),
      JSON.stringify(input.proposed_value),
      input.min_clamp ?? null,
      input.max_clamp ?? null,
      input.reason,
      input.sim_result_json ? JSON.stringify(input.sim_result_json) : null,
    ],
  );

  return mapExperimentRow(rows[0]!);
}

export async function listPendingExperiments(): Promise<DirectorExperiment[]> {
  const exec = getExecutor();
  if (!exec) {
    return memoryExperiments.filter((e) => e.status === 'pending');
  }

  const rows = await exec(
    `SELECT * FROM director_experiments
     WHERE status = 'pending'
     ORDER BY created_at DESC`,
  );
  return rows.map(mapExperimentRow);
}

const ALLOWED_TRANSITIONS: Record<ExperimentStatus, ExperimentStatus[]> = {
  pending: ['approved', 'rejected'],
  approved: ['reverted'],
  rejected: [],
  reverted: [],
};

export async function markExperimentStatus(
  id: number,
  nextStatus: Exclude<ExperimentStatus, 'pending'>,
  outcomeNote?: string,
): Promise<DirectorExperiment> {
  const exec = getExecutor();

  if (!exec) {
    const exp = memoryExperiments.find((e) => e.id === id);
    if (!exp) throw new Error(`EXPERIMENT_NOT_FOUND (${id})`);
    if (!ALLOWED_TRANSITIONS[exp.status].includes(nextStatus)) {
      throw new Error(`INVALID_STATUS_TRANSITION (${exp.status} -> ${nextStatus})`);
    }
    if (nextStatus === 'approved') {
      validateClamp(exp.proposed_value, exp.min_clamp, exp.max_clamp);
    }
    exp.status = nextStatus;
    exp.outcome_note = outcomeNote ?? exp.outcome_note;
    exp.decided_at = new Date().toISOString();
    return exp;
  }

  const existingRows = await exec(
    `SELECT * FROM director_experiments WHERE id = $1 LIMIT 1`,
    [id],
  );
  if (!existingRows.length) throw new Error(`EXPERIMENT_NOT_FOUND (${id})`);

  const current = mapExperimentRow(existingRows[0]!);
  if (!ALLOWED_TRANSITIONS[current.status].includes(nextStatus)) {
    throw new Error(`INVALID_STATUS_TRANSITION (${current.status} -> ${nextStatus})`);
  }
  if (nextStatus === 'approved') {
    validateClamp(current.proposed_value, current.min_clamp, current.max_clamp);
  }

  const updatedRows = await exec(
    `UPDATE director_experiments
     SET status = $2,
         outcome_note = COALESCE($3, outcome_note),
         decided_at = now()
     WHERE id = $1
     RETURNING *`,
    [id, nextStatus, outcomeNote ?? null],
  );

  return mapExperimentRow(updatedRows[0]!);
}

/** Layer 10: Attach offline replay simulation output (sim_result_json) before human approval. */
export async function updateExperimentSimResult(
  id: number,
  simResultJson: Record<string, unknown>,
): Promise<DirectorExperiment> {
  const exec = getExecutor();
  if (!exec) {
    const exp = memoryExperiments.find((e) => e.id === id);
    if (!exp) throw new Error(`EXPERIMENT_NOT_FOUND (${id})`);
    exp.sim_result_json = simResultJson;
    return exp;
  }

  const rows = await exec(
    `UPDATE director_experiments
     SET sim_result_json = $2::jsonb
     WHERE id = $1
     RETURNING *`,
    [id, JSON.stringify(simResultJson)],
  );
  if (!rows.length) throw new Error(`EXPERIMENT_NOT_FOUND (${id})`);
  return mapExperimentRow(rows[0]!);
}

/** Layer 14: Read decided experiments as a learned-rules log so future cycles remember outcomes. */
export async function listLearnedRules(limit = 50): Promise<DirectorExperiment[]> {
  const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
  const exec = getExecutor();
  if (!exec) {
    return memoryExperiments
      .filter((e) => e.status !== 'pending')
      .slice(0, safeLimit);
  }

  const rows = await exec(
    `SELECT * FROM director_experiments
     WHERE status <> 'pending'
     ORDER BY decided_at DESC NULLS LAST, created_at DESC
     LIMIT $1`,
    [safeLimit],
  );
  return rows.map(mapExperimentRow);
}
