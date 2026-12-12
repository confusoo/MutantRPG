// Zone sectors: large pixel-art tile maps the GM switches between as the
// group moves through the Zone. Each sector keeps its own tiles, fog and
// hidden finds (artifacts, scrap, grub, water) that players uncover by
// walking their tokens next to them.
//
// Tiles are one character per cell, row by row. The client draws each
// character with its own original pixel-art tile (public/tiles.js).

// The sector environments of the Zone (names as in the Brazilian edition's
// "Criando a Zona" table). ruin/artifacts say what the environment usually has.
export const ENVIRONMENTS = {
  campo: { name: 'Campo', ruin: false, artifacts: false },
  cratera: { name: 'Cratera Enorme', ruin: false, artifacts: false },
  deserto: { name: 'Deserto de Cinzas', ruin: false, artifacts: false },
  fabricas: { name: 'Fábricas Abandonadas', ruin: true, artifacts: true },
  mata_densa: { name: 'Mata Densa', ruin: false, artifacts: false },
  mata_morta: { name: 'Mata Morta', ruin: false, artifacts: false },
  matagal: { name: 'Matagal', ruin: false, artifacts: false },
  pantano: { name: 'Pântano', ruin: false, artifacts: false },
  povoado: { name: 'Povoado', ruin: false, artifacts: false },
  ruinas_desabando: { name: 'Ruínas Desabando', ruin: true, artifacts: true },
  ruinas_deterioradas: { name: 'Ruínas Deterioradas', ruin: true, artifacts: true },
  ruinas_encobertas: { name: 'Ruínas Encobertas', ruin: true, artifacts: true },
  ruinas_intactas: { name: 'Ruínas Intactas', ruin: true, artifacts: true },
  // the five Special Zone Sectors of the book's chapter 15 (fixed 64x48 layouts)
  esp_estacao: { name: 'A Estação Pura', ruin: true, artifacts: true, special: true },
  esp_outra_arca: { name: 'A Outra Arca', ruin: true, artifacts: true, special: true },
  esp_culto_nova: { name: 'O Culto Nova', ruin: true, artifacts: true, special: true },
  esp_helldrivers: { name: 'Os Helldrivers', ruin: true, artifacts: true, special: true },
  esp_castelo: { name: 'Castelo da Ferrugem', ruin: true, artifacts: true, special: true },
};

export const ITEM_KINDS = {
  artifact: 'Artefato',
  scrap: 'Sucata',
  grub: 'Grude',
  water: 'Água',
  bullets: 'Balas',
  threat: 'Ameaça',
  note: 'Marcador',
};

// Every tile character the generator or the GM's brush may use.
export const TILES = '.,;"Ttk~w%jasor#Bv=_-cmpfhxReFDLHUC';
export const SIZES = { p: [32, 24], m: [48, 36], g: [64, 48], gg: [96, 72] };

// ---------- seeded randomness ----------
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.chance = (p) => next() < p;
  return next;
}

// smooth value noise in 0..1, period ~scale cells
function noise(seed, scale) {
  const h = (x, y) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 982451653);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / scale, fy = y / scale;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = s(fx - x0), ty = s(fy - y0);
    const a = h(x0, y0) + (h(x0 + 1, y0) - h(x0, y0)) * tx;
    const b = h(x0, y0 + 1) + (h(x0 + 1, y0 + 1) - h(x0, y0 + 1)) * tx;
    return a + (b - a) * ty;
  };
}

class Grid {
  constructor(cols, rows, fill) {
    this.cols = cols;
    this.rows = rows;
    this.t = new Array(cols * rows).fill(fill);
  }
  in(x, y) { return x >= 0 && y >= 0 && x < this.cols && y < this.rows; }
  get(x, y) { return this.in(x, y) ? this.t[y * this.cols + x] : null; }
  set(x, y, c) { if (this.in(x, y)) this.t[y * this.cols + x] = c; }
  each(fn) { for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) fn(x, y, this.get(x, y)); }
  rect(x0, y0, w, h, c) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.set(x, y, c); }
  toString() { return this.t.join(''); }
}

// a wandering line of `c`, `width` cells wide, from one edge to the other
function wander(g, r, c, { width = 1, horizontal = true, at, jitter = 0.35 } = {}) {
  let p = at ?? (horizontal ? r.int(4, g.rows - 5) : r.int(4, g.cols - 5));
  const len = horizontal ? g.cols : g.rows;
  const max = (horizontal ? g.rows : g.cols) - 3;
  const path = [];
  for (let i = 0; i < len; i++) {
    if (r.chance(jitter)) p = Math.max(2, Math.min(max - width, p + (r.chance(0.5) ? 1 : -1)));
    for (let k = 0; k < width; k++) {
      const [x, y] = horizontal ? [i, p + k] : [p + k, i];
      g.set(x, y, typeof c === 'function' ? c(x, y, k) : c);
      path.push([x, y]);
    }
  }
  return path;
}

function scatter(g, r, c, p, where = () => true) {
  g.each((x, y, t) => { if (where(t, x, y) && r.chance(p)) g.set(x, y, c); });
}

function blob(g, r, cx, cy, rx, ry, fn) {
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
    for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + (r() - 0.5) * 0.15;
      if (d <= 1 && g.in(x, y)) fn(x, y, d);
    }
}

// a building: walls, floor, a few doorways, some furniture.
// decay 0..1 knocks holes in walls and drops rubble.
function building(g, r, x0, y0, w, h, { wall = '#', floor = '=', decay = 0.1, vines = 0, furniture = 0.04, rubble = 0.05, rooms = true } = {}) {
  g.rect(x0, y0, w, h, floor);
  for (let x = x0; x < x0 + w; x++) { g.set(x, y0, wall); g.set(x, y0 + h - 1, wall); }
  for (let y = y0; y < y0 + h; y++) { g.set(x0, y, wall); g.set(x0 + w - 1, y, wall); }
  // inner walls
  if (rooms && w > 9 && r.chance(0.8)) {
    const sx = r.int(x0 + 3, x0 + w - 4);
    for (let y = y0; y < y0 + h; y++) g.set(sx, y, wall);
    g.set(sx, r.int(y0 + 1, y0 + h - 2), floor);
  }
  if (rooms && h > 8 && r.chance(0.7)) {
    const sy = r.int(y0 + 3, y0 + h - 4);
    for (let x = x0; x < x0 + w; x++) g.set(x, sy, wall);
    g.set(r.int(x0 + 1, x0 + w - 2), sy, floor);
    g.set(r.int(x0 + 1, x0 + w - 2), sy, floor);
  }
  // doors on two sides
  const doors = [
    [r.int(x0 + 1, x0 + w - 2), y0 + h - 1],
    [r.int(x0 + 1, x0 + w - 2), y0],
    [x0, r.int(y0 + 1, y0 + h - 2)],
    [x0 + w - 1, r.int(y0 + 1, y0 + h - 2)],
  ];
  for (const [dx, dy] of doors.slice(0, r.int(2, 4))) g.set(dx, dy, floor);
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++) {
      const t = g.get(x, y);
      if (t === wall) {
        if (r.chance(decay)) g.set(x, y, r.chance(0.6) ? 'r' : floor);
        else if (r.chance(vines)) g.set(x, y, 'v');
      } else if (t === floor) {
        if (r.chance(rubble + decay * 0.3)) g.set(x, y, 'r');
        else if (r.chance(furniture)) g.set(x, y, 'e');
      }
    }
}

