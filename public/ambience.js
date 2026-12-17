// The sound of each place, synthesized in the browser like the rest of the
// table's sounds (sfx.js): no files, nothing copied from any game. A place
// has a bed that loops quietly (wind, water, a machine's hum) and small
// sounds that come now and then (a hawk far off, a pig, a motor, a creak).
// The GM's "moments" (lore.js) play here too, for everybody at once.
// Follows the table's sound switch and volume; starts after the first tap.
import { sfxMuted, sfxVolume } from './sfx.js';

let ctx = null, out = null, noiseBuf = null;
let current = null; // { env, stop() }
let wanted = null;
let placeVol = 1; // the GM's volume for the map the table is in (0..2)

function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  out = ctx.createGain();
  out.gain.value = level();
  out.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  if (wanted) setPlace(wanted, true);
}
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, init, { capture: true, passive: true });
// the bed sits well under the table's effects
const level = () => (sfxMuted() ? 0 : sfxVolume() * 0.35 * placeVol);
setInterval(() => { if (out) out.gain.setTargetAtTime(level(), ctx.currentTime, 0.3); }, 1000);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- building blocks ----------
// looping filtered noise: wind, water, a crowd far away
function bed({ type = 'lowpass', f = 400, q = 0.7, v = 0.2, lfo = 0, lfoDepth = 0 }, nodes) {
  const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true;
  flt.type = type; flt.frequency.value = f; flt.Q.value = q;
  g.gain.value = 0;
  g.gain.setTargetAtTime(v, ctx.currentTime, 1.5);
  s.connect(flt).connect(g).connect(out);
  s.start(0, Math.random());
  nodes.push(s, g);
  if (lfo) { // slow swell, like waves or gusts
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.value = lfo; og.gain.value = lfoDepth;
    o.connect(og).connect(g.gain); o.start();
    nodes.push(o);
  }
}
// a steady machine tone
function hum(f, v, nodes, type = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f; g.gain.value = 0;
  g.gain.setTargetAtTime(v, ctx.currentTime, 2);
  o.connect(g).connect(out); o.start();
  nodes.push(o, g);
}
function tone({ type = 'sine', f = 440, f2 = null, t = 0, a = 0.01, d = 0.3, v = 0.1 }) {
  const at = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, at);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + a + d);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + d);
  o.connect(g).connect(out); o.start(at); o.stop(at + a + d + 0.05);
}
function burst({ t = 0, a = 0.01, d = 0.3, v = 0.1, type = 'bandpass', f = 800, f2 = null, q = 1 }) {
  const at = ctx.currentTime + t, s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; flt.type = type; flt.frequency.setValueAtTime(f, at); flt.Q.value = q;
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, at + a + d);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + d);
  s.connect(flt).connect(g).connect(out); s.start(at, Math.random()); s.stop(at + a + d + 0.05);
}

// ---------- small sounds ----------
const SOUND = {
  hawk() { tone({ type: 'sawtooth', f: 2400, f2: 1300, d: 0.5, v: 0.05 }); tone({ type: 'sine', f: 2600, f2: 1500, t: 0.55, d: 0.7, v: 0.05 }); },
  drip() { tone({ f: rnd(900, 1500), f2: rnd(400, 600), d: 0.12, v: 0.06 }); },
  pump() { for (let i = 0; i < 3; i++) burst({ t: i * 0.45, d: 0.25, v: 0.06, type: 'lowpass', f: 180 }); },
  splash() { burst({ d: 0.6, v: 0.08, f: 1200, f2: 300, q: 0.6 }); },
  creak() { tone({ type: 'sawtooth', f: rnd(70, 110), f2: rnd(50, 70), a: 0.2, d: 1.2, v: 0.04 }); },
  gull() { tone({ type: 'triangle', f: 1800, f2: 1100, d: 0.25, v: 0.04 }); tone({ type: 'triangle', f: 1700, f2: 1000, t: 0.3, d: 0.3, v: 0.035 }); },
  pig() { tone({ type: 'sawtooth', f: rnd(160, 220), f2: rnd(90, 120), d: 0.25, v: 0.06 }); burst({ d: 0.2, v: 0.04, f: 500, q: 3 }); },
  chant() { [0, 3, 7].forEach((k, i) => tone({ type: 'triangle', f: 147 * 2 ** (k / 12), t: i * 0.05, a: 0.6, d: 2.4, v: 0.03 })); },
  steam() { burst({ a: 0.2, d: 1.4, v: 0.07, type: 'highpass', f: 2500 }); },
  motor() { tone({ type: 'sawtooth', f: rnd(45, 60), f2: rnd(90, 140), a: 0.3, d: 1.2, v: 0.06 }); burst({ a: 0.1, d: 1.2, v: 0.05, type: 'lowpass', f: 300 }); },
  shout() { burst({ d: 0.35, v: 0.05, f: rnd(500, 900), q: 4 }); },
  clank() { tone({ type: 'square', f: rnd(300, 500), d: 0.08, v: 0.03 }); tone({ type: 'square', f: rnd(700, 900), t: 0.06, d: 0.1, v: 0.02 }); },
  child() { tone({ type: 'triangle', f: rnd(600, 900), f2: rnd(900, 1200), d: 0.2, v: 0.025 }); },
  crow() { tone({ type: 'sawtooth', f: 700, f2: 500, d: 0.18, v: 0.035 }); tone({ type: 'sawtooth', f: 680, f2: 480, t: 0.25, d: 0.18, v: 0.03 }); },
  bell() { tone({ f: 330, d: 2.5, v: 0.04 }); tone({ f: 660 * 1.01, d: 1.6, v: 0.015 }); },
};

