// Original pixel-art tileset for the Zone sectors, drawn in code: every tile is
// a 16x16 sprite painted pixel by pixel with a seeded random, in a few
// variants so large maps don't look stamped. Nothing here comes from an image.
import { camp as props } from './camp.js';
import { paintCamp, campLayer } from './camp-art.js';
export const T = 16;
const VARIANTS = 4;

// tile names for the GM's brush (English keys, translated by the UI)
export const TILE_INFO = [
  ['.', 'Dirt'], [',', 'Dry grass'], [';', 'Green grass'], ['"', 'Brush'], ['T', 'Tree'], ['t', 'Dead tree'], ['k', 'Log / planks'],
  ['~', 'Shallow water'], ['w', 'Deep water'], ['%', 'Mud'], ['j', 'Reeds'], ['a', 'Ash'], ['s', 'Scorched ground'], ['o', 'Rocks'],
  ['r', 'Rubble'], ['#', 'Concrete wall'], ['B', 'Brick wall'], ['v', 'Wall with vines'], ['h', 'Scrap wall'], ['=', 'Floor'], ['x', 'Metal floor'],
  ['e', 'Furniture'], ['_', 'Asphalt'], ['-', 'Road marking'], ['c', 'Car wreck'], ['m', 'Machinery'], ['p', 'Pipes'], ['f', 'Fence'],
  ['R', 'Rot pool'], ['F', 'Campfire'], ['D', 'Tent'], ['L', 'Stairs / ladder'], ['H', 'Hatch / well'], ['U', 'Rusty hull'], ['C', 'Chimney / tower'], ['Z', 'Open air / void'], ['X', 'Bedrock'],
];
const WALLS = '#BvhUCX';

function rnd(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
};

// a tiny painter bound to one 16x16 cell of a canvas
function painter(ctx, ox, oy, seed) {
  const r = rnd(seed);
  const P = {
    r,
    px(x, y, c) { if (x < 0 || y < 0 || x >= T || y >= T) return; ctx.fillStyle = c; ctx.fillRect(ox + x, oy + y, 1, 1); },
    rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(ox + x, oy + y, w, h); },
    fill(c) { P.rect(0, 0, T, T, c); },
    speck(cols, n) { for (let i = 0; i < n; i++) P.px((r() * T) | 0, (r() * T) | 0, cols[(r() * cols.length) | 0]); },
    disc(cx, cy, rad, c) { for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (x * x + y * y <= rad * rad + rad * 0.6) P.px(cx + x, cy + y, c); },
    line(x0, y0, x1, y1, c) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let i = 0; i <= n; i++) P.px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
    },
  };
  return P;
}