// a grid of city blocks with roads between them
function city(g, r, opt) {
  const { ground = '.', decay, vines = 0, overgrowth = 0, rubble = 0.05, cars = 0.03, lanes = false, wall = '#', trees = 0 } = opt;
  g.t.fill(ground);
  const roadW = 3;
  let xs = [], ys = [];
  for (let x = r.int(1, 4); x < g.cols - 6; x += r.int(11, 16)) xs.push(x);
  for (let y = r.int(1, 4); y < g.rows - 6; y += r.int(10, 14)) ys.push(y);
  const road = (x, y) => {
    if (!g.in(x, y)) return;
    g.set(x, y, r.chance(decay * 0.35) ? 'r' : '_');
  };
  for (const x of xs) for (let y = 0; y < g.rows; y++) for (let k = 0; k < roadW; k++) road(x + k, y);
  for (const y of ys) for (let x = 0; x < g.cols; x++) for (let k = 0; k < roadW; k++) road(x, y + k);
  if (lanes) {
    for (const x of xs) for (let y = 0; y < g.rows; y += 2) if (g.get(x + 1, y) === '_') g.set(x + 1, y, '-');
    for (const y of ys) for (let x = 0; x < g.cols; x += 2) if (g.get(x, y + 1) === '_') g.set(x, y + 1, '-');
  }
  // blocks
  const bx = [0, ...xs.map((x) => x + roadW), g.cols];
  const by = [0, ...ys.map((y) => y + roadW), g.rows];
  const xsE = [...xs, g.cols], ysE = [...ys, g.rows];
  for (let i = 0; i < bx.length - 1; i++)
    for (let j = 0; j < by.length - 1; j++) {
      const x0 = bx[i] + 1, y0 = by[j] + 1;
      const x1 = (xsE[i] ?? g.cols) - 2, y1 = (ysE[j] ?? g.rows) - 2;
      if (x1 - x0 < 5 || y1 - y0 < 5) continue;
      if (r.chance(0.15)) { // open lot: park or parking
        if (r.chance(0.5)) scatter(g, r, 'c', 0.08, (t, x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
        else for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g.set(x, y, r.chance(0.5) ? ';' : r.chance(0.3) ? 'T' : ',');
        continue;
      }
      const w = r.int(Math.min(6, x1 - x0), x1 - x0 + 1), h = r.int(Math.min(6, y1 - y0), y1 - y0 + 1);
      const ox = x0 + r.int(0, x1 - x0 + 1 - w), oy = y0 + r.int(0, y1 - y0 + 1 - h);
      building(g, r, ox, oy, w, h, { wall: r.chance(0.35) ? 'B' : wall, decay, vines, rubble });
    }
  // cars, rubble, plants
  scatter(g, r, 'c', cars, (t) => t === '_');
  scatter(g, r, 'r', rubble, (t) => t === ground || t === '_');
  if (overgrowth) {
    const n = noise(r.int(1, 1e9), 7);
    g.each((x, y, t) => {
      const v = n(x, y);
      if (v < overgrowth && ['.', '_', '-', ',', 'r'].includes(t)) g.set(x, y, r.chance(0.3) ? 'T' : r.chance(0.5) ? '"' : ';');
      else if (v < overgrowth + 0.15 && ['.', '_', '-'].includes(t) && r.chance(0.4)) g.set(x, y, ',');
    });
  }
  if (trees) scatter(g, r, 'T', trees, (t) => t === ground);
}

// ---------- the environments ----------
const GEN = {
  campo(g, r) {
    const n = noise(r.int(1, 1e9), 6);
    g.each((x, y) => { const v = n(x, y); g.set(x, y, v < 0.25 ? ';' : v > 0.75 ? '"' : ','); });
    scatter(g, r, 'T', 0.015, (t) => t !== '"');
    scatter(g, r, 't', 0.01);
    scatter(g, r, 'o', 0.006);
    wander(g, r, '.', { width: 2, horizontal: true, jitter: 0.25 });
    // old fence lines
    for (let i = 0; i < 3; i++) {
      const y = r.int(3, g.rows - 4), x0 = r.int(0, g.cols / 2), len = r.int(8, g.cols / 2);
      for (let x = x0; x < x0 + len; x++) if (r.chance(0.85)) g.set(x, y, 'f');
    }
    // a ruined farmhouse and a dead tractor
    const fx = r.int(4, g.cols - 14), fy = r.int(4, g.rows - 12);
    building(g, r, fx, fy, r.int(8, 11), r.int(6, 8), { wall: 'B', decay: 0.25, rubble: 0.1 });
    g.set(fx + r.int(-3, 12), fy + r.int(9, 11), 'm');
    // a pond
    blob(g, r, r.int(6, g.cols - 7), r.int(5, g.rows - 6), r.int(3, 5), r.int(2, 4), (x, y, d) => g.set(x, y, d < 0.6 ? 'w' : d < 0.85 ? '~' : 'j'));
  },

  cratera(g, r) {
    const n = noise(r.int(1, 1e9), 5);
    g.each((x, y) => g.set(x, y, n(x, y) < 0.5 ? 'a' : n(x, y) < 0.75 ? '.' : 's'));
    const cx = g.cols / 2 + r.int(-3, 3), cy = g.rows / 2 + r.int(-2, 2);
    const rx = g.cols * 0.36, ry = g.rows * 0.36;
    blob(g, r, cx, cy, rx * 1.12, ry * 1.12, (x, y, d) => {
      if (d > 0.9) g.set(x, y, r.chance(0.6) ? 'o' : 'r');
      else if (d > 0.55) g.set(x, y, r.chance(0.7) ? 's' : 'a');
      else if (d > 0.2) g.set(x, y, r.chance(0.8) ? 's' : 'o');
      else g.set(x, y, r.chance(0.15) ? 's' : 'R');
    });
    // twisted wrecks thrown out by the blast
    scatter(g, r, 'm', 0.004, (t) => t === 'a' || t === 's');
    scatter(g, r, 'c', 0.004, (t) => t === 'a');
    scatter(g, r, 't', 0.01, (t) => t === '.' || t === 'a');
    scatter(g, r, 'r', 0.03, (t) => t === 'a' || t === '.');
  },

  deserto(g, r) {
    const n = noise(r.int(1, 1e9), 8);
    g.each((x, y) => { const v = n(x, y); g.set(x, y, v < 0.35 ? 's' : v > 0.8 ? '.' : 'a'); });
    // a buried highway
    const p = wander(g, r, (x, y) => (r.chance(0.35) ? 'a' : '_'), { width: 3, horizontal: r.chance(0.5), jitter: 0.12 });
    for (const [x, y] of p) if (r.chance(0.03)) g.set(x, y, 'c');
    scatter(g, r, 't', 0.012, (t) => t === '.' || t === 'a');
    scatter(g, r, 'o', 0.012);
    scatter(g, r, 'r', 0.01);
    // a half-buried house
    building(g, r, r.int(3, g.cols - 12), r.int(3, g.rows - 10), r.int(7, 10), r.int(6, 8), { wall: '#', decay: 0.4, rubble: 0.3, furniture: 0.05 });
    // toxic dust puddles
    for (let i = 0; i < 3; i++) blob(g, r, r.int(3, g.cols - 4), r.int(3, g.rows - 4), r.int(1, 3), r.int(1, 2), (x, y) => g.set(x, y, 'R'));
  },

  fabricas(g, r) {
    g.t.fill('.');
    const n = noise(r.int(1, 1e9), 6);
    g.each((x, y) => { if (n(x, y) > 0.62) g.set(x, y, '_'); else if (n(x, y) < 0.18) g.set(x, y, ','); });
    // perimeter fence with gates
    for (let x = 1; x < g.cols - 1; x++) { if (r.chance(0.9)) g.set(x, 1, 'f'); if (r.chance(0.9)) g.set(x, g.rows - 2, 'f'); }
    for (let y = 1; y < g.rows - 1; y++) { if (r.chance(0.9)) g.set(1, y, 'f'); if (r.chance(0.9)) g.set(g.cols - 2, y, 'f'); }
    // halls
    const halls = [];
    for (let tries = 0; tries < 60 && halls.length < Math.round((g.cols * g.rows) / 380); tries++) {
      const w = r.int(10, 18), h = r.int(8, 13);
      const x = r.int(3, g.cols - w - 3), y = r.int(3, g.rows - h - 3);
      if (halls.some((o) => x < o.x + o.w + 3 && x + w + 3 > o.x && y < o.y + o.h + 3 && y + h + 3 > o.y)) continue;
      halls.push({ x, y, w, h });
      building(g, r, x, y, w, h, { wall: '#', floor: 'x', decay: 0.12, rubble: 0.04, furniture: 0, rooms: r.chance(0.5) });
      // machines in rows
      for (let yy = y + 2; yy < y + h - 2; yy += 3) for (let xx = x + 2; xx < x + w - 2; xx += r.int(2, 4)) if (g.get(xx, yy) === 'x' && r.chance(0.6)) g.set(xx, yy, 'm');
    }
    // pipes between halls
    for (let i = 0; i + 1 < halls.length; i++) {
      const a = halls[i], b = halls[i + 1];
      let x = a.x + (a.w >> 1), y = a.y + a.h;
      const tx = b.x + (b.w >> 1), ty = b.y - 1;
      while (y !== ty) { if (!'#Bx'.includes(g.get(x, y))) g.set(x, y, 'p'); y += Math.sign(ty - y); }
      while (x !== tx) { if (!'#Bx'.includes(g.get(x, y))) g.set(x, y, 'p'); x += Math.sign(tx - x); }
    }
    scatter(g, r, 'c', 0.006, (t) => t === '_');
    scatter(g, r, 'r', 0.03, (t) => t === '.' || t === '_');
    scatter(g, r, 'm', 0.004, (t) => t === '.');
    for (let i = 0; i < 4; i++) blob(g, r, r.int(3, g.cols - 4), r.int(3, g.rows - 4), r.int(1, 3), r.int(1, 2), (x, y) => { if ('._,'.includes(g.get(x, y))) g.set(x, y, 'R'); });
  },

  mata_densa(g, r) {
    const n = noise(r.int(1, 1e9), 5);
    const m = noise(r.int(1, 1e9), 2.5);
    g.each((x, y) => { const v = n(x, y) * 0.7 + m(x, y) * 0.3; g.set(x, y, v > 0.5 ? (r.chance(0.8) ? 'T' : '"') : v > 0.4 ? (r.chance(0.35) ? 'T' : '"') : v > 0.32 ? ',' : ';'); });
    scatter(g, r, 'k', 0.01, (t) => t === ';' || t === '"');
    scatter(g, r, 'o', 0.006);
    wander(g, r, (x, y, k) => (k === 0 ? '~' : r.chance(0.5) ? '~' : 'w'), { width: 2, horizontal: r.chance(0.5), jitter: 0.4 });
    wander(g, r, (x, y) => (g.get(x, y) === '~' || g.get(x, y) === 'w' ? 'k' : '.'), { width: 1, horizontal: true, jitter: 0.45 });
    // overgrown hunter's cabin
    building(g, r, r.int(3, g.cols - 10), r.int(3, g.rows - 9), r.int(6, 8), r.int(5, 7), { wall: 'h', floor: '=', decay: 0.15, vines: 0.4, rooms: false });
  },

  mata_morta(g, r) {
    const n = noise(r.int(1, 1e9), 5);
    g.each((x, y) => { const v = n(x, y); g.set(x, y, v > 0.45 ? (r.chance(0.6) ? 't' : '.') : v > 0.25 ? 'a' : '.'); });
    scatter(g, r, 'k', 0.025, (t) => t !== 't');
    scatter(g, r, 'o', 0.01);
    scatter(g, r, ',', 0.05, (t) => t === '.');
    wander(g, r, '.', { width: 1, horizontal: r.chance(0.5), jitter: 0.5 });
    for (let i = 0; i < 2; i++) blob(g, r, r.int(4, g.cols - 5), r.int(4, g.rows - 5), r.int(2, 4), r.int(2, 3), (x, y, d) => g.set(x, y, d < 0.6 ? 'R' : 's'));
    // a burnt-out car on an old track
    g.set(r.int(4, g.cols - 5), r.int(4, g.rows - 5), 'c');
  },

  matagal(g, r) {
    const n = noise(r.int(1, 1e9), 4);
    g.each((x, y) => { const v = n(x, y); g.set(x, y, v > 0.35 ? '"' : v > 0.22 ? ',' : '.'); });
    scatter(g, r, 'T', 0.02, (t) => t === '"');
    scatter(g, r, 't', 0.015);
    scatter(g, r, 'o', 0.008);
    // trampled trails
    wander(g, r, '.', { width: 1, horizontal: true, jitter: 0.5 });
    wander(g, r, '.', { width: 1, horizontal: false, jitter: 0.5 });
    // a rusted bus swallowed by brush
    const bx = r.int(4, g.cols - 8), by = r.int(4, g.rows - 4);
    for (let i = 0; i < 4; i++) g.set(bx + i, by, 'c');
  },

  pantano(g, r) {
    const n = noise(r.int(1, 1e9), 6), m = noise(r.int(1, 1e9), 3);
    g.each((x, y) => {
      const v = n(x, y) * 0.75 + m(x, y) * 0.25;
      g.set(x, y, v < 0.3 ? 'w' : v < 0.45 ? '~' : v < 0.6 ? '%' : v < 0.7 ? 'j' : ';');
    });
    scatter(g, r, 't', 0.03, (t) => t === '%' || t === ';');
    scatter(g, r, 'j', 0.05, (t) => t === '%' || t === '~');
    scatter(g, r, 'R', 0.006, (t) => t === '%');
    // a rotting boardwalk
    const p = wander(g, r, 'k', { width: 1, horizontal: true, jitter: 0.3 });
    for (const [x, y] of p) if (r.chance(0.1)) g.set(x, y, '~');
    // stilt house
    building(g, r, r.int(4, g.cols - 10), r.int(4, g.rows - 9), r.int(6, 8), r.int(5, 6), { wall: 'h', floor: 'k', decay: 0.2, rooms: false });
  },

  povoado(g, r) {
    const n = noise(r.int(1, 1e9), 6);
    g.each((x, y) => g.set(x, y, n(x, y) < 0.3 ? ',' : '.'));
    const cx = g.cols >> 1, cy = g.rows >> 1, rx = g.cols * 0.38, ry = g.rows * 0.38;
    // scrap palisade with two gates
    for (let a = 0; a < Math.PI * 2; a += 0.01) {
      const x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry);
      const gate = Math.abs(Math.cos(a)) > 0.985;
      if (!gate) g.set(x, y, 'f');
    }
    // huts and tents
    const placed = [];
    for (let tries = 0; tries < 200 && placed.length < Math.round((g.cols * g.rows) / 140); tries++) {
      const w = r.int(4, 7), h = r.int(4, 6);
      const x = Math.round(cx + (r() * 2 - 1) * (rx - w - 2)) - (w >> 1), y = Math.round(cy + (r() * 2 - 1) * (ry - h - 2)) - (h >> 1);
      if (Math.hypot((x + w / 2 - cx) / rx, (y + h / 2 - cy) / ry) > 0.8) continue;
      if (Math.hypot(x + w / 2 - cx, y + h / 2 - cy) < 5) continue;
      if (placed.some((o) => x < o.x + o.w + 1 && x + w + 1 > o.x && y < o.y + o.h + 1 && y + h + 1 > o.y)) continue;
      placed.push({ x, y, w, h });
      if (r.chance(0.3)) { g.set(x + 1, y + 1, 'D'); g.set(x + 2, y + 1, 'D'); }
      else building(g, r, x, y, w, h, { wall: 'h', floor: '=', decay: 0.05, rooms: false, furniture: 0.12 });
    }
    // fire pit in the square, gardens
    g.set(cx, cy, 'F');
    blob(g, r, cx, cy, 3, 2, (x, y) => { if (g.get(x, y) !== 'F') g.set(x, y, '.'); });
    for (let i = 0; i < 3; i++) {
      const x = r.int(3, g.cols - 8), y = r.int(3, g.rows - 6);
      for (let yy = y; yy < y + 3; yy++) for (let xx = x; xx < x + 5; xx++) if (g.get(xx, yy) === '.' || g.get(xx, yy) === ',') g.set(xx, yy, ';');
    }
    scatter(g, r, 'r', 0.01, (t) => t === '.');
    scatter(g, r, 'T', 0.01, (t) => t === ',');
  },

  ruinas_desabando(g, r) { city(g, r, { ground: '.', decay: 0.45, rubble: 0.12, cars: 0.05, overgrowth: 0.08 }); scatter(g, r, 'o', 0.01); },
  ruinas_deterioradas(g, r) { city(g, r, { ground: '.', decay: 0.2, rubble: 0.05, cars: 0.05, overgrowth: 0.15, lanes: true }); },
  ruinas_encobertas(g, r) { city(g, r, { ground: ';', decay: 0.2, vines: 0.45, rubble: 0.03, cars: 0.03, overgrowth: 0.42, trees: 0.04 }); },
  ruinas_intactas(g, r) { city(g, r, { ground: '.', decay: 0.02, rubble: 0.01, cars: 0.06, lanes: true }); scatter(g, r, ',', 0.03, (t) => t === '.'); },
};

// ---------- the five Special Zone Sectors (book chapter 15) ----------
// Laid out by hand from the book's descriptions, as one top-down map each.
// Multi-level places (silo, garage floors, ship decks) are drawn side by side.
// Labels are GM-only notes on the map; finds and hazards sit where the book puts them.
function ring(g, cx, cy, rad, wall, floor) {
  for (let y = cy - rad - 1; y <= cy + rad + 1; y++)
    for (let x = cx - rad - 1; x <= cx + rad + 1; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= rad - 0.5) { if (floor) g.set(x, y, floor); }
      else if (d <= rad + 0.5) g.set(x, y, wall);
    }
}
function box(g, x0, y0, w, h, wall, floor) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++) {
      const edge = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1;
      if (edge) g.set(x, y, wall);
      else if (floor) g.set(x, y, floor);
    }
}
const hline = (g, x0, x1, y, c) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) g.set(x, y, c); };
const vline = (g, x, y0, y1, c) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) g.set(x, y, c); };
const find = (kind, x, y, name, note) => ({ kind, x, y, ...(name ? { name } : {}), ...(note ? { note } : {}) });