// ---------- the places ----------
// bed: what loops; hum: machines; every: [sound, min s, max s]
const PLACES = {
  esp_estacao: { beds: [{ f: 350, v: 0.12, lfo: 0.08, lfoDepth: 0.05 }, { type: 'bandpass', f: 1400, q: 0.5, v: 0.03 }], hums: [[55, 0.03]], every: [['hawk', 25, 60], ['drip', 3, 9], ['pump', 12, 30], ['splash', 15, 40]] },
  esp_outra_arca: { beds: [{ f: 500, v: 0.08, lfo: 0.05, lfoDepth: 0.04 }], hums: [[60, 0.025, 'triangle'], [120, 0.01]], every: [['child', 8, 20], ['clank', 10, 25], ['creak', 14, 30]] },
  esp_culto_nova: { beds: [{ f: 700, v: 0.07, lfo: 0.1, lfoDepth: 0.04 }], hums: [[38, 0.05], [41, 0.03]], every: [['pig', 6, 16], ['chant', 20, 45], ['steam', 18, 40], ['crow', 20, 50]] },
  esp_helldrivers: { beds: [{ f: 600, v: 0.08, lfo: 0.06, lfoDepth: 0.03 }, { type: 'bandpass', f: 220, q: 0.8, v: 0.04 }], hums: [], every: [['motor', 5, 14], ['shout', 6, 15], ['clank', 8, 18]] },
  esp_castelo: { beds: [{ f: 300, v: 0.14, lfo: 0.12, lfoDepth: 0.07 }], hums: [], every: [['creak', 6, 15], ['gull', 12, 30], ['drip', 5, 12], ['clank', 15, 35]] },
  esp_delta: { beds: [{ f: 260, v: 0.1, lfo: 0.04, lfoDepth: 0.04 }], hums: [[50, 0.035], [100, 0.012, 'triangle']], every: [['drip', 6, 15], ['clank', 18, 40], ['steam', 25, 60]] },
  arca: { beds: [{ f: 450, v: 0.05 }], hums: [], every: [['child', 15, 40], ['clank', 12, 30], ['crow', 25, 60]] },
  pantano: { beds: [{ f: 380, v: 0.08, lfo: 0.07, lfoDepth: 0.03 }], hums: [], every: [['drip', 4, 10], ['splash', 15, 35], ['pump', 30, 60]] },
  mata_morta: { beds: [{ f: 600, v: 0.07, lfo: 0.05, lfoDepth: 0.04 }], hums: [], every: [['bell', 30, 70], ['crow', 15, 40]] },
  fabricas: { beds: [{ f: 520, v: 0.07 }], hums: [[50, 0.02, 'triangle']], every: [['clank', 10, 25], ['creak', 18, 40]] },
};
const DEFAULT = { beds: [{ f: 550, v: 0.06, lfo: 0.05, lfoDepth: 0.03 }], hums: [], every: [['crow', 25, 70]] };

