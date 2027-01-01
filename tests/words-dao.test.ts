import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DB_ID_OFFSET, configureWordsDao, drawDailyWords, drawWords, drawWithFallback, rowToWord, enrichInBackground, wordsDaoStats,
} from '../src/server/db/words-dao.ts';
import { BoundedHintCache, configureHintsDao, getHintByWordKey, warmupHintCache } from '../src/server/db/hints-dao.ts';
import { WORDS } from '../src/client/lib/words.ts';
// The server's random draw from the Neon `words` table (mocked SQL), its 340-word fallback, and lazy hint enrichment.
type Row = Record<string, unknown>;
const mkRow = (id: number, over: Row = {}): Row => ({
  id, kanji: `字${id}`, zh_form: `字${id}`, zh_trad: null, jp_reading: 'ji', zh_pinyin: 'zì', ja_meaning: `meaning ja ${id}`, zh_meaning: `meaning zh ${id}`,
  relation: 'false_friend', source: 'lexicon', fun_fact: null, ja_clue: null, zh_clue: null, clue_status: 'none', ...over,
});
/** A fake `words` table with ids min..max (some gaps), answering the queries words-dao sends. */
function fakeDb(ids: number[], opts: { fail?: Error; rows?: (id: number) => Row } = {}) {
  const table = new Map(ids.map((id) => [id, (opts.rows ?? mkRow)(id)]));
  const log: string[] = [];
  const exec = async (sql: string, params: unknown[] = []) => {
    log.push(sql.replace(/\s+/g, ' ').trim());
    if (opts.fail) throw opts.fail;
    if (/ORDER BY RANDOM\(\)/i.test(sql)) throw new Error('full-table random scan is not allowed');
    if (/min\(id\)/i.test(sql)) { const s = [...table.keys()].sort((a, b) => a - b); return [{ min: s[0] ?? null, max: s.at(-1) ?? null, n: s.length }]; }
    if (/unnest\(\$1::int\[\]\)/i.test(sql)) {
      const probes = params[0] as number[], exclude = new Set(params[1] as number[]);
      const sorted = [...table.keys()].sort((a, b) => a - b);
      return probes.map((p) => sorted.find((id) => id >= p && !exclude.has(id))).filter((id): id is number => id !== undefined).map((id) => table.get(id)!);
    }
    if (/FROM words WHERE NOT \(id = ANY/i.test(sql.replace(/\s+/g, ' '))) {
      const exclude = new Set(params[0] as number[]);
      return [...table.values()].filter((r) => !exclude.has(r['id'] as number)).slice(0, params[1] as number);
    }
    if (/SET clue_status = 'pending'/.test(sql)) { const r = table.get(params[0] as number); if (r && r['clue_status'] === 'none') { r['clue_status'] = 'pending'; return [{ id: r['id'] }]; } return []; }
    if (/SET ja_clue/.test(sql)) { const r = table.get(params[0] as number)!; Object.assign(r, { ja_clue: params[1], zh_clue: params[2], fun_fact: params[3] ?? r['fun_fact'], clue_status: 'ready' }); return []; }
    if (/SET clue_status = 'failed'/.test(sql)) { table.get(params[0] as number)!['clue_status'] = 'failed'; return []; }
    throw new Error(`unexpected SQL: ${sql}`);
  };
  return { exec, log, table };
}
let seq = 0;
const rng = () => { seq = (seq * 9301 + 49297) % 233280; return seq / 233280; };

test('a DB row becomes the Word the game uses: ids never clash with built-in or community words, relations map, clues only when ready', () => {
  const w = rowToWord(mkRow(7));
  assert.equal(w.id, DB_ID_OFFSET + 7);
  assert.equal(w.relation, 'false');
  assert.equal(w.form, '字7'); assert.equal(w.zhForm, '字7'); assert.equal(w.ja, 'meaning ja 7');
  assert.equal(w.clues, undefined, 'no clues until they are ready (the card uses its safe fallback hint)');
  assert.ok(w.facts[0]!.length > 10, 'a neutral fact line');
  const cur = rowToWord(mkRow(5, { source: 'curated', relation: 'partial', clue_status: 'ready', ja_clue: 'She read the _____ slowly at breakfast.', zh_clue: 'He watched the _____ on TV every night.', fun_fact: 'A fact.' }));
  assert.equal(cur.id, 5, 'curated rows keep their word-pool id');
  assert.equal(cur.relation, 'partial');
  assert.deepEqual(cur.clues, ['She read the _____ slowly at breakfast.', 'He watched the _____ on TV every night.']);
  assert.deepEqual(cur.facts, ['A fact.']);
  assert.equal(rowToWord(mkRow(8, { relation: 'true_friend' })).relation, 'true');
  assert.equal(rowToWord(mkRow(9, { zh_trad: '字九' })).zhForm, '字9', 'the Simplified form is shown to Chinese-direction players');
});

test('random draw: count distinct words, never a seen one, with index probes (no ORDER BY RANDOM()), and bounds cached', async () => {
  const ids = Array.from({ length: 400 }, (_, i) => 1000 + i * 3);
  const db = fakeDb(ids);
  let now = 1_000_000;
  configureWordsDao({ executor: db.exec, now: () => now });
  const seen = [DB_ID_OFFSET + 1000, DB_ID_OFFSET + 1003, DB_ID_OFFSET + 1006];
  const got = await drawWords(10, seen, rng);
  assert.equal(got.length, 10);
  assert.equal(new Set(got.map((w) => w.id)).size, 10, 'distinct');
  for (const w of got) assert.ok(!seen.includes(w.id), 'never a seen word');
  assert.ok(db.log.every((q) => !/ORDER BY RANDOM/i.test(q)));
  const boundsQueries = () => db.log.filter((q) => /min\(id\)/i.test(q)).length;
  await drawWords(5, [], rng);
  assert.equal(boundsQueries(), 1, 'bounds cached');
  now += 6 * 60_000;
  await drawWords(5, [], rng);
  assert.equal(boundsQueries(), 2, 'bounds refreshed after 5 minutes');
  // it really is random: two draws differ
  const a = (await drawWords(10, [], rng)).map((w) => w.id).join(), b = (await drawWords(10, [], rng)).map((w) => w.id).join();
  assert.notEqual(a, b);
});

test('a sparse table is topped up with one fallback query; asking for more than it has returns what there is', async () => {
  const db = fakeDb([1, 2, 50_000]);
  configureWordsDao({ executor: db.exec, now: () => 1 });
  const got = await drawWords(3, [], () => 0.999);
  assert.equal(got.length, 3);
  assert.equal((await drawWords(10, [], rng)).length, 3);
});

test('no DATABASE_URL, an empty table or a DB error: drawWords gives nothing, and drawWithFallback fills from the 340 built-in words', async () => {
  const saved = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    configureWordsDao({ executor: null });
    assert.deepEqual(await drawWords(5, [], rng), []);
    const deck = await drawWithFallback(10, [WORDS[0]!.id], rng);
    assert.equal(deck.length, 10);
    assert.ok(deck.every((w) => WORDS.includes(w) && w.id !== WORDS[0]!.id));
    assert.equal(new Set(deck.map((w) => w.id)).size, 10);
    configureWordsDao({ executor: fakeDb([]).exec });
    assert.deepEqual(await drawWords(5, [], rng), [], 'an empty table');
    const down = fakeDb([1, 2, 3], { fail: Object.assign(new Error('fetch failed'), { code: 'ECONNREFUSED' }) });
    configureWordsDao({ executor: down.exec, now: () => 5 });
    assert.deepEqual(await drawWords(5, [], rng), [], 'a DB error is not thrown into the game');
    assert.equal(wordsDaoStats().backoff, true, 'it backs off after a connection error');
    const mixed = fakeDb([1, 2]);
    configureWordsDao({ executor: mixed.exec, now: () => 5 });
    const topped = await drawWithFallback(6, [], rng);
    assert.equal(topped.length, 6);
    assert.equal(topped.filter((w) => w.id >= DB_ID_OFFSET).length, 2, 'DB words first, then built-in ones');
  } finally { if (saved !== undefined) process.env.DATABASE_URL = saved; }
});

