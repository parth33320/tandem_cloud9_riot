import test from 'node:test';
import assert from 'node:assert/strict';
import { horrorView, pickMood } from '../src/client/components/horror/useHorror.ts';
import { buildScarePlan, sampleScareMotion, type ScareVariant } from '../src/client/components/horror/scareDirector.ts';
// The horror visuals worked out from the room state (pure, no React): thresholds, the answer mask and v2 Invariant 9.
type S = Record<string, any>;
const NOW = 1_700_000_000_000;
const st = (over: S = {}): any => ({ horrorMode: true, phase: 'question', reading: false, round: 3, recallIndices: [], lanternPct: 100, ...over });
const view = (over: S = {}, opts: S = {}) => horrorView({ state: st(over), noFlash: false, reduced: false, now: NOW, ...opts });

test('oil is clamped to 0..100, and a missing or broken value means a full lantern', () => {
  assert.equal(view({ lanternPct: -20 }).oil, 0);
  assert.equal(view({ lanternPct: 180 }).oil, 100);
  assert.equal(view({ lanternPct: undefined }).oil, 100);
  assert.equal(view({ lanternPct: Number.NaN }).oil, 100);
  assert.equal(view({ lanternPct: 'x' as any }).oil, 100);
});

test('the Low word (under 25, above 0) and night vision (under 5, 0 included) are separate thresholds', () => {
  for (const [oil, low, nv] of [[100, false, false], [25, false, false], [24, true, false], [12, true, false], [5, true, false], [4, true, true], [1, true, true], [0, false, true]] as const) {
    const v = view({ lanternPct: oil });
    assert.equal(v.low, low, `low at ${oil}`);
    assert.equal(v.nightVision, nv, `night vision at ${oil}`);
  }
  assert.equal(view({ lanternPct: 3, horrorMode: false }).nightVision, false);
  assert.equal(view({ lanternPct: 3, phase: 'waiting' }).nightVision, false);
  assert.equal(view({ lanternPct: 3, phase: 'reveal' }).nightVision, true);
});

test('the flicker: only on, above 0 and under 40, and never with No flash, reduce motion or in a blackout', () => {
  assert.equal(view({ lanternPct: 39 }).flicker, true);
  assert.equal(view({ lanternPct: 40 }).flicker, false);
  assert.equal(view({ lanternPct: 0 }).flicker, false);
  assert.equal(view({ lanternPct: 20 }, { noFlash: true }).flicker, false);
  assert.equal(view({ lanternPct: 20 }, { reduced: true }).flicker, false);
  assert.equal(view({ lanternPct: 20, horrorBlackoutUntil: NOW + 500 }).flicker, false);
  assert.equal(view({ lanternPct: 20, horrorMode: false }).flicker, false);
});

test('room darkness: 0 with horror off, grows as the oil drops, 1 at 0% or in a blackout, in the question and the Reveal', () => {
  assert.equal(view({ horrorMode: false, lanternPct: 10 }).veilOpacity, 0);
  assert.equal(view({ lanternPct: 100 }).veilOpacity, 0);
  let prev = -1;
  for (const oil of [100, 80, 60, 40, 20, 10, 5, 1]) {
    const v = view({ lanternPct: oil }).veilOpacity;
    assert.ok(v > prev || (v === prev && v === 0), `darker at ${oil}`);
    assert.ok(v < 1, `not pitch black above 0 (${oil})`);
    prev = v;
  }
  assert.equal(view({ lanternPct: 0 }).veilOpacity, 1);
  assert.equal(view({ lanternPct: 70, horrorBlackoutUntil: NOW + 1000 }).veilOpacity, 1);
  assert.equal(view({ lanternPct: 70, horrorBlackoutUntil: NOW - 1 }).veilOpacity < 1, true, 'an old blackout is over');
  assert.equal(view({ lanternPct: 10, phase: 'reveal' }).veilOpacity, view({ lanternPct: 10 }).veilOpacity);
  assert.equal(view({ lanternPct: 10, phase: 'waiting' }).veilOpacity, 0);
  assert.equal(view({ lanternPct: 10, phase: 'final' }).veilOpacity, 0);
});

test('the answer mask: on for normal question cards (also while the host reads), off on every Recall kind and in the Reveal', () => {
  assert.equal(view({}).darkRoom, true);
  assert.equal(view({ reading: true }).darkRoom, true);
  const recall = { round: 4, recallIndices: [3] };
  for (const kind of ['assembly', 'choice', 'cjkChoice', null]) assert.equal(view({ ...recall, recallKind: kind }).darkRoom, false, `recall ${kind}`);
  assert.equal(view({ ...recall, recallAssembly: { enabled: true } }).darkRoom, false);
  assert.equal(view({ phase: 'reveal' }).darkRoom, false);
  assert.equal(view({ horrorMode: false }).darkRoom, false);
});

test('v2 Invariant 9: nothing is live during the Reveal or while the host reads', () => {
  assert.equal(view({}).live, true);
  assert.equal(view({ phase: 'reveal' }).live, false);
  assert.equal(view({ reading: true }).live, false);
  assert.equal(view({ horrorMode: false }).live, false);
});

test('the face: flinch > relief > agitated > strained > calm', () => {
  const base = { flinch: false, relief: false, threat: false, owed: false, oil: 80 };
  assert.equal(pickMood(base), 'calm');
  assert.equal(pickMood({ ...base, oil: 39 }), 'strained');
  assert.equal(pickMood({ ...base, oil: 39, owed: true }), 'agitated');
  assert.equal(pickMood({ ...base, oil: 39, threat: true }), 'agitated');
  assert.equal(pickMood({ ...base, oil: 39, threat: true, relief: true }), 'relief');
  assert.equal(pickMood({ ...base, oil: 39, threat: true, relief: true, flinch: true }), 'flinch');
});

test('every scare variant gets a bounded plan and finite motion from start to end', () => {
  const variants: ScareVariant[] = ['sprint-sides', 'sprint-twist', 'ceiling-drop', 'wall-crawl', 'head-toss'];
  const real = Math.random;
  try {
    for (let vi = 0; vi < variants.length; vi++) {
      for (const r of [0.01, 0.5, 0.99]) {
        let first = true;
        // the first random pick chooses the variant; the rest sweep low, middle and high
        Math.random = () => { if (first) { first = false; return (vi + 0.5) / variants.length; } return r; };
        const plan = buildScarePlan();
        assert.equal(plan.variant, variants[vi]);
        assert.ok(Math.abs(plan.entryX) <= 70 && Math.abs(plan.entryY) <= 70, `${plan.variant} entry in view range`);
        assert.ok(plan.rushFrac >= 0.72 && plan.rushFrac <= 0.9);
        assert.ok(plan.grabA >= 18 && plan.grabA <= 82 && plan.grabB >= 18 && plan.grabB <= 82);
        for (const p of [0, 0.25, 0.5, 0.75, 1]) {
          const m = sampleScareMotion(plan, p);
          for (const k of ['opacity', 'scale', 'x', 'y', 'rotate'] as const) assert.ok(Number.isFinite(m[k]), `${plan.variant} ${k} at ${p}`);
          assert.ok(m.opacity >= 0 && m.opacity <= 1);
          assert.ok(m.scale > 0 && m.scale < 6);
          assert.equal(m.blur, 0, 'never blurred');
        }
        assert.ok(sampleScareMotion(plan, 1).scale > sampleScareMotion(plan, 0).scale, 'it rushes at the camera');
        assert.equal(sampleScareMotion(plan, -1).x, sampleScareMotion(plan, 0).x, 'p is clamped');
      }
    }
  } finally { Math.random = real; }
});
