import test from 'node:test';
import assert from 'node:assert/strict';
import { CALLOUTS, cardLine, computeUtteranceProsody, pickCallout, pickDeepHorrorVoice } from '../src/client/lib/host.ts';
// Host voice (push 6): the card line, the DJ callouts and the horror voice.

test('reading a card says only the word: no card number and no English choices', () => {
  assert.equal(cardLine('手紙'), '手紙');
});

test('DJ callouts: every situation has 2 or 3 short clean takes, never the same take twice in a row', () => {
  const swear = /\b(damn|hell|shit|fuck|crap|ass)\b/i;
  for (const [kind, takes] of Object.entries(CALLOUTS)) {
    assert.ok(takes.length >= 2 && takes.length <= 3, kind);
    for (const t of takes) {
      assert.ok(t.split(/\s+/).length <= 8, `${kind}: "${t}" is one or two seconds`);
      assert.ok(!swear.test(t), `${kind}: clean`);
      assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(t), `${kind}: no emoji`);
    }
  }
  for (const kind of Object.keys(CALLOUTS) as (keyof typeof CALLOUTS)[]) {
    let last = '';
    for (let i = 0; i < 30; i++) { const t = pickCallout(kind, () => 0); assert.notEqual(t, last, `${kind} repeated`); last = t; }
  }
  for (const kind of ['shieldStillMissed', 'streakLost', 'teamUpBroken', 'bombParried', 'bombHit', 'leadChange', 'blindChoke', 'vowHonored', 'vowBusted', 'deadAir']) {
    assert.ok(kind in CALLOUTS, kind);
  }
});

test('the horror voice is deep baritone, slow and clearly audible within its ranges; the normal voice is not', () => {
  for (const r of [0, 0.5, 0.999]) {
    const p = computeUtteranceProsody({ horror: true, rng: () => r });
    assert.ok(p.pitch >= 0.08 && p.pitch <= 0.32, `pitch ${p.pitch}`);
    assert.ok(p.rate >= 0.58 && p.rate <= 0.72, `rate ${p.rate}`);
    assert.ok(p.volume >= 0.8 && p.volume <= 0.95, `volume ${p.volume}`);
  }
  const n = computeUtteranceProsody({ round: 2 });
  assert.equal(n.pitch, 1);
  assert.ok(n.rate > 0.9);
});

test('pickDeepHorrorVoice prefers deeper voices over higher ones and skips failed voices', () => {
  const list = [
    { name: 'Samantha', localService: true },
    { name: 'Google UK English Male', localService: false },
    { name: 'Microsoft Zira', localService: true },
  ];
  assert.equal(pickDeepHorrorVoice(list)?.name, 'Google UK English Male');
  assert.equal(pickDeepHorrorVoice(list, ['Google UK English Male'])?.name, 'Samantha');
});

