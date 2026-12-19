import { silhouette } from './exploration.js';
// Pictures of the Arca's new districts, painted once into the camp's ground
// (map.js renders the whole Ark at 16 px per cell, then cuts it in chunks).
// Original pixel art made in code, in the camp's palette: dark outlines, warm
// rust and wood, patched zinc. What and where comes from public/ark-scene.js;
// what moves (smoke, bulbs, washing, water) is public/ark-anim.js.
import { SCENE, DECOR, LINES, WALKS, TOWERS, WALLS, GRAFFITI, PLOTS, sceneOn, pieceShown } from './ark-scene.js';

const INK = '#241d20', WOOD = '#71412c', WOOD2 = '#8f5a36', WOODL = '#b07a48', RUST = '#a74a2e', RUSTD = '#6e3424', RUSTL = '#c9703f';
const GOLD = '#f4bb57', LIGHT = '#ffe0a2', STEEL = '#60767c', STEELL = '#8fa3a3', STEELD = '#3f4d52';
const SHADOW = 'rgba(20,12,14,0.38)';
// roof sheets: [base, dark ridge, light ridge]
const SHEETS = [
  ['#7d8987', '#5d6866', '#a3aca6'], // zinc
  ['#9a5634', '#6e3424', '#c27a4a'], // rusted
  ['#4f7f78', '#355b57', '#77a59b'], // old teal paint
  ['#a8823f', '#7a5a2a', '#cfa75c'], // ochre
  ['#8a4a3c', '#5e2f27', '#b06a54'], // red primer
  ['#6c6e48', '#4a4c30', '#8f9264'], // army tarp
];
const CLOTHES = ['#d9c7a0', '#b5533a', '#4f7f9a', '#c99a3e', '#6f8a4a', '#e6dcc4', '#8a5a8a'];

// ---------------------------------------------------------------- brush
export function brush(ctx, seed = 1) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rect = (x, y, w, h, c) => { if (w <= 0 || h <= 0) return; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const px = (x, y, c) => rect(x, y, 1, 1, c);
  const line = (x0, y0, x1, y1, c, n = 1) => {
    const d = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= d; i++) rect(x0 + ((x1 - x0) * i) / d, y0 + ((y1 - y0) * i) / d, n, n, c);
  };
  const oval = (cx, cy, rx, ry, c) => {
    for (let j = -ry; j <= ry; j++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)));
      rect(cx - w, cy + j, 2 * w + 1, 1, c);
    }
  };
  const text = (s, x, y, c, shadow) => {
    let cx = x;
    for (const ch of s.toUpperCase()) {
      const g = glyph(ch);
      if (g) for (let i = 0; i < g.length; i++) if (g[i] === '1') { if (shadow) px(cx + (i % 3) + 1, y + Math.floor(i / 3) + 1, shadow); px(cx + (i % 3), y + Math.floor(i / 3), c); }
      const mark = MARKS[ch];
      if (mark) for (const [u, v] of mark) px(cx + u, y + v, c);
      cx += 4;
    }
    return cx - x;
  };
  return { r, rect, px, line, oval, text, ctx };
}

// 3 × 5 letters for hand-painted signs
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '←': '001010111010001', '↑': '010111010010010',
  '→': '100010111010100', '↓': '010010010111010', '-': '000000111000000', '.': '000000000000010', '!': '010010010000010', ':': '000010000010000',
  "'": '010010000000000', '?': '110001010000010', '♥': '101111111010000',
};
const BASE = { Á: 'A', À: 'A', Â: 'A', Ã: 'A', É: 'E', Ê: 'E', Í: 'I', Ó: 'O', Ô: 'O', Õ: 'O', Ú: 'U', Ç: 'C' };
const MARKS = { Á: [[1, -1], [2, -2]], É: [[1, -1], [2, -2]], Í: [[1, -1], [2, -2]], Ó: [[1, -1], [2, -2]], Ú: [[1, -1], [2, -2]], Ê: [[0, -1], [1, -2], [2, -1]], Â: [[0, -1], [1, -2], [2, -1]], Ô: [[0, -1], [1, -2], [2, -1]], Ã: [[0, -2], [1, -1], [2, -2]], Õ: [[0, -2], [1, -1], [2, -2]], Ç: [[1, 5]] };
const glyph = (ch) => FONT[BASE[ch] || ch];
export const textWidth = (s) => s.length * 4 - 1;

const hash = (x, y) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
};

// ---------------------------------------------------------------- pieces
// Every painter gets the brush and the piece's box in pixels: X, Y (top-left
// of the footprint), W, H. Tall things reach above Y.

// corrugated sheet: vertical ridges, a dark outline, nails
function sheet(b, x, y, w, h, [f, d, l], nails = true) {
  b.rect(x, y, w, h, INK);
  b.rect(x + 1, y + 1, w - 2, h - 2, f);
  for (let i = x + 2; i < x + w - 1; i += 3) { b.rect(i, y + 1, 1, h - 2, d); b.rect(i - 1, y + 1, 1, h - 2, l); }
  if (nails) for (let i = x + 2; i < x + w - 2; i += 5) { b.px(i, y + 2, LIGHT); b.px(i, y + h - 3, '#d8c8a0'); }
}
// rust streaks running down from nails
function streaks(b, x, y, w, h, n) {
  for (let i = 0; i < n; i++) {
    const u = x + 1 + Math.floor(b.r() * (w - 2)), v = y + Math.floor(b.r() * h * 0.5), l = 2 + Math.floor(b.r() * h * 0.5);
    b.rect(u, v, 1, Math.min(l, y + h - v - 1), b.r() < 0.6 ? 'rgba(120,50,26,0.75)' : 'rgba(70,30,20,0.6)');
  }
}
function windowLit(b, x, y, w = 6, h = 5, lit = true) {
  b.rect(x - 1, y - 1, w + 2, h + 2, INK);
  b.rect(x, y, w, h, lit ? GOLD : '#3a4448');
  if (lit) { b.rect(x, y, w, 1, LIGHT); b.rect(x, y + h - 1, w, 1, '#c88a3a'); }
  b.rect(x + Math.floor(w / 2), y, 1, h, INK);
  b.rect(x, y + Math.floor(h / 2), w, 1, INK);
}
function door(b, x, y, w = 6, h = 10, c = WOOD) {
  b.rect(x - 1, y - 1, w + 2, h + 1, INK);
  b.rect(x, y, w, h, c);
  for (let i = x + 1; i < x + w; i += 2) b.rect(i, y, 1, h, 'rgba(0,0,0,0.25)');
  b.px(x + w - 2, y + Math.floor(h / 2), GOLD);
}
function barrel(b, x, y, c = '#3f6f72') {
  b.oval(x + 5, y + 11, 5, 2, SHADOW);
  b.rect(x, y, 9, 11, INK);
  b.rect(x + 1, y + 1, 7, 9, c);
  b.rect(x + 1, y + 3, 7, 1, INK); b.rect(x + 1, y + 7, 7, 1, INK);
  b.rect(x + 2, y + 1, 1, 9, 'rgba(255,240,200,0.25)');
  b.oval(x + 4, y + 1, 3, 1, STEELL);
}
function crate(b, x, y, s = 9) {
  b.rect(x + 1, y + 1, s, s, SHADOW);
  b.rect(x, y, s, s, INK);
  b.rect(x + 1, y + 1, s - 2, s - 2, WOOD2);
  b.line(x + 1, y + 1, x + s - 2, y + s - 2, WOODL);
  b.line(x + s - 2, y + 1, x + 1, y + s - 2, WOODL);
}
function tire(b, x, y, rx = 5, ry = 3) {
  b.oval(x, y, rx, ry, INK);
  b.oval(x, y, rx - 1, ry - 1, '#2e2a2a');
  b.oval(x, y, Math.max(1, rx - 3), Math.max(1, ry - 2), '#4a4038');
}
function flame(b, x, y, s = 1) {
  b.oval(x, y, 4 * s, 2 * s, '#ff91221a');
  b.rect(x - 2 * s, y - 4 * s, 5 * s, 4 * s, '#fa5623');
  b.rect(x - s, y - 6 * s, 3 * s, 4 * s, '#ffbc32');
  b.rect(x, y - 3 * s, s, 2 * s, '#fff797');
}

// A shack of corrugated sheets: patched roof seen from above and the front
// wall with its door and a lit window. The roof overhangs the footprint.
function shack(b, X, Y, W, H, v, hut = false) {
  const front = 14, top = Y - 8, roofH = H - front + 8;
  b.rect(X + 4, Y + H - 3, W, 6, SHADOW);
  if (hut) for (const sx of [X + 3, X + W - 5, X + Math.floor(W / 2)]) { b.rect(sx, Y + H - 4, 3, 7, INK); b.rect(sx + 1, Y + H - 4, 1, 7, WOOD); }
  // front wall: planks or upright sheets
  const wy = Y + H - front - (hut ? 3 : 0);
  b.rect(X + 1, wy, W - 2, front, INK);
  const wall = v % 2 ? SHEETS[(v + 3) % 6] : [WOOD, '#5a3322', WOOD2];
  for (let i = X + 2; i < X + W - 2; i += 3) { b.rect(i, wy + 1, 3, front - 2, wall[0]); b.rect(i, wy + 1, 1, front - 2, wall[2]); b.rect(i + 2, wy + 1, 1, front - 2, wall[1]); }
  streaks(b, X + 2, wy + 1, W - 4, front - 2, 3);
  const dx = X + (v % 3 === 1 ? W - 12 : 5);
  door(b, dx, wy + 3, 6, front - 3, v % 2 ? '#5d3a2a' : '#3e4a4c');
  const wx = dx > X + W / 2 ? X + 5 : X + W - 13;
  if (W >= 56 || Math.abs(wx - dx) > 8) windowLit(b, wx, wy + 4, 6, 5, (v + X) % 3 !== 0);
  if (v % 4 === 2) { b.rect(wx - 2, wy + 10, 10, 3, INK); b.rect(wx - 1, wy + 10, 8, 2, '#6f8a4a'); b.px(wx + 1, wy + 9, '#c9703f'); b.px(wx + 4, wy + 9, '#e8c04a'); } // a window box of herbs
  // roof: two to four sheets of different metal, a patch, a weight on top
  const n = Math.max(2, Math.round(W / 22));
  let sx = X;
  for (let i = 0; i < n; i++) {
    const w = i === n - 1 ? X + W - sx : Math.round(W / n + (b.r() - 0.5) * 6);
    sheet(b, sx, top + (i % 2), w + 1, roofH - (i % 2), SHEETS[(v * 2 + i * 3 + (X >>> 4)) % 6]);
    sx += w;
  }
  streaks(b, X, top, W, roofH, Math.round(W / 6));
  const pw = 8 + Math.floor(b.r() * 8), pxx = X + 4 + Math.floor(b.r() * (W - pw - 8)), pyy = top + 3 + Math.floor(b.r() * Math.max(1, roofH - 12));
  sheet(b, pxx, pyy, pw, 7, SHEETS[(v + 4) % 6]);
  // eave: a light lip and its shadow on the wall
  b.rect(X - 1, top + roofH - 1, W + 2, 2, INK);
  b.rect(X, top + roofH - 1, W, 1, '#c9b48c');
  b.rect(X + 1, top + roofH + 1, W - 2, 2, 'rgba(0,0,0,0.35)');
  if (v % 3 === 0) { tire(b, X + W - 10, top + 6, 4, 3); }
  else if (v % 3 === 1) { b.oval(X + 8, top + 7, 3, 2, INK); b.oval(X + 8, top + 6, 2, 1, '#8a857a'); }
  // stovepipe (its smoke is in ark-anim.js) or an antenna
  const c = chimneyOf(['shack', X >>> 4, Y >>> 4, W >>> 4, H >>> 4, v]);
  if (c) {
    const cx = Math.round(c[0] * 16), cy = Math.round(c[1] * 16);
    b.rect(cx - 2, cy, 5, top + 8 - cy, INK); b.rect(cx - 1, cy + 1, 3, top + 7 - cy, '#4a4544'); b.rect(cx - 1, cy + 1, 1, top + 7 - cy, '#7a706a');
    b.rect(cx - 3, cy - 1, 7, 2, INK); b.rect(cx - 2, cy - 1, 5, 1, '#5e5754');
  } else {
    b.line(X + W - 8, top + 4, X + W - 8, top - 10, INK); b.line(X + W - 11, top - 7, X + W - 5, top - 7, INK); b.line(X + W - 10, top - 4, X + W - 6, top - 4, INK);
  }
  if (hut) {
    // nets and floats hung on the hut's side
    for (let i = 0; i < 5; i++) b.line(X + W - 1, wy + 2 + i * 2, X + W + 5, wy + 4 + i * 2, '#a89c7a');
    for (const [u, v2] of [[X + W + 2, wy + 3], [X + W + 4, wy + 9]]) { b.rect(u, v2, 3, 3, INK); b.rect(u, v2, 2, 2, '#e0663a'); }
  }
}
// the chimney of a shack, in cells, if it has one (shared with the smoke)
export function chimneyOf([k, x, y, w, h, v]) {
  if ((k !== 'shack' && k !== 'bar' && k !== 'hut') || v % 2 === 1 && k === 'shack' && w < 5) return null;
  return [x + w - 0.9 - (v % 3) * 0.6, y - 1.25];
}