const SPECIAL = {
  // a water purification plant on an island in a murky lake
  esp_estacao(g, r) {
    const n = noise(r.int(1, 1e9), 5);
    g.each((x, y) => g.set(x, y, n(x, y) < 0.35 ? '~' : 'w'));
    // west shore and pier
    for (let y = 0; y < g.rows; y++) for (let x = 0; x < 3 + Math.round(n(0, y) * 3); x++) g.set(x, y, x > 2 ? 'j' : r.chance(0.5) ? ',' : '%');
    blob(g, r, 34, 24, 22, 17, (x, y, d) => g.set(x, y, d > 0.9 ? (r.chance(0.5) ? 'j' : '%') : d > 0.8 ? '.' : r.chance(0.15) ? 'r' : r.chance(0.4) ? ',' : '.'));
    for (let x = 3; x < 14; x++) { g.set(x, 24, 'k'); g.set(x, 25, 'k'); }
    // the chimney with its ladder
    ring(g, 24, 17, 2, 'C', 'C');
    vline(g, 24, 20, 21, 'L');
    // control room
    building(g, r, 36, 9, 13, 9, { wall: '#', floor: '=', decay: 0.08, furniture: 0.08 });
    // purification tanks
    for (const [cx, cy] of [[20, 32], [28, 35], [36, 33]]) ring(g, cx, cy, 3, 'U', 'x');
    // open reservoirs of clean water
    box(g, 43, 23, 11, 9, '#', '~');
    box(g, 44, 34, 9, 6, '#', '~');
    hline(g, 23, 43, 29, 'p');
    vline(g, 40, 29, 34, 'p');
    hline(g, 40, 44, 34, 'p');
    // wells down to the tunnels
    g.set(32, 21, 'H'); g.set(38, 21, 'H'); g.set(30, 27, 'H');
    building(g, r, 16, 12, 5, 4, { wall: 'h', decay: 0.2, rooms: false });
    return {
      start: { x: 1, y: 24 },
      labels: [
        { x: 20, y: 13, text: 'A Chaminé (35 m, ninho no topo)' }, { x: 37, y: 8, text: 'Sala de Controle' },
        { x: 20, y: 39, text: 'Tanques' }, { x: 43, y: 22, text: 'Reservatórios' }, { x: 29, y: 20, text: 'Poços / túneis' },
        { x: 4, y: 22, text: 'Píer' },
      ],
      items: [
        find('artifact', 23, 17, 'Artefato', 'No ninho no topo da chaminé. Subir: Mover.'),
        find('scrap', 25, 17, 'Restos da primeira expedição', 'Equipamento útil no ninho.'),
        find('note', 24, 16, 'Corpo com diário', 'Restos no ninho: o diário fala de Éden.'),
        find('threat', 24, 18, 'Gavião do Lixo', 'Ninho no topo da chaminé.'),
        find('threat', 32, 21, 'Enxame de Vermes', 'No saguão dos poços.'),
        find('threat', 28, 31, 'Carniçais da Zona', 'Território deles: emboscam quem chega.'),
        find('grub', 45, 14, 'Rações', 'Dúzias de rações na sala de controle.'),
        find('water', 47, 27, 'Água limpa', 'Suprimento quase infinito nos reservatórios.'),
        find('water', 48, 36, 'Água limpa'),
        find('artifact', 41, 12, 'Artefato'),
      ],
    };
  },

  // a fortified skyscraper ark ruled by a "President"
  esp_outra_arca(g, r) {
    city(g, r, { ground: '.', decay: 0.4, rubble: 0.08, cars: 0.04, overgrowth: 0.06 });
    g.rect(11, 5, 47, 41, '.');
    scatter(g, r, ',', 0.12, (t, x, y) => x > 11 && x < 57 && y > 5 && y < 45);
    // wall of car wrecks and scrap, gate on the west
    for (let x = 11; x <= 57; x++) { g.set(x, 5, r.chance(0.5) ? 'c' : 'h'); g.set(x, 45, r.chance(0.5) ? 'c' : 'h'); }
    for (let y = 5; y <= 45; y++) { g.set(11, y, r.chance(0.5) ? 'c' : 'h'); g.set(57, y, r.chance(0.5) ? 'c' : 'h'); }
    for (let y = 23; y <= 26; y++) g.set(11, y, '.');
    g.set(11, 22, 'm'); g.set(11, 27, 'm');
    for (let y = 22; y <= 27; y++) for (let x = 0; x < 11; x++) g.set(x, y, '_');
    scatter(g, r, 'r', 0.25, (t, x, y) => x >= 5 && x <= 10 && y >= 19 && y <= 30);
    // the tower
    building(g, r, 30, 9, 20, 19, { wall: '#', floor: '=', decay: 0.06, furniture: 0.06 });
    g.set(31, 10, 'L'); g.set(48, 26, 'L');
    // garage with armored buses
    building(g, r, 15, 31, 13, 9, { wall: 'B', floor: '_', decay: 0.05, rooms: false, furniture: 0, rubble: 0 });
    for (const y of [33, 35, 37]) hline(g, 17, 20, y, 'c');
    // slaughterhouse, cages, generator wheel, gardens
    building(g, r, 33, 34, 9, 6, { wall: '#', floor: 'x', decay: 0.05, rooms: false, furniture: 0 });
    for (const [x, y] of [[46, 33], [50, 33], [46, 38], [50, 38]]) box(g, x, y, 4, 4, 'f', '.');
    g.set(23, 18, 'm'); g.set(24, 18, 'm'); g.set(23, 19, 'p');
    for (let y = 10; y < 16; y++) for (let x = 14; x < 22; x++) g.set(x, y, r.chance(0.8) ? ';' : '.');
    return {
      start: { x: 1, y: 24 },
      labels: [
        { x: 4, y: 20, text: 'Portão e holofote' }, { x: 30, y: 8, text: 'Arranha-céu (Suíte do Presidente no topo)' },
        { x: 32, y: 11, text: 'Elevador manual' }, { x: 40, y: 27, text: 'Sala dos artefatos (porão)' },
        { x: 15, y: 30, text: 'Garagem (ônibus blindados)' }, { x: 33, y: 33, text: 'Abatedouro' },
        { x: 46, y: 32, text: 'Jaulas dos "Doadores"' }, { x: 20, y: 17, text: 'Roda do gerador' }, { x: 14, y: 9, text: 'Hortas' },
      ],
      items: [
        find('artifact', 44, 25, 'Artefato', 'Coleção do porão: um que leva a Éden?'),
        find('artifact', 46, 24, 'Artefato'),
        find('scrap', 42, 25, 'Sucata da Velha Era'), find('scrap', 43, 23, 'Sucata da Velha Era'),
        find('grub', 36, 26, 'Carne seca', 'Estoque no porão (de onde vem?).'),
        find('water', 34, 21, 'Água limpa', 'Tubulação velha ainda traz água sem Podridão.'),
        find('threat', 12, 24, 'Guardas do portão', 'Atiram por cima das cabeças primeiro.'),
        find('note', 37, 36, 'O segredo da Arca', 'O que acontece no abatedouro.'),
        find('note', 40, 11, 'Suíte do Presidente', 'Cobertura: ninguém sobe sem convite.'),
      ],
    };
  },

  // a cult in an old missile silo under a field of brush
  esp_culto_nova(g, r) {
    const n = noise(r.int(1, 1e9), 4);
    g.each((x, y) => g.set(x, y, x < 30 ? (n(x, y) > 0.5 ? '"' : n(x, y) > 0.32 ? ',' : '.') : 'o'));
    scatter(g, r, 'T', 0.02, (t, x) => x < 28);
    for (let y = 0; y < g.rows; y++) { g.set(30, y, 's'); g.set(31, y, 's'); }
    // shacks and pigsties
    building(g, r, 5, 7, 7, 5, { wall: 'h', decay: 0.1, rooms: false, furniture: 0.1 });
    building(g, r, 5, 35, 7, 5, { wall: 'h', decay: 0.1, rooms: false, furniture: 0.1 });
    box(g, 15, 8, 9, 7, 'f', '%');
    box(g, 15, 33, 8, 6, 'f', '%');
    // the big metal hatch
    g.rect(22, 22, 3, 3, 'H');
    // underground: stairs, halls, the cult's base and the silo
    g.each((x, y, t) => { if (x > 31 && t === 'o' && r.chance(0.25)) g.set(x, y, 's'); });
    g.set(33, 23, 'L');
    box(g, 32, 21, 12, 5, '#', '=');
    ring(g, 46, 14, 8, '#', '=');
    ring(g, 46, 14, 3, '#', '=');
    g.set(46, 11, '='); g.set(43, 14, '=');
    scatter(g, r, 'e', 0.08, (t, x, y) => t === '=' && Math.hypot(x - 46, y - 14) > 4 && Math.hypot(x - 46, y - 14) < 7.5);
    vline(g, 40, 18, 21, '='); vline(g, 39, 18, 21, '#'); vline(g, 41, 18, 21, '#');
    ring(g, 52, 35, 7, 'U', 'x');
    g.rect(51, 34, 3, 3, 'm');
    hline(g, 43, 46, 23, '='); vline(g, 46, 23, 28, '=');
    for (let y = 23; y <= 28; y++) { if (g.get(45, y) !== '=') g.set(45, y, '#'); if (g.get(47, y) !== '=') g.set(47, y, '#'); }
    building(g, r, 34, 33, 8, 6, { wall: '#', floor: '=', decay: 0, rooms: false, furniture: 0.25 });
    hline(g, 38, 38, 26, '='); vline(g, 38, 26, 33, '=');
    return {
      start: { x: 1, y: 24 },
      labels: [
        { x: 15, y: 7, text: 'Chiqueiro (porcos)' }, { x: 19, y: 21, text: 'Escotilha de metal (10 m)' },
        { x: 40, y: 1, text: 'SUBSOLO' }, { x: 40, y: 4, text: 'Base do culto (templo)' },
        { x: 47, y: 26, text: 'Silo de mísseis' }, { x: 34, y: 32, text: 'Armários trancados' }, { x: 32, y: 20, text: 'Escada' },
      ],
      items: [
        find('artifact', 46, 13, 'Artefato', 'Coleção dos cultistas.'),
        find('artifact', 50, 10, 'Artefato'),
        find('scrap', 42, 9, 'Sucata da Velha Era'), find('scrap', 51, 17, 'Sucata da Velha Era'),
        find('grub', 36, 35, 'Grude enlatado', 'Para uma semana. A líder tem a chave.'),
        find('water', 39, 36, 'Água limpa', 'Bombonas e garrafas.'),
        find('note', 46, 15, 'Chave de lançamento', 'Com a líder do culto.'),
        find('threat', 52, 35, 'O míssil', 'Se lançado, atinge um setor a até 10 de distância.'),
        find('threat', 44, 12, 'Cultistas Nova', 'Mutantes psiônicos.'),
        find('threat', 18, 11, 'Porcos e o criador', 'Guarda a entrada na superfície.'),
      ],
    };
  },

  // a gang of vehicle-mad mutants in an open parking garage
  esp_helldrivers(g, r) {
    const n = noise(r.int(1, 1e9), 6);
    g.each((x, y) => g.set(x, y, n(x, y) < 0.35 ? 'a' : n(x, y) > 0.7 ? ',' : '.'));
    for (let x = 0; x < g.cols; x++) for (let y = 41; y <= 43; y++) g.set(x, y, y === 42 && x % 3 === 0 ? '-' : '_');
    // barbed wire around the territory, warning signs and carcasses
    for (let x = 6; x <= 58; x++) { if (r.chance(0.92)) g.set(x, 4, 'f'); if (r.chance(0.92)) g.set(x, 38, 'f'); }
    for (let y = 4; y <= 38; y++) { if (r.chance(0.92)) g.set(6, y, 'f'); if (r.chance(0.92)) g.set(58, y, 'f'); }
    for (let x = 30; x <= 33; x++) { g.set(x, 38, '_'); for (let y = 39; y < 41; y++) g.set(x, y, '_'); }
    scatter(g, r, 'r', 0.04, (t, x, y) => x > 6 && x < 58 && y > 4 && y < 38 && t !== 'f');
    // the garage: an open concrete block of many floors
    g.rect(24, 9, 21, 17, '_');
    box(g, 24, 9, 21, 17, '#');
    for (let y = 11; y < 25; y += 4) for (let x = 26; x < 44; x += 4) g.set(x, y, '#');
    for (let x = 30; x <= 34; x++) g.set(x, 25, '_');
    g.set(25, 10, 'L'); g.set(43, 24, 'L');
    for (let y = 12; y < 24; y += 4) for (let x = 27; x < 43; x += 2) if (r.chance(0.55) && g.get(x, y) === '_') g.set(x, y, 'c');
    // workshop, the leader's armored trailer, trailers and tents
    building(g, r, 47, 8, 9, 7, { wall: 'h', floor: 'x', decay: 0.05, rooms: false, furniture: 0.15 });
    box(g, 10, 8, 7, 4, 'U', 'x');
    for (const [x, y] of [[9, 16], [9, 21], [14, 26], [10, 31], [18, 16]]) box(g, x, y, 5, 3, 'h', '=');
    for (const [x, y] of [[16, 22], [20, 28], [12, 35], [22, 34], [50, 18]]) g.set(x, y, 'D');
    // fighting cage with fires, the camp fire and the well
    box(g, 46, 26, 7, 7, 'f', '.');
    for (const [x, y] of [[45, 25], [53, 25], [45, 33], [53, 33]]) g.set(x, y, 'F');
    g.set(20, 22, 'F');
    g.set(34, 29, 'H');
    for (let x = 12; x < 20; x++) for (let y = 29; y < 31; y++) if (r.chance(0.7)) g.set(x, y, 'c');
    return {
      start: { x: 1, y: 42 },
      labels: [
        { x: 24, y: 7, text: 'Estacionamento (8 andares abertos)' }, { x: 36, y: 10, text: 'Guarda no telhado' },
        { x: 47, y: 7, text: 'Oficina' }, { x: 8, y: 7, text: 'Trailer blindado da líder' }, { x: 46, y: 35, text: 'Arena de lutas' },
        { x: 12, y: 28, text: 'Carros dos Helldrivers' }, { x: 33, y: 30, text: 'Poço (água limpa)' }, { x: 8, y: 3, text: 'Arame farpado e placas de PARE' },
      ],
      items: [
        find('artifact', 13, 9, 'Artefato', 'No trailer da líder.'),
        find('artifact', 51, 11, 'Artefato', 'Na oficina.'),
        find('scrap', 49, 12, 'Peças de carro'), find('scrap', 28, 20, 'Sucata'), find('scrap', 12, 31, 'Sucata'),
        find('grub', 41, 11, 'Estoque de grude', 'No último andar do estacionamento.'),
        find('water', 34, 29, 'Água limpa', 'Poço atrás da garagem.'),
        find('bullets', 54, 10, 'Balas'),
        find('threat', 36, 11, 'Guarda no telhado', 'Vê quem se aproxima de longe.'),
        find('threat', 20, 23, 'Helldrivers', 'Cerca de 50 guerreiros e escravos acorrentados.'),
      ],
    };
  },

  // a stranded ship turned trading post on a bay
  esp_castelo(g, r) {
    const n = noise(r.int(1, 1e9), 5);
    g.each((x, y) => g.set(x, y, n(x, y) < 0.3 ? '~' : 'w'));
    for (let y = 0; y < g.rows; y++) {
      const edge = 7 + Math.round(n(1, y) * 4);
      for (let x = 0; x < edge; x++) g.set(x, y, x >= edge - 1 ? 'j' : x >= edge - 2 ? '%' : r.chance(0.3) ? ',' : '.');
    }
    for (let x = 0; x < g.cols; x++) for (let y = 44 + Math.round(n(x, 2) * 2); y < g.rows; y++) g.set(x, y, y === 44 ? 'j' : '.');
    // the hull, bow to the east
    for (let x = 18; x <= 60; x++) {
      const taper = x > 52 ? x - 52 : 0;
      const y0 = 13 + taper, y1 = 33 - taper;
      if (y0 > y1) break;
      for (let y = y0; y <= y1; y++) g.set(x, y, y === y0 || y === y1 || x === 18 ? 'U' : 'x');
      if (taper) { g.set(x, y0, 'U'); g.set(x, y1, 'U'); }
    }
    // inner bulkheads: market hold, quarters, bridge
    vline(g, 30, 14, 32, 'U'); g.set(30, 23, 'x'); g.set(30, 28, 'x');
    hline(g, 31, 52, 22, 'U'); g.set(36, 22, 'x'); g.set(46, 22, 'x');
    box(g, 38, 15, 9, 6, '#', '=');
    g.set(42, 20, '=');
    ring(g, 44, 26, 1, 'C', 'C');
    scatter(g, r, 'e', 0.12, (t, x, y) => t === 'x' && x > 18 && x < 30);
    scatter(g, r, 'e', 0.08, (t, x, y) => t === 'x' && x > 30 && y < 22);
    scatter(g, r, 'm', 0.04, (t, x, y) => t === 'x' && x > 46);
    scatter(g, r, 'j', 0.3, (t, x, y) => (t === 'w' || t === '~') && (g.get(x, y - 1) === 'U' || g.get(x, y + 1) === 'U'));
    // ramp from the shore into the vehicle deck
    for (let x = 9; x < 18; x++) for (let y = 23; y <= 25; y++) g.set(x, y, 'k');
    for (let y = 23; y <= 25; y++) g.set(18, y, 'x');
    // the steamboat and canoes
    box(g, 30, 37, 9, 4, 'U', 'k');
    g.set(36, 38, 'C');
    for (const [x, y] of [[12, 10], [12, 36], [14, 30]]) { g.set(x, y, 'k'); g.set(x + 1, y, 'k'); }
    return {
      start: { x: 1, y: 24 },
      labels: [
        { x: 9, y: 21, text: 'Rampa (deixe as armas)' }, { x: 19, y: 11, text: 'Mercado (convés de veículos)' },
        { x: 31, y: 11, text: 'Quartos dos Mecânicos' }, { x: 38, y: 14, text: 'Biblioteca / sala de aula' },
        { x: 47, y: 23, text: 'Armadilhas de lanças' }, { x: 29, y: 42, text: 'Barco a vapor' }, { x: 22, y: 35, text: 'Vigas submarinas' },
      ],
      items: [
        find('artifact', 41, 17, 'Artefato', 'Livros da Velha Era na biblioteca.'),
        find('scrap', 22, 16, 'Sucata do mercado'), find('scrap', 25, 30, 'Sucata do mercado'), find('scrap', 50, 27, 'Canos e chapas'),
        find('grub', 34, 16, 'Peixe seco', 'Os Mecânicos pescam.'),
        find('water', 52, 18, 'Água da chuva purificada'),
        find('bullets', 33, 19, 'Balas escondidas'),
        find('threat', 47, 25, 'Armadilha de lanças', 'Observar para achar. Mover para escapar.'),
        find('threat', 40, 29, 'Armadilha de lanças'),
        find('threat', 17, 24, 'Os Grandões', 'Guardas da rampa: pedem as armas.'),
        find('note', 23, 34, 'O casco está cedendo', 'A ferrugem vence; o navio pode afundar.'),
      ],
    };
  },
};
Object.assign(GEN, SPECIAL);

