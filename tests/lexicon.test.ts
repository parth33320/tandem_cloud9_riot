import test from 'node:test';
import assert from 'node:assert/strict';
import { generateClues, parseClues } from '../src/server/lexicon/enrich.ts';
import {
  buildNormalizer, classifyRelation, freqTier, isHanWord, kanaToRomaji, matchShared, parseCedictLine, parseJmdict,
  pinyinMarks, trimGloss, validateClue,
} from '../src/server/lexicon/lexicon.ts';
// The open-lexicon pipeline (JMdict + CC-CEDICT): parsing, Shinjitai/Traditional/Simplified matching,
// the relation classifier and the anti-leak check for hint sentences. Pure functions, no network.
const CEDICT = [
  '# comment line',
  '手紙 手纸 [shou3 zhi3] /toilet paper/',
  '新聞 新闻 [xin1 wen2] /news/CL:條|条[tiao2],個|个[ge4]/',
  '電話 电话 [dian4 hua4] /telephone/phone call/phone number/',
  '勉強 勉强 [mian3 qiang3] /to do with difficulty/to force sb to do sth/reluctant/',
  '大家 大家 [da4 jia1] /everyone/influential family/great expert/',
  '學生 学生 [xue2 sheng5] /student/schoolchild/',
  '氣候 气候 [qi4 hou4] /climate/weather/',
  '藝術 艺术 [yi4 shu4] /art/',
  '王 王 [Wang2] /surname Wang/',
  '王 王 [wang2] /king/monarch/',
  '說 说 [shuo1] /to speak/to say/',
];
const JMDICT = `<JMdict>
<entry><ent_seq>1</ent_seq><k_ele><keb>手紙</keb><ke_pri>ichi1</ke_pri><ke_pri>news1</ke_pri></k_ele><r_ele><reb>てがみ</reb></r_ele><sense><pos>&n;</pos><gloss>letter</gloss><gloss>note</gloss><gloss>mail</gloss></sense></entry>
<entry><ent_seq>2</ent_seq><k_ele><keb>新聞</keb><ke_pri>ichi1</ke_pri></k_ele><r_ele><reb>しんぶん</reb></r_ele><sense><gloss>newspaper</gloss></sense></entry>
<entry><ent_seq>3</ent_seq><k_ele><keb>電話</keb><ke_pri>news2</ke_pri></k_ele><r_ele><reb>でんわ</reb></r_ele><sense><gloss>telephone call</gloss><gloss>phone call</gloss></sense><sense><gloss>telephone</gloss></sense></entry>
<entry><ent_seq>4</ent_seq><k_ele><keb>勉強</keb></k_ele><r_ele><reb>べんきょう</reb></r_ele><sense><gloss>study</gloss></sense><sense><gloss>diligence</gloss></sense></entry>
<entry><ent_seq>5</ent_seq><k_ele><keb>学生</keb></k_ele><k_ele><keb>學生</keb><ke_inf>&oK;</ke_inf></k_ele><r_ele><reb>がくせい</reb></r_ele><sense><gloss>student</gloss></sense></entry>
<entry><ent_seq>6</ent_seq><k_ele><keb>気候</keb></k_ele><k_ele><keb>氣候</keb><ke_inf>&oK;</ke_inf></k_ele><r_ele><reb>きこう</reb></r_ele><sense><gloss>climate</gloss></sense></entry>
<entry><ent_seq>7</ent_seq><k_ele><keb>芸術</keb></k_ele><r_ele><reb>げいじゅつ</reb></r_ele><sense><gloss>art</gloss><gloss>the arts</gloss></sense></entry>
<entry><ent_seq>8</ent_seq><r_ele><reb>すごい</reb></r_ele><sense><gloss>amazing &amp; great</gloss></sense></entry>
<entry><ent_seq>9</ent_seq><k_ele><keb>王</keb><ke_pri>ichi1</ke_pri></k_ele><r_ele><reb>おう</reb></r_ele><sense><gloss>king</gloss></sense></entry>
<entry><ent_seq>10</ent_seq><k_ele><keb>お茶</keb></k_ele><r_ele><reb>おちゃ</reb></r_ele><sense><gloss>tea</gloss></sense></entry>
</JMdict>`;

