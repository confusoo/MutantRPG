// Item icons, drawn in code as small SVGs in one scavenged, ink-outlined style.
// All shapes are our own. itemIconSvg(item) picks the drawing by item key, then
// falls back to a drawing for the item's kind.

const K = '#140e08'; // outline
const sw = 'stroke="' + K + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';
const P = (d, f = 'none', extra = '') => `<path d="${d}" fill="${f}" ${sw} ${extra}/>`;
const R = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${sw}/>`;
const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${sw}/>`;
const E = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${sw}/>`;
const L = (d, c = K, w = 2.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shine = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>`;

// palette
const steel = '#b9c0c4', dsteel = '#7d858a', rust = '#a5522a', wood = '#8a5a32', lwood = '#b98552', leather = '#6b4428',
  cloth = '#7a6a4a', red = '#b8322a', yel = '#d9b72b', grn = '#5c9a3a', blu = '#3f7fb0', blk = '#2a2724', bone = '#e8dcc4',
  orng = '#d9792b', pink = '#d27aa0', purp = '#7a4fa0', glass = '#9fd3d8', brass = '#c99a3a';

// ---------- reusable drawings ----------
const blade = (col, hilt, long = 0, curve = 0) =>
  P(`M14 50 L${40 + long / 2} ${24 - long / 2} Q${46 + long / 2 + curve} ${14 - long / 2} ${52 + long / 2} ${10 - long / 2} Q${46 + long / 2} ${22 - long / 2 + curve} ${20} 56 Z`, col) +
  shine(`M20 49 L${42 + long / 2} ${23 - long / 2}`) + R(6, 50, 12, 6, 2, hilt).replace('<rect', '<rect transform="rotate(-45 12 53)"') + L('M10 46 L18 54', K, 4);
const gun = (body, grip, barrel = 30, extra = '') =>
  R(10, 22, barrel, 10, 2, body) + P(`M${10 + barrel - 2} 24 h${16 - barrel / 4} v6 h-${16 - barrel / 4}`, dsteel) +
  P('M14 30 l-4 18 h10 l4 -14 Z', grip) + L('M22 32 q2 6 8 4', K, 2.2) + extra;
const bottle = (col, label) => P('M26 8 h12 v8 q8 6 8 16 v22 q0 4 -4 4 h-20 q-4 0 -4 -4 v-22 q0 -10 8 -16 Z', col) + R(21, 32, 22, 14, 2, label) + shine('M24 22 v26');
const pillTube = (col, cap) => R(20, 16, 24, 40, 4, col) + R(17, 8, 30, 10, 3, cap) + R(22, 28, 20, 14, 1, bone) + L('M26 33 h12 M26 37 h8', K, 2);
const vehicleWheels = (x1, x2, y, r = 7) => C(x1, y, r, blk) + C(x1, y, 2.5, steel) + C(x2, y, r, blk) + C(x2, y, 2.5, steel);
const book = (col, mark = '') => P('M12 12 h34 q6 0 6 6 v34 h-36 q-4 0 -4 -4 Z', col) + P('M16 48 h36 v6 h-36 q-4 0 -4 -3 Z', bone) + mark;
const can = (col, mark = '') => R(18, 12, 28, 42, 5, col) + E(32, 13, 14, 4, steel) + mark + shine('M23 20 v28');

