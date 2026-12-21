import { installArc, signGarage } from './first-arc.js';
import { readFileSync, existsSync } from 'node:fs';
// Zone sectors: large pixel-art tile maps the GM switches between as the
// group moves through the Zone. Each sector keeps its own tiles, fog and
// hidden finds (artifacts, scrap, grub, water) that players uncover by
// walking their tokens next to them.
//
// Tiles are one character per cell, row by row. The client draws each
// character with its own original pixel-art tile (public/tiles.js).

import { arena } from './public/camp.js';
import { isCovil } from './public/saurian-height.js';
import { arkMap, residents, hatch } from './ark-map.js';
import { blankSheet } from './sheet.js';
import { LORE } from './zone-lore.js';
import { beamCells, handBeam } from './public/vehicles-data.js';
import { fits, blockedBy, vehicleTerrain, checkMove, sightObjects, sight, lineOfSight, openUp, reachable, effective, campGround, BLOCK, BREAKABLE } from './sector-rules.js';

// The sector environments of the Zone (names as in the Brazilian edition's
// "Criando a Zona" table). ruin/artifacts say what the environment usually has.
export const ENVIRONMENTS = {
  arca: { name: 'Arca do Povo', ruin: false, artifacts: false },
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
  esp_delta: { name: 'Centro de Comando Delta', ruin: true, artifacts: true, special: true },
  // Compêndio da Zona I (scripts/build-compendium.mjs): places with their own people
  cz_saurios: { name: 'Ilha da Mãe-Casco', ruin: true, artifacts: true, arc: 'compendio1' },
  cz_oraculo: { name: 'O Ovo de Prata', ruin: true, artifacts: true, arc: 'compendio1' },
  cz_semente: { name: 'A Horta Velha', ruin: true, artifacts: true, arc: 'compendio1' },
  cz_fazenda: { name: 'Fazenda Feliz', ruin: true, artifacts: true, arc: 'compendio1' },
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
export const TILES = '.,;"Ttk~w%jasor#Bv=_-cmpfhxReFDLHUCZXldubGPNIzAynEOgSWK';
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
function building(g, r, x0, y0, w, h, { wall = '#', floor = '=', decay = 0.1, vines = 0, furniture = 0.04, rubble = 0.05, rooms = true, shelves = 0 } = {}) {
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
        else if (r.chance(furniture)) g.set(x, y, r.chance(shelves) ? (r.chance(0.5) ? 'S' : 'g') : 'e');
      }
    }
}

// a few things lying about, each on cells `where` allows: [tile, chance] pairs
function sprinkle(g, r, list, where) {
  for (const [c, p] of list) scatter(g, r, c, p, where);
}

// a straight line of `c` across the map that leaves buildings standing
function rail(g, r, c = 'A', horizontal = r.chance(0.5)) {
  const keep = '#BvhWU=NIexmSgKCLH';
  const at = horizontal ? r.int(4, g.rows - 5) : r.int(6, g.cols - 5);
  wander(g, r, (x, y) => (keep.includes(g.get(x, y)) ? g.get(x, y) : c), { width: 1, horizontal, at, jitter: 0 });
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
  // cracked sidewalks along the roads, an old power pole now and then
  const road4 = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => '_-'.includes(g.get(x + dx, y + dy) || 'Q'));
  g.each((x, y, t) => {
    if (t !== ground || !road4(x, y) || r.chance(decay * 0.7)) return;
    g.set(x, y, (x * 7 + y * 3) % 11 === 0 && r.chance(0.6) ? 'E' : 'l');
  });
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
      building(g, r, ox, oy, w, h, { wall: r.chance(0.35) ? 'B' : r.chance(0.08) ? 'W' : wall, floor: r.pick(['=', '=', 'N', 'I']), decay, vines, rubble, shelves: 0.35 });
    }
  // cars, rubble, junk, plants
  scatter(g, r, 'c', cars, (t) => t === '_');
  scatter(g, r, 'r', rubble, (t) => t === ground || t === '_');
  scatter(g, r, 'P', 0.012, (t) => t === '_');
  scatter(g, r, 'G', 0.05 + decay * 0.3, (t) => t === 'l');
  sprinkle(g, r, [['y', 0.004], ['g', 0.003], ['b', 0.002 + decay * 0.006]], (t) => t === ground);
  if (overgrowth) {
    const n = noise(r.int(1, 1e9), 7);
    g.each((x, y, t) => {
      const v = n(x, y);
      if (v < overgrowth && ['.', '_', '-', ',', 'r', 'l', 'G', 'P'].includes(t)) g.set(x, y, r.chance(0.3) ? 'T' : r.chance(0.5) ? '"' : ';');
      else if (v < overgrowth + 0.15 && ['.', '_', '-'].includes(t) && r.chance(0.4)) g.set(x, y, ',');
    });
  }
  if (trees) scatter(g, r, 'T', trees, (t) => t === ground);
}

