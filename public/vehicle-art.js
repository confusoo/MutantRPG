// Pixel art for the vehicles, painted like the monsters: 32 art pixels per
// square, three or four flat tones, a near-black outline. Each vehicle has a
// side view (facing right; left is the mirror), a front view (driving down)
// and a back view (driving up), two wheel frames, and its scars: dents and
// rust from damage, spikes and riveted plates from a Gearhead's tuning.
// All original drawings for this table.
import { Painter, R, INK, gridCanvas } from './monster-art.js';

const GLASS = ['#101820', '#20384a', '#3a6478', '#7fb4c4', '#d4f0f4'];
const TIRE = ['#0e0d10', '#1e1c22', '#2e2b33', '#45414c', '#5a5560'];
const PAINT = {
  car: ['#2a1810', '#6a3020', '#9a4a2c', '#c07040', '#e0a070'],
  moped: ['#2a1010', '#6a1c20', '#a8302c', '#d85a40', '#f09070'],
  bicycle: ['#102028', '#1c4a5a', '#2e7a88', '#5aaab0', '#a0e0e0'],
  hull: ['#3a3a40', '#8a8a90', '#c8c4bc', '#e8e2d4', '#fffaf0'],
};
// a horizontal band of a ramp: dark at the bottom, lit at the top
function slab(p, x, y, w, h, ramp, light = 3) {
  for (let j = 0; j < h; j++) {
    const k = j === 0 ? light : j < h * 0.4 ? light - 1 : j < h - 1 ? Math.max(1, light - 2) : 1;
    p.rect(x, y + j, w, 1, ramp[Math.max(0, Math.min(4, k))]);
  }
}
// a sloped piece: rows from (x0..x1) at the bottom to (u0..u1) at the top
function trap(p, y0, y1, x0, x1, u0, u1, c) {
  const h = y1 - y0;
  for (let j = 0; j <= h; j++) {
    const t = j / Math.max(1, h);
    const a = Math.round(u0 + (x0 - u0) * t), b = Math.round(u1 + (x1 - u1) * t);
    p.rect(a, y0 + j, b - a + 1, 1, typeof c === 'function' ? c(j, h) : c);
  }
}
function wheel(p, cx, cy, r, frame, rim = R.metal, spokes = false) {
  p.blob(cx, cy, r, r, TIRE, { rim: false, flat: true });
  p.blob(cx, cy, r * 0.55, r * 0.55, rim, { rim: false });
  p.dot(cx, cy, INK);
  // the tread / spokes turn between frames
  const a0 = frame ? Math.PI / 4 : 0;
  for (let i = 0; i < (spokes ? 6 : 4); i++) {
    const a = a0 + (i * Math.PI * 2) / (spokes ? 6 : 4);
    if (spokes) p.line(cx, cy, cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1), rim[3]);
    else p.dot(cx + Math.cos(a) * (r - 0.5), cy + Math.sin(a) * (r - 0.5), TIRE[4]);
  }
}
function ring(p, cx, cy, r, frame) {
  for (let a = 0; a < Math.PI * 2; a += 0.08) p.dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r, TIRE[1]);
  const a0 = frame ? 0.4 : 0;
  for (let i = 0; i < 4; i++) {
    const a = a0 + (i * Math.PI) / 2;
    p.line(cx, cy, cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1), R.metal[3]);
  }
  p.dot(cx, cy, R.metal[4]);
}
function spikesRight(p, x, y0, y1) {
  for (let y = y0; y <= y1; y += 3) {
    p.dot(x, y, R.metal[3]);
    p.dot(x + 1, y, R.metal[4]);
    p.dot(x + 2, y, R.metal[2]);
  }
}
function spikesDown(p, x0, x1, y) {
  for (let x = x0; x <= x1; x += 3) {
    p.dot(x, y, R.metal[3]);
    p.dot(x, y + 1, R.metal[4]);
    p.dot(x, y + 2, R.metal[2]);
  }
}
function plates(p, x, y, w, h) {
  p.rect(x, y, w, h, R.metal[2]);
  p.rect(x, y, w, 1, R.metal[3]);
  p.rect(x, y + h - 1, w, 1, R.metal[1]);
  for (let i = x + 1; i < x + w - 1; i += 4) {
    p.rivet(i, y + 1);
    p.rivet(i, y + h - 2);
  }
}
function dents(p, cx, cy, rx, ry, seed, n) {
  p.speckle(cx, cy, rx, ry, [R.rust[0], R.rust[1], '#2a1c14'], 0.05 * n, seed);
}

