// A campaign settlement. Districts reserve space for projects, without granting DEV.
export const districts = [
  [18, 13, 'Hortas', 'Terra de cultivo|Chiqueiro|Moinho|Moinho de vento|Defumadouro'],
  [43, 12, 'Vigia', 'Torre de vigia|Vigilância|Heliógrafo|Rádio'],
  [58, 11, 'Casa do Ancião', 'Templo|Estátua|Calendário|Relógio solar'],
  [79, 18, 'Arquivo', 'Biblioteca|Escola|Máquina de impressão|Tinta e papel|Museu'],
  [97, 14, 'Água limpa', 'Roda d’água'],
  [16, 31, 'Currais', 'Grupo de caça|Estábulos'],
  [41, 30, 'Enfermaria', 'Cirurgia'],
  [62, 32, 'Assembleia', 'Autocracia|Livre iniciativa|Coletivismo|Sufrágio|Tribunal'],
  [82, 30, 'Cofre da Aurora', 'Banco'],
  [105, 34, 'Cais', 'Porto|Navio'],
  [15, 52, 'Muralhas', 'Defesas|Exército|Milícia|Arsenal'],
  [43, 48, 'Oficina', 'Oficina|Fundição|Laboratório de explosivos'],
  [64, 55, 'Feira', 'Mercado'],
  [89, 53, 'Praça cultural', 'Taverna|Teatro|Luta-livre da Zona|Destilaria'],
  [102, 50, 'Energia', 'Gerador|Luzes elétricas|Motor a vapor'],
  [20, 69, 'Expedições', 'Expedição à Zona|Povoado|Estrada|Carro a vapor'],
  [42, 71, 'Tocas', 'Abrigos'],
  [63, 76, 'Pátio ferroviário', 'Via férrea|Trem'],
  [84, 66, 'Domínio dos chefes', 'Mercado de escravos|Câmara de tortura|Canibalismo'],
];
export const residents = [
  [64, 54, 'Mercante', 'merchant'],
  [42, 39, 'Médico', 'medic'],
  [42, 54, 'Engenhoqueiro', 'mechanic'],
  [63, 39, 'Chefão', 'chief'],
  [83, 38, 'Cronista do Cofre', 'archivist'],
  [79, 26, 'Cronista Nilo', 'scribe'],
  [58, 21, 'Ancião', 'elder'],
  [18, 55, 'Vigia', 'enforcer'],
  [42, 78, 'Moradora', 'arkmutant'],
  [106, 37, 'Barqueiro', 'stalker'],
  [19, 21, 'Cultivadora', 'nomad'],
  [56, 38, 'Iniciado', 'novice', -1],
  [77, 27, 'Oráculo Nova', 'oracle', -1],
  [89, 54, 'Sentinela', 'novice', -1],
];

// where everyone gathers on the Ark's ground
export const arkStart = { x: 63, y: 47 };

// Anchor cells are shared with the renderer. Painting over an anchor removes its prop.
export const camp = [];
function place(tile, kind, points) {
  for (const [x, y, size = 1, variant = 0] of points) camp.push({ tile, kind, x, y, size, variant });
}
place('D', 'tent', [
  [22, 23, 0.9],
  [27, 16, 1.1, 1],
  [32, 19, 0.8, 2],
  [36, 25, 1.15, 3],
  [47, 21, 0.85, 4],
  [52, 15, 0.9, 1],
  [58, 18, 1.55, 2],
  [64, 14, 0.82, 4],
  [65, 22, 0.95, 0],
  [72, 19, 1, 1],
  [78, 24, 1.22, 4],
  [85, 20, 1, 2],
  [91, 28, 1.16, 0],
  [100, 26, 0.76, 3],
  [17, 33, 1.25, 3],
  [23, 40, 0.8, 0],
  [29, 34, 1, 4],
  [37, 39, 1, 5],
  [43, 35, 1.35, 5],
  [47, 42, 0.75, 2],
  [55, 32, 1, 0],
  [69, 32, 1.35, 1],
  [73, 39, 0.83, 3],
  [82, 41, 1.05, 4],
  [91, 44, 0.85, 2],
  [18, 51, 0.88, 4],
  [26, 55, 1.25, 1],
  [31, 48, 0.85, 2],
  [36, 55, 1, 3],
  [49, 59, 0.86, 0],
  [20, 65, 1, 0],
  [26, 70, 1.07, 2],
  [31, 65, 0.77, 4],
  [35, 72, 1.06, 1],
  [40, 68, 1.3, 0],
  [43, 75, 1, 3],
  [48, 70, 0.85, 4],
  [51, 77, 1.2, 2],
  [56, 73, 0.8, 3],
  [38, 80, 0.72, 2],
  [79, 52, 0.84, 0],
  [84, 58, 0.93, 2],
  [92, 57, 1.35, 1],
  [98, 49, 0.92, 3],
  [98, 63, 0.86, 4],
  [72, 70, 0.85, 4],
  [77, 74, 1.2, 3],
  [85, 70, 1.4, 1],
  [89, 76, 0.8, 4],
  [95, 71, 0.87, 2],
]);
place('e', 'stall', [
  [64, 52, 1.2, 0],
  [56, 56, 1, 1],
  [72, 55, 1, 2],
  [60, 62, 1, 3],
  [69, 61, 1, 0],
  [80, 63, 0.82, 1],
  [23, 28, 0.8, 2],
]);
place('c', 'bus', [
  [12, 43, 1, 0],
  [34, 10, 1, 1],
  [46, 51, 0.9, 1],
  [63, 81, 1.38, 0],
  [102, 75, 0.93, 1],
  [82, 35, 0.95, 0],
]);
place('m', 'tower', [
  [41, 17, 1.25],
  [12, 57, 0.95],
  [97, 21, 1, 1],
  [102, 56, 1.16, 1],
  [93, 85, 0.85],
]);
place('k', 'boat', [
  [119, 38, 1],
  [113, 46, 0.8],
  [109, 72, 1.5],
]);
place('F', 'fire', [
  [62, 37, 1.55],
  [30, 25],
  [51, 24],
  [88, 32],
  [17, 46],
  [33, 59],
  [29, 76],
  [45, 81],
  [46, 65],
  [81, 79],
  [89, 62],
  [76, 47],
  [54, 46],
]);
place('e', 'line', [
  [31, 22],
  [69, 25],
  [20, 57],
  [38, 76],
  [51, 68],
  [84, 74],
  [93, 49],
  [25, 62],
]);
place('m', 'sign', [
  [59, 49],
  [40, 57],
  [87, 61],
  [68, 80],
  [17, 72],
]);
place('w', 'hulk', [[120, 64, 1.42]]);
place('r', 'stack', [
  [8, 17, 1.32],
  [49, 93, 1.45],
  [99, 10, 1.22],
]);
camp.sort((a, b) => a.y - b.y);

