// Table sound effects, all synthesized in the browser with Web Audio: no sound
// files to download and nothing copied from any game. Every effect is a few
// oscillators and filtered noise bursts that live for less than two seconds.
// The player can mute them (saved per browser). Nothing plays until the first
// tap or key press, as browsers require.
const KEY = 'zt:sfx';
let ctx = null,
  master = null,
  noiseBuf = null,
  muted = localStorage.getItem(KEY) === 'off',
  volume = Number(localStorage.getItem(KEY + 'Vol') || 0.55);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function init() {
  if (ctx) return ctx.state === 'suspended' ? ctx.resume() : null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC({ latencyHint: 'interactive' });
  master = ctx.createGain();
  master.gain.value = muted ? 0 : volume;
  // a gentle limiter so ten dice landing together never clip
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 6;
  master.connect(comp).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
for (const ev of ['pointerdown', 'keydown', 'touchstart'])
  addEventListener(ev, init, { capture: true, passive: true });

const ready = () => ctx && ctx.state === 'running' && !muted;
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- building blocks ----------
function env(g, t, a, peak, d, end = 0.0001) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(end, t + a + d);
}
function tone({ type = 'sine', f = 440, f2 = null, t = 0, a = 0.005, d = 0.2, v = 0.3, out = master, detune = 0 }) {
  const at = ctx.currentTime + t;
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + a + d);
  o.detune.value = detune;
  env(g, at, a, v, d);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + a + d + 0.05);
  return o;
}
function noise({ t = 0, a = 0.003, d = 0.15, v = 0.3, type = 'bandpass', f = 1200, f2 = null, q = 1, out = master }) {
  const at = ctx.currentTime + t;
  const s = ctx.createBufferSource(),
    flt = ctx.createBiquadFilter(),
    g = ctx.createGain();
  s.buffer = noiseBuf;
  s.loop = true;
  flt.type = type;
  flt.frequency.setValueAtTime(f, at);
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, at + a + d);
  flt.Q.value = q;
  env(g, at, a, v, d);
  s.connect(flt).connect(g).connect(out);
  s.start(at, Math.random() * 0.5);
  s.stop(at + a + d + 0.05);
}
// a sound panned left or right (x from -1 to 1), for hits across the screen
function panned(x) {
  if (!ctx.createStereoPanner) return master;
  const p = ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, x || 0));
  p.connect(master);
  return p;
}