// ----- ground layers -----
const dirt = (P) => { P.fill('#6b5a43'); P.speck(['#5d4d39', '#7a684e', '#584834'], 34); P.speck(['#8c7b5e'], 4); };
const dry = (P) => {
  P.fill('#76683d');
  P.speck(['#6a5d36', '#837444'], 26);
  for (let i = 0; i < 9; i++) { const x = (P.r() * 15) | 0, y = (P.r() * 13 + 2) | 0; P.px(x, y, '#9a8a4e'); P.px(x, y - 1, '#a99858'); if (P.r() < 0.5) P.px(x + 1, y - 2, '#a99858'); }
};
const green = (P) => {
  P.fill('#4b5b31');
  P.speck(['#40502a', '#56683a'], 30);
  for (let i = 0; i < 10; i++) { const x = (P.r() * 15) | 0, y = (P.r() * 13 + 2) | 0; P.px(x, y, '#63773f'); P.px(x, y - 1, '#71864a'); }
  if (P.r() < 0.3) P.px((P.r() * 14 + 1) | 0, (P.r() * 14 + 1) | 0, '#c6a94e');
};
const brush = (P) => {
  green(P);
  for (let i = 0; i < 4; i++) {
    const cx = (P.r() * 12 + 2) | 0, cy = (P.r() * 12 + 2) | 0;
    P.disc(cx, cy, 2, '#36421f');
    P.disc(cx - 1, cy - 1, 1, '#5b6b34');
    P.px(cx - 1, cy - 2, '#728447');
  }
};
const ash = (P) => { P.fill('#8a857a'); P.speck(['#7a756b', '#9a958a', '#6f6a60'], 40); P.speck(['#b0aa9c'], 5); };
const scorched = (P) => {
  P.fill('#3d3833');
  P.speck(['#2f2b27', '#48423b'], 30);
  P.line(2, (P.r() * 14) | 0, 13, (P.r() * 14) | 0, '#26221f');
  if (P.r() < 0.4) P.px((P.r() * 14) | 0, (P.r() * 14) | 0, '#7a4a28');
};
const mud = (P) => {
  P.fill('#4a3f2e');
  P.speck(['#3d3426', '#54493a'], 26);
  for (let i = 0; i < 2; i++) { const x = (P.r() * 10 + 3) | 0, y = (P.r() * 10 + 3) | 0; P.rect(x - 2, y, 5, 2, '#3e4a32'); P.px(x - 1, y, '#53623f'); }
};
const water = (deep) => (P) => {
  P.fill(deep ? '#26393f' : '#3b5754');
  P.speck(deep ? ['#22343a', '#2c434a'] : ['#365150', '#43605c'], 20);
  for (let i = 0; i < 3; i++) { const x = (P.r() * 11) | 0, y = (P.r() * 14 + 1) | 0; P.rect(x, y, 4, 1, deep ? '#3b565c' : '#5c7c74'); }
};
const asphalt = (P) => {
  P.fill('#38383a');
  P.speck(['#2f2f31', '#424244', '#46443f'], 34);
  if (P.r() < 0.5) { let x = (P.r() * 14) | 0, y = 0; while (y < 16) { P.px(x, y, '#252527'); y++; if (P.r() < 0.4) x += P.r() < 0.5 ? 1 : -1; } }
};
const floor = (P) => {
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) P.rect(x * 8, y * 8, 8, 8, (x + y) % 2 ? '#5f584e' : '#676055');
  P.rect(0, 0, 16, 1, '#4f493f'); P.rect(0, 8, 16, 1, '#4f493f'); P.rect(0, 0, 1, 16, '#4f493f'); P.rect(8, 0, 1, 16, '#4f493f');
  P.speck(['#57504a', '#726a5e'], 10);
  if (P.r() < 0.4) P.line(2, 3, 6, 9, '#4a443b');
};
const metal = (P) => {
  P.fill('#4b4e50');
  for (let i = 0; i < 16; i += 4) { P.rect(i, 0, 1, 16, '#3c3e40'); P.rect(0, i, 16, 1, '#3c3e40'); }
  P.speck(['#5a5d5f', '#6a4632'], 8);
};

