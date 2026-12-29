import test from 'node:test';
import assert from 'node:assert/strict';
import * as logic from '../src/server/room-logic.js';
import { WORDS, dealReverseRecall, realClue, reverseEligible } from '../src/client/lib/content.ts';
import { cleanBonusFor, isAnswerRight, isAssemblyCard, reverseRecallFor } from '../src/server/rooms.ts';
// Recall cards: character assembly (tiles) and Reverse Recall (an English sentence, four CJK choices).

const fixed = (v: number) => () => v;
const CJK = /^[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff々〆ヶー]+$/;

test('character assembly: the target characters plus real decoys, from strings or { form } objects, never the word itself', () => {
  const fromStrings = (logic as any).buildRecallAssembly('盆栽', ['手紙', '大家', '盆栽'], fixed(0.3));
  assert.equal(fromStrings.targetLength, 2);
  assert.ok(fromStrings.tiles.includes('盆') && fromStrings.tiles.includes('栽'));
  const decoys = fromStrings.tiles.filter((t: string) => t !== '盆' && t !== '栽');
  assert.equal(decoys.length, 3, 'three decoy tiles');
  for (const d of decoys) assert.ok('手紙大家'.includes(d), `decoy ${d} comes from a seen word`);
  const fromObjects = (logic as any).buildRecallAssembly('盆栽', [{ form: '手紙' }, { form: '大家' }], fixed(0.3));
  assert.equal(fromObjects.tiles.length, 5);
  assert.equal((logic as any).buildRecallAssembly('娘', ['手紙']), null, 'one character: nothing to assemble');
});

type Seat = Record<string, any>;
const seat = (id: string, over: Seat = {}): Seat => ({ id, name: id, role: 'player', dir: 'zh2ja', lang: null, score: 100, choice: null, hints: [], online: true, isBot: false, ...over });
const word = (id: number) => WORDS.find((w) => w.id === id)!;
function room(seenIds: number[], round: number, over: Seat = {}): any {
  return { code: 'RC', phase: 'question', round, players: new Map(), seenIds, queue: {}, recallIndices: [round - 1], horrorMode: false, ...over };
}

test('Reverse Recall only uses a word seen earlier in this game, with real clue sentences (never a placeholder)', () => {
  const seen = [1, 2, 3, 10];
  const r = room(seen, 5);
  for (let n = 0; n < 40; n += 2) {
    const c = reverseRecallFor(r, 5, WORDS, n, true)!;
    assert.ok(c, 'a seen word with clues exists');
    assert.ok(seen.includes(c.word.id), `target ${c.word.id} was seen earlier`);
    assert.ok(realClue(c.prompt) && realClue(c.zh.prompt));
    assert.ok(!/the target word/i.test(c.prompt));
  }
  assert.equal(reverseRecallFor(room([], 5), 5, WORDS, 0, true), null, 'nothing seen yet: no Reverse Recall');
  assert.equal(reverseRecallFor(room(seen, 5, { recallIndices: [] }), 5, WORDS, 0, true), null, 'not a Recall card');
  assert.equal(reverseRecallFor(room(seen, 5, { daily: 3 }), 5, WORDS, 0, true), null, 'never in a Daily');
  assert.ok(!realClue('Select the CJK term that means "the target word": _____'));
  assert.equal(reverseEligible([{ ...word(1), clues: undefined } as any]).length, 0, 'no clues: not eligible');
});

test('Reverse Recall: four distinct CJK forms in the language being guessed, no English, the answer among them', () => {
  for (const id of [1, 6, 21, 120, 250]) {
    const target = word(id);
    const c = dealReverseRecall(target, [word(2), word(3)], WORDS, id * 7);
    for (const [set, form] of [[c, target.form], [c.zh, target.zhForm || target.form]] as const) {
      assert.equal(set.options.length, 4);
      assert.equal(new Set(set.options).size, 4, 'all different');
      for (const o of set.options) { assert.ok(CJK.test(o), `"${o}" is CJK only`); assert.ok(!/[A-Za-z]/.test(o)); }
      assert.equal(set.options[set.correct], form, 'the right answer is the target word in that language');
    }
    // distractors prefer the other words seen this game
    assert.ok(c.options.includes(word(2).form) && c.options.includes(word(3).form));
  }
});

test('Reverse Recall is graded on the CJK choice, counts as Recall for the Clean-Knowledge Bonus (+40, +80 with Vow 2)', () => {
  const c = dealReverseRecall(word(1), [word(2), word(3)], WORDS, 4);
  const ja = seat('ja'), zh = seat('zh', { dir: 'ja2zh' });
  const r = room([2, 3, 1], 5, { content: c, correct: c.correct, recallKind: 'cjkChoice' });
  r.players.set('ja', ja); r.players.set('zh', zh);
  assert.equal(isAssemblyCard(r), false);
  ja.choice = c.correct; zh.choice = c.zh.correct;
  assert.equal(isAnswerRight(r, ja), true);
  assert.equal(isAnswerRight(r, zh), true, 'the Chinese player is graded on the Chinese forms');
  ja.choice = (c.correct + 1) % 4;
  assert.equal(isAnswerRight(r, ja), false);
  assert.equal(cleanBonusFor(r, zh, true), (logic as any).RECALL_CLEAN_BONUS_BASE);
  assert.equal(cleanBonusFor(r, { ...zh, hasVow2Active: true } as any, true), (logic as any).RECALL_CLEAN_BONUS_VOW2);
  assert.equal(cleanBonusFor(r, zh, false), 0);
  assert.equal((logic as any).RECALL_CLEAN_BONUS_BASE, 40);
  assert.equal((logic as any).RECALL_CLEAN_BONUS_VOW2, 80);
});

test('assembly cards still grade the built word; one-character Recall words are answered by picking', () => {
  const r = room([2], 5, { content: { word: word(4) }, recallKind: 'assembly' });
  const p = seat('p', { assembledWord: word(4).form });
  assert.equal(isAssemblyCard(r), true);
  assert.equal(isAnswerRight(r, p), true);
  const one = room([2], 5, { content: { word: word(5), correct: 1 }, correct: 1, recallKind: 'choice' });
  assert.equal(isAssemblyCard(one), false);
  assert.equal(isAnswerRight(one, seat('q', { choice: 1 })), true);
});