// what each find is likely hidden in
const HIDE = {
  artifact: ['=', 'x', 'e', 'r', 'm'],
  scrap: ['r', 'c', 'm', 'e', 'x', '=', 'p'],
  grub: ['=', 'e', ';', 'T', 'D', '"'],
  water: ['~', 'j', '=', 'c', 'e'],
  bullets: ['=', 'e', 'c', 'r'],
};
const FILLER = '.,;"a_-skx%=';

function place(g, r, kind, taken) {
  const pref = HIDE[kind] || FILLER;
  for (let i = 0; i < 400; i++) {
    const x = r.int(2, g.cols - 3), y = r.int(2, g.rows - 3);
    const t = g.get(x, y), k = `${x},${y}`;
    if (taken.has(k) || x < 5) continue; // keep the entry edge clear
    if (pref.includes(t) || (i > 250 && FILLER.includes(t))) { taken.add(k); return { x, y }; }
  }
  return null;
}

export function generateSector({ env, size = 'g', seed, name, artifacts, scrap, grub, water, rot, cols, rows } = {}) {
  if (!GEN[env]) env = 'ruinas_deterioradas';
  [cols, rows] = cols && rows ? [cols, rows] : SIZES[size] || SIZES.g;
  if (ENVIRONMENTS[env].special) [cols, rows] = SIZES.g; // hand-laid layouts
  seed = Number.isFinite(seed) && seed > 0 ? seed >>> 0 : Math.floor(Math.random() * 2 ** 31) + 1;
  const r = rng(seed);
  const g = new Grid(cols, rows, '.');
  const spec = GEN[env](g, r) || {};
  // entry edge on the west side: a clear stretch to start on
  let sy = r.int(Math.floor(rows / 3), Math.floor((rows * 2) / 3));
  if (spec.start) sy = spec.start.y;
  else for (let y = sy - 1; y <= sy + 2; y++) for (let x = 0; x < 3; x++) if (!'.,;_'.includes(g.get(x, y))) g.set(x, y, '.');

  const info = ENVIRONMENTS[env];
  const counts = {
    artifact: artifacts ?? (info.artifacts ? r.int(1, 2) : 0),
    scrap: scrap ?? r.int(4, 7),
    grub: grub ?? r.int(1, 3),
    water: water ?? r.int(1, 2),
    bullets: info.ruin ? r.int(0, 2) : 0,
  };
  const taken = new Set();
  const items = [];
  // special sectors place their own finds and hazards where the book puts them
  for (const it of spec.items || []) {
    taken.add(`${it.x},${it.y}`);
    items.push({ id: `${seed.toString(36)}${items.length}`, name: ITEM_KINDS[it.kind], found: false, auto: it.kind !== 'threat' && it.kind !== 'note', ...it });
  }
  if (spec.items) Object.assign(counts, { artifact: 0, bullets: 0, grub: 0, water: 0, scrap: r.int(3, 5) });
  for (const [kind, n] of Object.entries(counts))
    for (let i = 0; i < Math.min(30, n); i++) {
      const at = place(g, r, kind, taken);
      if (at) items.push({ id: `${seed.toString(36)}${items.length}`, kind, name: ITEM_KINDS[kind], ...at, found: false, auto: true });
    }

  return {
    id: '',
    name: name || info.name,
    env,
    cols,
    rows,
    seed,
    rot: rot ?? (r.chance(0.12) ? 0 : r.chance(0.85) ? 1 : 2),
    tiles: g.toString(),
    items,
    revealed: {},
    start: spec.start || { x: 1, y: sy },
    labels: spec.labels || [],
    autoReveal: true,
    sight: 4,
  };
}