const D = {
  // ----- melee -----
  chain: () => [0, 1, 2, 3, 4, 5].map((i) => E(14 + i * 7, 46 - i * 6.5, 5, 3.4, dsteel).replace('/>', ` transform="rotate(-40 ${14 + i * 7} ${46 - i * 6.5})"/>`)).join(''),
  scrapknife: () => blade(steel, leather, -10),
  machete: () => blade(steel, wood, 6, 4),
  scrapspear: () => L('M10 56 L46 18', wood, 6) + L('M10 56 L46 18', K, 1) + P('M42 22 L56 8 L50 26 Z', steel) + L('M40 22 l6 6', rust, 3),
  scrapaxe: () => L('M14 56 L44 18', wood, 6) + P('M34 14 q14 -6 20 8 q-6 10 -16 8 Z', steel) + L('M36 24 l8 -6', K, 2),
  club: () => P('M12 54 L40 18 q8 -8 14 -2 q4 6 -4 12 L18 58 Z', wood) + L('M42 22 l4 4 M36 28 l4 4', K, 2),
  knuckles: () => R(12, 22, 40, 14, 7, brass) + [18, 28, 38, 48].map((x) => C(x - 2, 29, 4, blk)).join('') + P('M18 36 q14 18 28 0', brass),
  spikedbat: () => P('M12 54 L42 16 q6 -6 12 0 q4 6 -2 10 L18 58 Z', lwood) + L('M40 14 l-4 -6 M50 18 l6 -4 M46 28 l6 4 M36 22 l-6 -4', dsteel, 3),
  bat: () => P('M10 56 L42 16 q6 -6 12 0 q4 6 -2 10 L16 58 Z', lwood) + C(12, 56, 4, lwood) + shine('M38 22 l8 -8'),
  katana: () => blade('#dfe6ea', blk, 18, -2) + L('M15 47 l6 6', brass, 4),
  wrench: () => P('M14 52 L40 26', 'none') + L('M14 52 L38 28', dsteel, 7) + L('M14 52 L38 28', K, 1) + P('M34 20 q4 -12 16 -10 l-6 6 l2 6 l6 2 l6 -6 q2 12 -10 16 Z', steel),
  chainsaw: () => R(8, 26, 26, 18, 4, orng) + P('M34 30 h22 q4 0 4 5 q0 5 -4 5 h-22 Z', steel) + L('M36 28 h20 M36 42 h20', K, 1.6) + P('M10 26 q0 -10 10 -10 h6', 'none') + R(14, 44, 10, 8, 2, blk),
  // ----- ranged -----
  bow: () => P('M20 6 Q52 32 20 58', 'none').replace('fill="none"', `fill="none" stroke-width="4" stroke="${wood}"`) + L('M20 6 Q52 32 20 58', K, 1) + L('M20 6 L20 58', bone, 1.4) + L('M12 32 L54 32', lwood, 2.4) + P('M52 28 l6 4 l-6 4 Z', steel),
  crossbow: () => L('M8 34 h42', wood, 7) + L('M8 34 h42', K, 1) + P('M34 12 q14 22 0 44', 'none').replace('fill="none"', `fill="none" stroke="${dsteel}" stroke-width="4"`) + L('M34 12 L44 34 L34 56', bone, 1.4) + P('M50 30 l8 4 l-8 4 Z', steel),
  sling: () => L('M16 10 q-8 24 14 32 M48 10 q8 24 -14 32', leather, 3) + E(32, 44, 8, 6, leather) + C(32, 42, 3.5, dsteel),
  derringer: () => gun(brass, wood, 18),
  scrappistol: () => gun(dsteel, wood, 24, L('M14 22 v-4 h8', K, 2)),
  scraprifle: () => R(4, 24, 50, 8, 2, dsteel) + P('M4 28 l-0 0 L12 30 L14 46 L4 46 Z', wood) + L('M30 32 q2 6 8 4', K, 2) + R(26, 18, 12, 6, 2, blk),
  scrapcannon: () => R(8, 22, 44, 16, 6, dsteel) + C(16, 46, 8, wood) + C(16, 46, 2.5, K) + C(42, 46, 8, wood) + C(42, 46, 2.5, K) + E(52, 30, 3, 8, blk),
  flamer: () => R(10, 16, 14, 30, 6, red) + L('M24 30 h20', dsteel, 6) + L('M24 30 h20', K, 1) + P('M44 24 q12 0 14 6 q-2 6 -14 6 Z', orng) + P('M48 27 q6 0 7 3 q-1 3 -7 3 Z', yel),
  pistol: () => gun(blk, '#3a3530', 28),
  revolver: () => gun(steel, wood, 30, C(24, 27, 6, dsteel) + L('M21 27 h6 M24 24 v6', K, 1.4)),
  shotgun: () => R(4, 22, 48, 6, 2, dsteel) + R(4, 28, 48, 6, 2, dsteel) + P('M4 28 L14 30 L16 48 L4 48 Z', wood) + L('M30 34 q2 6 8 4', K, 2),
  assault: () => R(4, 22, 52, 9, 2, blk) + P('M28 31 l-3 16 h8 l2 -16 Z', '#3a3530') + P('M40 31 q2 10 -4 16 h-6 q6 -6 4 -16 Z', blk) + P('M4 26 L0 0', 'none') + R(22, 16, 14, 6, 2, dsteel),
  huntingrifle: () => R(4, 26, 52, 7, 2, dsteel) + P('M4 29 L14 31 L16 48 L4 48 Z', wood) + R(20, 16, 22, 7, 3, blk) + C(42, 19, 4, glass),
  flaregun: () => gun(orng, orng, 26, E(36, 27, 4, 6, yel)),
  grenade: () => E(30, 38, 14, 16, grn) + L('M18 32 h24 M18 42 h24 M30 22 v32', K, 1.6) + R(26, 14, 10, 8, 2, dsteel) + C(42, 14, 5, 'none'),
  bomb: () => C(30, 38, 16, blk) + R(26, 16, 10, 8, 2, dsteel) + L('M36 18 q8 -10 16 -4', leather, 2.6) + P('M50 10 l4 -4 M54 14 l5 -1 M50 8 l-1 -5', 'none').replace('fill="none"', `fill="none" stroke="${yel}"`) + shine('M20 32 q2 -6 8 -8'),
  // ----- armor -----
  scraparmor: () => P('M14 14 l10 -4 q8 6 16 0 l10 4 l-2 16 l-2 26 h-28 l-2 -26 Z', dsteel) + L('M20 26 h24 M20 36 h24 M20 46 h24', rust, 3) + C(24, 22, 1.6, K) + C(40, 22, 1.6, K),
  shield: () => P('M32 6 l22 8 q0 30 -22 44 q-22 -14 -22 -44 Z', wood) + L('M32 8 v48 M12 24 h40', dsteel, 4) + C(32, 26, 5, steel),
  signshield: () => P('M32 6 l22 12 v24 l-22 14 l-22 -14 v-24 Z', red) + P('M32 12 l16 9 v18 l-16 10 l-16 -10 v-18 Z', 'none').replace('fill="none"', 'fill="none" stroke="#fff"') + L('M24 32 h16', '#fff', 4),
  helmet: () => P('M10 36 q0 -26 22 -26 q22 0 22 26 v6 h-44 Z', bone) + L('M14 42 v10 h36 v-10 M14 46 h36 M24 42 v10 M32 42 v10 M40 42 v10', dsteel, 2.4) + shine('M18 26 q4 -10 14 -10'),
  kevlar: () => P('M14 14 l10 -4 q8 6 16 0 l10 4 l-2 42 h-32 Z', blk) + R(20, 26, 10, 8, 1, '#3a3530') + R(34, 26, 10, 8, 1, '#3a3530') + L('M18 44 h28', dsteel, 2),
  hazmat: () => P('M20 8 h24 q6 0 6 8 v10 l8 10 l-6 4 l-4 -6 v24 h-32 v-24 l-4 6 l-6 -4 l8 -10 v-10 q0 -8 6 -8 Z', yel) + R(24, 12, 16, 10, 4, glass),
  diving: () => E(32, 30, 20, 18, blk) + E(32, 28, 14, 11, glass) + R(46, 8, 8, 30, 4, yel) + shine('M24 22 q4 -4 10 -4'),
  gasmask: () => P('M14 22 q18 -18 36 0 q4 16 -8 26 h-20 q-12 -10 -8 -26 Z', blk) + C(24, 28, 6, glass) + C(40, 28, 6, glass) + R(26, 40, 12, 14, 4, dsteel) + L('M28 46 h8 M28 50 h8', K, 1.4),
  // ----- medicine and food -----
  painkillers: () => pillTube(orng, bone),
  antidepressants: () => R(10, 14, 44, 36, 4, steel) + [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => E(18 + c * 9.5, 22 + r * 10, 3.6, 3.6, pink)).join('')).join(''),
  energypills: () => P('M18 16 h28 v38 q0 4 -4 4 h-20 q-4 0 -4 -4 Z', glass) + R(16, 8, 32, 9, 3, red) + [[24, 34, yel], [34, 30, red], [28, 44, grn], [38, 42, orng]].map(([x, y, c]) => E(x, y, 4, 2.6, c)).join(''),
  stimulants: () => [16, 30, 44].map((x, i) => P(`M${x - 4} 18 h8 v30 q0 6 -4 6 q-4 0 -4 -6 Z`, i === 1 ? grn : '#7fd06a') + L(`M${x - 4} 18 l4 -8 l4 8`, K, 2)).join(''),
  regen: () => R(14, 26, 34, 12, 3, '#7ff06a') + R(48, 29, 8, 6, 1, dsteel) + L('M56 32 h6', K, 2) + R(6, 24, 8, 16, 2, dsteel) + L('M20 26 v4 M26 26 v4 M32 26 v4 M38 26 v4', K, 1.6),
  soda: () => can(red, L('M22 30 q10 -6 20 0 q-10 8 -20 2', '#fff', 2.6)),
  grub: () => can(dsteel, R(18, 26, 28, 16, 1, orng) + L('M24 34 h16', K, 2)),
  grub2: () => R(12, 16, 40, 34, 4, '#6f7a3a') + L('M12 26 h40', K, 2) + R(20, 30, 24, 12, 2, bone) + L('M24 36 h16', K, 1.6),
  water: () => bottle(glass, blu),
  booze: () => bottle('#8a5a20', bone) + L('M26 38 h12 M26 42 h8', K, 1.6),
  bullets: () => [16, 28, 40].map((x) => R(x - 4, 24, 8, 30, 2, brass) + P(`M${x - 4} 24 q4 -14 8 0 Z`, '#c96a3a')).join(''),
  // ----- tools and gadgets -----
  battery: () => R(12, 18, 40, 34, 4, blk) + R(18, 12, 8, 6, 1, red) + R(38, 12, 8, 6, 1, dsteel) + L('M19 30 h6 M22 27 v6 M39 30 h6', '#fff', 2.2) + R(12, 38, 40, 14, 0, yel),
  jerrycan: () => P('M14 14 h28 l10 10 v32 h-38 Z', red) + R(20, 8, 14, 8, 2, red) + L('M20 28 l18 20 M38 28 l-18 20', K, 2) + R(44, 10, 6, 8, 1, yel),
  compass: () => C(32, 32, 22, brass) + C(32, 32, 16, bone) + P('M32 18 l4 14 l-4 14 l-4 -14 Z', red) + P('M32 32 l4 0 l-4 14 l-4 -14 Z', steel) + C(32, 32, 2, K),
  camera: () => R(8, 20, 36, 26, 4, blk) + P('M44 26 l12 -6 v26 l-12 -6 Z', '#3a3530') + C(26, 33, 8, dsteel) + C(26, 33, 4, glass) + R(12, 14, 12, 6, 2, '#3a3530') + C(38, 25, 2, red),
  canoe: () => P('M4 34 q28 22 56 0 q-28 6 -56 0 Z', '#c4572a') + L('M10 34 q22 4 44 0', K, 1.6) + L('M22 12 l14 34', wood, 4) + E(37, 48, 4, 6, wood),
  car: () => P('M6 40 v-8 l8 -2 l8 -10 h20 l8 10 l8 2 v8 Z', blu) + P('M24 22 h16 l6 8 h-26 Z', glass) + vehicleWheels(18, 46, 42),
  bicycle: () => C(16, 42, 11, 'none') + C(48, 42, 11, 'none') + L('M16 42 L26 24 L42 24 L48 42 M26 24 L32 42 L42 24 M32 42 L16 42', red, 3) + L('M24 20 h6 M42 24 l2 -6 h4', K, 2.6),
  moped: () => P('M14 38 q2 -14 16 -14 h8 l8 14 Z', '#3fa0a0') + R(28, 20, 12, 5, 2, blk) + L('M46 38 l-4 -22 h6', K, 2.6) + vehicleWheels(14, 48, 44, 8),
  motorboat: () => P('M4 34 h48 l8 -8 v8 q-6 14 -24 14 h-20 Z', bone) + L('M4 40 h50', blu, 3) + R(20, 22, 16, 12, 2, glass) + R(0, 30, 6, 16, 2, blk),
  raft: () => [12, 22, 32, 42, 52].map((x) => R(x - 5, 30, 10, 22, 3, lwood)).join('') + L('M6 36 h52 M6 46 h52', leather, 2.4) + L('M32 30 v-22', wood, 3) + P('M33 10 l16 8 l-16 6 Z', bone),
  cart: () => P('M8 22 h40 l-4 20 h-32 Z', wood) + L('M8 30 h40', K, 1.6) + C(20, 46, 8, wood) + C(20, 46, 2, K) + C(40, 46, 8, wood) + C(40, 46, 2, K) + L('M48 26 l12 -8', wood, 3),
  balloon: () => E(32, 24, 18, 20, red) + L('M32 4 v40 M20 10 q-6 14 4 32 M44 10 q6 14 -4 32', yel, 2) + L('M22 42 l4 8 M42 42 l-4 8', K, 1.6) + R(24, 50, 16, 10, 2, wood),
  binoculars: () => R(10, 18, 18, 30, 6, blk) + R(36, 18, 18, 30, 6, blk) + R(26, 24, 12, 10, 2, dsteel) + C(19, 46, 7, glass) + C(45, 46, 7, glass),
  scrapbino: () => R(10, 18, 16, 30, 3, rust) + R(38, 18, 16, 30, 3, dsteel) + L('M26 28 h12 M26 36 h12', leather, 3) + C(18, 46, 6, glass) + C(46, 46, 6, glass),
  smokebomb: () => R(18, 20, 28, 34, 5, '#8a8f93') + R(28, 12, 8, 8, 2, dsteel) + C(40, 12, 4, 'none') + P('M44 20 q10 -12 18 -4 q-4 8 -12 6', '#d5d8da'),
  mattress: () => P('M6 26 q0 -8 8 -8 h36 q8 0 8 8 v14 q0 8 -8 8 h-36 q-8 0 -8 -8 Z', blu) + L('M16 18 v30 M26 18 v30 M36 18 v30 M46 18 v30', K, 1.6),
  idcard: () => R(8, 14, 48, 34, 4, bone) + R(12, 20, 14, 18, 2, glass) + C(19, 26, 4, orng) + L('M32 24 h18 M32 30 h18 M32 36 h12', K, 2) + R(8, 42, 48, 6, 0, blu),
  diary: () => book(red, R(40, 20, 6, 10, 2, brass)),
  comic: () => book(yel, P('M20 20 l10 4 l4 -8 l4 10 l10 -2 l-6 8 l6 8 l-10 -2 l-4 8 l-4 -10 l-10 2 l6 -8 Z', red)),
  magazine: () => book(pink, L('M20 20 h22 M20 26 h14', '#fff', 3) + C(32, 38, 6, yel)),
  painting: () => R(6, 10, 52, 44, 2, brass) + R(12, 16, 40, 32, 0, '#8fc0d8') + P('M12 48 l12 -16 l10 10 l6 -6 l12 12 Z', grn) + C(44, 24, 4, yel),
  map: () => P('M6 14 l16 -4 l20 6 l16 -4 v40 l-16 4 l-20 -6 l-16 4 Z', bone) + L('M22 10 v40 M42 16 v40', K, 1.6) + L('M12 24 q12 8 20 0 t18 10', red, 2) + C(48, 40, 2.5, red),
  perfume: () => R(20, 26, 24, 28, 6, pink) + R(26, 16, 12, 10, 2, glass) + C(32, 12, 5, brass) + shine('M24 32 v16'),
  sunglasses: () => P('M6 24 h52', 'none') + P('M8 24 h20 q0 14 -10 14 q-10 0 -10 -14 Z', blk) + P('M36 24 h20 q0 14 -10 14 q-10 0 -10 -14 Z', blk) + L('M28 26 q4 -4 8 0 M8 24 l-4 -4 M56 24 l4 -4', K, 2.6),
  umbrella: () => P('M4 30 q28 -28 56 0 q-7 -5 -14 0 q-7 -5 -14 0 q-7 -5 -14 0 q-7 -5 -14 0 Z', blk) + L('M32 30 v22 q0 6 -6 6 q-4 0 -4 -4', K, 3),
  umbrellaframe: () => L('M4 30 q28 -28 56 0 M32 4 L8 28 M32 4 L22 26 M32 4 L42 26 M32 4 L56 28 M32 30 v22 q0 6 -6 6', dsteel, 2.4),
  flashlight: () => R(10, 26, 30, 12, 3, blk) + P('M40 22 h8 l6 -4 v28 l-6 -4 h-8 Z', dsteel) + E(55, 32, 2, 12, glass) + P('M56 20 l8 -8 M58 32 h6 M56 44 l8 8', 'none').replace('fill="none"', `fill="none" stroke="${yel}"`),
  generator: () => R(8, 16, 48, 36, 4, red) + R(14, 22, 20, 14, 2, dsteel) + C(44, 30, 6, blk) + R(12, 52, 8, 6, 1, blk) + R(44, 52, 8, 6, 1, blk) + L('M14 44 h36', K, 1.6),
  tapeplayer: () => R(6, 18, 52, 32, 4, '#3a3530') + R(14, 24, 36, 14, 2, glass) + C(24, 31, 4, blk) + C(40, 31, 4, blk) + [14, 24, 34, 44].map((x) => R(x, 42, 8, 5, 1, dsteel)).join(''),
  tuxedo: () => P('M14 14 l12 -4 l6 10 l6 -10 l12 4 v42 h-36 Z', blk) + P('M26 10 l6 10 l6 -10 l-2 46 h-8 Z', bone) + P('M28 18 h8 l-4 4 Z', red),
  dress: () => P('M24 8 h16 l-2 14 l16 34 h-40 l16 -34 Z', purp) + L('M26 22 h12', brass, 3),
  guitar: () => E(24, 44, 14, 13, lwood) + E(30, 30, 9, 9, lwood) + C(26, 40, 4, blk) + L('M30 34 L52 8', wood, 5) + L('M30 34 L52 8', K, 1),
  warmclothes: () => P('M14 14 l12 -4 q6 6 12 0 l12 4 l6 18 l-8 2 l-2 -8 v28 h-28 v-28 l-2 8 l-8 -2 Z', '#8a4a3a') + L('M18 30 h28 M18 38 h28', bone, 2),
  torch: () => L('M24 58 L36 26', wood, 6) + L('M24 58 L36 26', K, 1) + P('M30 26 q-4 -12 8 -22 q0 10 6 12 q2 8 -6 12 Z', orng) + P('M36 22 q-2 -6 2 -10 q2 6 2 8 Z', yel),
  lamp: () => R(20, 20, 24, 28, 4, glass) + R(18, 46, 28, 8, 2, brass) + R(22, 12, 20, 8, 2, brass) + P('M32 4 q8 0 8 8', 'none') + P('M30 40 q-4 -8 2 -14 q4 8 0 14 Z', orng),
  foghorn: () => P('M8 28 h12 l30 -16 v40 l-30 -16 h-12 Z', red) + R(4, 26, 8, 14, 2, blk) + L('M54 20 q6 12 0 24', K, 2),
  // ----- scrap -----
  springs: () => [0, 1, 2].map((i) => L(`M${12 + i * 16} 14 q8 3 0 6 q-8 3 0 6 q8 3 0 6 q-8 3 0 6 q8 3 0 6 q-8 3 0 6 q8 3 0 6`, rust, 3)).join(''),
  pipe: () => R(6, 24, 52, 14, 4, '#c47a3a') + E(8, 31, 3, 7, '#8a4a20') + E(56, 31, 3, 7, '#8a4a20') + shine('M12 27 h40'),
  caps: () => P('M18 16 h28 v38 q0 4 -4 4 h-20 q-4 0 -4 -4 Z', glass) + [[24, 46, red], [34, 44, blu], [28, 36, yel], [38, 34, grn], [26, 26, steel]].map(([x, y, c]) => C(x, y, 4, c)).join('') + R(16, 10, 32, 7, 2, dsteel),
  hubcap: () => C(32, 32, 24, steel) + C(32, 32, 8, dsteel) + [0, 60, 120, 180, 240, 300].map((a) => L(`M${32 + 9 * Math.cos(a * Math.PI / 180)} ${32 + 9 * Math.sin(a * Math.PI / 180)} L${32 + 22 * Math.cos(a * Math.PI / 180)} ${32 + 22 * Math.sin(a * Math.PI / 180)}`, K, 2)).join('') + P('M44 14 l6 6 l-4 2', 'none'),
  wire: () => E(32, 34, 20, 18, 'none') + E(32, 34, 14, 12, 'none') + L('M14 34 q0 -18 18 -18 q18 0 18 18 q0 12 -18 12', red, 3) + L('M50 30 l10 -16', '#c47a3a', 2.4),
  nails: () => R(10, 30, 44, 24, 3, wood) + [16, 24, 32, 40, 48].map((x, i) => L(`M${x} 30 L${x + (i % 2 ? 3 : -3)} 10`, dsteel, 3) + L(`M${x - 3} 30 h6`, K, 2.4)).join(''),
  plates: () => [0, 1, 2].map((i) => E(32, 46 - i * 8, 24, 6, ['#d8d0b0', '#a8c8b0', '#d8a8a8'][i])).join(''),
  glass: () => C(22, 34, 12, glass) + C(44, 34, 12, glass) + L('M34 34 h-2', K, 3) + shine('M16 30 q2 -6 8 -6') + shine('M38 30 q2 -6 8 -6'),
  sign: () => C(32, 24, 18, red) + C(32, 24, 13, '#fff').replace(K, red) + L('M22 24 h20', red, 5) + L('M32 42 v18', dsteel, 5),
  tire: () => C(32, 32, 26, blk) + C(32, 32, 12, '#4a4540') + C(32, 32, 6, dsteel) + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => L(`M${32 + 18 * Math.cos(a * Math.PI / 180)} ${32 + 18 * Math.sin(a * Math.PI / 180)} l${4 * Math.cos(a * Math.PI / 180)} ${4 * Math.sin(a * Math.PI / 180)}`, '#5a5550', 3)).join(''),
  blade: () => P(Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; const r = i % 2 ? 20 : 26; return `${i ? 'L' : 'M'}${(32 + r * Math.cos(a)).toFixed(1)} ${(32 + r * Math.sin(a)).toFixed(1)}`; }).join(' ') + 'Z', steel) + C(32, 32, 6, '#4a4540'),
  cans: () => [[10, 28], [28, 22], [46, 30]].map(([x, y]) => R(x - 2, y, 14, 26, 3, steel) + E(x + 5, y, 7, 2.6, dsteel)).join('') + L('M8 42 h52', leather, 2.4),
  rope: () => E(32, 36, 22, 18, '#c9a860') + E(32, 36, 14, 10, '#a88840') + E(32, 36, 6, 4, '#4a3a20') + L('M54 36 q6 10 -4 20', '#c9a860', 3),
  tarp: () => P('M6 12 l52 4 l-4 20 l4 18 l-50 -4 l4 -18 Z', blu) + L('M30 14 l-6 18 l10 10', K, 2) + C(10, 14, 2, steel) + C(54, 18, 2, steel),
  gears: () => C(22, 38, 14, dsteel).replace('/>', ` stroke-dasharray="5 3"/>`) + C(22, 38, 5, K) + C(44, 22, 10, steel).replace('/>', ` stroke-dasharray="4 3"/>`) + C(44, 22, 3.5, K),
  doll: () => R(22, 22, 20, 22, 6, pink) + L('M22 28 l-10 6 M42 28 l10 6 M26 44 v14 M38 44 v14', pink, 6) + L('M28 22 v-6 M36 22 v-6', K, 2) + P('M24 14 l4 2 l4 -2 l4 2 l4 -2', 'none'),
  radio: () => R(6, 18, 52, 34, 4, '#7a5a3a') + C(22, 35, 10, '#4a3a2a') + [0, 1, 2].map((i) => L(`M16 ${30 + i * 5} h12`, K, 1.6)).join('') + R(38, 26, 14, 6, 1, bone) + C(42, 42, 3, brass) + C(50, 42, 3, brass) + L('M44 18 L54 6', K, 2),
  sheet: () => P('M6 18 h52 v30 h-52 Z', dsteel) + L('M6 22 q6 -4 12 0 t12 0 t12 0 t14 0 M6 44 q6 -4 12 0 t12 0 t12 0 t14 0', K, 1.6) + L('M12 18 v30 M24 18 v30 M36 18 v30 M48 18 v30', steel, 2),
  bikehelmet: () => P('M8 40 q0 -26 24 -26 q24 0 24 26 Z', grn) + L('M20 20 l4 18 M32 16 v22 M44 20 l-4 18', K, 2.4) + L('M10 40 l-2 6 M54 40 l2 6', K, 2) + P('M36 18 l8 14', 'none'),
  pan: () => C(26, 34, 18, '#3a3530') + C(26, 34, 13, '#4a4540') + L('M44 34 h16', blk, 6) + L('M44 34 h16', K, 1),
  shoes: () => P('M6 46 v-10 q8 -2 10 -10 h8 l4 14 q10 2 10 10 v2 h-32 Z', red) + P('M30 52 v-8 q8 -2 10 -10 h8 l4 12 q8 2 8 8 v2 h-30 Z', blu),
  bulbs: () => [16, 32, 48].map((x) => C(x, 26, 9, '#f0e6a0') + R(x - 5, 34, 10, 10, 2, steel)).join('') + R(6, 44, 52, 12, 2, '#b89060'),
  tubes: () => [12, 24, 36, 48].map((x, i) => R(x - 4, 10 + i * 2, 8, 44, 4, [glass, '#d8d8d8', grn, '#d8a8a8'][i])).join('') + L('M6 32 h52', leather, 2.4),
  charge: () => [18, 30, 42].map((x) => R(x - 5, 16, 10, 34, 3, red)).join('') + L('M10 30 h44', blk, 3) + R(22, 24, 20, 12, 2, blk) + L('M42 30 q12 -6 14 -20', yel, 2),
  gaspipe: () => R(16, 14, 32, 44, 12, '#d97a2b') + R(26, 6, 12, 10, 2, steel) + L('M16 34 h32', K, 2) + shine('M22 22 v28'),
  keyboard: () => R(4, 20, 56, 26, 3, bone) + [0, 1, 2].map((r) => [0, 1, 2, 3, 4, 5, 6].map((c) => (c + r) % 5 === 2 ? '' : R(8 + c * 7.4, 24 + r * 7, 5, 5, 1, '#d0c8b0')).join('')).join(''),
  arkkey: () => P('M20 31 L29 22 L57 50 L55 58 L46 57 L46 51 L39 51 L39 45 Z',steel) + C(20,20,15,rust) + C(18,18,6,K) + shine('M9 17 Q13 5 26 10 M31 30 L50 49'),
  toolbox: () => R(6, 24, 52, 30, 3, red) + P('M22 24 v-8 h20 v8', 'none') + L('M6 34 h52', K, 2) + R(28, 30, 8, 8, 1, steel),
  mystery: () => R(14, 20, 36, 30, 6, '#4a6a5a') + C(26, 35, 6, '#7ff06a') + C(42, 30, 3, red) + C(42, 40, 3, yel) + L('M20 20 l-6 -12 M44 20 l8 -12', K, 2) + L('M8 34 q-4 4 0 8 M56 34 q4 4 0 8', '#7ff06a', 2),
};
// some keys share a drawing
Object.assign(D, { scrapcannon: D.scrapcannon, battery: D.battery, chain2: D.chain });
const SCRAP_ALIAS = { chain: 'chain', helmet: 'bikehelmet', battery: 'battery', sign: 'sign' };
// scrap keys that clash with gear keys
const SCRAP_KEYS = { chain: 'chain', helmet: 'bikehelmet', battery: 'battery' };