// Arena centre and platform are shared by the map, the camera and the host.
export const arena = { x: 63, y: 43, name: 'Arena do Povo' };
export const events = ['Pronunciamento', 'Assembleia', 'Festival', 'Torneio'];

// Seeded random and cell hash shared by the camp painter and the rules, so the
// clutter the browser draws sits on the same cells the server treats as solid.
export function rnd(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = (x, y) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
};

// One human token occupies one grid cell. Source widths exclude cast shadows.
// Keep canvas shelters slightly smaller than stalls, and both well below a bus.
export const dimensions = {
  tent: [56, 1.95],
  stall: [54, 2.25],
  car: [36, 2.35],
  bus: [68, 5.7],
  tower: [32, 2.1],
  boat: [52, 3.2],
  fire: [22, 0.9],
  line: [46, 2.8],
  sign: [19, 0.8],
  hulk: [90, 12],
  stack: [50, 5.2],
};
// drawn width of a prop, in cells
export function propWidth({ kind, size }) {
  const variation = kind === 'tent' || kind === 'stall' ? 0.5 : 0.75;
  return dimensions[kind][1] * (1 + (size - 1) * variation);
}
// is the prop on the map? Painting over its anchor removes it (and the big fire
// in the arena is drawn by the arena itself)
export const propShown = (p, tiles, cols) => tiles[p.y * cols + p.x] === p.tile && !(p.x === 62 && p.y === 37);

// Clutter of daily life around tents and fires (barrels, crates, racks...).
// Returns [{ x, y, kind }]; kind indexes the pictures in camp-life.js.
export function campDetails(tiles, cols) {
  const occupied = new Set();
  const reserve = (x, y, w, h) => {
    for (let j = y - h; j <= y + h; j++) for (let i = x - w; i <= x + w; i++) occupied.add(j * cols + i);
  };
  for (const p of camp) reserve(p.x, p.y, p.kind === 'bus' ? 4 : 1, 1);
  reserve(arena.x, arena.y, 9, 7);
  reserve(43, 19, 1, 1);
  const details = [];
  const options = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 6, 11, 2, 10];
  for (const tent of camp.filter((p) => p.kind === 'tent' || p.kind === 'fire')) {
    if (tiles[tent.y * cols + tent.x] !== tent.tile) continue;
    const rand = rnd(hash(tent.x, tent.y));
    for (let n = 0; n < 4; n++) {
      for (let i = 0; i < 18; i++) {
        const a = rand() * Math.PI * 2,
          d = 2.2 + rand() * (n < 2 ? 1.5 : 4.2);
        const x = tent.x + Math.round(d * Math.cos(a)),
          y = tent.y + Math.round(d * Math.sin(a)),
          k = y * cols + x;
        if (occupied.has(k) || ![k - 1, k, k + 1].every((j) => ',;sa'.includes(tiles[j]))) continue;
        reserve(x, y, 2, 1);
        const kind = options[Math.floor(rand() * options.length)];
        const duplicate = details.some(
          (p) => p.kind === kind && Math.hypot(p.x - x, p.y - y) < (kind === 8 || kind === 5 ? 16 : 6),
        );
        details.push({ x, y, kind: duplicate ? (n % 2 ? 2 : 6) : kind });
        break;
      }
    }
  }
  return details;
}