// ---------- the environments ----------
const GEN = {
  arca: arkMap,
  campo(g, r) {
    const n = noise(r.int(1, 1e9), 6);
    g.each((x, y) => { const v = n(x, y); g.set(x, y, v < 0.25 ? ';' : v > 0.75 ? '"' : ','); });
    scatter(g, r, 'T', 0.015, (t) => t !== '"');
    scatter(g, r, 't', 0.01);
    scatter(g, r, 'o', 0.006);
    // dry patches where the soil cracked open
    const d = noise(r.int(1, 1e9), 5);
    g.each((x, y, t) => { if (t === ',' && d(x, y) > 0.72) g.set(x, y, r.chance(0.8) ? 'd' : '.'); });
    sprinkle(g, r, [['u', 0.008], ['b', 0.002]], (t) => t === ';');
    const road = wander(g, r, '.', { width: 2, horizontal: true, jitter: 0.25 });
    // the old power line along the road
    for (const [x, y] of road) if (x % 9 === 4 && g.get(x, y - 1) !== '.' && r.chance(0.7)) g.set(x, y - 1, 'E');
    // old fence lines, overgrown with thorns
    for (let i = 0; i < 3; i++) {
      const y = r.int(3, g.rows - 4), x0 = r.int(0, g.cols / 2), len = r.int(8, g.cols / 2);
      for (let x = x0; x < x0 + len; x++) {
        if (r.chance(0.85)) g.set(x, y, 'f');
        if (r.chance(0.25) && g.get(x, y + 1) !== 'f') g.set(x, y + 1, 'z');
      }
    }
    // a ruined farmhouse, a dead tractor, a barn's leftovers
    const fx = r.int(4, g.cols - 14), fy = r.int(4, g.rows - 12);
    building(g, r, fx, fy, r.int(8, 11), r.int(6, 8), { wall: 'B', floor: 'N', decay: 0.25, rubble: 0.1 });
    g.set(fx + r.int(-3, 12), fy + r.int(9, 11), 'm');
    g.set(fx + r.int(-3, 12), fy + r.int(9, 11), 'y');
    g.set(fx + r.int(-3, 12), fy - r.int(2, 3), 'g');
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
    // glass fused by the blast, cracked earth, bones, holes into what lies under
    scatter(g, r, 'G', 0.06, (t) => t === 's');
    scatter(g, r, 'd', 0.25, (t) => t === '.');
    sprinkle(g, r, [['b', 0.005], ['y', 0.002]], (t) => t === 'a' || t === 'd');
    for (let i = 0; i < r.int(1, 3); i++) g.set(r.int(6, g.cols - 4), r.int(3, g.rows - 4), 'O');
  },

  deserto(g, r) {
    const n = noise(r.int(1, 1e9), 8);
    g.each((x, y) => { const v = n(x, y); g.set(x, y, v < 0.35 ? 's' : v > 0.8 ? (v > 0.88 ? '.' : 'd') : v > 0.7 && r.chance(0.3) ? 'd' : 'a'); });
    // a buried highway with the stumps of its power poles
    const p = wander(g, r, (x, y) => (r.chance(0.35) ? 'a' : '_'), { width: 3, horizontal: r.chance(0.5), jitter: 0.12 });
    for (const [x, y] of p) if (r.chance(0.03)) g.set(x, y, 'c');
    for (const [x, y] of p) if ((x + y) % 13 === 0 && r.chance(0.3)) g.set(x, y, r.chance(0.5) ? 'E' : 'P');
    sprinkle(g, r, [['b', 0.006], ['G', 0.004]], (t) => t === 'a' || t === 'd');
    for (let i = 0; i < r.int(0, 2); i++) g.set(r.int(6, g.cols - 4), r.int(3, g.rows - 4), 'O');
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
      const store = r.chance(0.3); // a warehouse: tiled floor, shelves and crates instead of machines
      const fl = store ? 'I' : 'x';
      building(g, r, x, y, w, h, { wall: '#', floor: fl, decay: 0.12, rubble: 0.04, furniture: 0, rooms: r.chance(0.5) });
      // machines (or shelves) in rows
      for (let yy = y + 2; yy < y + h - 2; yy += 3) for (let xx = x + 2; xx < x + w - 2; xx += r.int(2, 4)) if (g.get(xx, yy) === fl && r.chance(0.6)) g.set(xx, yy, store ? (r.chance(0.7) ? 'S' : 'g') : r.chance(0.85) ? 'm' : 'y');
      scatter(g, r, 'P', 0.03, (t, xx, yy) => t === 'x' && xx > x && xx < x + w && yy > y && yy < y + h);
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
    // a freight line, containers stacked in the yard, drums, oil and glass
    rail(g, r, 'A', true);
    for (let i = 0; i < r.int(2, 5); i++) {
      const horiz = r.chance(0.6), len = r.int(2, 4), x = r.int(4, g.cols - 8), y = r.int(4, g.rows - 6);
      const cells = Array.from({ length: len }, (_, k) => (horiz ? [x + k, y] : [x, y + k]));
      if (cells.every(([cx, cy]) => '._,'.includes(g.get(cx, cy)))) for (const [cx, cy] of cells) g.set(cx, cy, 'K');
    }
    sprinkle(g, r, [['y', 0.008], ['g', 0.004]], (t) => t === '.' || t === '_');
    scatter(g, r, 'P', 0.03, (t) => t === '_');
    scatter(g, r, 'G', 0.01, (t) => t === '.');
    for (let i = 0; i < 4; i++) blob(g, r, r.int(3, g.cols - 4), r.int(3, g.rows - 4), r.int(1, 3), r.int(1, 2), (x, y) => { if ('._,'.includes(g.get(x, y))) g.set(x, y, 'R'); });
  },

  mata_densa(g, r) {
    const n = noise(r.int(1, 1e9), 5);
    const m = noise(r.int(1, 1e9), 2.5);
    g.each((x, y) => { const v = n(x, y) * 0.7 + m(x, y) * 0.3; g.set(x, y, v > 0.5 ? (r.chance(0.8) ? 'T' : '"') : v > 0.4 ? (r.chance(0.35) ? 'T' : '"') : v > 0.32 ? ',' : ';'); });
    scatter(g, r, 'k', 0.01, (t) => t === ';' || t === '"');
    scatter(g, r, 'o', 0.006);
    sprinkle(g, r, [['u', 0.03], ['z', 0.025], ['b', 0.002]], (t) => t === ';' || t === ',');
    wander(g, r, (x, y, k) => (k === 0 ? '~' : r.chance(0.5) ? '~' : 'w'), { width: 2, horizontal: r.chance(0.5), jitter: 0.4 });
    wander(g, r, (x, y) => (g.get(x, y) === '~' || g.get(x, y) === 'w' ? 'k' : '.'), { width: 1, horizontal: true, jitter: 0.45 });
    // overgrown hunter's cabin
    building(g, r, r.int(3, g.cols - 10), r.int(3, g.rows - 9), r.int(6, 8), r.int(5, 7), { wall: r.chance(0.5) ? 'W' : 'h', floor: 'N', decay: 0.15, vines: 0.4, rooms: false });
  },

  mata_morta(g, r) {
    const n = noise(r.int(1, 1e9), 5);
    g.each((x, y) => { const v = n(x, y); g.set(x, y, v > 0.45 ? (r.chance(0.6) ? 't' : '.') : v > 0.25 ? 'a' : '.'); });
    scatter(g, r, 'k', 0.025, (t) => t !== 't');
    scatter(g, r, 'o', 0.01);
    scatter(g, r, ',', 0.05, (t) => t === '.');
    const d = noise(r.int(1, 1e9), 4);
    g.each((x, y, t) => { if (t === '.' && d(x, y) > 0.68) g.set(x, y, 'd'); });
    sprinkle(g, r, [['b', 0.006], ['u', 0.01], ['z', 0.025]], (t) => t === '.' || t === 'a' || t === 'd');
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
    scatter(g, r, 'z', 0.06, (t) => t === '"');
    sprinkle(g, r, [['b', 0.003], ['u', 0.004], ['y', 0.002]], (t) => t === '.' || t === ',');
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
    scatter(g, r, 'u', 0.04, (t) => t === '%' || t === ';');
    sprinkle(g, r, [['b', 0.003], ['y', 0.003]], (t) => t === '%');
    // a rotting boardwalk
    const p = wander(g, r, 'k', { width: 1, horizontal: true, jitter: 0.3 });
    for (const [x, y] of p) if (r.chance(0.1)) g.set(x, y, '~');
    // stilt house
    building(g, r, r.int(4, g.cols - 10), r.int(4, g.rows - 9), r.int(6, 8), r.int(5, 6), { wall: r.chance(0.5) ? 'W' : 'h', floor: 'k', decay: 0.2, rooms: false });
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
      else building(g, r, x, y, w, h, { wall: r.chance(0.5) ? 'W' : 'h', floor: r.chance(0.5) ? 'N' : '=', decay: 0.05, rooms: false, furniture: 0.12, shelves: 0.25 });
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
    // stores in the open, and sandbags beside both gates
    sprinkle(g, r, [['y', 0.006], ['g', 0.005]], (t, x, y) => t === '.' && Math.hypot((x - cx) / rx, (y - cy) / ry) < 0.85);
    for (const side of [-1, 1]) {
      const gx = Math.round(cx + side * rx);
      for (const dy of [-3, -2, 2, 3]) if (g.get(gx + side * 2, cy + dy) !== 'f') g.set(gx + side * 2, cy + dy, 'n');
    }
  },

  ruinas_desabando(g, r) {
    city(g, r, { ground: '.', decay: 0.45, rubble: 0.12, cars: 0.05, overgrowth: 0.08 });
    scatter(g, r, 'o', 0.01);
    // the street caved in here and there; someone held a crossing with sandbags
    for (let i = 0; i < r.int(2, 4); i++) { const x = r.int(6, g.cols - 4), y = r.int(3, g.rows - 4); if ('_-r.'.includes(g.get(x, y))) g.set(x, y, 'O'); }
    const bx = r.int(8, g.cols - 10), by = r.int(4, g.rows - 6);
    for (let k = 0; k < 6; k++) if (k !== 2 && '_-.lr'.includes(g.get(bx + k, by))) g.set(bx + k, by, 'n');
  },
  ruinas_deterioradas(g, r) { city(g, r, { ground: '.', decay: 0.2, rubble: 0.05, cars: 0.05, overgrowth: 0.15, lanes: true }); if (r.chance(0.5)) rail(g, r); },
  ruinas_encobertas(g, r) {
    city(g, r, { ground: ';', decay: 0.2, vines: 0.45, rubble: 0.03, cars: 0.03, overgrowth: 0.42, trees: 0.04 });
    sprinkle(g, r, [['u', 0.025], ['z', 0.02]], (t) => t === ';' || t === '"');
  },
  ruinas_intactas(g, r) { city(g, r, { ground: '.', decay: 0.02, rubble: 0.01, cars: 0.06, lanes: true }); scatter(g, r, ',', 0.03, (t) => t === '.'); rail(g, r); },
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
    const wells = [[32, 21], [38, 21], [30, 27]];
    for (const [x, y] of wells) g.set(x, y, 'H');
    g.set(32, 22, 'L'); g.set(38, 22, 'L'); g.set(30, 28, 'L');
    building(g, r, 16, 12, 5, 4, { wall: 'h', decay: 0.2, rooms: false });

    // the top of the chimney: a platform and the nest, 35 m up
    const top = new Grid(g.cols, g.rows, 'Z');
    ring(top, 24, 17, 3, 'C', 'k');
    top.set(24, 20, 'L');
    for (const [x, y] of [[22, 16], [25, 15], [26, 18], [23, 18]]) top.set(x, y, 'r');
    // tunnels and reservoirs under the island
    const under = new Grid(g.cols, g.rows, 'X');
    const tunnel = (x0, y0, x1, y1) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let k = -1; k <= 1; k++) under.set(x, y0 + k, k ? '#' : '='); for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let k = -1; k <= 1; k++) under.set(x1 + k, y, k ? '#' : '='); };
    box(under, 28, 18, 13, 7, '#', '=');
    tunnel(30, 24, 30, 28);
    tunnel(40, 21, 47, 26);
    tunnel(30, 28, 22, 34);
    box(under, 43, 25, 13, 16, '#', '~');
    for (let y = 26; y < 40; y += 3) hline(under, 44, 54, y, '=');
    box(under, 18, 31, 9, 7, '#', 'x');
    under.set(21, 34, 'm'); under.set(23, 34, 'm');
    for (const [x, y] of [[32, 22], [38, 22], [30, 28]]) under.set(x, y, 'L');
    under.each((x, y, t) => { if (t === '=' && r.chance(0.05)) under.set(x, y, 'r'); });
    return {
      start: { x: 1, y: 24 },
      labels: [
        { x: 20, y: 13, text: 'A Chaminé (35 m)' }, { x: 37, y: 8, text: 'Sala de Controle' },
        { x: 20, y: 39, text: 'Tanques' }, { x: 43, y: 22, text: 'Reservatórios' }, { x: 29, y: 19, text: 'Poços (descem aos túneis)' },
        { x: 4, y: 22, text: 'Píer' },
      ],
      items: [
        find('threat', 28, 31, 'Carniçais da Zona', 'Território deles: emboscam quem chega.'),
        find('grub', 45, 14, 'Rações', 'Dúzias de rações na sala de controle.'),
        find('water', 47, 27, 'Água limpa', 'Suprimento quase infinito nos reservatórios.'),
        find('water', 48, 36, 'Água limpa'),
        find('artifact', 41, 12, 'Artefato'),
      ],
      floors: [
        {
          level: 1, name: 'Topo da chaminé', grid: top,
          labels: [{ x: 18, y: 11, text: 'Ninho do Gavião do Lixo' }],
          items: [
            find('artifact', 23, 16, 'Artefato', 'No ninho. Subir a chaminé: Mover.'),
            find('scrap', 25, 17, 'Restos da primeira expedição', 'Equipamento útil no ninho.'),
            find('note', 24, 18, 'Corpo com diário', 'O diário fala de Éden.'),
            find('threat', 24, 15, 'Gavião do Lixo', 'Volta ao ninho quando menos se espera.'),
          ],
        },
        {
          level: -1, name: 'Túneis e reservatórios', grid: under,
          labels: [{ x: 28, y: 16, text: 'Saguão dos poços' }, { x: 43, y: 23, text: 'Reservatórios subterrâneos' }, { x: 17, y: 29, text: 'Bombas de purificação' }],
          items: [
            find('threat', 34, 21, 'Enxame de Vermes', 'Acorda com barulho no saguão dos poços.'),
            find('water', 49, 30, 'Água limpa'),
            find('scrap', 22, 35, 'Peças das bombas'),
          ],
        },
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

    // the penthouse: the President's suite at the top of the tower
    const top = new Grid(g.cols, g.rows, 'Z');
    box(top, 30, 9, 20, 19, '#', '=');
    box(top, 30, 9, 11, 10, '#', '=');
    box(top, 40, 9, 10, 10, '#', '=');
    top.set(35, 18, '='); top.set(44, 18, '='); top.set(40, 13, '=');
    for (const [x, y] of [[33, 11], [36, 12], [43, 11], [46, 15], [34, 22], [45, 23]]) top.set(x, y, 'e');
    top.set(31, 10, 'L');
    for (const [x, y] of [[30, 20], [30, 21], [49, 12], [38, 27]]) top.set(x, y, 'r');
    // the basement under the tower
    const cellar = new Grid(g.cols, g.rows, 'X');
    box(cellar, 30, 9, 20, 19, '#', '=');
    vline(cellar, 40, 9, 27, '#'); cellar.set(40, 15, '='); cellar.set(40, 22, '=');
    hline(cellar, 30, 40, 18, '#'); cellar.set(35, 18, '=');
    for (const [x, y] of [[42, 21], [44, 20], [46, 23], [43, 24], [32, 12], [34, 13]]) cellar.set(x, y, 'e');
    hline(cellar, 31, 39, 23, 'p');
    cellar.set(48, 26, 'L');
    return {
      start: { x: 1, y: 24 },
      labels: [
        { x: 4, y: 20, text: 'Portão e holofote' }, { x: 30, y: 8, text: 'Arranha-céu' },
        { x: 32, y: 11, text: 'Elevador manual (sobe)' }, { x: 43, y: 27, text: 'Escada (porão)' },
        { x: 15, y: 30, text: 'Garagem (ônibus blindados)' }, { x: 33, y: 33, text: 'Abatedouro' },
        { x: 46, y: 32, text: 'Jaulas dos "Doadores"' }, { x: 20, y: 17, text: 'Roda do gerador' }, { x: 14, y: 9, text: 'Hortas' },
      ],
      items: [
        find('threat', 12, 24, 'Guardas do portão', 'Atiram por cima das cabeças primeiro.'),
        find('note', 37, 36, 'O segredo da Arca', 'O que acontece no abatedouro.'),
        find('scrap', 20, 35, 'Peças dos ônibus'),
      ],
      floors: [
        {
          level: 1, name: 'Cobertura', grid: top,
          labels: [{ x: 30, y: 7, text: 'Suíte do Presidente' }],
          items: [find('threat', 45, 13, 'O Presidente', 'Ninguém sobe sem ser convidado.'), find('artifact', 47, 11, 'Artefato')],
        },
        {
          level: -1, name: 'Porão', grid: cellar,
          labels: [{ x: 41, y: 7, text: 'Sala dos artefatos' }, { x: 30, y: 7, text: 'Despensa' }, { x: 30, y: 28, text: 'Tubulação de água limpa' }],
          items: [
            find('artifact', 44, 22, 'Artefato', 'Um deles pode levar a Éden.'),
            find('artifact', 46, 20, 'Artefato'),
            find('scrap', 42, 23, 'Sucata da Velha Era'), find('scrap', 45, 25, 'Sucata da Velha Era'),
            find('grub', 33, 12, 'Carne seca', 'Estoque da Arca (de onde vem?).'),
            find('water', 34, 23, 'Água limpa', 'Tubulação velha ainda traz água sem Podridão.'),
          ],
        },
      ],
    };
  },

  // a cult in an old missile silo under a field of brush
  esp_culto_nova(g, r) {
    const n = noise(r.int(1, 1e9), 4);
    g.each((x, y) => g.set(x, y, n(x, y) > 0.5 ? '"' : n(x, y) > 0.32 ? ',' : '.'));
    scatter(g, r, 'T', 0.02);
    // shacks and pigsties
    building(g, r, 5, 7, 7, 5, { wall: 'h', decay: 0.1, rooms: false, furniture: 0.1 });
    building(g, r, 5, 35, 7, 5, { wall: 'h', decay: 0.1, rooms: false, furniture: 0.1 });
    box(g, 15, 8, 9, 7, 'f', '%');
    box(g, 15, 33, 8, 6, 'f', '%');
    // the big metal hatch, and the silo's lid out in the brush
    g.rect(22, 22, 3, 3, 'H');
    g.set(23, 23, 'L');
    ring(g, 52, 35, 4, 'U', 'H');

    // underground: the shaft, the cult's base and the missile silo
    const u = new Grid(g.cols, g.rows, 'X');
    box(u, 21, 21, 5, 5, '#', '=');
    u.set(23, 23, 'L');
    for (let x = 25; x <= 33; x++) { u.set(x, 22, '#'); u.set(x, 23, '='); u.set(x, 24, '#'); }
    box(u, 32, 21, 12, 5, '#', '=');
    u.set(32, 23, '=');
    ring(u, 46, 14, 8, '#', '=');
    ring(u, 46, 14, 3, '#', '=');
    u.set(46, 11, '='); u.set(43, 14, '=');
    scatter(u, r, 'e', 0.08, (t, x, y) => t === '=' && Math.hypot(x - 46, y - 14) > 4 && Math.hypot(x - 46, y - 14) < 7.5);
    vline(u, 40, 18, 21, '='); vline(u, 39, 18, 21, '#'); vline(u, 41, 18, 21, '#');
    ring(u, 52, 35, 7, 'U', 'x');
    u.rect(51, 34, 3, 3, 'm');
    hline(u, 43, 46, 23, '='); for (let y = 23; y <= 31 && u.get(46, y) !== 'x'; y++) u.set(46, y, '='); // down to the silo hatch
    for (let y = 23; y <= 31; y++) for (const x of [45, 47]) if (u.get(x, y) === 'X') u.set(x, y, '#');
    building(u, r, 34, 33, 8, 6, { wall: '#', floor: '=', decay: 0, rooms: false, furniture: 0.25 });
    hline(u, 38, 38, 26, '='); vline(u, 38, 26, 33, '=');
    return {
      start: { x: 1, y: 24 },
      groundName: 'Superfície',
      labels: [
        { x: 15, y: 7, text: 'Chiqueiro (porcos)' }, { x: 19, y: 20, text: 'Escotilha de metal (desce 10 m)' },
        { x: 47, y: 29, text: 'Tampa do silo' }, { x: 4, y: 6, text: 'Barracos' },
      ],
      items: [
        find('threat', 18, 11, 'Porcos e o criador', 'Guarda a entrada na superfície.'),
        find('grub', 8, 9, 'Ração dos porcos'),
      ],
      floors: [
        {
          level: -1, name: 'Subsolo (base e silo)', grid: u,
          labels: [
            { x: 40, y: 4, text: 'Base do culto (templo)' }, { x: 47, y: 26, text: 'Silo de mísseis' },
            { x: 34, y: 32, text: 'Armários trancados' }, { x: 19, y: 19, text: 'Poço da escotilha' },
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
          ],
        },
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
    const garage = (G, cars) => {
      G.rect(24, 9, 21, 17, '_');
      box(G, 24, 9, 21, 17, '#');
      for (let y = 11; y < 25; y += 4) for (let x = 26; x < 44; x += 4) G.set(x, y, '#');
      for (let y = 12; y < 24; y += 4) for (let x = 27; x < 43; x += 2) if (r.chance(cars) && G.get(x, y) === '_') G.set(x, y, 'c');
      G.set(25, 10, 'L'); G.set(43, 24, 'L');
    };
    garage(g, 0.55);
    for (let x = 30; x <= 34; x++) g.set(x, 25, '_');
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

    // a middle floor full of loot and slaves, and the roof
    const mid = new Grid(g.cols, g.rows, 'Z');
    garage(mid, 0.3);
    for (const [x, y] of [[29, 14], [35, 18], [39, 21]]) box(mid, x - 1, y - 1, 3, 3, 'f', '=');
    const roof = new Grid(g.cols, g.rows, 'Z');
    roof.rect(24, 9, 21, 17, '_');
    box(roof, 24, 9, 21, 17, '#');
    roof.set(25, 10, 'L'); roof.set(43, 24, 'L');
    box(roof, 34, 10, 4, 3, 'h', '=');
    for (const [x, y] of [[40, 11], [41, 11], [40, 12], [41, 12]]) roof.set(x, y, 'e');
    roof.set(30, 20, 'c'); roof.set(31, 20, 'c');
    return {
      start: { x: 1, y: 42 },
      labels: [
        { x: 24, y: 7, text: 'Estacionamento (8 andares abertos)' },
        { x: 47, y: 7, text: 'Oficina' }, { x: 8, y: 7, text: 'Trailer blindado da líder' }, { x: 46, y: 35, text: 'Arena de lutas' },
        { x: 12, y: 28, text: 'Carros dos Helldrivers' }, { x: 33, y: 30, text: 'Poço (água limpa)' }, { x: 8, y: 3, text: 'Arame farpado e placas de PARE' },
      ],
      items: [
        find('artifact', 13, 9, 'Artefato', 'No trailer da líder.'),
        find('artifact', 51, 11, 'Artefato', 'Na oficina.'),
        find('scrap', 49, 12, 'Peças de carro'), find('scrap', 28, 20, 'Sucata'), find('scrap', 12, 31, 'Sucata'),
        find('water', 34, 29, 'Água limpa', 'Poço atrás da garagem.'),
        find('bullets', 54, 10, 'Balas'),
        find('threat', 20, 23, 'Helldrivers', 'Cerca de 50 guerreiros e escravos acorrentados.'),
      ],
      floors: [
        {
          level: 4, name: 'Andares do meio (escravos)', grid: mid,
          labels: [{ x: 24, y: 7, text: 'Espólio e escravos acorrentados' }],
          items: [find('scrap', 33, 16, 'Espólio de saques'), find('note', 35, 18, 'Escravos', 'Alguns podem ser gente da Arca dos PJs.')],
        },
        {
          level: 8, name: 'Telhado (8º andar)', grid: roof,
          labels: [{ x: 32, y: 7, text: 'Guarita no telhado' }, { x: 38, y: 13, text: 'Estoque de grude' }],
          items: [
            find('threat', 35, 11, 'Guarda no telhado', 'Vê quem se aproxima de longe.'),
            find('grub', 40, 12, 'Estoque de grude', 'O suficiente para alguns dias.'),
          ],
        },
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
    const hull = (G, fill) => {
      for (let x = 18; x <= 60; x++) {
        const taper = x > 52 ? x - 52 : 0;
        const y0 = 13 + taper, y1 = 33 - taper;
        if (y0 > y1) break;
        for (let y = y0; y <= y1; y++) G.set(x, y, y === y0 || y === y1 || x === 18 ? 'U' : fill);
      }
    };
    // vehicle deck: the market
    hull(g, 'x');
    vline(g, 30, 14, 32, 'U'); g.set(30, 23, 'x'); g.set(30, 28, 'x');
    scatter(g, r, 'e', 0.12, (t, x) => t === 'x' && x > 18 && x < 30);
    scatter(g, r, 'c', 0.04, (t, x) => t === 'x' && x > 30);
    scatter(g, r, 'm', 0.03, (t, x) => t === 'x' && x > 46);
    scatter(g, r, 'j', 0.3, (t, x, y) => (t === 'w' || t === '~') && (g.get(x, y - 1) === 'U' || g.get(x, y + 1) === 'U'));
    g.set(28, 20, 'L'); g.set(50, 24, 'L');
    // ramp from the shore into the vehicle deck
    for (let x = 9; x < 18; x++) for (let y = 23; y <= 25; y++) g.set(x, y, 'k');
    for (let y = 23; y <= 25; y++) g.set(18, y, 'x');
    // the steamboat and canoes
    box(g, 30, 37, 9, 4, 'U', 'k');
    g.set(36, 38, 'C');
    for (const [x, y] of [[12, 10], [12, 36], [14, 30]]) { g.set(x, y, 'k'); g.set(x + 1, y, 'k'); }

    // upper deck: quarters, library, bridge, spear traps
    const up = new Grid(g.cols, g.rows, 'Z');
    hull(up, '=');
    vline(up, 30, 14, 32, 'U'); up.set(30, 18, '='); up.set(30, 27, '=');
    hline(up, 19, 29, 23, 'U'); up.set(24, 23, '=');
    hline(up, 31, 52, 22, 'U'); up.set(36, 22, '='); up.set(46, 22, '=');
    for (let x = 20; x < 30; x += 3) { up.set(x, 15, 'e'); up.set(x, 31, 'e'); }
    box(up, 38, 15, 9, 6, '#', '=');
    up.set(42, 20, '=');
    for (const [x, y] of [[40, 16], [44, 16], [40, 18], [44, 18]]) up.set(x, y, 'e');
    ring(up, 44, 27, 1, 'C', 'C');
    for (const [x, y] of [[52, 16], [54, 18], [52, 29]]) up.set(x, y, 'm');
    up.set(28, 20, 'L'); up.set(50, 24, 'L');
    return {
      start: { x: 1, y: 24 },
      groundName: 'Convés de veículos',
      labels: [
        { x: 9, y: 21, text: 'Rampa (deixe as armas)' }, { x: 19, y: 11, text: 'Mercado' },
        { x: 31, y: 11, text: 'Garagem e oficina' }, { x: 29, y: 42, text: 'Barco a vapor' }, { x: 22, y: 35, text: 'Vigas submarinas' },
      ],
      items: [
        find('scrap', 22, 16, 'Sucata do mercado'), find('scrap', 25, 30, 'Sucata do mercado'), find('scrap', 50, 27, 'Canos e chapas'),
        find('threat', 17, 24, 'Os Grandões', 'Guardas da rampa: pedem as armas.'),
        find('note', 23, 34, 'O casco está cedendo', 'A ferrugem vence; o navio pode afundar.'),
      ],
      floors: [
        {
          level: 1, name: 'Convés superior', grid: up,
          labels: [
            { x: 19, y: 11, text: 'Quartos dos Mecânicos' }, { x: 38, y: 13, text: 'Biblioteca / sala de aula' },
            { x: 47, y: 23, text: 'Armadilhas de lanças' }, { x: 51, y: 14, text: 'Coletores de chuva' },
          ],
          items: [
            find('artifact', 41, 17, 'Artefato', 'Livros da Velha Era na biblioteca.'),
            find('grub', 22, 16, 'Peixe seco', 'Os Mecânicos pescam.'),
            find('water', 53, 18, 'Água da chuva purificada'),
            find('bullets', 25, 30, 'Balas escondidas'),
            find('threat', 47, 25, 'Armadilha de lanças', 'Observar para achar. Mover para escapar.'),
            find('threat', 40, 29, 'Armadilha de lanças'),
          ],
        },
      ],
    };
  },
};
// the Éden's gate in a cliff, and the two circles underground (the static
// 192x144 map in maps/esp_delta.json is the one used in play)
GEN.esp_delta = (g, r) => {
  g.each((x, y) => g.set(x, y, y < 8 ? 'X' : r.chance(0.2) ? ';' : ','));
  box(g, 26, 6, 12, 4, '#', 'x'); g.rect(29, 9, 6, 1, 'm'); g.set(32, 11, 'L');
  for (let y = 12; y < 48; y++) for (let x = 30; x < 34; x++) g.set(x, y, '_');
  building(g, r, 40, 10, 6, 5, { wall: '#', decay: 0, rooms: false, furniture: 0.2 });
  const u = new Grid(g.cols, g.rows, 'X');
  box(u, 29, 9, 7, 5, '#', 'x'); u.set(32, 11, 'L');
  for (let x = 34; x < 52; x++) { u.set(x, 10, '#'); u.set(x, 11, '_'); u.set(x, 12, '#'); }
  box(u, 50, 6, 12, 12, '#', '_'); u.set(55, 15, 'L');
  const v = new Grid(g.cols, g.rows, 'X');
  ring(v, 32, 26, 14, '#', 'x'); ring(v, 32, 26, 11, '#', 'X'); ring(v, 32, 26, 5, '#', 'O');
  for (let x = 38; x < 56; x++) v.set(x, 15, 'x');
  v.set(55, 15, 'L');
  return {
    start: { x: 32, y: 46 },
    groundName: 'Superfície',
    labels: [{ x: 26, y: 5, text: 'Portão do Éden' }, { x: 40, y: 9, text: 'Guarita' }, { x: 30, y: 30, text: 'Estrada dos carros' }, { x: 26, y: 12, text: 'Leitor de cartão e câmera' }],
    items: [find('threat', 34, 20, 'A câmera', 'O portão só abre com o cartão.'), find('scrap', 42, 12)],
    floors: [
      { level: -1, name: 'Túnel e garagem', grid: u, labels: [{ x: 50, y: 5, text: 'Garagem' }, { x: 36, y: 9, text: 'Túnel' }], items: [find('note', 54, 9, 'Planta na parede', 'Dois anéis e um poço no meio.')] },
      { level: -2, name: 'Círculos e silo', grid: v, labels: [{ x: 20, y: 12, text: 'Círculo Superior' }, { x: 30, y: 20, text: 'Silo do foguete' }], items: [find('threat', 20, 26, 'Ômegas', 'Mutantes de escamas cinza, com sonar.'), find('artifact', 44, 26)] },
    ],
  };
};
Object.assign(GEN, SPECIAL);

// what each find is likely hidden in
const HIDE = {
  artifact: ['=', 'x', 'e', 'r', 'm', 'N', 'I', 'b'],
  scrap: ['r', 'c', 'm', 'e', 'x', '=', 'p', 'G', 'P', 'A'],
  grub: ['=', 'e', ';', 'T', 'D', '"', 'u', 'N'],
  water: ['~', 'j', '=', 'c', 'e', 'I'],
  bullets: ['=', 'e', 'c', 'r', 'b', 'N'],
};
const FILLER = '.,;"a_-skx%=ldNI';

function place(g, r, kind, taken, ok = () => true) {
  const pref = HIDE[kind] || FILLER;
  for (let i = 0; i < 400; i++) {
    const x = r.int(2, g.cols - 3), y = r.int(2, g.rows - 3);
    const t = g.get(x, y), k = `${x},${y}`;
    if (taken.has(k) || x < 5 || !ok(x, y)) continue; // keep the entry edge clear
    if (pref.includes(t) || (i > 250 && FILLER.includes(t))) { taken.add(k); return { x, y }; }
  }
  return null;
}

// a place whose map is not built yet (scripts/build-world.mjs) is left out
const atlas = new Map(Object.keys(ENVIRONMENTS).map(env => new URL(`./maps/${env}.json`, import.meta.url)).filter(existsSync).map(u => [u.pathname.split('/').pop().slice(0, -5), JSON.parse(readFileSync(u, 'utf8'))]));
export function loadAtlasSector(env) {
  const template = atlas.get(env);
  return template ? structuredClone(template) : null;
}

export function generateSector({ env, size = 'g', seed, name, artifacts, scrap, grub, water, rot, cols, rows } = {}) {
  if (!GEN[env]) env = 'ruinas_deterioradas';
  [cols, rows] = cols && rows ? [cols, rows] : SIZES[size] || SIZES.g;
  if (env === 'arca') [cols, rows] = [128,96];
  if (ENVIRONMENTS[env].special) [cols, rows] = SIZES.g; // hand-laid layouts
  seed = Number.isFinite(seed) && seed > 0 ? seed >>> 0 : Math.floor(Math.random() * 2 ** 31) + 1;
  const r = rng(seed);
  const g = new Grid(cols, rows, '.');
  const spec = GEN[env](g, r) || {};
  // entry edge on the west side: a clear stretch to start on
  let sy = r.int(Math.floor(rows / 3), Math.floor((rows * 2) / 3));
  if (spec.start) sy = spec.start.y;
  else for (let y = sy - 1; y <= sy + 2; y++) for (let x = 0; x < 3; x++) if (!'.,;_'.includes(g.get(x, y))) g.set(x, y, '.');

  // every room gets a way in; random finds go only where a token can get next to them
  g.t = connect(g.toString(), cols, rows, [spec.start || { x: 1, y: sy }]).split('');
  const walk = reachable(g.toString(), cols, rows, spec.start || { x: 1, y: sy }, 0);
  const nearWalk = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (walk.has(`${x + dx},${y + dy}`)) return true; return false; };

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
  if (spec.items) Object.assign(counts, { artifact: 0, bullets: 0, grub: 0, water: 0, scrap: env === 'arca' ? 0 : r.int(3, 5) });
  for (const [kind, n] of Object.entries(counts))
    for (let i = 0; i < Math.min(30, n); i++) {
      const at = place(g, r, kind, taken, nearWalk);
      if (at) items.push({ id: `${seed.toString(36)}${items.length}`, kind, name: ITEM_KINDS[kind], ...at, found: false, auto: true });
    }

  // extra floors a special sector brings (upper floors, basements, decks)
  const mkItems = (list, tag) => (list || []).map((it, i) => ({ id: `${seed.toString(36)}${tag}${i}`, name: ITEM_KINDS[it.kind], found: false, auto: it.kind !== 'threat' && it.kind !== 'note', ...it }));
  const floors = [{ level: 0, name: spec.groundName || 'Térreo' }];
  for (const [i, f] of (spec.floors || []).entries())
    floors.push({ level: f.level, name: f.name, tiles: connect(f.grid.toString(), cols, rows, []), items: mkItems(f.items, `f${i}_`), labels: f.labels || [], revealed: {} });
  floors.sort((a, b) => b.level - a.level);

  return {
    id: '',
    name: name || info.name,
    env,
    cols,
    rows,
    seed,
    rot: env === 'arca' ? 0 : rot ?? (r.chance(0.12) ? 0 : r.chance(0.85) ? 1 : 2),
    tiles: g.toString(),
    camp: spec.camp,
    items,
    revealed: {},
    start: spec.start || { x: 1, y: sy },
    labels: spec.labels || [],
    autoReveal: true,
    sight: 5, // seen clearly
    glimpse: 10, // barely seen
    moveLimit: env === 'arca' ? 12 : 4, // squares per drag for players (0 = no limit)
    floors, // floors[floor] mirrors the live tiles/items/labels above; the others are stored here
    floor: floors.findIndex((f) => f.level === 0),
  };
}

// walls and fences block walking, so make sure every room has a way in:
// from the entry point on the ground, from the stairs and hatches on other floors
function connect(tiles, cols, rows, starts) {
  const all = [...starts];
  if (!starts.length) for (let k = 0; k < tiles.length; k++) if (tiles[k] === 'L' || tiles[k] === 'H') all.push({ x: k % cols, y: (k / cols) | 0 });
  return openUp(tiles, cols, rows, all);
}

// ---------- floors ----------
const BUILDING = new Set(['#', 'B', 'v', 'h', 'U', '=', 'x', 'e', 'L', 'C', 'W', 'N', 'I', 'S']);
const WALL = new Set(['#', 'B', 'v', 'h', 'U', 'C', 'W']);

export function ensureFloors(s) {
  if (!Array.isArray(s.floors) || !s.floors.length) s.floors = [{ level: 0, name: 'Térreo' }];
  if (!Number.isInteger(s.floor) || !s.floors[s.floor]) s.floor = 0;
  return s;
}

// the tiles of a floor, wherever they live right now
const floorTiles = (s, i) => (i === s.floor ? s.tiles : s.floors[i].tiles);

// put the live floor away and bring floor i out; `revealed` is the table's live fog
export function swapFloor(s, i, revealed) {
  ensureFloors(s);
  const cur = s.floors[s.floor];
  Object.assign(cur, { tiles: s.tiles, items: s.items, labels: s.labels || [], details:s.details || [], buildings:s.buildings || [], secrets:s.secrets || [], walls: s.walls || {}, revealed });
  const next = s.floors[i];
  s.floor = i;
  s.tiles = next.tiles;
  s.walls = next.walls || {};
  s.items = next.items || [];
  s.labels = next.labels || [];
  s.details = next.details || [];
  s.buildings = next.buildings || [];
  s.secrets = next.secrets || [];
  return next.revealed || {};
}

// buildings on the ground floor, as connected groups of cells
function buildingGroups(tiles, cols, rows) {
  const seen = new Uint8Array(cols * rows);
  const groups = [];
  for (let i = 0; i < tiles.length; i++) {
    if (seen[i] || !BUILDING.has(tiles[i])) continue;
    const cells = [];
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const k = stack.pop();
      cells.push(k);
      const x = k % cols, y = (k / cols) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, n = ny * cols + nx;
        if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[n] && BUILDING.has(tiles[n])) { seen[n] = 1; stack.push(n); }
      }
    }
    if (cells.length >= 16) groups.push(cells);
  }
  return groups;
}

