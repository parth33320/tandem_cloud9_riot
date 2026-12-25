CREATE TABLE IF NOT EXISTS word_hints (
  id BIGSERIAL PRIMARY KEY,
  word_key TEXT NOT NULL,
  target_lang TEXT NOT NULL CHECK (target_lang IN ('ja', 'zh')),
  UNIQUE (word_key, target_lang),
  is_false_friend BOOLEAN NOT NULL DEFAULT false,
  short_hint TEXT NOT NULL,
  fill_blank_prompt TEXT NOT NULL,
  answer_token TEXT NOT NULL,
  trap_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_word_hints_target_lang_false_friend
  ON word_hints (target_lang, is_false_friend);