// ---------- the effects ----------
const FX = {
  // dice: a rattle of small knocks while they tumble
  rattle(n = 3, ms = 900) {
    const hits = Math.min(28, 6 + n * 3);
    for (let i = 0; i < hits; i++) {
      const t = (i / hits) * (ms / 1000) * rnd(0.85, 1.05);
      noise({ t, d: rnd(0.02, 0.05), v: rnd(0.05, 0.14), f: rnd(1800, 4200), q: 4 });
      if (i % 3 === 0) tone({ type: 'triangle', f: rnd(500, 900), t, d: 0.04, v: 0.05 });
    }
  },
  land(n = 1) {
    for (let i = 0; i < Math.min(n, 8); i++) {
      const t = i * 0.035;
      noise({ t, d: 0.06, v: 0.22, type: 'lowpass', f: 900, q: 1 });
      tone({ type: 'sine', f: rnd(150, 190), f2: 80, t, d: 0.09, v: 0.18 });
    }
  },
  six() {
    // the radiation symbol: a bright crackle and a rising beep
    tone({ type: 'square', f: 880, f2: 1320, d: 0.16, v: 0.08 });
    tone({ type: 'sine', f: 1760, t: 0.08, d: 0.25, v: 0.07 });
    for (let i = 0; i < 6; i++) noise({ t: i * 0.03, d: 0.02, v: 0.08, f: 6000, q: 8 });
  },
  bio() {
    // the biohazard: a low, sick wobble
    tone({ type: 'sawtooth', f: 110, f2: 70, d: 0.4, v: 0.09 });
    tone({ type: 'sine', f: 55, d: 0.45, v: 0.15 });
  },
  success() {
    [523, 659, 784].forEach((f, i) => tone({ type: 'triangle', f, t: i * 0.07, d: 0.22, v: 0.12 }));
  },
  fail() {
    tone({ type: 'triangle', f: 330, f2: 220, d: 0.35, v: 0.12 });
  },
  // attacks
  swing(x) {
    noise({ d: 0.18, v: 0.3, f: 600, f2: 3200, q: 2, out: panned(x) });
  },
  slash(x) {
    const o = panned(x);
    noise({ d: 0.14, v: 0.32, f: 1500, f2: 5200, q: 3, out: o });
    noise({ t: 0.09, d: 0.12, v: 0.18, type: 'highpass', f: 3500, out: o });
  },
  hit(x, heavy = 1) {
    const o = panned(x);
    tone({ type: 'sine', f: 140, f2: 45, d: 0.22, v: 0.45 * heavy, out: o });
    noise({ d: 0.1, v: 0.35 * heavy, type: 'lowpass', f: 1400, out: o });
  },
  block(x) {
    const o = panned(x);
    [1240, 1870, 2660].forEach((f) => tone({ type: 'square', f, d: 0.28, v: 0.04, out: o }));
    noise({ d: 0.05, v: 0.2, f: 3000, q: 2, out: o });
  },
  shot(x) {
    const o = panned(x);
    noise({ d: 0.22, v: 0.55, type: 'lowpass', f: 3200, f2: 300, out: o });
    tone({ type: 'sine', f: 90, f2: 40, d: 0.3, v: 0.5, out: o });
    noise({ t: 0.12, d: 0.5, v: 0.05, type: 'bandpass', f: 500, out: o });
  },
  arrow(x) {
    const o = panned(x);
    tone({ type: 'triangle', f: 180, f2: 90, d: 0.1, v: 0.18, out: o });
    noise({ t: 0.02, d: 0.3, v: 0.16, f: 2400, f2: 900, q: 3, out: o });
  },
  flame(x) {
    const o = panned(x);
    noise({ a: 0.05, d: 0.8, v: 0.35, type: 'lowpass', f: 300, f2: 1800, out: o });
    noise({ a: 0.05, d: 0.7, v: 0.08, type: 'highpass', f: 5000, out: o });
  },
  miss(x) {
    noise({ d: 0.3, v: 0.2, f: 2600, f2: 700, q: 2, out: panned(x) });
  },
  down() {
    tone({ type: 'sawtooth', f: 220, f2: 55, d: 0.7, v: 0.12 });
    noise({ t: 0.1, d: 0.25, v: 0.25, type: 'lowpass', f: 400 });
  },
  // mutations
  wings() {
    // an insect buzz that swells as the mutant lifts off
    const at = ctx.currentTime;
    const o = ctx.createOscillator(),
      lfo = ctx.createOscillator(),
      lg = ctx.createGain(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(150, at);
    o.frequency.linearRampToValueAtTime(230, at + 1.1);
    lfo.frequency.value = 38;
    lg.gain.value = 60;
    lfo.connect(lg).connect(o.frequency);
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 1.5;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.16, at + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
    o.connect(f).connect(g).connect(master);
    o.start(at);
    lfo.start(at);
    o.stop(at + 1.5);
    lfo.stop(at + 1.5);
  },
  landing() {
    tone({ type: 'sine', f: 120, f2: 60, d: 0.18, v: 0.25 });
    noise({ d: 0.12, v: 0.15, type: 'lowpass', f: 700 });
  },
  acid() {
    tone({ type: 'sine', f: 300, f2: 900, d: 0.12, v: 0.12 });
    noise({ t: 0.25, a: 0.02, d: 0.7, v: 0.16, type: 'highpass', f: 4000 });
  },
  spores() {
    for (let i = 0; i < 5; i++) noise({ t: i * 0.09, d: 0.18, v: 0.14, type: 'lowpass', f: rnd(500, 900) });
  },
  roar() {
    const o = tone({ type: 'sawtooth', f: 95, f2: 60, a: 0.08, d: 0.8, v: 0.22 });
    tone({ type: 'square', f: 47, a: 0.08, d: 0.7, v: 0.1 });
    noise({ a: 0.08, d: 0.7, v: 0.18, f: 500, q: 1 });
    return o;
  },
  magnet() {
    tone({ type: 'sine', f: 60, a: 0.1, d: 0.9, v: 0.2 });
    tone({ type: 'square', f: 120, a: 0.1, d: 0.9, v: 0.03 });
    tone({ type: 'sine', f: 240, f2: 720, t: 0.5, d: 0.3, v: 0.08 });
  },
  shimmer() {
    [1047, 1319, 1568, 2093].forEach((f, i) => tone({ type: 'sine', f, t: i * 0.06, d: 0.6, v: 0.06 }));
  },
  psychic() {
    [220, 221.5, 330, 331.8].forEach((f) => tone({ type: 'sine', f, f2: f * 1.5, a: 0.15, d: 0.9, v: 0.07 }));
  },
  sonar() {
    [0, 0.25, 0.5].forEach((t, i) => tone({ type: 'sine', f: 1500 - i * 200, t, d: 0.25, v: 0.12 - i * 0.03 }));
  },
  jump() {
    tone({ type: 'square', f: 180, f2: 620, d: 0.2, v: 0.06 });
    noise({ d: 0.08, v: 0.12, type: 'lowpass', f: 600 });
  },
  dash() {
    noise({ a: 0.02, d: 0.35, v: 0.25, f: 800, f2: 4000, q: 1.5 });
  },
  heal() {
    [392, 494, 587, 784].forEach((f, i) => tone({ type: 'sine', f, t: i * 0.09, d: 0.4, v: 0.07 }));
  },
  rot() {
    tone({ type: 'sawtooth', f: 70, f2: 50, a: 0.1, d: 0.8, v: 0.08 });
    for (let i = 0; i < 6; i++) tone({ type: 'sine', f: rnd(200, 400), f2: rnd(600, 900), t: i * 0.1, d: 0.06, v: 0.06 });
  },
  bubbles() {
    for (let i = 0; i < 7; i++) tone({ type: 'sine', f: rnd(300, 500), f2: rnd(800, 1400), t: i * 0.07, d: 0.06, v: 0.08 });
  },
  vines() {
    for (let i = 0; i < 4; i++) noise({ t: i * 0.12, d: 0.15, v: 0.12, f: rnd(700, 1400), q: 6 });
  },
  cast() {
    tone({ type: 'triangle', f: 330, f2: 660, d: 0.3, v: 0.12 });
    tone({ type: 'sine', f: 990, t: 0.12, d: 0.35, v: 0.06 });
  },
  mishap() {
    tone({ type: 'sawtooth', f: 400, f2: 90, d: 0.5, v: 0.1 });
    noise({ d: 0.3, v: 0.12, f: 300, q: 2 });
  },
  // walking: soft steps with a little variation so they never repeat exactly
  step(foot = 0, soft = false) {
    const v = soft ? 0.05 : 0.09;
    noise({ d: rnd(0.04, 0.07), v, type: 'lowpass', f: rnd(500, 800) + (foot ? 80 : 0), q: 0.7 });
    noise({ t: 0.01, d: 0.03, v: v * 0.5, f: rnd(1800, 2600), q: 2 });
  },
  // vehicles
  crank() {
    // the starter grinding, a cough, then the engine catches
    for (let i = 0; i < 5; i++) noise({ t: i * 0.11, d: 0.07, v: 0.16, type: 'lowpass', f: 380 + i * 30, q: 2 });
    tone({ type: 'sawtooth', f: 48, f2: 75, t: 0.55, a: 0.04, d: 0.5, v: 0.2 });
    noise({ t: 0.55, d: 0.18, v: 0.3, type: 'lowpass', f: 900, f2: 200 });
  },
  backfire(x) {
    const o = panned(x);
    noise({ d: 0.12, v: 0.5, type: 'lowpass', f: 1600, f2: 120, out: o });
    tone({ type: 'sine', f: 70, f2: 35, d: 0.18, v: 0.35, out: o });
  },
  engineOff() {
    tone({ type: 'sawtooth', f: 60, f2: 22, d: 0.6, v: 0.14 });
    noise({ t: 0.4, d: 0.2, v: 0.06, f: 300, q: 1 });
  },
  horn(x, kind) {
    const o = panned(x);
    if (kind === 'bicycle' || kind === 'canoe' || kind === 'raft') {
      // a bell
      [2093, 2637].forEach((f, i) => tone({ type: 'sine', f, t: i * 0.12, d: 0.5, v: 0.08, out: o }));
      return;
    }
    const low = kind === 'steamcar' || kind === 'motorboat';
    for (const [t, d] of low ? [[0, 0.7]] : [[0, 0.18], [0.24, 0.32]])
      for (const f of low ? [233, 294] : [392, 494]) tone({ type: low ? 'sawtooth' : 'square', f, t, a: 0.02, d, v: 0.06, out: o });
  },
  crash(x) {
    const o = panned(x);
    noise({ d: 0.35, v: 0.6, type: 'lowpass', f: 2400, f2: 200, out: o });
    tone({ type: 'sine', f: 110, f2: 38, d: 0.4, v: 0.5, out: o });
    [870, 1310, 1940, 2610].forEach((f, i) => tone({ type: 'square', f: f * rnd(0.95, 1.05), t: 0.03 + i * 0.02, d: 0.35, v: 0.03, out: o }));
    for (let i = 0; i < 6; i++) noise({ t: 0.15 + i * 0.06, d: 0.04, v: 0.12, f: rnd(3000, 6000), q: 6, out: o });
  },
  clank(x) {
    const o = panned(x);
    [620, 990].forEach((f) => tone({ type: 'square', f, d: 0.16, v: 0.04, out: o }));
    noise({ d: 0.06, v: 0.2, f: 2200, q: 3, out: o });
  },
  breakdown() {
    for (let i = 0; i < 4; i++) noise({ t: i * 0.16, d: 0.1, v: 0.18 - i * 0.03, type: 'lowpass', f: 600 - i * 80 });
    tone({ type: 'sawtooth', f: 90, f2: 30, t: 0.1, d: 0.9, v: 0.12 });
    noise({ t: 0.6, a: 0.1, d: 1.2, v: 0.08, type: 'highpass', f: 2500 });
  },
  door() {
    noise({ d: 0.05, v: 0.25, type: 'lowpass', f: 700 });
    tone({ type: 'sine', f: 160, f2: 90, d: 0.12, v: 0.2 });
  },
  splash(x) {
    const o = panned(x);
    noise({ a: 0.01, d: 0.35, v: 0.22, f: 1400, f2: 500, q: 1, out: o });
    for (let i = 0; i < 4; i++) tone({ type: 'sine', f: rnd(500, 900), f2: rnd(1200, 1600), t: 0.08 + i * 0.05, d: 0.05, v: 0.05, out: o });
  },
  glug() {
    for (let i = 0; i < 6; i++) tone({ type: 'sine', f: rnd(180, 260), f2: rnd(380, 520), t: i * 0.12, d: 0.08, v: 0.1 });
  },
  pedal() {
    noise({ d: 0.02, v: 0.05, f: 3800, q: 6 });
  },
  // interface
  open() {
    tone({ type: 'triangle', f: 260, f2: 520, d: 0.12, v: 0.08 });
    noise({ d: 0.08, v: 0.05, f: 2000, q: 2 });
  },
  close() {
    tone({ type: 'triangle', f: 480, f2: 240, d: 0.1, v: 0.07 });
  },
  tab() {
    tone({ type: 'square', f: 660, d: 0.035, v: 0.03 });
  },
  equip() {
    tone({ type: 'square', f: 900, d: 0.05, v: 0.04 });
    tone({ type: 'square', f: 1350, t: 0.05, d: 0.08, v: 0.035 });
    noise({ d: 0.05, v: 0.1, f: 3000, q: 3 });
  },
  levelup() {
    [392, 523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', f, t: i * 0.075, d: 0.18, v: 0.05 }));
    tone({ type: 'triangle', f: 1047, t: 0.38, d: 0.6, v: 0.08 });
  },
  denied() {
    tone({ type: 'square', f: 160, d: 0.12, v: 0.06 });
    tone({ type: 'square', f: 120, t: 0.13, d: 0.14, v: 0.06 });
  },
  // ----- the Compêndio da Zona I places: ambience and map events -----
  // a wave rolling up the sand and pulling back
  waves(v = 1) {
    noise({ a: 0.6, d: 1.3, v: 0.07 * v, type: 'lowpass', f: 500, f2: 1400, q: 0.4 });
    noise({ t: 0.9, a: 0.3, d: 0.9, v: 0.04 * v, type: 'highpass', f: 2500, f2: 5000, q: 0.3 });
  },
  // a sea bird far off
  gull() {
    for (let i = 0; i < 3; i++) tone({ type: 'triangle', f: rnd(1300, 1500), f2: rnd(900, 1000), t: i * 0.22, a: 0.02, d: 0.16, v: 0.035 });
  },
  // rusted steel shifting under its own weight
  creak() {
    tone({ type: 'sawtooth', f: rnd(70, 95), f2: rnd(55, 65), a: 0.15, d: 0.9, v: 0.05 });
    noise({ a: 0.1, d: 0.8, v: 0.03, f: rnd(300, 600), q: 9 });
  },
  drip() {
    tone({ type: 'sine', f: rnd(1400, 2000), f2: rnd(500, 700), a: 0.002, d: 0.09, v: 0.06 });
    tone({ type: 'sine', f: rnd(2200, 2600), t: 0.05, a: 0.002, d: 0.04, v: 0.02 });
  },
  // the reactor, or the egg's machines: a low steady hum with a slow beat
  hum(v = 1) {
    tone({ type: 'sine', f: 55, a: 0.6, d: 2.4, v: 0.09 * v });
    tone({ type: 'sine', f: 110.7, a: 0.6, d: 2.4, v: 0.04 * v });
    tone({ type: 'triangle', f: 220, a: 0.8, d: 1.8, v: 0.012 * v });
  },
  beeps() {
    [0, 1, 2].forEach((i) => tone({ type: 'square', f: [880, 1175, 990][i] * rnd(0.98, 1.02), t: i * 0.12, d: 0.06, v: 0.025 }));
  },
  heartbeat(v = 1) {
    for (const t of [0, 0.24]) {
      tone({ type: 'sine', f: 62, f2: 40, t, a: 0.01, d: 0.18, v: 0.22 * v * (t ? 0.7 : 1) });
      noise({ t, a: 0.005, d: 0.08, v: 0.05 * v, type: 'lowpass', f: 200 });
    }
  },
  wind(v = 1) {
    noise({ a: 1.2, d: 2.2, v: 0.04 * v, type: 'bandpass', f: rnd(300, 500), f2: rnd(700, 900), q: 0.8 });
  },
  bark() {
    for (let i = 0, n = 1 + Math.floor(rnd(1, 3.5)); i < n; i++) {
      const t = i * rnd(0.22, 0.32);
      tone({ type: 'sawtooth', f: rnd(330, 420), f2: rnd(180, 220), t, a: 0.01, d: 0.12, v: 0.05 });
      noise({ t, a: 0.005, d: 0.1, v: 0.05, f: 900, q: 2 });
    }
  },
  chime() {
    [1568, 1976, 2349, 1760].forEach((f, i) => tone({ type: 'sine', f, t: i * rnd(0.12, 0.3), a: 0.003, d: 1.1, v: 0.02 }));
  },
  // a net thrown, the tide, a cloud of pollen, a gush of steam
  net() {
    noise({ d: 0.35, v: 0.2, f: 800, f2: 2400, q: 1.5 });
    for (let i = 0; i < 4; i++) noise({ t: 0.3 + i * 0.05, d: 0.04, v: 0.06, f: 3000, q: 6 });
  },
  tide() {
    noise({ a: 0.5, d: 1.6, v: 0.12, type: 'lowpass', f: 300, f2: 900, q: 0.6 });
  },
  pollen() {
    noise({ a: 0.3, d: 1.2, v: 0.05, type: 'highpass', f: 4000, q: 0.5 });
    [784, 988, 1175].forEach((f, i) => tone({ type: 'sine', f, t: i * 0.15, a: 0.1, d: 0.5, v: 0.02 }));
  },
  steam() {
    noise({ a: 0.02, d: 0.9, v: 0.12, type: 'highpass', f: 2500, f2: 1200, q: 0.4 });
  },
};

// play a named effect; silently ignored when muted or not yet unlocked
export function sfx(name, ...args) {
  if (!ready() || !FX[name]) return;
  try {
    FX[name](...args);
  } catch {
    /* an audio hiccup must never break the table */
  }
}
// the same, louder or softer (0..2): the map's ambient sounds use it so the
// GM can turn each map's ambience up or down (sectors-ui.js)
export function sfxAt(scale, name, ...args) {
  if (!ready() || !FX[name] || !(scale > 0)) return;
  const real = master, g = ctx.createGain();
  g.gain.value = Math.min(2, scale);
  g.connect(real);
  master = g; // tone() and noise() send to master by default
  try {
    FX[name](...args);
  } catch {
    /* an audio hiccup must never break the table */
  } finally {
    master = real;
  }
}
// steps are throttled: a burst of fast keyboard steps plays one sound per stride
let lastStep = 0,
  foot = 0;
export function step(soft) {
  const now = performance.now();
  if (now - lastStep < 140) return;
  lastStep = now;
  sfx('step', (foot ^= 1), soft);
}
// A running engine: a low, rough hum that rises while the vehicle moves.
// Returns { set(rev 0..1, near 0..1, x), stop() }; silent when sound is off.
export function engineVoice(kind = 'car') {
  if (!ready()) return null;
  try {
    const base = { car: 46, steamcar: 34, moped: 88, motorboat: 58 }[kind] || 50;
    const at = ctx.currentTime;
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o.type = 'sawtooth';
    o2.type = 'square';
    o.frequency.value = base;
    o2.frequency.value = base / 2;
    // the chug of the pistons
    lfo.frequency.value = kind === 'steamcar' ? 4 : base / 6;
    lg.gain.value = base * 0.18;
    lfo.connect(lg).connect(o.frequency);
    f.type = 'lowpass';
    f.frequency.value = kind === 'moped' ? 1400 : 520;
    f.Q.value = 2;
    g.gain.value = 0.0001;
    o.connect(f);
    o2.connect(f);
    f.connect(g);
    if (pan) g.connect(pan).connect(master);
    else g.connect(master);
    for (const x of [o, o2, lfo]) x.start(at);
    let alive = true;
    return {
      set(rev = 0, near = 1, x = 0) {
        if (!alive) return;
        const t = ctx.currentTime;
        o.frequency.setTargetAtTime(base * (1 + rev * 0.9), t, 0.12);
        o2.frequency.setTargetAtTime((base / 2) * (1 + rev * 0.9), t, 0.12);
        lfo.frequency.setTargetAtTime((kind === 'steamcar' ? 4 : base / 6) * (1 + rev), t, 0.2);
        g.gain.setTargetAtTime(muted ? 0.0001 : Math.max(0.0001, (0.035 + rev * 0.035) * near), t, 0.1);
        if (pan) pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, x)), t, 0.1);
      },
      stop() {
        if (!alive) return;
        alive = false;
        const t = ctx.currentTime;
        g.gain.setTargetAtTime(0.0001, t, 0.15);
        for (const x of [o, o2, lfo]) x.stop(t + 0.8);
      },
    };
  } catch {
    return null;
  }
}
export const sfxMuted = () => muted;
export function setSfxMuted(v) {
  muted = !!v;
  localStorage.setItem(KEY, muted ? 'off' : 'on');
  if (master) master.gain.value = muted ? 0 : volume;
}
export function setSfxVolume(v) {
  volume = Math.max(0, Math.min(1, v));
  localStorage.setItem(KEY + 'Vol', String(volume));
  if (master && !muted) master.gain.value = volume;
}
export const sfxVolume = () => volume;
export const motionReduced = () => reduced.matches;
// other files bring their own effects (the Saurians' hisses, saurian-fx.js),
// built from the same blocks and silenced by the same mute
export function addSfx(more) {
  Object.assign(FX, more);
}
export const sfxKit = { tone: (o) => tone(o), noise: (o) => noise(o), panned: (x) => panned(x), rnd };