// ----- objects on top of a ground -----
function tree(P) {
  green(P);
  P.disc(9, 10, 5, 'rgba(0,0,0,0.35)');
  P.disc(8, 8, 6, '#2c4423');
  P.disc(7, 7, 5, '#3a5a2d');
  for (let i = 0; i < 7; i++) P.disc((P.r() * 8 + 4) | 0, (P.r() * 8 + 3) | 0, 1, '#4c7236');
  for (let i = 0; i < 4; i++) P.px((P.r() * 6 + 4) | 0, (P.r() * 5 + 3) | 0, '#62893f');
}
function deadTree(P) {
  P.r() < 0.5 ? dirt(P) : ash(P);
  P.disc(9, 9, 2, 'rgba(0,0,0,0.3)');
  const br = (x, y, a, len, w) => {
    for (let i = 0; i < len; i++) {
      x += Math.cos(a); y += Math.sin(a);
      P.px(Math.round(x), Math.round(y), w > 1 ? '#3a2e24' : '#4d3f31');
      if (w > 1) P.px(Math.round(x) + 1, Math.round(y), '#2c231b');
      a += (P.r() - 0.5) * 0.6;
    }
    return [x, y, a];
  };
  for (let i = 0; i < 5; i++) {
    const [x, y, a] = br(8, 8, (i / 5) * Math.PI * 2 + P.r(), 3 + ((P.r() * 2) | 0), 2);
    br(x, y, a + (P.r() - 0.5) * 1.6, 2 + ((P.r() * 2) | 0), 1);
  }
  P.disc(8, 8, 1, '#2c231b');
}
function log(P) {
  P.r() < 0.5 ? dirt(P) : green(P);
  const y = 5 + ((P.r() * 4) | 0);
  P.rect(0, y + 1, 16, 5, 'rgba(0,0,0,0.3)');
  P.rect(0, y, 16, 5, '#5a3f28');
  P.rect(0, y, 16, 1, '#76553a');
  P.rect(0, y + 4, 16, 1, '#432e1d');
  for (let x = 2; x < 16; x += 5) P.px(x, y + 2, '#432e1d');
}
function reeds(P) {
  P.r() < 0.5 ? mud(P) : water(false)(P);
  for (let i = 0; i < 9; i++) {
    const x = (P.r() * 15) | 0, h = 4 + ((P.r() * 6) | 0), y = 15 - ((P.r() * 4) | 0);
    P.line(x, y, x + (P.r() < 0.5 ? 1 : 0), y - h, i % 2 ? '#7d7a3e' : '#61602f');
    if (P.r() < 0.3) { P.px(x, y - h, '#5a3a22'); P.px(x, y - h + 1, '#5a3a22'); }
  }
}
function rocks(P) {
  dirt(P);
  for (let i = 0; i < 3; i++) {
    const x = (P.r() * 10 + 3) | 0, y = (P.r() * 10 + 3) | 0, s = 1 + ((P.r() * 2) | 0);
    P.disc(x + 1, y + 1, s, 'rgba(0,0,0,0.35)');
    P.disc(x, y, s, '#77736c');
    P.px(x - 1, y - 1, '#9a968d');
  }
}
function rubble(P) {
  P.r() < 0.6 ? dirt(P) : asphalt(P);
  for (let i = 0; i < 6; i++) {
    const x = (P.r() * 13 + 1) | 0, y = (P.r() * 13 + 1) | 0, w = 2 + ((P.r() * 3) | 0), h = 2 + ((P.r() * 2) | 0);
    P.rect(x + 1, y + 1, w, h, 'rgba(0,0,0,0.35)');
    P.rect(x, y, w, h, P.r() < 0.5 ? '#6f6b65' : '#86817a');
    P.rect(x, y, w, 1, '#99948b');
  }
  if (P.r() < 0.6) P.line((P.r() * 8) | 0, (P.r() * 16) | 0, (P.r() * 8 + 8) | 0, (P.r() * 16) | 0, '#8a4a2a');
}
function concrete(P) {
  P.fill('#706c64');
  P.speck(['#67635c', '#7b766e', '#5d5953'], 30);
  P.rect(0, 0, 16, 3, '#8f8a82');
  P.rect(0, 3, 16, 1, '#5a5650');
  if (P.r() < 0.5) P.line((P.r() * 14) | 0, 4, (P.r() * 14) | 0, 15, '#4f4b45');
}
function brick(P) {
  P.fill('#5a3a2a');
  for (let y = 0; y < 16; y += 4)
    for (let x = (y / 4) % 2 ? -4 : 0; x < 16; x += 8) P.rect(x + 1, y + 1, 7, 3, P.r() < 0.15 ? '#6a4433' : P.r() < 0.5 ? '#7a4a36' : '#84513b');
  P.rect(0, 0, 16, 1, '#93604a');
}
function vines(P) {
  concrete(P);
  for (let i = 0; i < 4; i++) {
    let x = (P.r() * 15) | 0;
    for (let y = 0; y < 6 + P.r() * 10; y++) { P.px(x, y, '#3a5a2d'); if (P.r() < 0.3) P.px(x + 1, y, '#4f7a3a'); if (P.r() < 0.25) x += P.r() < 0.5 ? 1 : -1; }
  }
  P.disc(4 + ((P.r() * 8) | 0), 2, 2, '#3e6230');
}
function scrapWall(P) {
  for (let x = 0; x < 16; x += 2) P.rect(x, 0, 2, 16, x % 4 ? '#6a5c4a' : '#5a4e3f');
  const y = (P.r() * 8) | 0, h = 4 + ((P.r() * 5) | 0);
  P.rect(0, y, 16, h, 'rgba(140,80,45,0.45)');
  P.speck(['#8a5a3a', '#9a6a44', '#3e352b'], 12);
  P.rect(0, 0, 16, 1, '#8a7a62');
  P.px(3, 3, '#cfc6b4'); P.px(12, 10, '#cfc6b4');
}
function furniture(P) {
  floor(P);
  const k = (P.r() * 3) | 0;
  if (k === 0) { P.rect(3, 4, 10, 8, 'rgba(0,0,0,0.3)'); P.rect(2, 3, 10, 7, '#5a4030'); P.rect(2, 3, 10, 1, '#74543e'); P.rect(3, 10, 1, 3, '#3e2c20'); P.rect(10, 10, 1, 3, '#3e2c20'); }
  else if (k === 1) { P.rect(2, 2, 12, 4, '#4d4f52'); for (let x = 3; x < 14; x += 2) P.rect(x, 3, 1, 2, P.r() < 0.5 ? '#8a4a2a' : '#6a7a5a'); P.rect(2, 6, 12, 1, '#35373a'); }
  else { P.rect(4, 5, 8, 7, '#6a3c36'); P.rect(4, 5, 8, 2, '#7e4b44'); P.rect(5, 8, 2, 2, '#5a8070'); P.px(9, 10, '#d8cfa0'); }
}
function lane(P) {
  asphalt(P);
  if (P.r() < 0.85) P.rect(2, 7, 10, 2, '#9a8640');
  P.speck(['#38383a'], 4);
}
function car(P) {
  asphalt(P);
  const horiz = P.r() < 0.5;
  const body = P.r() < 0.5 ? '#7a3e26' : P.r() < 0.5 ? '#4e5a52' : '#5a5040';
  const [x, y, w, h] = horiz ? [1, 3, 14, 10] : [3, 1, 10, 14];
  P.rect(x + 1, y + 1, w, h, 'rgba(0,0,0,0.4)');
  P.rect(x, y, w, h, body);
  P.rect(x, y, w, 1, 'rgba(255,255,255,0.15)');
  if (horiz) { P.rect(x + 3, y + 2, 3, h - 4, '#2b363a'); P.rect(x + 9, y + 2, 2, h - 4, '#2b363a'); }
  else { P.rect(x + 2, y + 3, w - 4, 3, '#2b363a'); P.rect(x + 2, y + 9, w - 4, 2, '#2b363a'); }
  P.speck(['#8a4a2a', '#9a5a30', '#3a2a20'], 12);
}
function machine(P) {
  P.r() < 0.5 ? metal(P) : dirt(P);
  P.rect(3, 3, 12, 12, 'rgba(0,0,0,0.4)');
  P.rect(2, 2, 12, 11, '#5a5e60');
  P.rect(2, 2, 12, 2, '#7a7e80');
  P.disc(8, 8, 3, '#45484a');
  P.disc(8, 8, 1, '#8a4a2a');
  for (const [x, y] of [[3, 4], [12, 4], [3, 11], [12, 11]]) P.px(x, y, '#9a9ea0');
  P.speck(['#8a4a2a', '#6a3a22'], 8);
}
function rotPool(P) {
  scorched(P);
  P.disc(8, 8, 6, '#3c4a1c');
  P.disc(8, 8, 5, '#5f7a24');
  P.disc(7, 7, 3, '#86a232');
  for (let i = 0; i < 4; i++) P.px((P.r() * 8 + 4) | 0, (P.r() * 8 + 4) | 0, '#d2e070');
}
function fire(P) {
  dirt(P);
  for (let a = 0; a < 8; a++) P.disc(8 + Math.round(Math.cos(a * 0.785) * 5), 8 + Math.round(Math.sin(a * 0.785) * 5), 1, '#6e6a64');
  P.disc(8, 8, 3, '#2a221c');
  P.disc(8, 8, 2, '#c4572a');
  P.disc(8, 7, 1, '#e08a2c');
  P.px(8, 6, '#f2c14e'); P.px(7, 8, '#f2c14e');
}
function tent(P) {
  dirt(P);
  P.rect(2, 4, 13, 11, 'rgba(0,0,0,0.35)');
  for (let y = 0; y < 11; y++) { const w = Math.round(y * 0.6) + 1; P.rect(8 - w, 3 + y, w, 1, '#8a7a5a'); P.rect(8, 3 + y, w, 1, '#6a5a40'); }
  P.rect(7, 10, 2, 4, '#2a221c');
}