const KIND = { weapon: 'scrapknife', armor: 'scraparmor', gear: 'toolbox', artifact: 'mystery', scrap: 'gears', consumable: 'painkillers', vehicle: 'cart', gadget: 'lamp' };

// Relics carry the same etched rank marks in the market and inventory.
for (const [j, ink] of ['#c77d52', '#7ed1ba', '#ffd264'].entries()) {
  const grade = j + 1;
  const rank = Array.from({length:grade}, (_,n)=>R(42+n*6,47,5,12,1,ink)).join('');
  D['echo'+grade] = () => P('M7 25 36 13 56 18 53 31 30 36 20 52 9 48 15 34Z',dsteel) +
    C(31,26,10,ink)+C(31,26,4,K)+L('M42 20l8 1M9 29l8 -3',ink,3)+rank;
  D['rift'+grade] = () => P('M6 48 24 30 21 20 53 6 46 32 33 37 15 57Z',rust) +
    P('M25 21 53 6 38 26 33 20 29 30Z',ink)+L('M12 43l9 8M18 37l8 8')+rank;
  D['dawn'+grade] = () => P('M7 17 20 7 32 16 44 7 57 17 50 42 32 56 14 42Z',leather) +
    P('M13 18 31 25 51 18 46 37 31 47 17 37Z',ink)+L('M31 25v21M17 29l14 7 16 -7')+rank;
  D['trace'+grade] = () => R(5,16,54,30,9,leather)+C(21,31,13,dsteel)+C(21,31,9,ink)+
    C(44,30,9,ink)+shine('M16 31q0 -5 5 -5')+rank;
}

