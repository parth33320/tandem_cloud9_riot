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

/** Subtle dead-air radio static burst before host bluffs/teases. */
export function playDeadAirStatic(durationSec = 0.35) {
  const a = audio();
  if (!a || muted) return;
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
  src.connect(filter).connect(g).connect(a.destination);
  src.start();
}

/** Stereo-panned Web Audio creak / chain-rattle synced to Horror Mode left/right hatch activity. */
export function playHorrorHatchCue(side = "left", kind = "creak") {
  const a = audio();
  if (!a || muted) return;
  const panner = typeof a.createStereoPanner === "function" ? a.createStereoPanner() : null;
  if (panner) {
    panner.pan.value = side === "left" ? -0.85 : 0.85;
    panner.connect(a.destination);
  }
  const dest = panner ?? a.destination;
  const t = a.currentTime;

  if (kind === "creak") {
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.28);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.32);
  } else {
    // Metallic chain rattle: 3 rapid high-Q noise/triangle bursts
    for (let i = 0; i < 3; i++) {
      const start = t + i * 0.065;
      const osc = a.createOscillator();
      const g = a.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(920 + i * 240, start);
      osc.frequency.exponentialRampToValueAtTime(480, start + 0.05);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(0.11, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
      osc.connect(g).connect(dest);
      osc.start(start);
      osc.stop(start + 0.06);
    }
  }
}

/** A slow heartbeat (lub-dub) that warns the player the Killer Bot is hunting. Counted on window for tests. */
export function playHeartbeat() {
  if (typeof window !== "undefined") window.__tandemHeartbeats = (window.__tandemHeartbeats || 0) + 1;
  tone(62, 0, 0.14, { gain: 0.34, to: 40 });
  tone(54, 0.2, 0.16, { gain: 0.26, to: 36 });
}

// ---- Horror Mode sounds (all synthesized, nothing downloaded) ----
let ambience = null;
function noiseBuffer(a, seconds) {
  const n = Math.floor(a.sampleRate * seconds);
  const b = a.createBuffer(1, n, a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
/** A low drone with slow wind and now and then a creak. Starts after the first tap (browsers need that). Returns nothing; stop with stopHorrorAmbience. */
export function startHorrorAmbience() {
  const a = audio();
  if (!a || muted || ambience) return;
  if (typeof window !== "undefined") window.__tandemAmbience = (window.__tandemAmbience || 0) + 1;
  const master = a.createGain();
  master.gain.value = 0.0001;
  master.gain.exponentialRampToValueAtTime(0.5, a.currentTime + 3);
  master.connect(a.destination);
  const oscs = [46, 49.5, 92].map((f, i) => {
    const o = a.createOscillator(); const g = a.createGain();
    o.type = i === 2 ? "triangle" : "sine"; o.frequency.value = f; g.gain.value = i === 2 ? 0.012 : 0.045;
    o.connect(g).connect(master); o.start(); return o;
  });
  const wind = a.createBufferSource(); wind.buffer = noiseBuffer(a, 3); wind.loop = true;
  const filt = a.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 380;
  const wg = a.createGain(); wg.gain.value = 0.02;
  wind.connect(filt).connect(wg).connect(master); wind.start();
  const creak = setInterval(() => {
    if (muted) return;
    const f = 140 + Math.random() * 90;
    tone(f, 0, 0.7, { type: "sawtooth", gain: 0.018, to: f * 0.6 });
  }, 7000 + Math.floor(Math.random() * 5000));
  ambience = { master, oscs, wind, creak };
}
export function stopHorrorAmbience() {
  const a = ctx;
  if (!ambience) return;
  const { master, oscs, wind, creak } = ambience;
  ambience = null;
  clearInterval(creak);
  try {
    if (a) master.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.4);
    setTimeout(() => { oscs.forEach((o) => { try { o.stop(); } catch { /* already stopped */ } }); try { wind.stop(); } catch { /* already stopped */ } }, 500);
  } catch { /* nothing to stop */ }
}
/** Chain links rattling and a low groan: something is coming up. */
export function playHorrorRise() {
  if (typeof window !== "undefined") window.__tandemRise = (window.__tandemRise || 0) + 1;
  for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 1400, 0.05 + i * 0.09 + Math.random() * 0.03, 0.05, { type: "square", gain: 0.035, to: 700 });
  tone(70, 0, 1.2, { type: "sawtooth", gain: 0.07, to: 38 });
}
/** The jumpscare: one sharp screech and a hit. Quieter and shorter than it sounds; never louder than the other sounds by much. */
export function playJumpscare() {
  if (typeof window !== "undefined") window.__tandemJumpscares = (window.__tandemJumpscares || 0) + 1;
  tone(520, 0, 0.55, { type: "sawtooth", gain: 0.2, to: 1900 });
  tone(555, 0, 0.5, { type: "square", gain: 0.1, to: 2100 });
  tone(55, 0, 0.5, { type: "sine", gain: 0.45, to: 30 });
}
/** Caught it: a short low thud and a falling breath. */
export function playHorrorCaught() {
  tone(120, 0, 0.25, { type: "sine", gain: 0.3, to: 50 });
  tone(300, 0.05, 0.4, { type: "triangle", gain: 0.06, to: 120 });
}