function stall(b, X, Y, W, H, v) {
  const tarp = [SHEETS[2], SHEETS[3], SHEETS[4], SHEETS[5]][v % 4];
  b.rect(X + 3, Y + H - 2, W, 5, SHADOW);
  // counter with goods
  b.rect(X, Y + 12, W, H - 12, INK);
  b.rect(X + 1, Y + 13, W - 2, H - 14, WOOD);
  for (let i = X + 2; i < X + W - 1; i += 4) b.rect(i, Y + 14, 1, H - 16, '#5a3322');
  b.rect(X + 1, Y + 13, W - 2, 2, WOODL);
  const goods = [['#e0663a', '#abcf4e', '#ffbc39'], ['#8a857a', '#5d6866', '#c27a4a'], ['#d9c7a0', '#a8823f', '#6f8a4a'], ['#c0c8c0', '#9aa29d', '#d4caad']][v % 4];
  for (let i = X + 3; i < X + W - 4; i += 5) { b.rect(i, Y + 9, 4, 4, INK); b.rect(i, Y + 9, 3, 3, goods[(i >>> 2) % 3]); }
  // poles and a sloped tarp awning
  for (const px of [X + 1, X + W - 3]) { b.rect(px, Y - 10, 2, 24, INK); b.rect(px, Y - 10, 1, 24, WOOD2); }
  for (let j = 0; j < 12; j++) {
    const ext = Math.floor(j / 3);
    b.rect(X - 2 - ext, Y - 12 + j, W + 4 + ext * 2, 1, INK);
    for (let i = X - 1 - ext; i < X + W + 1 + ext; i++) b.px(i, Y - 12 + j, (Math.floor((i - X) / 6) + v) % 2 ? tarp[0] : tarp[2]);
  }
  b.rect(X - 5, Y - 1, W + 10, 2, INK);
  for (let i = X - 4; i < X + W + 4; i += 4) b.rect(i, Y, 3, 2, tarp[1]);
  b.rect(X + 6, Y - 6, 6, 3, '#e8dcc0'); // a patch
  b.rect(X + Math.floor(W / 2), Y + 1, 1, 3, INK); b.rect(X + Math.floor(W / 2) - 1, Y + 4, 3, 3, GOLD); // hanging lamp
  if (v % 2 === 0) crate(b, X + W - 2, Y + H - 6, 8);
}

function bar(b, X, Y, W, H, v) {
  shack(b, X, Y, W, H, 2);
  // the sign on the roof and tables outside
  const s = 'BOTECO', w = textWidth(s) + 6, sx = X + Math.floor((W - w) / 2), sy = Y - 18;
  for (const p of [sx + 2, sx + w - 4]) { b.rect(p, sy + 8, 2, 8, INK); }
  b.rect(sx, sy, w, 10, INK); b.rect(sx + 1, sy + 1, w - 2, 8, '#d9c7a0');
  b.text(s, sx + 3, sy + 3, '#a8322a');
  for (const [tx, ty] of [[X + 4, Y + H + 4], [X + W - 18, Y + H + 6]]) {
    b.oval(tx + 6, ty + 5, 7, 2, SHADOW);
    b.oval(tx + 5, ty + 2, 5, 3, INK); b.oval(tx + 5, ty + 2, 4, 2, WOOD2); b.rect(tx + 4, ty + 4, 2, 4, INK);
    b.px(tx + 3, ty + 1, '#7ab07a'); b.px(tx + 6, ty + 1, '#e8c04a');
    for (const d of [-7, 9]) { b.oval(tx + 5 + d, ty + 4, 2, 1, INK); b.rect(tx + 5 + d, ty + 5, 1, 3, INK); }
  }
  barrel(b, X - 9, Y + H - 9, '#7a3a2a');
  barrel(b, X - 4, Y + H - 4, '#3f6f72');
}

function watertower(b, X, Y, W, H, v) {
  const cx = X + W / 2;
  b.oval(cx + 8, Y + H - 2, W / 2 + 6, 7, SHADOW);
  // legs of old rail, braced with crosses
  const legs = [X + 4, X + 18, X + W - 21, X + W - 7];
  for (const lx of legs) { b.rect(lx, Y - 6, 4, H + 4, INK); b.rect(lx + 1, Y - 6, 2, H + 4, '#5e4a40'); b.rect(lx + 1, Y - 6, 1, H + 4, '#8a6a58'); }
  for (let k = 0; k < 2; k++) {
    const y0 = Y - 4 + k * 24, y1 = y0 + 22;
    b.line(legs[0] + 2, y0, legs[3] + 2, y1, INK, 2); b.line(legs[3] + 2, y0, legs[0] + 2, y1, INK, 2);
    b.line(legs[0] + 2, y0, legs[3] + 2, y1, '#7a5a48'); b.line(legs[3] + 2, y0, legs[0] + 2, y1, '#7a5a48');
  }
  // ladder up the side
  for (let j = Y - 34; j < Y + H - 2; j += 4) b.rect(X + W - 4, j, 6, 1, INK);
  b.rect(X + W - 4, Y - 34, 1, H + 32, INK); b.rect(X + W + 1, Y - 34, 1, H + 32, INK);
  // the tank: a riveted drum with a cone roof
  const tx = X - 2, tw = W + 4, ty = Y - 46, th = 40;
  b.rect(tx, ty, tw, th, INK);
  for (let i = 0; i < tw - 2; i++) {
    const k = i / (tw - 2), c = k < 0.18 ? '#c27a4a' : k < 0.55 ? '#9a5634' : k < 0.85 ? '#7a3f26' : '#5a2c1c';
    b.rect(tx + 1 + i, ty + 1, 1, th - 2, c);
  }
  for (const yy of [ty + 9, ty + 20, ty + 31]) { b.rect(tx + 1, yy, tw - 2, 1, '#4a2418'); for (let i = tx + 3; i < tx + tw - 2; i += 4) b.px(i, yy - 1, '#d89a6a'); }
  streaks(b, tx + 1, ty + 1, tw - 2, th - 2, 14);
  // a teal patch, the painted drop and the word
  b.rect(tx + 6, ty + 22, 12, 8, INK); b.rect(tx + 7, ty + 23, 10, 6, '#4f7f78');
  const dx = Math.round(cx) + 4, dy = ty + 11;
  for (let j = 0; j < 8; j++) { const w = j < 3 ? j : j < 6 ? 3 : 7 - j + 1; b.rect(dx - w, dy + j, w * 2 + 1, 1, '#d8ecec'); }
  b.text('ÁGUA', Math.round(cx) - 7, ty + 24, '#e8dcc4');
  for (let j = 0; j < 9; j++) b.rect(tx + 2 + j * 2, ty - 9 + j, tw - 4 - j * 4, 1, j === 0 ? INK : j < 3 ? '#c27a4a' : j % 2 ? '#8a4a2c' : '#9a5634');
  b.rect(tx - 1, ty - 1, tw + 2, 2, INK);
  b.rect(Math.round(cx) - 1, ty - 14, 2, 6, INK); b.rect(Math.round(cx), ty - 16, 6, 3, '#b5533a');
  // pipe down to a tap, a bucket and the wet ground
  b.rect(X + 9, ty + th, 3, Y + H - 6 - ty - th, INK); b.rect(X + 10, ty + th, 1, Y + H - 6 - ty - th, STEELL);
  b.rect(X + 7, Y + H - 7, 7, 3, INK); b.px(X + 8, Y + H - 4, '#9ad0e0');
  b.oval(X + 11, Y + H + 3, 8, 3, 'rgba(60,90,100,0.6)');
  b.rect(X + 6, Y + H - 2, 7, 6, INK); b.rect(X + 7, Y + H - 1, 5, 4, STEEL); b.rect(X + 7, Y + H - 1, 5, 1, '#9ad0e0');
  // the chalk level marks
  for (let j = 0; j < 4; j++) b.rect(tx + tw - 9, ty + 6 + j * 7, 4, 1, '#e8e0cc');
}

function crane(b, X, Y, W, H, v) {
  b.rect(X + 2, Y + H - 4, W + 4, 6, SHADOW);
  // concrete base blocks
  b.rect(X + 2, Y + H - 14, W - 4, 14, INK); b.rect(X + 3, Y + H - 13, W - 6, 12, '#8a867b'); b.rect(X + 3, Y + H - 13, W - 6, 2, '#aba89b');
  for (let i = X + 5; i < X + W - 4; i += 6) b.px(i, Y + H - 8, '#5a5951');
  // lattice mast
  const mx = X + W / 2 - 5, top = Y - 54;
  b.rect(mx, top, 10, Y + H - 14 - top, INK);
  b.rect(mx + 1, top, 1, Y + H - 14 - top, '#d6a23a'); b.rect(mx + 8, top, 1, Y + H - 14 - top, '#b8862e');
  for (let j = top; j < Y + H - 16; j += 7) { b.line(mx + 1, j, mx + 8, j + 7, '#c8942e'); b.line(mx + 8, j, mx + 1, j + 7, '#8a6420'); }
  // the jib reaching west over the yard, a counterweight east
  const jy = top + 2, jx0 = X - 40, jx1 = X + W + 10;
  b.rect(jx0, jy, jx1 - jx0, 7, INK);
  b.rect(jx0 + 1, jy + 1, jx1 - jx0 - 2, 1, '#d6a23a'); b.rect(jx0 + 1, jy + 5, jx1 - jx0 - 2, 1, '#b8862e');
  for (let i = jx0 + 1; i < jx1 - 6; i += 6) b.line(i, jy + 1, i + 6, jy + 5, '#c8942e');
  b.rect(jx1 - 9, jy - 2, 9, 11, INK); b.rect(jx1 - 8, jy - 1, 7, 9, '#5a5951');
  b.line(mx + 5, top - 10, jx0 + 2, jy, INK); b.line(mx + 5, top - 10, jx1 - 4, jy, INK); b.rect(mx + 4, top - 12, 3, 12, INK);
  b.rect(mx - 4, top + 10, 12, 9, INK); b.rect(mx - 3, top + 11, 10, 7, '#6c6e48'); windowLit(b, mx - 1, top + 12, 4, 3, true);
  // chain, hook and a hanging engine block
  const hx = jx0 + 10;
  b.rect(hx, jy + 7, 1, 30, '#3a3434');
  for (let j = jy + 8; j < jy + 37; j += 2) b.px(hx + 1, j, STEELL);
  const ex = hx - 8, ey = jy + 37;
  b.rect(ex + 2, ey + 22, 18, 4, SHADOW);
  b.rect(ex, ey, 18, 12, INK); b.rect(ex + 1, ey + 1, 16, 10, '#5d6866');
  for (let i = 0; i < 4; i++) { b.oval(ex + 3 + i * 4, ey + 3, 1, 1, '#2a2a2a'); }
  b.rect(ex + 1, ey + 8, 16, 1, '#a3aca6'); b.rect(ex + 6, ey + 11, 6, 3, INK);
}

function scaffold(b, X, Y, W, H, v) {
  b.rect(X + 6, Y + H - 4, W + 8, 7, SHADOW);
  const top = Y - 60, pl = [X + 3, X + W - 5];
  for (const x of pl) { b.rect(x, top, 3, Y + H - top, INK); b.rect(x + 1, top, 1, Y + H - top, STEELL); }
  for (const x of [X + 10, X + W - 12]) { b.rect(x, top + 6, 2, Y + H - top - 8, INK); b.rect(x, top + 6, 1, Y + H - top - 8, STEEL); }
  for (let j = top + 8; j < Y + H - 4; j += 14) {
    b.rect(X + 2, j, W - 4, 2, INK); b.rect(X + 3, j, W - 6, 1, '#9aa29d');
    b.line(pl[0] + 2, j + 2, pl[1], j + 13, '#6f7774'); b.line(pl[1], j + 2, pl[0] + 2, j + 13, '#525a58');
  }
  // ladder
  for (let j = top + 10; j < Y + H; j += 3) b.rect(X + W / 2 - 3, j, 6, 1, WOOD2);
  // the platform with a rail, a dish and a telescope
  b.rect(X - 4, top - 2, W + 8, 6, INK); b.rect(X - 3, top - 1, W + 6, 4, WOOD2);
  for (let i = X - 3; i < X + W + 3; i += 4) b.rect(i, top - 1, 1, 4, WOOD);
  for (const x of [X - 4, X + W + 3]) b.rect(x, top - 10, 1, 9, INK);
  b.rect(X - 4, top - 10, W + 8, 1, INK);
  b.oval(X + W - 10, top - 14, 11, 8, INK); b.oval(X + W - 10, top - 14, 10, 7, '#c8ccc6'); b.oval(X + W - 11, top - 15, 7, 4, '#e4e2d6');
  b.line(X + W - 10, top - 14, X + W - 2, top - 24, INK); b.rect(X + W - 3, top - 26, 3, 3, '#a8443a');
  b.rect(X + W - 12, top - 6, 4, 6, INK);
  b.line(X + 4, top - 4, X + 14, top - 14, INK, 3); b.line(X + 5, top - 5, X + 13, top - 13, '#b8862e', 1);
  b.rect(X + 3, top - 3, 4, 4, INK);
  b.rect(X + W / 2 - 1, top - 20, 1, 10, INK); b.rect(X + W / 2, top - 20, 7, 4, '#4f7f9a'); // a little flag
}

function containers(b, X, Y, W, H, v) {
  const col = [['#8a3f2c', '#5e2a1e', '#b0573c'], ['#3f6f72', '#2a4b4e', '#5a9094'], ['#a8823f', '#7a5a2a', '#cfa75c']];
  b.rect(X + 4, Y + H - 2, W, 6, SHADOW);
  const box = (x, y, w, h, c, label) => {
    b.rect(x, y, w, h, INK); b.rect(x + 1, y + 1, w - 2, h - 2, c[0]);
    for (let i = x + 2; i < x + w - 2; i += 2) b.rect(i, y + 2, 1, h - 4, i % 4 ? c[1] : c[2]);
    b.rect(x + 1, y + 1, w - 2, 1, c[2]); b.rect(x + 1, y + h - 2, w - 2, 1, c[1]);
    b.rect(x + w - 8, y + 2, 1, h - 4, INK); b.rect(x + w - 5, y + 3, 1, h - 6, '#d8c8a0');
    streaks(b, x + 1, y + 1, w - 2, h - 2, Math.round(w / 8));
    if (label) { b.rect(x + 4, y + 4, textWidth(label) + 4, 9, INK); b.rect(x + 5, y + 5, textWidth(label) + 2, 7, '#e8dcc4'); b.text(label, x + 6, y + 6, INK); }
  };
  box(X, Y + 4, W, H - 4, col[v % 3], v ? null : 'ARQ 2');
  box(X + 6, Y - 14, W - 10, 20, col[(v + 1) % 3], v ? 'ARQ 7' : null);
  b.rect(X + 6, Y + 5, W - 10, 2, 'rgba(0,0,0,0.35)');
}