function drawingFor(item) {
  const key = item.key || '';
  if (item.src === 'scrap' && SCRAP_KEYS[key]) return D[SCRAP_KEYS[key]];
  if (key === 'map' && item.src !== 'artifact') return D.map;
  return D[key] || D[SCRAP_ALIAS[key]] || D[KIND[item.kind]] || D.gears;
}

const cache = new Map();
const ART = new Set(["chain", "scrapknife", "machete", "scrapspear", "scrapaxe", "club", "knuckles", "spikedbat", "bat", "bow", "derringer", "sling", "flamer", "scrappistol", "scraprifle", "scrapcannon", "scraparmor", "shield", "signshield", "warmclothes", "torch", "lamp", "scrapbino", "foghorn", "raft", "cart", "balloon", "bomb", "painkillers", "antidepressants", "car", "battery", "crossbow", "bicycle", "binoculars", "smokebomb", "jerrycan", "compass", "camera", "canoe", "helmet", "idcard", "wrench", "mattress", "kevlar", "energypills", "diary", "diving", "shotgun", "stimulants", "perfume", "assault", "generator", "comic", "grenade", "umbrella", "katana", "motorboat", "flashlight", "soda", "map", "gasmask", "moped", "sunglasses", "pistol", "painting", "regen", "magazine", "revolver", "huntingrifle", "chainsaw", "flaregun", "tuxedo", "tapeplayer", "hazmat", "dress", "guitar", "springs", "pipe", "caps", "hubcap", "wire", "nails", "plates", "glass", "sign", "tire", "blade", "cans", "rope", "tarp", "gears", "doll", "radio", "sheet", "pan", "shoes", "bulbs", "tubes", "grub", "water", "bullets", "booze", "grub2", "charge", "gaspipe", "keyboard", "umbrellaframe", "toolbox", "mystery"]);
export function itemIconSvg(item, size = 48) {
  if (item.understood === false) {
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${C(32, 32, 24, '#3a2a4a')}<text x="32" y="44" text-anchor="middle" font-size="34" font-family="serif" fill="${yel}">?</text></svg>`;
  }
  // painted art the group supplied, one file per item key (public/item-art/)
  if (ART.has(item.key)) return `<img class="item-art" src="/item-art/${item.key}.webp" width="${size}" height="${size}" alt="" draggable="false">`;
  const k = `${item.src}:${item.key}:${item.kind}:${size}`;
  if (!cache.has(k)) cache.set(k, `<svg viewBox="0 0 64 64" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${drawingFor(item)()}</svg>`);
  return cache.get(k);
}
export const ICON_KEYS = Object.keys(D);
