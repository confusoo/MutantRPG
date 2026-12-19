import { drawDetails } from './world-art.js';
// Original pixel-art tileset for the Zone sectors, drawn in code: every tile is
// a 16x16 sprite painted pixel by pixel with a seeded random, in a few
// variants so large maps don't look stamped. Nothing here comes from an image.
import { camp as props, rnd, hash } from './camp.js';
import { paintCamp, campLayer, calmGround } from './camp-art.js';
import { paintArk } from './ark-art.js';
export const T = 16;
const VARIANTS = 4;

// tile names for the GM's brush (English keys, translated by the UI)
export const TILE_INFO = [
  ['.', 'Dirt'], [',', 'Dry grass'], [';', 'Green grass'], ['"', 'Brush'], ['T', 'Tree'], ['t', 'Dead tree'], ['k', 'Log / planks'],
  ['~', 'Shallow water'], ['w', 'Deep water'], ['%', 'Mud'], ['j', 'Reeds'], ['a', 'Ash'], ['s', 'Scorched ground'], ['o', 'Rocks'],
  ['r', 'Rubble'], ['#', 'Concrete wall'], ['B', 'Brick wall'], ['v', 'Wall with vines'], ['h', 'Scrap wall'], ['=', 'Floor'], ['x', 'Metal floor'],
  ['e', 'Furniture'], ['_', 'Asphalt'], ['-', 'Road marking'], ['c', 'Car wreck'], ['m', 'Machinery'], ['p', 'Pipes'], ['f', 'Fence'],
  ['R', 'Rot pool'], ['F', 'Campfire'], ['D', 'Tent'], ['L', 'Stairs / ladder'], ['H', 'Hatch / well'], ['U', 'Rusty hull'], ['C', 'Chimney / tower'], ['Z', 'Open air / void'], ['X', 'Bedrock'],
  // added for more varied maps
  ['l', 'Sidewalk'], ['d', 'Cracked earth'], ['u', 'Mushrooms'], ['b', 'Bones'], ['G', 'Broken glass'], ['P', 'Oil slick'], ['N', 'Wooden floor'], ['I', 'Tiled floor'],
  ['z', 'Thorns'], ['A', 'Rail tracks'], ['y', 'Barrels'], ['n', 'Sandbags'], ['E', 'Power pole'], ['O', 'Sinkhole'], ['g', 'Crates'], ['S', 'Shelves'], ['W', 'Plank wall'], ['K', 'Container'],
];
const WALLS = '#BvhUCXWSgK';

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
  P.ground?.();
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
  P.ground?.();
  const y = 5 + ((P.r() * 4) | 0);
  P.rect(0, y + 1, 16, 5, 'rgba(0,0,0,0.3)');
  P.rect(0, y, 16, 5, '#5a3f28');
  P.rect(0, y, 16, 1, '#76553a');
  P.rect(0, y + 4, 16, 1, '#432e1d');
  for (let x = 2; x < 16; x += 5) P.px(x, y + 2, '#432e1d');
}
function reeds(P) {
  P.r() < 0.5 ? mud(P) : water(false)(P);
  P.ground?.();
  for (let i = 0; i < 9; i++) {
    const x = (P.r() * 15) | 0, h = 4 + ((P.r() * 6) | 0), y = 15 - ((P.r() * 4) | 0);
    P.line(x, y, x + (P.r() < 0.5 ? 1 : 0), y - h, i % 2 ? '#7d7a3e' : '#61602f');
    if (P.r() < 0.3) { P.px(x, y - h, '#5a3a22'); P.px(x, y - h + 1, '#5a3a22'); }
  }
}
function rocks(P) {
  dirt(P);
  P.ground?.();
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
  P.ground?.();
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
  P.ground?.();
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
  P.ground?.();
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
  P.ground?.();
  for (let a = 0; a < 8; a++) P.disc(8 + Math.round(Math.cos(a * 0.785) * 5), 8 + Math.round(Math.sin(a * 0.785) * 5), 1, '#6e6a64');
  P.disc(8, 8, 3, '#2a221c');
  P.disc(8, 8, 2, '#c4572a');
  P.disc(8, 7, 1, '#e08a2c');
  P.px(8, 6, '#f2c14e'); P.px(7, 8, '#f2c14e');
}
function tent(P) {
  dirt(P);
  P.ground?.();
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
  P.ground?.();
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

// ----- more ground, for variety -----
// cracked pavement slabs along the old streets
function sidewalk(P) {
  P.fill('#75716a');
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) P.rect(x * 8 + 1, y * 8 + 1, 7, 7, P.r() < 0.3 ? '#6c6861' : '#7e7a72');
  P.rect(0, 0, 16, 1, '#5c5852'); P.rect(0, 8, 16, 1, '#5c5852'); P.rect(0, 0, 1, 16, '#5c5852'); P.rect(8, 0, 1, 16, '#5c5852');
  P.speck(['#69655e', '#878279'], 12);
  if (P.r() < 0.6) { let x = (P.r() * 12 + 2) | 0, y = 1; while (y < 15) { P.px(x, y, '#4e4a44'); y++; if (P.r() < 0.5) x += P.r() < 0.5 ? 1 : -1; } }
  if (P.r() < 0.5) { const x = (P.r() < 0.5 ? 8 : 0) + 1 + ((P.r() * 5) | 0); P.px(x, 8, '#5a6b36'); P.px(x + 1, 8, '#6b7f3f'); P.px(x, 7, '#6b7f3f'); }
}
// sun-baked earth split into plates
function cracked(P) {
  P.fill('#806a4a');
  P.speck(['#77623f', '#8b7553', '#937d5a'], 24);
  for (let i = 0; i < 5; i++) {
    let x = (P.r() * 16) | 0, y = (P.r() * 16) | 0;
    const dx = P.r() < 0.5 ? 1 : -1;
    for (let k = 0; k < 6 + P.r() * 6; k++) {
      P.px(x, y, '#4e3f2c');
      if (P.r() < 0.5) x += dx; else y += 1;
      if (P.r() < 0.2) y -= 1;
    }
  }
  P.speck(['#a08a64'], 5);
}
// a ring of pale Zone mushrooms, some of them glowing faintly
function mushrooms(P) {
  P.r() < 0.5 ? mud(P) : green(P);
  P.ground?.();
  const glow = P.r() < 0.4;
  for (let i = 0; i < 6; i++) {
    const x = (P.r() * 12 + 2) | 0, y = (P.r() * 11 + 3) | 0, big = P.r() < 0.35;
    P.px(x + 1, y + 1, 'rgba(0,0,0,0.35)');
    P.px(x, y + 1, '#d8cfb8');
    const cap = glow ? '#7cc4b0' : P.r() < 0.5 ? '#a8483a' : '#b89a6a';
    P.rect(x - (big ? 1 : 0), y, big ? 3 : 2, 1, cap);
    if (big) P.px(x, y - 1, cap);
    P.px(x, y, glow ? '#c8f2e0' : '#e8dcc0');
  }
}
// bleached bones of something that didn't make it
function bones(P) {
  P.r() < 0.5 ? dirt(P) : ash(P);
  P.ground?.();
  const b = '#d8d0bc', s = '#a89f8c';
  const x = (P.r() * 7 + 2) | 0, y = (P.r() * 6 + 2) | 0;
  // skull
  P.rect(x, y, 4, 3, b); P.rect(x + 1, y + 3, 2, 1, b);
  P.px(x + 1, y + 1, '#2a2420'); P.px(x + 3, y + 1, '#2a2420'); P.rect(x, y + 3, 1, 1, s);
  // ribs and a long bone
  const rx = x + 5, ry = y + 2;
  P.rect(rx, ry, 1, 6, s);
  for (let k = 0; k < 3; k++) { P.rect(rx - 2, ry + 1 + k * 2, 5, 1, b); }
  P.line((P.r() * 4) | 0, 13, 6 + ((P.r() * 6) | 0), 11 + ((P.r() * 3) | 0), b);
  P.speck([s], 3);
}
// shattered glass glinting in the dirt
function glass(P) {
  P.r() < 0.5 ? asphalt(P) : dirt(P);
  for (let i = 0; i < 11; i++) {
    const x = (P.r() * 15) | 0, y = (P.r() * 15) | 0;
    P.px(x, y, '#7aa6ae');
    if (P.r() < 0.6) P.px(x + 1, y, '#a8d0d6');
    if (P.r() < 0.3) P.px(x, y + 1, '#5a868e');
  }
  P.speck(['#e8fbff'], 4);
}
// spilled oil, black with a dull sheen
function oil(P) {
  asphalt(P);
  const cx = 6 + ((P.r() * 4) | 0), cy = 6 + ((P.r() * 4) | 0);
  P.disc(cx, cy, 5, '#161618');
  P.disc(cx + 3, cy + 2, 3, '#161618');
  P.disc(cx - 1, cy - 1, 2, '#1f1d24');
  P.px(cx - 2, cy - 2, '#4a3a5a'); P.px(cx - 1, cy - 2, '#3a5a5a'); P.px(cx + 3, cy + 1, '#5a4a2a');
}
// wooden boards inside a shack or a nicer old house
function planks(P) {
  for (let y = 0; y < 16; y += 4) {
    P.rect(0, y, 16, 4, P.r() < 0.5 ? '#6a4a30' : '#735236');
    P.rect(0, y + 3, 16, 1, '#4a3322');
    const cut = (P.r() * 14 + 1) | 0;
    P.rect(cut, y, 1, 3, '#4a3322');
    P.px((P.r() * 15) | 0, y + 1, '#5a3e28');
  }
  P.speck(['#805c3e', '#5e4229'], 8);
}
// dirty square tiles, a few missing
function tiled(P) {
  for (let y = 0; y < 16; y += 4)
    for (let x = 0; x < 16; x += 4) {
      const gone = P.r() < 0.08;
      P.rect(x, y, 4, 4, '#5e5850');
      P.rect(x, y, 3, 3, gone ? '#4a443c' : ((x + y) / 4) % 2 ? '#a49c8c' : '#b6ae9e');
    }
  P.speck(['#7a7264', '#8a6a4a'], 8);
}
// a tangle of thorny bramble: you can push through it, slowly and scratched
function thorns(P) {
  dry(P);
  P.ground?.();
  for (let i = 0; i < 6; i++) {
    let x = (P.r() * 16) | 0, y = (P.r() * 16) | 0;
    for (let k = 0; k < 7; k++) {
      P.px(x, y, '#3a2a22');
      if (P.r() < 0.35) P.px(x + 1, y - 1, '#8a3a2a');
      x += P.r() < 0.5 ? 1 : -1; y += P.r() < 0.6 ? 1 : 0;
    }
  }
  P.speck(['#5a6b36', '#6e3226'], 6);
}
// two rusty rails on rotten sleepers; they follow their neighbours (see renderSector)
function railBed(P) {
  P.fill('#5e5245');
  P.speck(['#6e6254', '#4e4438', '#7a6e60'], 40);
}
function rails(P, n) {
  const horiz = (n.W || n.E) || (!n.N && !n.S);
  const arm = (dir) => {
    const v = dir === 'N' || dir === 'S';
    const [a, b] = dir === 'N' || dir === 'W' ? [0, 8] : [8, 16];
    for (let s = a + 1; s < b; s += 4) v ? P.rect(2, s, 12, 2, '#4a3424') : P.rect(s, 2, 2, 12, '#4a3424');
    if (v) { P.rect(4, a, 1, b - a, '#7a6a5e'); P.rect(11, a, 1, b - a, '#7a6a5e'); P.rect(5, a, 1, b - a, '#5a3a28'); P.rect(12, a, 1, b - a, '#5a3a28'); }
    else { P.rect(a, 4, b - a, 1, '#7a6a5e'); P.rect(a, 11, b - a, 1, '#7a6a5e'); P.rect(a, 5, b - a, 1, '#5a3a28'); P.rect(a, 12, b - a, 1, '#5a3a28'); }
  };
  if (n.N) arm('N');
  if (n.S) arm('S');
  if (n.W || (horiz && !n.E)) arm('W');
  if (n.E || (horiz && !n.W)) arm('E');
  if (!horiz && !n.N) arm('N');
  if (!horiz && !n.S) arm('S');
}