function fieldtent(b, X, Y, W, H, v) {
  b.rect(X + 6, Y + H - 2, W, 6, SHADOW);
  // guy ropes and stakes
  for (const [a, c] of [[X - 8, Y + H + 2], [X + W + 7, Y + H + 2], [X - 6, Y - 6], [X + W + 5, Y - 6]]) { b.line(a, c, a < X ? X : X + W, Y + 4, '#bfa77a'); b.rect(a - 1, c - 1, 2, 3, WOOD); }
  // a ridge tent seen from above: the far slope in light, the near one in shade
  const ridge = Y + 8, top = Y - 6, foot = Y + H + 1;
  for (let y = top; y < foot; y++) {
    const far = y < ridge, k = far ? (y - top) / (ridge - top) : (y - ridge) / (foot - ridge);
    const c = far ? (k < 0.15 ? '#b8aa88' : '#e4d8b8') : (k < 0.1 ? '#f0e6cc' : k > 0.85 ? '#a89a78' : '#cfc2a0');
    const inset = far ? Math.round((1 - k) * 3) : Math.round(k * 2);
    b.rect(X - 2 + inset, y, W + 4 - inset * 2, 1, INK);
    b.rect(X - 1 + inset, y, W + 2 - inset * 2, 1, c);
  }
  b.rect(X - 2, ridge - 1, W + 4, 2, INK); b.rect(X, ridge - 1, W, 1, '#fff4dc');
  for (let i = X + 8; i < X + W - 4; i += 14) { b.rect(i, top + 2, 1, ridge - top - 3, '#c8ba98'); b.rect(i, ridge + 1, 1, foot - ridge - 2, '#b0a280'); }
  // the faded cross on the far slope, a patch, a stain
  const cx = X + Math.floor(W / 2) - 8, cy = top + 1;
  b.rect(cx - 2, cy, 6, 12, 'rgba(178,58,46,0.6)'); b.rect(cx - 6, cy + 3, 14, 5, 'rgba(178,58,46,0.6)');
  b.rect(cx, cy + 4, 2, 2, 'rgba(240,230,210,0.55)');
  b.rect(X + W - 24, ridge + 4, 9, 6, '#b5a074'); b.rect(X + W - 23, ridge + 5, 7, 1, '#9a8a64');
  b.oval(X + 22, foot - 6, 5, 2, 'rgba(120,100,70,0.35)');
  // the front flap tied open, a lamp inside
  const fx = X + W - 16, fy = foot - 12;
  b.rect(fx - 1, fy, 12, 13, INK); b.rect(fx, fy + 1, 10, 12, '#6a5232'); b.rect(fx + 2, fy + 4, 6, 9, '#c89a52'); b.rect(fx + 4, fy + 5, 2, 2, '#ffe0a2');
  b.line(fx, fy + 1, fx - 4, fy + 11, '#e8dcc0', 2); b.line(fx + 10, fy + 1, fx + 13, fy + 11, '#e8dcc0', 2);
  // a stretcher and a basin outside
  b.rect(X + 2, foot + 2, 20, 6, INK); b.rect(X + 3, foot + 3, 18, 4, '#d8d0bc'); b.rect(X + 3, foot + 3, 4, 4, '#f0ead8');
  b.oval(X + 30, foot + 5, 4, 2, INK); b.oval(X + 30, foot + 4, 3, 1, '#9ab0b4');
}

function coop(b, X, Y, W, H, v) {
  b.rect(X + 3, Y + H - 2, W, 4, SHADOW);
  // the hutch
  b.rect(X + 1, Y - 2, 14, 18, INK); b.rect(X + 2, Y + 4, 12, 11, WOOD); b.rect(X + 2, Y + 4, 12, 1, WOODL);
  for (let j = 0; j < 6; j++) b.rect(X - j * 0 + 1, Y - 3 + j, 14, 1, j % 2 ? RUST : '#c27a4a');
  b.rect(X + 6, Y + 9, 4, 6, '#2a1e1a');
  // the wire run
  b.rect(X + 15, Y + 2, W - 16, H - 3, 'rgba(60,50,40,0.25)');
  for (let i = X + 15; i < X + W; i += 3) b.rect(i, Y + 2, 1, H - 3, 'rgba(200,200,190,0.55)');
  for (let j = Y + 2; j < Y + H; j += 3) b.rect(X + 15, j, W - 16, 1, 'rgba(200,200,190,0.45)');
  b.rect(X + W - 1, Y + 1, 1, H - 2, INK);
  chicken(b, X + 20, Y + 14, 0); chicken(b, X + 25, Y + 20, 1);
}
function chicken(b, x, y, v) {
  b.oval(x + 1, y + 2, 3, 1, SHADOW);
  b.rect(x - 2, y - 3, 6, 4, INK); b.rect(x - 1, y - 2, 4, 3, v % 2 ? '#e8dcc4' : '#b5653a');
  b.rect(x + (v ? -3 : 3), y - 5, 2, 3, INK); b.px(x + (v ? -3 : 3), y - 6, '#d8322a'); b.px(x + (v ? -4 : 5), y - 4, GOLD);
  b.px(x, y + 1, GOLD); b.px(x + 2, y + 1, GOLD);
}

function scrap(b, X, Y, W, H, v) {
  b.oval(X + W / 2 + 3, Y + H - 2, W / 2 + 4, 5, SHADOW);
  const cx = X + W / 2, n = Math.round(W * H / 18);
  for (let i = 0; i < n; i++) {
    const t = b.r(), x = X + 2 + b.r() * (W - 10), y = Y + H - 6 - b.r() * (H - 2) * (1 - Math.abs(x + 4 - cx) / (W / 2 + 4));
    if (t < 0.25) tire(b, x + 4, y + 2, 5, 3);
    else if (t < 0.5) { const w = 6 + b.r() * 10; b.rect(x, y - 3, w, 5, INK); b.rect(x + 1, y - 2, w - 2, 3, SHEETS[Math.floor(b.r() * 6)][0]); }
    else if (t < 0.65) { b.line(x, y, x + 10, y - 6, INK, 2); b.line(x, y - 1, x + 10, y - 7, STEELL); }
    else if (t < 0.8) { b.rect(x, y - 5, 7, 7, INK); b.rect(x + 1, y - 4, 5, 5, RUST); }
    else { b.oval(x + 4, y, 4, 4, INK); b.oval(x + 4, y, 3, 3, '#8a857a'); b.oval(x + 4, y, 1, 1, INK); }
  }
  if (v === 1) { b.oval(cx, Y + 2, 7, 3, INK); b.oval(cx, Y + 1, 6, 2, '#e4e2d6'); b.oval(cx, Y + 1, 4, 1, '#b8c0bc'); } // a bathtub on top
  if (v === 2) { b.rect(cx - 6, Y - 6, 12, 8, INK); b.rect(cx - 5, Y - 5, 10, 6, '#3f6f72'); b.rect(cx - 3, Y - 4, 6, 3, '#2a3a3c'); } // an old television
}

function engines(b, X, Y, W, H, v) {
  for (let i = 0; i < Math.floor(W / 16); i++) {
    const x = X + i * 16 + 1, y = Y + 6 + (i % 2) * 4;
    b.rect(x + 2, y + 12, 14, 3, SHADOW);
    b.rect(x, y, 14, 12, INK); b.rect(x + 1, y + 1, 12, 10, i % 2 ? '#5d6866' : '#6f6a60');
    for (let k = 0; k < 3; k++) b.oval(x + 3 + k * 4, y + 3, 1, 1, '#2a2a2a');
    b.rect(x + 1, y + 7, 12, 1, '#a3aca6');
    b.text(String(i + 1), x + 5, y - 7, '#e8e0cc', INK);
  }
  tire(b, X + W - 3, Y + H - 3, 5, 3); tire(b, X + W - 3, Y + H - 6, 5, 3);
}

function smokestack(b, X, Y, W, H, v) {
  b.oval(X + 10, Y + 14, 7, 3, SHADOW);
  barrel(b, X + 3, Y + 4, '#4a4544');
  b.rect(X + 6, Y - 38, 5, 44, INK); b.rect(X + 7, Y - 38, 3, 44, '#5e5754'); b.rect(X + 7, Y - 38, 1, 44, '#8a817a');
  for (let j = Y - 34; j < Y + 4; j += 9) b.rect(X + 5, j, 7, 2, INK);
  b.rect(X + 4, Y - 41, 9, 3, INK); b.rect(X + 5, Y - 41, 7, 1, '#6f6a60');
  b.px(X + 8, Y + 9, '#fa5623'); b.px(X + 6, Y + 10, GOLD);
}

function catcher(b, X, Y, W, H, v) {
  barrel(b, X + 3, Y + 12, '#3f6f72'); barrel(b, X + 15, Y + 14, '#7a3a2a');
  for (const x of [X + 1, X + W - 3]) { b.rect(x, Y - 10, 2, 26, INK); }
  // a tarp stretched as a funnel
  for (let j = 0; j < 12; j++) {
    const w = W + 6 - j * 2.2;
    b.rect(X + W / 2 - w / 2, Y - 10 + j, w, 1, j === 0 ? INK : v % 2 ? (j % 3 ? '#4f7f9a' : '#355b6a') : (j % 3 ? '#6c6e48' : '#4a4c30'));
  }
  b.rect(X + W / 2 - 1, Y + 2, 3, 10, INK); b.rect(X + W / 2, Y + 2, 1, 10, '#9ad0e0');
}

function arcade(b, X, Y, W, H, v) {
  b.rect(X + 4, Y + 13, 13, 4, SHADOW);
  b.rect(X + 2, Y - 14, 12, 30, INK);
  b.rect(X + 3, Y - 13, 10, 28, '#2e3f6a'); b.rect(X + 3, Y - 13, 2, 28, '#4a63a0');
  b.rect(X + 3, Y - 13, 10, 4, '#d8322a'); b.rect(X + 4, Y - 12, 8, 2, GOLD);
  b.rect(X + 4, Y - 7, 8, 7, INK); b.rect(X + 5, Y - 6, 6, 5, '#1a2a2a'); b.px(X + 6, Y - 4, '#8fd18a'); b.px(X + 9, Y - 5, '#8fd18a'); b.line(X + 5, Y - 6, X + 10, Y - 2, '#5a7a7a');
  b.rect(X + 3, Y + 1, 10, 3, '#1c2440'); b.px(X + 5, Y + 1, '#d8322a'); b.px(X + 9, Y + 2, GOLD); b.px(X + 11, Y + 2, '#4ad8ff');
  b.rect(X + 5, Y + 8, 6, 2, '#5a5a5a');
}

function board(b, X, Y, W, H, v) {
  b.rect(X + 3, Y + 13, 12, 3, SHADOW);
  for (const x of [X + 2, X + 12]) { b.rect(x, Y - 6, 2, 21, INK); b.rect(x, Y - 6, 1, 21, WOOD2); }
  b.rect(X, Y - 10, 16, 15, INK); b.rect(X + 1, Y - 9, 14, 13, '#5a3a22');
  for (const [x, y, c] of [[2, -8, '#e8dcc4'], [8, -8, '#d9c7a0'], [4, -3, '#f0e0a0'], [10, -2, '#e8dcc4']]) { b.rect(X + x, Y + y, 5, 5, c); b.px(X + x + 2, Y + y, '#a8322a'); b.rect(X + x + 1, Y + y + 2, 3, 1, '#8a857a'); }
}

function jukebox(b, X, Y, W, H, v) {
  b.rect(X + 3, Y + 12, 12, 4, SHADOW);
  b.rect(X + 1, Y - 6, 14, 19, INK); b.rect(X + 2, Y - 5, 12, 17, '#6a3a2a');
  b.oval(X + 8, Y, 4, 4, INK); b.oval(X + 8, Y, 3, 3, '#3a3434'); b.px(X + 8, Y, STEELL);
  b.rect(X + 3, Y + 6, 10, 2, '#d8c8a0'); b.rect(X + 2, Y - 5, 12, 2, '#c27a4a');
  b.rect(X + 3, Y + 9, 10, 3, INK); b.rect(X + 4, Y + 10, 4, 1, '#d8322a');
  b.line(X + 13, Y + 10, X + 17, Y + 14, '#3a3434');
}

function pump(b, X, Y, W, H, v) {
  b.oval(X + 8, Y + 12, 8, 4, '#3a3530'); b.oval(X + 8, Y + 11, 7, 3, '#6f6a60'); b.oval(X + 8, Y + 11, 5, 2, '#4a6a70');
  b.rect(X + 6, Y - 8, 5, 18, INK); b.rect(X + 7, Y - 7, 3, 16, '#3a4448'); b.rect(X + 7, Y - 7, 1, 16, '#6f7774');
  b.line(X + 9, Y - 7, X + 16, Y - 12, INK, 2); b.rect(X + 2, Y - 3, 5, 2, INK);
  b.rect(X + 3, Y - 1, 1, 6, '#9ad0e0');
}

function memorial(b, X, Y, W, H, v) {
  b.rect(X + 3, Y + 12, W, 4, SHADOW);
  b.rect(X, Y - 4, W, 17, INK); b.rect(X + 1, Y - 3, W - 2, 15, '#8a867b');
  for (let i = X + 1; i < X + W - 1; i += 8) { b.rect(i, Y - 3, 1, 15, '#6a675e'); b.rect(i + 1, Y + 4, 7, 1, '#6a675e'); }
  // photos, names and ribbons
  for (let i = X + 3; i < X + W - 6; i += 7) {
    const k = hash(i, Y) % 4;
    b.rect(i, Y - 1, 5, 6, '#e8e0cc'); b.rect(i + 1, Y, 3, 3, ['#6a5a4a', '#8a7a6a', '#4a5a6a', '#7a6a5a'][k]);
    b.rect(i + 1, Y + 7, 4, 1, '#3a3434');
    if (k % 2) { b.line(i + 5, Y - 4, i + 6, Y + 6, '#c0452e'); }
  }
}