test('CC-CEDICT lines: Traditional, Simplified, tone-marked pinyin and clean glosses; noise is skipped', () => {
  const e = parseCedictLine('新聞 新闻 [xin1 wen2] /news/CL:條|条[tiao2],個|个[ge4]/')!;
  assert.deepEqual([e.trad, e.simp, e.pinyin], ['新聞', '新闻', 'xīnwén']);
  assert.deepEqual(e.glosses, ['news'], 'classifier notes are dropped');
  assert.equal(parseCedictLine('# comment'), null);
  assert.equal(parseCedictLine('A咖 A咖 [A ka1] /A-list/'), null, 'non-Han headwords are skipped');
  assert.equal(parseCedictLine('王 王 [Wang2] /surname Wang/'), null, 'surname-only entries are skipped');
  assert.equal(parseCedictLine('亙 亙 [gen4] /variant of 亘[gen4]/'), null, 'variant-only entries are skipped');
  assert.equal(pinyinMarks('shou3 zhi3'), 'shǒuzhǐ');
  assert.equal(pinyinMarks('lu:4 xing2'), 'lǜxíng');
  assert.equal(pinyinMarks('xue2 sheng5'), 'xuésheng');
  assert.equal(pinyinMarks('gou3 r5'), 'gǒur');
  assert.equal(pinyinMarks('hai3 ou1'), 'hǎiōu');
});

test('JMdict entries: kanji headwords with readings in romaji, priority tiers and glosses; kana-only and mixed words are skipped', () => {
  const entries = parseJmdict(JMDICT);
  const forms = entries.map((e) => e.keb);
  assert.ok(forms.includes('手紙') && forms.includes('学生'));
  assert.ok(!forms.includes('お茶'), 'mixed kana + kanji is skipped');
  assert.ok(!forms.includes('學生'), 'outdated kanji forms are not headwords');
  const tegami = entries.find((e) => e.keb === '手紙')!;
  assert.equal(tegami.reading, 'tegami');
  assert.equal(tegami.tier, 1);
  assert.deepEqual(tegami.glosses, ['letter', 'note', 'mail']);
  assert.equal(entries.find((e) => e.keb === '勉強')!.reading, 'benkyō');
  assert.equal(entries.find((e) => e.keb === '電話')!.tier, 2);
  assert.equal(entries.find((e) => e.keb === '芸術')!.tier, 3);
  assert.equal(kanaToRomaji('しんぶん'), 'shinbun');
  assert.equal(kanaToRomaji('がっこう'), 'gakkō');
  assert.equal(kanaToRomaji('コーヒー'), 'kōhī');
  assert.equal(kanaToRomaji('おおや'), 'ōya');
  assert.equal(kanaToRomaji('きゃく'), 'kyaku');
  assert.equal(kanaToRomaji('ほんや'), "hon'ya");
  assert.equal(freqTier(['news1']), 1);
  assert.equal(freqTier(['nf30']), 2);
  assert.equal(freqTier([]), 3);
  assert.equal(isHanWord('手紙'), true);
  assert.equal(isHanWord('お茶'), false);
  assert.equal(isHanWord('ABC'), false);
  assert.equal(isHanWord('人々'), true, 'the repeat mark counts as a kanji');
});

