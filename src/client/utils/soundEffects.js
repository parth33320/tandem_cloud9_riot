// Synthesized sound effects (Web Audio API) — no downloaded files needed.
let ctx = null;
let muted = false;

function audio() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

// Browsers (especially phones) block audio until the first touch: unlock on the first gesture.
if (typeof window !== "undefined") {
  const unlock = () => {
    const a = audio();
    if (a) { const b = a.createBuffer(1, 1, 22050); const src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); src.start(0); }
    if (a?.state === "running") ["pointerdown", "keydown", "touchend"].forEach((e) => window.removeEventListener(e, unlock));
  };
  ["pointerdown", "keydown", "touchend"].forEach((e) => window.addEventListener(e, unlock, { passive: true }));
}

/** Turn every sound effect on or off. */
export function setSfxMuted(m) { muted = !!m; }

function tone(freq, start, dur, { type = "sine", gain = 0.2, to } = {}) {
  const a = audio();
  if (!a || muted) return;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Card swoosh: a short burst of filtered noise sweeping down. */
export function playSwoosh() {
  const a = audio();
  if (!a || muted) return;
  const len = Math.floor(a.sampleRate * 0.35);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(3000, a.currentTime);
  f.frequency.exponentialRampToValueAtTime(400, a.currentTime + 0.35);
  const g = a.createGain();
  g.gain.value = 0.35;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

/** Clock tick. */
export function playTick() { tone(1500, 0, 0.05, { type: "square", gain: 0.08 }); }

/** Correct: bright rising chime. */
export function playCorrect() {
  tone(880, 0, 0.25, { gain: 0.18 });
  tone(1320, 0.1, 0.35, { gain: 0.15 });
  tone(1760, 0.2, 0.5, { gain: 0.1 });
}

/** Wrong: low buzzer. */
export function playWrong() {
  tone(180, 0, 0.45, { type: "sawtooth", gain: 0.12, to: 110 });
}

/** Filtered noise burst (used for the ink splat). */
function noise(dur, { start = 0, from = 1200, to = 200, gain = 0.3, type = "lowpass" } = {}) {
  const a = audio();
  if (!a || muted) return;
  const t = a.currentTime + start;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

/** Ink bomb: a wet thump and splatter. Quieter when it hits someone else. */
export function playSplat(loud = true) {
  const k = loud ? 0.55 : 0.25;
  tone(140, 0, 0.3, { gain: 0.35 * k, to: 45 });
  noise(0.35, { from: 2500, to: 300, gain: 0.45 * k });
  noise(0.2, { start: 0.12, from: 1800, to: 500, gain: 0.2 * k });
}

/** Shield raised: a bright shimmer. */
export function playShieldUp() {
  tone(660, 0, 0.35, { type: "triangle", gain: 0.12, to: 880 });
  tone(990, 0.06, 0.4, { type: "triangle", gain: 0.09, to: 1320 });
}

/** A bomb hits a shield: metallic clang. */
export function playBlock() {
  tone(1250, 0, 0.25, { type: "square", gain: 0.07 });
  tone(2480, 0, 0.35, { type: "triangle", gain: 0.08 });
  tone(310, 0, 0.18, { gain: 0.2, to: 160 });
}

/** Emoji reaction: a soft bubble pop. */
export function playPop() { tone(520, 0, 0.09, { gain: 0.1, to: 980 }); }

/** Chat message from someone else: two gentle notes. */
export function playMessage() {
  tone(1046, 0, 0.12, { gain: 0.06 });
  tone(1318, 0.08, 0.16, { gain: 0.05 });
}

/** Clue taken: a short click. */
export function playClue() { tone(2000, 0, 0.04, { type: "triangle", gain: 0.1, to: 1400 }); }

/** Streak: a rising run, one note per right answer in a row (up to 5). */
export function playStreak(n) {
  const notes = [784, 880, 1046, 1175, 1318];
  for (let i = 0; i < Math.min(5, Math.max(2, n)); i++) tone(notes[i], 0.45 + i * 0.08, 0.18, { type: "triangle", gain: 0.16 });
}

/** Scores go dark: a low falling tone, after the card swoosh. */
export function playDark() { tone(330, 0.5, 0.7, { gain: 0.14, to: 110 }); }

/** Final result: a fanfare for the winner, a gentle falling phrase otherwise. */
export function playFinale(won) {
  if (won) {
    [523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.2, { type: "triangle", gain: 0.14 }));
    [523, 659, 784, 1046].forEach((f) => tone(f, 0.4, 0.9, { type: "triangle", gain: 0.08 }));
  } else {
    [659, 587, 523, 392].forEach((f, i) => tone(f, i * 0.16, 0.28, { gain: 0.1 }));
  }
}

/** Subtle dead-air radio static burst before host bluffs/teases. Resolves when it has finished playing. */
export function playDeadAirStatic(durationSec = 0.35, pan = 0) {
  const a = audio();
  if (!a || muted) return Promise.resolve();
  const len = Math.floor(a.sampleRate * durationSec);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.sin((Math.PI * i) / len);
    d[i] = (Math.random() * 2 - 1) * env * 0.25;
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  filter.Q.value = 2.4;
  const g = a.createGain();
  g.gain.value = 0.14;
  const out = pan && typeof a.createStereoPanner === "function" ? (() => { const p = a.createStereoPanner(); p.pan.value = pan; p.connect(a.destination); return p; })() : a.destination;
  src.connect(filter).connect(g).connect(out);
  src.start();
  return new Promise((resolve) => { src.onended = () => resolve(); setTimeout(resolve, durationSec * 1000 + 200); });
}

/** A slow heartbeat (lub-dub) that warns the player the Killer Bot is hunting. Counted on window for tests. */
export function playHeartbeat() {
  if (typeof window !== "undefined") window.__tandemHeartbeats = (window.__tandemHeartbeats || 0) + 1;
  tone(62, 0, 0.14, { gain: 0.34, to: 40 });
  tone(54, 0.2, 0.16, { gain: 0.26, to: 36 });
}

// ---- Horror Mode sounds (cinema-grade procedural Web Audio, zero 8-bit raw beeps) ----
const count = (k) => { if (typeof window !== "undefined") window[k] = (window[k] || 0) + 1; };
/** Seeded random numbers (mulberry32), so each game gets its own repeatable ambience. */
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function noiseBuffer(a, seconds, color = "white") {
  const n = Math.floor(a.sampleRate * seconds);
  const b = a.createBuffer(1, n, a.sampleRate);
  const d = b.getChannelData(0);
  if (color === "brown") {
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = Math.max(-1, Math.min(1, last * 3.4));
    }
  } else if (color === "pink") {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.085;
      b6 = w * 0.115926;
    }
  } else {
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  return b;
}

// Shared concrete-hallway reverb & analog saturation bus for realistic dark acoustics.
let horrorBus = null;
function makeImpulse(a, seconds = 2.6, decay = 2.8) {
  const len = Math.floor(a.sampleRate * seconds);
  const ir = a.createBuffer(2, len, a.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const w = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      // Darken late reflections like wet concrete
      const alpha = 0.12 + 0.55 * (1 - t);
      lp += alpha * (w - lp);
      d[i] = lp * (i < 400 ? i / 400 : 1);
    }
  }
  return ir;
}
function makeSatCurve(amount = 14) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    c[i] = Math.tanh(x * amount) / Math.tanh(amount);
  }
  return c;
}
function getHorrorBus(a) {
  if (horrorBus && horrorBus.ctx === a) return horrorBus;
  const dry = a.createGain(); dry.gain.value = 0.9;
  const wet = a.createGain(); wet.gain.value = 0.65;
  const conv = a.createConvolver(); conv.buffer = makeImpulse(a, 2.5, 2.6);
  const wetLp = a.createBiquadFilter(); wetLp.type = "lowpass"; wetLp.frequency.value = 2600;
  const comp = a.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5.5; comp.attack.value = 0.003; comp.release.value = 0.28;
  const master = a.createGain(); master.gain.value = 0.95;
  dry.connect(comp);
  conv.connect(wetLp).connect(wet).connect(comp);
  comp.connect(master).connect(a.destination);
  horrorBus = { ctx: a, dry, wet: conv, comp, master, curve: makeSatCurve(6) };
  return horrorBus;
}
/** A stereo output at pan -1..1 feeding dry + reverb sends (falls back to centre on old browsers). */
function panned(a, pan, into, wetAmt = 0.35) {
  const bus = into ? null : getHorrorBus(a);
  const dryDest = into ?? bus.dry;
  const panNode = typeof a.createStereoPanner === "function" ? a.createStereoPanner() : null;
  if (panNode) {
    panNode.pan.value = Math.max(-1, Math.min(1, pan));
    panNode.connect(dryDest);
    if (bus && wetAmt > 0) {
      const send = a.createGain(); send.gain.value = wetAmt;
      panNode.connect(send).connect(bus.wet);
    }
    return panNode;
  }
  return dryDest;
}
/** One filtered noise hit into `dest`. */
function hiss(a, dest, t, dur, { type = "bandpass", from = 2000, to = 800, q = 1, gain = 0.2, attack = 0.005, color = "pink" } = {}) {
  const src = a.createBufferSource(); src.buffer = noiseBuffer(a, dur + 0.08, color);
  const f = a.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(Math.max(20, from), t); f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(attack, dur * 0.8)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(dest); src.start(t); src.stop(t + dur + 0.08);
}
/** One filtered oscillator note into `dest`. */
function osc(a, dest, t, dur, freq, { type = "sine", gain = 0.2, to, attack = 0.01, detune = 0, lp } = {}) {
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(Math.max(20, freq), t);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(attack, dur * 0.85)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (lp) {
    const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp;
    o.connect(f).connect(g).connect(dest);
  } else {
    o.connect(g).connect(dest);
  }
  o.start(t); o.stop(t + dur + 0.06);
  return o;
}
/** Inharmonic FM metallic strike (chains, iron grate, steel floor bar) — sounds like real iron, not a triangle beep. */
function fmMetal(a, dest, t, dur, baseFreq, { ratio = 2.76, index = 340, gain = 0.14 } = {}) {
  const car = a.createOscillator();
  const mod = a.createOscillator();
  const mg = a.createGain();
  const bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = baseFreq * 1.4; bp.Q.value = 1.6;
  const g = a.createGain();
  car.type = "sine"; mod.type = "sine";
  car.frequency.setValueAtTime(baseFreq, t);
  mod.frequency.setValueAtTime(baseFreq * ratio, t);
  mg.gain.setValueAtTime(index, t);
  mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.75);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  mod.connect(mg).connect(car.frequency);
  car.connect(bp).connect(g).connect(dest);
  car.start(t); mod.start(t);
  car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
}

