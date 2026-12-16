// Hand-built pixel art for the Zone's monsters and bosses. Each one is painted
// on a grid of 32 pixels per square (so a 2×2 beast is 64×64 real pixels,
// not a small sprite blown up), shaded in three or four flat tones with a
// little ordered dithering, and outlined in the same near-black as the people.
export const R = {
  flesh: ['#4a2430', '#852e32', '#c25a4a', '#e88a6a', '#ffc09a'],
  rot: ['#1c2416', '#37493d', '#5b7a3a', '#8fae4a', '#c8e070'],
  fur: ['#2e1c14', '#5a3424', '#8a5634', '#b5823e', '#e0b070'],
  grey: ['#25222a', '#4a4650', '#716c78', '#9a96a0', '#cfcad0'],
  chitin: ['#121018', '#262033', '#3d3550', '#5f5677', '#8d84a8'],
  yellow: ['#5a3a08', '#a2700f', '#e0a828', '#ffd061', '#fff0a0'],
  metal: ['#1c2228', '#39505a', '#5f7a84', '#8fa8b0', '#d0e4e8'],
  rust: ['#3a1a10', '#754130', '#b5643e', '#d88a4a', '#f0b878'],
  bark: ['#1f160e', '#3d2a18', '#5e4024', '#7f5a32', '#a07a48'],
  brain: ['#2a1630', '#5a2a60', '#995089', '#d07ab0', '#f59bb1'],
  water: ['#14262c', '#267479', '#41a0a0', '#71d6cf', '#b2ffff'],
  pale: ['#3a2a2a', '#7a5a50', '#b08878', '#d8b8a0', '#f4e0cc'],
  slime: ['#1a2014', '#3a4a1a', '#6a7a1a', '#a3b02a', '#d8e060'],
  scale: ['#14201a', '#24402e', '#3e6a40', '#6a9a4a', '#a8d070'],
  shroom: ['#2a1a10', '#6a3a1a', '#b06a2a', '#e0a050', '#ffe0a0'],
};
export const INK = '#16151c';
const BAYER = [
  [0, 2],
  [3, 1],
];