function bench(b, X, Y, W, H, v) {
  b.rect(X + 3, Y + 12, W, 4, SHADOW);
  if (v === 1) {
    // a workbench: vise, files, a radio without its lid, a lamp
    b.rect(X, Y, W, 13, INK); b.rect(X + 1, Y + 1, W - 2, 5, WOOD2); b.rect(X + 1, Y + 1, W - 2, 1, WOODL);
    for (const x of [X + 2, X + W - 4]) b.rect(x, Y + 6, 2, 8, INK);
    b.rect(X + 4, Y - 3, 6, 5, INK); b.rect(X + 5, Y - 2, 4, 3, STEEL);
    b.rect(X + 13, Y - 1, 8, 4, INK); b.rect(X + 14, Y, 6, 2, '#4f7f78');
    for (let i = 0; i < 3; i++) b.rect(X + 23 + i * 2, Y + 1, 1, 4, STEELL);
    b.line(X + W - 6, Y, X + W - 3, Y - 8, INK); b.rect(X + W - 6, Y - 10, 5, 3, GOLD);
    b.rect(X + 3, Y + 7, W - 6, 1, '#5a3322');
    const s = 'CONSERTOS';
    b.rect(X - 1, Y - 16, textWidth(s) + 4, 9, INK); b.rect(X, Y - 15, textWidth(s) + 2, 7, '#d9c7a0'); b.text(s, X + 1, Y - 14, '#2a4b4e');
  } else {
    b.rect(X + 1, Y + 4, W - 2, 6, INK); b.rect(X + 2, Y + 5, W - 4, 3, WOOD2); b.rect(X + 2, Y + 5, W - 4, 1, WOODL);
    for (const x of [X + 3, X + W - 5]) b.rect(x, Y + 9, 2, 4, INK);
  }
}

function rack(b, X, Y, W, H, v) {
  b.rect(X + 2, Y + 12, W, 3, SHADOW);
  for (const x of [X + 1, X + W - 3]) { b.rect(x, Y - 8, 2, 21, INK); b.rect(x, Y - 8, 1, 21, WOOD2); }
  b.rect(X + 1, Y - 7, W - 2, 1, INK); b.rect(X + 1, Y - 1, W - 2, 1, INK);
  for (let i = X + 5; i < X + W - 5; i += 5) for (const y of [Y - 6, Y]) {
    b.rect(i, y, 3, 7, INK); b.rect(i + 1, y + 1, 1, 5, (i + y) % 3 ? '#b8b0a0' : '#c8a070'); b.px(i + 1, y + 6, '#8a857a');
  }
}

function firepit(b, X, Y, W, H, v) {
  for (let i = 0; i < 10; i++) b.oval(X + 8 + Math.round(6 * Math.cos(i * 0.63)), Y + 10 + Math.round(3 * Math.sin(i * 0.63)), 2, 1, i % 2 ? INK : '#82705a');
  b.line(X + 3, Y + 11, X + 13, Y + 8, '#4a2a1a', 2); b.line(X + 3, Y + 8, X + 13, Y + 11, '#5a3322', 2);
  b.oval(X + 8, Y + 10, 3, 1, '#ff7a2a');
  for (const d of [-1, 1]) b.line(X + 8, Y - 8, X + 8 + d * 8, Y + 12, WOOD, 1);
  b.rect(X + 8, Y - 7, 1, 6, INK); b.oval(X + 8, Y - 1, 3, 2, INK); b.rect(X + 5, Y - 3, 7, 2, '#3a3434');
}

function kiln(b, X, Y, W, H, v) {
  b.oval(X + 18, Y + 26, 14, 5, SHADOW);
  for (let j = 0; j < 20; j++) { const w = Math.round(13 * Math.sqrt(1 - ((j - 20) / 21) ** 2)); b.rect(X + 16 - w, Y + 6 + j, w * 2, 1, j < 2 ? INK : j < 6 ? '#c27a4a' : '#9a5634'); }
  b.rect(X + 3, Y + 25, 26, 2, INK);
  for (let i = 0; i < 9; i++) b.rect(X + 6 + (i * 7) % 20, Y + 9 + (i * 5) % 14, 3, 2, '#7a3f26');
  b.oval(X + 16, Y + 21, 5, 4, INK); b.oval(X + 16, Y + 22, 4, 3, '#ff8a2a'); b.oval(X + 16, Y + 23, 2, 1, '#fff097');
  b.rect(X + 22, Y + 2, 4, 8, INK); b.rect(X + 23, Y + 2, 2, 8, '#7a3f26');
  crate(b, X - 2, Y + 18, 7);
}

function totem(b, X, Y, W, H, v) {
  // the compost heap and its guardian
  b.oval(X + 2, Y + 10, 9, 5, '#4a3424'); b.oval(X + 1, Y + 8, 8, 4, '#5a4028');
  for (let i = 0; i < 8; i++) b.px(X - 5 + ((i * 7) % 13), Y + 6 + ((i * 3) % 5), i % 2 ? '#7a9a4a' : '#c8a060');
  const gx = X + 11, gy = Y + 2;
  b.oval(gx + 2, gy + 11, 4, 1, SHADOW);
  b.rect(gx - 2, gy + 3, 6, 8, INK); b.rect(gx - 1, gy + 4, 4, 6, '#3f6fa0');
  b.rect(gx - 1, gy + 2, 4, 3, '#e8c8a0'); b.rect(gx - 1, gy + 4, 4, 3, '#e8e0cc');
  b.px(gx, gy + 3, INK); b.px(gx + 2, gy + 3, INK); b.rect(gx - 1, gy + 4, 4, 1, '#3a2a20'); // that moustache
  for (let j = 0; j < 5; j++) b.rect(gx - 1 + j * 0.4, gy - 3 + j, 4 - j * 0.8, 1, '#c8322a');
  b.line(gx - 1, gy + 5, gx + 2, gy + 8, GOLD);
}

const PIECES = { shack, stall, bar, watertower, crane, scaffold, containers, fieldtent, coop, scrap, engines, smokestack, catcher, arcade, board, jukebox, pump, memorial, bench, rack, firepit, kiln, totem, hut: (b, X, Y, W, H, v) => shack(b, X, Y, W, H, v, true) };

// ---------------------------------------------------------------- decor
const DECORS = {
  // logs stacked against the weather under a scrap of tarp
  woodpile(b, X, Y, v) {
    b.rect(X + 1, Y + 12, 18, 4, SHADOW);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) {
      const x = X + 1 + i * 4 + r * 2, y = Y + 10 - r * 4;
      b.oval(x + 2, y + 2, 2, 2, INK); b.oval(x + 2, y + 2, 1, 1, v % 2 ? '#c9a06a' : '#b48a56'); b.px(x + 2, y + 2, '#7a5636');
    }
    if (v !== 1) { b.rect(X, Y, 12, 6, INK); b.rect(X + 1, Y + 1, 10, 4, v ? '#4f6f8a' : '#6c6e48'); b.oval(X + 3, Y + 1, 2, 1, '#8a857a'); }
    b.line(X + 17, Y + 2, X + 13, Y + 12, WOOD); b.rect(X + 16, Y + 1, 3, 2, STEELL); // an axe leaning on it
  },
  // a heap of the old world: a door, a wheel, pipes, a doll's leg
  junk(b, X, Y, v) {
    b.oval(X + 9, Y + 12, 10, 3, SHADOW);
    b.rect(X + 1, Y + 4, 9, 8, INK); b.rect(X + 2, Y + 5, 7, 6, ['#e6dcc4', '#9a5634', '#4f7f78'][v % 3]); b.px(X + 7, Y + 7, '#8a857a');
    tire(b, X + 13, Y + 9, 4, 3);
    b.line(X + 3, Y + 2, X + 17, Y + 5, INK); b.line(X + 3, Y + 1, X + 17, Y + 4, STEEL);
    b.line(X + 9, Y + 12, X + 18, Y + 10, '#a74a2e');
    if (v === 2) { b.rect(X + 15, Y + 1, 2, 4, '#e8b8a0'); b.px(X + 15, Y + 5, '#e8b8a0'); }
    b.px(X + 11, Y + 3, '#c9a03e');
  },
  // a stump with an axe in it, rings showing
  stump(b, X, Y, v) {
    b.oval(X + 8, Y + 11, 7, 3, SHADOW);
    b.oval(X + 8, Y + 9, 6, 4, INK); b.oval(X + 8, Y + 9, 5, 3, '#6a4a2c'); b.oval(X + 8, Y + 8, 5, 3, '#c9a06a'); b.oval(X + 8, Y + 8, 3, 2, '#b48a56'); b.px(X + 8, Y + 8, '#7a5636');
    b.line(X + 9, Y + 7, X + 14, Y + 1, WOOD2); b.rect(X + 7, Y + 6, 4, 2, STEELL);
    if (v) for (let i = 0; i < 4; i++) b.rect(X + 1 + i * 3, Y + 13 + (i % 2), 2, 1, '#c9a06a'); // chips
  },
  tires(b, X, Y, v) {
    for (const [dx, dy] of [[4, 10], [12, 7]].slice(0, v === 2 ? 1 : 2)) {
      tire(b, X + dx, Y + dy, 5, 3);
      b.oval(X + dx, Y + dy - 1, 3, 1, '#4a3424');
      for (let i = 0; i < 4; i++) b.line(X + dx - 2 + i, Y + dy - 1, X + dx - 3 + i * 2, Y + dy - 5 - (i % 2) * 2, i % 2 ? '#8aa84a' : '#5a7a34');
      if (v === 1) b.px(X + dx, Y + dy - 6, '#e0663a');
    }
  },
  sign(b, X, Y, v, o) {
    const lines = o?.text || ['?'], w = Math.max(...lines.map(textWidth)) + 6, h = lines.length * 7 + 3;
    b.rect(X + 7, Y - h + 6, 2, h + 8, INK); b.rect(X + 7, Y - h + 6, 1, h + 8, WOOD2);
    const sx = X + 8 - Math.floor(w / 2), sy = Y - h;
    b.rect(sx + 2, sy + 2, w, h, SHADOW);
    b.rect(sx, sy, w, h, INK); b.rect(sx + 1, sy + 1, w - 2, h - 2, ['#d09548', '#c9b48c', '#9a5634', '#8a867b'][v % 4]);
    lines.forEach((l, i) => b.text(l, sx + 3, sy + 3 + i * 7, v % 4 === 2 ? '#e8e0cc' : '#2a1e1a'));
    b.px(sx + w - 3, sy + h - 3, '#5a3322');
  },
  days(b, X, Y, v) {
    b.rect(X + 2, Y - 10, 2, 24, INK); b.rect(X + 22, Y - 10, 2, 24, INK);
    b.rect(X - 2, Y - 20, 30, 16, INK); b.rect(X - 1, Y - 19, 28, 14, '#2e3a2e');
    b.text('DIAS', X + 1, Y - 17, '#e8e0cc'); b.text('SEM', X + 1, Y - 11, '#e8e0cc');
    b.rect(X + 17, Y - 18, 8, 10, '#e8e0cc'); b.text('3', X + 19, Y - 16, '#2a1e1a');
    b.line(X + 16, Y - 9, X + 25, Y - 18, '#c0452e'); b.line(X + 16, Y - 17, X + 25, Y - 8, '#c0452e');
    for (let i = 0; i < 5; i++) b.rect(X + 2 + i * 3, Y - 3, 1, 4, '#e8e0cc');
    b.line(X + 1, Y - 1, X + 15, Y - 2, '#e8e0cc');
  },
  cots(b, X, Y, v) {
    b.rect(X + 2, Y + 12, 26, 3, SHADOW);
    b.rect(X, Y + 3, 26, 9, INK); b.rect(X + 1, Y + 4, 24, 7, STEELL); b.rect(X + 2, Y + 5, 22, 5, '#e8e0cc'); b.rect(X + 3, Y + 5, 5, 5, '#f4efe0');
    if (v) b.rect(X + 10, Y + 5, 14, 5, '#9aa86a');
    for (const x of [X + 1, X + 23]) b.rect(x, Y + 11, 2, 3, INK);
  },
  candles(b, X, Y, v) {
    for (let i = 0; i < 4 + v; i++) {
      const x = X + 3 + ((i * 5 + v * 3) % 11), y = Y + 6 + ((i * 3) % 7), h = 3 + (i % 3);
      b.oval(x + 1, y + 1, 4, 2, 'rgba(255,170,60,0.18)');
      b.rect(x, y - h, 2, h, '#efe6cc'); b.px(x, y - h - 1, GOLD); b.px(x + 1, y - h - 2, '#fff1a0');
    }
    b.rect(X + 2, Y + 11, 5, 3, '#e8e0cc'); b.px(X + 3, Y + 12, '#c0452e'); // a flower in a can
  },
  animals(b, X, Y, v) {
    if (v === 0 || v === 2) {
      // a big spotted pig with too many ears
      b.oval(X + 10, Y + 13, 10, 2, SHADOW);
      b.oval(X + 9, Y + 8, 9, 5, INK); b.oval(X + 9, Y + 8, 8, 4, v ? '#d8a090' : '#c88a7a'); b.oval(X + 7, Y + 6, 4, 2, '#e8b8a8');
      b.oval(X + 3, Y + 9, 2, 1, '#5a3a32'); b.oval(X + 13, Y + 7, 2, 2, '#8a5a4a');
      b.rect(X + 17, Y + 5, 5, 6, INK); b.rect(X + 18, Y + 6, 4, 4, '#d8a090'); b.px(X + 21, Y + 8, INK);
      b.px(X + 18, Y + 4, '#c88a7a'); b.px(X + 20, Y + 4, '#c88a7a'); b.px(X + 22, Y + 5, '#c88a7a');
      for (const x of [X + 4, X + 8, X + 12, X + 15]) b.rect(x, Y + 12, 2, 2, INK);
    } else {
      // a goat with one horn
      b.oval(X + 9, Y + 14, 8, 2, SHADOW);
      b.rect(X + 2, Y + 5, 14, 7, INK); b.rect(X + 3, Y + 6, 12, 5, '#d8d0bc'); b.rect(X + 3, Y + 6, 12, 1, '#efe8d6');
      b.rect(X + 14, Y + 1, 6, 6, INK); b.rect(X + 15, Y + 2, 4, 4, '#c8c0aa'); b.px(X + 18, Y + 3, INK);
      b.line(X + 16, Y + 1, X + 14, Y - 3, '#8a7a5a'); b.rect(X + 18, Y + 6, 1, 3, '#d8d0bc');
      for (const x of [X + 3, X + 6, X + 11, X + 14]) b.rect(x, Y + 11, 1, 4, INK);
    }
  },
  chickens(b, X, Y, v) { chicken(b, X + 4, Y + 8, 0); chicken(b, X + 11, Y + 12, 1); chicken(b, X + 15, Y + 5, v); b.px(X + 8, Y + 13, GOLD); b.px(X + 1, Y + 12, GOLD); },
  puddle(b, X, Y, v) {
    const w = 7 + v * 2;
    b.oval(X + 8, Y + 9, w + 1, 4, 'rgba(40,34,30,0.55)');
    b.oval(X + 8, Y + 9, w, 3, '#4c5a60'); b.oval(X + 7, Y + 8, w - 3, 2, '#62747a');
    b.rect(X + 4, Y + 8, 4, 1, '#a8c0c4'); b.px(X + 12, Y + 10, '#a8c0c4');
  },
  oil(b, X, Y, v) {
    b.oval(X + 8, Y + 8, 7 + v, 4, 'rgba(18,16,18,0.55)'); b.oval(X + 10, Y + 9, 4, 2, 'rgba(10,10,12,0.5)');
    b.rect(X + 6, Y + 7, 3, 1, 'rgba(90,120,140,0.5)'); b.px(X + 10, Y + 8, 'rgba(140,90,140,0.5)');
  },
  rubble(b, X, Y, v) {
    for (let i = 0; i < 9; i++) {
      const x = X + 1 + ((i * 7 + v * 5) % 14), y = Y + 4 + ((i * 5 + v) % 9), s = 2 + (i % 3);
      b.rect(x + 1, y + 1, s, s - 1, SHADOW); b.rect(x, y, s, s - 1, i % 3 ? '#8a867b' : '#9a5a44'); b.px(x, y, '#b8b4a8');
    }
    b.line(X + 2, Y + 12, X + 9, Y + 6, '#6a3a2a', 1);
  },
  nets(b, X, Y, v) {
    for (const x of [X, X + 22]) { b.rect(x, Y - 8, 2, 22, INK); b.rect(x, Y - 8, 1, 22, WOOD2); }
    b.line(X + 1, Y - 7, X + 23, Y - 7, INK);
    for (let i = 0; i < 6; i++) b.line(X + 3 + i * 3, Y - 6, X + 4 + i * 3.4, Y + 9, '#a89c7a');
    for (let j = 0; j < 5; j++) b.line(X + 2, Y - 4 + j * 3, X + 21, Y - 4 + j * 3 + (j % 2), 'rgba(190,180,150,0.8)');
    for (const [u, w] of [[X + 6, Y + 8], [X + 16, Y + 9]]) { b.rect(u, w, 3, 3, INK); b.rect(u, w, 2, 2, v ? '#e0663a' : '#e8e0cc'); }
  },
  boat(b, X, Y, v) {
    const c = [['#6a4a2a', '#8f5a36'], ['#3f6f72', '#5a9094'], ['#8a3f2c', '#b0573c']][v % 3];
    b.oval(X + 12, Y + 11, 14, 3, 'rgba(10,20,24,0.45)');
    for (let j = 0; j < 9; j++) { const w = Math.round(12 * Math.sqrt(1 - ((j - 4) / 5) ** 2)); b.rect(X + 12 - w - 2, Y + 2 + j, (w + 2) * 2, 1, j === 0 || j === 8 ? INK : c[j < 3 ? 1 : 0]); }
    b.rect(X + 2, Y + 4, 20, 4, '#5a3a22'); b.rect(X + 5, Y + 4, 2, 4, WOOD2); b.rect(X + 15, Y + 4, 2, 4, WOOD2);
    b.line(X + 9, Y + 6, X + 20, Y + 14, WOOD2); // an oar
    b.line(X + 22, Y + 4, X + 30, Y + 1, '#c8c0a0');
  },
  ferry(b, X, Y, v) {
    // a raft of drums and planks on a rope across the river
    b.line(X - 40, Y + 6, X + 70, Y + 6, '#3a2a20');
    b.rect(X + 2, Y + 14, 36, 4, 'rgba(10,20,24,0.45)');
    for (let i = 0; i < 4; i++) { b.oval(X + 5 + i * 9, Y + 14, 4, 2, INK); b.oval(X + 5 + i * 9, Y + 13, 3, 1, i % 2 ? RUST : '#3f6f72'); }
    b.rect(X, Y, 38, 12, INK);
    for (let i = X + 1; i < X + 37; i += 4) { b.rect(i, Y + 1, 3, 10, WOOD2); b.rect(i, Y + 1, 1, 10, WOODL); }
    for (const x of [X + 2, X + 34]) b.rect(x, Y - 6, 2, 8, INK);
    b.rect(X + 2, Y - 6, 34, 1, '#a89c7a');
    crate(b, X + 22, Y + 1, 8);
  },
  cart(b, X, Y, v) {
    b.rect(X + 2, Y + 11, 24, 3, SHADOW);
    b.rect(X, Y + 2, 20, 9, INK); b.rect(X + 1, Y + 3, 18, 7, WOOD2);
    for (let i = X + 4; i < X + 19; i += 4) b.rect(i, Y + 3, 1, 7, '#5a3322');
    b.oval(X + 9, Y + 11, 4, 4, INK); b.oval(X + 9, Y + 11, 2, 2, WOOD);
    b.line(X + 19, Y + 6, X + 28, Y + 8, INK); b.line(X + 19, Y + 9, X + 28, Y + 11, INK);
    if (v % 2) { b.rect(X + 3, Y - 1, 6, 4, '#a8823f'); b.rect(X + 10, Y, 6, 3, '#6f8a4a'); } else { tire(b, X + 8, Y + 2, 5, 2); }
  },
  crates(b, X, Y, v) { crate(b, X, Y + 5); if (v !== 1) crate(b, X + 9, Y + 7, 8); if (v === 2) crate(b, X + 4, Y - 3, 8); },
  barrels(b, X, Y, v) { barrel(b, X, Y + 3, ['#3f6f72', '#7a3a2a', '#6c6e48'][v % 3]); barrel(b, X + 8, Y + 5, ['#7a3a2a', '#4a4544', '#3f6f72'][v % 3]); },
};