// A new floor drawn over the ground floor's buildings: an upper storey
// (open air 'Z' around it, holes in the floor) or a basement (bedrock around).
export function generateFloor(s, dir, seed) {
  ensureFloors(s);
  const r = rng(seed || Math.floor(Math.random() * 2 ** 31) + 1);
  const g0i = s.floors.findIndex((f) => f.level === 0);
  const ground = floorTiles(s, g0i).split('');
  const { cols, rows } = s;
  const up = dir !== 'down';
  const levels = s.floors.map((f) => f.level);
  const level = up ? Math.max(0, ...levels) + 1 : Math.min(0, ...levels) - 1;
  const out = new Array(cols * rows).fill(up ? 'Z' : 'X'); // basements: solid bedrock around the rooms
  const groups = buildingGroups(ground.join(''), cols, rows);
  const items = [];
  const art = ENVIRONMENTS[s.env]?.artifacts;
  const kept = [];
  for (const cells of groups) {
    // upper floors get smaller as buildings rise: small ones stop
    if (up && level > 1 && cells.length < 60 + level * 25 && r.chance(0.6)) continue;
    kept.push(cells);
    const inner = [];
    for (const k of cells) {
      const t = ground[k];
      if (WALL.has(t)) out[k] = up && r.chance(0.08) ? 'r' : up ? t : '#';
      else {
        out[k] = r.chance(0.04) ? 'e' : r.chance(up ? 0.05 : 0.03) ? 'r' : up && r.chance(0.04) ? 'Z' : up ? '=' : r.chance(0.04) ? '~' : '=';
        inner.push(k);
      }
    }
    // a basement is dug as a whole rectangle under the building, even where the ruin above fell in
    if (!up) {
      const xs = cells.map((k) => k % cols), ys = cells.map((k) => (k / cols) | 0);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const k = y * cols + x;
          if (out[k] !== 'X') continue;
          if (x === x0 || x === x1 || y === y0 || y === y1) out[k] = '#';
          else { out[k] = '='; inner.push(k); }
        }
    }
    if (!inner.length) continue;
    // stairs at the same spot on this floor and on the ground
    const stair = inner.find((k) => ground[k] === 'L') ?? inner[Math.floor(r() * inner.length)];
    out[stair] = 'L';
    ground[stair] = 'L';
    const spots = inner.filter((k) => k !== stair && out[k] !== 'Z');
    const put = (kind) => {
      if (!spots.length) return;
      const k = spots.splice(Math.floor(r() * spots.length), 1)[0];
      items.push({ id: `${(seed >>> 0).toString(36)}L${level}_${items.length}`, kind, name: ITEM_KINDS[kind], x: k % cols, y: (k / cols) | 0, found: false, auto: true });
    };
    if (r.chance(0.55)) put('scrap');
    if (r.chance(0.15)) put('grub');
    if (r.chance(0.1)) put('water');
    if (art && r.chance(0.12)) put('artifact');
  }
  if (!kept.length) return { error: 'This sector has no buildings to stack a floor on.' };
  const groundStr = ground.join('');
  if (g0i === s.floor) s.tiles = groundStr; else s.floors[g0i].tiles = groundStr;
  const name = up ? `${level}º andar` : level === -1 ? 'Subsolo' : `Subsolo ${-level}`;
  s.floors.push({ level, name, tiles: connect(out.join(''), cols, rows, []), items, labels: [], revealed: {} });
  // keep floors ordered from the top down to the basements
  const live = s.floors[s.floor];
  s.floors.sort((a, b) => b.level - a.level);
  s.floor = s.floors.indexOf(live);
  return { ok: true, index: s.floors.findIndex((f) => f.level === level) };
}