// ----- obstacles you can see past -----
// rusty drums, one of them leaking
function barrels(P) {
  P.r() < 0.5 ? dirt(P) : asphalt(P);
  P.ground?.();
  const spots = [[4, 4], [11, 5], [7, 11], [13, 12]].filter(() => P.r() < 0.8);
  if (!spots.length) spots.push([8, 8]);
  for (const [x, y] of spots) {
    const c = P.r() < 0.4 ? ['#7a3e26', '#9a5a30'] : P.r() < 0.5 ? ['#4e5a3a', '#6a7a4a'] : ['#8a7a3a', '#a89a4a'];
    P.disc(x + 1, y + 1, 3, 'rgba(0,0,0,0.4)');
    P.disc(x, y, 3, c[0]);
    P.disc(x, y, 2, c[1]);
    P.disc(x, y, 1, c[0]);
    P.px(x - 1, y - 2, '#c8b890');
    if (P.r() < 0.3) { P.px(x + 3, y + 2, '#86a232'); P.px(x + 4, y + 3, '#a8c040'); }
  }
}
// a low wall of sandbags: cover to hide behind, not a wall to see through
function sandbags(P) {
  dirt(P);
  P.ground?.();
  P.rect(0, 5, 16, 8, 'rgba(0,0,0,0.3)');
  for (let row = 0; row < 2; row++)
    for (let x = row ? -3 : 0; x < 16; x += 6) {
      const y = 4 + row * 4;
      P.rect(x + 1, y, 5, 4, row ? '#8a7a58' : '#9a8a66');
      P.rect(x + 1, y, 5, 1, '#b0a07a');
      P.px(x + 1, y + 3, '#6a5c42'); P.px(x + 5, y + 3, '#6a5c42');
    }
}
// an old power pole lying on its side or still standing, wires everywhere
function pylon(P) {
  dry(P);
  P.ground?.();
  P.line(9, 9, 15, 15, 'rgba(0,0,0,0.35)');
  P.rect(6, 6, 4, 4, '#3a2e24');
  P.rect(6, 6, 4, 1, '#5a4636');
  P.rect(2, 7, 12, 2, '#4d3f31');
  P.px(2, 7, '#8a8478'); P.px(13, 7, '#8a8478');
  P.line(0, 3, 15, 4, '#2a2622');
  if (P.r() < 0.6) P.line(0, 12, 15, 10, '#2a2622');
}
// a sinkhole: the ground fell into the old tunnels
function sinkhole(P) {
  dirt(P);
  P.disc(8, 8, 7, '#4a3e30');
  P.disc(8, 8, 6, '#2a221a');
  P.disc(8, 9, 4, '#140f0b');
  P.disc(8, 10, 2, '#050403');
  for (let i = 0; i < 5; i++) { const a = P.r() * 6.28; P.px(8 + Math.round(Math.cos(a) * 6), 8 + Math.round(Math.sin(a) * 6), '#77736c'); }
}