// ---------------------------------------------------------------- lines, walks, walls
// a wire hanging between two points: y offset in px at t ∈ [0, 1]
export const sag = (x1, y1, x2, y2) => (t) => 6 + 8 * Math.sin(Math.PI * t) * Math.min(1, Math.hypot(x2 - x1, y2 - y1) / 8);
function hung(b, kind, x1, y1, x2, y2) {
  const X1 = x1 * 16 + 8, Y1 = y1 * 16 - 8, X2 = x2 * 16 + 8, Y2 = y2 * 16 - 8, s = sag(x1, y1, x2, y2);
  for (const [x, y] of [[X1, Y1], [X2, Y2]]) { b.rect(x - 1, y - 2, 3, 22, INK); b.rect(x, y - 2, 1, 22, WOOD2); b.oval(x + 1, y + 20, 3, 1, SHADOW); }
  const n = Math.max(1, Math.round(Math.max(Math.abs(X2 - X1), Math.abs(Y2 - Y1))));
  for (let i = 0; i <= n; i++) { const t = i / n; b.px(X1 + (X2 - X1) * t, Y1 + (Y2 - Y1) * t + s(t) - 6, kind === 'lights' ? '#2a2224' : '#cfc3a2'); }
  if (kind === 'lights') for (const [x, y] of bulbs(x1, y1, x2, y2)) { b.px(x * 16, y * 16 - 1, '#2a2224'); b.rect(x * 16, y * 16, 2, 2, '#d8a040'); b.px(x * 16, y * 16, '#ffe8a0'); }
}
// bulbs along a string of lights, in cells (shared with ark-anim.js)
export function bulbs(x1, y1, x2, y2) {
  const s = sag(x1, y1, x2, y2), d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(d * 1.6)), out = [];
  for (let i = 1; i < n; i++) { const t = i / n; out.push([x1 + 0.5 + (x2 - x1) * t, y1 - 0.5 + (y2 - y1) * t + (s(t) - 3) / 16]); }
  return out;
}
// clothes pegged on a washing line (drawn by ark-anim.js, which sways them)
export function clothes(x1, y1, x2, y2) {
  const s = sag(x1, y1, x2, y2), d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(d * 1.2)), out = [];
  for (let i = 1; i < n; i++) {
    const t = i / n, h = hash(Math.round(x1 * 7 + i), Math.round(y1 * 5 + i));
    out.push({ x: x1 + 0.5 + (x2 - x1) * t, y: y1 - 0.5 + (y2 - y1) * t + (s(t) - 6) / 16, c: CLOTHES[h % CLOTHES.length], w: 4 + (h >>> 4) % 4, h: 5 + (h >>> 7) % 5, p: h % 97 });
  }
  return out;
}

function duckboard(b, x, y, dir) {
  const X = x * 16, Y = y * 16;
  b.rect(X, Y, 16, 16, '#3c4a4c');
  if (dir === 'h') { for (let i = 0; i < 16; i += 4) { b.rect(X + i, Y + 2, 3, 12, INK); b.rect(X + i, Y + 3, 3, 10, (i + x) % 8 ? WOOD2 : WOOD); b.px(X + i + 1, Y + 4, WOODL); } b.rect(X, Y + 1, 16, 1, '#3a2a20'); b.rect(X, Y + 14, 16, 1, '#3a2a20'); }
  else { for (let j = 0; j < 16; j += 4) { b.rect(X + 2, Y + j, 12, 3, INK); b.rect(X + 3, Y + j, 10, 3, (j + y) % 8 ? WOOD2 : WOOD); b.px(X + 4, Y + j + 1, WOODL); } }
  b.rect(X + 2, Y + 15, 14, 2, 'rgba(0,0,0,0.3)');
}

// the bridge: planks across, rope rails on posts, barrels under it
function bridge(b, at, cols) {
  let x0 = 999, x1 = -1;
  for (let x = 110; x < 134; x++) if (at(x, 113) === 'k') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  if (x1 < 0) return;
  const X0 = x0 * 16, X1 = (x1 + 1) * 16, Y0 = 112 * 16, Y1 = 115 * 16;
  for (let x = X0 + 6; x < X1 - 6; x += 18) for (const y of [Y0 + 2, Y1 - 4]) { b.oval(x + 4, y + 4, 6, 3, 'rgba(10,20,24,0.45)'); b.oval(x + 4, y + 2, 5, 3, INK); b.oval(x + 4, y + 1, 4, 2, x % 36 ? RUST : '#3f6f72'); }
  for (let x = X0; x < X1; x += 4) { const h = hash(x, 7) % 5; b.rect(x, Y0 + 1, 4, Y1 - Y0 - 2, INK); b.rect(x, Y0 + 2, 3, Y1 - Y0 - 4, ['#8f5a36', '#7a4a2a', '#9c6a40', '#71412c', '#a07048'][h]); b.px(x + 1, Y0 + 4, '#5a3322'); b.px(x + 1, Y1 - 6, '#5a3322'); }
  for (const y of [Y0 + 1, Y1 - 3]) { b.rect(X0, y, X1 - X0, 2, '#4a2a1a'); }
  for (let x = X0 + 2; x < X1; x += 24) for (const y of [Y0 - 6, Y1 - 8]) { b.rect(x, y, 3, 10, INK); b.rect(x + 1, y, 1, 10, WOODL); }
  for (const y of [Y0 - 5, Y1 - 7]) for (let x = X0 + 2; x < X1 - 22; x += 24) for (let i = 0; i < 24; i++) b.px(x + i, y + Math.round(3 * Math.sin(Math.PI * i / 24)), '#cfc3a2');
}

// rails of split wood instead of the Zone's wire fence
function fence(b, at, x, y) {
  const X = x * 16, Y = y * 16, f = (u, v) => at(u, v) === 'f';
  b.rect(X, Y, 16, 16, '#5a4c38');
  for (let i = 0; i < 5; i++) b.px(X + (hash(x, y + i) % 16), Y + (hash(x + i, y) % 16), '#6e5e44');
  const post = (u, v) => { b.rect(u, v, 4, 12, INK); b.rect(u + 1, v + 1, 2, 10, WOOD2); b.px(u + 1, v + 1, WOODL); };
  if (f(x - 1, y) || f(x + 1, y)) {
    for (const o of [3, 8]) { b.rect(X, Y + o, 16, 3, INK); b.rect(X, Y + o + 1, 16, 1, (x + o) % 3 ? WOOD2 : WOOD); }
    b.rect(X, Y + 13, 16, 2, SHADOW);
    if (x % 2 === 0) post(X + 6, Y);
  } else {
    b.rect(X + 6, Y, 4, 16, INK); b.rect(X + 7, Y, 2, 16, WOOD2); b.rect(X + 10, Y, 2, 16, SHADOW);
    if (y % 2 === 0) post(X + 6, Y + 2);
  }
}

