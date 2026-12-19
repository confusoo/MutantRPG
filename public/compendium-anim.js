// What moves and what is painted big in the Compêndio da Zona I places:
// the beached submarine, the silver egg and the mother tree painted as one
// piece of pixel art over their tiles, plus the life around them (foam on the
// shore, the lighthouse lamp, steam from the breach, the reactor's glow,
// pollen, a heartbeat of light, chimney smoke, water dripping…). The map's
// spots come from the map itself (sector.anim, built by
// scripts/build-compendium.mjs). Drawn by world-anim.js with the other
// flames and glows, only what is in view; still when the device asks for
// less motion. arcAmbient() plays the places' ambient sounds now and then.
import { Painter, R, INK, gridCanvas } from './monster-art.js';

const hash = (a, b) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % 997;
const PX = 16; // art pixels per square, like the tiles

// ---------------------------------------------------------------- big art
const SILVER = ['#3a404a', '#7a8290', '#aab2bc', '#d6dce2', '#f4f8fb'];
const BARK = R.bark, LEAF = ['#142014', '#24361e', '#35502a', '#4d6c34', '#6a8a44'];

// the submarine: a grey steel hull lying east-west, bow to the east, the sail
// on its back, planes, rudder and a bronze propeller at the stern. Its squares
// are SUB in scripts/world/compendium.mjs (hull 42–101 × 38–48, sail 66–75 ×
// 41–45, hatch at 70,43): keep both in step. Box 65×19 squares from 38,36.
const STEEL = ['#15191d', '#262c32', '#3a4249', '#525b63', '#6c767f', '#8b959d', '#aeb7bd'];
const BRONZE = ['#3a2412', '#6a4420', '#9a6a32', '#c8964e', '#ecc078'];
const SUBBOX = { x: 38, y: 36, w: 65, h: 19 };
// half the hull's width (in squares) at square column sx, from the keel line 43.5
function hullHalf(sx) {
  if (sx < 42 || sx > 102) return -1;
  if (sx > 93) return 5.5 * Math.sqrt(Math.max(0, 1 - ((sx - 93) / 9.2) ** 2));
  if (sx < 54) return 2.5 + (3 * (sx - 42)) / 12;
  return 5.5;
}
function paintSub() {
  const { w: BW, h: BH } = SUBBOX, W = BW * PX, H = BH * PX, p = new Painter(W, H);
  const X = (sx) => (sx - SUBBOX.x) * PX, Y = (sy) => (sy - SUBBOX.y) * PX;
  const KEEL = Y(43.5);
  const hullAt = (x, y) => { const sx = SUBBOX.x + (x + 0.5) / PX, hc = hullHalf(sx); return hc < 0 ? null : (y + 0.5 - KEEL) / (hc * PX); };
  // a soft shadow on the sand to the south-east
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = hullAt(x - 6, y - 8);
    if (n !== null && Math.abs(n) <= 1 && (x + y) % 2 === 0) p.dot(x, y, '#0000004d');
  }
  // the stern planes and the rudder, under the hull
  p.next();
  for (const dir of [-1, 1]) for (let k = 0; k < 3 * PX; k++) {
    const sx = 44 * PX - SUBBOX.x * PX, y0 = KEEL + dir * (3.2 * PX + k * 0.9);
    const len = 2.6 * PX - k * 0.45;
    for (let i = 0; i < len; i++) p.dot(sx + i + k * 0.35, y0, STEEL[dir < 0 ? (i < 2 ? 5 : 4) : (i < 2 ? 3 : 2)]);
  }
  p.rect(X(40.6), KEEL - 2, 1.6 * PX, 4, STEEL[1]);
  p.rect(X(40.6), KEEL - 2, 1.6 * PX, 1, STEEL[4]);
  // the propeller: five bronze blades round a hub, half in the sand
  p.next();
  for (let b = 0; b < 5; b++) {
    const a = -Math.PI / 2 + (b / 5) * Math.PI * 2, ex = X(40.5) + Math.cos(a) * 0.9 * PX, ey = KEEL + Math.sin(a) * 2.4 * PX;
    p.tube([[X(40.5), KEEL], [ex, ey]], 3, 7, BRONZE);
  }
  p.blob(X(40.5), KEEL, 6, 6, BRONZE);
  p.speckle(X(40.3), KEEL + 1.8 * PX, 1.2 * PX, 1.1 * PX, ['#b89a6a', '#9a8058', '#c8ac78'], 0.35, 4);
  // the hull: a steel cylinder seen from above, lit from the north-west
  p.next();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = hullAt(x, y);
    if (n === null || Math.abs(n) > 1) continue;
    const sx = SUBBOX.x + (x + 0.5) / PX;
    const round = Math.sqrt(1 - n * n), end = sx > 93 ? (sx - 93) / 9.2 : 0;
    const v = (round * 0.8 - n * 0.3 - end * 0.25) * 5 + 0.6;
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y % 4) * 4 + (x % 4)] / 16;
    const edge = Math.abs(n) > 0.95;
    p.dot(x, y, edge ? STEEL[0] : STEEL[Math.max(1, Math.min(6, Math.floor(v) + (v % 1 > bayer ? 1 : 0)))]);
  }
  // the casing: a flat deck along the keel line, plated, with a non-slip tread
  p.next();
  for (let x = X(47); x < X(97); x++) for (let y = KEEL - 0.32 * 5.5 * PX; y <= KEEL + 0.32 * 5.5 * PX; y++) {
    const n = hullAt(x, y | 0);
    if (n === null || Math.abs(n) > 0.32) continue;
    const seam = (x - X(47)) % (2 * PX) === 0, tread = (x + (y | 0)) % 4 === 0;
    p.dot(x, y, seam ? STEEL[2] : tread ? STEEL[3] : STEEL[4]);
  }
  for (let x = X(47); x < X(97); x += 6) for (const dy of [-0.34, 0.34]) { const y = KEEL + dy * 5.5 * PX; if (hullAt(x, y | 0) !== null) p.rivet(x, y, STEEL[6]); }
  // plate seams across the hull's flanks
  for (let sx = 50; sx < 98; sx += 4) for (let y = 0; y < H; y++) { const n = hullAt(X(sx), y); if (n !== null && Math.abs(n) > 0.36 && Math.abs(n) < 0.95 && y % 2) p.dot(X(sx), y, STEEL[2]); }
  // the waterline: a band of old anti-fouling red under green weed, on the south flank
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = hullAt(x, y);
    if (n === null || n < 0.8 || n > 0.96 || !p.g[y][x]) continue;
    p.g[y][x] = hash(x, y) % 9 === 0 ? '#3e5a2a' : n > 0.88 ? '#4a2622' : '#6a3428';
  }
  for (let x = X(46); x < X(99); x += 11) p.drip(x, KEEL + 4.1 * PX, 3 + (x % 5), '#2a3a1e', '#4d6c34');
  // a few rust streaks from the rivets, not too many: this hull was looked after
  for (const sx of [58.3, 79.6, 88.2]) p.drip(X(sx), KEEL + 2.4 * PX, 5, '#4a3a30', '#6a5040');
  // two round hatches on the casing: the aft one bent, the bow one welded shut
  for (const [sx, shut] of [[55.5, false], [90.5, true]]) {
    const cx = X(sx), r = 0.55 * PX;
    p.blob(cx, KEEL, r + 2, r + 2, [STEEL[0], STEEL[1], STEEL[2], STEEL[3], STEEL[4]], { flat: true });
    p.blob(cx, KEEL, r, r, [STEEL[1], STEEL[3], STEEL[4], STEEL[5], STEEL[6]]);
    if (shut) { for (let a = 0; a < 10; a++) p.dot(cx + Math.cos(a * 0.63) * (r + 1), KEEL + Math.sin(a * 0.63) * (r + 1), '#d8e0c0'); }
    else p.line(cx - r, KEEL - 2, cx + r + 4, KEEL + 3, '#8a5434', 2);
  }
  // the breach at the stern's south flank, torn open, sea weed hanging out
  p.next();
  p.blob(X(49), Y(46.7), 0.9 * PX, 0.7 * PX, [INK, '#0c0e10', '#14181b', '#14181b', '#1a1f23'], { flat: true });
  for (let a = 0; a < 12; a++) p.line(X(49) + Math.cos(a * 0.52) * 0.85 * PX, Y(46.7) + Math.sin(a * 0.52) * 0.65 * PX, X(49) + Math.cos(a * 0.52) * 1.15 * PX, Y(46.7) + Math.sin(a * 0.52) * 0.9 * PX, STEEL[a % 2 ? 4 : 2], 2);
  for (let k = 0; k < 4; k++) p.drip(X(48.4) + k * 5, Y(47.1), 4 + k, '#2a3a1e', '#4d6c34');
  // the sail: raised, so it throws its own shadow on the deck
  const sx0 = X(66), sy0 = Y(41), sw = 10 * PX, sh = 5 * PX;
  for (let y = sy0 + 6; y < sy0 + sh + 6; y++) for (let x = sx0 + 8; x < sx0 + sw + 8; x++) if ((x + y) % 2 === 0 && p.g[y]?.[x]) p.dot(x, y, STEEL[1]);
  p.next();
  const sail = (x, y) => { const u = (x - sx0) / sw, v = (y - sy0) / sh - 0.5; const half = u > 0.8 ? 0.5 * Math.sqrt(Math.max(0, 1 - ((u - 0.8) / 0.2) ** 2)) : u < 0.12 ? 0.32 + (u / 0.12) * 0.18 : 0.5; return u >= 0 && u <= 1 && Math.abs(v) <= half; };
  // its south face shows as a dark band (the top-down view leans a little), its top is lit
  for (let y = sy0; y < sy0 + sh + 8; y++) for (let x = sx0; x < sx0 + sw; x++) {
    const top = sail(x, y), face = !top && sail(x, y - 8) && y >= sy0 + sh / 2;
    if (!top && !face) continue;
    if (face) { p.dot(x, y, (x >> 2) % 4 === 0 ? STEEL[0] : STEEL[1]); continue; }
    const wall = !sail(x - 2, y) || !sail(x + 2, y) || !sail(x, y - 2) || !sail(x, y + 2);
    const v = 4.6 - ((y - sy0) / sh) * 1.4 - ((x - sx0) / sw) * 0.4;
    p.dot(x, y, wall ? (y < sy0 + sh / 2 ? STEEL[6] : STEEL[2]) : STEEL[Math.round(v)]);
  }
  for (let x = X(67) + 8; x < X(75) - 4; x += 2 * PX) for (let y = Y(42); y < Y(45); y++) if (sail(x, y) && y % 2) p.dot(x, y, STEEL[2]);
  p.blob(X(70.5), Y(43.5), 0.6 * PX, 0.6 * PX, [STEEL[1], STEEL[3], STEEL[4], STEEL[5], STEEL[6]], { flat: true });
  p.blob(X(70.5), Y(43.5), 0.42 * PX, 0.42 * PX, [INK, INK, '#0a0b0d', '#0a0b0d', '#0a0b0d'], { flat: true });
  for (let k = -4; k <= 4; k += 4) p.rect(X(70.5) - 4, Y(43.5) + k, 9, 1, '#6c767f');
  p.rect(X(70.5) + 6, Y(43.5) - 9, 9, 3, STEEL[4]); // the hatch lid, swung open
  // the door at the foot of the sail, onto the gangway
  p.rect(X(70) + 3, Y(45) + 4, PX - 6, PX + 2, '#0a0b0d');
  p.rect(X(70) + 2, Y(45) + 3, PX - 4, 2, STEEL[5]);
  // masts: periscope, snorkel and a bent radio whip with a net flag
  p.next();
  for (const [mx, my, r] of [[73.6, 43.1, 4], [74.4, 43.9, 3], [72.7, 42.5, 3]]) p.blob(X(mx), Y(my), r, r, STEEL.slice(2));
  p.line(X(74.4), Y(43.9), X(76.2), Y(42.6), STEEL[5], 2);
  p.rect(X(76.2) - 2, Y(42.6) - 3, 6, 5, '#5e5a3a');
  // fairwater planes out from the sail's sides
  p.next();
  for (const dir of [-1, 1]) {
    const y = dir < 0 ? Y(40) + 4 : Y(46) + 4;
    p.rect(X(68), y, 2 * PX, PX - 8, STEEL[dir < 0 ? 5 : 3]);
    p.rect(X(68), dir < 0 ? y : y + PX - 9, 2 * PX, 1, STEEL[6]);
  }
  // the Saurians' mark: a big painted eye on the sail and claw scratches on the bow
  p.blob(X(68.4), Y(43.5), 7, 5, ['#1a2a14', '#3e6a40', '#6a9a4a', '#a8d070', '#d8f0a0'], { flat: true });
  p.blob(X(68.4), Y(43.5), 2, 4, [INK, INK, INK, INK, INK], { flat: true });
  for (const sx of [96, 98]) for (let f = -1; f <= 1; f++) p.line(X(sx) + f * 4, KEEL - 2.2 * PX, X(sx) + f * 4 + 6, KEEL - 0.9 * PX, STEEL[1]);
  // shells and a coil of net on the deck
  p.speckle(X(62), KEEL, 3 * PX, 1.2 * PX, ['#e8dcc0', '#d0b890'], 0.006, 9);
  p.blob(X(84), KEEL + 1.3 * PX, 7, 4, ['#2a3a2a', '#4a5a3a', '#6a7a4a', '#8a9a5a', '#aab070'], { flat: true });
  // the gangway of planks with rope rails, down onto the sand
  p.next();
  for (let y = Y(48); y < Y(55); y += 6) { p.rect(X(70), y, 2 * PX, 5, '#9b7a4d'); p.rect(X(70), y + 5, 2 * PX, 1, '#5e4024'); }
  p.line(X(70) - 1, Y(48), X(70) - 1, Y(55), '#c8b088');
  p.line(X(72), Y(48), X(72), Y(55), '#c8b088');
  p.rimLight('#dfe8ee');
  return gridCanvas(p.outline().g);
}

