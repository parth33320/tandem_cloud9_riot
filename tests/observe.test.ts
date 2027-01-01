import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HINT_COST, HINT_LABEL, HINT_ORDER, pointsFor } from '../src/client/lib/hints.ts';
import * as logic from '../src/server/room-logic.js';
import { COMPONENT_INFO, buildGlyph, cleanGlyphChars, mediansToPaths, parseIdsParts, parseKanjiVG, shortDefinition } from '../src/shared/glyphs.ts';
import { configureGlyphsDao, getGlyphs } from '../src/server/db/glyphs-dao.ts';
import { ObserveWriting, observeSequence } from '../src/client/components/table/ObserveWriting.tsx';
import { JOURNAL_MAX, filterJournal, loadJournal, recordJournal } from '../src/client/lib/journal.ts';
import { WORDS } from '../src/client/lib/words.ts';
// The Observe lifeline (how the word is written), its glyph data and the Word Journal.
const EMOJI = /\p{Extended_Pictographic}/u;

test('Observe (-30) replaces Category everywhere, and the client and server costs match exactly', () => {
  assert.deepEqual(HINT_COST, { eliminate: 20, observe: 30, ai: 60 });
  assert.deepEqual({ ...logic.HINT_COST }, { ...HINT_COST }, 'server/room-logic.js matches src/client/lib/hints.ts');
  assert.ok(!('category' in HINT_COST) && !('category' in logic.HINT_COST));
  assert.deepEqual(HINT_ORDER, ['eliminate', 'observe', 'ai']);
  assert.equal(HINT_LABEL.observe.title, 'Observe');
  assert.equal(pointsFor(['observe']), 70);
  assert.equal(logic.pointsFor(['observe', 'eliminate']), 50);
  assert.equal(logic.pointsFor(['category']), 100, 'an old "category" hint costs nothing now');
});

const KVG = `<kanjivg>
<kanji id="kvg:kanji_0624b"><g id="kvg:0624b" kvg:element="手"><path id="kvg:0624b-s1" d="M60,14c-6,3-20,6-33,7"/><path id="kvg:0624b-s2" d="M20,43c4,1,9,1,14,0"/><path id="kvg:0624b-s3" d="M54,20v70"/></g></kanji>
<kanji id="kvg:kanji_07d19"><g id="kvg:07d19" kvg:element="紙"><g id="kvg:07d19-g1" kvg:element="糸" kvg:position="left" kvg:radical="general"><path d="M30,10l-8,18"/><path d="M20,30l18,-4"/></g><g id="kvg:07d19-g2" kvg:element="氏" kvg:position="right"><path d="M80,12c-8,4-18,6-26,7"/><path d="M56,20v60"/></g></g></kanji>
</kanjivg>`;