export class Painter {
  constructor(size, h) {
    this.n = size * 32;
    this.w = h ? size : this.n;
    this.h = h || this.n;
    this.g = Array.from({ length: this.h }, () => Array(this.w).fill(''));
  }
  dot(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h && c) this.g[y][x] = c;
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c);
  }
  // a shaded ellipse lit from the upper left, with a dark rim
  blob(cx, cy, rx, ry, ramp, { rim = true, flat = false, light = [-0.45, -0.62] } = {}) {
    const [lx, ly] = light, lz = Math.sqrt(Math.max(0, 1 - lx * lx - ly * ly));
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny;
        if (d > 1) continue;
        const edge = rim && (((x + 1.5 - cx) / rx) ** 2 + ny * ny > 1 || ((x - 0.5 - cx) / rx) ** 2 + ny * ny > 1 ||
          nx * nx + ((y + 1.5 - cy) / ry) ** 2 > 1 || nx * nx + ((y - 0.5 - cy) / ry) ** 2 > 1);
        if (edge) { this.dot(x, y, ramp[0]); continue; }
        const nz = Math.sqrt(1 - d);
        let v = flat ? 0.5 : nx * lx + ny * ly + nz * lz;
        v += (BAYER[((y % 2) + 2) % 2][((x % 2) + 2) % 2] - 1.5) * 0.045;
        this.dot(x, y, ramp[v < 0.12 ? 1 : v < 0.5 ? 2 : v < 0.86 ? 3 : 4]);
      }
  }
  // a tapering, shaded tube along a curve: tentacles, legs, necks, tails
  tube(pts, r0, r1, ramp, opts) {
    const at = (t) => {
      // a Catmull-Rom path through the points
      const n = pts.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f), u = f - i;
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
      const c = (a, b, cc, d) => 0.5 * (2 * b + (-a + cc) * u + (2 * a - 5 * b + 4 * cc - d) * u * u + (-a + 3 * b - 3 * cc + d) * u * u * u);
      return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
    };
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const steps = Math.max(6, Math.ceil(len * 1.5));
    const solid = [ramp[0], ramp[0], ramp[0], ramp[0], ramp[0]];
    // first a dark silhouette one pixel wider, then the shaded body inside it,
    // so the rim follows the whole tube instead of every slice
    for (const pass of [0, 1])
      for (let s = 0; s <= steps; s++) {
        const t = s / steps, [x, y] = at(t), r = Math.max(0.8, r0 + (r1 - r0) * t);
        if (pass === 0) { if (r > 1.6) this.blob(x, y, r + 1, r + 1, solid, { rim: false, flat: true }); }
        else this.blob(x, y, r, r, ramp, { ...opts, rim: false });
      }
  }
  line(x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + ((x1 - x0) * i) / n - (w - 1) / 2), Math.round(y0 + ((y1 - y0) * i) / n - (w - 1) / 2), w, w, c);
  }
  eye(x, y, r = 1, iris = '#ffd061', pupil = INK) {
    if (r <= 1) {
      this.rect(x, y, 2, 2, iris);
      this.dot(x + 1, y + 1, pupil);
      return;
    }
    this.blob(x, y, r + 0.6, r + 0.6, ['#16151c', '#fff2cc', '#fff2cc', '#fff2cc', '#ffffff'], { flat: true });
    this.blob(x + 0.3, y + 0.3, r * 0.6, r * 0.6, [pupil, iris, iris, iris, iris], { rim: false, flat: true });
    this.dot(x - r * 0.3, y - r * 0.3, '#ffffff');
  }
  teeth(x, y, w, down = true, c = '#fff2cc') {
    for (let i = 0; i < w; i += 2) {
      this.dot(x + i, y, c);
      this.dot(x + i, y + (down ? 1 : -1), c);
    }
  }
  mouth(cx, cy, rx, ry, teeth = true) {
    this.blob(cx, cy, rx, ry, ['#16151c', '#3a0e14', '#5a1420', '#852e32', '#852e32'], { flat: true });
    if (teeth) {
      this.teeth(Math.round(cx - rx + 1), Math.round(cy - ry + 1), Math.round(rx * 2 - 1));
      this.teeth(Math.round(cx - rx + 2), Math.round(cy + ry - 1), Math.round(rx * 2 - 3), false);
    }
  }
  shadow(cx, cy, rx, ry) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (x + y) % 2 === 0 && !this.g[y]?.[x]) this.dot(x, y, '#00000066');
  }
  // the dark outline around everything painted
  outline() {
    const g = this.g;
    const out = g.map((row) => row.slice());
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (g[y][x] && !g[y][x].endsWith('66')) continue;
        const near = [g[y - 1]?.[x], g[y + 1]?.[x], g[y][x - 1], g[y][x + 1]].some((c) => c && !c.endsWith('66'));
        if (near) out[y][x] = INK;
      }
    this.g = out;
    return this;
  }
}

// a scaly crawling leg from a body to the ground
function leg(p, x0, y0, x1, y1, ramp, r = 1.6) {
  const mx = (x0 + x1) / 2 + (x1 - x0) * 0.1, my = Math.min(y0, y1) - 3;
  p.tube([[x0, y0], [mx, my], [x1, y1]], r, r * 0.6, ramp);
}