const EDGE_PAN = { left: -0.9, right: 0.9, top: 0, bottom: 0 };

/**
 * The prop at one of the four edges, panned to where it is, with real hall reverb:
 * left / right = heavy metallic chain links rattling (FM iron), top = overhead iron hook scraping its grate,
 * bottom = heavy bolted iron floor bar clanking.
 * kind "empty" = subtle mechanical lantern shutter click and hollow draft.
 */
export function playHorrorHatchCue(edge = "left", kind = "prop") {
  const a = audio();
  if (!a || muted) return;
  count("__tandemHatchCues");
  const dest = panned(a, EDGE_PAN[edge] ?? 0, null, 0.55);
  const t = a.currentTime;
  if (kind === "empty") {
    // Soft metallic lantern shutter click + hollow basement draft
    hiss(a, dest, t, 0.035, { type: "bandpass", from: 1800, to: 650, q: 2.5, gain: 0.16, attack: 0.001, color: "white" });
    osc(a, dest, t + 0.01, 0.05, 165, { type: "sine", gain: 0.14, to: 72, attack: 0.002 });
    hiss(a, dest, t + 0.04, 0.55, { type: "bandpass", from: 520, to: 180, q: 3.2, gain: 0.14, attack: 0.07, color: "pink" });
    return;
  }
  if (kind === "creak") {
    hiss(a, dest, t, 0.55, { type: "bandpass", from: 320, to: 140, q: 9, gain: 0.24, attack: 0.08, color: "brown" });
    return;
  }
  if (edge === "left" || edge === "right" || kind === "rattle") {
    // Heavy rusty iron chain clinking & dragging
    for (let i = 0; i < 6; i++) {
      const s = t + i * 0.068 + Math.random() * 0.025;
      fmMetal(a, dest, s, 0.14 + Math.random() * 0.08, 620 + Math.random() * 480, { ratio: 2.41 + Math.random() * 0.65, index: 420, gain: 0.12 });
      hiss(a, dest, s, 0.065, { from: 4200, to: 2100, q: 5, gain: 0.08, attack: 0.002, color: "white" });
    }
    hiss(a, dest, t + 0.02, 0.45, { type: "bandpass", from: 1100, to: 520, q: 4, gain: 0.09, attack: 0.04, color: "pink" });
  } else if (edge === "top") {
    // Overhead steel hook scraping across an iron grate
    hiss(a, dest, t, 0.82, { type: "bandpass", from: 1200, to: 2900, q: 11, gain: 0.22, attack: 0.06, color: "white" });
    fmMetal(a, dest, t + 0.04, 0.55, 840, { ratio: 3.17, index: 260, gain: 0.09 });
    fmMetal(a, dest, t + 0.22, 0.48, 1180, { ratio: 2.71, index: 310, gain: 0.07 });
  } else {
    // Heavy bolted iron floor bar thud & metallic ring
    osc(a, dest, t, 0.55, 112, { gain: 0.42, to: 42, attack: 0.003 });
    fmMetal(a, dest, t, 0.72, 248, { ratio: 2.93, index: 290, gain: 0.15 });
    fmMetal(a, dest, t + 0.06, 0.55, 430, { ratio: 3.74, index: 220, gain: 0.08 });
    hiss(a, dest, t, 0.18, { type: "lowpass", from: 1400, to: 220, gain: 0.2, attack: 0.002, color: "pink" });
  }
}

