// What the Saurians sound and look like when they act: a hiss as they wind up,
// a spear thrust or a thrown javelin, the Couraçado's tail whip, the
// Matriarch's roar and anchor slam, the hatchlings' chirps, green scale chips
// when one is hit, a puff of sand when one comes into a scene. Sounds are
// synthesized (sfx.js blocks), nothing is a recording. All of it sits on top
// of the generic attack animation in combat-fx.js.
import { sfx, addSfx, sfxKit } from './sfx.js';
import { isSaurian } from './saurian-art.js';

const PX = 1 / 16;
const ease = {
  out: (k) => 1 - (1 - k) ** 3,
  in: (k) => k * k * k,
};
const sq = (ctx, x, y, size, color) => {
  ctx.fillStyle = color;
  const p = size * PX;
  ctx.fillRect(Math.round(x / PX) * PX - p / 2, Math.round(y / PX) * PX - p / 2, p, p);
};

// ---------- sounds ----------
addSfx({
  // a lizard hiss: bright filtered noise that fades with a flutter
  saurhiss(x, deep = 1) {
    const { noise, panned } = sfxKit;
    const out = panned(x);
    noise({ type: 'highpass', f: 4200 / deep, f2: 2600 / deep, a: 0.04, d: 0.5, v: 0.16, out });
    noise({ type: 'bandpass', f: 6800 / deep, q: 2, a: 0.02, d: 0.34, v: 0.1, out });
    for (let i = 0; i < 5; i++) noise({ type: 'bandpass', f: 5200 / deep, q: 4, t: 0.06 + i * 0.07, a: 0.005, d: 0.04, v: 0.05, out });
  },
  // the young ones: quick rising chirps
  saurchirp(x, n = 3) {
    const { tone, rnd, panned } = sfxKit;
    const out = panned(x);
    for (let i = 0; i < n; i++) {
      const t = i * rnd(0.08, 0.12), f = rnd(1700, 2300);
      tone({ type: 'sine', f, f2: f * 1.45, t, a: 0.006, d: 0.06, v: 0.07, out });
    }
  },
  // the old one clicks his tongue before he speaks
  saurclick() {
    const { tone, noise } = sfxKit;
    for (const t of [0, 0.14, 0.22]) {
      tone({ type: 'triangle', f: 950, f2: 700, t, a: 0.002, d: 0.03, v: 0.09 });
      noise({ type: 'highpass', f: 3000, t, d: 0.02, v: 0.05 });
    }
    noise({ type: 'highpass', f: 2600, f2: 1800, t: 0.32, a: 0.05, d: 0.5, v: 0.08 });
  },
  // the shaman: a hiss and the ring of brass
  saurchime() {
    const { tone } = sfxKit;
    for (const [f, t] of [[1320, 0], [1980, 0.05], [2640, 0.11]]) tone({ type: 'sine', f, t, a: 0.004, d: 0.9, v: 0.05 });
    sfx('saurhiss', 0, 1.2);
  },
  // the javelin or harpoon leaving the hand
  thrust(x) {
    const { noise, panned } = sfxKit;
    noise({ type: 'bandpass', f: 1600, f2: 500, q: 2, a: 0.01, d: 0.12, v: 0.24, out: panned(x) });
  },
  // the tail whip: a whoosh, then a crack
  tailwhip(x) {
    const { tone, noise, panned } = sfxKit;
    const out = panned(x);
    noise({ type: 'bandpass', f: 300, f2: 2600, q: 1.5, a: 0.12, d: 0.1, v: 0.3, out });
    noise({ type: 'highpass', f: 2400, t: 0.2, a: 0.002, d: 0.06, v: 0.45, out });
    tone({ type: 'square', f: 130, f2: 55, t: 0.2, a: 0.004, d: 0.14, v: 0.12, out });
  },
  // the Matriarch's roar: two low saws a hair apart, a growl underneath, air
  saurroar() {
    const { tone, noise } = sfxKit;
    tone({ type: 'sawtooth', f: 92, f2: 54, a: 0.1, d: 1.0, v: 0.16 });
    tone({ type: 'sawtooth', f: 95, f2: 57, a: 0.1, d: 1.0, v: 0.13, detune: 12 });
    tone({ type: 'square', f: 46, f2: 38, a: 0.05, d: 0.9, v: 0.06 });
    noise({ type: 'lowpass', f: 900, f2: 260, a: 0.06, d: 1.0, v: 0.22 });
    noise({ type: 'highpass', f: 3600, f2: 2400, t: 0.1, a: 0.1, d: 0.8, v: 0.08 });
  },
  // the anchor hitting the ground
  slam(x) {
    const { tone, noise, panned } = sfxKit;
    const out = panned(x);
    tone({ type: 'sine', f: 70, f2: 32, a: 0.004, d: 0.5, v: 0.4, out });
    noise({ type: 'lowpass', f: 600, f2: 120, a: 0.004, d: 0.4, v: 0.35, out });
    tone({ type: 'triangle', f: 640, f2: 610, t: 0.01, a: 0.002, d: 0.6, v: 0.05, out }); // the iron rings
  },
  // an egg cracking: dry ticks, then the shell giving way
  eggcrack() {
    const { noise, tone, rnd } = sfxKit;
    for (let i = 0; i < 5; i++) noise({ type: 'highpass', f: rnd(2600, 4200), t: i * rnd(0.05, 0.09), a: 0.002, d: 0.02, v: 0.12 });
    noise({ type: 'bandpass', f: 1800, q: 2, t: 0.4, a: 0.004, d: 0.12, v: 0.2 });
    tone({ type: 'sine', f: 2100, f2: 2900, t: 0.6, a: 0.006, d: 0.06, v: 0.06 });
  },
});