test('normalizer: exact matches plus Traditional/Simplified <-> Shinjitai equivalents', () => {
  const cedict = CEDICT.map(parseCedictLine).filter((x) => x !== null);
  const jm = parseJmdict(JMDICT);
  const norm = buildNormalizer(cedict, JMDICT);
  assert.equal(norm('手紙'), '手纸');
  assert.equal(norm('新聞'), '新闻');
  assert.equal(norm('電話'), '电话');
  assert.equal(norm('勉強'), '勉强');
  assert.equal(norm('学生'), '学生');
  assert.equal(norm('気候'), '气候', 'Shinjitai 気 -> Kyujitai 氣 (mined from JMdict oK forms) -> Simplified 气');
  assert.equal(norm('芸術'), '艺术', 'Shinjitai 芸 -> 藝 (built-in table) -> 艺');
  const shared = matchShared(jm, cedict, norm);
  const by = Object.fromEntries(shared.map((s) => [s.kanji, s]));
  for (const k of ['手紙', '新聞', '電話', '勉強', '大家', '学生', '気候', '芸術', '王']) assert.ok(by[k] === undefined || by[k]!.kanji === k);
  assert.equal(by['手紙']!.zh_form, '手纸');
  assert.equal(by['手紙']!.zh_trad, '手紙');
  assert.equal(by['手紙']!.exact, true, 'same characters as the Traditional form');
  assert.equal(by['気候']!.exact, false, 'a converted match');
  assert.equal(by['気候']!.zh_pinyin, 'qìhòu');
  assert.equal(by['王']!.zh_meaning, 'king; monarch', 'the surname entry is never chosen');
  assert.equal(by['学生']!.norm_key, '学生');
  // each (kanji, zh_form) pair once
  assert.equal(new Set(shared.map((s) => `${s.kanji}|${s.zh_form}`)).size, shared.length);
  assert.ok(!shared.some((s) => s.kanji === 'お茶'));
});

test('relation classifier: true friends, half friends and false friends from the English glosses', () => {
  assert.equal(classifyRelation(['student'], ['student', 'schoolchild']), 'true_friend');
  assert.equal(classifyRelation(['climate'], ['climate', 'weather']), 'true_friend');
  assert.equal(classifyRelation(['art', 'the arts'], ['art']), 'true_friend');
  assert.equal(classifyRelation(['newspaper'], ['news']), 'partial', 'news / newspaper share a stem');
  assert.equal(classifyRelation(['telephone call', 'phone call', 'telephone'], ['telephone', 'phone call', 'phone number']), 'true_friend');
  assert.equal(classifyRelation(['letter', 'note', 'mail'], ['toilet paper']), 'false_friend');
  assert.equal(classifyRelation(['study', 'diligence'], ['to do with difficulty', 'to force sb to do sth', 'reluctant']), 'false_friend');
  assert.equal(classifyRelation(['landlord', 'house owner'], ['everyone', 'influential family', 'great expert']), 'false_friend');
  assert.equal(classifyRelation(['family', 'household'], ['everyone', 'influential family']), 'partial');
  assert.equal(trimGloss(['a', 'b', 'c', 'd', 'e'], 12), 'a; b; c; d', 'whole glosses only, up to the limit');
  assert.ok(trimGloss(['x'.repeat(300)]).length <= 120);
});

test('quality: mined old forms never override characters CC-CEDICT knows; Chinese meanings are clean; Mainland senses decide', () => {
  const ce = [...CEDICT, '丈夫 丈夫 [zhang4 fu5] /husband/', '強 强 [qiang2] /strong/', '乘 乘 [cheng2] /to ride/'].map(parseCedictLine).filter((x) => x !== null);
  // a JMdict entry whose outdated form is misaligned (丈 paired with 乘): the pair must not leak into the normalizer
  const xml = JMDICT + '<entry><k_ele><keb>丈夫</keb></k_ele><k_ele><keb>乘夫</keb><ke_inf>&oK;</ke_inf></k_ele><r_ele><reb>じょうぶ</reb></r_ele><sense><gloss>healthy</gloss></sense></entry>' +
    '<entry><k_ele><keb>強</keb></k_ele><k_ele><keb>彊</keb><ke_inf>&oK;</ke_inf></k_ele><r_ele><reb>きょう</reb></r_ele><sense><gloss>strong</gloss></sense></entry>';
  const norm = buildNormalizer(ce, xml);
  assert.equal(norm('丈夫'), '丈夫');
  assert.equal(norm('勉強'), '勉强');
  assert.equal(norm('気候'), '气候', 'a Japanese-only glyph still uses its mined old form');
  const news = parseCedictLine('新聞 新闻 [xin1 wen2] /news (CL:條|条[tiao2])/newspaper (Tw)/')!;
  assert.deepEqual(news.glosses, ['news', 'newspaper (Tw)']);
  const spouse = parseCedictLine('愛人 爱人 [ai4 ren5] /spouse (PRC)/lover (non-PRC)/')!;
  assert.equal(classifyRelation(['lover', 'mistress'], spouse.glosses), 'false_friend', 'the Mainland sense decides');
  assert.equal(classifyRelation(['letter'], ['letter (archaic)']), 'true_friend', 'a marked sense still counts when it is the only one');
});