// the palisade: sharpened stakes and sheets of scrap
function palisade(b, at, tiles, cols) {
  for (const [wx, wy, ww, wh] of WALLS) {
    const cells = [];
    for (let x = wx; x < wx + ww; x++) cells.push([x, wy, 'h'], [x, wy + wh - 1, 'h']);
    for (let y = wy + 1; y < wy + wh - 1; y++) cells.push([wx, y, 'v'], [wx + ww - 1, y, 'v']);
    // vertical walls first, so the horizontal ones' stakes stand in front
    cells.sort((p, q) => (p[2] === 'v' ? 0 : 1) - (q[2] === 'v' ? 0 : 1) || p[1] - q[1]);
    for (const [x, y, dir] of cells) {
      if (at(x, y) !== 'W') continue;
      const X = x * 16, Y = y * 16, h = hash(x, y), panel = h % 7 === 0 || (h % 7 === 1 && dir === 'h');
      b.rect(X, Y, 16, 16, '#4a4134');
      for (let i = 0; i < 6; i++) b.px(X + ((h >>> i) % 16), Y + ((h >>> (i + 3)) % 16), '#5e5442');
      if (dir === 'h') {
        b.rect(X, Y + 13, 16, 4, SHADOW);
        if (panel) {
          const s = SHEETS[(h >>> 3) % 6];
          b.rect(X - 1, Y - 6, 18, 20, INK); b.rect(X, Y - 5, 16, 18, s[0]);
          for (let i = X + 1; i < X + 16; i += 3) { b.rect(i, Y - 5, 1, 18, s[1]); b.rect(i + 1, Y - 5, 1, 18, s[2]); }
          streaks(b, X, Y - 5, 16, 18, 3);
        } else for (let i = 0; i < 4; i++) {
          const sx = X + i * 4, top = Y - 6 - ((h >>> (i * 2)) % 4), c = [WOOD, '#7d4c30', '#66402a', WOOD2][(h >>> (i + 5)) % 4];
          b.rect(sx, top + 2, 4, Y + 14 - top - 2, INK);
          b.rect(sx + 1, top + 2, 2, Y + 14 - top - 2, c); b.px(sx + 1, top + 3, WOODL);
          b.rect(sx + 1, top, 2, 2, INK); b.px(sx + 1, top + 1, c); // sharpened tip
        }
        b.rect(X, Y + 3, 16, 2, INK); b.rect(X, Y + 3, 16, 1, '#8a6a48'); // the cross rail
      } else {
        b.rect(X + 11, Y, 5, 16, SHADOW);
        if (panel) { const s = SHEETS[(h >>> 3) % 6]; b.rect(X + 3, Y - 1, 10, 18, INK); b.rect(X + 4, Y, 8, 16, s[0]); for (let j = Y + 1; j < Y + 16; j += 3) b.rect(X + 4, j, 8, 1, s[1]); }
        else for (let j = 0; j < 3; j++) {
          const cy = Y + 3 + j * 5, cx = X + 6 + ((h >>> j) % 3);
          b.oval(cx, cy, 4, 3, INK); b.oval(cx, cy, 3, 2, [WOOD2, '#7d4c30', WOOD][(h >>> (j + 4)) % 3]); b.px(cx - 1, cy - 1, WOODL); b.px(cx, cy, '#5a3322');
        }
      }
    }
  }
  // tall gateposts with a lantern hook beside every gap in the walls
  for (const [wx, wy, ww, wh] of WALLS) {
    const edge = [];
    for (let x = wx; x < wx + ww; x++) edge.push([x, wy], [x, wy + wh - 1]);
    for (let y = wy; y < wy + wh; y++) edge.push([wx, y], [wx + ww - 1, y]);
    for (const [x, y] of edge) {
      if (at(x, y) !== 'W') continue;
      const gap = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => edge.some(([u, v]) => u === x + dx && v === y + dy) && '.k'.includes(at(x + dx, y + dy)));
      if (!gap) continue;
      const X = x * 16 + 5, Y = y * 16;
      b.rect(X, Y - 20, 6, 34, INK); b.rect(X + 1, Y - 19, 4, 32, '#5a3322'); b.rect(X + 1, Y - 19, 1, 32, WOODL);
      b.rect(X - 1, Y - 22, 8, 3, INK); b.rect(X, Y - 22, 6, 1, '#8a6a48');
      b.oval(X + 3, Y - 10, 2, 2, '#e8e0cc'); b.px(X + 2, Y - 11, INK); b.px(X + 4, Y - 11, INK); // a goat skull
    }
  }
}

function watchtower(b, x, y) {
  const X = x * 16, Y = y * 16, W = 32;
  b.oval(X + 22, Y + 30, 16, 4, SHADOW);
  // sandbags at the foot
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { b.oval(X + 4 + i * 8 + j * 4, Y + 26 - j * 5, 4, 3, INK); b.oval(X + 4 + i * 8 + j * 4, Y + 25 - j * 5, 3, 2, '#9c8a5c'); }
  // stilts and braces
  for (const lx of [X + 3, X + W - 6]) { b.rect(lx, Y - 22, 4, 48, INK); b.rect(lx + 1, Y - 22, 2, 48, WOOD); b.rect(lx + 1, Y - 22, 1, 48, WOODL); }
  b.line(X + 5, Y - 18, X + W - 4, Y + 18, INK, 2); b.line(X + W - 4, Y - 18, X + 5, Y + 18, INK, 2);
  b.line(X + 5, Y - 18, X + W - 4, Y + 18, WOOD2); b.line(X + W - 4, Y - 18, X + 5, Y + 18, WOOD2);
  // the platform, its plank wall and a roof of one rusty sheet
  b.rect(X - 3, Y - 30, W + 6, 12, INK);
  for (let i = X - 2; i < X + W + 2; i += 3) { b.rect(i, Y - 29, 3, 10, (i >>> 1) % 3 ? WOOD2 : WOOD); b.px(i + 1, Y - 28, WOODL); }
  b.rect(X - 2, Y - 20, W + 4, 1, '#3a2418');
  for (let j = 0; j < 4; j++) for (const x of [X - 2, X + W - 1]) b.rect(x, Y - 40 + j * 2, 3, 2, INK);
  for (const x of [X - 2, X + W - 1]) b.rect(x, Y - 40, 3, 10, INK);
  sheet(b, X - 6, Y - 48, W + 12, 10, SHEETS[1]);
  b.rect(X - 6, Y - 39, W + 12, 2, INK);
  // a lantern (lit at night by night.js) and a rag flag
  b.rect(X + W / 2 - 1, Y - 37, 3, 5, INK); b.rect(X + W / 2, Y - 36, 1, 3, GOLD);
  b.rect(X + W + 4, Y - 60, 1, 14, INK); b.rect(X + W + 5, Y - 60, 8, 5, '#b5533a'); b.rect(X + W + 5, Y - 56, 5, 1, '#8a3a2a');
}

// hand-painted words on the stakes
function graffiti(b) {
  for (const [x, y, s] of GRAFFITI) {
    const h = hash(x, y), c = ['#e8e0cc', '#e0663a', '#e8c04a', '#9ad0c0'][h % 4];
    b.text(s, x * 16 + 2, y * 16 + 6, c, 'rgba(20,12,12,0.6)');
  }
}

// crops in the plots: rows of leaves on the furrows
function crops(b, at) {
  for (const [x0, y0, w, h, v] of PLOTS) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const ch = at(x, y), X = x * 16, Y = y * 16, k = hash(x, y);
    if (ch === 'd') { b.rect(X, Y + 3, 16, 10, '#5a4230'); b.rect(X, Y + 3, 16, 1, '#3e2c20'); b.rect(X, Y + 12, 16, 1, '#7a5a3c'); for (let i = 0; i < 3; i++) b.px(X + ((k >>> i) % 16), Y + 6 + i * 2, '#6e5038'); }
    else if (ch === ';') {
      for (let i = 0; i < 3; i++) {
        const u = X + 2 + i * 5, vv = Y + 7 + ((k >>> i) % 3) - 1, kind = (v + Math.floor(x / 5)) % 4;
        b.oval(u + 2, vv + 3, 3, 1, 'rgba(20,24,10,0.45)');
        if (kind === 0) { b.oval(u + 1, vv, 3, 2, '#344021'); b.oval(u, vv - 1, 2, 1, '#91a544'); }
        else if (kind === 1) { b.rect(u, vv - 6, 1, 8, '#4a5a2a'); b.rect(u + 1, vv - 4, 2, 1, '#7a9a3a'); b.px(u - 1, vv - 7, '#d8b040'); }
        else if (kind === 2) { b.oval(u + 1, vv, 2, 2, '#3a5a2a'); b.px(u + 1, vv - 1, '#e0663a'); b.px(u + 2, vv + 1, '#c8322a'); }
        else { b.oval(u + 1, vv, 3, 2, '#2e4a2a'); b.oval(u + 1, vv - 1, 2, 1, '#6a9a5a'); b.px(u + 2, vv + 1, '#c89a40'); }
      }
    }
  }
}

// wheel ruts, litter and dung on the trodden earth of the new districts
function wear(b, at, cols, rows) {
  for (let y = 96; y < rows; y++) for (let x = 0; x < cols; x++) wearCell(b, at, x, y);
  for (let y = 0; y < 96; y++) for (let x = 128; x < cols; x++) wearCell(b, at, x, y);
}
function wearCell(b, at, x, y) {
  const ch = at(x, y), X = x * 16, Y = y * 16, k = hash(x, y);
  if (ch === '.') {
    const ew = at(x - 1, y) === '.' && at(x + 1, y) === '.', ns = at(x, y - 1) === '.' && at(x, y + 1) === '.';
    const mid = ew && at(x, y - 1) === '.' && at(x, y + 1) === '.' && ns;
    if (ew && !ns) for (const o of [4, 11]) b.rect(X, Y + o + (k % 2), 16, 1, 'rgba(70,46,30,0.42)');
    else if (ns && !ew) for (const o of [4, 11]) b.rect(X + o + (k % 2), Y, 1, 16, 'rgba(70,46,30,0.42)');
    else if (mid && k % 5 === 0) { b.rect(X + 3, Y + 6, 10, 1, 'rgba(70,46,30,0.35)'); b.rect(X + 2, Y + 10, 11, 1, 'rgba(70,46,30,0.35)'); }
    if (k % 11 === 0) { b.px(X + (k >>> 4) % 14, Y + (k >>> 8) % 14, '#5a3a24'); b.px(X + (k >>> 5) % 14 + 1, Y + (k >>> 9) % 14, '#4a3020'); }
    if (k % 97 === 3) { b.oval(X + 8, Y + 9, 6, 2, 'rgba(60,46,34,0.6)'); b.oval(X + 8, Y + 9, 4, 1, 'rgba(90,104,104,0.7)'); b.px(X + 6, Y + 9, 'rgba(190,200,190,0.7)'); }
  } else if (',;sa%'.includes(ch) && k % 29 === 0) {
    // litter: a can, a scrap of paper, a bottle cap
    const u = X + (k >>> 4) % 12, v = Y + (k >>> 8) % 12, t = (k >>> 12) % 3;
    if (t === 0) { b.rect(u, v, 2, 3, '#8a857a'); b.px(u, v, '#c0452e'); }
    else if (t === 1) { b.rect(u, v, 3, 2, '#d8d0bc'); b.px(u + 2, v + 1, '#a8a094'); }
    else b.px(u, v, '#c9a03e');
  } else if (ch === '%' && k % 5 === 0) {
    b.oval(X + 8, Y + 8, 5, 2, 'rgba(50,40,28,0.5)'); b.px(X + 6, Y + 7, '#7a8a8a');
  }
}

// Small things lying about, so the open ground between the pieces tells who
// walks there: tufts of weed, stones, planks, buckets, bones, firewood, cans,
// footprints in the mud. Denser next to houses and stalls, never on roads.
const SMALL = [
  (b, x, y) => { for (let i = 0; i < 5; i++) b.line(x + 3 + i, y + 7, x + 1 + i * 2, y + 2 + (i % 2) * 2, i % 2 ? '#6f8a3a' : '#4f6a2a'); }, // weeds
  (b, x, y) => { b.oval(x + 3, y + 5, 3, 2, '#5a5650'); b.oval(x + 3, y + 4, 2, 1, '#8a857a'); b.oval(x + 8, y + 6, 2, 1, '#6a665e'); }, // stones
  (b, x, y) => { b.rect(x, y + 4, 11, 3, INK); b.rect(x + 1, y + 4, 9, 2, WOOD2); b.px(x + 3, y + 5, '#8a857a'); }, // a plank with a nail
  (b, x, y) => { b.rect(x + 1, y + 1, 7, 7, INK); b.rect(x + 2, y + 2, 5, 5, '#8a857a'); b.rect(x + 2, y + 2, 5, 2, '#5a5650'); b.line(x + 1, y + 1, x + 4, y - 1, INK); b.line(x + 4, y - 1, x + 7, y + 1, INK); }, // a bucket
  (b, x, y) => { b.rect(x, y + 4, 6, 1, '#e6dcc4'); b.px(x - 1, y + 3, '#e6dcc4'); b.px(x - 1, y + 5, '#e6dcc4'); b.px(x + 6, y + 3, '#e6dcc4'); b.px(x + 6, y + 5, '#e6dcc4'); }, // a bone
  (b, x, y) => { for (let i = 0; i < 3; i++) { b.rect(x, y + i * 3, 10, 3, INK); b.rect(x + 1, y + i * 3, 8, 2, i % 2 ? WOOD : WOOD2); b.px(x + 1, y + i * 3, WOODL); } }, // firewood
  (b, x, y) => { b.rect(x, y, 2, 3, '#8a857a'); b.px(x, y, '#c0452e'); b.rect(x + 4, y + 3, 3, 2, '#7a9a8a'); b.px(x + 7, y + 1, '#c9a03e'); }, // cans and a cap
  (b, x, y) => { b.rect(x, y + 2, 12, 7, INK); b.rect(x + 1, y + 3, 10, 5, SHEETS[(x >>> 4) % 6][0]); for (let i = x + 2; i < x + 11; i += 3) b.rect(i, y + 3, 1, 5, SHEETS[(x >>> 4) % 6][1]); }, // a loose sheet
  (b, x, y) => { b.rect(x + 2, y, 2, 3, INK); b.rect(x + 1, y + 2, 4, 6, '#4f7a4a'); b.rect(x + 2, y + 3, 1, 4, '#8fb59a'); }, // a bottle
];
const MUD = (b, x, y, k) => { // a trail of footprints, three toes or boots
  for (let i = 0; i < 4; i++) { const u = x + i * 3 + (k % 2), v = y + (i % 2) * 4; b.rect(u, v, 2, 3, 'rgba(60,40,26,0.45)'); if (k % 3 === 0) b.px(u + 2, v - 1, 'rgba(60,40,26,0.45)'); }
};
function litter(b, at, cols, rows) {
  const near = new Uint8Array(cols * rows);
  for (const p of SCENE) { const [, X, Y, W, H] = p; for (let y = Y - 2; y < Y + H + 2; y++) for (let x = X - 2; x < X + W + 2; x++) if (x >= 0 && y >= 0 && x < cols && y < rows) near[y * cols + x] = 1; }
  const cell = (x, y) => {
    const ch = at(x, y), k = hash(x + 7, y + 13), X = x * 16, Y = y * 16, u = (k >>> 6) % 6, v = (k >>> 10) % 6;
    if (ch === '.') {
      if (k % 19 === 0) MUD(b, X + u, Y + 3 + v, k >>> 3);
      else if (k % 41 === 5) b.oval(X + 8, Y + 8, 6, 3, 'rgba(70,46,30,0.28)'); // a wet patch
      return;
    }
    if (!',;"sa%o'.includes(ch)) return;
    const n = near[y * cols + x];
    if (k % (n ? 4 : 7) !== 0) return;
    // open ground: mostly weeds and stones, now and then something dropped
    const kind = n ? [0, 1, 2, 3, 5, 5, 6, 7, 8, 0, 1, 2][(k >>> 14) % 12] : [0, 0, 0, 1, 1, 1, 0, 1, 6, 7, 2, 4][(k >>> 14) % 12];
    SMALL[kind](b, X + 2 + u, Y + 3 + v);
    if (ch === '%' && k % 2) MUD(b, X + 1, Y + 9, k);
  };
  for (let y = 96; y < rows; y++) for (let x = 0; x < cols; x++) cell(x, y);
  for (let y = 0; y < 96; y++) for (let x = 128; x < cols; x++) cell(x, y);
}