// ----- solid: block walking and sight -----
// a stack of crates
function crates(P) {
  P.r() < 0.5 ? floor(P) : dirt(P);
  P.ground?.();
  P.rect(2, 2, 14, 14, 'rgba(0,0,0,0.35)');
  for (const [x, y] of [[1, 1], [8, 1], [1, 8], [8, 8]]) {
    const c = P.r() < 0.5 ? '#8a6a40' : '#7a5c36';
    P.rect(x, y, 7, 7, c);
    P.rect(x, y, 7, 1, '#a8885a');
    P.rect(x, y + 6, 7, 1, '#5a4028');
    P.line(x, y, x + 6, y + 6, '#5a4028');
    P.px(x + 1, y + 1, '#c8b890');
  }
}
// tall metal shelving with whatever was left on it
function shelves(P) {
  floor(P);
  P.ground?.();
  P.rect(1, 2, 15, 13, 'rgba(0,0,0,0.35)');
  P.rect(0, 1, 15, 13, '#3a3c3e');
  for (let y = 2; y < 13; y += 4) {
    P.rect(1, y, 13, 3, '#2a2c2e');
    for (let x = 1; x < 14; x += 2) if (P.r() < 0.55) P.rect(x, y, 2, 2, ['#8a4a2a', '#6a7a5a', '#a89a6a', '#4a5a6a', '#c4a24a'][(P.r() * 5) | 0]);
  }
  P.rect(0, 1, 15, 1, '#5a5e60');
}
// a wall of nailed boards (shacks, barricades)
function plankWall(P) {
  for (let x = 0; x < 16; x += 4) {
    P.rect(x, 0, 4, 16, P.r() < 0.5 ? '#5e4430' : '#6a4e36');
    P.rect(x + 3, 0, 1, 16, '#3a2a1e');
    P.px(x + 1, 2, '#9a9ea0'); P.px(x + 1, 12, '#9a9ea0');
  }
  P.rect(0, 0, 16, 1, '#86664a');
  P.rect(0, 6, 16, 2, '#4e3826');
  P.speck(['#7a5a40', '#3a2a1e'], 8);
}
// a rusted shipping container
function container(P) {
  const c = [['#7a3a2a', '#8e4a36', '#5e2c20'], ['#3a4e5e', '#4a6070', '#2c3c48'], ['#4a5a3a', '#5c6e48', '#38462c']][(P.r() * 3) | 0];
  P.fill(c[0]);
  for (let x = 0; x < 16; x += 2) P.rect(x, 0, 1, 16, c[1]);
  P.rect(0, 0, 16, 1, c[1]);
  P.rect(0, 15, 16, 1, c[2]);
  P.speck(['#8a4a2a', '#9a5a30', '#3e2e24'], 16);
}