// the silver egg, upright and half buried, its door slid open to the south
// (box 17×23 squares from ex−8, ey−11); the antechamber stays for the tiles
function paintEgg() {
  const W = 17 * PX, H = 23 * PX, p = new Painter(W, H);
  const cx = W / 2, cy = 11.5 * PX;
  p.blob(cx, cy, 8.5 * PX - 2, 11.5 * PX - 2, SILVER, { light: [-0.55, -0.5] });
  // the seams of its panels
  for (let k = 1; k < 6; k++) { const y = k * 3.6 * PX; for (let x = 0; x < W; x++) if (p.g[y | 0]?.[x] && x % 3) p.g[y | 0][x] = SILVER[1]; }
  for (const x of [cx - 4 * PX, cx + 4 * PX]) for (let y = 10; y < H - 10; y++) if (p.g[y]?.[x | 0] && y % 3) p.g[y][x | 0] = SILVER[1];
  // a ring of small dark ports
  for (let a = 0; a < 10; a++) { const x = cx + Math.cos(a / 10 * Math.PI * 2) * 6 * PX, y = cy - 2 * PX + Math.sin(a / 10 * Math.PI * 2) * 2.6 * PX; p.rect(x - 2, y - 2, 4, 4, '#20262e'); p.dot(x - 1, y - 1, '#71d6cf'); }
  // dust and glass on its lower half
  p.speckle(cx, cy + 8 * PX, 8 * PX, 3.5 * PX, ['#8a7a5c', '#a0906c', '#8fb0b0'], 0.12, 8);
  // the open door and the lit antechamber behind it
  for (let y = 15 * PX; y < 20 * PX; y++) for (let x = 5 * PX; x < 11 * PX; x++) p.g[y][x] = '';
  for (let y = 20 * PX; y < H; y++) for (let x = 7 * PX; x < 9 * PX; x++) p.g[y][x] = '';
  p.rect(5 * PX - 2, 15 * PX - 3, 6 * PX + 4, 3, '#f4f8fb');
  return gridCanvas(p.outline().g);
}