// The old camp's river ran straight into the edge of its map: give the east
// bank a shore that wanders, wet mud, foam, reeds and a few mooring stakes.
function bank(b, at) {
  const X = 128 * 16;
  for (let y = 0; y < 97 * 16; y += 2) {
    if (at(127, y >> 4) !== 'w' && at(127, y >> 4) !== '~') continue;
    const e = Math.round(X - 5 + 4 * Math.sin(y / 23) + 2 * Math.sin(y / 7.3 + 1));
    b.rect(e, y, X + 9 - e, 2, '#5e4a34');
    b.rect(X + 9, y, 7 + ((y >> 2) % 3), 2, 'rgba(94,74,52,0.55)');
    b.rect(e, y, 2, 2, '#3e3226');
    b.rect(e - 2, y, 2, 2, 'rgba(70,90,92,0.8)');
    if (hash(e, y) % 5 === 0) b.px(e - 3, y, 'rgba(220,232,226,0.8)');
    if (hash(y, 3) % 23 === 0) for (let i = 0; i < 4; i++) b.line(e + 2 + i * 2, y + 4, e + 1 + i * 3, y - 3 - (i % 2) * 2, i % 2 ? '#7a8a3a' : '#5a6a2a');
    if (hash(y, 9) % 157 === 0) { b.rect(e - 1, y - 8, 3, 12, INK); b.rect(e, y - 8, 1, 11, WOOD2); b.line(e + 1, y - 6, e + 14, y - 2, '#a89c7a'); }
  }
}

// ---------------------------------------------------------------- entry
// Paint the new districts into the camp's ground. `at(x, y)` reads the tile
// drawn there (Q/J show the ground under them).
export function paintArk(ctx, at, tiles, cols, rows, objects) {
  if (!sceneOn(cols, rows)) return;
  const b = brush(ctx, 4242);
  wear(b, at, cols, rows);
  litter(b, at, cols, rows);
  bank(b, at);
  crops(b, at);
  for (const [x, y, n, dir] of WALKS) for (let i = 0; i < n; i++) { const u = dir === 'h' ? x + i : x, v = dir === 'h' ? y : y + i; if (tiles[v * cols + u] === 'k') duckboard(b, u, v, dir); }
  bridge(b, at, cols);
  // (the old camp's corral too: split rails instead of the Zone's wire fence)
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (at(x, y) === 'f') fence(b, at, x, y);
  // things on the ground first, then pieces from the back (north) to the front
  const flat = new Set(['puddle', 'oil', 'rubble']);
  for (const [k, x, y, v, o] of DECOR) if (flat.has(k)) DECORS[k](brush(ctx, hash(x, y)), x * 16, y * 16, v, o);
  const items = [];
  if (!objects) for (const p of SCENE) if (pieceShown(p, tiles, cols)) items.push({ y: p[2] + p[4], draw: () => PIECES[p[0]](brush(ctx, hash(p[1], p[2])), p[1] * 16, p[2] * 16, p[4] > 0 ? p[3] * 16 : 16, p[4] * 16, p[5]) });
  if (objects) {
    for (const [k,x,y,v,o] of DECOR) if (!flat.has(k))
      objects.push({...silhouette(x-2,y-3,6,6,y+1,c=>DECORS[k](brush(c,hash(x,y)),x*16,y*16,v,o)),
        pose:{id:k,width:1.7,v}});
    for (const [x,y] of TOWERS) if (at(x,y)==='n')
      objects.push({...silhouette(x-1,y-4,5,7,y+2,c=>watchtower(brush(c,hash(x,y)),x,y)),kind:'structure'});
  } else for (const [k, x, y, v, o] of DECOR) if (!flat.has(k)) items.push({ y: y + 1, draw: () => DECORS[k](brush(ctx, hash(x, y)), x * 16, y * 16, v, o) });
  for (const [k, x1, y1, x2, y2] of LINES) items.push({ y: Math.max(y1, y2) + 0.5, draw: () => hung(brush(ctx, hash(x1, y1)), k, x1, y1, x2, y2) });
  if (!objects) for (const [x, y] of TOWERS) if ('n'.includes(at(x, y))) items.push({ y: y + 2, draw: () => watchtower(brush(ctx, hash(x, y)), x, y) });
  items.push({ y: -1, draw: () => palisade(b, at, tiles, cols) });
  items.push({ y: -0.5, draw: () => graffiti(b) });
  items.sort((p, q) => p.y - q.y);
  for (const it of items) it.draw();
}