// who sounds how when they speak or step into a scene
const VOICE = {
  saurelder: () => sfx('saurclick'),
  saurshaman: () => sfx('saurchime'),
  saurkid: () => sfx('saurchirp', 0, 4),
  saurhatch: () => sfx('saurchirp', 0, 5),
  saurmatriarch: () => sfx('saurroar'),
  saurbrute: () => sfx('saurhiss', 0, 1.8),
  saureggs: () => sfx('eggcrack'),
};
// the voice of a Saurian, for when a dialogue with one opens
export function saurianVoice(icon, x = 0) {
  if (!isSaurian(icon)) return;
  (VOICE[icon] || (() => sfx('saurhiss', x)))();
}

// ---------- on the map ----------
// a puff of sand and a hiss when a Saurian comes into the scene
export function saurianEnter(view, tokenId) {
  const fx = view?.fx;
  const T = fx?.tok(tokenId);
  if (!T || !isSaurian(T.t.icon) || fx.reduce.matches) return;
  saurianVoice(T.t.icon, fx.pan(T.x));
  fx.move(tokenId, 420, (k) => ({ lift: (1 - ease.out(k)) * 0.4, alpha: Math.min(1, k * 2.5) }));
  fx.add(700, (ctx, k) => dust(ctx, T.x, T.y + T.s * 0.38, T.s, k, '#c8b890'));
}
function dust(ctx, x, y, s, k, color) {
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = (0.15 + ease.out(k) * 0.45) * s;
    ctx.globalAlpha = (1 - k) * 0.85;
    sq(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.35 - k * 0.15, i % 3 ? 2 : 3, i % 2 ? color : '#e8dcb8');
  }
  ctx.globalAlpha = 1;
}

// extra animation for an attack made by or against a Saurian; called by
// combat-fx.js after the generic lunge or shot has been set up
export function saurianAttack(fx, last, A, D, ux, uy) {
  const by = isSaurian(A.t.icon) ? A.t.icon : null, on = isSaurian(D.t.icon) ? D.t.icon : null;
  if (!by && !on) return;
  const panA = fx.pan(A.x), panD = fx.pan(D.x);
  const ranged = last.kind === 'shoot', hit = last.hit, at = ranged ? 120 : 280;
  if (by === 'saurmatriarch') {
    // she rears up and roars, the frill flares, then the anchor comes down
    sfx('saurroar');
    fx.add(900, (ctx, k) => roarRings(ctx, A, k));
    fx.move(A.t.id, 300, (k) => ({ lift: Math.sin(Math.PI * k) * 0.18 }));
    if (!ranged) {
      setTimeout(() => sfx('slam', panD), 300);
      fx.add(800, (ctx, k) => crack(ctx, D, k), 300);
      fx.add(700, (ctx, k) => dust(ctx, D.x, D.y + D.s * 0.38, D.s, k, '#9a96a0'), 300);
      quake(fx, 300);
    }
  } else if (by === 'saurbrute' && !ranged) {
    // it turns and lashes the tail round
    setTimeout(() => sfx('tailwhip', panA), 60);
    fx.add(380, (ctx, k) => tailArc(ctx, A, D, ux, uy, k), 120);
    fx.move(A.t.id, 420, (k) => ({ tilt: Math.sin(Math.PI * k) * -0.06 }));
  } else if (by === 'saurhatch') {
    sfx('saurchirp', panA, 4);
  } else if (by) {
    sfx('saurhiss', panA);
    if (ranged) {
      sfx('thrust', panA);
      fx.add(Math.min(420, 120 + Math.hypot(D.x - A.x, D.y - A.y) * 30), (ctx, k) => javelin(ctx, A, D, ux, uy, k, hit));
    } else fx.add(220, (ctx, k) => thrustLine(ctx, A, D, ux, uy, k), 200);
  }
  if (on && hit) {
    // chips of scale fly off, and it hisses back
    fx.add(520, (ctx, k) => scales(ctx, D, ux, uy, k, on), at);
    if (on !== by) setTimeout(() => sfx(on === 'saurhatch' || on === 'saurkid' ? 'saurchirp' : 'saurhiss', panD, on === 'saurmatriarch' || on === 'saurbrute' ? 1.8 : 1), at + 160);
  }
}