/**
 * Monster spotted (FNaF-inspired shock slam): chest-punch sub drop, saturated dissonant brass/pipe-organ chord,
 * sharp metallic electrical snap, and dark hall reverb tail.
 */
export function playHorrorSpotted() {
  const a = audio();
  if (!a || muted) return;
  count("__tandemStingers");
  const bus = getHorrorBus(a);
  const t = a.currentTime;
  const hit = a.createGain(); hit.gain.value = 1.0;
  hit.connect(bus.dry);
  const send = a.createGain(); send.gain.value = 0.85;
  hit.connect(send).connect(bus.wet);

  // 1) Massive sub slam
  osc(a, hit, t, 0.52, 115, { gain: 0.82, to: 26, attack: 0.003 });
  hiss(a, hit, t, 0.28, { type: "lowpass", from: 480, to: 60, gain: 0.55, attack: 0.002, color: "brown" });

  // 2) Saturated dissonant brass/organ horror stab
  const shaper = a.createWaveShaper(); shaper.curve = bus.curve; shaper.oversample = "2x";
  const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 3.2;
  lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(280, t + 1.25);
  shaper.connect(lp).connect(hit);
  [[92.5, -16], [98, 12], [138.6, -8], [146.8, 15], [185, -5], [277.2, 9]].forEach(([f, d]) => {
    osc(a, shaper, t, 1.35, f, { type: "sawtooth", gain: 0.095, attack: 0.008, detune: d });
  });

  // 3) Sharp metallic snap & eerie upper resonance
  fmMetal(a, hit, t, 1.15, 580, { ratio: 3.14, index: 620, gain: 0.16 });
  hiss(a, hit, t, 0.32, { type: "bandpass", from: 2600, to: 720, q: 4.5, gain: 0.36, attack: 0.002, color: "white" });
}
/** Crisp bolt-slam / hatch-shut banish relief cue when a lit monster is driven off. */
export function playHorrorBanished(edge = "left") {
  const a = audio();
  if (!a || muted) return;
  const bus = getHorrorBus(a);
  const dest = panned(a, EDGE_PAN[edge] ?? 0, null, 0.7);
  const dry = a.createGain(); dry.gain.value = 0.85;
  dest.connect(dry).connect(bus.dry);
  const t = a.currentTime;
  osc(a, dest, t, 0.24, 150, { gain: 0.45, to: 38, attack: 0.002 });
  fmMetal(a, dest, t, 0.36, 460, { ratio: 2.38, index: 340, gain: 0.16 });
  hiss(a, dest, t, 0.22, { type: "lowpass", from: 1600, to: 240, gain: 0.22, attack: 0.002, color: "pink" });
}
/** Kept for older callers: catching the monster plays the banish/caught cue. */
export function playHorrorCaught() { playHorrorSpotted(); }

/** Thunder rolling across the stereo field (the screen flash is drawn separately). */
export function playHorrorThunder(intensity = 1) {
  const a = audio();
  if (!a || muted) return;
  count("__tandemThunder");
  const t = a.currentTime, k = Math.max(0.3, Math.min(1, intensity));
  // Distant crack followed by deep stereo rolling brown-noise thunder
  hiss(a, panned(a, -0.35 + Math.random() * 0.7, null, 0.8), t, 0.18, { type: "bandpass", from: 2600, to: 520, q: 1.5, gain: 0.24 * k, attack: 0.002, color: "white" });
  hiss(a, panned(a, -0.75, null, 0.7), t + 0.08, 3.2, { type: "lowpass", from: 290, to: 42, gain: 0.55 * k, attack: 0.12, color: "brown" });
  hiss(a, panned(a, 0.75, null, 0.7), t + 0.32, 3.6, { type: "lowpass", from: 230, to: 36, gain: 0.48 * k, attack: 0.28, color: "brown" });
  osc(a, getHorrorBus(a).dry, t + 0.1, 2.2, 46, { gain: 0.26 * k, to: 26, attack: 0.15 });
}
/**
 * A distant, hollow, wind-torn predator call. Nothing here is a pitched oscillator (no vibrato, no cartoon wolf):
 * it is breath and wind. Pink noise passes through three moving vowel formants that rise and fall like a throat,
 * a brown-noise breath wobbles under it, a thin tear of high wind rides on top and a room-sized low resonance rings
 * out after. Length, pitch drift and the fall-off differ every time.
 */