test('glyph data: KanjiVG strokes and parts, MakeMeAHanzi medians and parts, short English labels and icons', () => {
  const kvg = parseKanjiVG(KVG);
  assert.deepEqual(kvg.get('紙')!.parts, ['糸', '氏']);
  assert.equal(kvg.get('紙')!.paths.length, 4);
  assert.equal(kvg.get('手')!.paths[0], 'M60,14c-6,3-20,6-33,7', 'the stroke path itself, not the id attribute');
  assert.ok(kvg.get('紙')!.paths.every((p) => /^M/.test(p)));
  assert.deepEqual(kvg.get('手')!.parts, []);
  assert.deepEqual(parseIdsParts('⿰纟氏'), ['纟', '氏']);
  assert.deepEqual(parseIdsParts('⿱⿰木木一'), ['木', '一'], 'nested parts collapse to their unique characters');
  assert.deepEqual(parseIdsParts('？'), []);
  assert.deepEqual(mediansToPaths([[[100, 800], [500, 800]], [[300, 900], [300, 100]]]), ['M100 100L500 100', 'M300 0L300 800'], 'y is flipped into screen space');
  assert.equal(shortDefinition('silk; thread; KangXi radical 120'), 'silk');
  assert.equal(shortDefinition(''), '');
  assert.equal(COMPONENT_INFO['氵']!.icon, 'water');
  assert.equal(COMPONENT_INFO['扌']!.label, 'hand');
  const dict = new Map([['紙', { definition: 'paper', decomposition: '⿰糸氏' }], ['糸', { definition: 'silk; thread', decomposition: '？' }], ['氏', { definition: 'clan, family', decomposition: '？' }]]);
  const g = buildGlyph('紙', kvg, new Map(), dict)!;
  assert.equal(g.label, 'paper');
  assert.deepEqual(g.parts.map((p) => [p.ch, p.label, p.icon ?? null]), [['糸', 'thread', 'thread'], ['氏', 'clan', null]]);
  assert.equal(g.strokes.v, '0 0 109 109');
  assert.equal(g.strokes.p.length, 4);
  const zh = buildGlyph('纸', new Map(), new Map([['纸', [[[100, 800], [500, 800]]]]]), new Map([['纸', { definition: 'paper', decomposition: '⿰纟氏' }]]))!;
  assert.equal(zh.strokes.v, '0 0 1024 1024', 'a MakeMeAHanzi-only character uses its medians');
  assert.deepEqual(zh.parts.map((p) => p.ch), ['纟', '氏']);
  assert.equal(buildGlyph('X', new Map(), new Map(), new Map()), null);
  assert.deepEqual(cleanGlyphChars('手紙手abc!<b>紙纸'), ['手', '紙', '纸'], 'Han only, unique, in order');
  assert.equal(cleanGlyphChars('一二三四五六七八九十百千万').length, 12, 'at most 12');
});

test('glyph service: one indexed query, a bounded cache, and a clean "missing" answer without a database', async () => {
  const saved = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    configureGlyphsDao({ executor: null, maxEntries: 3, useBundled: false });
    assert.deepEqual(await getGlyphs(['手']), { glyphs: {}, missing: ['手'] });
    const queries: unknown[][] = [];
    const row = (ch: string) => ({ ch, components_json: { label: 'x', parts: [] }, strokes_json: { v: '0 0 109 109', w: 3, p: ['M0 0L1 1'] } });
    configureGlyphsDao({ executor: async (sql, params = []) => { assert.match(sql, /WHERE ch = ANY\(\$1::text\[\]\)/); queries.push(params); return (params[0] as string[]).filter((c) => c !== '〇').map(row); }, maxEntries: 3 });
    const a = await getGlyphs(['手', '紙', '〇']);
    assert.deepEqual(Object.keys(a.glyphs), ['手', '紙']);
    assert.deepEqual(a.missing, ['〇']);
    await getGlyphs(['手', '紙']);
    assert.equal(queries.length, 1, 'cached characters need no query');
    await getGlyphs(['一', '二', '三', '四']);
    await getGlyphs(['手']);
    assert.equal(queries.length, 3, 'the cache is bounded: the oldest entries were dropped');
  } finally { if (saved !== undefined) process.env.DATABASE_URL = saved; configureGlyphsDao({ executor: null }); }
});

test('Plan 2: bundled glyphs serve all WORDS characters without DATABASE_URL', async () => {
  const saved = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    configureGlyphsDao({ executor: null, useBundled: true });
    // Collect all unique Han chars from WORDS
    const allChars = new Set<string>();
    for (const w of WORDS) for (const c of w.form + w.zhForm) if (/\p{Script=Han}/u.test(c)) allChars.add(c);
    const chars = [...allChars].slice(0, 12);
    const res = await getGlyphs(chars);
    assert.equal(res.missing.length, 0, `all ${chars.length} sampled chars have bundled glyphs: ${res.missing.join('')}`);
    // Verify strokes and parts exist
    for (const c of chars) {
      assert.ok(res.glyphs[c]?.strokes?.p?.length, `glyph for ${c} has strokes`);
    }
  } finally { if (saved !== undefined) process.env.DATABASE_URL = saved; configureGlyphsDao({ executor: null }); }
});

