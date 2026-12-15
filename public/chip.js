// Tiny WebAudio sounds for the interactive objects: a shop bell, coins, radio
// static and three short chiptunes for the jukebox. Nothing is loaded from the
// network; every sound is synthesised on the spot and stays quiet.
let actx = null;
const ctx = () => {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch { actx = null; }
  return actx;
};

function beep(freq, at, dur, { type = 'square', vol = 0.05, slide = 0 } = {}) {
  const a = ctx();
  if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, a.currentTime + at);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), a.currentTime + at + dur);
  g.gain.setValueAtTime(0.0001, a.currentTime + at);
  g.gain.exponentialRampToValueAtTime(vol, a.currentTime + at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + at);
  o.stop(a.currentTime + at + dur + 0.02);
  return o;
}

export function bell() {
  beep(1568, 0, 0.35, { type: 'triangle', vol: 0.06 });
  beep(2093, 0.06, 0.4, { type: 'triangle', vol: 0.04 });
}
export function coins(n = 3) {
  for (let i = 0; i < Math.min(6, n); i++) beep(1900 + ((i * 377) % 600), i * 0.07, 0.09, { type: 'square', vol: 0.025 });
}
export function thud() {
  beep(140, 0, 0.18, { type: 'triangle', vol: 0.08, slide: -60 });
}
export function staticBurst(sec = 0.9) {
  const a = ctx();
  if (!a) return;
  const len = Math.floor(a.sampleRate * sec), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.sin(i / 900));
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf;
  f.type = 'bandpass';
  f.frequency.value = 1800;
  g.gain.setValueAtTime(0.05, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + sec);
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}
export function splash() {
  beep(600, 0, 0.12, { type: 'sine', vol: 0.05, slide: -380 });
  beep(420, 0.1, 0.16, { type: 'sine', vol: 0.04, slide: -260 });
}

// note names -> Hz (C4 = 261.63); '.' is a rest. Each tune: [tempo, melody, bass]
const N = (s) => {
  if (s === '.') return 0;
  const m = /^([A-G])(#?)(\d)$/.exec(s);
  const k = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * 2 ** (k / 12);
};
const TUNES = [
  // a slow waltz
  [0.28, 'E4 G4 B4 A4 G4 E4 D4 E4 G4 F#4 E4 D4 B3 . E4 G4 B4 C5 B4 A4 G4 A4 F#4 E4 . .', 'E2 . . B2 . . E2 . . D2 . . G2 . . C3 . . B2 . . E2 . .'],
  // a bouncy forró-ish step
  [0.17, 'A4 C5 E5 C5 A4 . G4 A4 C5 . B4 A4 G4 E4 . . D4 F4 A4 F4 D4 . E4 G#4 B4 . A4 . . .', 'A2 . E3 . A2 . E3 . C3 . G3 . C3 . G3 . D3 . A3 . D3 . E3 . E3 . A2 . . .'],
  // a march
  [0.2, 'C5 C5 G4 E4 G4 . C5 . D5 C5 B4 A4 G4 . . . A4 B4 C5 A4 G4 E4 F4 D4 C4 . E4 . C4 . . .', 'C3 . G2 . C3 . G2 . F2 . C3 . G2 . G2 . F2 . C3 . A2 . G2 . C3 . G2 . C3 . . .'],
];
let stopAt = 0, nodes = [];
export function playTune(i) {
  stopTune();
  const a = ctx();
  if (!a) return 0;
  const [step, mel, bass] = TUNES[((i % TUNES.length) + TUNES.length) % TUNES.length];
  const m = mel.split(' '), b = bass.split(' ');
  m.forEach((n, j) => { const f = N(n); if (f) nodes.push(beep(f, j * step, step * 0.9, { type: 'square', vol: 0.035 })); });
  b.forEach((n, j) => { const f = N(n); if (f) nodes.push(beep(f, j * step, step * 1.6, { type: 'triangle', vol: 0.05 })); });
  const dur = Math.max(m.length, b.length) * step;
  stopAt = performance.now() + dur * 1000;
  return dur;
}
export function stopTune() {
  for (const o of nodes) try { o?.stop(); } catch { /* already stopped */ }
  nodes = [];
  stopAt = 0;
}
export const tunePlaying = () => performance.now() < stopAt;