// sight radii of a sector: [seen clearly, barely seen]; older sectors had only `sight`
export const radii = (s) => [s.sight || 5, s.glimpse ?? (s.sight || 4) * 2 + 2];
// squares a player may move per drag (0 = no limit); older sectors default to 4
export const moveLimit = (s) => s.moveLimit ?? 4;

// may this player put the token at (x, y)? The GM goes anywhere.
export function sectorMove(s, tok, x, y, isGM, tokens = [], step = false) {
  if (isGM) return { ok: true };
  const n = moveLimit(s);
  s = layer(s, tokLevel(s, tok)); // the floor the token stands on
  const terrain = vehicleTerrain(effective(s.tiles, s.cols, s.walls, campGround(s)), s.cols, tokens, tok);
  const r = checkMove(terrain, s.cols, s.rows, tok, x, y, step ? 1 : n, s);
  return r.error ? { ...r, args: { n } } : r;
}

// hidden finds within one cell of a token (that the token sits on or touches)
export function findsNear(sector, tok) {
  return sector.items.filter((it) => !it.found && it.auto !== false && it.kind !== 'threat' && (it.kind !== 'note' || it.story) &&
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

// ---------- floors per player ----------
// The GM looks at one floor (the live one, kept in s.tiles/s.items...). Each
// player stands on the floor of their own token: in the atlas places and the
// generated sectors a player who takes the stairs goes up or down alone (and
// sees only that floor). The Arca keeps the group together (its hatch is the
// GM's to open), so there a player token always follows the live floor.
export const liveLevel = (s) => s?.floors?.[s.floor]?.level ?? 0;
export const ownFloors = (s) => !!s && s.env !== 'arca';
// the floor a token stands on: NPCs keep theirs, player tokens without one follow the live floor
export const tokLevel = (s, tok) => (ownFloors(s) || !(tok.owner || tok.handler) ? tok.level ?? liveLevel(s) : liveLevel(s));

// the sector as seen from one floor: the live floor is the sector itself, any
// other floor reads its own tiles, finds and props and the rest from the sector
export function layer(s, level) {
  if (!s || level === liveLevel(s)) return s;
  const i = s.floors.findIndex((f) => f.level === level);
  if (i < 0) return s;
  const f = s.floors[i];
  const v = Object.create(s);
  Object.assign(v, { floor: i, tiles: f.tiles, walls: f.walls || {}, items: (f.items ||= []), labels: f.labels || [], details: f.details || [], buildings: f.buildings || [], secrets: f.secrets || [], start: f.start || s.start });
  return v;
}
// the fog of a floor: the live floor's is the table's
export function fogOf(room, s, level) {
  if (!s || level === liveLevel(s)) return room.map.revealed;
  const f = s.floors.find((x) => x.level === level);
  return f ? (f.revealed ||= {}) : room.map.revealed;
}

// a token belongs to the map on the table: player tokens follow the group,
// GM tokens (NPCs, threats) stay in the sector where they were placed
// other features follow the group from sector to sector (vehicles.js)
export const sectorHooks = { afterSwitch: [] };
// `level`: the floor asked about (default: the live one, the GM's)
export const tokenOnMap = (room, tok, level) => {
  const s = activeSector(room);
  if (tok.owner || tok.handler) return !s || tokLevel(s, tok) === (level ?? liveLevel(s));
  if ((tok.sector ?? null) !== (room.map.sectorId ?? null)) return false;
  return (tok.level ?? 0) === (level ?? currentLevel(room));
};
export function currentLevel(room) {
  const s = activeSector(room);
  return s?.floors?.[s.floor]?.level ?? 0;
}
// the floor one person sees: the GM the live one, a player the one their character stands on
export function viewLevel(room, p) {
  const s = activeSector(room);
  if (!s || p?.isGM || !ownFloors(s)) return liveLevel(s);
  const mine = Object.values(room.tokens).filter((t) => t.owner === p?.id && !t.ride);
  const own = mine[0] || Object.values(room.tokens).find((t) => t.handler === p?.id);
  return own ? tokLevel(s, own) : liveLevel(s);
}
// two tokens on the same floor of the sector on the table
export const sameFloor = (room, a, b) => {
  const s = activeSector(room);
  return !s || tokLevel(s, a) === tokLevel(s, b);
};

// A GM can inspect a different floor from the one a player occupies.
export function lighting(room, level) {
  const sector = activeSector(room);
  const floor = sector?.floors?.find(f => f.level === level);
  const { fog, dynamicLight, lightRadius, arkNight } = room.map;
  // Unconfigured floors inherit the surface sight radius and mode.
  const surface = sector?.floors?.find(f => f.level === 0)?.lighting;
  return { fog, arkNight, dynamicLight: surface?.dynamicLight ?? dynamicLight,
    lightRadius: surface?.lightRadius ?? lightRadius, ...floor?.lighting };
}

// Rebuild the footprint from the current character positions. Never merge it
// into the room's persistent exploration, even on a map with fog turned off.
export function currentLight(room, player) {
  if (player.isGM) return null;
  const level = viewLevel(room, player);
  const { dynamicLight, lightRadius = 5 } = lighting(room, level);
  if (!dynamicLight) return null;
  const { cols, rows } = room.map;
  const sector = layer(activeSector(room), level);
  const tiles = sector ? effective(sector.tiles, cols, sector.walls, campGround(sector)) : '';
  const owners = sightObjects(sector);
  const see = (x0, y0, x1, y1) => lineOfSight(tiles, cols, rows, x0, y0, x1, y1, owners);
  const cells = {}, lit = new Set();
  for (const token of Object.values(room.tokens)) {
    if (token.owner !== player.id || !tokenOnMap(room, token, level)) continue;
    const { clear } = sight(tiles, cols, rows, token, lightRadius, lightRadius, owners);
    for (const key of clear) cells[key] = 1;
    for (let x = token.x; x < token.x + token.size; x++)
      for (let y = token.y; y < token.y + token.size; y++) cells[x + ',' + y] = 1;
    // riding with the headlights on: the cone ahead is lit too
    const car = token.ride && room.tokens[token.ride];
    if (car?.veh && !lit.has(car.id)) {
      lit.add(car.id);
      for (const key of beamCells(car, lightRadius, cols, rows, see)) cells[key] = 1;
    }
    // a flashlight in hand: the cone the mutant faces is lit further
    const hand = handBeam(token, room.sheets?.[token.owner], lightRadius);
    if (hand) {
      for (const key of beamCells(token, lightRadius, cols, rows, see, hand)) cells[key] = 1;
    }
  }
  return cells;
}

// ---------- buildings in height ----------
// How many storeys a floor reaches: "Andares da torre (2º ao 24º)" is one map
// floor standing for many storeys, so the highest ordinal in the name counts.
export function storeyOf(f) {
  const n = Math.max(0, ...[...String(f?.name || '').matchAll(/(\d+)\s*[ºo°]/g)].map((m) => Number(m[1])));
  return Math.max(f?.level ?? 0, n);
}
const VOID_UP = new Set(['X', 'Z']);
// The built columns of the sector, as seen from floor `level` (0 and up):
// blobs of connected cells with the storey each column reaches (top) and the
// storey this floor stands at (base). Floors below are not looked at.
// Cached per sector while no floor's tiles change, so the same object goes out
// on every update (sendState skips terrain that did not change).
// Older saves can have the house bounds but no entrance metadata. Use the
// atlas only on matching footprints and never change terrain or saved edits.
const recoveredHouses = new WeakMap();
function housesOf(ground) {
  const saved = ground.buildings;
  const source = atlas.get(ground.templateId);
  if (!source || ground.cols!==source.cols || ground.rows!==source.rows) return saved;
  if (!saved?.length) return source.tiles===ground.tiles ? source.buildings : saved;
  if (recoveredHouses.has(saved)) return recoveredHouses.get(saved);
  const houses = saved.map(b => {
    if (b.door) return b;
    const match = source.buildings?.find(h => h.x===b.x && h.y===b.y && h.w===b.w && h.h===b.h);
    return match?.door ? {...match,...b,door:match.door} : b;
  });
  recoveredHouses.set(saved,houses);
  return houses;
}

const volumeCache = new WeakMap();
export function volumes(s, level) {
  ensureFloors(s);
  const ups = s.floors.filter((f) => f.level >= 0).sort((a, b) => a.level - b.level);
  const tiles = ups.map((f) => layer(s, f.level).tiles);
  const ground = layer(s, 0);
  const buildings = housesOf(ground);
  const key = [level, buildings, ...tiles];
  const byLevel = volumeCache.get(s) || new Map();
  volumeCache.set(s, byLevel);
  const hit = byLevel.get(level);
  if (hit && hit.key.length === key.length && hit.key.every((v, i) => v === key[i])) return hit.out;
  const { cols, rows } = s, n = cols * rows;
  const top = new Uint8Array(n);
  // the ground storey: the houses the map knows, or (generated sectors) wall groups
  const g0 = ground.tiles || '';
  const rects = buildings?.length ? buildings : buildingGroups(g0, cols, rows).map((cells) => {
    const xs = cells.map((k) => k % cols), ys = cells.map((k) => (k / cols) | 0);
    const x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1, cells };
  });
  const owner = new Int16Array(n).fill(-1);
  rects.forEach((b, bi) => {
    const cells = b.cells || [];
    if (!cells.length) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (x >= 0 && y >= 0 && x < cols && y < rows) cells.push(y * cols + x);
    for (const k of cells) { top[k] = 1; owner[k] = bi; }
  });
  // every upper floor raises the columns it has something built on
  ups.forEach((f, i) => {
    if (f.level <= 0) return;
    const t = tiles[i] || '', h = storeyOf(f) + 1;
    for (let k = 0; k < n && k < t.length; k++) if (!VOID_UP.has(t[k]) && top[k] < h) top[k] = h;
  });
  const here = s.floors.find((f) => f.level === level);
  const base = here ? storeyOf(here) : 0;
  // connected columns taller than this floor make one building each
  const seen = new Uint8Array(n), blobs = [];
  for (let k0 = 0; k0 < n; k0++) {
    if (seen[k0] || top[k0] <= base) continue;
    const cells = [], stack = [k0];
    seen[k0] = 1;
    while (stack.length) {
      const k = stack.pop(), x = k % cols, y = (k / cols) | 0;
      cells.push(k);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, m = ny * cols + nx;
        // Adjacent houses have independent roofs. Upper floors retain their own connected volumes.
        if (level === 0 && owner[m] !== owner[k]) continue;
        if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[m] && top[m] > base) { seen[m] = 1; stack.push(m); }
      }
    }
    const xs = cells.map((k) => k % cols), ys = cells.map((k) => (k / cols) | 0);
    const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x + 1, h = Math.max(...ys) - y + 1;
    // heights inside the box, one character a cell ('0' = nothing), storeys above this floor
    const grid = new Array(w * h).fill('0');
    const tally = new Map();
    for (const k of cells) {
      grid[(((k / cols) | 0) - y) * w + (k % cols - x)] = String.fromCharCode(48 + Math.min(70, top[k] - base));
      if (owner[k] >= 0) tally.set(owner[k], (tally.get(owner[k]) || 0) + 1);
    }
    const main = rects[[...tally].sort((a, b) => b[1] - a[1])[0]?.[0]];
    blobs.push({ id: main?.id || `v${x}_${y}`, x, y, w, h, hs: grid.join(''), roof: main?.roof ?? (x + y) % 3 });
  }
  const out = { base, blobs };
  byLevel.set(level, { key, out });
  return out;
}