const DRAW = {
  Z: voidTile, X: bedrock,
  L: stairs, H: hatch, U: hull, C: chimney,
  '.': dirt, ',': dry, ';': green, '"': brush, T: tree, t: deadTree, k: log, '~': water(false), w: water(true), '%': mud, j: reeds,
  a: ash, s: scorched, o: rocks, r: rubble, '#': concrete, B: brick, v: vines, h: scrapWall, '=': floor, x: metal, e: furniture,
  _: asphalt, '-': lane, c: car, m: machine, p: dirt, f: dirt, R: rotPool, F: fire, D: tent,
  l: sidewalk, d: cracked, u: mushrooms, b: bones, G: glass, P: oil, N: planks, I: tiled, z: thorns, A: railBed,
  y: barrels, n: sandbags, E: pylon, O: sinkhole, g: crates, S: shelves, W: plankWall, K: container,
};

// Replay the original seeded tile painter once per variant. The ground
// callback splits its strokes without changing the order of random draws.
const separate = new Map();
const raised = 'ekcmjyngSDEuboz"FH';
function splitTile(ch, variant) {
  const key = ch + variant;
  if (!separate.has(key)) {
    const sprite = document.createElement('canvas'), base = document.createElement('canvas');
    sprite.width = sprite.height = base.width = base.height = T;
    const c = sprite.getContext('2d');
    const p = painter(c, 0, 0, (index[ch]+1)*7919 + variant*104729);
    p.ground = () => {
      base.getContext('2d').drawImage(sprite, 0, 0);
      c.clearRect(0, 0, T, T);
    };
    DRAW[ch](p);
    separate.set(key, {sprite, base});
  }
  return separate.get(key);
}

