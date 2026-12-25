CREATE TABLE IF NOT EXISTS match_logs (
  id BIGSERIAL PRIMARY KEY,
  room_code TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('live', 'practice', 'daily')),
  player_count INT NOT NULL,
  winner_id TEXT,
  rules_version TEXT NOT NULL,
  summary_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_match_logs_created_at
  ON match_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_match_logs_mode_version
  ON match_logs (mode, rules_version);

CREATE TABLE IF NOT EXISTS director_experiments (
  id BIGSERIAL PRIMARY KEY,
  param_name TEXT NOT NULL,
  old_value JSONB NOT NULL,
  proposed_value JSONB NOT NULL,
  min_clamp NUMERIC,
  max_clamp NUMERIC,
  reason TEXT NOT NULL,
  sim_result_json JSONB,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'reverted')),
  outcome_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_director_experiments_status
  ON director_experiments (status, created_at DESC);
