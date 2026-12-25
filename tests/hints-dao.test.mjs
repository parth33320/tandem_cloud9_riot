import test from 'node:test';
import assert from 'node:assert/strict';
import {
  InMemoryHintCache,
  configureHintsDao,
  getHintByWordKey,
  getHintsBatch,
  warmupHintCache,
} from '../src/server/db/hints-dao.ts';

test('getHintByWordKey serves cache hits without hitting Postgres after first miss', async () => {
  let dbCalls = 0;
  const cache = new InMemoryHintCache();

  configureHintsDao({
    cache,
    executor: async (_query, params) => {
      dbCalls += 1;
      if (params?.[0] === '手紙') {
        return [
          {
            id: 1,
            word_key: '手紙',
            lang_pair: 'zh-ja',
            is_false_friend: true,
            short_hint: 'Postal letter in Japanese.',
            fill_blank_prompt: 'She mailed a ___ yesterday.',
            answer_token: '手紙',
            trap_note: 'CN: toilet paper -> JP: letter',
          },
        ];
      }
      return [];
    },
  });

  const first = await getHintByWordKey('手紙');
  assert.equal(first?.answer_token, '手紙');
  assert.equal(dbCalls, 1);

  const second = await getHintByWordKey('手紙');
  assert.equal(second?.short_hint, 'Postal letter in Japanese.');
  assert.equal(dbCalls, 1);

  const missing = await getHintByWordKey('不存在');
  assert.equal(missing, null);
  assert.equal(dbCalls, 2);
});

test('getHintsBatch fetches only uncached keys and warmupHintCache preloads all', async () => {
  let dbCalls = 0;
  const cache = new InMemoryHintCache();

  configureHintsDao({
    cache,
    executor: async (query, params) => {
      dbCalls += 1;
      if (query.includes('WHERE lang_pair = $1')) {
        return [
          {
            id: 1,
            word_key: '手紙',
            lang_pair: 'zh-ja',
            is_false_friend: true,
            short_hint: 'Letter',
            fill_blank_prompt: 'Send a ___',
            answer_token: '手紙',
            trap_note: null,
          },
          {
            id: 2,
            word_key: '勉強',
            lang_pair: 'zh-ja',
            is_false_friend: true,
            short_hint: 'Study',
            fill_blank_prompt: 'Time to ___',
            answer_token: '勉強',
            trap_note: null,
          },
        ];
      }
      assert.deepEqual(params?.[0], ['汽車']);
      return [
        {
          id: 3,
          word_key: '汽車',
          lang_pair: 'zh-ja',
          is_false_friend: true,
          short_hint: 'Steam train',
          fill_blank_prompt: 'Board the ___',
          answer_token: '汽車',
          trap_note: null,
        },
      ];
    },
  });

  const warmed = await warmupHintCache('zh-ja');
  assert.equal(warmed, 2);
  assert.equal(dbCalls, 1);

  const batch = await getHintsBatch(['手紙', '汽車']);
  assert.equal(Object.keys(batch).length, 2);
  assert.equal(batch['汽車'].answer_token, '汽車');
  assert.equal(dbCalls, 2);
});

test('getHintByWordKey returns null safely when DATABASE_URL is unset', async () => {
  const prevUrl = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;

  configureHintsDao({
    cache: new InMemoryHintCache(),
    executor: undefined,
  });

  const res = await getHintByWordKey('手紙');
  assert.equal(res, null);

  if (prevUrl) process.env.DATABASE_URL = prevUrl;
});