const ART = {
  car: {
    side(p, f, o) {
      p.shadow(32, 53, 30, 4);
      // lower body: a long Old-Age wagon
      slab(p, 3, 32, 58, 13, PAINT.car);
      trap(p, 30, 32, 44, 61, 46, 58, PAINT.car[3]);
      // cabin and its long roof
      trap(p, 19, 31, 9, 46, 11, 41, PAINT.car[2]);
      p.rect(11, 18, 30, 2, PAINT.car[3]);
      // windows with a glint
      trap(p, 21, 30, 12, 29, 13, 29, (j) => (j < 2 ? GLASS[3] : GLASS[2]));
      trap(p, 21, 30, 32, 44, 32, 39, (j) => (j < 2 ? GLASS[3] : GLASS[2]));
      p.line(16, 29, 22, 22, GLASS[4]);
      p.line(35, 29, 39, 23, GLASS[4]);
      p.rect(30, 20, 2, 12, PAINT.car[1]);
      // door lines and handle
      p.line(30, 33, 30, 43, PAINT.car[1]);
      p.line(46, 33, 46, 42, PAINT.car[1]);
      p.rect(25, 35, 3, 1, R.metal[4]);
      p.rect(41, 35, 3, 1, R.metal[4]);
      // lights and bumpers
      p.rect(59, 34, 2, 3, '#ffe9a0');
      p.rect(3, 34, 2, 3, '#c0302a');
      slab(p, 58, 42, 5, 3, R.metal);
      slab(p, 1, 42, 5, 3, R.metal);
      // wheel arches
      p.blob(16, 45, 8, 6, [INK, INK, INK, INK, INK], { rim: false, flat: true });
      p.blob(49, 45, 8, 6, [INK, INK, INK, INK, INK], { rim: false, flat: true });
      wheel(p, 16, 46, 6, f);
      wheel(p, 49, 46, 6, f);
      p.speckle(32, 38, 28, 7, [R.rust[1], R.rust[2]], 0.08, 7);
      if (o.plated) plates(p, 12, 34, 32, 7);
      if (o.spikes) spikesRight(p, 62, 33, 44);
      if (o.wear) dents(p, 26, 36, 18, 6, 11, o.wear);
    },
    front(p, f, o, back) {
      p.shadow(32, 54, 26, 4);
      slab(p, 9, 30, 46, 16, PAINT.car);
      trap(p, 12, 29, 13, 50, 17, 46, PAINT.car[2]);
      p.rect(17, 11, 30, 2, PAINT.car[3]);
      trap(p, 14, 27, 16, 47, 19, 44, (j) => (j < 3 ? GLASS[3] : GLASS[2]));
      p.line(21, 25, 27, 16, GLASS[4]);
      if (!back) {
        p.blob(16, 36, 3.2, 3.2, ['#5a4a20', '#e0b050', '#ffe9a0', '#fff6d0', '#ffffff'], { rim: false });
        p.blob(47, 36, 3.2, 3.2, ['#5a4a20', '#e0b050', '#ffe9a0', '#fff6d0', '#ffffff'], { rim: false });
        for (let y = 33; y <= 40; y += 2) p.rect(23, y, 18, 1, R.metal[1]);
        p.rect(23, 32, 18, 1, R.metal[3]);
      } else {
        p.rect(12, 34, 6, 3, '#c0302a');
        p.rect(46, 34, 6, 3, '#c0302a');
        p.rect(26, 38, 12, 4, '#d8d0b0');
        p.rect(27, 39, 10, 1, INK);
        p.rect(18, 47, 3, 2, R.metal[1]);
      }
      slab(p, 7, 44, 50, 3, R.metal);
      slab(p, 9, 47, 8, 7, TIRE, 2 + f);
      slab(p, 47, 47, 8, 7, TIRE, 3 - f);
      p.speckle(32, 38, 22, 8, [R.rust[1], R.rust[2]], 0.08, 5);
      if (o.plated) plates(p, 11, 29, 42, 4);
      if (o.spikes && !back) spikesDown(p, 8, 56, 48);
      if (o.wear) dents(p, 32, 38, 20, 7, 3, o.wear);
    },
  },
  steamcar: {
    side(p, f, o) {
      p.shadow(32, 54, 30, 4);
      // the wooden carriage
      slab(p, 4, 30, 38, 12, R.bark);
      for (let x = 8; x < 42; x += 6) p.line(x, 31, x, 41, R.bark[1]);
      p.rect(6, 24, 4, 7, R.bark[2]);
      p.rect(28, 24, 4, 7, R.bark[2]);
      slab(p, 6, 22, 26, 3, R.rust);
      // canopy posts and roof
      p.line(6, 10, 6, 24, R.bark[1]);
      p.line(30, 10, 30, 24, R.bark[1]);
      slab(p, 3, 8, 32, 3, R.grey);
      // the boiler
      for (let y = 24; y <= 44; y++) {
        const k = y < 27 ? 4 : y < 32 ? 3 : y < 40 ? 2 : 1;
        p.rect(40, y, 21, 1, R.yellow[k]);
      }
      for (const x of [44, 51, 58]) p.rect(x, 24, 1, 21, R.yellow[0]);
      p.rect(56, 31, 4, 5, '#3a1a10');
      p.rect(57, 32, 2, 3, '#ff8a30');
      // the chimney
      slab(p, 48, 6, 6, 18, R.metal, 2);
      p.rect(46, 4, 10, 3, R.metal[1]);
      wheel(p, 14, 45, 8, f, R.bark, true);
      wheel(p, 50, 46, 7, f, R.bark, true);
      if (o.plated) plates(p, 6, 33, 34, 6);
      if (o.spikes) spikesRight(p, 61, 36, 46);
      if (o.wear) dents(p, 32, 34, 22, 8, 13, o.wear);
    },
    front(p, f, o, back) {
      p.shadow(32, 54, 26, 4);
      wheel(p, 10, 44, 8, f, R.bark, true);
      wheel(p, 54, 44, 8, f, R.bark, true);
      if (!back) {
        p.blob(32, 34, 15, 14, R.yellow);
        p.blob(32, 35, 5, 5, ['#1a0a04', '#3a1a10', '#ff8a30', '#ffb060', '#ffe0a0'], { flat: true });
        for (let a = 0; a < 8; a++) p.rivet(32 + Math.cos(a * 0.785) * 11, 34 + Math.sin(a * 0.785) * 10);
      } else {
        slab(p, 14, 24, 36, 20, R.bark);
        for (let x = 18; x < 50; x += 6) p.line(x, 25, x, 43, R.bark[1]);
        slab(p, 12, 20, 40, 4, R.rust);
      }
      slab(p, 28, 2, 8, 20, R.metal, 2);
      p.rect(26, 0, 12, 3, R.metal[1]);
      if (o.plated) plates(p, 16, 44, 32, 4);
      if (o.spikes && !back) spikesDown(p, 14, 50, 48);
      if (o.wear) dents(p, 32, 34, 14, 12, 17, o.wear);
    },
  },
  moped: {
    side(p, f, o) {
      p.shadow(16, 29, 14, 2);
      ring(p, 6, 25, 4.5, f);
      ring(p, 25, 25, 4.5, f);
      p.blob(6, 25, 4.5, 4.5, [TIRE[0], TIRE[1], TIRE[1], TIRE[2], TIRE[2]], { rim: false, flat: true });
      p.blob(25, 25, 4.5, 4.5, [TIRE[0], TIRE[1], TIRE[1], TIRE[2], TIRE[2]], { rim: false, flat: true });
      p.blob(6, 25, 2, 2, R.metal);
      p.blob(25, 25, 2, 2, R.metal);
      p.blob(15, 20, 7, 4, PAINT.moped);
      slab(p, 7, 14, 9, 3, TIRE, 3);
      p.line(21, 21, 24, 9, R.metal[2], 2);
      p.rect(21, 8, 6, 2, R.metal[3]);
      p.blob(26, 13, 2, 2, ['#5a4a20', '#e0b050', '#ffe9a0', '#fff6d0', '#ffffff'], { rim: false });
      p.line(3, 21, 9, 21, R.metal[1]);
      if (o.spikes) spikesRight(p, 29, 20, 26);
      if (o.wear) dents(p, 15, 20, 7, 4, 5, o.wear);
    },
    front(p, f, o, back) {
      p.shadow(16, 30, 8, 2);
      slab(p, 14, 22, 4, 9, TIRE, 2 + f);
      p.blob(16, 18, 5, 5, PAINT.moped);
      p.rect(6, 10, 20, 2, R.metal[3]);
      p.rect(15, 11, 2, 6, R.metal[2]);
      if (!back) p.blob(16, 16, 2, 2, ['#5a4a20', '#e0b050', '#ffe9a0', '#fff6d0', '#ffffff'], { rim: false });
      else p.rect(14, 20, 4, 2, '#c0302a');
      if (o.spikes && !back) spikesDown(p, 12, 20, 28);
    },
  },
  bicycle: {
    side(p, f) {
      p.shadow(16, 30, 14, 2);
      ring(p, 6, 24, 5, f);
      ring(p, 25, 24, 5, f);
      const c = PAINT.bicycle[2];
      p.line(6, 24, 13, 24, c);
      p.line(13, 24, 11, 14, c);
      p.line(11, 14, 22, 14, c);
      p.line(13, 24, 22, 14, c);
      p.line(22, 14, 25, 24, c);
      p.line(6, 24, 11, 14, c);
      p.rect(8, 12, 6, 2, TIRE[2]);
      p.line(22, 14, 23, 9, R.metal[3]);
      p.rect(21, 8, 5, 2, R.metal[3]);
      p.blob(13, 24, 1.5, 1.5, R.metal);
    },
    front(p, f, o, back) {
      p.shadow(16, 30, 6, 2);
      slab(p, 15, 18, 2, 12, TIRE, 2 + f);
      p.line(16, 12, 16, 22, PAINT.bicycle[2]);
      p.rect(8, 11, 16, 2, R.metal[3]);
      if (back) p.rect(14, 15, 4, 2, TIRE[2]);
    },
  },
  motorboat: {
    side(p, f, o) {
      // hull: pale above the stripe, dark below, the bow to the right
      for (let y = 32; y <= 46; y++) {
        const t = (y - 32) / 14;
        const x1 = Math.round(61 - t * t * 10);
        const c = y < 34 ? PAINT.hull[4] : y < 38 ? PAINT.hull[3] : y < 40 ? '#2e6ab0' : y < 44 ? PAINT.hull[1] : PAINT.hull[0];
        p.rect(8, y, x1 - 8, 1, c);
      }
      trap(p, 26, 31, 30, 46, 36, 42, (j) => (j < 2 ? GLASS[3] : GLASS[2]));
      p.rect(14, 30, 14, 2, PAINT.hull[2]);
      // the outboard motor at the stern
      slab(p, 2, 26, 7, 10, R.grey);
      p.rect(4, 36, 3, 10, R.grey[1]);
      p.rect(3, 45 + f, 5, 2, R.metal[2]);
      if (o.spikes) spikesRight(p, 58, 33, 40);
      if (o.wear) dents(p, 32, 38, 22, 5, 9, o.wear);
    },
    front(p, f, o, back) {
      for (let y = 22; y <= 46; y++) {
        const t = (y - 22) / 24;
        const half = back ? 20 - t * 3 : Math.round(20 - t * t * 15);
        const c = y < 26 ? PAINT.hull[4] : y < 34 ? PAINT.hull[3] : y < 37 ? '#2e6ab0' : PAINT.hull[1];
        p.rect(32 - half, y, half * 2, 1, c);
      }
      trap(p, 16, 22, 22, 41, 25, 38, (j) => (j < 2 ? GLASS[3] : GLASS[2]));
      if (back) {
        slab(p, 27, 30, 10, 10, R.grey);
        p.rect(30, 40, 4, 8, R.grey[1]);
      }
      if (o.spikes && !back) spikesDown(p, 24, 40, 46);
    },
  },
  canoe: {
    side(p, f) {
      for (let x = 1; x <= 30; x++) {
        const t = Math.abs(x - 15.5) / 15;
        const top = Math.round(18 + t * t * 4), bot = Math.round(25 - t * t * 2);
        for (let y = top; y <= bot; y++) p.dot(x, y, R.bark[y === top ? 4 : y < top + 2 ? 3 : y < bot - 1 ? 2 : 1]);
      }
      p.line(18 + f * 2, 8, 12 - f * 2, 28, R.bark[3]);
      p.rect(10 - f * 2, 27, 3, 3, R.bark[2]);
    },
    front(p, f, o, back) {
      for (let y = 2; y <= 30; y++) {
        const t = Math.abs(y - 16) / 14;
        const half = Math.max(1, Math.round(5 - t * t * 4));
        p.rect(16 - half, y, half * 2, 1, R.bark[y < 5 || y > 27 ? 3 : 2]);
        if (half > 2) p.rect(16 - half + 1, y, half * 2 - 2, 1, R.bark[1]);
      }
      p.line(6 + f * 3, 10, 26 - f * 3, 22, R.bark[3]);
    },
  },
  raft: {
    side(p, f) {
      for (const [x, y] of [[12, 42], [28, 44], [40, 42], [54, 44]]) p.blob(x, y + f, 7, 5, R.water);
      for (let x = 4; x < 60; x += 5) slab(p, x, 30, 4, 9, R.bark);
      p.line(4, 32, 60, 32, R.bark[0]);
      p.line(4, 36, 60, 36, R.bark[0]);
      p.line(34, 6, 34, 30, R.bark[2], 2);
      trap(p, 8, 24, 36, 52, 36, 38, '#c8b890');
    },
    front(p, f) {
      for (const [x, y] of [[14, 44], [32, 46], [50, 44]]) p.blob(x, y + f, 8, 5, R.water);
      for (let y = 26; y < 42; y += 4) slab(p, 6, y, 52, 3, R.bark);
      p.line(32, 6, 32, 28, R.bark[2], 2);
      trap(p, 8, 24, 33, 46, 33, 35, '#c8b890');
    },
  },
};
export const SIZE = { car: 2, steamcar: 2, moped: 1, bicycle: 1, motorboat: 2, canoe: 1, raft: 2 };