// Clutter you can't walk through: barrels, crates, tripod, bench, planks,
// notice board, wash tub, herb rack. Plants, the bicycle, sleeping mats and
// the lantern are low or easy to step over.
const SOLID_DETAILS = new Set([0, 1, 3, 4, 6, 8, 9, 10]);

// Cells each drawn prop covers on the ground, relative to its anchor cell
// (dx, dy), from its drawn width w. Measured against the sprites in camp-art.js.
const FOOTPRINT = {
  tent: (w) => [[0, 0], ...(w >= 1.9 ? [[1, 0]] : []), ...(w >= 2.25 ? [[0, -1]] : [])],
  stall: (w) => [[-1, 0], [0, 0], [1, 0], [0, -1], ...(w >= 2.4 ? [[-1, -1], [1, -1]] : [])],
  bus: (w) => {
    const half = w >= 7 ? 3 : 2, out = [];
    for (let dy = -2; dy <= 0; dy++) for (let dx = -half; dx <= half; dx++) out.push([dx, dy]);
    if (w >= 5.6) out.push([-half - 1, -1], [half + 1, -1]);
    return out;
  },
  tower: (w) => [[0, 0], [0, -1], [1, -1], ...(w >= 2.3 ? [[-1, -1]] : [])],
  boat: (w) => [[-1, 0], [0, 0], [1, 0], [0, -1], ...(w >= 4 ? [[1, -1], [0, -2]] : [])],
  fire: () => [[0, 0]],
  line: () => [[-1, 0], [1, 0]], // the two posts; you can duck under the washing
  sign: () => [[0, 0]],
  hulk: () => {
    const out = [];
    for (let dy = -3; dy <= 0; dy++) for (let dx = -6; dx <= 5; dx++) out.push([dx, dy]);
    return out;
  },
  stack: (w) => {
    const out = [];
    for (let dy = -4; dy <= 0; dy++) for (let dx = -2; dx <= 2; dx++) out.push([dx, dy]);
    if (w >= 6.4) out.push([-3, 0], [3, 0]);
    return out;
  },
};
export function campFootprint(p) {
  return FOOTPRINT[p.kind](propWidth(p));
}
// tall props also hide what is behind them
const TALL = new Set(['tent', 'bus', 'hulk', 'stack']);

export function campSightObjects(tiles, cols, mark) {
  for (const p of camp) {
    if (!TALL.has(p.kind) || !propShown(p, tiles, cols)) continue;
    for (const [dx, dy] of FOOTPRINT[p.kind](propWidth(p))) mark(p.x + dx, p.y + dy, p);
  }
}

// Trim the wreck at a gathering point so the drawn shell and movement agree.
export function wreckOffsets(x, y, cols) {
  return [-1,0,1].filter(dx => x+dx >= 0 && x+dx < cols &&
    (!dx || ![...residents, ...districts].some(([a,b,,,level]) => !level && a===x+dx && b===y)));
}

// The camp's solid things, for the movement rules: a Map cell index ->
// 'o' (blocks walking and sight), 'b' (blocks walking only) or 'p' (walkable,
// though the tile under it would say otherwise: the washing line's middle).
export function campSolids(tiles, cols, vehicles = new Set()) {
  const rows = Math.floor(tiles.length / cols);
  const out = new Map();
  const put = (x, y, v) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    const i = y * cols + x;
    if (out.get(i) !== 'o') out.set(i, v);
  };
  for (const p of camp) {
    if (!propShown(p, tiles, cols)) continue;
    const v = TALL.has(p.kind) ? 'o' : 'b';
    if (p.kind === 'line') put(p.x, p.y, 'p');
    for (const [dx, dy] of campFootprint(p)) {
      put(p.x + dx, p.y + dy, v);
      if (p.kind === 'bus') vehicles.add((p.y + dy) * cols + p.x + dx);
    }
  }
  for (let i = 0; i < tiles.length; i++) {
    const ch = tiles[i], x = i % cols, y = (i / cols) | 0;
    if (ch === 'T') put(x, y, 'o'); // big trees: trunk and canopy
    else if (ch === 't') put(x, y, 'b');
    else if (ch === 'c' && !camp.some((p) => p.x === x && p.y === y)) {
      // a wrecked car is drawn 2+ cells wide
      for (const dx of wreckOffsets(x, y, cols)) {
        put(x + dx, y, 'b');
        vehicles.add(i + dx);
      }
    }
  }
  for (const d of campDetails(tiles, cols)) if (SOLID_DETAILS.has(d.kind)) put(d.x, d.y, 'b');
  // where people stand and gather is always open ground
  for (const [x, y, , , level] of [...residents, ...districts]) if (!level) out.set(y * cols + x, 'p');
  out.set(arkStart.y * cols + arkStart.x, 'p');
  // the arena's floor is drawn over whatever scrub is under it: open ground
  for (let y = arena.y - 7; y <= arena.y + 7; y++)
    for (let x = arena.x - 9; x <= arena.x + 9; x++)
      if (((x - arena.x) / 8.3) ** 2 + ((y - arena.y) / 6.2) ** 2 <= 1 && !'#BvhUCfXwZ'.includes(tiles[y * cols + x])) out.set(y * cols + x, 'p');
  return out;
}