// ---------- stairs ----------
// Where a stair square leads: the floor above or below with a stair at the
// same spot (or one square off). A stairwell that goes both ways takes the
// token on in the direction it was not coming from, up first.
function stairsFrom(s, level, x, y, tok) {
  const cols = s.cols, at = layer(s, level).tiles;
  if (at?.[y * cols + x] !== 'L') return null;
  const ways = [];
  for (const to of [level + 1, level - 1]) {
    if (!s.floors.some((f) => f.level === to)) continue;
    const t = layer(s, to).tiles || '';
    let best = null;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, d = Math.abs(dx) + Math.abs(dy);
        if (nx < 0 || ny < 0 || nx >= cols || ny >= s.rows || t[ny * cols + nx] !== 'L') continue;
        if (!best || d < best.d) best = { level: to, x: nx, y: ny, d };
      }
    if (best) ways.push(best);
  }
  if (ways.length > 1) {
    const fresh = ways.filter((w) => w.level !== tok?.stairFrom);
    return (fresh.length ? fresh : ways).sort((a, b) => a.d - b.d || b.level - a.level)[0];
  }
  return ways[0] || null;
}

// What one player gets to see of the sector system.
export function sectorView(room, p, light = currentLight(room, p)) {
  const live = activeSector(room);
  const out = {};
  if (live) {
    ensureFloors(live);
    // a player on another floor than the GM's gets that floor
    const level = viewLevel(room, p);
    const s = layer(live, level);
    const items = p.isGM ? s.items : s.items.filter((it) => it.found);
    ensureFloors(s);
    out.sector = {
      id: s.id, name: s.name, env: s.env, journey: s.journey, camp: campGround(s), tiles: s.tiles, walls: s.walls || {}, rot: s.rot, autoReveal: s.autoReveal, sight: s.sight, glimpse: radii(s)[1], moveLimit: moveLimit(s), ambVol: s.ambVol ?? 100, items, templateId:s.templateId, templateVersion:s.templateVersion, details:s.details || [], buildings:(level===0 ? housesOf(s) : s.buildings) || [], ...(s.anim ? { anim: s.anim, arc: s.arc } : {}),
      start: p.isGM ? s.start : undefined, labels: p.isGM ? s.labels || [] : [],
      floors: s.floors.map((f) => ({ name: f.name, level: f.level })), floor: s.floor,
    };
    const texts = live.spotTexts?.[level];
    if (texts) {
      const visibleItems = new Set(items.map(i => 'item:' + i.id));
      out.sector.spotTitles = Object.fromEntries(Object.entries(texts)
        .filter(([id]) => !id.startsWith('item:') || visibleItems.has(id))
        .map(([id, edit]) => [id, edit.t]));
    }
    // passages that start on this floor: the GM sees all, a player the ones
    // on squares already explored
    if (live.links?.length) {
      // explored squares, or (with dynamic sight, which keeps no fog) the ones in sight
      const fog = p.isGM ? null : fogOf(room, live, level);
      const seen = p.isGM ? null : { ...(fog || {}), ...(light || {}) };
      if (seen && !light && !lighting(room, level).fog) for (const l of live.links) for (const e of [l.a, l.b]) seen[e.x + ',' + e.y] = 1;
      const name = (lv) => s.floors.find((f) => f.level === lv)?.name || '';
      out.sector.doors = live.links.flatMap((l) => [[l.a, l.b], [l.b, l.a]].filter(([e]) => e.level === level && (!seen || seen[e.x + ',' + e.y])).map(([e, t]) => ({ id: l.id, x: e.x, y: e.y, name: l.name || '', to: name(t.level), level: t.level, tx: t.x, ty: t.y })));
      if (!p.isGM) for (const d of out.sector.doors) { delete d.tx; delete d.ty; }
    }
    if (isCovil(s)) {
      // The guide uses the same exits as the server. Keep undiscovered
      // ladder coordinates out of the player's HUD.
      const known = !p.isGM && (light || (lighting(room,level).fog && fogOf(room,live,level)));
      out.sector.ladders = [];
      for (let k=s.tiles.indexOf('L'); k>=0; k=s.tiles.indexOf('L',k+1)) {
        const x=k%s.cols, y=Math.floor(k/s.cols);
        if (known && known[x+','+y]!==1) continue;
        if (out.sector.doors?.some(d=>d.x===x && d.y===y)) continue;
        const way = stairsFrom(live,level,x,y);
        if (way) out.sector.ladders.push({x,y,level:way.level,to:s.floors.find(f=>f.level===way.level).name});
      }
    }
    // the GM: who stands on which floor (players take the stairs on their own)
    if (p.isGM && ownFloors(live))
      out.sector.people = Object.values(room.tokens).filter((t) => t.owner && !t.ride).map((t) => ({ name: t.label || room.players[t.owner]?.name || '', level: tokLevel(live, t) }));
    // on an upper floor, the ground shows dimly through the open air
    const lvl = level;
    // the buildings in height: what stands above this floor (tudo que é para cima)
    if (lvl >= 0) out.sector.volumes = volumes(live, lvl);
    if (s.env === 'arca' && !p.isGM) {
      // Do not send unexplored floors or GM annotations to the player.
      out.sector.floors = [out.sector.floors[s.floor]];
      out.sector.floor = 0;
      out.sector.labels = (s.labels || []).filter(l => !l.secret && (light || !lighting(room, level).fog || room.map.revealed[l.x+','+l.y] === 1));
    }
    // in the other places, the names of what the players have already seen
    if (s.env !== 'arca' && !p.isGM)
      out.sector.labels = (s.labels || []).filter(l => !l.secret && (light ? light[l.x+','+l.y] === 1 : !lighting(room, level).fog || fogOf(room, live, level)[l.x+','+l.y] === 1));
    if (out.sector.camp) {
      // Keep old settlements compatible without rewriting the saved labels.
      const visible = (x,y) => p.isGM || !!light || !lighting(room, level).fog || room.map.revealed[x+','+y] === 1;
      out.sector.labels = out.sector.labels.flatMap(l =>
        l.text === 'Feira' ? (visible(61,54) ? [{ ...l,x:61,y:54,cx:64,cy:55 }] : []) : [l]);
      if (visible(arena.x,arena.y)) out.sector.labels.push({x:61,y:34,text:arena.name});
    }
    if (lvl > 0) out.sector.below = layer(live, 0).tiles || '';
    if (light) {
      const area = out.sector;
      const visible = ({x,y}) => light[x + ',' + y] === 1;
      area.items = area.items.filter(visible);
      area.labels = area.labels.filter(visible);
      // The ground and its props go whole: the dark covers what is out of
      // sight, and a map cut to the lit cells redrew its tents and crates
      // differently at every step. Finds, labels, NPCs and wall marks stay hidden.
      area.walls = Object.fromEntries(Object.entries(area.walls).filter(([key]) => light[key]));
    }
  }
  if (p.isGM)
    out.sectors = Object.values(room.sectors || {})
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map(({ id, name, env, cols, rows, seed, rot, items, floors, templateId }) => ({ id, name, env, cols, rows, seed, rot, templateId, found: items.filter((i) => i.found).length, total: items.length, floors: floors?.length || 1 }));
  return out;
}