function wolfHowl(a, dest, t) {
  const dur = 3.4 + Math.random() * 1.8;
  const drift = 0.84 + Math.random() * 0.36;
  const out = a.createBiquadFilter(); out.type = "lowpass"; out.frequency.value = 2100; out.Q.value = 0.8; out.connect(dest);
  const rise = 0.5 + Math.random() * 0.12;
  // three vowel formants: low "oo", mid "aw", upper "ee" air. Each glides up through the call, then falls away.
  [[300, 470, 330, 3.5, 0.15], [680, 960, 640, 5.5, 0.12], [1450, 1850, 1250, 7.5, 0.06]].forEach(([f0, f1, f2, q, g], i) => {
    const wob = 1 + (Math.random() - 0.5) * 0.14;
    hiss(a, out, t, dur * rise, { type: "bandpass", from: f0 * drift * wob, to: f1 * drift * wob, q, gain: g, attack: 0.55 + i * 0.05, color: "pink" });
    hiss(a, out, t + dur * rise - 0.05, dur * (1 - rise) + 0.05, { type: "bandpass", from: f1 * drift * wob, to: f2 * drift * wob, q, gain: g * 0.9, attack: 0.05, color: "pink" });
  });
  // the breath: brown noise whose level wobbles slowly (a throat, not a synth)
  const breath = a.createBufferSource(); breath.buffer = noiseBuffer(a, dur + 0.1, "brown");
  const bf = a.createBiquadFilter(); bf.type = "lowpass"; bf.frequency.value = 340; bf.Q.value = 2.2;
  const bg = a.createGain(); bg.gain.setValueAtTime(0.0001, t);
  for (let k = 0; k <= 8; k++) bg.gain.linearRampToValueAtTime(0.0001 + (0.13 + Math.random() * 0.1) * Math.sin(Math.PI * (k / 8)), t + (dur * k) / 8);
  breath.connect(bf).connect(bg).connect(out); breath.start(t); breath.stop(t + dur + 0.1);
  // thin tears of cold wind high up
  hiss(a, out, t + dur * 0.15, dur * 0.7, { type: "bandpass", from: 2600 * drift, to: 1500 * drift, q: 11, gain: 0.025, attack: 0.9, color: "white" });
  // the room: a low resonance that rings after the call is gone
  hiss(a, out, t + dur * 0.3, dur + 1.2, { type: "lowpass", from: 150 * drift, to: 55, q: 9, gain: 0.12, attack: 1.0, color: "brown" });
}
/** One distant howl on its own, panned (-1 left to 1 right). The ambience calls it now and then. */
export function playHorrorHowl(pan = 0) {
  const ctx = audio();
  if (!ctx || muted) return;
  count("__tandemHowls");
  wolfHowl(ctx, panned(ctx, pan, null, 0.7), ctx.currentTime);
}
/** Whispers: airy pink-noise vowel bursts right beside one ear. */
function whispers(a, dest, t, rnd) {
  for (let i = 0; i < 6; i++) {
    const s = t + i * (0.14 + rnd() * 0.14);
    const v = [[620, 1100], [420, 1950], [560, 920], [340, 2200]][Math.floor(rnd() * 4)];
    hiss(a, dest, s, 0.16 + rnd() * 0.12, { from: v[0], to: v[1], q: 7.5, gain: 0.11, attack: 0.04, color: "pink" });
  }
}

let ambience = null;
/**
 * Outlast-style ambience, different every game (seeded): subterranean brown-noise ventilation bed,
 * beating lowpass drones, concrete-hallway reverb, and panned distant events (wood/pipe groans, FM chains,
 * far wolf howl in the wind, close ear whispers, muffled thunder). Below 40% oil it tightens and gets denser.
 */
export function startHorrorAmbience(seed = Date.now(), getOil = () => 100) {
  const a = audio();
  if (!a || muted || ambience) return;
  count("__tandemAmbience");
  const bus = getHorrorBus(a);
  const rnd = seeded(seed);
  const master = a.createGain();
  master.gain.value = 0.0001;
  master.gain.exponentialRampToValueAtTime(0.62, a.currentTime + 2.8);
  master.connect(bus.dry);
  const revSend = a.createGain(); revSend.gain.value = 0.7;
  master.connect(revSend).connect(bus.wet);

  // Dark concrete room tone (brown noise low-pass bed)
  const room = a.createBufferSource(); room.buffer = noiseBuffer(a, 5, "brown"); room.loop = true;
  const roomLp = a.createBiquadFilter(); roomLp.type = "lowpass"; roomLp.frequency.value = 140 + rnd() * 60;
  const roomG = a.createGain(); roomG.gain.value = 0.38;
  room.connect(roomLp).connect(roomG).connect(master); room.start();

  // Filtered dark sub-drone cluster that breathes slowly (Outlast hallway hum)
  const base = 36 + rnd() * 10;
  const droneLp = a.createBiquadFilter(); droneLp.type = "lowpass"; droneLp.frequency.value = 165; droneLp.Q.value = 2.4;
  const droneGain = a.createGain(); droneGain.gain.value = 0.14;
  droneLp.connect(droneGain).connect(master);
  const lfo = a.createOscillator(); const lfoG = a.createGain();
  lfo.frequency.value = 0.04 + rnd() * 0.06; lfoG.gain.value = 65;
  lfo.connect(lfoG).connect(droneLp.frequency); lfo.start();
  const oscs = [
    { f: base, type: "sine", g: 0.7 },
    { f: base * 1.045, type: "sawtooth", g: 0.16 },
    { f: base * 1.498, type: "sawtooth", g: 0.1 },
    { f: base * 2.005, type: "triangle", g: 0.14 },
  ].map((spec) => {
    const o = a.createOscillator(); const g = a.createGain();
    o.type = spec.type; o.frequency.value = spec.f; g.gain.value = spec.g;
    o.connect(g).connect(droneLp); o.start(); return o;
  });

  // Wide stereo pink-noise draft/wind
  const winds = [-0.8, 0.8].map((pan) => {
    const w = a.createBufferSource(); w.buffer = noiseBuffer(a, 5 + rnd() * 2, "pink"); w.loop = true;
    const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 280 + rnd() * 160; f.Q.value = 1.8;
    const fl = a.createOscillator(); const flg = a.createGain(); fl.frequency.value = 0.05 + rnd() * 0.08; flg.gain.value = 150;
    fl.connect(flg).connect(f.frequency); fl.start();
    const g = a.createGain(); g.gain.value = 0.12;
    w.connect(f).connect(g).connect(panned(a, pan, master, 0)); w.start();
    return { w, fl };
  });

  let timer = 0;
  const next = () => {
    const low = getOil() < 40;
    timer = setTimeout(() => {
      if (!ambience || muted) { next(); return; }
      const t = a.currentTime, pan = rnd() * 2 - 1, dest = panned(a, pan, master, 0);
      const roll = rnd();
      if (roll < 0.28) {
        // Resonant hallway pipe / wood groan (filtered noise friction, NOT raw sawtooth)
        hiss(a, dest, t, 1.35, { type: "bandpass", from: 170 + rnd() * 110, to: 85 + rnd() * 40, q: 12, gain: 0.3, attack: 0.22, color: "brown" });
      } else if (roll < 0.5) {
        // Distant heavy iron chain clink in the dark
        for (let i = 0; i < 4; i++) fmMetal(a, dest, t + i * 0.1, 0.22, 520 + rnd() * 420, { ratio: 2.6 + rnd() * 0.8, index: 300, gain: 0.055 });
      } else if (roll < 0.65) {
        wolfHowl(a, panned(a, pan * 0.9, master, 0), t);
      } else if (roll < 0.84) {
        whispers(a, panned(a, pan > 0 ? 0.92 : -0.92, master, 0), t, rnd);
      } else {
        hiss(a, dest, t, 3.6, { type: "lowpass", from: 210, to: 38, gain: 0.38, attack: 0.7, color: "brown" });
      }
      count("__tandemAmbienceEvents");
      next();
    }, (low ? 2800 : 4800) + rnd() * (low ? 3600 : 6200));
  };
  next();
  // Low oil: tighten dissonance & raise dread volume.
  const watch = setInterval(() => {
    if (!ambience) return;
    const low = getOil() < 40;
    oscs[1].frequency.setTargetAtTime(base * (low ? 1.072 : 1.045), a.currentTime, 1.8);
    droneGain.gain.setTargetAtTime(low ? 0.22 : 0.14, a.currentTime, 1.8);
    droneLp.frequency.setTargetAtTime(low ? 260 : 165, a.currentTime, 1.8);
  }, 1000);
  ambience = { master, revSend, room, oscs, lfo, winds, stop: () => { clearTimeout(timer); clearInterval(watch); } };
}
export function stopHorrorAmbience() {
  const a = ctx;
  if (!ambience) return;
  const { master, revSend, room, oscs, lfo, winds, stop } = ambience;
  ambience = null;
  stop();
  try {
    if (a) master.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.4);
    setTimeout(() => {
      try { room.stop(); } catch { /* already stopped */ }
      try { revSend.disconnect(); } catch { /* gone */ }
      [...oscs, lfo].forEach((o) => { try { o.stop(); } catch { /* already stopped */ } });
      winds.forEach(({ w, fl }) => { try { w.stop(); fl.stop(); } catch { /* already stopped */ } });
    }, 500);
  } catch { /* nothing to stop */ }
}
/** Old two-hatch warning upgraded to FM metal + dark groan. Kept for older callers. */
export function playHorrorRise() {
  count("__tandemRise");
  playHorrorHatchCue("left", "prop");
}
/**
 * Alien: Isolation–style escalation riser: rich atmospheric tension that swells toward an owed scare.
 * Four distinct procedural variants (low bowed-string cluster, pressurized vent breath, hull metal groan,
 * accelerating muffled heartbeat + icy harmonic whine), all glued through the hall reverb.
 */
