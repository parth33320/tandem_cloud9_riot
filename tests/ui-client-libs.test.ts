import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, THEMES, loadStoredSettings, sanitizeSettings } from '../src/client/lib/settings.tsx';
import { seatChannel, tableChannel, watcherChannel, wordOf } from '../src/client/lib/room.ts';
import { WORDS, dealReverseRecall, dealRound, dealWord, optionSet, realClue, reverseEligible, setFor, validateWord } from '../src/client/lib/content.ts';
import { splitMeaning, hash } from '../src/client/lib/words.ts';
import { safeRedirect } from '../src/client/lib/guard.ts';
import { percent, untilNext } from '../src/client/lib/daily.ts';
import { BASE_POINTS, HINT_COST, eliminated, pointsFor, streakBonus } from '../src/client/lib/hints.ts';
import { DEFAULT_AVATAR } from '../src/client/components/horror/art.tsx';
// Client libraries: settings storage, the room view helpers, the word pool and its card dealing, and small helpers.
const store = (raw: string | null, throws = false) => ({ getItem: () => { if (throws) throw new Error('blocked'); return raw; } });

test('settings: defaults, and a blocked or broken localStorage falls back to them', () => {
  assert.deepEqual(loadStoredSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(loadStoredSettings(store(null)), DEFAULT_SETTINGS);
  assert.deepEqual(loadStoredSettings(store('{not json')), DEFAULT_SETTINGS);
  assert.deepEqual(loadStoredSettings(store('x', true)), DEFAULT_SETTINGS);
  assert.deepEqual(loadStoredSettings(store('null')), DEFAULT_SETTINGS);
  assert.equal(DEFAULT_SETTINGS.noFlash, false);
  assert.equal(DEFAULT_SETTINGS.muted, false);
  assert.equal(DEFAULT_SETTINGS.theme, 'felt');
  assert.equal(DEFAULT_SETTINGS.dir, 'zh2ja');
});

test('settings: stored values are kept when valid and replaced by defaults when not', () => {
  const ok = loadStoredSettings(store(JSON.stringify({ name: 'Kumo', theme: 'neon', muted: true, noFlash: true, dir: 'en', horrorMode: true, avatar: { hair: 3 } })));
  assert.equal(ok.name, 'Kumo'); assert.equal(ok.theme, 'neon'); assert.equal(ok.muted, true); assert.equal(ok.noFlash, true); assert.equal(ok.dir, 'en'); assert.equal(ok.horrorMode, true);
  assert.deepEqual(ok.avatar, { ...DEFAULT_AVATAR, hair: 3 });
  const bad = sanitizeSettings({ theme: 'bogus', muted: 'yes', noFlash: 1, dir: 'fr', name: 42, readCard: 'no', avatar: { hair: 99, skin: -1, style: 'x', hat: 2.5 } });
  assert.equal(bad.theme, 'felt');
  assert.equal(bad.muted, false);
  assert.equal(bad.noFlash, false);
  assert.equal(bad.dir, 'zh2ja');
  assert.equal(bad.name, '');
  assert.equal(bad.readCard, true);
  assert.deepEqual(bad.avatar, DEFAULT_AVATAR);
  assert.equal(sanitizeSettings({ name: 'x'.repeat(200) }).name.length <= 40, true, 'names are capped');
  for (const t of THEMES) assert.equal(sanitizeSettings({ theme: t.id }).theme, t.id);
});

test('room helpers: a broken snapshot still gives a word, and channel names are safe', () => {
  assert.equal(wordOf({} as any), WORDS[0]);
  assert.equal(wordOf({ word: WORDS[3] } as any), WORDS[3]);
  assert.equal(tableChannel('AB-1!'), 'tandem_AB1');
  assert.equal(watcherChannel('AB1'), 'tandem_AB1_w');
  assert.equal(seatChannel('AB1', 'p x/1'), 'tandem_AB1_p_px1');
});

test('the word pool: every word is complete, and relations agree with the meanings', () => {
  const ids = new Set<number>();
  for (const w of WORDS) {
    for (const k of ['form', 'zhForm', 'reading', 'pinyin', 'ja', 'zh', 'relation', 'category'] as const) assert.ok(String(w[k] ?? '').trim(), `${w.id} ${k}`);
    assert.ok(w.facts.length && w.facts[0]!.trim(), `${w.id} fact`);
    assert.ok(['true', 'false', 'partial'].includes(w.relation));
    assert.ok(!ids.has(w.id), `duplicate id ${w.id}`); ids.add(w.id);
    if (w.relation === 'true') assert.equal(w.ja, w.zh, `${w.form} true friend shares a meaning`);
  }
  assert.deepEqual(splitMeaning('JP: letter; ZH: toilet paper.'), { ja: 'letter', zh: 'toilet paper' });
  assert.deepEqual(splitMeaning('school;'), { ja: 'school', zh: 'school' });
  assert.equal(hash('abc'), hash('abc'));
});

test('dealing: four distinct options with the answer in the right place, the trap for false friends, both directions', () => {
  for (let n = 0; n < 60; n++) {
    const c = dealRound(n * 7919);
    for (const set of [c, c.zh]) {
      assert.equal(set.options.length, 4);
      assert.equal(new Set(set.options.map((o) => o.trim().toLowerCase())).size, 4, `distinct ${n}`);
      assert.ok(set.correct >= 0 && set.correct < 4);
      assert.equal(set.drop.length, 2);
      assert.ok(!set.drop.includes(set.correct), 'Eliminate never removes the answer');
    }
    assert.equal(c.options[c.correct], c.word.ja);
    assert.equal(c.zh.options[c.zh.correct], c.word.zh);
    if (c.word.relation !== 'true') assert.ok(c.options.includes(c.word.zh), 'the trap is there');
    assert.equal(setFor(c, 'ja2zh'), c.zh);
    assert.deepEqual(setFor(c, 'zh2ja').options, c.options);
    assert.deepEqual(setFor(c, 'en').options, c.options);
  }
  const avoidFirst = dealRound(0, [WORDS[0]!.id]);
  assert.notEqual(avoidFirst.word.id, WORDS[0]!.id);
  const same = optionSet('Dog', 'dog', ['cat', 'bird', 'fish', 'Dog'], 1, 's');
  assert.equal(same.options.filter((o) => o.toLowerCase() === 'dog').length, 1, 'a trap equal to the answer is not added twice');
  assert.deepEqual(dealWord(WORDS[5]!, WORDS, 9), dealWord(WORDS[5]!, WORDS, 9), 'deterministic');
});

test('Reverse Recall: four distinct CJK choices, the answer included, English prompts with a real blank', () => {
  const eligible = reverseEligible(WORDS);
  assert.ok(eligible.length > 5);
  for (const t of eligible.slice(0, 25)) {
    const r = dealReverseRecall(t, WORDS.slice(0, 6), WORDS, t.id);
    for (const [set, ans] of [[r, t.form], [r.zh, t.zhForm || t.form]] as const) {
      assert.equal(set.options.length, 4);
      assert.equal(new Set(set.options).size, 4);
      assert.equal(set.options[set.correct], ans);
      for (const o of set.options) assert.ok(!/[a-z]/i.test(o), `CJK only: ${o}`);
    }
    assert.ok(realClue(r.prompt) && realClue(r.zh.prompt));
    assert.ok(!r.prompt.includes(t.form), 'the prompt does not show the word');
  }
  assert.equal(realClue('the target word _____ here'), false);
  assert.equal(realClue('no blank here at all'), false);
});

test('new-word validation: required fields, scripts, lengths, and relation consistency', () => {
  const good = { form: '手紙', reading: 'tegami', pinyin: 'shouzhi', meaning_ja: 'letter', meaning_zh: 'toilet paper', relation: 'false' };
  assert.deepEqual(validateWord(good), {});
  const empty = validateWord({});
  for (const k of ['form', 'reading', 'pinyin', 'meaning_ja', 'meaning_zh', 'relation']) assert.equal(empty[k], 'Required.');
  assert.deepEqual(validateWord({}, true), {}, 'a partial edit does not need every field');
  assert.ok(validateWord({ ...good, form: 'abc' })['form']);
  assert.ok(validateWord({ ...good, reading: '手紙' })['reading']);
  assert.ok(validateWord({ ...good, meaning_ja: 'x' })['meaning_ja']);
  assert.ok(validateWord({ ...good, relation: 'maybe' })['relation']);
  assert.ok(validateWord({ ...good, relation: 'true' })['meaning_zh'], 'true friends need the same meaning');
  assert.ok(validateWord({ ...good, meaning_zh: 'Letter' })['meaning_zh'], 'false friends need different meanings');
  assert.ok(validateWord({ ...good, note: 'x'.repeat(281) })['note']);
  assert.ok(validateWord({ ...good, form: 123 as any })['form']);
});

test('guard, daily and hint helpers', () => {
  assert.equal(safeRedirect('/daily'), '/daily');
  for (const bad of ['//evil.com', 'https://evil.com', 'daily', 42, null, undefined]) assert.equal(safeRedirect(bad), '/');
  assert.equal(untilNext(0), '0m');
  assert.equal(untilNext(59 * 60_000), '59m');
  assert.equal(untilNext(60 * 60_000), '1h 0m');
  assert.equal(untilNext(5 * 3_600_000 + 12 * 60_000), '5h 12m');
  assert.equal(untilNext(-5000), '0m');
  assert.equal(percent(1, 3), 33);
  assert.equal(percent(1, 0), null);
  assert.equal(pointsFor([]), BASE_POINTS);
  assert.equal(pointsFor(['ai', 'ai']), BASE_POINTS - HINT_COST.ai, 'a clue is paid once');
  assert.equal(pointsFor(['ai', 'observe', 'eliminate']), 0, 'never negative (20 + 30 + 60 >= 100)');
  assert.deepEqual([1, 2, 3, 4, 10].map(streakBonus), [0, 20, 40, 60, 60]);
  for (let c = 0; c < 4; c++) {
    const e = eliminated('ROOM', 3, c);
    assert.equal(e.length, 2); assert.ok(!e.includes(c));
    assert.deepEqual(eliminated('ROOM', 3, c), e, 'the same for everyone in the room');
  }
});