test('Gemini clues: validated JSON, the meaning verdict fixes synonym "false friends", and 429/503 are retried with backoff', async () => {
  const w = { kanji: '手紙', zh_form: '手纸', zh_trad: '手紙', ja_meaning: 'letter; note', zh_meaning: 'toilet paper' };
  const good = JSON.stringify({ ja_clue: 'She kept every _____ from her pen pal inside a wooden box.', zh_clue: 'Please check the cabinet for another roll of _____.', fun_fact: 'It drifted.', meanings: 'different' });
  assert.deepEqual(parseClues(good, w), { ja_clue: 'She kept every _____ from her pen pal inside a wooden box.', zh_clue: 'Please check the cabinet for another roll of _____.', fun_fact: 'It drifted.', relation: 'false_friend' });
  assert.equal(parseClues('not json', w), null);
  assert.equal(parseClues(JSON.stringify({ ja_clue: 'She kept every letter.', zh_clue: 'x _____ y z w v u t s r.' }), w), null, 'a leaking or blank-less clue is rejected');
  const same = parseClues(JSON.stringify({ ja_clue: '', zh_clue: '', meanings: 'same' }), { ...w, ja_meaning: 'drool', zh_meaning: 'saliva' })!;
  assert.equal(same.relation, 'true_friend', 'synonyms become a true friend (no clues needed)');
  assert.equal(parseClues(JSON.stringify({ ja_clue: 'She kept every _____ from her pen pal inside a wooden box.', zh_clue: 'Please check the cabinet for another roll of _____.', meanings: 'related' }), w)!.relation, 'partial');
  let n = 0; const waits: number[] = [];
  const fetchImpl = (async () => { n++; if (n < 3) return new Response('busy', { status: n === 1 ? 429 : 503 }); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: good }] } }] }), { status: 200 }); }) as typeof fetch;
  const got = await generateClues(w, { apiKey: 'k', fetchImpl, sleep: async (ms) => { waits.push(ms); } });
  assert.equal(n, 3);
  assert.ok(got && got.ja_clue.includes('_____'));
  assert.ok(waits[1]! > waits[0]!, 'exponential backoff');
  await assert.rejects(generateClues(w, { apiKey: 'k', retries: 0, fetchImpl: (async () => new Response('no', { status: 400 })) as typeof fetch }), /HTTP 400/);
});

test('hint sentences: one blank, no CJK characters, never the answer word; clean bilingual clues pass', () => {
  const w = { kanji: '手紙', zh_form: '手纸', zh_trad: '手紙', ja_meaning: 'letter; note', zh_meaning: 'toilet paper' };
  assert.deepEqual(validateClue('She kept every _____ from her pen pal inside a wooden box.', w, 'ja'), { ok: true });
  assert.deepEqual(validateClue('Please check the cabinet to see if we need another roll of _____.', w, 'zh'), { ok: true });
  assert.equal(validateClue('She kept every letter from her pen pal.', w, 'ja').ok, false, 'no blank');
  assert.equal(validateClue('She kept every _____ from her pen pal, a _____ a day.', w, 'ja').ok, false, 'two blanks');
  assert.equal(validateClue('She wrote a 手紙 _____ to her friend.', w, 'ja').ok, false, 'leaks the kanji');
  assert.equal(validateClue('She wrote a _____ and posted the letter at noon.', w, 'ja').ok, false, 'leaks the answer');
  assert.equal(validateClue('We need another roll of _____ and more paper towels.', w, 'zh').ok, false, 'leaks part of the answer (paper)');
  assert.equal(validateClue('_____.', w, 'ja').ok, false, 'too short');
  assert.equal(validateClue(`${'word '.repeat(50)}_____.`, w, 'ja').ok, false, 'too long');
  assert.equal(validateClue(undefined as any, w, 'ja').ok, false);
});