// the mother tree grown through the greenhouse roof (box 12×12 squares around it)
function paintTree() {
  const W = 12 * PX, H = 12 * PX, p = new Painter(W, H);
  const cx = W / 2, cy = H / 2 + 8;
  // roots spreading over the floor
  for (let a = 0; a < 9; a++) {
    const ang = a / 9 * Math.PI * 2 + 0.3, len = 4.2 * PX + (a % 3) * 10;
    p.tube([[cx, cy], [cx + Math.cos(ang) * len * 0.5, cy + Math.sin(ang) * len * 0.45 + 4], [cx + Math.cos(ang) * len, cy + Math.sin(ang) * len * 0.8]], 5, 1.2, BARK);
  }
  p.blob(cx, cy, 20, 16, BARK);
  // the canopy: heavy, dark, too round, with fruits that glow
  for (const [dx, dy, r] of [[-26, -34, 30], [24, -30, 32], [0, -56, 34], [-40, -6, 22], [42, -4, 22], [0, -20, 30]]) p.blob(cx + dx, cy + dy, r, r * 0.85, LEAF);
  p.strokes(cx, cy - 26, 72, 52, LEAF[4], 120, 3, -0.6, 11);
  p.speckle(cx, cy - 26, 72, 52, [LEAF[0], LEAF[1]], 0.1, 12);
  for (let i = 0; i < 14; i++) { const x = cx + (hash(i, 3) / 997 - 0.5) * 120, y = cy - 26 + (hash(i, 9) / 997 - 0.5) * 80; if (p.g[y | 0]?.[x | 0]) { p.blob(x, y, 3, 3.4, ['#3a1430', '#7a2a60', '#c050a0', '#f080c8', '#ffd0f0'], { flat: false }); } }
  p.rimLight('#c8e070');
  return gridCanvas(p.outline().g);
}