function stairs(P) {
  P.fill('#3a3631');
  for (let y = 1; y < 16; y += 3) { P.rect(2, y, 12, 2, '#7a756c'); P.rect(2, y, 12, 1, '#948f85'); }
  P.rect(1, 0, 1, 16, '#2a2622'); P.rect(14, 0, 1, 16, '#2a2622');
}
function hatch(P) {
  dirt(P);
  P.disc(8, 8, 6, 'rgba(0,0,0,0.35)');
  P.disc(8, 8, 6, '#4f5355');
  P.disc(8, 8, 5, '#666a6c');
  P.rect(3, 7, 10, 2, '#4a4d4f');
  P.disc(8, 8, 1, '#8a4a2a');
  P.speck(['#8a4a2a', '#6a3a22'], 6);
}
function hull(P) {
  P.fill('#5a4436');
  for (let y = 0; y < 16; y += 5) P.rect(0, y, 16, 1, '#3e2e24');
  for (let x = 2; x < 16; x += 6) for (let y = 2; y < 16; y += 5) P.px(x, y, '#9a8a7a');
  P.speck(['#8a4a2a', '#9a5a30', '#6a5040', '#3e2e24'], 22);
  P.rect(0, 0, 16, 1, '#7a6250');
}
function chimney(P) {
  // round brick tower seen from above: solid soot-stained brick
  P.fill('#6a3c2c');
  for (let y = 0; y < 16; y += 3)
    for (let x = (y / 3) % 2 ? -2 : 0; x < 16; x += 5) P.rect(x + 1, y + 1, 4, 2, P.r() < 0.5 ? '#7e4a36' : '#8a523c');
  P.speck(['#2a221c', '#3a2e24', '#1e1a16'], 18);
}