export function playHorrorEscalation(variant = -1, level = 1) {
  const a = audio();
  if (!a || muted) return;
  count("__tandemEscalations");
  const bus = getHorrorBus(a);
  const v = variant >= 0 ? variant % 4 : Math.floor(Math.random() * 4);
  const k = Math.max(0.2, Math.min(1, level));
  const t = a.currentTime;
  const out = a.createGain(); out.gain.value = k;
  out.connect(bus.dry);
  const send = a.createGain(); send.gain.value = 0.85;
  out.connect(send).connect(bus.wet);

  if (v === 0) {
    // Low dissonant bowed brass/strings rising through a resonant filter (low -> loud -> very loud)
    const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 3.8;
    lp.frequency.setValueAtTime(140, t);
    lp.frequency.exponentialRampToValueAtTime(680, t + 1.0);
    lp.frequency.exponentialRampToValueAtTime(2800, t + 2.15);
    lp.connect(out);
    [[82.4, -14], [87.3, 12], [123.5, -7], [130.8, 10], [164.8, -5], [246.9, 13]].forEach(([f, d], i) => {
      const o = osc(a, lp, t, 2.25, f, { type: "sawtooth", gain: 0.1, to: f * 1.16, attack: 1.75, detune: d });
      const trem = a.createOscillator(); const tg = a.createGain();
      trem.frequency.value = 5.5 + i * 0.8; tg.gain.value = 14;
      trem.connect(tg).connect(o.detune); trem.start(t); trem.stop(t + 2.3);
    });
    osc(a, out, t, 2.15, 42, { gain: 0.4, to: 66, attack: 1.6 });
  } else if (v === 1) {
    // Pressurized vent air & breath panning across ears with rising icy harmonic
    hiss(a, panned(a, -0.55, out, 0), t, 1.35, { type: "bandpass", from: 220, to: 1800, q: 2.6, gain: 0.34, attack: 1.1, color: "pink" });
    hiss(a, panned(a, 0.55, out, 0), t + 0.9, 1.25, { type: "bandpass", from: 1700, to: 320, q: 2.6, gain: 0.32, attack: 0.55, color: "pink" });
    osc(a, out, t + 0.15, 1.95, 1180, { type: "sine", gain: 0.05, to: 2350, attack: 1.5 });
  } else if (v === 2) {
    // Subterranean ship-hull groan & bowed steel scrape
    hiss(a, out, t, 2.15, { type: "bandpass", from: 320, to: 2800, q: 11, gain: 0.28, attack: 1.7, color: "brown" });
    fmMetal(a, out, t, 2.05, 310, { ratio: 2.83, index: 520, gain: 0.16 });
    osc(a, out, t, 2.1, 68, { type: "sawtooth", gain: 0.11, to: 112, attack: 1.65, lp: 460 });
  } else {
    // Accelerating muffled heartbeat + creeping high glass-metal harmonic
    let s = 0;
    for (let i = 0; i < 8; i++) {
      const gap = Math.max(0.14, 0.4 - i * 0.04);
      osc(a, out, t + s, 0.14, 66, { gain: 0.48, to: 34, attack: 0.006 });
      osc(a, out, t + s + 0.12, 0.14, 54, { gain: 0.34, to: 28, attack: 0.006 });
      s += gap;
    }
    osc(a, out, t, 2.05, 932, { type: "sine", gain: 0.06, to: 1760, attack: 1.65 });
    osc(a, out, t, 2.05, 987, { type: "sine", gain: 0.045, to: 1850, attack: 1.65 });
  }
}
/** The five jumpscare archetypes. Each builds one hit into `hit` (a gain feeding the dry bus and the hall reverb). */
const SCARE_COUNT = 5;
/** Which archetype plays next: random, but never the same one twice in a row. */
export function pickScareVariant(last = -1, rng = Math.random) {
  let v = Math.floor(rng() * SCARE_COUNT);
  if (v === last) v = (v + 1 + Math.floor(rng() * (SCARE_COUNT - 1))) % SCARE_COUNT;
  return v;
}
const rr = (min, max) => min + Math.random() * (max - min);
function saturate(a, bus, dest, lpFrom = 4400, lpTo = 320, lpDur = 1.2, t = a.currentTime) {
  const shaper = a.createWaveShaper(); shaper.curve = bus.curve; shaper.oversample = "2x";
  const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 4.4;
  lp.frequency.setValueAtTime(lpFrom, t); lp.frequency.exponentialRampToValueAtTime(lpTo, t + lpDur);
  shaper.connect(lp).connect(dest);
  return shaper;
}
// 0: sub-bass slam + tearing shriek (the original cinema hit)
function scareSlamShriek(a, bus, hit, t, shift) {
  // 0) Micro-gasp / reverse-like air pull right into the impact
  hiss(a, hit, t, 0.09, { type: "bandpass", from: 420 * shift, to: 1850 * shift, q: 3.0, gain: 0.28, attack: 0.075, color: "pink" });

  // 1) Chest-rattling cinema sub drop & transient punch
  osc(a, hit, t, 0.78, 102 * shift, { gain: 0.98, to: 21, attack: 0.002 });
  hiss(a, hit, t, 0.42, { type: "lowpass", from: 660, to: 48, gain: 0.68, attack: 0.002, color: "brown" });

  // 2) Saturated dissonant horror brass/string stab
  const shaper = a.createWaveShaper(); shaper.curve = bus.curve; shaper.oversample = "2x";
  const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 4.4;
  lp.frequency.setValueAtTime(4400, t); lp.frequency.exponentialRampToValueAtTime(320, t + 1.25);
  shaper.connect(lp).connect(hit);
  [[73.4, -18], [77.8, 14], [110, -10], [116.5, 16], [155.6, -8], [233.1, 11], [311.1, -12], [466.2, 9]].forEach(([f, d]) => {
    osc(a, shaper, t, 1.25, f * shift, { type: "sawtooth", gain: 0.092, attack: 0.005, detune: d });
  });

  // 3) Dual-formant organic horror shriek / tearing scrape
  const shrieker = a.createBufferSource(); shrieker.buffer = noiseBuffer(a, 1.1, "white");
  const sg = a.createGain();
  sg.gain.setValueAtTime(0.0001, t);
  sg.gain.exponentialRampToValueAtTime(0.48, t + 0.012);
  sg.gain.exponentialRampToValueAtTime(0.3, t + 0.36);
  sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
  const f1 = a.createBiquadFilter(); f1.type = "bandpass"; f1.Q.value = 7.5;
  f1.frequency.setValueAtTime(720 * shift, t); f1.frequency.exponentialRampToValueAtTime(2480 * shift, t + 0.25); f1.frequency.exponentialRampToValueAtTime(1060 * shift, t + 1.02);
  const f2 = a.createBiquadFilter(); f2.type = "bandpass"; f2.Q.value = 9.0;
  f2.frequency.setValueAtTime(1550 * shift, t); f2.frequency.exponentialRampToValueAtTime(4050 * shift, t + 0.22); f2.frequency.exponentialRampToValueAtTime(1820 * shift, t + 1.02);
  shrieker.connect(f1).connect(sg);
  shrieker.connect(f2).connect(sg);
  sg.connect(shaper);
  shrieker.start(t); shrieker.stop(t + 1.08);

  // 4) Metallic screech ring-out
  fmMetal(a, hit, t, 1.22, 690 * shift, { ratio: 2.76, index: 800, gain: 0.22 });
  fmMetal(a, hit, t + 0.02, 1.02, 1140 * shift, { ratio: 3.41, index: 690, gain: 0.14 });

  // 5) Pounding sprint footstep impacts synced to the monster charging toward the lens
  [0.14, 0.32, 0.49, 0.62].forEach((offset, idx) => {
    const pan = idx % 2 === 0 ? -0.25 : 0.25;
    const dest = panned(a, pan, hit, 0.4);
    const vol = 0.26 + idx * 0.13;
    osc(a, dest, t + offset, 0.18, 92 - idx * 6, { gain: vol, to: 28, attack: 0.004 });
    hiss(a, dest, t + offset, 0.09, { type: "bandpass", from: 260, to: 90, q: 1.8, gain: vol * 0.55, attack: 0.003, color: "brown" });
  });

}
// 1: dissonant bowed brass stab + a gasp
function scareBrassGasp(a, bus, hit, t, shift) {
  const root = rr(104, 150) * shift;
  hiss(a, hit, t, 0.28, { type: "bandpass", from: 380, to: 1500, q: 3.4, gain: 0.34, attack: 0.24, color: "pink" }); // the gasp
  const sh = saturate(a, bus, hit, rr(3000, 5200), rr(280, 520), rr(1.1, 1.7), t + 0.22);
  // a cluster of minor seconds and a tritone, bowed in hard and bending down
  [1, 1.0595, 1.4142, 1.4983, 2.0, 2.1189, 2.8284].forEach((r, i) => {
    osc(a, sh, t + 0.22, 1.5, root * r, { type: "sawtooth", gain: 0.11, to: root * r * rr(0.93, 0.99), attack: 0.03, detune: rr(-16, 16) });
    if (i % 2) osc(a, sh, t + 0.22, 1.3, root * r * 2.003, { type: "sawtooth", gain: 0.04, attack: 0.05, detune: rr(-12, 12) });
  });
  osc(a, hit, t + 0.22, 0.5, 78 * shift, { gain: 0.62, to: 28, attack: 0.004 });
  hiss(a, hit, t + 0.22, 0.2, { type: "bandpass", from: 3200, to: 900, q: 2, gain: 0.2, attack: 0.002, color: "white" });
}
// 2: reversed inhale rushing in, then a rattling metallic crunch
function scareMetalCrunch(a, bus, hit, t, shift) {
  hiss(a, hit, t, 0.42, { type: "bandpass", from: 1900 * shift, to: 520 * shift, q: 3.8, gain: 0.4, attack: 0.4, color: "pink" }); // the inhale, backwards
  const at = t + 0.4;
  osc(a, hit, at, 0.6, rr(88, 118) * shift, { gain: 0.78, to: 24, attack: 0.002 });
  // grains of metal: fast clinks at random pitches and pans
  for (let i = 0; i < 12; i++) {
    const d = panned(a, rr(-0.8, 0.8), hit, 0.45);
    fmMetal(a, d, at + i * rr(0.018, 0.05), rr(0.08, 0.3), rr(520, 2400) * shift, { ratio: rr(2.4, 3.9), index: rr(300, 900), gain: rr(0.07, 0.17) });
    hiss(a, d, at + i * 0.03, 0.05, { type: "highpass", from: 3200, to: 2000, gain: 0.16, attack: 0.001, color: "white" });
  }
  fmMetal(a, hit, at, 1.4, 360 * shift, { ratio: 2.76, index: 640, gain: 0.2 });
}
// 3: a cluster of screaming voices (moving formants) over a racing heartbeat
function scareScreamHeart(a, bus, hit, t, shift) {
  const sh = saturate(a, bus, hit, 5200, 1500, 1.0, t);
  for (let v = 0; v < 5; v++) {
    const pitch = rr(0.8, 1.35) * shift, st = t + v * rr(0.01, 0.05);
    const src = a.createBufferSource(); src.buffer = noiseBuffer(a, 1.2, "white");
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(rr(0.22, 0.34), st + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, st + rr(0.8, 1.1));
    // "aaah" to "eeee": the first two formants slide as the scream tightens
    [[720, 1250, 8], [1220, 2350, 9], [2700, 3300, 10]].forEach(([f0, f1, q]) => {
      const f = a.createBiquadFilter(); f.type = "bandpass"; f.Q.value = q;
      f.frequency.setValueAtTime(f0 * pitch, st); f.frequency.exponentialRampToValueAtTime(f1 * pitch, st + 0.35); f.frequency.exponentialRampToValueAtTime(f0 * pitch * 0.9, st + 1.0);
      src.connect(f).connect(g);
    });
    g.connect(panned(a, rr(-0.7, 0.7), sh, 0.3));
    src.start(st); src.stop(st + 1.25);
  }
  osc(a, hit, t, 0.5, 96 * shift, { gain: 0.7, to: 26, attack: 0.003 });
  // the heartbeat races and then stops dead
  let at = t + 0.2, gap = 0.2;
  for (let i = 0; i < 9; i++) {
    osc(a, hit, at, 0.12, 64, { gain: 0.46, to: 32, attack: 0.004 });
    osc(a, hit, at + gap * 0.42, 0.1, 52, { gain: 0.32, to: 28, attack: 0.004 });
    at += gap; gap = Math.max(0.1, gap * 0.9);
  }
}
// 4: a low industrial horn dropping, with a burst of crackling static
function scareHornStatic(a, bus, hit, t, shift) {
  const sh = saturate(a, bus, hit, 1500, 240, 1.4, t);
  [[1, -9], [1.012, 8], [2.004, -5], [0.5, 4]].forEach(([r, d]) => {
    osc(a, sh, t, 1.5, 82 * r * shift, { type: "sawtooth", gain: 0.2, to: 38 * r * shift, attack: 0.03, detune: d });
  });
  osc(a, hit, t, 0.7, 70 * shift, { gain: 0.8, to: 22, attack: 0.003 });
  // static: white noise whose level is re-rolled every 12 ms (crackle), pan flickering side to side
  const n = a.createBufferSource(); n.buffer = noiseBuffer(a, 0.8, "white");
  const bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = rr(1800, 3200); bp.Q.value = 0.9;
  const cg = a.createGain(); cg.gain.setValueAtTime(0.0001, t);
  for (let k = 0; k < 60; k++) cg.gain.setValueAtTime(Math.random() < 0.28 ? 0.0001 : rr(0.1, 0.5), t + 0.04 + k * 0.012);
  cg.gain.setValueAtTime(0.0001, t + 0.8);
  n.connect(bp).connect(cg).connect(panned(a, rr(-0.8, 0.8), hit, 0.3));
  n.start(t); n.stop(t + 0.82);
  osc(a, hit, t + 0.05, 0.6, rr(2400, 3600), { type: "sine", gain: 0.05, to: 1500, attack: 0.02 }); // a thin whine
}
const SCARES = [scareSlamShriek, scareBrassGasp, scareMetalCrunch, scareScreamHeart, scareHornStatic];
let lastScare = -1;