// the hull from inside: every 'U' square of the floor becomes steel. The outer
// hull is curved plating with ribs and a run of pipes; bulkheads are riveted
// plates; where a bulkhead has its door, a round hatch frame with a wheel.
function paintInside(at, box, { wallCh = 'U', ramp = STEEL, trim = ['#7a5434', '#3a2412', '#4a6a7a'], lamp = '#c8a030', hatches = true } = {}) {
  const STEEL = ramp;
  const W = box.w * PX, H = box.h * PX, p = new Painter(W, H);
  const wall = (x, y) => at(x, y) === wallCh;
  const void_ = (x, y) => at(x, y) === 'X';
  for (let sy = box.y; sy < box.y + box.h; sy++) for (let sx = box.x; sx < box.x + box.w; sx++) {
    if (!wall(sx, sy)) continue;
    const ox = (sx - box.x) * PX, oy = (sy - box.y) * PX;
    const outer = [[0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => void_(sx + dx, sy + dy));
    const inside = [[0, -1], [0, 1], [-1, 0], [1, 0]].find(([dx, dy]) => !wall(sx + dx, sy + dy) && !void_(sx + dx, sy + dy));
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
      let c;
      if (outer) {
        // curved plating: dark at the outside, lit toward the room, a rib every two squares
        const d = inside ? (inside[1] ? (inside[1] > 0 ? y : PX - 1 - y) : inside[0] > 0 ? x : PX - 1 - x) / PX : 0.5;
        c = STEEL[Math.min(5, 1 + Math.floor(d * 4.4))];
        if ((sx % 2 === 0 && (inside?.[1] ? x < 3 : y < 3))) c = STEEL[d > 0.5 ? 5 : 3];
        if ((x + y * 3) % 23 === 0) c = STEEL[6];
      } else {
        // a bulkhead or partition: flat riveted plate
        c = (x === 0 || y === 0) ? STEEL[2] : (x === PX - 1 || y === PX - 1) ? STEEL[1] : STEEL[3];
        if ((x === 3 || x === PX - 4) && (y === 3 || y === PX - 4)) c = STEEL[6];
      }
      p.dot(ox + x, oy + y, c);
    }
    // a run of pipes along the inner face of the hull
    if (outer && inside && inside[1]) {
      const py = inside[1] > 0 ? oy + PX - 5 : oy + 1;
      p.rect(ox, py, PX, 2, trim[0]); p.rect(ox, py + 2, PX, 1, trim[1]);
      p.rect(ox, py + (inside[1] > 0 ? -3 : 4), PX, 1, trim[2]);
      if (sx % 5 === 0) p.rect(ox + 6, py - 1, 3, 5, STEEL[1]);
      if (sx % 7 === 3) { p.rect(ox + 4, py - (inside[1] > 0 ? 4 : -3), 4, 4, lamp); p.dot(ox + 5, py - (inside[1] > 0 ? 3 : -4), '#fff0a0'); }
    }
  }
  // round hatch frames on the bulkhead doors: a floor square with wall above and below
  for (let sy = box.y; sy < box.y + box.h; sy++) for (let sx = box.x; sx < box.x + box.w; sx++) {
    if (!hatches || wall(sx, sy) || void_(sx, sy) || !wall(sx, sy - 1) || !wall(sx, sy + 1) || wall(sx - 1, sy) || wall(sx + 1, sy) || wall(sx - 1, sy - 1) || wall(sx + 1, sy - 1)) continue;
    const cx = (sx - box.x) * PX + PX / 2, cy = (sy - box.y) * PX + PX / 2;
    for (let a = 0; a < 64; a++) {
      const r = PX * 0.95, x = cx + Math.cos((a / 64) * Math.PI * 2) * r, y = cy + Math.sin((a / 64) * Math.PI * 2) * r * 1.15;
      if (Math.abs(x - cx) < PX / 2 - 1 && Math.abs(y - cy) < PX / 2) continue;
      p.dot(x, y, a < 32 ? STEEL[1] : STEEL[6]); p.dot(x + Math.sign(cx - x), y, STEEL[4]);
    }
    // the swung-open hatch door with its wheel, against the bulkhead
    const hx = cx - PX / 2 - 2, hy = cy - PX - 4;
    p.blob(hx, hy, 5, 5, [STEEL[0], STEEL[2], STEEL[3], STEEL[4], STEEL[5]]);
    for (let a = 0; a < 4; a++) p.line(hx, hy, hx + Math.cos(a * 1.57) * 4, hy + Math.sin(a * 1.57) * 4, '#a83a2a');
  }
  // the reactor: a round steel vessel over the green pool, its core glowing through a grille
  const pool = [];
  for (let sy = box.y; sy < box.y + box.h; sy++) for (let sx = box.x; sx < box.x + box.w; sx++) if (at(sx, sy) === 'R') pool.push([sx, sy]);
  if (pool.length) {
    const xs = pool.map((c) => c[0]), ys = pool.map((c) => c[1]);
    const cx = ((Math.min(...xs) + Math.max(...xs) + 1) / 2 - box.x) * PX, cy = ((Math.min(...ys) + Math.max(...ys) + 1) / 2 - box.y) * PX;
    p.next();
    p.blob(cx, cy, 1.9 * PX, 1.9 * PX, [STEEL[0], STEEL[2], STEEL[3], STEEL[4], STEEL[5]]);
    p.blob(cx, cy, 1.35 * PX, 1.35 * PX, ['#0e2a10', '#1e5a1e', '#3a9a2a', '#7ad84a', '#d8ff9a'], { light: [0, 0] });
    for (let k = -1; k <= 1; k++) { p.rect(cx - 1.35 * PX, cy + k * 7 - 1, 2.7 * PX, 2, STEEL[1]); p.rect(cx + k * 7 - 1, cy - 1.35 * PX, 2, 2.7 * PX, STEEL[1]); }
    for (let a = 0; a < 12; a++) p.rivet(cx + Math.cos(a * 0.52) * 1.65 * PX, cy + Math.sin(a * 0.52) * 1.65 * PX, STEEL[6]);
    p.rect(cx - 3, cy - 1.9 * PX - 6, 6, 8, '#7a5434');
  }
  return gridCanvas(p.outline().g);
}