// solid rock around a basement: dark, cracked, can't be walked or seen through
function bedrock(P) {
  P.fill('#26221d');
  P.speck(['#2e2923', '#1f1b17', '#332d26'], 40);
  for (let i = 0; i < 2; i++) {
    let x = (P.r() * 14) | 0, y = (P.r() * 14) | 0;
    for (let k = 0; k < 5; k++) { P.px(x, y, '#15120f'); x += P.r() < 0.5 ? 1 : 0; y += 1; if (x > 15 || y > 15) break; }
  }
  P.px((P.r() * 15) | 0, (P.r() * 15) | 0, '#4a4238');
}

// nothing here: open air beside an upper floor
function voidTile(P) {
  P.fill('#0e0c0a');
  for (let i = 0; i < 16; i += 4) P.line(i, 0, 0, i, '#16130f');
  for (let i = 4; i < 16; i += 4) P.line(15, i, i, 15, '#16130f');
}

const DRAW = {
  Z: voidTile, X: bedrock,
  L: stairs, H: hatch, U: hull, C: chimney,
  '.': dirt, ',': dry, ';': green, '"': brush, T: tree, t: deadTree, k: log, '~': water(false), w: water(true), '%': mud, j: reeds,
  a: ash, s: scorched, o: rocks, r: rubble, '#': concrete, B: brick, v: vines, h: scrapWall, '=': floor, x: metal, e: furniture,
  _: asphalt, '-': lane, c: car, m: machine, p: dirt, f: dirt, R: rotPool, F: fire, D: tent,
};