function start(env) {
  const p = PLACES[env] || DEFAULT, nodes = [], timers = [];
  for (const b of p.beds) bed(b, nodes);
  for (const [f, v, type] of p.hums) hum(f, v, nodes, type);
  for (const [name, lo, hi] of p.every) {
    const next = () => timers.push(setTimeout(() => { if (!document.hidden && level() > 0) SOUND[name](); next(); }, rnd(lo, hi) * 1000));
    next();
  }
  return {
    env,
    stop() {
      timers.forEach(clearTimeout);
      for (const n of nodes) {
        if (n.gain) n.gain.setTargetAtTime(0, ctx.currentTime, 0.6);
        else setTimeout(() => { try { n.stop(); } catch { /* already stopped */ } }, 3000);
      }
    },
  };
}

// the place the table is in now (null: nothing)
export function setPlace(env, force = false) {
  wanted = env;
  if (!ctx || (!force && current?.env === env)) return;
  current?.stop();
  current = env ? start(env) : null;
}

// the volume the GM set for this map, in % (100 = as made, 0 = silent)
export function setPlaceVolume(pct) {
  const v = Math.max(0, Math.min(2, (Number(pct) || 0) / 100));
  if (v === placeVol) return;
  placeVol = v;
  if (out) out.gain.setTargetAtTime(level(), ctx.currentTime, 0.15);
}

export const placeVolume = () => Math.round(placeVol * 100);

// the GM's signature moments (lore.js MOMENTS), louder than the bed
const MOMENT = {
  silo() { tone({ type: 'sawtooth', f: 60, f2: 45, a: 0.3, d: 2.5, v: 0.12 }); burst({ a: 0.2, d: 2.6, v: 0.12, type: 'lowpass', f: 400, f2: 150 }); burst({ t: 1.6, a: 0.3, d: 2, v: 0.1, type: 'highpass', f: 2200 }); SOUND.chant(); },
  chant() { SOUND.chant(); setTimeout(() => SOUND.chant(), 2200); },
  hawk() { SOUND.hawk(); setTimeout(() => SOUND.hawk(), 900); },
  deep() { tone({ type: 'sine', f: 40, f2: 28, a: 0.5, d: 3, v: 0.2 }); for (let i = 0; i < 6; i++) burst({ t: i * 0.3, d: 0.5, v: 0.08, type: 'lowpass', f: 250 }); },
  searchlight() { tone({ type: 'square', f: 120, d: 0.3, v: 0.05 }); burst({ d: 0.4, v: 0.06, f: 3000, q: 2 }); },
  shot() { burst({ a: 0.002, d: 0.4, v: 0.25, type: 'lowpass', f: 1800, f2: 200 }); tone({ type: 'sine', f: 90, f2: 40, d: 0.3, v: 0.15 }); },
  engines() { for (let i = 0; i < 5; i++) setTimeout(() => SOUND.motor(), i * 350); },
  explosion() { burst({ a: 0.005, d: 2.2, v: 0.3, type: 'lowpass', f: 900, f2: 60 }); tone({ type: 'sine', f: 55, f2: 30, d: 1.5, v: 0.25 }); },
  lurch() { tone({ type: 'sawtooth', f: 55, f2: 35, a: 0.4, d: 3, v: 0.14 }); SOUND.creak(); setTimeout(() => SOUND.splash(), 1500); },
  horn() { tone({ type: 'sawtooth', f: 196, a: 0.15, d: 1.4, v: 0.08 }); tone({ type: 'sawtooth', f: 247, a: 0.15, d: 1.4, v: 0.05 }); },
  gate() { tone({ type: 'square', f: 880, d: 0.15, v: 0.05 }); setTimeout(() => tone({ type: 'sawtooth', f: 50, f2: 70, a: 0.4, d: 3.5, v: 0.12 }), 400); },
  sonar() { for (let i = 0; i < 8; i++) setTimeout(() => tone({ type: 'sine', f: 2400 + (i % 3) * 300, d: 0.05, v: 0.05 }), 300 + i * 260); },
  countdown() { for (let i = 0; i < 4; i++) setTimeout(() => tone({ type: 'sawtooth', f: 220, f2: 330, a: 0.3, d: 1.2, v: 0.07 }), i * 1400); },
};
export function playMoment(id) {
  init();
  if (!ctx || sfxMuted() || !MOMENT[id]) return;
  try { MOMENT[id](); } catch { /* sound never breaks the table */ }
}