/**
 * Cinema horror jumpscare (no 8-bit square waves). Five different archetypes (a slam and a shriek, a brass stab and a
 * gasp, a reversed inhale and a metal crunch, screaming voices over a racing heartbeat, an industrial horn and static),
 * never the same one twice in a row, each with its own random pitch shift, timing, filter sweep and stereo pan.
 * Every scare ends in the same Alien: Isolation style tension tail. `variant` forces one (tests only).
 */
export function playJumpscare(variant = -1) {
  const a = audio();
  if (!a || muted) return;
  count("__tandemJumpscares");
  const bus = getHorrorBus(a);
  const t = a.currentTime + rr(0, 0.04);
  const shift = 0.92 + Math.random() * 0.18;
  const v = variant >= 0 ? variant % SCARE_COUNT : pickScareVariant(lastScare);
  lastScare = v;
  if (typeof window !== "undefined") { window.__tandemScareVariant = v; (window.__tandemScareVariants = window.__tandemScareVariants || []).push(v); }
  const hit = a.createGain(); hit.gain.value = 1.0;
  hit.connect(bus.dry);
  const send = a.createGain(); send.gain.value = 0.92;
  hit.connect(send).connect(bus.wet);
  SCARES[v](a, bus, hit, t, shift);

  // 6) Alien: Isolation–style lingering tension aftermath (~6.8 s):
  //    low -> false-alarm secondary swell ("is another one coming?") -> slow anxious die-down
  const tail = a.createGain();
  tail.gain.setValueAtTime(0.0001, t);
  tail.gain.exponentialRampToValueAtTime(0.32, t + 0.9);
  tail.gain.exponentialRampToValueAtTime(0.18, t + 1.85);
  tail.gain.exponentialRampToValueAtTime(0.38, t + 3.05); // subtle false-alarm swell
  tail.gain.exponentialRampToValueAtTime(0.15, t + 4.4);
  tail.gain.exponentialRampToValueAtTime(0.0001, t + 6.9);
  tail.connect(bus.dry);
  const tailSend = a.createGain(); tailSend.gain.value = 0.95;
  tail.connect(tailSend).connect(bus.wet);

  const tailLp = a.createBiquadFilter();
  tailLp.type = "lowpass";
  tailLp.Q.value = 2.6;
  tailLp.frequency.setValueAtTime(980, t);
  tailLp.frequency.exponentialRampToValueAtTime(320, t + 1.9);
  tailLp.frequency.exponentialRampToValueAtTime(1180, t + 3.0);
  tailLp.frequency.exponentialRampToValueAtTime(180, t + 6.85);
  tailLp.connect(tail);

  // Dissonant minor-second / tritone bowed string drone that refuses to cut off cleanly
  [[55, -10], [58.3, 11], [82.4, -7], [116.5, 9], [155.6, -12]].forEach(([f, d], i) => {
    const o = osc(a, tailLp, t + 0.35, 6.6, f * shift, { type: "sawtooth", gain: 0.085, to: f * shift * (i % 2 ? 0.98 : 1.02), attack: 0.45, detune: d });
    const lfo = a.createOscillator(); const lg = a.createGain();
    lfo.frequency.value = 0.9 + i * 0.35; lg.gain.value = 11;
    lfo.connect(lg).connect(o.detune); lfo.start(t + 0.35); lfo.stop(t + 7.0);
  });

  // High trembling metallic/glass shimmer echoing overhead
  osc(a, tail, t + 0.95, 5.7, 1318 * shift, { type: "sine", gain: 0.022, to: 1244 * shift, attack: 1.1 });
  osc(a, tail, t + 1.15, 5.4, 1396 * shift, { type: "sine", gain: 0.018, to: 1318 * shift, attack: 1.3 });

  // Lingering slow heartbeat fading out in the dark
  [[1.55, 0.3], [2.3, 0.34], [2.98, 0.38], [3.8, 0.24], [4.85, 0.14], [5.9, 0.07]].forEach(([at, g]) => {
    osc(a, tail, t + at, 0.16, 62, { gain: g, to: 29, attack: 0.008 });
    osc(a, tail, t + at + 0.14, 0.14, 50, { gain: g * 0.65, to: 24, attack: 0.008 });
  });
}

