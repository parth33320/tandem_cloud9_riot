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

// ---- Horror Mode sounds (all synthesized with Web Audio, nothing downloaded) ----
const count = (k) => { if (typeof window !== "undefined") window[k] = (window[k] || 0) + 1; };
/** Seeded random numbers (mulberry32), so each game gets its own repeatable ambience. */
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function noiseBuffer(a, seconds) {
  const n = Math.floor(a.sampleRate * seconds);
  const b = a.createBuffer(1, n, a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
/** A stereo output at pan -1..1 (falls back to the centre on old browsers). */
function panned(a, pan, into) {
  const dest = into ?? a.destination;
  if (typeof a.createStereoPanner !== "function") return dest;
  const p = a.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(dest);
  return p;
}
/** One filtered noise hit into `dest`. */
function hiss(a, dest, t, dur, { type = "bandpass", from = 2000, to = 800, q = 1, gain = 0.2, attack = 0.005 } = {}) {
  const src = a.createBufferSource(); src.buffer = noiseBuffer(a, dur + 0.05);
  const f = a.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(dest); src.start(t); src.stop(t + dur + 0.05);
}
/** One oscillator note into `dest`. */
function osc(a, dest, t, dur, freq, { type = "sine", gain = 0.2, to, attack = 0.01, detune = 0 } = {}) {
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
  return o;
}
const EDGE_PAN = { left: -0.85, right: 0.85, top: 0, bottom: 0 };

/**
 * The prop at one of the four edges, panned to where it is:
 * left / right = a chain rattle, top = the overhead hook scraping its grate, bottom = the iron floor bar clanking.
 * kind "empty" = you checked an empty edge: a lantern shutter click and a hollow hiss.
 * ("creak" and "rattle" are kept for the old two-hatch callers.)
 */
export function playHorrorHatchCue(edge = "left", kind = "prop") {
  const a = audio();
  if (!a || muted) return;
  count("__tandemHatchCues");
  const dest = panned(a, EDGE_PAN[edge] ?? 0);
  const t = a.currentTime;
  if (kind === "empty") {
    osc(a, dest, t, 0.03, 2400, { type: "square", gain: 0.08, to: 900, attack: 0.002 });
    osc(a, dest, t + 0.035, 0.04, 1600, { type: "square", gain: 0.06, to: 700, attack: 0.002 });
    hiss(a, dest, t + 0.05, 0.6, { type: "bandpass", from: 700, to: 260, q: 4, gain: 0.09, attack: 0.08 });
    return;
  }
  if (kind === "creak") { osc(a, dest, t, 0.3, 115, { type: "sawtooth", gain: 0.12, to: 62, attack: 0.03 }); return; }
  if (edge === "left" || edge === "right" || kind === "rattle") {
    for (let i = 0; i < 5; i++) {
      const s = t + i * 0.055 + Math.random() * 0.02;
      osc(a, dest, s, 0.06, 900 + Math.random() * 900, { type: "triangle", gain: 0.09, to: 420, attack: 0.003 });
      hiss(a, dest, s, 0.05, { from: 5200, to: 2600, q: 8, gain: 0.05, attack: 0.002 });
    }
  } else if (edge === "top") {
    hiss(a, dest, t, 0.7, { from: 1400, to: 3400, q: 12, gain: 0.08, attack: 0.05 });
    osc(a, dest, t + 0.05, 0.6, 1900, { type: "sawtooth", gain: 0.02, to: 2300, attack: 0.1, detune: 7 });
  } else {
    osc(a, dest, t, 0.5, 96, { gain: 0.32, to: 58, attack: 0.003 });
    [523, 1179, 1867].forEach((f, i) => osc(a, dest, t, 0.9 - i * 0.2, f, { type: "sine", gain: 0.04, attack: 0.002 }));
    hiss(a, dest, t, 0.08, { type: "highpass", from: 3000, to: 2000, gain: 0.08, attack: 0.001 });
  }
}

/**
 * Monster spotted: a four-layer stinger glued together by a compressor:
 * a sub slam (130 to 32 Hz), a detuned brass cluster closing down through a low-pass (2400 to 420 Hz),
 * a metallic noise burst (2.2 kHz to 900 Hz) and a dark tail of about 1.1 s.
 */
export function playHorrorSpotted() {
  const a = audio();
  if (!a || muted) return;
  count("__tandemStingers");
  const t = a.currentTime;
  const comp = a.createDynamicsCompressor();
  comp.threshold.value = -18; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.25;
  const out = a.createGain(); out.gain.value = 0.9;
  comp.connect(out).connect(a.destination);
  osc(a, comp, t, 0.35, 130, { gain: 0.7, to: 32, attack: 0.004 });
  const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 3;
  lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(420, t + 1.0);
  lp.connect(comp);
  [[110, -14], [116.5, 9], [164.8, -6], [174.6, 12], [220, 0]].forEach(([f, d]) => osc(a, lp, t, 1.05, f, { type: "sawtooth", gain: 0.09, attack: 0.015, detune: d }));
  hiss(a, comp, t, 0.4, { from: 2200, to: 900, q: 6, gain: 0.32, attack: 0.002 });
  const tail = a.createBiquadFilter(); tail.type = "lowpass"; tail.frequency.value = 300;
  const delay = a.createDelay(1); delay.delayTime.value = 0.13;
  const fb = a.createGain(); fb.gain.value = 0.45;
  tail.connect(delay).connect(fb).connect(delay); delay.connect(comp);
  hiss(a, tail, t + 0.05, 1.15, { type: "lowpass", from: 600, to: 80, gain: 0.25, attack: 0.04 });
  setTimeout(() => { try { fb.disconnect(); out.disconnect(); } catch { /* gone */ } }, 2600);
}
/** Kept for older callers: catching the monster plays the stinger. */
export function playHorrorCaught() { playHorrorSpotted(); }

/** Thunder rolling across the stereo field (the screen flash is drawn separately and works on a muted phone). */
export function playHorrorThunder(intensity = 1) {
  const a = audio();
  if (!a || muted) return;
  count("__tandemThunder");
  const t = a.currentTime, k = Math.max(0.3, Math.min(1, intensity));
  hiss(a, panned(a, -0.4 + Math.random() * 0.8), t, 0.12, { type: "highpass", from: 4000, to: 1500, gain: 0.14 * k, attack: 0.001 });
  hiss(a, panned(a, -0.7), t + 0.08, 2.6, { type: "lowpass", from: 260, to: 50, gain: 0.32 * k, attack: 0.08 });
  hiss(a, panned(a, 0.7), t + 0.25, 2.9, { type: "lowpass", from: 210, to: 40, gain: 0.28 * k, attack: 0.2 });
  osc(a, a.destination, t + 0.1, 1.8, 48, { gain: 0.22 * k, to: 30, attack: 0.1 });
}
/** A far wolf howl, panned and filtered by distance. */
function wolfHowl(a, dest, t) {
  const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1500; f.connect(dest);
  const o = a.createOscillator(); const g = a.createGain(); const vib = a.createOscillator(); const vg = a.createGain();
  o.type = "triangle"; vib.frequency.value = 5.2; vg.gain.value = 9;
  vib.connect(vg).connect(o.frequency);
  o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(560, t + 0.7); o.frequency.linearRampToValueAtTime(520, t + 2.0); o.frequency.linearRampToValueAtTime(380, t + 2.6);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.4); g.gain.setValueAtTime(0.05, t + 2.0); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.7);
  o.connect(g).connect(f); o.start(t); vib.start(t); o.stop(t + 2.8); vib.stop(t + 2.8);
}
/** Whispers: short breathy bursts with shifting vowels, close to one ear. */
function whispers(a, dest, t, rnd) {
  for (let i = 0; i < 5; i++) {
    const s = t + i * (0.16 + rnd() * 0.12);
    const v = [[700, 1200], [400, 2200], [600, 1000], [300, 2700]][Math.floor(rnd() * 4)];
    hiss(a, dest, s, 0.14 + rnd() * 0.1, { from: v[0], to: v[1], q: 9, gain: 0.05, attack: 0.03 });
  }
}