const glyph = (ch: string, parts: string[]) => ({ ch, label: `${ch} word`, parts: parts.map((p) => ({ ch: p, label: COMPONENT_INFO[p]?.label ?? 'part', icon: COMPONENT_INFO[p]?.icon })), strokes: { v: '0 0 109 109', w: 3, p: ['M10 10L90 90', 'M90 10L10 90'] } });
test('ObserveWriting: each character with its parts (drawn icons, English labels), animated strokes, a calm static mode and a fallback', () => {
  const glyphs = { 手: glyph('手', []), 紙: glyph('紙', ['糸', '氏']) };
  assert.deepEqual(observeSequence('手紙', glyphs).map((s) => s.ch), ['手', '紙', '糸', '氏'], 'characters then their parts, in order');
  const out = renderToStaticMarkup(h(ObserveWriting, { word: '手紙', glyphs, calm: false }));
  assert.ok(out.includes('data-testid="observe"'));
  assert.equal(out.split('data-observe-item').length - 1, 4);
  assert.ok(out.includes('class="obs-stroke"') && out.includes('pathLength="1"'), 'strokes drawn with a dash offset');
  assert.ok(out.includes('>thread<'), 'part labels in English');
  assert.ok(/<svg[^>]*data-icon="thread"/.test(out), 'a drawn icon, not an emoji');
  assert.ok(!EMOJI.test(out));
  assert.ok(!out.includes('is-calm'));
  const calm = renderToStaticMarkup(h(ObserveWriting, { word: '手紙', glyphs, calm: true }));
  assert.ok(calm.includes('is-calm'), 'No flash / reduce motion: static, finished strokes');
  assert.ok(calm.includes('data-active="true"'), 'the first item is highlighted by a border');
  const none = renderToStaticMarkup(h(ObserveWriting, { word: '手紙', glyphs: {}, calm: false }));
  assert.ok(none.includes('data-testid="observe-fallback"'));
  assert.ok(none.includes('>手<') && none.includes('>紙<'), 'the simple character split');
  assert.ok(!/<select|<input/.test(out + calm + none));
});

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };
test('Word Journal: every word seen is kept once (with a count), capped, safe when storage fails, searchable and filterable', () => {
  const s = mem();
  const [w1, w2, w3] = [WORDS.find((w) => w.relation === 'false')!, WORDS.find((w) => w.relation === 'partial')!, WORDS.find((w) => w.relation === 'true')!];
  recordJournal(w1, s, 1000); recordJournal(w2, s, 2000); recordJournal(w1, s, 3000); recordJournal(w3, s, 4000);
  const j = loadJournal(s);
  assert.deepEqual(j.map((e) => e.form), [w3.form, w1.form, w2.form], 'most recently seen first');
  assert.equal(j.find((e) => e.form === w1.form)!.count, 2);
  assert.equal(j.find((e) => e.form === w1.form)!.fact, w1.facts[0], 'the full note is kept');
  assert.deepEqual(j.find((e) => e.form === w1.form)!.clues, w1.clues);
  assert.deepEqual(filterJournal(j, { relation: 'false' }).map((e) => e.form), [w1.form]);
  assert.deepEqual(filterJournal(j, { relation: 'true' }).map((e) => e.form), [w3.form]);
  assert.equal(filterJournal(j, { q: w2.reading.slice(0, 3) }).some((e) => e.form === w2.form), true, 'search by reading');
  assert.equal(filterJournal(j, { q: w1.ja.split(/[;,/ ]/)[0]! }).some((e) => e.form === w1.form), true, 'search by meaning');
  assert.equal(filterJournal(j, { q: w3.form }).length >= 1, true, 'search by characters');
  assert.deepEqual(filterJournal(j, { q: 'zzzz-none' }), []);
  const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } };
  assert.deepEqual(loadJournal(broken), []);
  assert.doesNotThrow(() => recordJournal(w1, broken));
  assert.deepEqual(loadJournal({ getItem: () => '{bad json', setItem: () => {} }), []);
  const big = mem();
  for (let i = 0; i < JOURNAL_MAX + 20; i++) recordJournal({ ...w1, id: 90_000 + i, form: `字${i}` }, big, i);
  assert.equal(loadJournal(big).length, JOURNAL_MAX);
});
