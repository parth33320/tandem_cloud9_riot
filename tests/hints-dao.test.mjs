import test from 'node:test';
import assert from 'node:assert/strict';
import {
  InMemoryHintCache,
  configureHintsDao,
  getHintByWordKey,
  getHintsBatch,
  warmupHintCache,
} from '../src/server/db/hints-dao.ts';

function makeHint(wordKey, targetLang = 'ja', extra = {}) {
  return {
    id: 1,
    word_key: wordKey,
    target_lang: targetLang,
    is_false_friend: true,
    short_hint: 'Test hint',
    fill_blank_prompt: `Select the CJK term that means "${extra.meaning || wordKey}": ___`,
    answer_token: wordKey,
    trap_note: extra.trapNote ?? null,
    ...extra,
  };
}

test('getHintByWordKey serves cache hits without hitting Postgres after first miss', async () => {
  let dbCalls = 0;
  const cache = new InMemoryHintCache();

  configureHintsDao({
    cache,
    executor: async (_query, params) => {
      dbCalls += 1;
      if (params[0] === '手紙' && params[1] === 'ja') {
        return [makeHint('手紙', 'ja', { short_hint: 'Postal letter in Japanese.', trapNote: 'CN: toilet paper -> JP: letter' })];
      }
      return [];
    },
  });

  const firstJa = await getHintByWordKey('手紙', 'ja');
  assert.equal(firstJa.answer_token, '手紙');
  assert.equal(dbCalls, 1);

  // Cache hit - no additional DB call
  const secondJa = await getHintByWordKey('手紙', 'ja');
  assert.equal(secondJa.short_hint, 'Postal letter in Japanese.');
  assert.equal(dbCalls, 1);

  // Different target_lang is a separate cache entry - hits DB
  const firstZh = await getHintByWordKey('手紙', 'zh');
  assert.equal(firstZh, null);
  assert.equal(dbCalls, 2);

  const missing = await getHintByWordKey('不存在', 'ja');
  assert.equal(missing, null);
  assert.equal(dbCalls, 3);
});

test('getHintsBatch fetches only uncached keys and warmupHintCache preloads all', async () => {
  let dbCalls = 0;
  const cache = new InMemoryHintCache();

  configureHintsDao({
    cache,
    executor: async (query, params) => {
      dbCalls += 1;
      if (query.includes('WHERE (word_key, target_lang) = ANY')) {
        const pairs = params[0];
        return pairs.map(([wordKey, targetLang]) => ({
          id: pairs.indexOf([wordKey, targetLang]) + 1,
          word_key: wordKey,
          target_lang: targetLang,
          is_false_friend: true,
          short_hint: `Hint for ${wordKey}`,
          fill_blank_prompt: `Select the CJK term: ___`,
          answer_token: wordKey,
          trap_note: null,
        }));
      }
      if (query.includes('WHERE target_lang = $1')) {
        return [
          {
            id: 1,
            word_key: '手紙',
            target_lang: 'ja',
            is_false_friend: true,
            short_hint: 'Letter',
            fill_blank_prompt: 'Send a ___',
            answer_token: '手紙',
            trap_note: null,
          },
          {
            id: 2,
            word_key: '勉強',
            target_lang: 'ja',
            is_false_friend: true,
            short_hint: 'Study',
            fill_blank_prompt: 'Time to ___',
            answer_token: '勉強',
            trap_note: null,
          },
        ];
      }
      assert.deepEqual(params[0], [['汽車', 'ja']]);
      return [
        {
          id: 3,
          word_key: '汽車',
          target_lang: 'ja',
          is_false_friend: true,
          short_hint: 'Steam train',
          fill_blank_prompt: 'Board the ___',
          answer_token: '汽車',
          trap_note: null,
        },
      ];
    },
  });

  const warmed = await warmupHintCache('ja');
  assert.equal(warmed, 2);
  assert.equal(dbCalls, 1);

  const batch = await getHintsBatch(['手紙', '汽車'], 'ja');
  assert.equal(Object.keys(batch).length, 2);
  assert.equal(batch['汽車'].answer_token, '汽車');
  assert.equal(dbCalls, 2);
});

test('getHintByWordKey supports both ja and zh target languages', async () => {
  let dbCalls = 0;
  const cache = new InMemoryHintCache();

  configureHintsDao({
    cache,
    executor: async (_query, params) => {
      dbCalls += 1;
      const [wordKey, targetLang] = params;
      if (wordKey === '手紙' && targetLang === 'ja') {
        return [makeHint('手紙', 'ja', { short_hint: 'Japanese: letter', trapNote: null })];
      }
      if (wordKey === '手紙' && targetLang === 'zh') {
        return [makeHint('手紙', 'zh', { short_hint: 'Chinese: toilet paper', trapNote: null })];
      }
      return [];
    },
  });

  const jaHint = await getHintByWordKey('手紙', 'ja');
  assert.equal(jaHint.short_hint, 'Japanese: letter');

  const zhHint = await getHintByWordKey('手紙', 'zh');
  assert.equal(zhHint.short_hint, 'Chinese: toilet paper');

  // Both languages are cached separately
  assert.equal(dbCalls, 2);

  const jaAgain = await getHintByWordKey('手紙', 'ja');
  assert.equal(jaAgain.short_hint, 'Japanese: letter');
  assert.equal(dbCalls, 2);
});

test('getHintByWordKey returns null safely when DATABASE_URL is unset', async () => {
  const prevUrl = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;

  configureHintsDao({
    cache: new InMemoryHintCache(),
    executor: undefined,
  });

  const resJa = await getHintByWordKey('手紙', 'ja');
  assert.equal(resJa, null);

  const resZh = await getHintByWordKey('手紙', 'zh');
  assert.equal(resZh, null);

  if (prevUrl) process.env.DATABASE_URL = prevUrl;
});
