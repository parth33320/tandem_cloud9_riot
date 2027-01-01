-- Shared Japanese/Chinese words (JMdict + CC-CEDICT, both CC BY-SA 4.0; see NOTICE), plus the 340 curated words
-- and community words. Compact for the Neon Free Tier (0.5 GB): short trimmed glosses, no full-text indexes.
-- Dense SERIAL ids let the server draw random words with index probes instead of ORDER BY RANDOM().
-- Idempotent: safe to run again. Applied by scripts/import-shared-words.ts.
CREATE TABLE IF NOT EXISTS words (
  id          SERIAL PRIMARY KEY,
  kanji       TEXT NOT NULL,                 -- Japanese written form
  zh_form     TEXT NOT NULL,                 -- Simplified Chinese form
  zh_trad     TEXT,                          -- Traditional form, only when it differs
  norm_key    TEXT NOT NULL,                 -- canonical (Simplified) key used to dedupe Shinjitai/Trad/Simp variants
  jp_reading  TEXT NOT NULL,                 -- romaji
  zh_pinyin   TEXT NOT NULL,                 -- tone-marked pinyin
  ja_meaning  TEXT NOT NULL,                 -- concise English gloss
  zh_meaning  TEXT NOT NULL,
  relation    TEXT NOT NULL CHECK (relation IN ('false_friend', 'partial', 'true_friend')),
  freq_tier   SMALLINT NOT NULL DEFAULT 3,   -- 1 common, 2 medium, 3 rare
  source      TEXT NOT NULL DEFAULT 'lexicon' CHECK (source IN ('curated', 'lexicon', 'community')),
  fun_fact    TEXT,
  ja_clue     TEXT,                          -- English fill-in-the-blank hint for the Japanese meaning
  zh_clue     TEXT,                          -- English fill-in-the-blank hint for the Chinese meaning
  clue_status TEXT NOT NULL DEFAULT 'none' CHECK (clue_status IN ('none', 'pending', 'ready', 'failed')),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (kanji, zh_form)
);
-- How each character is written, for the Observe lifeline and the Word Journal (scripts/import-glyphs.ts).
-- components_json: { "label": "paper", "parts": [{ "ch": "糸", "label": "thread", "icon": "thread" }, ...] }
-- strokes_json:    { "v": "0 0 109 109", "w": 3.2, "p": ["M..", ...] }  (one centerline path per stroke, in order)
-- Only characters used by the words (and the 340 curated words) are stored: a few MB at most.
CREATE TABLE IF NOT EXISTS glyphs (
  ch              TEXT PRIMARY KEY,
  components_json JSONB NOT NULL,
  strokes_json    JSONB NOT NULL
);
-- Resumable hint enrichment: the next batch of false / half friends without sentences.
CREATE INDEX IF NOT EXISTS idx_words_clues_todo
  ON words (relation, id)
  WHERE clue_status = 'none' AND relation IN ('false_friend', 'partial');