const PAINT = { sub: [paintSub, SUBBOX.x, SUBBOX.y], egg: [paintEgg, 0, 0], tree: [paintTree, 0, 0] };
const painted = new Map();
const art = (kind) => { if (!painted.has(kind)) painted.set(kind, PAINT[kind][0]()); return painted.get(kind); };

// ---------------------------------------------------------------- the layer
export function arcLayer(sec, cols) {
  const level = sec?.floors?.[sec.floor]?.level ?? 0;
  const spots = (sec?.anim || []).filter((a) => (a.level || 0) === level);
  if (!spots.length) return null;
  const tiles = sec.tiles || '', rows = Math.floor(tiles.length / cols);
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? 'w' : tiles[y * cols + x]);
  const items = [];
  for (const a of spots) {
    const p = hash(a.x, a.y);
    if (a.kind === 'waves') {
      // foam where the land meets deep water, a sample of the shore
      const foam = [];
      for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) {
        if (at(x, y) !== 'w' || hash(x, y) % 3) continue;
        const land = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => at(x + dx, y + dy) !== 'w');
        if (land) foam.push({ x, y, dx: land[0], dy: land[1], p: hash(x, y) });
      }
      items.push({ kind: 'waves', foam: foam.slice(0, 900), box: a });
    } else if (a.kind === 'eggshine') items.push({ ...a, p, paint: 'egg' });
    else if (a.kind === 'glitter') {
      const glints = [];
      for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) if (at(x, y) === 'G' && hash(x, y) % 4 === 0) glints.push({ x, y, p: hash(x, y) });
      items.push({ kind: 'glitter', glints, box: a });
    } else items.push({ ...a, p });
  }
  // the big paintings, under everything else that moves
  const big = [];
  if (sec.templateId === 'cz_saurios' && level === 0) big.push({ kind: 'sub', ...SUBBOX });
  // inside the hull: the walls painted as steel plating, ribs, pipes and round hatches
  if (sec.templateId === 'cz_saurios' && level < 0) {
    const key = `inside${level}`;
    if (!painted.has(key)) painted.set(key, paintInside(at, { x: 40, y: 36, w: 64, h: 15 }));
    big.push({ kind: key, x: 40, y: 36, w: 64, h: 15, canvas: painted.get(key) });
  }
  // inside the egg: smooth silver panels with a strip of cold light
  if (sec.templateId === 'cz_oraculo' && level < 0) {
    if (!painted.has('egginside')) painted.set('egginside', paintInside(at, { x: 50, y: 16, w: 40, h: 34 }, { wallCh: '#', ramp: ['#2a3038', ...SILVER.slice(0, 4), '#ffffff', '#ffffff'], trim: ['#71d6cf', '#2a5a5a', '#aab2bc'], lamp: '#b2ffff', hatches: false }));
    big.push({ kind: 'egginside', x: 50, y: 16, w: 40, h: 34, canvas: painted.get('egginside') });
  }
  const egg = items.find((i) => i.kind === 'eggshine');
  if (egg) big.push({ kind: 'egg', x: egg.x, y: egg.y, w: 17, h: 23 });
  if (sec.templateId === 'cz_semente' && level === 0) { const h = items.find((i) => i.kind === 'heart'); if (h) big.push({ kind: 'tree', x: h.x - 6, y: h.y - 7, w: 12, h: 12 }); }
  const count = items.length + big.length;

  const draw = (ctx, g, t, view) => {
    const seen = (x, y, w = 1, h = 1, m = 2) => x + w >= view.left - m && x <= view.right + m && y + h >= view.top - m && y <= view.bottom + m;
    const u = g / PX;
    let n = 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const b of big) {
      if (!seen(b.x, b.y, b.w, b.h)) continue; n++;
      if(view.volume && !b.canvas) view.volume(ctx,art(b.kind),b.x*g,b.y*g,b.w*g,b.h*g,(b.y+b.h)*g,'structure');
      else ctx.drawImage(b.canvas || art(b.kind), b.x * g, b.y * g, b.w * g, b.h * g);
    }
    for (const it of items) {
      switch (it.kind) {
        case 'waves': {
          for (const f of it.foam) {
            if (!seen(f.x, f.y)) continue;
            const ph = (Math.sin(t * 0.0016 + f.p * 0.37) + 1) / 2; // in and out
            if (ph < 0.25) continue;
            n++;
            const reach = Math.round(ph * 6);
            ctx.fillStyle = `rgba(226,244,240,${0.25 + ph * 0.5})`;
            // a line of foam along the land side of the square
            const bx = f.x * g + (f.dx > 0 ? g - reach * u - 2 * u : f.dx < 0 ? reach * u : 0), by = f.y * g + (f.dy > 0 ? g - reach * u - 2 * u : f.dy < 0 ? reach * u : 0);
            if (f.dx) ctx.fillRect(bx, f.y * g + ((f.p % 5) + 2) * u, 2 * u, (6 + (f.p % 6)) * u);
            else ctx.fillRect(f.x * g + ((f.p % 5) + 2) * u, by, (6 + (f.p % 6)) * u, 2 * u);
          }
          break;
        }
        case 'beacon': {
          if (!seen(it.x, it.y)) break; n++;
          const on = (t * 0.001 + it.p / 100) % 3 < 0.5;
          const cx = (it.x + 0.5) * g, cy = (it.y + 0.5) * g;
          if (on) {
            const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, 4 * g);
            gr.addColorStop(0, 'rgba(255,214,120,0.5)'); gr.addColorStop(1, 'rgba(255,214,120,0)');
            ctx.fillStyle = gr; ctx.fillRect(cx - 4 * g, cy - 4 * g, 8 * g, 8 * g);
          }
          ctx.fillStyle = on ? '#fff0a0' : '#7a5a20'; ctx.fillRect(cx - 2 * u, cy - 2 * u, 4 * u, 4 * u);
          break;
        }
        case 'steam': case 'smoke': {
          if (!seen(it.x, it.y, 1, 1, 6)) break; n++;
          const smoke = it.kind === 'smoke';
          for (let k = 0; k < 7; k++) {
            const ph = (t * (smoke ? 0.00025 : 0.0005) + k / 7 + it.p / 97) % 1;
            const x = (it.x + 0.5) * g + (Math.sin(ph * 4 + k) * 3 + ph * (smoke ? 26 : 8)) * u, y = (it.y + 0.3) * g - ph * (smoke ? 60 : 34) * u;
            const s = Math.round((2 + ph * (smoke ? 9 : 6))) * u;
            ctx.fillStyle = smoke ? `rgba(70,66,64,${0.55 * (1 - ph)})` : `rgba(200,240,190,${0.5 * (1 - ph)})`;
            ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
          }
          break;
        }
        case 'nest': case 'reactor': case 'heart': {
          if (!seen(it.x, it.y, it.w, it.h, 4)) break; n++;
          const cx = (it.x + it.w / 2) * g, cy = (it.y + it.h / 2) * g;
          const beat = it.kind === 'heart' ? Math.max(0, Math.sin((t * 0.004) % (Math.PI * 2)) ** 12 + 0.6 * Math.sin(((t * 0.004) - 0.9) % (Math.PI * 2)) ** 12) : 0.5 + 0.5 * Math.sin(t * (it.kind === 'reactor' ? 0.003 : 0.0012) + it.p);
          const col = it.kind === 'nest' ? '255,170,80' : it.kind === 'reactor' ? '150,240,90' : '220,90,140';
          const r = (it.kind === 'heart' ? 4 : 3) * g;
          const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
          gr.addColorStop(0, `rgba(${col},${0.12 + 0.3 * beat})`); gr.addColorStop(1, `rgba(${col},0)`);
          ctx.fillStyle = gr; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
          if (it.kind === 'reactor' && hash(Math.floor(t / 120), it.p) % 9 === 0) {
            ctx.fillStyle = '#e8ffb0'; // a crackle
            for (let k = 0; k < 4; k++) ctx.fillRect(cx + (hash(k, t | 0) % 30 - 15) * u, cy + (hash(t | 0, k) % 30 - 15) * u, u, u);
          }
          break;
        }
        case 'eggshine': {
          if (!seen(it.x, it.y, it.w, it.h)) break; n++;
          // a band of light sliding down the shell, and running lights around its belt
          const ph = (t * 0.00018 + it.p / 300) % 1;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse((it.x + it.w / 2) * g, (it.y + it.h / 2) * g, (it.w / 2 - 0.2) * g, (it.h / 2 - 0.2) * g, 0, 0, Math.PI * 2);
          ctx.clip();
          const y = (it.y + ph * (it.h + 6) - 3) * g;
          ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(it.x * g, y, it.w * g, 2 * g);
          ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(it.x * g, y + 0.6 * g, it.w * g, 0.5 * g);
          ctx.restore();
          for (let k = 0; k < 10; k++) {
            const a = k / 10 * Math.PI * 2, lit = Math.floor(t / 180) % 10 === k;
            const x = (it.x + it.w / 2) * g + Math.cos(a) * 6 * g, yy = (it.y + it.h / 2 - 2) * g + Math.sin(a) * 2.6 * g;
            ctx.fillStyle = lit ? '#b2ffff' : 'rgba(113,214,207,0.35)'; ctx.fillRect(x - u, yy - u, 2 * u, 2 * u);
          }
          break;
        }
        case 'glitter': {
          for (const q of it.glints) {
            if (!seen(q.x, q.y)) continue;
            const ph = (t * 0.0007 + q.p / 61) % 4;
            if (ph > 0.5) continue;
            n++;
            const k = 1 - Math.abs(ph - 0.25) * 4, x = q.x * g + (q.p % 12 + 2) * u, y = q.y * g + ((q.p >> 2) % 12 + 2) * u;
            ctx.fillStyle = `rgba(240,255,255,${k})`;
            ctx.fillRect(x, y - u, u, 3 * u); ctx.fillRect(x - u, y, 3 * u, u);
          }
          break;
        }
        case 'lights': {
          if (!seen(it.x, it.y, it.w, it.h)) break; n++;
          for (let k = 0; k < 24; k++) {
            const x = it.x + (hash(k, it.p) % it.w), y = it.y + (hash(it.p, k) % it.h);
            if (tiles[y * cols + x] !== '#') continue; // only on the walls
            const on = (Math.floor(t / 400) + k) % 5 < 2;
            ctx.fillStyle = on ? ['#71d6cf', '#ffd061', '#df4935'][k % 3] : '#2a3036';
            ctx.fillRect(x * g + 6 * u, y * g + 6 * u, 3 * u, 3 * u);
          }
          break;
        }
        case 'pollen': {
          if (!seen(it.x, it.y, it.w, it.h)) break; n++;
          for (let k = 0; k < Math.min(60, it.w * it.h / 8); k++) {
            const ph = (t * 0.00004 * (1 + (k % 3)) + hash(k, it.p) / 997) % 1;
            const x = (it.x + (hash(it.p, k) % it.w) + Math.sin(t * 0.001 + k) * 0.8) * g, y = (it.y + ph * it.h) * g;
            ctx.fillStyle = k % 3 ? 'rgba(240,232,140,0.7)' : 'rgba(216,224,96,0.9)';
            ctx.fillRect(Math.round(x), Math.round(y), u * (1 + (k % 2)), u * (1 + (k % 2)));
          }
          break;
        }
        case 'drip': {
          if (!seen(it.x, it.y, it.w, it.h)) break; n++;
          for (let k = 0; k < 6; k++) {
            const ph = (t * 0.0006 + k / 6 + it.p / 50) % 1, x = it.x + (hash(k, Math.floor(t * 0.0006 + k / 6)) % it.w), y0 = it.y + (hash(Math.floor(t * 0.0006 + k / 6), k) % it.h);
            ctx.fillStyle = 'rgba(160,210,220,0.8)';
            if (ph < 0.8) ctx.fillRect(x * g + 8 * u, (y0 + ph * 0.8) * g, u, 2 * u);
            else { const r = (ph - 0.8) * 20; ctx.fillRect(x * g + (8 - r) * u, (y0 + 0.66) * g + 2 * u, u, u); ctx.fillRect(x * g + (8 + r) * u, (y0 + 0.66) * g + 2 * u, u, u); }
          }
          break;
        }
        case 'sprinkler': {
          // three lawn sprinklers turning: the lawn is kept too green
          for (let k = 0; k < 3; k++) {
            const sx = it.x + 6 + k * 20, sy = it.y + 30 + (k % 2) * 10;
            if (!seen(sx, sy, 1, 1, 4)) continue; n++;
            const a = t * 0.0012 + k * 2;
            for (let d = 1; d < 14; d++) {
              const arc = a - d * 0.03, r = d * 0.25 * g;
              ctx.fillStyle = `rgba(178,255,255,${0.7 - d * 0.045})`;
              ctx.fillRect((sx + 0.5) * g + Math.cos(arc) * r, (sy + 0.5) * g + Math.sin(arc) * r * 0.6 - Math.sin(d / 14 * Math.PI) * 6 * u, u, u);
            }
          }
          break;
        }
      }
    }
    ctx.restore();
    return n;
  };
  return { count, draw };
}