let atlas = null;
const index = {};
function getAtlas() {
  if (atlas) return atlas;
  const keys = Object.keys(DRAW);
  atlas = document.createElement('canvas');
  atlas.width = VARIANTS * T;
  atlas.height = keys.length * T;
  const ctx = atlas.getContext('2d');
  keys.forEach((k, i) => {
    index[k] = i;
    for (let v = 0; v < VARIANTS; v++) DRAW[k](painter(ctx, v * T, i * T, (i + 1) * 7919 + v * 104729));
  });
  return atlas;
}

// pipes and fences join up with their neighbours
function pipe(P, n) {
  const c = '#6a6e70', hi = '#8a8e90', rust = '#8a4a2a';
  const seg = (x, y, w, h) => { P.rect(x + 1, y + 1, w, h, 'rgba(0,0,0,0.35)'); P.rect(x, y, w, h, c); };
  seg(5, 5, 6, 6);
  if (n.N) seg(6, 0, 4, 6);
  if (n.S) seg(6, 10, 4, 6);
  if (n.W) seg(0, 6, 6, 4);
  if (n.E) seg(10, 6, 6, 4);
  if (!n.N && !n.S && !n.W && !n.E) seg(0, 6, 16, 4);
  P.rect(5, 5, 6, 1, hi);
  P.px(7, 8, rust); P.px(9, 7, rust);
}
function fence(P, n) {
  const post = '#4d3f31', wire = '#8a8478';
  P.rect(7, 6, 2, 4, post);
  P.px(7, 6, '#6a5644');
  const h = n.W || n.E || (!n.N && !n.S);
  if (h) { if (n.W || !n.E) { P.rect(0, 7, 7, 1, wire); P.rect(0, 9, 7, 1, wire); } if (n.E || !n.W) { P.rect(9, 7, 7, 1, wire); P.rect(9, 9, 7, 1, wire); } }
  if (n.N) { P.rect(7, 0, 1, 6, wire); P.rect(8, 0, 1, 6, wire); }
  if (n.S) { P.rect(7, 10, 1, 6, wire); P.rect(8, 10, 1, 6, wire); }
}

// Draw a whole sector at 16 px per cell. Returns a canvas.
export function renderSector({ tiles, cols, rows, below, camp, layers }) {
  const a = getAtlas();
  const cv = document.createElement('canvas');
  cv.width = cols * T;
  cv.height = rows * T;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  // Hide legacy one-cell icons under custom props without changing movement or saved tiles.
  const ground = camp ? tiles.replace(/[Ttc]/g, ',').split('') : tiles;
  if (camp) for (const { x, y, tile } of props) {
    const i = y * cols + x;
    if (ground[i] === tile && tile !== 'w' && tile !== 'k') ground[i] = ',';
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : ground[y * cols + x]);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const ch = at(x, y);
      if (ch === '?') continue;
      const row = index[ch] ?? index['.'];
      const v = hash(x, y) % VARIANTS;
      ctx.drawImage(a, v * T, row * T, T, T, x * T, y * T, T, T);
      // open air on an upper floor: the ground far below, dim
      if (ch === 'Z' && below && below.length === tiles.length) {
        const bi = index[below[y * cols + x]] ?? index['.'];
        ctx.drawImage(a, v * T, bi * T, T, T, x * T, y * T, T, T);
        ctx.fillStyle = 'rgba(8,7,6,0.74)';
        ctx.fillRect(x * T, y * T, T, T);
      }
      if (ch === 'p' || ch === 'f') {
        const n = { N: at(x, y - 1) === ch, S: at(x, y + 1) === ch, W: at(x - 1, y) === ch, E: at(x + 1, y) === ch };
        (ch === 'p' ? pipe : fence)(painter(ctx, x * T, y * T, hash(x, y)), n);
      }
      // walls cast a short shadow on what is south of them
      if (!WALLS.includes(ch) && WALLS.includes(at(x, y - 1))) { ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.fillRect(x * T, y * T, T, 4); }
      if (!WALLS.includes(ch) && WALLS.includes(at(x - 1, y))) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x * T, y * T, 2, T); }
      // soft shore where water meets land
      if ((ch === '~' || ch === 'w') && at(x, y - 1) && !'~wj'.includes(at(x, y - 1))) { ctx.fillStyle = 'rgba(160,170,140,0.35)'; ctx.fillRect(x * T, y * T, T, 1); }
    }
  if (camp) {
    paintCamp(ctx, at, rnd, hash, tiles, cols);
    const draw = campLayer(tiles, cols, rnd, hash);
    if (layers) layers.push(draw);
    else draw(ctx, T);
  }
  return cv;
}

