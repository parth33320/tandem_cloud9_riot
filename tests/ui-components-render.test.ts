import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CardTop, hintFor } from '../src/client/components/table/CardTop.tsx';
import { KitButton, KitCheck, KitSelect, KitSwitch, Sheet, tipText } from '../src/client/components/kit/controls.tsx';
import { Icon } from '../src/client/components/kit/icons.tsx';
import { FATE_PERKS, PERK_INFO, PERK_WHAT, VOTE_PERKS, perkInfo } from '../src/client/components/table/perks.ts';
import { LanternHud, RailFace } from '../src/client/components/horror/Breaches.tsx';
import { EdgeProp, HoleFrame, HoleRim, LanternArt, MonsterGrabClaw, MonsterRiftPeek, MonsterScareRig, ThreatFace, CutoutDefs, BreachArt } from '../src/client/components/horror/art.tsx';
import { Countdown, Flame, Marks } from '../src/client/components/DailyBits.tsx';
import { HowToPlay } from '../src/client/components/HowToPlay.tsx';
import { MenuArt } from '../src/client/components/home/MenuArt.tsx';
import { WORDS, type Word } from '../src/client/lib/words.ts';
// UI unit tests: the real components rendered to HTML on the server (no browser). Layout, motion and clicks are in Playwright.
const html = (el: any) => renderToStaticMarkup(el);
const EMOJI = /\p{Extended_Pictographic}/u;
const word = (over: Partial<Word> = {}): Word => ({ ...WORDS.find((w) => w.relation === 'false' && w.zhForm !== w.form) ?? WORDS[0]!, ...over });
const state = (over: Record<string, any> = {}): any => ({
  code: 'T', phase: 'question', round: 3, total: 10, players: [{ id: 'me', name: 'Alice', role: 'player', score: 0, choice: null, dir: 'zh2ja', hints: [] }],
  chat: [], options: ['a', 'b', 'c', 'd'], correct: -1, deadline: 0, word: word(), ...over,
});
const card = (over: Record<string, any> = {}, me: Record<string, any> = {}) =>
  html(h(CardTop, { state: state({ ...over, players: [{ id: 'me', name: 'Alice', role: 'player', score: 0, choice: null, dir: 'zh2ja', hints: [], ...me }] }), meId: 'me', meName: 'Alice' }));
const count = (s: string, needle: string) => s.split(needle).length - 1;