export function liftTiles(sec, cols, objects) {
  if (sec.camp) return;
  getAtlas();
  for (let i=0; i<sec.tiles.length; i++) {
    const ch = sec.tiles[i];
    if (!raised.includes(ch)) continue;
    const x = i%cols, y = Math.floor(i/cols);
    const {sprite} = splitTile(ch, hash(x,y)%VARIANTS);
    objects.push({sprite,left:x,top:y,w:1,h:1,depth:y+1,kind:'kboH'.includes(ch)?'low':'egSmyc'.includes(ch)?'solid':'prop'});
  }
}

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
// region {x, y, w, h} (in cells) draws only that part, into a canvas of that
// size: the map view builds the large atlas maps a piece at a time.
// Each transition is painted inside the lower-priority tile. Sampling world
// coordinates keeps the fringe continuous across the 32-cell cache boundaries.
const terrain = 'w~_sd.a%,;"';
const sides = [[0,-1],[1,0],[0,1],[-1,0]];
function contours(ctx,atlas,at,ch,x,y) {
  const rank = terrain.indexOf(ch);
  if (rank < 0) return;
  const wet = rank <= 1;
  for (const [dx,dy] of sides) {
    const other = at(x+dx,y+dy);
    if (!other || terrain.indexOf(other) <= rank) continue;
    const bank = wet && other !== '~';
    const grass = ',;"'.includes(other);
    const sx = hash(x+dx,y+dy)%VARIANTS*T, sy = index[other]*T;
    const along = (dx ? y : x)*T;
    const phase = (dx ? x : y)*3.1;
    for (let i=0;i<T;i+=2) {
      const t=along+i, seed=hash(x*T+(dx?0:i),y*T+(dy?0:i));
      const wave=Math.sin(t*.21+phase)+.7*Math.sin(t*.59+phase);
      const depth=Math.max(1,Math.round((bank?3:2)+wave+(seed%3-1)*.6));
      const u=dx ? (dx>0?T-depth:0) : i;
      const v=dy ? (dy>0?T-depth:0) : i;
      const w=dx?depth:2, h=dy?depth:2;
      ctx.drawImage(atlas,sx+u,sy+v,w,h,x*T+u,y*T+v,w,h);
      const px=x*T+u+(dx<0?depth:dx>0?-1:0);
      const py=y*T+v+(dy<0?depth:dy>0?-1:0);
      ctx.fillStyle=bank?'#28241dc9':wet?'#42676988':'#221d1445';
      ctx.fillRect(px,py,dx?1:2,dy?1:2);
      if (bank) {
        ctx.fillStyle = dy<0?'#523f2e':'#715937';
        ctx.fillRect(px-dx,py-dy,dx?1:2,dy?1:2);
        if (seed%4) {
          ctx.fillStyle='#92b3a5a8';
          ctx.fillRect(px-2*dx,py-2*dy,dx?1:2,dy?1:2);
        }
      } else if (grass && seed%3===0) {
        ctx.fillStyle=other===','?'#a69853':'#728749';
        ctx.fillRect(px-dx,py-dy,1,1+seed%2);
      }
    }
  }
}