const ART = {
  // ----- small ones, packs -----
  zrat(p) {
    p.tube([[6, 22], [3, 26], [1, 20], [3, 15]], 1.1, 0.6, R.pale);
    p.blob(15, 21, 9, 6.5, R.grey);
    p.blob(24, 17, 5.5, 4.5, R.grey);
    p.blob(22, 12, 2.2, 2.6, R.pale);
    p.dot(29, 18, '#df4935');
    p.eye(25, 15, 1, '#df4935');
    p.teeth(27, 20, 2);
    for (const x of [10, 19]) p.rect(x, 26, 2, 3, R.pale[1]);
    p.line(28, 18, 31, 17, R.grey[3]);
    p.line(28, 19, 31, 20, R.grey[3]);
  },
  zwasp(p) {
    p.blob(10, 10, 6, 4, ['#16151c', '#9aa7b088', '#cfe0e8aa', '#e8f0f4cc', '#ffffffcc'], { flat: true });
    p.blob(20, 9, 5, 3.5, ['#16151c', '#9aa7b088', '#cfe0e8aa', '#e8f0f4cc', '#ffffffcc'], { flat: true });
    p.blob(10, 20, 7, 5, R.yellow);
    for (const x of [6, 10, 14]) p.rect(x, 16, 2, 9, '#16151c');
    p.dot(2, 22, '#16151c');
    p.line(2, 22, 4, 21, '#16151c');
    p.blob(19, 18, 4, 3.5, R.chitin);
    p.blob(25, 17, 4, 4, R.yellow);
    p.eye(26, 16, 1, '#df4935');
    for (const x of [16, 19, 22]) p.line(x, 21, x - 1, 26, '#16151c');
  },
  zant(p) {
    p.blob(8, 19, 6, 5, R.flesh);
    p.blob(17, 18, 3.5, 3, R.flesh);
    p.blob(25, 16, 5, 4.5, R.flesh);
    p.line(28, 13, 31, 9, R.flesh[0]);
    p.line(26, 12, 27, 7, R.flesh[0]);
    p.rect(29, 18, 3, 1, R.yellow[3]);
    for (const [x, d] of [[14, -3], [17, 0], [20, 3]]) {
      p.line(x, 20, x + d, 24, R.flesh[0]);
      p.line(x + d, 24, x + d + d / 2, 28, R.flesh[0]);
    }
    p.dot(9, 17, R.rot[4]);
    p.dot(6, 20, R.rot[4]);
  },
  zleech(p) {
    p.tube([[3, 24], [9, 18], [17, 22], [25, 16], [28, 12]], 3, 4.5, R.slime);
    p.mouth(28, 12, 3.2, 3);
    for (const [x, y] of [[9, 18], [17, 21]]) p.dot(x, y - 2, R.slime[4]);
  },
  zcrow(p) {
    p.tube([[6, 24], [10, 18], [15, 16]], 1.2, 2.5, R.grey);
    p.blob(16, 16, 7, 6, R.chitin);
    p.blob(23, 11, 4.5, 4, R.chitin);
    p.line(26, 12, 31, 13, R.yellow[2], 2);
    p.eye(23, 10, 1, '#ffd061');
    p.tube([[12, 13], [6, 6], [1, 8]], 3, 1, R.grey);
    p.line(14, 21, 13, 27, R.yellow[1]);
    p.line(18, 21, 19, 27, R.yellow[1]);
    p.dot(20, 15, R.metal[4]);
    p.dot(15, 19, R.rust[3]);
  },
  zdog(p) {
    p.tube([[5, 15], [2, 10], [3, 6]], 1.2, 0.8, R.fur);
    for (const x of [8, 12, 19, 23]) p.tube([[x, 19], [x - 1, 24], [x, 28]], 1.4, 1.2, R.fur);
    p.blob(15, 17, 10, 5.5, R.fur);
    p.blob(25, 12, 5, 4.5, R.fur);
    p.blob(29, 14, 2.6, 2, R.pale);
    p.line(23, 7, 22, 4, R.fur[0], 2);
    p.eye(26, 11, 1, '#ffd061');
    p.teeth(27, 16, 4);
    for (const x of [11, 15, 19]) p.line(x, 13, x + 1, 19, R.flesh[2]);
  },
  // ----- one square -----
  zhawk(p) {
    p.tube([[16, 16], [8, 6], [1, 3]], 4, 1, R.fur);
    p.tube([[16, 16], [24, 6], [31, 3]], 4, 1, R.fur);
    p.blob(16, 18, 6, 7, R.fur);
    p.blob(16, 9, 4, 4, R.pale);
    p.line(16, 12, 16, 15, R.yellow[2], 2);
    p.eye(14, 8, 1, '#df4935');
    p.eye(18, 8, 1, '#df4935');
    p.line(13, 25, 12, 30, R.yellow[1]);
    p.line(19, 25, 20, 30, R.yellow[1]);
  },
  // a mutant goat with two heads
  grazer(p) {
    for (const x of [8, 13, 19, 24]) p.tube([[x, 20], [x, 25], [x, 29]], 1.5, 1.2, R.grey);
    p.blob(16, 18, 11, 6.5, R.pale);
    p.tube([[21, 15], [24, 9], [23, 5]], 2.5, 2, R.pale);
    p.tube([[11, 15], [8, 10], [9, 6]], 2.5, 2, R.pale);
    p.blob(24, 6, 4, 3.5, R.pale);
    p.blob(8, 6, 4, 3.5, R.pale);
    p.tube([[25, 3], [28, 1], [30, 4]], 1, 0.6, R.bark);
    p.tube([[7, 3], [4, 1], [2, 4]], 1, 0.6, R.bark);
    p.eye(26, 5, 1, '#97ee61');
    p.eye(5, 5, 1, '#97ee61');
    p.dot(16, 15, R.flesh[2]);
    p.dot(19, 17, R.flesh[2]);
  },
  rotfish(p) {
    p.tube([[3, 18], [8, 16], [16, 17], [24, 15]], 2, 7, R.water);
    p.tube([[1, 12], [3, 18], [1, 24]], 1.5, 1.5, R.water);
    p.tube([[14, 10], [17, 7], [20, 11]], 1.5, 1, R.water);
    p.mouth(26, 18, 4, 2.5);
    p.eye(23, 13, 1.6, '#ffd061');
    for (const x of [10, 14, 18]) p.dot(x, 18, R.rot[3]);
  },
  // the tree's pod people: a green copy of a mutant
  treepod(p) {
    p.tube([[12, 20], [11, 25], [11, 30]], 2, 1.6, R.rot);
    p.tube([[19, 20], [20, 25], [20, 30]], 2, 1.6, R.rot);
    p.blob(16, 17, 6.5, 7, R.rot);
    p.tube([[10, 13], [6, 18], [5, 23]], 1.8, 1.2, R.rot);
    p.tube([[22, 13], [26, 18], [27, 23]], 1.8, 1.2, R.rot);
    p.blob(16, 7, 5, 5.5, R.rot);
    p.rect(13, 7, 2, 1, R.rot[0]);
    p.rect(18, 7, 2, 1, R.rot[0]);
    p.line(23, 23, 26, 28, R.rot[1]);
  },
  // ----- two squares -----
  zspider(p) {
    for (const [x0, x1, y1] of [[24, 4, 46], [26, 8, 56], [30, 18, 60], [34, 28, 62]]) leg(p, x0, 34, x1, y1, R.chitin, 2.2);
    for (const [x0, x1, y1] of [[40, 60, 46], [38, 56, 56], [34, 46, 60], [30, 36, 62]]) leg(p, x0, 34, x1, y1, R.chitin, 2.2);
    p.blob(32, 20, 15, 13, R.chitin);
    for (const [x, y] of [[26, 14], [32, 11], [38, 15], [32, 22]]) p.rect(x, y, 3, 2, '#df4935');
    p.blob(32, 38, 10, 8, R.chitin);
    for (const [x, y] of [[27, 36], [31, 35], [35, 36], [29, 39], [33, 39]]) p.eye(x, y, 1, '#df4935', '#5a0a10');
    p.tube([[28, 44], [26, 48], [28, 51]], 1.6, 0.8, R.yellow);
    p.tube([[36, 44], [38, 48], [36, 51]], 1.6, 0.8, R.yellow);
  },
  devourer(p) {
    p.shadow(32, 58, 24, 4);
    for (const x of [14, 22, 42, 50]) p.tube([[x, 42], [x - 1, 50], [x, 57]], 4, 3.4, R.grey);
    p.blob(32, 36, 24, 15, R.grey);
    p.blob(20, 22, 15, 13, R.grey);
    p.mouth(16, 28, 11, 8);
    p.eye(14, 15, 1.4, '#ffd061');
    p.eye(24, 14, 1.4, '#ffd061');
    p.line(10, 8, 8, 3, R.grey[0], 3);
    p.line(28, 8, 31, 3, R.grey[0], 3);
    for (const [x, y] of [[30, 26], [38, 30], [44, 26], [36, 40]]) p.line(x, y, x + 3, y + 4, R.grey[1], 2);
    for (const x of [10, 12, 48, 50]) p.dot(x, 58, '#fff2cc');
  },
  bitterbeast(p) {
    p.shadow(32, 58, 26, 4);
    p.tube([[46, 40], [54, 46], [62, 42], [63, 34]], 5, 1.5, R.scale);
    for (const [x, y, d] of [[16, 42, -4], [24, 44, 3], [38, 44, -3], [46, 42, 4]]) p.tube([[x, y], [x + d, y + 8], [x + d * 1.4, 56]], 3.2, 2.6, R.scale);
    p.blob(30, 38, 20, 10, R.scale);
    p.tube([[14, 34], [8, 28], [8, 22]], 6, 5.5, R.scale);
    p.blob(10, 20, 9, 7, R.scale);
    p.mouth(6, 24, 6, 3);
    p.eye(12, 15, 1.4, '#ffd061');
    for (let x = 18; x < 44; x += 5) p.rect(x, 28, 2, 2, R.yellow[2]);
    // acid on its lips
    p.rect(2, 27, 2, 3, '#97ee61');
    p.rect(1, 31, 1, 2, '#97ee61');
  },
  automech(p) {
    p.shadow(32, 60, 22, 3);
    for (const x of [18, 40]) {
      p.rect(x, 42, 8, 12, R.metal[1]);
      p.rect(x + 1, 43, 3, 10, R.metal[2]);
      p.rect(x - 2, 54, 12, 6, R.metal[0]);
      p.rect(x - 1, 55, 10, 4, R.rust[2]);
    }
    p.blob(32, 30, 17, 15, R.metal);
    p.rect(22, 30, 20, 3, R.rust[2]);
    p.blob(32, 12, 9, 7, R.metal);
    p.rect(26, 10, 12, 4, INK);
    p.rect(28, 11, 3, 2, '#df4935');
    p.rect(34, 11, 3, 2, '#df4935');
    p.line(32, 5, 32, 1, R.metal[3]);
    p.dot(32, 0, '#df4935');
    // a saw on one arm, a gun on the other
    p.tube([[16, 24], [10, 32], [9, 40]], 4, 3, R.metal);
    p.blob(8, 46, 7, 7, R.grey, { rim: true });
    for (let a = 0; a < 8; a++) p.dot(8 + Math.cos(a * 0.785) * 8, 46 + Math.sin(a * 0.785) * 8, R.metal[4]);
    p.tube([[48, 24], [54, 30], [56, 36]], 4, 3, R.metal);
    p.rect(52, 36, 8, 12, R.metal[1]);
    p.rect(54, 48, 4, 3, '#41d6cf');
    for (let x = 26; x < 40; x += 4) p.dot(x, 38, R.metal[4]);
  },
  deathworm(p) {
    p.blob(32, 54, 28, 7, R.fur, { flat: true });
    for (let x = 6; x < 60; x += 6) p.dot(x, 54 + ((x / 6) % 2), R.fur[3]);
    p.tube([[48, 56], [50, 40], [40, 26], [26, 18], [18, 22]], 6, 9, R.pale);
    for (let i = 0; i < 6; i++) p.line(46 - i * 5, 50 - i * 5, 50 - i * 5, 46 - i * 5, R.pale[1]);
    p.mouth(16, 24, 8, 8);
    p.teeth(10, 18, 12);
    p.teeth(11, 29, 10, false);
  },
  wormswarm(p) {
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39, r = 4 + (i % 9) * 2.6;
      const x = 32 + Math.cos(a) * r, y = 36 + Math.sin(a) * r * 0.7;
      p.tube([[x, y], [x + Math.cos(a + 1.4) * 4, y + Math.sin(a + 1.4) * 3], [x + Math.cos(a + 2) * 6, y + Math.sin(a + 0.6) * 5]], 1.2, 0.7, i % 4 ? R.chitin : R.brain);
    }
    for (const [x, y] of [[24, 30], [40, 38], [30, 44]]) p.dot(x, y, '#df4935');
  },
  // ----- three squares -----
  javardo(p) {
    p.shadow(48, 88, 40, 6);
    for (const [x, d] of [[22, -2], [34, 2], [62, -2], [74, 2]]) {
      p.tube([[x, 64], [x + d, 76], [x + d, 86]], 6, 5, R.fur);
      p.rect(x + d - 4, 84, 9, 4, INK);
    }
    p.blob(52, 52, 38, 24, R.fur);
    for (let x = 36; x < 84; x += 6) p.tube([[x, 32], [x + 2, 24], [x + 5, 20]], 2.5, 0.8, R.bark);
    p.blob(22, 50, 20, 18, R.fur);
    p.blob(10, 60, 9, 8, R.pale);
    p.rect(5, 58, 3, 4, INK);
    p.rect(12, 58, 3, 4, INK);
    p.tube([[6, 66], [2, 58], [4, 48]], 3, 1.2, ['#5a5040', '#cfc6a8', '#e8e0c4', '#fff2cc', '#ffffff']);
    p.tube([[16, 66], [22, 58], [20, 48]], 3, 1.2, ['#5a5040', '#cfc6a8', '#e8e0c4', '#fff2cc', '#ffffff']);
    p.eye(14, 42, 2, '#df4935');
    p.eye(28, 40, 2, '#df4935');
    p.tube([[24, 34], [20, 26], [24, 22]], 3, 1.5, R.fur);
    for (const [x, y] of [[50, 50], [62, 58], [72, 46]]) p.line(x, y, x + 6, y + 6, R.flesh[1], 2);
  },
  killtree(p) {
    p.shadow(48, 90, 40, 5);
    // roots
    for (const [x1, y1] of [[6, 90], [20, 94], [76, 94], [90, 90], [48, 95]]) p.tube([[48, 74], [(48 + x1) / 2, 82], [x1, y1]], 6, 2, R.bark);
    p.tube([[48, 80], [46, 60], [48, 36]], 16, 13, R.bark);
    for (let y = 44; y < 78; y += 6) p.line(40, y, 44, y + 3, R.bark[0], 2);
    // crown
    for (const [x, y, r] of [[30, 20, 18], [66, 20, 18], [48, 12, 20], [48, 30, 16]]) p.blob(x, y, r, r * 0.8, R.rot);
    // the gaping mouth in the trunk, ringed with tentacles
    p.mouth(48, 58, 10, 12);
    for (const pts of [
      [[38, 50], [26, 54], [14, 48], [6, 56], [4, 66]],
      [[58, 50], [70, 54], [82, 46], [90, 54], [92, 64]],
      [[40, 66], [28, 74], [20, 70], [14, 78]],
      [[56, 66], [68, 74], [76, 70], [84, 78]],
    ])
      p.tube(pts, 4, 1.2, R.flesh);
    for (const [x, y] of [[8, 90], [84, 88], [26, 92]]) p.blob(x, y, 3, 2.5, ['#5a5040', '#cfc6a8', '#e8e0c4', '#fff2cc', '#ffffff']);
    p.eye(40, 40, 1.6, '#ffd061');
    p.eye(56, 40, 1.6, '#ffd061');
  },
  // ----- bosses -----
  // Mãe-Lodo: a mass of rot with a dozen tentacles
  mudmother(p) {
    p.shadow(48, 88, 44, 6);
    const arms = [
      [[30, 66], [16, 70], [6, 62], [4, 50]], [[34, 74], [22, 84], [10, 86], [2, 80]],
      [[62, 66], [78, 70], [88, 62], [92, 50]], [[60, 74], [72, 84], [86, 86], [94, 80]],
      [[40, 78], [36, 88], [28, 94]], [[56, 78], [60, 88], [68, 94]],
      [[30, 46], [14, 36], [8, 22], [14, 12]], [[66, 46], [82, 36], [88, 22], [82, 12]],
    ];
    for (const a of arms) p.tube(a, 5.5, 1.4, R.brain);
    for (const a of arms) {
      const [x, y] = a[a.length - 2];
      p.dot(x, y, R.brain[4]);
    }
    p.blob(48, 56, 30, 26, R.slime);
    p.blob(48, 40, 20, 17, R.slime);
    for (const [x, y, r] of [[36, 34, 2.4], [48, 28, 3.2], [60, 34, 2.4], [42, 46, 1.6], [56, 46, 1.6]]) p.eye(x, y, r, '#ffd061');
    p.mouth(48, 64, 14, 7);
    for (const [x, y] of [[30, 54], [66, 58], [40, 76], [58, 74]]) p.blob(x, y, 3, 2.5, R.rot);
  },
  // Trincabeça: the three-headed hound
  threehound(p) {
    p.shadow(32, 60, 26, 3);
    p.tube([[52, 36], [58, 30], [62, 22]], 2.4, 1, R.fur);
    for (const x of [16, 24, 40, 48]) p.tube([[x, 42], [x - 1, 50], [x, 58]], 3.2, 2.6, R.fur);
    p.blob(32, 38, 20, 10, R.fur);
    for (const [x, y, nx] of [[10, 20, 20], [32, 12, 32], [54, 20, 44]]) {
      p.tube([[nx, 34], [(nx + x) / 2, (34 + y) / 2 + 3], [x, y + 4]], 4, 3.4, R.fur);
      p.blob(x, y, 7, 6, R.fur);
      p.blob(x, y + 5, 4, 2.6, R.pale);
      p.teeth(x - 3, y + 7, 6);
      p.eye(x - 3, y - 2, 1, '#df4935');
      p.eye(x + 2, y - 2, 1, '#df4935');
      p.line(x - 5, y - 6, x - 6, y - 10, R.fur[0], 2);
      p.line(x + 5, y - 6, x + 6, y - 10, R.fur[0], 2);
    }
    for (const x of [24, 32, 40]) p.line(x, 32, x + 2, 42, R.flesh[2]);
  },
  // Irmãos Grude: two heads, four arms
  twinbrute(p) {
    p.shadow(32, 60, 20, 3);
    p.tube([[24, 44], [22, 52], [22, 58]], 4.4, 4, R.bark);
    p.tube([[40, 44], [42, 52], [42, 58]], 4.4, 4, R.bark);
    p.blob(32, 34, 16, 13, R.flesh);
    p.rect(18, 40, 28, 5, R.rust[1]);
    for (const [pts, r] of [
      [[[18, 28], [8, 34], [6, 44]], 4], [[[46, 28], [56, 34], [58, 44]], 4],
      [[[20, 38], [12, 44], [14, 52]], 3], [[[44, 38], [52, 44], [50, 52]], 3],
    ])
      p.tube(pts, r, r * 0.8, R.flesh);
    p.blob(6, 47, 4, 4, R.flesh);
    p.blob(58, 47, 4, 4, R.flesh);
    p.rect(56, 22, 3, 20, R.metal[2]);
    p.rect(53, 18, 9, 6, R.metal[1]);
    for (const [x, c] of [[24, '#97ee61'], [40, '#ffd061']]) {
      p.blob(x, 14, 7, 7.5, R.flesh);
      p.eye(x - 3, 13, 1, c);
      p.eye(x + 2, 13, 1, c);
      p.rect(x - 3, 18, 6, 1, INK);
    }
    p.rect(19, 6, 10, 2, R.fur[1]);
    p.teeth(38, 18, 4);
  },
  // Profeta do Mofo: a cult leader overgrown with spore caps
  moldprophet(p) {
    p.shadow(32, 61, 18, 3);
    p.blob(32, 44, 16, 17, R.brain, { light: [-0.3, -0.5] });
    p.rect(20, 48, 24, 13, R.brain[1]);
    for (let x = 21; x < 44; x += 4) p.line(x, 49, x - 1, 60, R.brain[0]);
    p.tube([[20, 32], [12, 24], [10, 16]], 3, 2.4, R.pale);
    p.blob(10, 13, 4, 4, R.pale);
    p.line(46, 30, 50, 62, R.bark[2], 2);
    p.blob(50, 26, 5, 5, R.shroom);
    p.blob(32, 24, 8, 9, R.pale);
    p.rect(27, 22, 3, 2, '#97ee61');
    p.rect(34, 22, 3, 2, '#97ee61');
    for (const [x, y, r] of [[24, 14, 6], [36, 10, 7], [44, 18, 4], [20, 36, 4], [44, 40, 3]]) {
      p.blob(x, y, r, r * 0.6, R.shroom);
      p.rect(x - 1, y + r * 0.5, 2, 3, R.pale[3]);
      p.dot(x - r * 0.4, y - 1, R.shroom[4]);
    }
    // spores drifting off
    for (const [x, y] of [[8, 4], [14, 2], [52, 6], [58, 12], [4, 22]]) p.rect(x, y, 2, 2, '#c8e070');
  },
  // Rei Ferro-Velho: a giant whose magnet pulls scrap into a body
  scrapking(p) {
    p.shadow(48, 90, 34, 5);
    for (const x of [32, 58]) {
      p.rect(x, 64, 10, 22, R.rust[1]);
      p.rect(x + 2, 66, 4, 18, R.rust[2]);
      p.rect(x - 3, 84, 16, 7, R.metal[0]);
    }
    p.blob(48, 50, 26, 22, R.rust);
    for (const [x, y, w, h, r] of [[30, 40, 10, 6, R.metal], [52, 36, 14, 8, R.grey], [38, 56, 12, 6, R.metal], [58, 58, 10, 8, R.rust], [26, 54, 6, 10, R.grey]]) {
      p.rect(x, y, w, h, r[1]);
      p.rect(x + 1, y + 1, w - 2, 2, r[3]);
    }
    // the magnet heart and what it pulls in
    p.blob(48, 46, 8, 8, R.metal);
    p.rect(42, 44, 12, 4, '#df4935');
    p.rect(44, 42, 3, 8, R.metal[4]);
    p.rect(49, 42, 3, 8, R.metal[4]);
    for (const [x, y] of [[8, 20], [86, 24], [12, 60], [88, 62], [20, 8], [76, 6]]) {
      p.rect(x, y, 5, 4, R.metal[2]);
      p.dot(x - 3, y + 1, '#41d6cf');
      p.dot(x + 7, y + 2, '#41d6cf');
    }
    p.tube([[24, 40], [14, 50], [10, 62]], 7, 6, R.rust);
    p.tube([[72, 40], [82, 50], [86, 62]], 7, 6, R.rust);
    p.blob(10, 66, 7, 6, R.metal);
    p.blob(86, 66, 7, 6, R.metal);
    p.blob(48, 22, 12, 10, R.metal);
    p.rect(40, 20, 16, 5, INK);
    p.rect(42, 21, 4, 3, '#41d6cf');
    p.rect(50, 21, 4, 3, '#41d6cf');
    for (const x of [38, 46, 54]) p.rect(x, 8, 4, 6, R.yellow[2]);
  },
  // Rainha Vespa: insect wings, a carapace and a sting
  waspqueen(p) {
    p.shadow(32, 60, 20, 3);
    for (const [x, y, rx] of [[16, 18, 14], [48, 18, 14], [14, 30, 11], [50, 30, 11]])
      p.blob(x, y, rx, rx * 0.5, ['#16151c', '#9aa7b088', '#cfe0e8aa', '#e8f0f4cc', '#ffffffcc'], { flat: true });
    p.blob(32, 46, 11, 13, R.yellow);
    for (const y of [40, 46, 52]) p.rect(22, y, 21, 2, INK);
    p.line(32, 58, 32, 63, INK, 2);
    p.blob(32, 28, 9, 8, R.chitin);
    for (const [x0, x1] of [[24, 14], [40, 50]]) {
      p.line(x0, 30, x1, 38, INK, 2);
      p.line(x1, 38, x1 + (x1 > 32 ? 2 : -2), 46, INK, 2);
    }
    p.blob(32, 14, 7, 6, R.yellow);
    p.eye(28, 13, 1.6, '#df4935', '#5a0a10');
    p.eye(36, 13, 1.6, '#df4935', '#5a0a10');
    p.line(28, 8, 24, 2, INK);
    p.line(36, 8, 40, 2, INK);
    p.rect(26, 4, 12, 2, R.yellow[3]);
    for (const x of [27, 31, 35]) p.rect(x, 2, 2, 2, R.yellow[4]);
  },
};
export const MONSTER_SIZE = {
  zspider: 2, devourer: 2, bitterbeast: 2, automech: 2, deathworm: 2, wormswarm: 2,
  javardo: 3, killtree: 3, mudmother: 3, scrapking: 3, threehound: 2, twinbrute: 2, moldprophet: 2, waspqueen: 2,
};
export const isMonster = (id) => Object.hasOwn(ART, id);

const cache = new Map();
export function monsterGrid(id) {
  if (!cache.has(id)) {
    const p = new Painter(MONSTER_SIZE[id] || 1);
    ART[id](p);
    cache.set(id, p.outline().g);
  }
  return cache.get(id);
}
export function gridCanvas(g) {
  const c = document.createElement('canvas');
  c.width = g[0].length;
  c.height = g.length;
  const ctx = c.getContext('2d');
  g.forEach((row, y) => row.forEach((v, x) => {
    if (v) {
      ctx.fillStyle = v;
      ctx.fillRect(x, y, 1, 1);
    }
  }));
  return c;
}
export const monsterCanvas = (id) => gridCanvas(monsterGrid(id));
