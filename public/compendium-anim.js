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
const RUSTHULL = ['#24140e', '#4a2a1c', '#6e3c26', '#94583a', '#b8784a'];
const SILVER = ['#3a404a', '#7a8290', '#aab2bc', '#d6dce2', '#f4f8fb'];
const BARK = R.bark, LEAF = ['#142014', '#24361e', '#35502a', '#4d6c34', '#6a8a44'];

// the submarine, lying east-west, its tower to the north (box 52×16 squares from 46,33)
function paintSub() {
  const W = 52 * PX, H = 16 * PX, p = new Painter(W, H);
  const cx = W / 2, cy = 10.5 * PX, rx = W / 2 - 4, ry = 5.2 * PX;
  // the hull: the same rounded-box outline as its tiles (|x|⁴ + y² ≤ 1), lit from the north-west
  const HX = 46, HY = 38, HW = 52, HH = 11; // its squares on the map
  const hcx = (HX + HW / 2 - 46) * PX, hcy = (HY + HH / 2 - 33) * PX, hrx = HW / 2 * PX, hry = HH / 2 * PX;
  p.next();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = (x + 0.5 - hcx) / hrx, ny = (y + 0.5 - hcy) / hry, d = nx ** 4 + ny * ny;
    if (d > 1) continue;
    const edge = d > 0.93;
    let v = -ny * 0.9 - nx * 0.15 + (1 - d) * 0.5 + ((x >> 1) + (y >> 1)) % 2 * 0.06;
    p.dot(x, y, edge ? RUSTHULL[0] : RUSTHULL[v < -0.25 ? 1 : v < 0.25 ? 2 : v < 0.65 ? 3 : 4]);
  }
  // a flat deck along the top, with plates and rivets
  p.next();
  for (let x = 60; x < W - 60; x++) {
    const y0 = cy - ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 4)) + 10;
    p.dot(x, y0, RUSTHULL[4]);
    if (x % 48 === 0) for (let y = y0; y < cy + ry - 10; y++) p.dot(x, y, RUSTHULL[1]);
    if (x % 12 === 0) { p.dot(x, y0 + 4, '#d0b08a'); p.dot(x, cy + 6, '#d0b08a'); }
  }
  // rust streaks, barnacles and weed at the waterline
  p.strokes(cx, cy, rx * 0.95, ry * 0.8, RUSTHULL[1], 140, 7, Math.PI / 2, 3);
  p.speckle(cx, cy + ry * 0.75, rx * 0.95, ry * 0.25, ['#8a8470', '#5b7a3a', '#3e5a2a'], 0.07, 5);
  for (let x = 40; x < W - 40; x += 9) p.drip(x, cy + ry - 14 - (x % 5), 4 + (x % 7), '#2a3a1e', '#5b7a3a');
  // the bow's torpedo doors (east) and the propeller guard (west)
  for (const dy of [-14, 6]) { p.rect(W - 60, cy + dy, 14, 8, INK); p.rect(W - 58, cy + dy + 2, 10, 4, '#2a1810'); }
  p.tube([[24, cy - 10], [10, cy], [24, cy + 10]], 3, 3, R.metal);
  // the Saurians' marks: painted eyes along the side and claw hands
  for (const x of [cx - 200, cx + 120]) { p.blob(x, cy + 8, 14, 9, ['#1a2a14', '#3e6a40', '#6a9a4a', '#a8d070', '#d8f0a0'], { flat: true }); p.blob(x + 2, cy + 8, 4, 6, [INK, INK, INK, INK, INK], { flat: true }); }
  for (const x of [cx - 120, cx - 60, cx + 40, cx + 200]) for (let f = -1; f <= 1; f++) p.line(x, cy + 20, x + f * 5, cy + 30, '#a8d070', 2);
  // the breach at the stern quarter (squares 47–50 of the box), torn open
  p.blob(48 * PX + 4, 10.5 * PX, 26, 22, [INK, '#160c08', '#24140e', '#24140e', '#24140e'], { flat: true });
  for (let a = 0; a < 14; a++) p.line(48 * PX + 4 + Math.cos(a * 0.45) * 26, 10.5 * PX + Math.sin(a * 0.45) * 22, 48 * PX + 4 + Math.cos(a * 0.45) * 32, 10.5 * PX + Math.sin(a * 0.45) * 27, RUSTHULL[3], 2);
  // the conning tower (squares 22–29 × 1–6 of the box) with the hatch left open
  const tx = 22 * PX, ty = 1 * PX;
  p.next();
  p.rect(tx, ty + 4, 8 * PX, 5 * PX + 8, RUSTHULL[1]);
  p.rect(tx + 4, ty + 6, 8 * PX - 8, 5 * PX + 2, RUSTHULL[2]);
  p.rect(tx + 4, ty + 6, 8 * PX - 8, 6, RUSTHULL[4]);
  // the deck inside the tower is the walkable square: leave it to the tiles
  for (let y = 2 * PX; y < 6 * PX; y++) for (let x = 23 * PX; x < 29 * PX; x++) p.g[y][x] = '';
  // the periscope and a torn flag of net on a pole
  p.tube([[tx + 6 * PX, ty + 6], [tx + 6 * PX, ty - 10]], 3, 2.4, R.yellow);
  p.rect(tx + 6 * PX - 2, ty - 14, 10, 5, R.yellow[2]);
  p.dot(tx + 6 * PX + 6, ty - 12, '#b2ffff');
  // the gangway of planks over the hull, from the tower to the beach (squares 25–26)
  for (let y = 6 * PX; y < H; y++) for (let x = 25 * PX; x < 27 * PX; x++) p.g[y][x] = '';
  for (let y = 6 * PX; y < 16 * PX; y += 6) { p.rect(25 * PX, y, 2 * PX, 5, '#9b7a4d'); p.rect(25 * PX, y + 5, 2 * PX, 1, '#5e4024'); }
  p.line(25 * PX - 1, 6 * PX, 25 * PX - 1, 16 * PX, '#5e4024');
  p.line(27 * PX, 6 * PX, 27 * PX, 16 * PX, '#5e4024');
  p.rimLight('#ffd8a0');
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

const PAINT = { sub: [paintSub, 46, 33], egg: [paintEgg, 0, 0], tree: [paintTree, 0, 0] };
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
  if (sec.templateId === 'cz_saurios' && level === 0) big.push({ kind: 'sub', x: 46, y: 33, w: 52, h: 16 });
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
      ctx.drawImage(art(b.kind), b.x * g, b.y * g, b.w * g, b.h * g);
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
export function arcAmbient(sec) {
  for (const t of timers) clearTimeout(t);
  timers = [];
  const level = sec?.floors?.[sec.floor]?.level ?? 0;
  const list = AMBIENT[sec?.templateId]?.[level];
  if (!list) return;
  // loaded on first use, so the map layer above also runs where there is no audio (tests)
  let sfx = () => {};
  import('./sfx.js').then((m) => { sfx = m.sfx; }).catch(() => {});
  for (const [name, every, extra] of list) {
    const go = () => { if (!document.hidden) sfx(name, 0.8); timers.push(setTimeout(go, (every + Math.random() * extra) * 1000)); };
    timers.push(setTimeout(go, (1 + Math.random() * every) * 1000));
  }
}