/**
 * Subtle cold breath / spine-tingle sting when the lantern beam sweeps over the monster's red eyes
 * inside an edge hole (panned to that edge).
 */
export function playHorrorPeek(edge = "left") {
  const a = audio();
  if (!a || muted) return;
  count("__tandemPeeks");
  const dest = panned(a, EDGE_PAN[edge] ?? 0, null, 0.6);
  const t = a.currentTime;
  hiss(a, dest, t, 0.42, { type: "bandpass", from: 900, to: 2200, q: 5.5, gain: 0.15, attack: 0.05, color: "pink" });
  osc(a, dest, t, 0.52, 64, { type: "sine", gain: 0.24, to: 42, attack: 0.04 });
  fmMetal(a, dest, t + 0.02, 0.48, 1280, { ratio: 2.91, index: 220, gain: 0.045 });
}

// ---- Live Horror host radio-static / crackle bed & signal-drop glitch pops ----
let hostStatic = null;

/** Start a continuous bandpass radio-static + vinyl crackle bed while the Horror host speaks. */
export function startHostStaticBed() {
  const a = audio();
  if (!a || muted || hostStatic) return;
  const bus = getHorrorBus(a);
  const t = a.currentTime;
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.19, t + 0.08);
  const pan = typeof a.createStereoPanner === "function" ? a.createStereoPanner() : null;
  if (pan) {
    gain.connect(pan).connect(bus.dry);
  } else {
    gain.connect(bus.dry);
  }

  // Bandpass pink/white radio hiss
  const len = Math.floor(a.sampleRate * 3.0);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    // Sparse sharp crackle spikes over subtle hiss
    const pop = Math.random() < 0.0035 ? (Math.random() * 2 - 1) * 1.0 : 0;
    d[i] = Math.max(-1, Math.min(1, (Math.random() * 2 - 1) * 0.28 + pop));
  }
  const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
  const bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1750; bp.Q.value = 1.9;
  const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3400;
  src.connect(bp).connect(lp).connect(gain);
  src.start(t);

  // Subtle slow stereo drift + AM wobble so the radio feels alive and haunted
  let panLfo = null;
  if (pan) {
    panLfo = a.createOscillator();
    const pg = a.createGain();
    panLfo.frequency.value = 0.65;
    pg.gain.value = 0.52;
    panLfo.connect(pg).connect(pan.pan);
    panLfo.start(t);
  }

  // Low 60Hz electrical hum beneath the transmission
  const hum = a.createOscillator();
  const humG = a.createGain();
  hum.type = "sawtooth"; hum.frequency.value = 58;
  const humLp = a.createBiquadFilter(); humLp.type = "lowpass"; humLp.frequency.value = 140;
  humG.gain.value = 0.055;
  hum.connect(humLp).connect(humG).connect(gain);
  hum.start(t);

  hostStatic = { src, hum, panLfo, gain, ctx: a };
}

