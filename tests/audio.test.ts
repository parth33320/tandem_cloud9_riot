import test from 'node:test';
import assert from 'node:assert/strict';
// Horror audio smoke tests. A fake AudioContext records nothing but proves every sound builds without throwing
// (a crash here would silence or break a jumpscare), and the scare picker never repeats and uses all five archetypes.

function fakeNode(): any {
  const store: Record<string, any> = {};
  return new Proxy(function () {}, {
    get(_t, prop) {
      if (typeof prop === 'symbol' || prop === 'then') return undefined;
      if (prop === 'getChannelData') return () => (store['__data'] ??= new Float32Array(store['__len'] ?? 64));
      if (prop in store) return store[prop];
      return (store[prop] = fakeNode());
    },
    set(_t, prop, v) { store[prop as string] = v; return true; },
    apply() { return fakeNode(); },
  });
}
class FakeCtx {
  currentTime = 0; sampleRate = 8000; state = 'running';
  destination = fakeNode();
  resume() { return Promise.resolve(); }
  createBuffer(_ch: number, len: number) { const b: any = fakeNode(); b.__len = len; b.__data = new Float32Array(len); b.length = len; return b; }
  createBufferSource() { return fakeNode(); }
  createGain() { return fakeNode(); }
  createOscillator() { return fakeNode(); }
  createBiquadFilter() { return fakeNode(); }
  createConvolver() { return fakeNode(); }
  createWaveShaper() { return fakeNode(); }
  createDynamicsCompressor() { return fakeNode(); }
  createStereoPanner() { return fakeNode(); }
  createDelay() { return fakeNode(); }
}
(globalThis as any).window = { AudioContext: FakeCtx, addEventListener() {}, removeEventListener() {} };
const sfx = await import('../src/client/utils/soundEffects.js');
const W = () => (globalThis as any).window as Record<string, any>;

test('the scare picker never repeats the last archetype and uses all five', () => {
  const seen = new Set<number>();
  let last = -1;
  for (let i = 0; i < 300; i++) {
    const v = sfx.pickScareVariant(last);
    assert.ok(v >= 0 && v < 5);
    assert.notEqual(v, last, 'never the same twice in a row');
    seen.add(v); last = v;
  }
  assert.equal(seen.size, 5);
  assert.notEqual(sfx.pickScareVariant(2, () => 0.4), 2, 'a repeat draw moves on to another archetype');
});

test('each of the five jumpscare archetypes builds without throwing, counts, and records which one played', () => {
  W().__tandemJumpscares = 0; W().__tandemScareVariants = [];
  for (let v = 0; v < 5; v++) {
    sfx.playJumpscare(v);
    assert.equal(W().__tandemScareVariant, v);
  }
  assert.equal(W().__tandemJumpscares, 5);
  assert.deepEqual(W().__tandemScareVariants, [0, 1, 2, 3, 4]);
});

test('random jumpscares never play the same archetype twice in a row', () => {
  W().__tandemScareVariants = [];
  for (let i = 0; i < 40; i++) sfx.playJumpscare();
  const v: number[] = W().__tandemScareVariants;
  for (let i = 1; i < v.length; i++) assert.notEqual(v[i], v[i - 1]);
  assert.ok(new Set(v).size >= 4, 'the scares vary');
});

test('the howl is breath and wind (no oscillators) and builds without throwing; the other horror sounds and counters survive', () => {
  W().__tandemHowls = 0;
  for (let i = 0; i < 6; i++) sfx.playHorrorHowl(i % 2 ? -0.8 : 0.8);
  assert.equal(W().__tandemHowls, 6);
  const src = (sfx.playHorrorHowl as unknown as Function).toString() + '';
  assert.ok(!/createOscillator/.test(src));
  sfx.startHorrorAmbience(7, () => 50); sfx.stopHorrorAmbience();
  sfx.playHorrorPeek('left'); sfx.playHorrorSpotted(); sfx.playHorrorThunder(0.8); sfx.playHorrorEscalation(-1, 1); sfx.playHorrorHatchCue('top', 'prop');
  for (const k of ['__tandemAmbience', '__tandemPeeks', '__tandemStingers', '__tandemThunder', '__tandemEscalations', '__tandemHatchCues']) assert.ok(Number(W()[k]) >= 1, k);
});