test('the daily draw is the same for everyone on the same day, and different on another day', async () => {
  const db = fakeDb(Array.from({ length: 500 }, (_, i) => i + 1));
  configureWordsDao({ executor: db.exec, now: () => 1 });
  const a = (await drawDailyWords(812, 5)).map((w) => w.id), b = (await drawDailyWords(812, 5)).map((w) => w.id), c = (await drawDailyWords(813, 5)).map((w) => w.id);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(new Set(a).size, 5);
});

test('lazy hint enrichment: one background job per word, capped per minute, saved to the DB, never blocking the draw', async () => {
  const db = fakeDb([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  let calls = 0, release: () => void = () => {};
  const gate = new Promise<void>((r) => { release = r; });
  configureWordsDao({
    executor: db.exec, now: () => 1, apiKey: async () => 'test-key', perMinute: 3,
    generate: async (w) => { calls++; await gate; return { ja_clue: `He mailed the _____ on Monday for ${w.form.length} reasons.`, zh_clue: 'We ran out of _____ in the upstairs bathroom.', fun_fact: 'A fact.' }; },
  });
  const words = [1, 2, 3, 4, 5].map((i) => rowToWord(db.table.get(i)!));
  const t0 = Date.now();
  const started = enrichInBackground([...words, words[0]!]);
  assert.ok(Date.now() - t0 < 50, 'returns at once');
  assert.equal(started, 3, 'at most 3 this minute, and the same word once');
  release();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(calls, 3);
  assert.equal(db.table.get(1)!['clue_status'], 'ready');
  assert.match(String(db.table.get(1)!['ja_clue']), /_____/);
  assert.equal(db.table.get(5)!['clue_status'], 'none', 'over the cap: left for later');
  // true friends and words that are ready need nothing
  configureWordsDao({ executor: db.exec, now: () => 120_000, apiKey: async () => 'k', perMinute: 5, generate: async () => null });
  assert.equal(enrichInBackground([rowToWord(mkRow(99, { relation: 'true_friend' })), rowToWord(db.table.get(1)!)]), 0);
  // a failed generation marks the row failed (the CLI retries it); no key: nothing starts
  assert.equal(enrichInBackground([rowToWord(db.table.get(6)!)]), 1);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(db.table.get(6)!['clue_status'], 'failed');
  configureWordsDao({ executor: db.exec, now: () => 240_000, apiKey: async () => undefined, perMinute: 5 });
  assert.equal(enrichInBackground([rowToWord(db.table.get(7)!)]), 1, 'a job is queued');
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(db.table.get(7)!['clue_status'], 'none', 'without a key nothing is claimed');
});

test('hint cache: bounded (least recently used goes first), expires, and the startup warmup never loads the whole table', async () => {
  const c = new BoundedHintCache(3, 1000);
  const hint = (k: string) => ({ word_key: k, target_lang: 'ja' as const, is_false_friend: false, short_hint: 'h', fill_blank_prompt: 'p', answer_token: 'a', trap_note: null });
  let now = 0;
  c.clock = () => now;
  await c.set('a', hint('a')); await c.set('b', hint('b')); await c.set('c', hint('c'));
  await c.get('a:ja');
  await c.set('d', hint('d'));
  assert.equal(c.size, 3);
  assert.equal(await c.get('b:ja'), null, 'b was the least recently used');
  assert.ok(await c.get('a:ja'));
  now = 5000;
  assert.equal(await c.get('a:ja'), null, 'expired');
  const queries: Array<{ sql: string; params: unknown[] }> = [];
  configureHintsDao({ cache: new BoundedHintCache(2000), executor: async (sql, params = []) => { queries.push({ sql, params }); return []; } });
  await warmupHintCache('ja');
  assert.match(queries[0]!.sql, /LIMIT \$2/);
  assert.ok((queries[0]!.params[1] as number) <= 2000, 'warmup is capped at the cache size');
  await getHintByWordKey('x');
  assert.match(queries[1]!.sql, /WHERE word_key = \$1 AND target_lang = \$2/, 'indexed single-key lookups');
});