let ambience = null;
/**
 * Outlast-style ambience, different every game (seeded): a drone that breathes, stereo wind, and now and then a
 * panned event (a creak, a chain, a far wolf, whispers, a slow thunder roll). Below 40 percent oil it gets denser
 * and the drone tightens. Starts after the first tap (browsers need that). Stop with stopHorrorAmbience.
 * getOil: () => current oil 0..100.
 */
export function startHorrorAmbience(seed = Date.now(), getOil = () => 100) {
  const a = audio();
  if (!a || muted || ambience) return;
  count("__tandemAmbience");
  const rnd = seeded(seed);
  const master = a.createGain();
  master.gain.value = 0.0001;
  master.gain.exponentialRampToValueAtTime(0.5, a.currentTime + 3);
  master.connect(a.destination);
  const base = 40 + rnd() * 12;
  const droneGain = a.createGain(); droneGain.gain.value = 0.05; droneGain.connect(master);
  const lfo = a.createOscillator(); const lfoG = a.createGain(); lfo.frequency.value = 0.05 + rnd() * 0.08; lfoG.gain.value = 0.025;
  lfo.connect(lfoG).connect(droneGain.gain); lfo.start();
  const oscs = [base, base * 1.06, base * 2.01].map((f, i) => {
    const o = a.createOscillator(); const g = a.createGain();
    o.type = i === 2 ? "triangle" : "sine"; o.frequency.value = f; g.gain.value = i === 2 ? 0.25 : 0.8;
    o.connect(g).connect(droneGain); o.start(); return o;
  });
  const winds = [-0.75, 0.75].map((pan) => {
    const w = a.createBufferSource(); w.buffer = noiseBuffer(a, 4 + rnd() * 2); w.loop = true;
    const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 300 + rnd() * 200; f.Q.value = 3;
    const fl = a.createOscillator(); const flg = a.createGain(); fl.frequency.value = 0.07 + rnd() * 0.1; flg.gain.value = 180;
    fl.connect(flg).connect(f.frequency); fl.start();
    const g = a.createGain(); g.gain.value = 0.03;
    w.connect(f).connect(g).connect(panned(a, pan, master)); w.start();
    return { w, fl };
  });
  let timer = 0;
  const next = () => {
    const low = getOil() < 40;
    timer = setTimeout(() => {
      if (!ambience || muted) { next(); return; }
      const t = a.currentTime, pan = rnd() * 2 - 1, dest = panned(a, pan, master);
      const roll = rnd();
      if (roll < 0.3) { const f = 120 + rnd() * 110; osc(a, dest, t, 0.9, f, { type: "sawtooth", gain: 0.03, to: f * 0.55, attack: 0.15 }); }
      else if (roll < 0.52) { for (let i = 0; i < 4; i++) osc(a, dest, t + i * 0.07, 0.05, 1100 + rnd() * 800, { type: "triangle", gain: 0.03, to: 500, attack: 0.003 }); }
      else if (roll < 0.67) wolfHowl(a, panned(a, pan * 0.9, master), t);
      else if (roll < 0.85) whispers(a, panned(a, pan > 0 ? 0.9 : -0.9, master), t, rnd);
      else hiss(a, panned(a, pan, master), t, 3, { type: "lowpass", from: 180, to: 40, gain: 0.18, attack: 0.6 });
      count("__tandemAmbienceEvents");
      next();
    }, (low ? 2500 : 4500) + rnd() * (low ? 4000 : 6500));
  };
  next();
  // Low oil: the drone tightens and swells.
  const watch = setInterval(() => {
    if (!ambience) return;
    const low = getOil() < 40;
    oscs[1].frequency.setTargetAtTime(base * (low ? 1.09 : 1.06), a.currentTime, 1.5);
    droneGain.gain.setTargetAtTime(low ? 0.08 : 0.05, a.currentTime, 1.5);
  }, 1000);
  ambience = { master, oscs, lfo, winds, stop: () => { clearTimeout(timer); clearInterval(watch); } };
}
export function stopHorrorAmbience() {
  const a = ctx;
  if (!ambience) return;
  const { master, oscs, lfo, winds, stop } = ambience;
  ambience = null;
  stop();
  try {
    if (a) master.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.4);
    setTimeout(() => {
      [...oscs, lfo].forEach((o) => { try { o.stop(); } catch { /* already stopped */ } });
      winds.forEach(({ w, fl }) => { try { w.stop(); fl.stop(); } catch { /* already stopped */ } });
    }, 500);
  } catch { /* nothing to stop */ }
}
/** Old two-hatch warning (chains and a groan). Kept for callers that still use it. */
export function playHorrorRise() {
  count("__tandemRise");
  for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 1400, 0.05 + i * 0.09 + Math.random() * 0.03, 0.05, { type: "square", gain: 0.035, to: 700 });
  tone(70, 0, 1.2, { type: "sawtooth", gain: 0.07, to: 38 });
}
/**
 * Alien Isolation style escalation: tension that builds and cuts off, leading into a scare that is owed.
 * Four variants (string swell, breathing, metal scrape, a heartbeat that speeds up), picked at random unless given.
 * level 0..1: how loud (a quiet one when something climbs in, the full one just before a scare).
 */