// Socket handlers. ctx gives the server helpers this module needs.
export function registerSectorHandlers(on, { broadcast, addLog, uid, str, int, ping, onFind, placePeople }) {
  function populate(room,s) {
    if (s.npcs) { placePeople?.(room, s); delete s.npcs; return; } // the Compêndio places bring their people (compendium.js)
    // the people of a special sector stand where the book puts them, hidden
    // from the players until the GM shows them (zone-lore.js gm.npcs[].token)
    if (s.env?.startsWith('esp_')) {
      for (const n of LORE[s.env]?.gm?.npcs || []) {
        const k = n.token;
        if (!k) continue;
        const id=uid();
        room.tokens[id]={id,x:k.x,y:k.y,label:n.name,icon:k.icon,level:k.level||0,sector:s.id,owner:null,size:1,hidden:true,color:'#9a6b3a',loreNpc:true};
        if (room.table?.npc) {
          const npc=blankSheet(n.name);
          [npc.attrs.str,npc.attrs.agi,npc.attrs.wit,npc.attrs.emp]=k.attrs||[3,3,3,3];
          for (const [sk,v] of Object.entries(k.skills||{})) if (sk in npc.skills) npc.skills[sk]=v;
          npc.gear=k.gear||''; npc.mutations=k.mutations||'';
          npc.notes=[n.role,n.wants].filter(Boolean).join(' — ');
          room.table.npc[id]=npc;
        }
      }
      return;
    }
    if (s.env !== 'arca') return;
    for (const [x,y,label,icon,level=0] of residents) {
      const id=uid();
      room.tokens[id]={id,x,y,label,icon,level,sector:s.id,resident:true,owner:null,size:1,hidden:false,
        color:level<0?'#ab69cf':'#54c5bb'};
      if (room.table?.npc) {
        const npc=blankSheet(label);
        if (icon==='medic') npc.skills.heal=3;
        if (level<0) npc.skills.fight=2;
        room.table.npc[id]=npc;
      }
    }
  }
  // Roll once per campaign location. Only use open ground clear of the
  // scripted encounters, entrances and scenery. Reopening never restocks.
  function stockLocation(room,s) {
    const r = rng(Math.floor(Math.random()*2**32));
    const terrain = effective(s.tiles,s.cols,s.walls,campGround(s));
    const walk = reachable(terrain,s.cols,s.rows,s.start,0,s);
    const reserved = [...s.items,...(s.labels||[]),...(s.secrets||[]),...(s.details||[]),
      ...(s.buildings||[]),...Object.values(room.tokens).filter(t=>t.sector===s.id)];
    const clear = new Set();
    for (const key of walk.keys()) {
      const [x,y] = key.split(',').map(Number);
      if ('.,;_%'.includes(s.tiles[y*s.cols+x]) && Math.hypot(x-s.start.x,y-s.start.y)>6) clear.add(key);
    }
    for (const p of reserved) {
      for (let x=p.x-1; x<p.x+(p.w||p.size||1)+1; x++)
        for (let y=p.y-1; y<p.y+(p.h||p.size||1)+1; y++) clear.delete(x+','+y);
    }
    const spots = [...clear].map(key=>{
      const [x,y] = key.split(',').map(Number);
      return {x,y};
    });
    const wide = spots.filter(({x,y})=>[-1,0,1].every(dx=>[-1,0,1].every(dy=>clear.has((x+dx)+','+(y+dy)))));
    if (wide.length) {
      const at = r.pick(wide), id = uid();
      spots.splice(spots.indexOf(at),1);
      const [label,icon] = r.pick([['Nina, socorrista','medic'],['Téo, cronista viajante','archivist']]);
      room.tokens[id] = {id,...at,label,icon,level:0,sector:s.id,owner:null,size:1,hidden:false,color:'#bb9763'};
      if (room.table?.npc) room.table.npc[id] = blankSheet(label);
    }
    for (let i=0;i<4 && spots.length;i++) {
      const kind = r.pick(['scrap','scrap','grub','water']);
      const [at] = spots.splice(r.int(0,spots.length-1),1);
      s.items.push({id:uid(8),kind,name:ITEM_KINDS[kind],...at,found:false,auto:true});
    }
  }
  function removeNPC(room,id) {
    delete room.tokens[id];
    if(room.table?.npc) delete room.table.npc[id];
  }
  function gatherArk(room,s,at) {
    const cells=[...reachable(effective(s.tiles,s.cols,s.walls,campGround(s)),s.cols,s.rows,at,0).keys()].filter(k=>!Object.values(room.tokens)
      .some(t=>t.sector===s.id && t.level===currentLevel(room) && k===t.x+','+t.y));
    for (const token of Object.values(room.tokens).filter(t=>t.owner||t.handler)) {
      if(!cells.length) break;
      [token.x,token.y]=cells.shift().split(',').map(Number);
      explore(room,s,token,null);
    }
  }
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
    if (next) installArc(room,next,uid);
    if (cur?.env === 'arca') {
      room.map.fog = room.map.beforeArkFog ?? true;
      delete room.map.beforeArkFog;
    }
    if (room.table?.arena && room.table.arena.sector !== next?.id) delete room.table.arena;
    room.map.sectorId = next ? next.id : null;
    // a new place: everyone arrives on the floor on the table
    for (const t of Object.values(room.tokens)) if (t.owner || t.handler) { delete t.level; delete t.stairFrom; }
    if (next) {
      room.map.cols = next.cols;
      room.map.rows = next.rows;
      room.map.revealed = next.revealed || {};
      if (next.env === 'arca') {
        room.map.beforeArkFog = room.map.fog;
        const below = currentLevel(room) !== 0;
        room.map.fog = below;
        if (room.campaign) room.campaign.phase = 'ark';
        gatherArk(room,next,below ? hatch : next.start);
      } else if (gather) {
        // the group arrives together at the sector's entry
        const pcs = Object.values(room.tokens).filter((t) => t.owner || t.handler);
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
    if (cur?.id !== next?.id) for (const h of sectorHooks.afterSwitch) h(room, cur, next);
  }

  // reveal around a token and pick up anything hidden next to it
  function explore(room, live, tok, p) {
    // the floor the token stands on, and that floor's fog
    const level = tokLevel(live, tok);
    const s = layer(live, level), revealed = fogOf(room, live, level);
    if (!lighting(room, level).dynamicLight && s.autoReveal && tok.owner) {
      // seen clearly (1) or barely (0.5); a glimpse never dims what was seen well
      const v = sight(effective(s.tiles, s.cols, s.walls, campGround(s)), s.cols, s.rows, tok, ...radii(s), sightObjects(s));
      for (const k of v.clear) revealed[k] = 1;
      for (const k of v.dim) revealed[k] ||= 0.5;
    }
    if (!tok.owner) return;
    for (const secret of s.secrets || []) {
      const key = `${s.floor}:${secret.id}`;
      if (Math.abs(tok.x-secret.x)>2 || Math.abs(tok.y-secret.y)>2 || s.storyDiscoveries?.[key]) continue;
      const view = sight(effective(s.tiles,s.cols,s.walls,campGround(s)),s.cols,s.rows,tok,3,3,sightObjects(s));
      if (!view.clear.includes(`${secret.x},${secret.y}`)) continue;
      (s.storyDiscoveries ||= {})[key] = true;
      addLog(room,{type:'system',text:'✦ {title} — {story}',args:{title:secret.title,story:secret.text}});
    }
    const light = currentLight(room, room.players[tok.owner] || {id:tok.owner});
    const visible = (point) => !light || light[point.x + ',' + point.y];
    if (visible(hatch) && s.env==='arca' && currentLevel(room)===0 && !s.discovered &&
      Math.max(Math.abs(tok.x-hatch.x),Math.abs(tok.y-hatch.y))<=1) {
      s.discovered=true;
      s.tiles=s.tiles.slice(0,hatch.y*s.cols+hatch.x)+'H'+s.tiles.slice(hatch.y*s.cols+hatch.x+1);
      addLog(room,{type:'system',text:'Sob o armário da Vigia, uma escotilha. O mestre pode conduzir a descida.'});
    }
    const finder = room.players[tok.owner];
    for (const it of findsNear(s, tok)) {
      if (!visible(it)) continue;
      if (room.table?.book && !room.table.autoLoot && it.kind === 'artifact') {
        const hint = room.table.paths[s.id + '_' + s.floor]?.hint;
        if (!hint || it.x !== hint[0] || it.y !== hint[1]) continue;
      }
      if (onFind?.(room, tok.owner, it) === false) continue;
      if (room.table?.paths && it.kind === 'artifact') {
        const path = room.table.paths[s.id + '_' + s.floor];
        if (path?.hint?.[0] === it.x && path.hint[1] === it.y) delete path.hint;
      }
      it.found = true;
      it.foundBy = tok.owner; // may name the find after what it turned out to be
      addLog(room, {
        type: 'system',
        text: '🔎 {name} found: {item}.',
        args: { name: finder?.name || tok.label, item: it.name },
        tr: ['item'],
      });
      if (it.story) addLog(room,{type:'system',text:'✦ {story}',args:{story:it.story}});
      ping(room, { x: it.x + 0.5, y: it.y + 0.5, color: '#f2c14e', name: it.name });
    }
  }

  // a passage (door, hatch, breach) the GM or the map links between two
  // squares, on any floors: stepping on one end takes that token to the other
  function linkFrom(s, level, x, y) {
    for (const l of s.links || [])
      for (const [from, to] of [[l.a, l.b], [l.b, l.a]])
        if (from.level === level && from.x === x && from.y === y) return { level: to.level, x: to.x, y: to.y, door: l.name || '', end: true };
    return null;
  }
  // a player token that stops on a stair (or a passage) goes there by itself;
  // only that player's view changes, the rest of the group keeps its floor
  function takeStairs(room, s, tok) {
    if (!s || !ownFloors(s) || !(tok.owner || tok.handler) || tok.ride || tok.veh) return null;
    const level = tokLevel(s, tok);
    const way = linkFrom(s, level, tok.x, tok.y) || stairsFrom(s, level, tok.x, tok.y, tok);
    if (!way) return null;
    // arrive on the stair, or the nearest free square next to it; through a
    // passage, next to its far end (standing on it would take you back)
    const there = layer(s, way.level);
    const covil = isCovil(there);
    const occupants = Object.values(room.tokens).filter(o => o !== tok && (o.owner || o.handler || o.sector === s.id) && tokLevel(s,o) === way.level);
    const terrain = effective(there.tiles, s.cols, there.walls, campGround(there));
    const landing = covil ? {...way, size:tok.size || 1} : way;
    let open = [...reachable(terrain, s.cols, s.rows, landing, 6, there).keys()].filter(k => {
      if (!covil) return !occupants.some(o => k === o.x+','+o.y);
      const [x,y] = k.split(',').map(Number);
      return fits(terrain,s.cols,s.rows,x,y,landing.size) && !blockedBy(occupants,tok,x,y);
    });
    // Clear the ladder for the next arrival. A single step back onto it
    // returns this player without pulling the rest of the table along.
    if (way.end || covil) {
      const ends = new Set((s.links || []).flatMap((l) => [l.a, l.b]).filter((e) => e.level === way.level).map((e) => e.x + ',' + e.y));
      if (covil) ends.add(way.x+','+way.y);
      const off = open.filter((k) => !ends.has(k));
      if (off.length) open = off.sort((a, b) => { const [ax, ay] = a.split(',').map(Number), [bx, by] = b.split(',').map(Number); return Math.hypot(ax - way.x, ay - way.y) - Math.hypot(bx - way.x, by - way.y); });
    }
    const spot = open[0];
    if (!spot) return null;
    [tok.x, tok.y] = spot.split(',').map(Number);
    tok.level = way.level;
    tok.stairFrom = level;
    // the rest of the group keeps its floor
    for (const t of Object.values(room.tokens)) if ((t.owner || t.handler) && t !== tok) t.level = tokLevel(s, t);
    const to = s.floors.find((f) => f.level === way.level)?.name || '';
    return { up: way.level > level, to, door: way.end ? way.door || to : null, same: way.level === level };
  }

  // the GM links two squares (on any floors of this place) into a passage
  on('sector:link', { gm: true }, (room, _p, o) => {
    const s = activeSector(room);
    if (!s) return { error: 'Open a sector first.' };
    ensureFloors(s);
    const end = (e) => {
      const x = Number(e?.x), y = Number(e?.y), level = Number(e?.level);
      if (![x, y, level].every(Number.isInteger) || x < 0 || y < 0 || x >= s.cols || y >= s.rows) return null;
      if (!s.floors.some((f) => f.level === level)) return null;
      return { level, x, y };
    };
    const a = end(o?.a), b = end(o?.b);
    if (!a || !b) return { error: 'Passagem inválida.' };
    if (a.level === b.level && a.x === b.x && a.y === b.y) return { error: 'As duas pontas estão no mesmo lugar.' };
    s.links ||= [];
    if (s.links.length >= 60) return { error: 'Limite de 60 passagens neste mapa.' };
    const used = (e) => s.links.some((l) => [l.a, l.b].some((k) => k.level === e.level && k.x === e.x && k.y === e.y));
    if (used(a) || used(b)) return { error: 'Já existe uma passagem nesta casa.' };
    s.links.push({ id: uid(), a, b, name: str(o.name || '', 40) });
    broadcast(room);
    return { ok: true };
  });
  on('sector:unlink', { gm: true }, (room, _p, o) => {
    const s = activeSector(room);
    if (!s?.links) return { error: 'Nada para remover.' };
    const n = s.links.length;
    s.links = s.links.filter((l) => l.id !== o?.id);
    if (s.links.length === n) return { error: 'Passagem não encontrada.' };
    broadcast(room);
    return { ok: true };
  });

  const getSector = (room, id) => room.sectors?.[id] || null;

  // opening an atlas location: the stored template, never a random map.
  // 'sector:generate' stays as the old name of this event for older clients.
  const openAtlas = (room, _p, o) => {
    ensureSectors(room);
    const env = str(o.env, 30);
    const existing = Object.values(room.sectors).find(s => s.templateId === env);
    if (existing) {
      if (o.open) switchTo(room, existing.id);
      broadcast(room);
      return { ok: true, id: existing.id };
    }
    if (Object.keys(room.sectors).length >= 60) return { error: 'Too many sectors. Delete some first.' };
    const s = loadAtlasSector(env);
    if (!s) return { error: 'Unknown atlas location.' };
    if (o.name) s.name = str(o.name, 40);
    if (room.table) delete room.table.threat;
    s.id = uid();
    s.order = Date.now();
    room.sectors[s.id] = s;
    populate(room,s);
    installArc(room,s,uid);
    if (o.stock !== false) stockLocation(room,s);
    if (o.open) switchTo(room, s.id);
    broadcast(room);
    return { ok: true, id: s.id };
  };

  on('atlas:open', { gm: true }, openAtlas);
  // Older editors place all finds by hand.
  on('sector:generate', { gm: true }, (room,p,o) => openAtlas(room,p,{stock:false,...o}));

  // bring back the stored terrain and props; loot, fog and discoveries stay.
  // With preview, only report what would change.
  on('sector:restore', {gm:true}, (room,_p,{id,preview}) => {
    const s=getSector(room,id), original=s && loadAtlasSector(s.templateId);
    if(!original)return {error:'Este mapa não pertence ao atlas.'};
    ensureFloors(s);
    if (s.firstArc && s.env==='arca') signGarage(original.floors[0]);
    // Apply the same exception to preview and restore. The template is a private copy.
    if (s.env==='arca' && s.discovered) {
      const surface=original.floors.find(f=>f.level===0), k=hatch.y*s.cols+hatch.x;
      surface.tiles=surface.tiles.slice(0,k)+'H'+surface.tiles.slice(k+1);
    }
    const legacy = s.env==='arca' && s.templateVersion<6 && Object.values(room.tokens).find(t=>
      t.sector===s.id && t.resident && t.icon==='archivist' && t.label==='Cronista Lia');
    if(preview){
      const changes=s.floors.map((f,i)=>{
        const source=original.floors.find(o=>o.level===f.level);
        const tiles=i===s.floor?s.tiles:f.tiles, walls=i===s.floor?s.walls:f.walls, details=i===s.floor?s.details:f.details;
        let cells=0;if(source)for(let k=0;k<source.tiles.length;k++)if(tiles[k]!==source.tiles[k])cells++;
        // props that differ from the stored ones, in either direction
        const key=(d)=>`${d.type}@${d.x},${d.y}`, now=new Set((details||[]).map(key)), was=new Set((source?.details||[]).map(key));
        let props=0;for(const k of now)if(!was.has(k))props++;for(const k of was)if(!now.has(k))props++;
        return {floor:f.name,cells,walls:Object.keys(walls||{}).length,props};
      });
      return {ok:true,changes,renameArchivist:!!legacy};
    }
    for(let i=0;i<s.floors.length;i++){
      const target=s.floors[i], source=original.floors.find(f=>f.level===target.level);
      if(!source)continue;
      Object.assign(target,{tiles:source.tiles,details:source.details,buildings:source.buildings,labels:source.labels,walls:{}});
      if(i===s.floor)Object.assign(s,{tiles:source.tiles,details:source.details,buildings:source.buildings,labels:source.labels,walls:{}});
    }
    // the map's own passages come back; the ones the GM made stay
    for(const l of original.links||[]) if(!(s.links||=[]).some(k=>k.id===l.id)) s.links.push(l);
    s.templateVersion=original.templateVersion;
    if (legacy) {
      const sheet=room.table?.npc?.[legacy.id];
      if (sheet?.name===legacy.label) sheet.name='Cronista do Cofre';
      legacy.label='Cronista do Cofre';
    }
    broadcast(room);return {ok:true};
  });

  on('sector:reroll', { gm: true }, () => ({ error: 'Atlas terrain is permanent. Use the map editing tools.' }));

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
    if (o.glimpse !== undefined) s.glimpse = int(o.glimpse, 0, 20);
    if (o.moveLimit !== undefined) s.moveLimit = int(o.moveLimit, 0, 30);
    // the volume of this map's ambient sound for everyone, in % (100 = as made)
    if (o.ambVol !== undefined) s.ambVol = int(o.ambVol, 0, 200);
    if (o.start) s.start = { x: int(o.start.x, 0, s.cols - 1), y: int(o.start.y, 0, s.rows - 1) };
    if (room.map.sectorId === s.id && room.campaign?.sector) { room.campaign.sector.name = s.name; room.campaign.sector.rot = s.rot; }
    broadcast(room);
  });

  on('sector:delete', { gm: true }, (room, _p, { id }) => {
    if (!getSector(room, id)) return { error: 'No such sector.' };
    if (room.map.sectorId === id) switchTo(room, null, { gather: false });
    delete room.sectors[id];
    for (const [tid, t] of Object.entries(room.tokens)) if (!t.owner && t.sector === id) removeNPC(room,tid);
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

  // floors (layers): switch, add an upper floor or a basement, rename, remove
  on('sector:floor', { gm: true }, (room, _p, o) => {
    const s = activeSector(room);
    if (!s) return { error: 'Open a sector first.' };
    ensureFloors(s);
    const idx = int(o.index, 0, s.floors.length - 1);
    if (o.op === 'switch') {
      if (idx === s.floor) return;
      const from = s.floors[s.floor].name;
      // Out in the Zone the players walk the stairs themselves: the GM's floor
      // buttons on the map (`peek`) only change what the GM looks at, and the
      // players stay put. Without it (the Setor panel's Go) the group goes too.
      const peek = ownFloors(s) && !!o.peek;
      for (const t of Object.values(room.tokens))
        if (t.owner || t.handler) { if (peek) t.level ??= liveLevel(s); else delete t.level; }
      room.map.revealed = swapFloor(s, idx, room.map.revealed);
      if (peek) { broadcast(room); return { ok: true }; }
      if (s.env === 'arca') {
        room.map.fog = currentLevel(room)!==0;
        gatherArk(room,s,hatch);
      } else if (s.templateId) {
        // the group arrives by the stairs and spreads to the nearest free squares
        gatherArk(room, s, s.floors[s.floor].start || s.start);
      } else for (const t of Object.values(room.tokens)) if (t.owner) explore(room,s,t,null);
      addLog(room, s.env==='arca'?{type:'system',text:'O grupo mudou de andar.'}:{ type: 'system', text: '🪜 {from} → {to}.', args: { from, to: s.floors[idx].name } });
    } else if ((s.templateId || s.env==='arca') && ['add','remove'].includes(o.op)) {
      return {error:'Este local possui andares permanentes.'};
    } else if (o.op === 'add') {
      if (s.floors.length >= 8) return { error: 'Eight floors is the limit.' };
      const res = generateFloor(s, o.dir === 'down' ? 'down' : 'up', Number(o.seed) || undefined);
      if (res.error) return res;
      broadcast(room);
      return res;
    } else if (o.op === 'rename') {
      s.floors[idx].name = str(o.name, 30) || s.floors[idx].name;
    } else if (o.op === 'remove') {
      const f = s.floors[idx];
      if (f.level === 0) return { error: 'The ground floor stays.' };
      if (idx === s.floor) room.map.revealed = swapFloor(s, s.floors.findIndex((x) => x.level === 0), room.map.revealed);
      const live = s.floors[s.floor];
      s.floors.splice(idx, 1);
      s.floor = s.floors.indexOf(live);
      for (const [tid, t] of Object.entries(room.tokens)) if (!t.owner && t.sector === s.id && (t.level ?? 0) === f.level) removeNPC(room,tid);
    }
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
    for (const tok of Object.values(room.tokens)) if (tok.owner) explore(room, s, tok, null); // sight may open up
    broadcast(room);
  });

  // a player broke through a wall (the GM decides): the block turns to rubble,
  // so tokens can walk over it and see past it
  on('sector:break', { gm: true }, (room, _p, o) => {
    const s = activeSector(room);
    if (!s) return { error: 'Open a sector first.' };
    const x = int(o.x, 0, s.cols - 1), y = int(o.y, 0, s.rows - 1), k = y * s.cols + x;
    const was = s.tiles[k];
    if (!BREAKABLE.has(was) && was !== 'X') return { error: 'Only walls, fences and rock can be broken.' };
    s.tiles = s.tiles.slice(0, k) + 'r' + s.tiles.slice(k + 1);
    if (s.walls) delete s.walls[`${x},${y}`];
    for (const tok of Object.values(room.tokens)) if (tok.owner) explore(room, s, tok, null);
    addLog(room, { type: 'system', text: '🔨 The wall gives way: there is a breach now.' });
    ping(room, { x: x + 0.5, y: y + 0.5, color: '#c8743a' });
    broadcast(room);
    return { ok: true };
  });

  // the GM decides what is a wall: mark cells as wall ('b'), not a wall ('p'),
  // or back to what the tile itself says ('clear')
  on('sector:walls', { gm: true }, (room, _p, { cells, mode }) => {
    const s = activeSector(room);
    if (!s || !Array.isArray(cells) || !['b', 'p', 'clear'].includes(mode)) return { error: 'Cannot mark that.' };
    s.walls ||= {};
    const base = effective(s.tiles, s.cols, null, campGround(s)); // what the map says without the GM's marks
    for (const c of cells.slice(0, 5000)) {
      const x = int(c[0], 0, s.cols - 1), y = int(c[1], 0, s.rows - 1), k = `${x},${y}`;
      const natural = BLOCK.has(base[y * s.cols + x]) ? 'b' : 'p';
      if (mode === 'clear' || mode === natural) delete s.walls[k];
      else s.walls[k] = mode;
    }
    for (const tok of Object.values(room.tokens)) if (tok.owner) explore(room, s, tok, null);
    broadcast(room);
    return { ok: true };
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
          ping(room, { x: it.x + 0.5, y: it.y + 0.5, color: '#f2c14e', name: it.name });
        }
      }
    }
    broadcast(room);
  });

  return {
    explore,
    switchTo,
    takeStairs,
    hasEnv: (room, env) => Object.values(room.sectors || {}).some((s) => s.templateId === env),
    openEnv: (room, env) => { const r = openAtlas(room, null, { env }); return r?.id || null; },
  };
}

export function tokenVisible(room, tok, p, light = currentLight(room,p)) {
  if (p.isGM || tok.owner === p.id || (!light && tok.handler === p.id)) return true;
  if (tok.hidden) return false;
  if (!light && !lighting(room, viewLevel(room, p)).fog) return true;
  for (let dx = 0; dx < tok.size; dx++)
    for (let dy = 0; dy < tok.size; dy++) {
      // a cell barely seen (0.5) shows the group's own tokens but hides NPCs and threats
      const v = (light || fogOf(room, activeSector(room), viewLevel(room, p)))[`${tok.x + dx},${tok.y + dy}`];
      if (tok.owner ? v : v === 1) return true;
    }
  return false;
}