// cells within `radius` of a token, as fog keys
export function sightCells(x, y, size, radius, cols, rows) {
  const out = [];
  const cx = x + size / 2, cy = y + size / 2;
  for (let yy = Math.floor(cy - radius - 1); yy <= cy + radius; yy++)
    for (let xx = Math.floor(cx - radius - 1); xx <= cx + radius; xx++)
      if (xx >= 0 && yy >= 0 && xx < cols && yy < rows && Math.hypot(xx + 0.5 - cx, yy + 0.5 - cy) <= radius + 0.25) out.push(`${xx},${yy}`);
  return out;
}

// hidden finds within one cell of a token (that the token sits on or touches)
export function findsNear(sector, tok) {
  return sector.items.filter((it) => !it.found && it.auto !== false && it.kind !== 'threat' && it.kind !== 'note' &&
    it.x >= tok.x - 1 && it.x <= tok.x + tok.size && it.y >= tok.y - 1 && it.y <= tok.y + tok.size);
}

// ---------- room state ----------
// room.sectors holds every sector; room.map.sectorId is the one on the table
// (null = the classic map with an uploaded background image).
export function ensureSectors(room) {
  room.sectors ||= {};
  if (room.map.sectorId === undefined) room.map.sectorId = null;
  return room;
}

export const activeSector = (room) => (room.map.sectorId && room.sectors?.[room.map.sectorId]) || null;