export function playHorrorEscalation(variant = -1, level = 1) {
  const a = audio();
  if (!a || muted) return;
  count("__tandemEscalations");
  const v = variant >= 0 ? variant % 4 : Math.floor(Math.random() * 4);
  const k = Math.max(0.2, Math.min(1, level));
  const t = a.currentTime;
  const out = a.createGain(); out.gain.value = k; out.connect(a.destination);
  if (v === 0) {
    [[196, -10], [207.7, 8], [293.7, -4], [311.1, 11]].forEach(([f, d], i) => {
      const o = osc(a, out, t, 2.0, f, { type: "sawtooth", gain: 0.035, to: f * 1.12, attack: 1.6, detune: d });
      const trem = a.createOscillator(); const tg = a.createGain(); trem.frequency.value = 7 + i; tg.gain.value = 12;
      trem.connect(tg).connect(o.detune); trem.start(t); trem.stop(t + 2.05);
    });
  } else if (v === 1) {
    hiss(a, panned(a, -0.3, out), t, 1.1, { from: 500, to: 1400, q: 2, gain: 0.12, attack: 0.9 });
    hiss(a, panned(a, 0.3, out), t + 1.0, 0.9, { from: 1300, to: 400, q: 2, gain: 0.1, attack: 0.5 });
  } else if (v === 2) {
    hiss(a, out, t, 1.8, { from: 900, to: 4200, q: 14, gain: 0.07, attack: 1.4 });
    osc(a, out, t, 1.8, 1200, { type: "sawtooth", gain: 0.015, to: 3100, attack: 1.5, detune: 13 });
  } else {
    let s = 0;
    for (let i = 0; i < 7; i++) { const gap = 0.42 - i * 0.045; osc(a, out, t + s, 0.12, 62, { gain: 0.32, to: 40, attack: 0.005 }); osc(a, out, t + s + 0.14, 0.12, 54, { gain: 0.22, to: 36, attack: 0.005 }); s += gap; }
  }
}
/** The jumpscare: one sharp screech and a hit. Quieter and shorter than it sounds; never louder than the other sounds by much. */
export function playJumpscare() {
  count("__tandemJumpscares");
  tone(520, 0, 0.55, { type: "sawtooth", gain: 0.2, to: 1900 });
  tone(555, 0, 0.5, { type: "square", gain: 0.1, to: 2100 });
  tone(55, 0, 0.5, { type: "sine", gain: 0.45, to: 30 });
}