// ---------------------------------------------------------------- roofs
// The roofs of the Arca's houses and landmarks, for players outside them
// (world-art.js drawRoofs fades them for whoever is inside). One canvas per
// building, made the first time it is drawn.
const roofs = new Map();
// small things people leave on roofs
function vent(b, x, y) { b.rect(x, y, 9, 9, INK); b.rect(x + 1, y + 1, 7, 7, STEELD); b.oval(x + 4, y + 4, 3, 3, STEEL); b.line(x + 2, y + 4, x + 6, y + 4, INK); b.line(x + 4, y + 2, x + 4, y + 6, INK); b.rect(x + 9, y + 2, 2, 8, 'rgba(0,0,0,0.3)'); }
function skylight(b, x, y, w, h) {
  b.rect(x, y, w, h, INK); b.rect(x + 1, y + 1, w - 2, h - 2, '#6f8f8a');
  b.rect(x + 1, y + 1, w - 2, 2, '#a9c4bc'); b.line(x + 2, y + h - 3, x + w - 4, y + 3, 'rgba(255,255,255,0.35)');
  b.rect(x + Math.floor(w / 2), y + 1, 1, h - 2, INK);
  b.rect(x + 2, y + h - 4, 3, 2, 'rgba(60,50,40,0.6)'); // leaves on the glass
}
function solar(b, x, y) {
  b.rect(x, y, 20, 12, INK); b.rect(x + 1, y + 1, 18, 10, '#2c3a5a');
  for (let i = x + 5; i < x + 19; i += 5) b.rect(i, y + 1, 1, 10, '#5a6a8a');
  b.rect(x + 1, y + 6, 18, 1, '#5a6a8a'); b.px(x + 3, y + 2, '#a8b8d8'); b.rect(x + 12, y + 7, 4, 3, '#1a2238'); // a cracked cell
  b.rect(x + 20, y + 3, 2, 10, 'rgba(0,0,0,0.3)');
}
function sandbags(b, x, y, n) { for (let i = 0; i < n; i++) { b.oval(x + i * 7 + 3, y + 3, 4, 3, INK); b.oval(x + i * 7 + 3, y + 3, 3, 2, i % 2 ? '#a89a72' : '#9a8a62'); } }
function pot(b, x, y) { b.rect(x, y + 3, 6, 5, INK); b.rect(x + 1, y + 4, 4, 3, RUST); b.oval(x + 3, y + 2, 3, 2, '#4f7a3a'); b.px(x + 2, y + 1, '#7aa04a'); b.px(x + 4, y, '#c94a3a'); }
function waterDrum(b, x, y) { b.oval(x + 6, y + 6, 6, 6, INK); b.oval(x + 6, y + 6, 5, 5, '#3f6f72'); b.oval(x + 6, y + 6, 2, 2, '#22383a'); b.px(x + 4, y + 3, '#8fb5b0'); }
function antenna(b, x, y) { b.line(x, y, x + 10, y - 10, INK); for (let i = 2; i < 10; i += 3) b.line(x + i - 3, y - i - 3, x + i + 3, y - i + 3, INK); b.px(x + 10, y - 10, '#e0453a'); }
function namePlate(b, s, cx, y) {
  const w = textWidth(s) + 6;
  const x = Math.round(cx - w / 2);
  b.rect(x + 1, y + 1, w, 10, 'rgba(0,0,0,0.4)');
  b.rect(x, y, w, 9, INK); b.rect(x + 1, y + 1, w - 2, 7, '#d9c7a0'); b.rect(x + 1, y + 7, w - 2, 1, '#b5a27a');
  b.text(s, x + 3, y + 2, '#5e2f27');
  b.px(x + 2, y + 2, '#6e6a60'); b.px(x + w - 3, y + 2, '#6e6a60');
}
// the awning and lamp over a door, inside the roof's own box
function porch(b, bld, W, H) {
  const d = bld.door; if (!d) return;
  const u = (d.x - bld.x) * 16, v = (d.y - bld.y) * 16;
  const c = SHEETS[(hash(bld.x, bld.y) >>> 4) % 6];
  if (v >= H - 16) { // south door: a canopy sticking out over the step
    b.rect(u - 5, H - 11, 26, 11, INK); b.rect(u - 4, H - 10, 24, 9, c[0]);
    for (let i = u - 3; i < u + 19; i += 3) b.rect(i, H - 10, 1, 9, c[1]);
    b.rect(u - 4, H - 2, 24, 1, '#c9b48c');
    b.rect(u + 6, H - 13, 4, 3, INK); b.px(u + 7, H - 12, LIGHT); b.px(u + 8, H - 12, GOLD);
  } else if (v < 16) { // north door
    b.rect(u - 5, 0, 26, 9, INK); b.rect(u - 4, 1, 24, 7, c[0]);
    for (let i = u - 3; i < u + 19; i += 3) b.rect(i, 1, 1, 7, c[1]);
    b.rect(u + 6, 9, 4, 3, INK); b.px(u + 7, 10, GOLD);
  } else { // a side door
    const x = u < 16 ? 0 : W - 12;
    b.rect(x, v - 5, 12, 26, INK); b.rect(x + 1, v - 4, 10, 24, c[0]);
    for (let i = v - 3; i < v + 19; i += 3) b.rect(x + 1, i, 10, 1, c[1]);
    b.rect(u < 16 ? 11 : W - 13, v - 4, 1, 24, '#c9b48c');
    b.rect(u < 16 ? 9 : W - 12, v + 6, 3, 4, INK); b.px(u < 16 ? 10 : W - 11, v + 7, GOLD);
  }
}
export function arkRoof(bld) {
  const key = `${bld.id}:${bld.x},${bld.y},${bld.w}x${bld.h}`;
  if (roofs.has(key)) return roofs.get(key);
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = bld.w * 16; cv.height = bld.h * 16;
  const b = brush(cv.getContext('2d'), hash(bld.x, bld.y));
  const W = cv.width, H = cv.height, name = bld.name || '', v = hash(bld.x, bld.y) % 6;
  // courses of corrugated sheets; `style` lists the salvage colours used, the
  // first one most (a house is mostly one metal, mended with another)
  const rows = (style, y0 = 0, y1 = H) => {
    for (let y = y0, row = 0; y < y1; row++) {
      const h = Math.min(y1 - y, 20 + ((v + row) % 3) * 4);
      for (let x = -(row % 2) * 11; x < W;) {
        const w = 26 + Math.floor(b.r() * 22), q = b.r();
        sheet(b, Math.max(0, x), y, Math.min(w, W - Math.max(0, x)) + 1, h + 1, SHEETS[style[q < 0.7 ? 0 : 1 + Math.floor(b.r() * (style.length - 1))] ?? style[0]], b.r() < 0.5);
        x += w;
      }
      b.rect(0, y + h - 1, W, 2, 'rgba(0,0,0,0.35)');
      if (y + h >= y1) break;
      y += h - 2;
    }
    streaks(b, 0, y0, W, y1 - y0, Math.round(W * (y1 - y0) / 1100));
  };
  const ridge = (y = Math.floor(H / 2)) => { b.rect(0, y - 2, W, 5, INK); b.rect(0, y - 1, W, 2, '#9aa29d'); b.rect(0, y + 1, W, 1, '#5d6866'); for (let x = 6; x < W; x += 14) b.px(x, y - 1, '#d8d0bc'); };
  // the lower half of a pitched roof is in shade
  const shade = (y = Math.floor(H / 2)) => b.rect(0, y + 2, W, H - y - 2, 'rgba(20,14,18,0.16)');
  const pipe = (x, y) => { b.rect(x - 3, y - 3, 7, 7, INK); b.rect(x - 2, y - 2, 5, 5, '#4a4544'); b.rect(x - 1, y - 1, 3, 3, '#1a1416'); b.oval(x + 3, y - 4, 3, 2, 'rgba(40,36,36,0.35)'); };
  if (/Curral/.test(name)) {
    // thatch of reeds and hay, tied in bundles, a hayloft hatch
    for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 2) b.rect(x, y, 2, 3, ['#9a7e3c', '#86682e', '#a88c48', '#725624', '#8f7a44'][(hash(x, y) >>> 3) % 5]);
    // bundles overlap in courses, each course's lower edge darker
    for (let y = 8; y < H; y += 10) { b.rect(0, y, W, 2, '#5a3e1a'); for (let x = (y % 20) / 2; x < W; x += 10) b.rect(x, y - 1, 1, 3, '#4a3214'); }
    for (let i = 0; i < 14; i++) b.oval(b.r() * W, b.r() * H, 6 + b.r() * 8, 3 + b.r() * 4, b.r() < 0.5 ? 'rgba(70,80,40,0.35)' : 'rgba(40,30,20,0.25)'); // moss and old rot
    sheet(b, W - 46, 16, 22, 14, SHEETS[1]); // a sheet of tin where the thatch gave out
    ridge(); shade();
    b.rect(W / 2 - 12, H / 2 + 12, 24, 16, INK); b.rect(W / 2 - 11, H / 2 + 13, 22, 14, WOOD); b.line(W / 2 - 11, H / 2 + 13, W / 2 + 10, H / 2 + 26, WOODL);
    b.oval(30, 30, 6, 4, '#d8c070'); b.px(28, 29, '#f0e0a0'); // a bird's nest
  } else if (/Hortas/.test(name)) {
    // a greenhouse: plastic sheets over a frame, plants showing through
    b.rect(0, 0, W, H, '#5a7a4a');
    for (let i = 0; i < 50; i++) b.oval(4 + b.r() * (W - 8), 4 + b.r() * (H - 8), 3, 2, b.r() < 0.5 ? '#3a5a2a' : '#7a9a4a');
    for (let i = 0; i < 8; i++) b.px(4 + b.r() * (W - 8), 4 + b.r() * (H - 8), '#d84a3a');
    b.rect(0, 0, W, H, 'rgba(220,235,225,0.42)');
    for (let x = 0; x < W; x += 16) b.rect(x, 0, 2, H, '#6a5a3a');
    for (let y = 0; y < H; y += 24) b.rect(0, y, W, 2, '#6a5a3a');
    b.rect(18, 10, 22, 14, 'rgba(255,255,255,0.25)'); b.rect(W - 50, H - 40, 18, 10, 'rgba(255,255,255,0.2)');
    b.rect(W - 34, 26, 16, 16, 'rgba(90,110,80,0.6)'); b.line(W - 34, 26, W - 18, 42, '#6a5a3a'); // a torn sheet, taped
    b.rect(W - 36, 33, 20, 2, 'rgba(200,190,150,0.8)');
  } else if (/Enfermaria/.test(name)) {
    rows([0, 5, 2]); ridge(); shade();
    const cx = W / 2, cy = H / 2;
    b.oval(cx, cy, 34, 34, 'rgba(232,224,204,0.82)');
    b.rect(cx - 8, cy - 26, 16, 52, 'rgba(178,58,46,0.8)'); b.rect(cx - 26, cy - 8, 52, 16, 'rgba(178,58,46,0.8)');
    streaks(b, cx - 34, cy - 34, 68, 68, 10);
    vent(b, 20, 20); vent(b, W - 30, H - 34); waterDrum(b, W - 34, 14);
    // sheets drying on a line across the roof
    b.line(16, H - 26, 70, H - 22, INK);
    for (let i = 0; i < 4; i++) { b.rect(20 + i * 13, H - 25 + i, 10, 12, '#ece4d4'); b.rect(20 + i * 13, H - 15 + i, 10, 2, 'rgba(0,0,0,0.25)'); }
  } else if (/Oficina/.test(name)) {
    // a sawtooth roof with dirty skylights, exhaust stacks and a hoist beam
    for (let x = 0; x < W; x += 40) { sheet(b, x, 0, 41, H, SHEETS[(x >>> 5) % 2 ? 1 : 0]); b.rect(x + 30, 0, 9, H, INK); b.rect(x + 31, 1, 7, H - 2, 'rgba(160,190,180,0.55)'); for (let y = 6; y < H; y += 12) b.rect(x + 31, y, 7, 1, INK); b.rect(x + 39, 0, 2, H, 'rgba(0,0,0,0.3)'); }
    streaks(b, 0, 0, W, H, 40);
    // soot around the stacks
    for (const [x, y] of [[W - 30, 24], [W - 30, 46], [60, H - 40]]) { b.oval(x, y, 10, 8, 'rgba(30,26,26,0.35)'); pipe(x, y); }
    solar(b, 90, 12); solar(b, 90, 30);
    sheet(b, 14, H - 50, 30, 18, SHEETS[4]); // patch over a hole
    b.rect(0, H / 2 - 3, W, 6, INK); b.rect(0, H / 2 - 2, W, 4, '#c8a23a'); for (let x = 4; x < W; x += 10) b.rect(x, H / 2 - 2, 4, 4, '#2a2424'); // a hazard-striped gantry
    namePlate(b, 'OFICINA', W - 60, H - 22);
  } else if (/Memorial/.test(name)) {
    // an old concrete slab, stained and cracked, with weeds in the joints
    b.rect(0, 0, W, H, '#6e6a60');
    for (let y = 0; y < H; y += 8) for (let x = (y / 8) % 2 * 8; x < W; x += 16) { b.rect(x, y, 15, 7, ['#7e7a6e', '#76726a', '#86826f'][(hash(x, y) >>> 5) % 3]); b.rect(x, y, 15, 1, '#928e80'); }
    for (let i = 0; i < 10; i++) b.oval(b.r() * W, b.r() * H, 8 + b.r() * 14, 4 + b.r() * 8, b.r() < 0.5 ? 'rgba(40,36,30,0.25)' : 'rgba(70,90,40,0.35)');
    for (let i = 0; i < 5; i++) { let x = b.r() * W, y = b.r() * H; for (let j = 0; j < 8; j++) { const nx = x + (b.r() - 0.5) * 10, ny = y + b.r() * 6; b.line(x, y, nx, ny, '#3e3a34'); x = nx; y = ny; } }
    for (let i = 0; i < 18; i++) { const x = b.r() * W, y = b.r() * H; b.line(x, y, x - 1, y - 3, '#5a7a34'); b.line(x + 1, y, x + 2, y - 2, '#7aa04a'); }
    // a wreath of wire and dried flowers laid by the chimney
    b.oval(28, 26, 9, 9, INK); b.oval(28, 26, 8, 8, '#5a6a3a'); b.oval(28, 26, 5, 5, '#6e6a60');
    for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2; b.px(28 + Math.cos(t) * 7, 26 + Math.sin(t) * 7, a % 2 ? '#c0452e' : '#e8c04a'); }
    for (let i = 0; i < 30; i++) b.px(b.r() * W, b.r() * H, ['#c0452e', '#e8c04a', '#e6dcc4'][i % 3]); // flowers thrown up there
    b.oval(W / 2, H / 2, 12, 12, INK); b.oval(W / 2, H / 2, 10, 10, '#6a675e'); b.oval(W / 2, H / 2, 6, 6, '#e8dcc4'); b.rect(W / 2 - 1, H / 2 - 4, 2, 8, '#6a675e');
    b.oval(W / 2 - 1, H / 2 + 20, 18, 3, 'rgba(60,90,40,0.5)'); // moss
  } else if (/Arquivo/.test(name)) {
    // tarpaulins tied down over the old roof, weighed with tyres and bricks
    rows([1, 0, 4]); ridge(); shade();
    for (const [x, y, w, h, c] of [[8, 6, W / 2, H / 2, '#4f6f8a'], [W / 2 - 10, H / 3 + 8, W / 2, H / 2 - 4, '#6c6e48']]) {
      b.rect(x + 2, y + 2, w, h, 'rgba(0,0,0,0.3)');
      b.rect(x, y, w, h, INK); b.rect(x + 1, y + 1, w - 2, h - 2, c);
      // folds and puddles of rain where the tarp sags between the ropes
      for (let i = x + 6; i < x + w; i += 10) { b.line(i, y + 1, i - 4, y + h - 2, 'rgba(0,0,0,0.22)'); b.line(i + 1, y + 1, i - 3, y + h - 2, 'rgba(255,255,255,0.12)'); }
      b.rect(x + 1, y + h / 2, w - 2, h / 2 - 1, 'rgba(0,0,0,0.12)');
      b.oval(x + w * 0.35, y + h * 0.55, 7, 3, 'rgba(40,60,70,0.45)'); b.px(x + w * 0.35 - 2, y + h * 0.55 - 1, 'rgba(220,232,226,0.6)');
      for (let i = 0; i < 3; i++) sheet(b, x + 6 + b.r() * (w - 20), y + 4 + b.r() * (h - 14), 8, 6, SHEETS[(i + v) % 6], false);
      for (const [u, t] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) { b.rect(u - 1, t - 1, 3, 3, '#e8e0cc'); b.line(u, t, u < W / 2 ? 0 : W - 1, t, '#c9b48c'); }
    }
    tire(b, W / 3, H / 2, 6, 4); tire(b, W * 0.7, H * 0.6, 6, 4); crate(b, W * 0.45, 12, 8);
    antenna(b, W - 24, 30); skylight(b, 24, H - 30, 22, 14);
    namePlate(b, 'ARQUIVO', W / 2, H - 14);
  } else if (/Observat/.test(name)) {
    rows([0, 2]);
    b.oval(W / 2, H / 2, 30, 30, INK); b.oval(W / 2, H / 2, 29, 29, '#9aa29d'); b.oval(W / 2 - 6, H / 2 - 6, 16, 16, '#b8c0bc');
    for (let a = 0; a < 12; a++) { const t = (a / 12) * Math.PI * 2; b.px(W / 2 + Math.cos(t) * 26, H / 2 + Math.sin(t) * 26, '#5d6866'); }
    b.rect(W / 2 - 4, H / 2 - 29, 8, 58, INK); b.rect(W / 2 - 3, H / 2 - 28, 6, 56, '#2a3434');
    b.rect(W / 2 - 2, H / 2 - 20, 4, 6, '#e8c04a'); // a lens catching the light
    antenna(b, 14, 30); sandbags(b, 6, H - 14, 5);
  } else if (/Reserva/.test(name)) {
    rows([2, 0]);
    // gutters along the edges lead to a cistern on the roof
    b.rect(0, 0, W, 3, INK); b.rect(0, H - 3, W, 3, INK); b.rect(0, 1, W, 1, STEELL); b.rect(0, H - 2, W, 1, STEELL);
    b.rect(W - 54, H / 2 - 2, 24, 4, INK); b.rect(W - 54, H / 2 - 1, 24, 2, STEEL);
    b.oval(W - 34, H / 2, 20, 20, INK); b.oval(W - 34, H / 2, 19, 19, '#4f7f78'); b.oval(W - 37, H / 2 - 3, 12, 12, '#77a59b'); b.oval(W - 34, H / 2, 5, 5, '#2a4b4e');
    waterDrum(b, 20, 20); waterDrum(b, 34, 22); waterDrum(b, 20, 36);
    namePlate(b, 'ÁGUA', 70, H - 18);
  } else {
    // a home: one pitched roof of mostly one metal, the shaded half south
    const main = (v + (bld.x >>> 2)) % 6, alt = (main + 1 + (bld.y % 4)) % 6;
    rows([main, main, alt]); ridge(); shade();
    if (v % 3 === 0) pot(b, 12, H - 22), pot(b, 20, H - 20);
    if (v % 2 === 0) waterDrum(b, W - 26, 8); else vent(b, W - 24, 10);
    if (v % 3 === 1) solar(b, 14, 8);
    pipe(W - 16 - (v % 3) * 12, H / 2 + 12); tire(b, 24 + (v % 4) * 8, H - 14, 5, 3);
  }
  if (!/Hortas|Memorial|Curral/.test(name)) {
    // a patch where the rain got in
    sheet(b, 10 + Math.floor(b.r() * (W - 40)), 6 + Math.floor(b.r() * (H - 24)), 14, 10, SHEETS[(v + 2) % 6]);
  }
  porch(b, bld, W, H);
  // a dark rim, the light lip of the eave on the south edge
  b.rect(0, 0, W, 1, INK); b.rect(0, H - 1, W, 1, INK); b.rect(0, 0, 1, H, INK); b.rect(W - 1, 0, 1, H, INK);
  b.rect(1, H - 3, W - 2, 1, 'rgba(232,210,170,0.5)');
  roofs.set(key, cv);
  return cv;
}

export function arkMasks(tiles,cols,objects) {
  const masks = LINES.map(([kind,x,y,u,v]) =>
    silhouette(Math.min(x,u)-1,Math.min(y,v)-1,Math.abs(x-u)+3,Math.abs(y-v)+3,Infinity,
      ctx => hung(brush(ctx,hash(x,y)),kind,x,y,u,v)));
  for (const p of SCENE) {
    const [kind,x,y,w,h,variant] = p;
    if (!pieceShown(p,tiles,cols)) continue;
    const m = silhouette(x-2,y-5,w+5,h+7,y+h,ctx =>
      PIECES[kind](brush(ctx,hash(x,y)),x*16,y*16,h>0?w*16:16,h*16,variant));
    if (objects) objects.push({...m,kind:'structure',pose:{id:kind,v:variant,width:w*1.22}});
    else masks.push(m);
  }
  return masks;
}

// Shared salvage palette and props for pitched roofs on the atlas.
export { SHEETS, sheet, streaks, windowLit, vent, solar, antenna, sandbags, waterDrum };