// Where the riders' heads show, in art pixels, for the view that is drawn
export const SEATS = {
  car: { side: [[38, 25], [22, 25], [16, 25], [27, 25], [33, 25]], front: [[26, 20], [38, 20], [32, 20], [21, 20], [43, 20]] },
  steamcar: { side: [[24, 22], [12, 22], [18, 22], [30, 22], [8, 22]], front: [[22, 18], [42, 18], [32, 16], [16, 18], [48, 18]] },
  moped: { side: [[12, 8], [8, 9]], front: [[16, 6], [16, 4]] },
  bicycle: { side: [[13, 7]], front: [[16, 5]] },
  motorboat: { side: [[24, 27], [16, 27], [32, 27], [10, 27], [38, 27]], front: [[26, 22], [38, 22], [32, 26], [22, 28], [42, 28]] },
  canoe: { side: [[10, 15], [20, 15], [15, 15], [25, 15]], front: [[16, 10], [16, 20], [16, 15], [16, 25]] },
  raft: { side: [[20, 26], [44, 26], [28, 26], [52, 26], [12, 26]], front: [[20, 22], [44, 22], [28, 24], [50, 24], [14, 24]] },
};

const cache = new Map();
// view: 'right' | 'left' | 'down' | 'up'. o: { spikes, plated, wear }
export function vehicleCanvas(kind, dir = 'right', frame = 0, o = {}) {
  const art = ART[kind] || ART.car;
  const view = dir === 'up' ? 'back' : dir === 'down' ? 'front' : 'side';
  const key = [kind, view, frame, !!o.spikes, !!o.plated, Math.min(2, o.wear || 0)].join(':');
  if (!cache.has(key)) {
    const p = new Painter(SIZE[kind] || 1);
    if (view === 'side') art.side(p, frame, o);
    else art.front(p, frame, o, view === 'back');
    cache.set(key, gridCanvas(p.outline().g));
  }
  return cache.get(key);
}
export const seatsFor = (kind, dir) => SEATS[kind]?.[dir === 'left' || dir === 'right' ? 'side' : 'front'] || [];
// a small badge for the dock and the GM list
export function vehicleIcon(kind) {
  return vehicleCanvas(kind, 'right', 0, {});
}