/** Cleanly stop the Horror host radio-static bed. */
export function stopHostStaticBed() {
  if (!hostStatic) return;
  const cur = hostStatic;
  hostStatic = null;
  try {
    const t = cur.ctx.currentTime;
    cur.gain.gain.cancelScheduledValues(t);
    cur.gain.gain.setValueAtTime(Math.max(0.0001, cur.gain.gain.value), t);
    cur.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    setTimeout(() => {
      try { cur.src.stop(); } catch { /* already stopped */ }
      try { cur.hum.stop(); } catch { /* already stopped */ }
      try { cur.panLfo?.stop(); } catch { /* already stopped */ }
      try { cur.gain.disconnect(); } catch { /* already gone */ }
    }, 180);
  } catch { /* nothing to stop */ }
}

/** Short harsh signal-drop / radio tear pop used when the Horror host stutters mid-line. */
export function playHostGlitchPop(pan = 0) {
  const a = audio();
  if (!a || muted) return;
  count("__tandemHostGlitches");
  const t = a.currentTime;
  const dest = panned(a, pan, null, 0.25);
  hiss(a, dest, t, 0.075, { type: "bandpass", from: 2600, to: 680, q: 2.2, gain: 0.42, attack: 0.001, color: "white" });
  osc(a, dest, t, 0.055, 118, { type: "sawtooth", gain: 0.24, to: 42, attack: 0.002, lp: 460 });
}

/** Stage 1 Overheat: sizzling high-pressure steam venting and metal coil warning. */
export function playOverheatSizzle() {
  const a = audio();
  if (!a || muted) return;
  const t = a.currentTime;
  const dest = a.destination;
  hiss(a, dest, t, 0.85, { type: "highpass", from: 2400, to: 4800, q: 1.5, gain: 0.38, attack: 0.04, color: "white" });
  tone(820, 0, 0.22, { type: "sawtooth", gain: 0.14, to: 410 });
}