export function renderSector({ objects, tiles, cols, rows, below, camp, layers, details, region }) {
  const a = getAtlas();
  const cv = document.createElement('canvas');
  const r = region && !camp ? region : { x: 0, y: 0, w: cols, h: rows };
  cv.width = r.w * T;
  cv.height = r.h * T;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.translate(-r.x * T, -r.y * T);
  // Hide legacy one-cell icons under custom props without changing movement or saved tiles.
  const ground = camp ? tiles.replace(/[Ttc]/g, ',').split('') : tiles;
  if (camp) for (const { x, y, tile } of props) {
    const i = y * cols + x;
    if (ground[i] === tile && tile !== 'w' && tile !== 'k') ground[i] = ',';
  }
  // the old camp's burnt patches, rubble and broken walls: drawn as plain ground
  // here, then paintCamp draws the walls as scrap fences and the rubble as heaps
  if (camp) calmGround(ground, cols, rows);
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : ground[y * cols + x]);
  // Infer a surface, never duplicate a neighbouring sprite under a prop.
  // A window needs the wall across its opening, not a random floor patch.
  const windows = new Set((details || []).filter(d=>d.type==='window').map(d=>d.y*cols+d.x));
  const under = (x, y) => {
    if (windows.has(y*cols+x)) {
      for (const [u,v] of [[1,0],[0,1]]) {
        const a=at(x-u,y-v), b=at(x+u,y+v);
        if (a && a===b && WALLS.includes(a)) return a;
      }
    }
    for (let d = 1; d <= 3; d++) {
      const n = {};
      for (const [dx, dy] of [[0, -d], [d, 0], [0, d], [-d, 0]]) { const c = at(x + dx, y + dy); if (c && '.,;"sarl_Ix=Nk%d~'.includes(c)) n[c] = (n[c] || 0) + 1; }
      const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
      if (best) return best[0];
    }
    return '.';
  };
  for (let y = r.y; y < Math.min(rows, r.y + r.h); y++)
    for (let x = r.x; x < Math.min(cols, r.x + r.w); x++) {
      let ch = at(x, y);
      if (objects && (ch === "T" || ch === "t")) ch = under(x,y);
      if (ch === '?') continue;
      if (ch === 'Q' || ch === 'J') ch = under(x, y);
      const row = index[ch] ?? index['.'];
      const v = hash(x, y) % VARIANTS;
      if (objects && !camp && raised.includes(ch)) ctx.drawImage(splitTile(ch,v).base,x*T,y*T);
      else ctx.drawImage(a, v * T, row * T, T, T, x * T, y * T, T, T);
      // open air on an upper floor: the ground far below, dim
      if (ch === 'Z' && below && below.length === tiles.length) {
        const bi = index[below[y * cols + x]] ?? index['.'];
        ctx.drawImage(a, v * T, bi * T, T, T, x * T, y * T, T, T);
        ctx.fillStyle = 'rgba(8,7,6,0.74)';
        ctx.fillRect(x * T, y * T, T, T);
      }
      if (ch === 'p' || ch === 'f' || ch === 'A') {
        const n = { N: at(x, y - 1) === ch, S: at(x, y + 1) === ch, W: at(x - 1, y) === ch, E: at(x + 1, y) === ch };
        ({ p: pipe, f: fence, A: rails })[ch](painter(ctx, x * T, y * T, hash(x, y)), n);
      }
      // walls cast a short shadow on what is south of them
      if (!WALLS.includes(ch) && WALLS.includes(at(x, y - 1))) { ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.fillRect(x * T, y * T, T, 4); }
      if (!WALLS.includes(ch) && WALLS.includes(at(x - 1, y))) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x * T, y * T, 2, T); }
      contours(ctx, a, at, ch, x, y);
    }
  if (camp) {
    paintCamp(ctx, at, rnd, hash, tiles, cols, objects);
    paintArk(ctx, at, tiles, cols, rows, objects);
    const draw = campLayer(tiles, cols, rnd, hash, objects);
    if (layers) layers.push(draw);
    else draw(ctx, T);
  }
  // props that reach into this piece (a prop may straddle two pieces)
  if (objects && details) details = details.filter(d => d.type !== "bigtree");
  drawDetails(ctx, region && details ? details.filter((d) => d.x < r.x + r.w && d.x + (d.w || 1) > r.x && d.y < r.y + r.h && d.y + (d.h || 1) > r.y) : details, T);
  return cv;
}