test('CardTop question: the word and its reading; the Hint sentence only once paid; x2 only on the final card', () => {
  const w = word();
  const out = card();
  assert.equal(count(out, 'tbl-word-text'), 1);
  assert.ok(out.includes(`>${w.form}<`), 'the Japanese form (Chinese speakers guess the Japanese meaning)');
  assert.ok(out.includes(`tbl-reading">${w.reading}<`));
  assert.ok(!out.includes('tbl-ai'), 'no Hint sentence before it is paid');
  assert.ok(!out.includes('tbl-final'));
  assert.ok(!out.includes(w.ja) && !out.includes(w.zh), 'no meanings in the question');
  const paid = card({}, { hints: ['ai'] });
  assert.ok(paid.includes('data-testid="hint-text"'));
  assert.ok(paid.includes(hintFor(w, false).replace(/"/g, '&quot;')));
  assert.ok(card({ round: 10, total: 10 }).includes('tbl-final'));
});

test('CardTop for an English speaker shows the other language form as a second label', () => {
  const w = word();
  const out = card({ view: 'ja' }, { dir: 'en' });
  assert.ok(out.includes(`>ZH <b`), out);
  assert.ok(out.includes(`>${w.zhForm}</b>`));
  assert.ok(!out.includes(`tbl-reading">${w.reading}<`), 'no reading line for the en direction');
});

test('CardTop Reverse Recall shows only the English sentence, never the word to pick', () => {
  const w = word();
  const out = card({ recallKind: 'cjkChoice', fillBlankPrompt: 'She read the ___ twice.', word: w });
  assert.ok(out.includes('data-testid="reverse-recall"'));
  assert.ok(out.includes('She read the ___ twice.'));
  assert.ok(!out.includes(w.form) && !out.includes(w.zhForm) && !out.includes(w.reading), 'the target word does not leak');
});

test('CardTop Reveal: one shared meaning for a true friend, JP and ZH side by side otherwise, the note, and the author', () => {
  const t = WORDS.find((w) => w.relation === 'true')!;
  const one = card({ phase: 'reveal', word: t });
  assert.ok(one.includes('tbl-mean-one') && !one.includes('tbl-mean-two'));
  assert.ok(!one.includes('class="tbl-note"'), 'no truncated note bar: the note opens from the Note button');
  assert.ok(one.includes('data-testid="note-btn"') && one.includes('aria-label="Note"'));
  assert.ok(one.includes('data-testid="observe-fallback"') || one.includes('data-testid="observe"'), 'Observe is free in the Reveal');
  const f = word();
  const two = card({ phase: 'reveal', word: f });
  assert.ok(two.includes('tbl-mean-two') && !two.includes('tbl-mean-one'));
  assert.ok(two.includes('>JP<') && two.includes('>ZH<'));
  assert.ok(!two.includes(f.facts[0]!.slice(0, 20)), 'the note is not on the card any more: it opens from the Note button and lives in the Journal');
  assert.ok(card({ phase: 'reveal', word: { ...f, by: 'kumo' } }).includes('by @kumo'));
});

test('hintFor: the Japanese or Chinese clue from the pool, else first letter and length for community words', () => {
  const w = WORDS.find((x) => x.clues)!;
  assert.equal(hintFor(w, false), w.clues![0]);
  assert.equal(hintFor(w, true), w.clues![1]);
  const community = { ...w, id: 999_999, form: 'zz', clues: undefined, ja: 'letter / note', zh: 'toilet paper' } as Word;
  assert.equal(hintFor(community, false), 'Starts with "L", 6 letters');
  assert.equal(hintFor(community, true), 'Starts with "T", 12 letters');
  assert.equal(hintFor({ ...community, ja: '' }, false), '');
});

test('KitButton: accessible name, greyed with a reason, waiting, badge, letter, static rows; never a native control or a pill', () => {
  const tok = html(h(KitButton, { icon: 'bomb', name: 'Bomb', badge: '-40', disabled: true, reason: 'Needs 40 points' }));
  assert.ok(tok.includes('aria-label="Bomb. Needs 40 points"'));
  assert.ok(tok.includes('aria-disabled="true"') && tok.includes('is-grey') && tok.includes('kb-slash'));
  assert.ok(tok.includes('kb-badge') && tok.includes('-40'));
  assert.equal(tipText('Bomb', 'Throw one', 'Needs 40 points', true), 'Bomb: Needs 40 points');
  assert.equal(tipText('Bomb', 'Throw one'), 'Bomb: Throw one');
  const wait = html(h(KitButton, { variant: 'plank', name: 'Go', waiting: true }, 'Go'));
  assert.ok(wait.includes('aria-busy="true"') && wait.includes('kb-wait'));
  const row = html(h(KitButton, { variant: 'tag', name: 'Answer A', letter: 'A', on: true }, 'letter'));
  assert.ok(row.includes('kb-letter">A<') && row.includes('aria-pressed="true"'));
  assert.ok(!row.includes('aria-label'), 'a row is named by its text');
  assert.ok(html(h(KitButton, { variant: 'tag', name: 'x', staticRow: true }, 'x')).includes('tabindex="-1"'));
  const all = [tok, wait, row, html(h(KitSwitch, { on: true, onChange: () => {}, name: 'No flash' })), html(h(KitCheck, { on: false, onChange: () => {}, name: 'Tick' })),
    html(h(KitSelect, { value: 'a', options: [{ id: 'a', label: 'A' }], onChange: () => {}, name: 'Pick' }))].join('');
  assert.ok(!/<select|<input|type="checkbox"/.test(all), 'no native select, input or checkbox');
  assert.ok(!/rounded-full|border-radius:\s*9999|pill/.test(all), 'no pill shapes');
  assert.ok(html(h(KitSwitch, { on: true, onChange: () => {}, name: 'No flash' })).includes('>On<'), 'the switch says On/Off in words');
});

test('Sheet: a named dialog with a 44px close button, nothing when closed', () => {
  assert.equal(html(h(Sheet, { open: false, onClose: () => {}, title: 'Chat' }, 'x')), '');
  const s = html(h(Sheet, { open: true, onClose: () => {}, title: 'Chat', testId: 'c' }, 'body'));
  assert.ok(s.includes('role="dialog"') && s.includes('aria-modal="true"') && s.includes('aria-label="Chat"'));
  assert.ok(s.includes('aria-label="Close"') && s.includes('width:44px;height:44px'));
});

test('perks: every perk has a real icon, a short name and a one-line description, with no emoji; the lists match the server', () => {
  const server = readFileSync(new URL('../src/server/rooms.ts', import.meta.url), 'utf8');
  const serverVotes = JSON.parse(server.match(/const VOTE_PERKS = (\[[^\]]+\])/)![1]!.replace(/'/g, '"'));
  assert.deepEqual([...VOTE_PERKS], serverVotes, 'VOTE_PERKS matches src/server/rooms.ts');
  for (const id of new Set([...VOTE_PERKS, ...FATE_PERKS, ...Object.keys(PERK_INFO)])) {
    const info = PERK_INFO[id];
    assert.ok(info, `${id} has info`);
    assert.ok(info!.name.trim().length > 0 && info!.name.length <= 20, `${id} short name`);
    assert.ok((PERK_WHAT[id] ?? '').trim().length > 0, `${id} has a description`);
    assert.ok(!EMOJI.test(info!.name + (PERK_WHAT[id] ?? '')), `${id} has no emoji`);
    assert.ok(/<(path|circle|rect|polygon|line|ellipse)/.test(html(h(Icon, { name: info!.icon }))), `${id} icon ${info!.icon} draws`);
  }
  assert.deepEqual(perkInfo('SOME_NEW_PERK'), { icon: 'spin', name: 'Some new perk' });
});

const hz = (over: Record<string, any> = {}): any => ({ oil: 80, low: false, calm: false, mood: 'calm', glance: null, ...over });
test('LanternHud: the oil in its label, and the word Low (not colour alone) only under 25 percent', () => {
  const hi = html(h(LanternHud, { h: hz({ oil: 25 }) }));
  assert.ok(hi.includes('aria-label="Lantern oil 25 percent"') && !hi.includes('Low'));
  const lo = html(h(LanternHud, { h: hz({ oil: 12.4, low: true }) }));
  assert.ok(lo.includes('aria-label="Lantern oil 12 percent, low"') && lo.includes('>Low</i>') && lo.includes('>12%<'));
});

test('RailFace and ThreatFace draw every mood, and the calm class with No flash', () => {
  const ref = { current: 0.5 };
  for (const mood of ['calm', 'strained', 'agitated', 'flinch', 'relief']) {
    const out = html(h(RailFace, { h: hz({ mood }), avatar: { style: 0, skin: 1, hair: 1, glasses: 0, hat: 0 }, posRef: ref, posYRef: ref }));
    assert.ok(out.includes(`data-mood="${mood}"`), `${mood} drawn`);
    assert.ok(out.includes('<svg'));
  }
  assert.ok(html(h(RailFace, { h: hz({ calm: true }), avatar: { style: 0, skin: 1, hair: 1, glasses: 0, hat: 0 }, posRef: ref, posYRef: ref })).includes('is-calm'));
  assert.ok(html(h(ThreatFace, { mood: 'flinch' })).includes('<svg'));
});

test('horror art: breaches, rims, props, lantern, rift peek, scare rigs and claws render original art with no outside URLs', () => {
  const parts: string[] = [html(h(CutoutDefs)), html(h(MonsterRiftPeek)), html(h(MonsterGrabClaw))];
  for (const edge of ['left', 'right', 'top', 'bottom'] as const) {
    parts.push(html(h(EdgeProp, { edge })), html(h(HoleFrame, { edge })), html(h(HoleRim, { edge })), html(h(HoleRim, { edge, sealed: true })), html(h(BreachArt, { edge, width: 2 })));
    assert.ok(html(h(HoleRim, { edge })).includes('<svg'), `${edge} rim`);
  }
  for (const oil of [100, 40, 12, 0]) parts.push(html(h(LanternArt, { oil })));
  for (const variant of ['sprint-sides', 'sprint-twist', 'ceiling-drop', 'wall-crawl', 'head-toss']) {
    const rig = html(h(MonsterScareRig, { variant }));
    assert.ok(rig.includes('data-art="monster-jumpscare"'), `${variant} rig`);
    parts.push(rig);
  }
  const all = parts.join('');
  assert.ok(!/https?:\/\//.test(all.replace(/http:\/\/www\.w3\.org\/[^"]+/g, '')), 'no outside URLs');
  assert.ok(all.includes('data-art="monster-rift-peek"'));
  assert.ok(!EMOJI.test(all));
});

test('Daily bits, How to play and the menu art render with empty, partial and full data', () => {
  assert.equal(html(h(Marks, { marks: '' })), '');
  const m = html(h(Marks, { marks: '\u{1F7E9}\u{1F7E5}\u{1F7E9}' }));
  assert.ok(m.includes('aria-label="right, wrong, right"'), 'right and wrong in words');
  assert.equal(count(m, 'mark-right'), 2);
  assert.ok(html(h(Flame, { n: 0 })).includes('grayscale'));
  assert.ok(html(h(Flame, { n: 1 })).includes('>day<'));
  assert.ok(html(h(Flame, { n: 3, label: 'streak' })).includes('3-day streak'));
  assert.ok(html(h(Countdown, { ms: 3_600_000 * 4 + 60_000 * 12 })).length > 0);
  for (const compact of [false, true]) { const how = html(h(HowToPlay, { compact })); assert.ok(how.length > 200); assert.ok(!/<select|<input/.test(how)); }
  assert.ok(html(h(MenuArt)).includes('<svg'));
});