// ---------------------------------------------------------------- ambience
// now and then, a sound of the place: env -> level -> [effect, every s, extra s]
const AMBIENT = {
  cz_saurios: { 0: [['waves', 6, 5], ['gull', 22, 30], ['creak', 25, 30]], '-1': [['creak', 9, 12], ['drip', 3, 4]], '-2': [['hum', 3, 1], ['drip', 4, 5], ['creak', 18, 20]] },
  cz_oraculo: { 0: [['wind', 9, 8], ['hum', 18, 14]], '-1': [['hum', 3, 1], ['beeps', 7, 8]] },
  cz_semente: { 0: [['wind', 10, 8], ['heartbeat', 14, 12]], '-1': [['heartbeat', 4, 0.5], ['drip', 5, 6]] },
  cz_fazenda: { 0: [['bark', 12, 16], ['chime', 16, 14], ['wind', 14, 10]], '-1': [['drip', 4, 5], ['bark', 20, 20]] },
};
let timers = [];
let arcVol = 1; // the GM's volume for this map (setArcVolume, from lore-ui.js)
export function setArcVolume(pct) { arcVol = Math.max(0, Math.min(2, (Number(pct) || 0) / 100)); }
export function arcAmbient(sec) {
  for (const t of timers) clearTimeout(t);
  timers = [];
  const level = sec?.floors?.[sec.floor]?.level ?? 0;
  const list = AMBIENT[sec?.templateId]?.[level];
  if (!list) return;
  // loaded on first use, so the map layer above also runs where there is no audio (tests)
  let sfx = () => {};
  import('./sfx.js').then((m) => { sfx = m.sfxAt; }).catch(() => {});
  for (const [name, every, extra] of list) {
    const go = () => { if (!document.hidden) sfx(arcVol, name, 0.8); timers.push(setTimeout(go, (every + Math.random() * extra) * 1000)); };
    timers.push(setTimeout(go, (1 + Math.random() * every) * 1000));
  }
}