// one tile on its own, for the brush palette
export function tileSwatch(ch, size = 32) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = T;
  const ctx = cv.getContext('2d');
  const a = getAtlas();
  ctx.drawImage(a, 0, (index[ch] ?? 0) * T, T, T, 0, 0, T, T);
  if (ch === 'p' || ch === 'f' || ch === 'A') ({ p: pipe, f: fence, A: rails })[ch](painter(ctx, 0, 0, 1), { W: true, E: true });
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

// Joined walls share the same top plane. Project its corners away from the
// camera and draw only exposed masonry faces, leaving door gaps open.
export function wallLayer(sec,cols) {
  if(!sec || sec.camp) return null;
  const tiles=sec.tiles, wall='#BvhWCKU';
  const cells=new Set();
  for(let i=0;i<tiles.length;i++) if(wall.includes(tiles[i])) cells.add(i);
  const windows=new Set((sec.details||[]).filter(p=>p.type==='window').map(p=>p.y*cols+p.x));
  for (const i of windows) cells.add(i);
  if(!cells.size) return null;
  return (ctx,g,v,d)=>{
    if(!d) return;
    const a=getAtlas(), cx=(v.left+v.right)/2;
    const lift=.56*d, scale=1+d*.28/Math.max(7,v.bottom-v.top);
    const start=Math.max(0,Math.floor(v.left)-1), end=Math.min(cols,Math.ceil(v.right)+1);
    ctx.save();
    ctx.scale(g,g);
    ctx.lineWidth=.025;
    ctx.strokeStyle='#191920';
    const quad=(x,y,u,w,color)=>{
      ctx.fillStyle=color;
      ctx.beginPath();
      ctx.moveTo(x,y); ctx.lineTo(u,w);
      ctx.lineTo(cx+(u-cx)*scale,w-lift);ctx.lineTo(cx+(x-cx)*scale,y-lift);
      ctx.closePath();ctx.fill();ctx.stroke();
    };
    for(let y=Math.max(0,Math.floor(v.top));y<Math.min(tiles.length/cols,v.bottom+1);y++) {
      for(let x=start;x<end;x++) {
        const i=y*cols+x;
        if(!cells.has(i)) continue;
        const ch=windows.has(i)?'#':tiles[i], sx=cx+(x-cx)*scale;
        if(!cells.has(i+cols)) {
          ctx.fillStyle='#160f186b';
          ctx.fillRect(x+.09,y+1,1,.28*d);
          quad(x,y+1,x+1,y+1,ch==='B'||ch==='W'?'#573527':'#383438');
          ctx.fillStyle='#211b20';
          ctx.fillRect(x,y+1-.08*d,1,.08*d);
          ctx.fillStyle='#a18b68';
          ctx.fillRect(x+.09,y+1-.42*d,.055,.05*d);
          ctx.fillRect(x+.84,y+1-.42*d,.055,.05*d);
        }
        if(x<cx&&!cells.has(i+1)) quad(x+1,y,x+1,y+1,'#302831');
        if(x>cx&&!cells.has(i-1)) quad(x,y,x,y+1,'#776351');
        ctx.drawImage(a,(hash(x,y)%VARIANTS)*T,index[ch]*T,T,T,sx,y-lift,scale+.008,1.008);
        if(!cells.has(i+cols)) {
          ctx.fillStyle='#d3b88a88';
          ctx.fillRect(sx,y+1-lift-.055,scale,.055);
        }
      }
    }
    ctx.restore();
  };
}