// ---------- drawings (in squares, pixel blocks of 1/16) ----------
const SCALE = { saurscout: '#9c9650', saurguard: '#4c7e62', saurelder: '#7c988e', saurshaman: '#5c9284', saurkid: '#74c25a', saurbrute: '#6c7c50', saurmatriarch: '#3c8476', saurhatch: '#86d064' };
function scales(ctx, D, ux, uy, k, id) {
  const c = SCALE[id] || '#6a9a4a';
  for (let i = 0; i < 9; i++) {
    const a = Math.atan2(uy, ux) + (i - 4) * 0.32, r = 0.1 + ease.out(k) * (0.4 + (i % 3) * 0.1);
    ctx.globalAlpha = 1 - k;
    // they tumble: a two-tone flake that flips
    const flip = Math.floor(k * 10 + i) % 2;
    sq(ctx, D.x + Math.cos(a) * r, D.y + Math.sin(a) * r + k * k * 0.5, 2, flip ? c : '#16151c');
    sq(ctx, D.x + Math.cos(a) * r + PX, D.y + Math.sin(a) * r + k * k * 0.5, 1, '#d8bc78');
  }
  ctx.globalAlpha = 1;
}
function thrustLine(ctx, A, D, ux, uy, k) {
  // a white streak along the spear's line, the barb flashing at the end
  const len = 0.5 + ease.out(k) * 0.7, x0 = D.x - ux * 0.9, y0 = D.y - uy * 0.9;
  ctx.globalAlpha = 1 - k;
  for (let i = 0; i < 10; i++) {
    const t = (i / 10) * len;
    sq(ctx, x0 + ux * t, y0 + uy * t, i > 7 ? 2 : 1, i > 7 ? '#ffffff' : '#d0e4e8');
  }
  ctx.globalAlpha = 1;
}
function javelin(ctx, A, D, ux, uy, k, hit) {
  const ex = hit ? D.x : D.x + ux * 1.5, ey = hit ? D.y : D.y + uy * 1.5;
  const x = A.x + (ex - A.x) * k, y = A.y + (ey - A.y) * k - Math.sin(Math.PI * k) * 0.5;
  // shaft of wood, a bone tip
  for (let i = 0; i < 9; i++) sq(ctx, x - ux * i * PX, y - uy * i * PX + (k - 0.5) * i * PX * 0.6, 1, i < 2 ? '#fff8e0' : '#8a7248');
}
function tailArc(ctx, A, D, ux, uy, k) {
  // a sweep of motion lines round the attacker's front
  const a0 = Math.atan2(uy, ux) + 1.6, sweep = -3.2 * ease.out(k), r = A.s * 0.75;
  ctx.globalAlpha = 1 - k * 0.8;
  for (let i = 0; i < 16; i++) {
    const a = a0 + sweep * (i / 16);
    sq(ctx, A.x + Math.cos(a) * r, A.y + Math.sin(a) * r * 0.7, i > 12 ? 3 : 2, i > 12 ? '#ffffff' : i % 2 ? '#c8cfd0' : '#a6b276');
  }
  ctx.globalAlpha = 1;
}
function roarRings(ctx, A, k) {
  // rings of sound rolling out from the jaws
  const hx = A.x + A.s * 0.25, hy = A.y - A.s * 0.28;
  for (let ring = 0; ring < 3; ring++) {
    const kk = k * 1.3 - ring * 0.18;
    if (kk <= 0 || kk >= 1) continue;
    const r = 0.3 + ease.out(kk) * 1.6;
    ctx.globalAlpha = (1 - kk) * 0.8;
    for (let i = 0; i < 22; i++) {
      const a = -1.1 + (i / 21) * 2.2;
      sq(ctx, hx + Math.cos(a) * r, hy + Math.sin(a) * r, 2, ring === 1 ? '#ffb060' : '#fff0c0');
    }
  }
  ctx.globalAlpha = 1;
}
function crack(ctx, D, k) {
  // the ground splits under the target, chips jump out
  const y = D.y + D.s * 0.38;
  ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
  const reach = Math.min(1, k * 4) * D.s * 0.6;
  for (const dir of [-1, 1])
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * reach, wob = ((i * 7) % 3 - 1) * PX;
      sq(ctx, D.x + dir * t, y + wob + (i % 2) * PX, 1.5, '#16151c');
    }
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * (0.15 + (i / 8) * 0.7), r = ease.out(k) * 0.5;
    sq(ctx, D.x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r - (1 - (2 * k - 1) ** 2) * 0.3, 2, i % 2 ? '#7a705a' : '#b8ae90');
  }
  ctx.globalAlpha = 1;
}
// the whole map shudders under the slam
function quake(fx, delay) {
  for (const t of fx.view.state?.tokens || [])
    fx.move(t.id, 360, (k) => ({ dy: Math.sin(k * 40) * 0.03 * (1 - k) }), delay);
}