// a token belongs to the map on the table: player tokens follow the group,
// GM tokens (NPCs, threats) stay in the sector where they were placed
export const tokenOnMap = (room, tok) => !!tok.owner || (tok.sector ?? null) === (room.map.sectorId ?? null);

// What one player gets to see of the sector system.
export function sectorView(room, p) {
  const s = activeSector(room);
  const out = {};
  if (s) {
    const items = p.isGM ? s.items : s.items.filter((it) => it.found);
    out.sector = { id: s.id, name: s.name, env: s.env, tiles: s.tiles, rot: s.rot, autoReveal: s.autoReveal, sight: s.sight, items, start: p.isGM ? s.start : undefined, labels: p.isGM ? s.labels || [] : [] };
  }
  if (p.isGM)
    out.sectors = Object.values(room.sectors || {})
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map(({ id, name, env, cols, rows, seed, rot, items }) => ({ id, name, env, cols, rows, seed, rot, found: items.filter((i) => i.found).length, total: items.length }));
  return out;
}

// Socket handlers. ctx gives the server helpers this module needs.
export function registerSectorHandlers(on, { broadcast, addLog, uid, str, int, io, onFind }) {
  const clampTokens = (room) => {
    for (const t of Object.values(room.tokens)) {
      if (!tokenOnMap(room, t)) continue;
      t.x = Math.max(0, Math.min(room.map.cols - t.size, t.x));
      t.y = Math.max(0, Math.min(room.map.rows - t.size, t.y));
    }
  };

  // put the current fog away in its sector and bring the new sector's fog out
  function switchTo(room, id, { gather = true } = {}) {
    const cur = activeSector(room);
    if (cur) cur.revealed = room.map.revealed;
    else room.map.classic = { cols: room.map.cols, rows: room.map.rows, revealed: room.map.revealed };
    const next = id ? room.sectors[id] : null;
    room.map.sectorId = next ? next.id : null;
    if (next) {
      room.map.cols = next.cols;
      room.map.rows = next.rows;
      room.map.revealed = next.revealed || {};
      if (gather) {
        // the group arrives together at the sector's entry
        const pcs = Object.values(room.tokens).filter((t) => t.owner);
        pcs.forEach((t, i) => {
          t.x = Math.max(0, Math.min(next.cols - t.size, next.start.x + (i % 2)));
          t.y = Math.max(0, Math.min(next.rows - t.size, next.start.y + Math.floor(i / 2) - 1));
          explore(room, next, t, null);
        });
      }
      const c = room.campaign;
      if (c?.sector) { c.sector.name = next.name; c.sector.rot = next.rot; }
    } else {
      const cl = room.map.classic || { cols: 24, rows: 16, revealed: {} };
      room.map.cols = cl.cols;
      room.map.rows = cl.rows;
      room.map.revealed = cl.revealed || {};
    }
    clampTokens(room);
  }

  // reveal around a token and pick up anything hidden next to it
  function explore(room, s, tok, p) {
    if (s.autoReveal && tok.owner) for (const k of sightCells(tok.x, tok.y, tok.size, s.sight || 4, s.cols, s.rows)) room.map.revealed[k] = 1;
    if (!tok.owner) return;
    const finder = room.players[tok.owner];
    for (const it of findsNear(s, tok)) {
      it.found = true;
      it.foundBy = tok.owner;
      onFind?.(room, tok.owner, it); // may name the find after what it turned out to be
      addLog(room, { type: 'system', text: '🔎 {name} found: {item}.', args: { name: finder?.name || tok.label, item: it.name }, tr: ['item'] });
      io.to(room.code).emit('ping', { x: it.x + 0.5, y: it.y + 0.5, color: '#f2c14e', name: it.name });
    }
  }

  const getSector = (room, id) => room.sectors?.[id] || null;

  on('sector:generate', { gm: true }, (room, _p, o) => {
    ensureSectors(room);
    if (Object.keys(room.sectors).length >= 60) return { error: 'Too many sectors. Delete some first.' };
    const s = generateSector({
      env: str(o.env, 30),
      size: str(o.size, 3),
      seed: Number(o.seed) || undefined,
      name: str(o.name, 40) || undefined,
      artifacts: o.artifacts === undefined || o.artifacts === '' ? undefined : int(o.artifacts, 0, 10),
    });
    s.id = uid();
    s.order = Date.now();
    room.sectors[s.id] = s;
    if (o.open) switchTo(room, s.id);
    broadcast(room);
    return { ok: true, id: s.id };
  });

  // regenerate the terrain of an existing sector (new seed), keeping its name
  on('sector:reroll', { gm: true }, (room, _p, { id, seed }) => {
    const s = getSector(room, id);
    if (!s) return { error: 'No such sector.' };
    const n = generateSector({ env: s.env, cols: s.cols, rows: s.rows, seed: Number(seed) || undefined, name: s.name, rot: s.rot });
    Object.assign(s, { tiles: n.tiles, items: n.items, seed: n.seed, start: n.start, labels: n.labels, revealed: {} });
    if (room.map.sectorId === s.id) { room.map.revealed = {}; switchTo(room, s.id); }
    broadcast(room);
  });

  on('sector:switch', { gm: true }, (room, _p, { id, gather }) => {
    ensureSectors(room);
    if (id && !getSector(room, id)) return { error: 'No such sector.' };
    switchTo(room, id || null, { gather: gather !== false });
    const s = activeSector(room);
    addLog(room, s ? { type: 'system', text: '🗺 The group enters: {sector}.', args: { sector: s.name } } : { type: 'system', text: '🗺 Back to the free map.' });
    broadcast(room);
  });

  on('sector:update', { gm: true }, (room, _p, o) => {
    const s = getSector(room, o.id);
    if (!s) return { error: 'No such sector.' };
    if (o.name !== undefined) s.name = str(o.name, 40) || s.name;
    if (o.rot !== undefined) s.rot = int(o.rot, 0, 3);
    if (o.autoReveal !== undefined) s.autoReveal = !!o.autoReveal;
    if (o.sight !== undefined) s.sight = int(o.sight, 1, 12);
    if (o.start) s.start = { x: int(o.start.x, 0, s.cols - 1), y: int(o.start.y, 0, s.rows - 1) };
    if (room.map.sectorId === s.id && room.campaign?.sector) { room.campaign.sector.name = s.name; room.campaign.sector.rot = s.rot; }
    broadcast(room);
  });

  on('sector:delete', { gm: true }, (room, _p, { id }) => {
    if (!getSector(room, id)) return { error: 'No such sector.' };
    if (room.map.sectorId === id) switchTo(room, null, { gather: false });
    delete room.sectors[id];
    for (const [tid, t] of Object.entries(room.tokens)) if (!t.owner && t.sector === id) delete room.tokens[tid];
    broadcast(room);
  });

  on('sector:move', { gm: true }, (room, _p, { id, dir }) => {
    const list = Object.values(room.sectors || {}).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const i = list.findIndex((s) => s.id === id), j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i].order, list[j].order] = [list[j].order, list[i].order];
    if (list[i].order === list[j].order) list.forEach((s, k) => (s.order = k));
    broadcast(room);
  });

  // GM brush: paint tiles on the sector on the table
  on('sector:paint', { gm: true }, (room, _p, { cells, tile }) => {
    const s = activeSector(room);
    if (!s || !Array.isArray(cells) || typeof tile !== 'string' || tile.length !== 1 || !TILES.includes(tile)) return { error: 'Cannot paint that.' };
    const t = s.tiles.split('');
    for (const c of cells.slice(0, 5000)) {
      const x = int(c[0], 0, s.cols - 1), y = int(c[1], 0, s.rows - 1);
      t[y * s.cols + x] = tile;
    }
    s.tiles = t.join('');
    broadcast(room);
  });

  // hidden finds: add, change, remove (GM), or mark found/hidden
  on('sector:item', { gm: true }, (room, _p, o) => {
    const s = activeSector(room);
    if (!s) return { error: 'Open a sector first.' };
    if (o.op === 'add') {
      const kind = ITEM_KINDS[o.kind] ? o.kind : 'scrap';
      const it = { id: uid(8), kind, name: str(o.name, 60) || ITEM_KINDS[kind], x: int(o.x, 0, s.cols - 1), y: int(o.y, 0, s.rows - 1), found: false, auto: kind !== 'threat' && kind !== 'note', note: str(o.note, 300), key: str(o.key, 40) || undefined };
      if (s.items.length >= 300) return { error: 'Too many finds in this sector.' };
      s.items.push(it);
      broadcast(room);
      return { ok: true, id: it.id };
    }
    const it = s.items.find((x) => x.id === o.id);
    if (!it) return { error: 'No such find.' };
    if (o.op === 'remove') s.items = s.items.filter((x) => x !== it);
    else {
      if (o.name !== undefined) it.name = str(o.name, 60) || it.name;
      if (o.note !== undefined) it.note = str(o.note, 300);
      if (o.kind !== undefined && ITEM_KINDS[o.kind]) it.kind = o.kind;
      if (o.key !== undefined) it.key = str(o.key, 40) || undefined;
      if (o.x !== undefined) it.x = int(o.x, 0, s.cols - 1);
      if (o.y !== undefined) it.y = int(o.y, 0, s.rows - 1);
      if (o.auto !== undefined) it.auto = !!o.auto;
      if (o.found !== undefined) {
        const was = it.found;
        it.found = !!o.found;
        if (it.found && !was) {
          addLog(room, { type: 'system', text: '🔎 Found: {item}.', args: { item: it.name }, tr: ['item'] });
          io.to(room.code).emit('ping', { x: it.x + 0.5, y: it.y + 0.5, color: '#f2c14e', name: it.name });
        }
      }
    }
    broadcast(room);
  });

  return { explore, switchTo };
}