// one tile on its own, for the brush palette
export function tileSwatch(ch, size = 32) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = T;
  const ctx = cv.getContext('2d');
  const a = getAtlas();
  ctx.drawImage(a, 0, (index[ch] ?? 0) * T, T, T, 0, 0, T, T);
  if (ch === 'p' || ch === 'f') (ch === 'p' ? pipe : fence)(painter(ctx, 0, 0, 1), { W: true, E: true });
  cv.style.width = cv.style.height = `${size}px`;
  cv.style.imageRendering = 'pixelated';
  return cv;
}

// ----- icons for hidden finds (16x16, pixel art) -----
const ICONS = {
  artifact(P) {
    P.disc(8, 8, 7, 'rgba(242,193,78,0.25)');
    P.rect(4, 5, 8, 8, '#2a2622'); P.rect(5, 6, 6, 6, '#3fa8b8'); P.rect(5, 6, 6, 1, '#8ee0e8');
    P.px(8, 2, '#f2c14e'); P.px(8, 3, '#f2c14e'); P.px(2, 8, '#f2c14e'); P.px(13, 8, '#f2c14e'); P.px(8, 14, '#f2c14e');
    P.px(7, 8, '#e8fbff');
  },
  scrap(P) {
    P.disc(8, 8, 5, '#6f6a60'); P.disc(8, 8, 2, '#2a2622');
    for (const [x, y] of [[8, 1], [8, 14], [1, 8], [14, 8], [3, 3], [12, 12], [3, 12], [12, 3]]) P.rect(x - 1, y - 1, 2, 2, '#8a857a');
    P.px(6, 5, '#a8a294');
  },
  grub(P) { P.rect(4, 3, 8, 11, '#8a5a3a'); P.rect(4, 3, 8, 2, '#b0aa9c'); P.rect(4, 7, 8, 3, '#c4a24a'); P.rect(4, 13, 8, 1, '#5a3a22'); },
  water(P) { for (let y = 2; y < 14; y++) { const w = y < 7 ? Math.round((y - 2) * 0.8) : Math.round(Math.sqrt(36 - (y - 9) ** 2)); P.rect(8 - w, y, w * 2 || 1, 1, '#4a8ab0'); } P.px(6, 9, '#bfe4f2'); P.px(6, 10, '#bfe4f2'); },
  bullets(P) { for (const x of [3, 7, 11]) { P.rect(x, 6, 3, 8, '#c4a24a'); P.rect(x, 3, 3, 3, '#8a5a3a'); P.px(x + 1, 2, '#8a5a3a'); P.rect(x, 13, 3, 1, '#7a6230'); } },
  threat(P) { P.disc(8, 7, 5, '#d8d0bc'); P.rect(5, 11, 6, 3, '#d8d0bc'); P.rect(5, 6, 2, 2, '#1a1612'); P.rect(9, 6, 2, 2, '#1a1612'); P.px(8, 9, '#1a1612'); P.rect(6, 13, 1, 1, '#1a1612'); P.rect(9, 13, 1, 1, '#1a1612'); },
  note(P) { P.rect(4, 2, 1, 12, '#3a2e24'); P.rect(5, 2, 7, 5, '#c4572a'); P.rect(5, 2, 7, 1, '#e0804a'); P.rect(3, 14, 3, 1, '#3a2e24'); },
};
const iconCache = {};
export function itemIcon(kind) {
  if (iconCache[kind]) return iconCache[kind];
  const cv = document.createElement('canvas');
  cv.width = cv.height = T;
  (ICONS[kind] || ICONS.note)(painter(cv.getContext('2d'), 0, 0, 1));
  return (iconCache[kind] = cv);
}
