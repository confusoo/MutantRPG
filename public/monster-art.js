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
const hash = (seed, i) => {
  let h = (seed * 374761393 + i * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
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
    // which stroke painted each pixel, to draw lines where one part overlaps another
    this.L = Array.from({ length: this.h }, () => Array(this.w).fill(0));
    this.layer = 0;
    this.hold = false;
  }
  next() {
    if (!this.hold) this.layer++;
  }
  dot(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h && c) {
      this.g[y][x] = c;
      this.L[y][x] = this.layer;
    }
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c);
  }
  // a shaded ellipse lit from the upper left, with a dark rim
  blob(cx, cy, rx, ry, ramp, { rim = true, flat = false, light = [-0.45, -0.62] } = {}) {
    this.next();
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
        this.dot(x, y, ramp[v < -0.25 && this.deep ? 0 : v < 0.12 ? 1 : v < 0.5 ? 2 : v < 0.86 ? 3 : 4]);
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
    this.next();
    const held = this.hold;
    this.hold = true;
    // first a dark silhouette one pixel wider, then the shaded body inside it,
    // so the rim follows the whole tube instead of every slice
    for (const pass of [0, 1])
      for (let s = 0; s <= steps; s++) {
        const t = s / steps, [x, y] = at(t), r = Math.max(0.8, r0 + (r1 - r0) * t);
        if (pass === 0) { if (r > 1.6) this.blob(x, y, r + 1, r + 1, solid, { rim: false, flat: true }); }
        else this.blob(x, y, r, r, ramp, { ...opts, rim: false });
      }
    this.hold = held;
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
  // ----- detail tools -----
  // flecks of texture over what is already painted inside an ellipse
  speckle(cx, cy, rx, ry, colors, density = 0.12, seed = 1) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1 || !this.g[y]?.[x]) continue;
        const r = hash(seed, x * 7919 + y);
        if (r < density) this.g[y][x] = colors[Math.floor(hash(seed + 3, x + y * 131) * colors.length)];
      }
  }
  // short strokes (fur, folds, grain) along an angle, only on painted pixels
  strokes(cx, cy, rx, ry, color, n, len, angle, seed = 1) {
    for (let i = 0; i < n; i++) {
      const a = hash(seed, i) * Math.PI * 2, r = Math.sqrt(hash(seed + 1, i));
      const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
      for (let k = 0; k < len; k++) {
        const px = Math.round(x + Math.cos(angle) * k), py = Math.round(y + Math.sin(angle) * k);
        if (this.g[py]?.[px]) this.g[py][px] = color;
      }
    }
  }
  drip(x, y, len, dark, light) {
    for (let k = 0; k < len; k++) {
      this.dot(x, y + k, dark);
      if (k < len - 1) this.dot(x + 1, y + k, light);
    }
    this.dot(x, y + len, dark);
    this.dot(x + 1, y + len, dark);
  }
  scar(pts, dark = '#4a2430', light = '#e88a6a') {
    for (let i = 1; i < pts.length; i++) {
      this.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], dark);
      this.line(pts[i - 1][0], pts[i - 1][1] + 1, pts[i][0], pts[i][1] + 1, light);
    }
    // stitches
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      for (let t = 0.2; t < 1; t += 0.3) {
        const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        this.dot(x - 1, y - 1, dark);
        this.dot(x + 1, y + 2, dark);
      }
    }
  }
  rivet(x, y, c = '#d0e4e8') {
    this.dot(x, y, c);
    this.dot(x + 1, y + 1, '#16151c');
  }
  chain(x0, y0, x1, y1, c = '#9aa7b0') {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 3));
    this.next();
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n + Math.sin((i / n) * Math.PI) * 3;
      if (i % 2) { this.dot(x, y - 1, c); this.dot(x, y + 1, c); this.dot(x, y, '#16151c'); }
      else { this.dot(x - 1, y, c); this.dot(x + 1, y, c); this.dot(x, y, '#4a4650'); }
    }
  }
  // a cold rim of light on the side away from the key light
  rimLight(color = '#9fc4d0') {
    const g = this.g, out = g.map((r) => r.slice());
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (g[y][x] && g[y][x].length === 7 && !g[y][x + 1] && g[y][x - 1] && g[y + 1]?.[x]) out[y][x] = color;
    this.g = out;
  }
  // a darker line where a part in front overlaps one behind it
  innerLines() {
    const g = this.g, L = this.L, out = g.map((r) => r.slice());
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = g[y][x];
        if (!c || c.length !== 7) continue;
        const behind = [[0, -1], [-1, 0], [1, 0], [0, 1]].some(([dx, dy]) => {
          const n = g[y + dy]?.[x + dx];
          return n && n.length === 7 && L[y + dy][x + dx] < L[y][x] - 0;
        });
        if (behind) out[y][x] = shade(c, 0.55);
      }
    this.g = out;
    return this;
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
  // ----- bosses: painted on 96×96 (3×3), with layered detail -----
  // Mãe-Lodo: a heap of living rot with eight suckered tentacles
  mudmother(p) {
    const BONE = ['#5a5040', '#a89c80', '#d8cfb4', '#f0e8d0', '#ffffff'];
    // slime puddle with bubbles
    p.blob(48, 88, 44, 7, ['#1a2014', '#2e3a14', '#3a4a1a', '#4e5e1e', '#6a7a1a'], { light: [0, -0.9] });
    for (const [x, y, r] of [[14, 88, 1.6], [30, 91, 1.2], [70, 90, 1.8], [84, 87, 1.2], [56, 92, 1]]) p.blob(x, y, r, r, R.slime);
    const arms = [
      [[28, 70], [14, 74], [6, 66], [6, 54], [12, 48]],
      [[32, 78], [20, 88], [8, 90], [2, 84]],
      [[68, 70], [82, 74], [90, 66], [90, 54], [84, 48]],
      [[64, 78], [76, 88], [88, 90], [94, 84]],
      [[26, 50], [12, 40], [6, 26], [12, 16], [20, 18]],
      [[70, 50], [84, 40], [90, 26], [84, 16], [76, 18]],
    ];
    for (const a of arms) p.tube(a, 6.5, 1.6, R.brain);
    // suckers on the underside of each arm
    for (const a of arms)
      for (let i = 1; i < a.length - 1; i++) {
        const [x, y] = a[i];
        p.blob(x, y + 3, 1.6, 1.2, ['#5a2a60', '#f59bb1', '#f59bb1', '#ffd0e0', '#ffffff'], { flat: true });
      }
    p.blob(48, 62, 34, 26, R.slime);
    // hanging folds and bumps
    for (const [x, y, rx, ry] of [[26, 66, 10, 12], [70, 66, 10, 12], [36, 78, 9, 7], [60, 78, 9, 7]]) p.blob(x, y, rx, ry, R.slime);
    p.blob(48, 42, 24, 20, R.slime);
    p.speckle(48, 56, 32, 30, ['#3a4a1a', '#a3b02a', '#5b7a3a'], 0.08, 7);
    // pustules
    for (const [x, y, r] of [[24, 56, 3], [72, 54, 3.4], [30, 34, 2.4], [66, 32, 2.6], [40, 80, 2], [80, 70, 2.2], [18, 72, 2]]) {
      p.blob(x, y, r, r, ['#5a3a08', '#a2700f', '#e0c040', '#fff080', '#ffffff']);
    }
    // bones caught in the mass
    p.tube([[18, 60], [10, 58]], 2, 2, BONE);
    p.blob(8, 58, 2.6, 2.6, BONE);
    p.blob(80, 80, 6, 5, BONE);
    p.rect(77, 80, 2, 2, INK);
    p.rect(81, 80, 2, 2, INK);
    p.rect(78, 83, 4, 1, INK);
    // eyes: one big, a cluster of small ones, with veins
    p.line(48, 30, 40, 22, R.flesh[1]);
    p.line(48, 30, 58, 24, R.flesh[1]);
    p.eye(48, 30, 5, '#ffd061', '#3a0e08');
    for (const [x, y, r] of [[32, 40, 2.2], [64, 40, 2.2], [38, 24, 1.6], [60, 22, 1.6], [26, 48, 1.4], [70, 46, 1.4]]) p.eye(x, y, r, '#ffd061');
    // the mouth: a ring of teeth, a tongue, slime strings
    p.mouth(48, 62, 16, 9);
    p.blob(52, 66, 6, 3, R.flesh);
    for (const x of [40, 46, 56]) p.line(x, 54, x + 1, 69, '#a3b02a');
    for (const [x, y, n] of [[22, 86, 4], [34, 88, 3], [62, 88, 4], [74, 86, 3], [44, 70, 6], [54, 71, 5]]) p.drip(x, y - n, n, '#3a4a1a', '#a3b02a');
    // flies
    for (const [x, y] of [[40, 8], [52, 4], [60, 12], [30, 14]]) { p.dot(x, y, INK); p.dot(x - 1, y - 1, '#cfe0e8'); p.dot(x + 1, y - 1, '#cfe0e8'); }
  },
  // Trincabeça: a scarred three-headed hound in a spiked collar
  threehound(p) {
    const SPIKE = ['#39505a', '#8fa8b0', '#b0c4cc', '#d0e4e8', '#ffffff'];
    p.shadow(48, 89, 38, 5);
    // tail with bony spikes
    p.tube([[74, 56], [84, 50], [90, 38], [88, 28]], 3.6, 1.4, R.fur);
    for (const [x, y] of [[84, 48], [89, 40], [90, 32]]) p.rect(x, y - 3, 2, 3, SPIKE[2]);
    // back legs, body, front legs
    for (const [x, d] of [[62, 2], [72, -2]]) p.tube([[x, 60], [x + d + 4, 72], [x + d, 86]], 6, 4, R.fur);
    p.blob(52, 56, 28, 16, R.fur);
    p.strokes(52, 56, 26, 14, R.fur[1], 46, 3, 1.1, 3);
    // ribs and scars on the flank
    for (let i = 0; i < 4; i++) p.line(46 + i * 6, 52, 44 + i * 6, 64, R.fur[1]);
    p.scar([[56, 48], [66, 54], [72, 52]]);
    for (const [x, d] of [[28, -2], [40, 2]]) {
      p.tube([[x, 62], [x + d - 2, 74], [x + d, 86]], 6, 4.4, R.fur);
      for (let c = 0; c < 3; c++) p.rect(x + d - 3 + c * 2, 87, 1, 2, '#fff2cc');
    }
    // three necks and heads, each its own
    const heads = [
      { x: 16, y: 30, nx: 34, scarred: true },
      { x: 46, y: 18, nx: 46, roar: true },
      { x: 78, y: 28, nx: 58, torn: true },
    ];
    for (const h of heads) {
      p.tube([[h.nx, 52], [(h.nx + h.x) / 2, (52 + h.y) / 2 + 6], [h.x, h.y + 8]], 8, 6.5, R.fur);
      p.strokes((h.nx + h.x) / 2, (52 + h.y) / 2 + 6, 6, 8, R.fur[1], 10, 3, 1.3, h.x);
      // spiked collar
      const cx = (h.nx * 0.35 + h.x * 0.65), cy = h.y + 16;
      p.blob(cx, cy, 8, 3, R.bark, { light: [0, -0.9] });
      for (let i = -2; i <= 2; i++) p.tube([[cx + i * 3, cy - 1], [cx + i * 3.6, cy - 4]], 1.2, 0.6, SPIKE);
      // head
      p.blob(h.x, h.y, 11, 9, R.fur);
      p.blob(h.x, h.y + 6, 7, 5, R.fur);
      p.blob(h.x, h.y + 3, 2.4, 1.8, ['#16151c', '#2a231b', '#3a3530', '#5a5048', '#8a7a70']);
      p.strokes(h.x, h.y - 2, 9, 5, R.fur[4], 8, 2, -1.2, h.x + 4);
      // ears
      p.tube([[h.x - 7, h.y - 6], [h.x - 10, h.y - 14]], 2.6, 0.9, R.fur);
      if (!h.torn) p.tube([[h.x + 7, h.y - 6], [h.x + 10, h.y - 14]], 2.6, 0.9, R.fur);
      else p.tube([[h.x + 7, h.y - 6], [h.x + 9, h.y - 10]], 2.6, 2, R.fur);
      // eyes
      if (h.scarred) {
        p.eye(h.x + 4, h.y - 3, 1.6, '#df4935');
        p.scar([[h.x - 8, h.y - 8], [h.x - 3, h.y + 1]]);
      } else {
        p.eye(h.x - 4, h.y - 3, 1.6, '#df4935');
        p.eye(h.x + 4, h.y - 3, 1.6, '#df4935');
      }
      // jaws
      if (h.roar) {
        p.mouth(h.x, h.y + 10, 6, 4);
        p.drip(h.x - 3, h.y + 13, 6, '#cfe0e8', '#ffffff');
        p.drip(h.x + 3, h.y + 13, 4, '#cfe0e8', '#ffffff');
      } else {
        p.rect(h.x - 5, h.y + 9, 10, 1, INK);
        p.teeth(h.x - 4, h.y + 10, 8);
      }
    }
    p.chain(34, 56, 58, 56);
  },
  // Irmãos Grude: two heads on one hulking body, four arms, all of them armed
  twinbrute(p) {
    const CLOTH = ['#2a231b', '#4a3c2a', '#6a5638', '#8a7248', '#a8905a'];
    const BOOT = ['#16151c', '#2a231b', '#3d3530', '#5a5048', '#7a6e60'];
    p.shadow(48, 90, 30, 4);
    // legs and boots
    for (const x of [36, 60]) {
      p.tube([[x, 64], [x, 76], [x, 84]], 7, 6, CLOTH);
      p.blob(x, 79, 4, 3, R.metal);
      p.blob(x + (x < 48 ? -2 : 2), 87, 9, 4.5, BOOT, { light: [0, -0.9] });
    }
    // back arms: chain and a car-door shield
    p.tube([[30, 38], [18, 44], [10, 54]], 5.5, 4.5, R.flesh);
    p.blob(8, 58, 5, 4.5, R.flesh);
    p.chain(8, 62, 2, 86);
    p.tube([[66, 38], [78, 44], [84, 52]], 5.5, 4.5, R.flesh);
    p.rect(78, 44, 16, 26, R.rust[1]);
    p.rect(80, 46, 12, 9, '#41a0a0');
    p.rect(80, 46, 12, 2, '#b2ffff');
    p.rect(80, 58, 12, 10, R.rust[2]);
    for (const [x, y] of [[80, 60], [90, 66], [85, 63]]) p.rivet(x, y);
    // torso: stitched patchwork armour, a belt of trophies
    p.blob(48, 46, 22, 20, R.flesh);
    p.scar([[34, 36], [44, 42], [50, 40]]);
    p.blob(48, 50, 18, 13, CLOTH);
    p.strokes(48, 50, 16, 12, CLOTH[1], 14, 4, 1.4, 9);
    for (const [x, y, w, h] of [[36, 44, 8, 6], [52, 48, 10, 7]]) {
      p.rect(x, y, w, h, R.rust[2]);
      p.rect(x, y, w, 1, R.rust[3]);
      p.rivet(x + 1, y + 2);
      p.rivet(x + w - 2, y + 2);
    }
    p.rect(28, 60, 40, 5, R.bark[1]);
    p.rect(45, 60, 6, 5, R.yellow[2]);
    p.rect(47, 61, 2, 3, R.yellow[0]);
    for (const x of [33, 58]) {
      p.blob(x, 66, 3, 3, ['#5a5040', '#a89c80', '#d8cfb4', '#f0e8d0', '#ffffff']);
      p.dot(x - 1, 65, INK);
      p.dot(x + 1, 65, INK);
    }
    // front arms: a sledgehammer and a long knife
    p.tube([[28, 34], [20, 46], [22, 58]], 6.5, 5.5, R.flesh);
    p.blob(22, 62, 6, 5.5, R.flesh);
    p.rect(21, 30, 3, 44, R.bark[2]);
    p.rect(22, 30, 1, 44, R.bark[3]);
    p.rect(13, 22, 19, 10, R.metal[1]);
    p.rect(14, 23, 17, 3, R.metal[3]);
    p.rect(13, 30, 19, 2, R.metal[0]);
    p.tube([[68, 34], [76, 46], [72, 58]], 6.5, 5.5, R.flesh);
    p.blob(72, 62, 6, 5.5, R.flesh);
    p.line(72, 66, 70, 82, R.metal[3], 2);
    p.line(73, 66, 71, 80, R.metal[4]);
    // two heads, two brothers: one bald with goggles and stitches, one with a mohawk and tusks
    p.tube([[40, 30], [36, 22]], 5, 4.6, R.flesh);
    p.tube([[56, 30], [60, 22]], 5, 4.6, R.flesh);
    p.blob(34, 16, 10, 11, R.flesh);
    p.scar([[28, 8], [34, 14], [40, 10]]);
    p.rect(26, 15, 16, 3, R.bark[0]);
    p.blob(30, 16, 3, 3, ['#16151c', '#267479', '#41a0a0', '#71d6cf', '#b2ffff']);
    p.blob(38, 16, 3, 3, ['#16151c', '#267479', '#41a0a0', '#71d6cf', '#b2ffff']);
    p.rect(30, 23, 8, 2, INK);
    p.teeth(31, 23, 6);
    p.blob(62, 16, 10, 11, R.flesh);
    for (let x = 56; x <= 68; x += 2) p.rect(x, 2 + Math.abs(x - 62) / 2, 2, 6, x % 4 ? '#df4935' : '#852e32');
    p.eye(58, 15, 1, '#97ee61');
    p.eye(65, 15, 1, '#97ee61');
    p.line(56, 11, 61, 13, INK);
    p.rect(58, 22, 9, 2, INK);
    p.tube([[58, 23], [57, 19]], 1.2, 0.6, ['#5a5040', '#d8cfb4', '#f0e8d0', '#ffffff', '#ffffff']);
    p.tube([[66, 23], [67, 19]], 1.2, 0.6, ['#5a5040', '#d8cfb4', '#f0e8d0', '#ffffff', '#ffffff']);
    p.rect(50, 4, 4, 3, '#fff2cc');
    p.rect(51, 1, 2, 2, '#fff2cc');
  },
  // Profeta do Mofo: a hooded cult leader, robes torn, overgrown with caps and threads
  moldprophet(p) {
    const ROBE = ['#1c1420', '#3a2440', '#5a3a60', '#7a5a7a', '#9a7a98'];
    p.shadow(48, 90, 30, 4);
    // candles and bones at the feet
    for (const [x, h] of [[16, 10], [24, 7], [76, 9]]) {
      p.rect(x, 90 - h, 3, h, '#e8e0c4');
      p.rect(x, 90 - h, 1, h, '#ffffff');
      p.rect(x + 1, 88 - h, 1, 2, '#ffb030');
      p.dot(x + 1, 87 - h, '#fff0a0');
    }
    // robe: wide, falling in folds, torn at the hem
    p.blob(48, 64, 24, 26, ROBE, { light: [-0.3, -0.5] });
    p.rect(26, 66, 44, 22, ROBE[2]);
    for (let x = 27; x < 70; x += 5) {
      p.line(x, 66, x - 1, 88, ROBE[1]);
      p.line(x + 2, 68, x + 2, 86, ROBE[3]);
    }
    for (let x = 26; x < 70; x += 4) p.rect(x, 86 + ((x / 4) % 2), 3, 3, ROBE[1]);
    // a rope belt with bottle-cap beads
    p.line(30, 58, 66, 60, R.bark[3], 2);
    for (let i = 0; i < 6; i++) p.blob(40 + i * 2, 62 + i * 3, 1.4, 1.4, i % 2 ? R.metal : R.rust);
    // the staff with a skull sprouting caps
    p.rect(74, 20, 3, 70, R.bark[2]);
    p.rect(75, 20, 1, 70, R.bark[3]);
    p.blob(75, 16, 7, 6, ['#5a5040', '#a89c80', '#d8cfb4', '#f0e8d0', '#ffffff']);
    p.rect(72, 15, 2, 2, INK);
    p.rect(77, 15, 2, 2, INK);
    p.rect(73, 19, 5, 1, INK);
    p.blob(80, 9, 5, 3, R.shroom);
    p.blob(70, 8, 3, 2, R.shroom);
    // arms: one holds the staff, one reaches out trailing threads
    p.tube([[64, 46], [70, 40], [74, 34]], 4.6, 3.6, ROBE);
    p.blob(75, 32, 3.4, 3, R.pale);
    p.tube([[32, 46], [20, 44], [10, 38]], 4.6, 3.6, ROBE);
    p.blob(8, 37, 3.6, 3.2, R.pale);
    for (let i = 0; i < 5; i++) p.line(6, 38, 1 + i * 2, 50 + i * 3, '#e8e0c4');
    // hood and face in shadow, eyes glowing green
    p.blob(48, 30, 15, 16, ROBE);
    p.blob(48, 33, 10, 11, ['#0a080c', '#120e14', '#1a1420', '#241a2a', '#2e2236'], { flat: true });
    p.rect(42, 31, 4, 2, '#97ee61');
    p.rect(51, 31, 4, 2, '#97ee61');
    p.rect(43, 31, 2, 1, '#d8ffb0');
    p.rect(52, 31, 2, 1, '#d8ffb0');
    p.rect(44, 38, 8, 1, '#3a4a1a');
    // caps on the hood and shoulders, gills underneath
    for (const [x, y, r] of [[38, 16, 8], [56, 12, 10], [66, 22, 5], [30, 26, 5], [34, 48, 5], [62, 50, 6], [46, 6, 4]]) {
      p.rect(x - 1, y + r * 0.4, 3, 4, R.pale[3]);
      p.blob(x, y, r, r * 0.55, R.shroom);
      for (let i = -r + 2; i < r - 1; i += 2) p.dot(x + i, y + r * 0.45, R.shroom[0]);
      p.speckle(x, y - 1, r * 0.8, r * 0.4, ['#ffe0a0', '#fff2cc'], 0.22, x);
    }
    // spores
    for (const [x, y] of [[10, 10], [20, 4], [86, 30], [90, 46], [14, 24], [28, 2], [64, 2], [92, 18]]) {
      p.rect(x, y, 2, 2, '#c8e070');
      p.dot(x + 2, y - 1, '#8fae4a');
    }
  },
  // Rei Ferro-Velho: a giant of junk held together by the magnet in its chest
  scrapking(p) {
    const TIRE = ['#0a0a0c', '#1c1c20', '#2a2a30', '#3a3a42', '#55555e'];
    p.shadow(48, 91, 34, 4);
    // legs: oil drums stacked
    for (const x of [32, 62]) {
      for (let k = 0; k < 2; k++) {
        p.rect(x - 7, 62 + k * 12, 14, 11, k ? R.rust[1] : '#2f4a5a');
        p.rect(x - 7, 62 + k * 12, 14, 2, k ? R.rust[3] : '#5f7a84');
        p.rect(x - 6, 66 + k * 12, 3, 6, k ? R.rust[2] : '#41606e');
      }
      p.rect(x - 9, 85, 18, 6, R.metal[0]);
      p.rect(x - 8, 86, 16, 2, R.metal[2]);
    }
    // exhaust pipes and smoke from the back
    for (const x of [28, 66]) {
      p.rect(x, 6, 4, 20, R.metal[1]);
      p.rect(x, 6, 1, 20, R.metal[3]);
      for (const [dx, dy, r] of [[2, 2, 3], [4, -3, 3.6], [1, -8, 3]]) p.blob(x + dx, dy + 2, r, r, R.grey, { rim: false });
    }
    // body: plates of scrap
    p.blob(48, 46, 30, 22, R.rust);
    const plates = [[22, 30, 16, 12, R.metal], [58, 28, 18, 10, R.grey], [24, 50, 14, 12, R.grey], [60, 48, 16, 14, R.metal], [38, 58, 20, 8, R.rust]];
    for (const [x, y, w, h, r] of plates) {
      p.next();
      p.rect(x, y, w, h, r[1]);
      p.rect(x + 1, y + 1, w - 2, 2, r[3]);
      p.rect(x + 1, y + h - 2, w - 2, 1, r[0]);
      p.rivet(x + 2, y + 4);
      p.rivet(x + w - 3, y + 4);
      p.rivet(x + 2, y + h - 4);
      p.rivet(x + w - 3, y + h - 4);
    }
    p.speckle(48, 46, 30, 22, ['#754130', '#3a1a10', '#d88a4a'], 0.06, 5);
    // a car door on the chest with a window, the magnet heart behind it
    p.blob(48, 42, 11, 11, R.metal);
    p.blob(48, 42, 7, 7, ['#3a0e08', '#852e32', '#df4935', '#ff8a6a', '#ffd0c0']);
    p.rect(42, 40, 12, 4, '#c0c8cc');
    p.rect(44, 38, 2, 8, '#16151c');
    p.rect(50, 38, 2, 8, '#16151c');
    // arcs of power
    for (const [x0, y0, x1, y1] of [[38, 36, 30, 28], [58, 36, 66, 26], [40, 50, 32, 58]]) {
      p.line(x0, y0, (x0 + x1) / 2 + 2, (y0 + y1) / 2, '#41d6cf');
      p.line((x0 + x1) / 2 + 2, (y0 + y1) / 2, x1, y1, '#b2ffff');
    }
    // shoulders: tyres
    for (const x of [18, 78]) {
      p.blob(x, 30, 10, 9, TIRE);
      p.blob(x, 30, 4, 3.6, R.metal);
      for (let a = 0; a < 10; a++) p.dot(x + Math.cos(a * 0.63) * 8, 30 + Math.sin(a * 0.63) * 7, TIRE[4]);
    }
    // arms: a crane hook on one side, a fist of gears on the other
    p.tube([[14, 38], [8, 52], [10, 64]], 6, 5, R.rust);
    p.rect(8, 64, 4, 6, R.metal[1]);
    p.tube([[10, 70], [4, 76], [8, 82], [14, 78]], 2.4, 2, R.metal);
    p.tube([[82, 38], [88, 52], [86, 62]], 6, 5, R.rust);
    p.blob(86, 68, 8, 7, R.metal);
    for (let a = 0; a < 8; a++) p.rect(86 + Math.cos(a * 0.785) * 8 - 1, 68 + Math.sin(a * 0.785) * 7 - 1, 3, 3, R.metal[1]);
    p.blob(86, 68, 3, 3, R.yellow);
    // head: a drum with a glowing visor and a crown of rebar
    p.rect(38, 6, 20, 18, '#2f4a5a');
    p.rect(38, 6, 20, 2, '#8fa8b0');
    p.rect(38, 14, 20, 1, '#16151c');
    p.rect(40, 15, 16, 4, '#16151c');
    p.rect(41, 16, 6, 2, '#41d6cf');
    p.rect(49, 16, 6, 2, '#41d6cf');
    p.rect(42, 16, 2, 1, '#b2ffff');
    for (const [x, h] of [[39, 6], [44, 9], [48, 11], [52, 9], [57, 6]]) p.rect(x, 6 - h, 2, h, x === 48 ? R.yellow[3] : R.rust[2]);
    // scrap it pulls in, flying with sparks
    for (const [x, y, w, h] of [[6, 10, 6, 4], [86, 6, 5, 5], [2, 32, 4, 6], [90, 84, 5, 3], [6, 88, 4, 3]]) {
      p.next();
      p.rect(x, y, w, h, R.metal[2]);
      p.rect(x, y, w, 1, R.metal[4]);
      p.dot(x - 2, y + 1, '#41d6cf');
      p.dot(x + w + 1, y + h - 1, '#b2ffff');
    }
  },
  // Rainha Vespa: the queen of the nest, crowned in chitin, venom on her sting
  waspqueen(p) {
    const WING = ['#16151c', '#9aa7b077', '#cfe0e899', '#e8f0f4aa', '#ffffffbb'];
    // wings with veins
    for (const [x, y, rx, ry, a] of [[22, 24, 20, 9, -1], [74, 24, 20, 9, 1], [20, 40, 16, 7, -1], [76, 40, 16, 7, 1]]) {
      p.blob(x, y, rx, ry, WING, { flat: true });
      for (let i = 0; i < 4; i++) p.line(48 - a * 10, 36, x - a * (rx - 4) + i * a * 3, y - ry / 2 + i * 3, '#5a6a70');
    }
    // six jointed legs
    for (const [x0, x1, y1] of [[40, 22, 70], [42, 26, 84], [44, 34, 92], [56, 74, 70], [54, 70, 84], [52, 62, 92]]) {
      const mx = (x0 + x1) / 2 + (x1 < 48 ? -4 : 4);
      p.tube([[x0, 50], [mx, 60]], 2.2, 1.8, R.chitin);
      p.tube([[mx, 60], [x1, y1]], 1.8, 1, R.chitin);
      p.dot(x1, y1 + 1, R.yellow[2]);
    }
    // abdomen: striped, glossy, an egg sac below, a dripping sting
    p.blob(48, 68, 15, 18, R.yellow);
    for (const y of [58, 66, 74, 81]) {
      p.next();
      for (let x = 33; x < 64; x++) if (p.g[y]?.[x] && p.g[y][x] !== INK) { p.dot(x, y, '#16151c'); p.dot(x, y + 1, '#262033'); p.dot(x, y + 2, '#3d3550'); }
    }
    p.line(40, 58, 42, 80, R.yellow[4]);
    p.blob(36, 80, 6, 5, ['#5a5040', '#d8cfb4', '#e8e0c4', '#fff2cc', '#ffffff']);
    for (const [x, y] of [[34, 79], [38, 81], [36, 83]]) p.blob(x, y, 1.4, 1.4, ['#a89c80', '#fff2cc', '#fff2cc', '#ffffff', '#ffffff'], { flat: true });
    p.tube([[48, 86], [48, 92], [49, 95]], 2.2, 0.6, R.chitin);
    p.drip(49, 92, 3, '#6a7a1a', '#c8e070');
    // thorax: furry
    p.blob(48, 46, 12, 10, R.chitin);
    p.strokes(48, 46, 11, 9, R.yellow[2], 26, 2, 1.6, 4);
    // head: compound eyes, mandibles, antennae, a crown of spikes
    p.blob(48, 28, 12, 10, R.yellow);
    for (const x of [40, 56]) {
      p.blob(x, 26, 5.5, 6.5, ['#2a0608', '#5a0a10', '#852e32', '#df4935', '#ff9a8a']);
      for (let j = -4; j <= 4; j += 2) for (let i = -3; i <= 3; i += 2) if ((i + j) % 4 === 0) p.dot(x + i, 26 + j, '#3a0e08');
      p.dot(x - 2, 23, '#ffffff');
    }
    p.tube([[44, 36], [42, 40], [45, 42]], 1.8, 1, R.chitin);
    p.tube([[52, 36], [54, 40], [51, 42]], 1.8, 1, R.chitin);
    p.tube([[44, 19], [38, 10], [32, 8]], 1.2, 0.8, R.chitin);
    p.tube([[52, 19], [58, 10], [64, 8]], 1.2, 0.8, R.chitin);
    for (const [x, h] of [[41, 5], [45, 8], [48, 10], [51, 8], [55, 5]]) p.tube([[x, 20], [x, 20 - h]], 1.4, 0.6, ['#3a2408', '#a2700f', '#e0a828', '#ffd061', '#fff0a0']);
    // her guard
    for (const [x, y] of [[8, 8], [88, 10], [6, 60], [90, 62]]) {
      p.blob(x, y, 3, 2, R.yellow);
      p.rect(x - 1, y - 1, 1, 3, INK);
      p.blob(x - 1, y - 3, 2.6, 1.4, WING, { flat: true });
    }
  },
};
export const MONSTER_SIZE = {
  zspider: 2, devourer: 2, bitterbeast: 2, automech: 2, deathworm: 2, wormswarm: 2,
  javardo: 3, killtree: 3, mudmother: 3, scrapking: 3, threehound: 3, twinbrute: 3, moldprophet: 3, waspqueen: 3,
};
export const isMonster = (id) => Object.hasOwn(ART, id);
const BOSSES = new Set(['mudmother', 'threehound', 'twinbrute', 'moldprophet', 'scrapking', 'waspqueen']);
// more painted creatures from other files (public/compendium-art.js): art id -> painter,
// size in squares, and which ones are bosses (deeper tones, inner lines, rim light)
export function addArt(art, sizes = {}, bosses = []) {
  Object.assign(ART, art);
  Object.assign(MONSTER_SIZE, sizes);
  for (const id of bosses) BOSSES.add(id);
  for (const id of Object.keys(art)) cache.delete(id);
}

const cache = new Map();
export function monsterGrid(id) {
  if (!cache.has(id)) {
    const p = new Painter(MONSTER_SIZE[id] || 1);
    const boss = BOSSES.has(id);
    // bosses get a fifth, deeper tone, lines where parts overlap and a rim of light
    p.deep = boss;
    ART[id](p);
    if (boss) {
      p.innerLines();
    }
    p.rimLight(boss ? '#9fc4d0' : '#829b98');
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
