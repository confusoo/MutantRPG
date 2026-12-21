// Movement and sight rules for sector maps, shared by the server (authority)
// and the browser (previews). Pure functions over a sector's tile string:
// one character per cell, row by row (see sectors.js / public/tiles.js).
import { SUB, subHalf } from './public/hull.js';
import { canTraverse, isCovil, heightAtCell } from './public/saurian-height.js';
import { campSolids, campSightObjects } from './public/camp.js';

// walls, fences, bedrock, deep water and open air can't be walked through;
// nor can barrels 'y', sandbags 'n', power poles 'E', sinkholes 'O',
// crates 'g', shelves 'S', plank walls 'W' and containers 'K',
// car wrecks 'c', machinery 'm', furniture 'e', tents 'D' and campfires 'F',
// and the ground under a solid atlas prop: 'Q' (low) and 'J' (tall)
export const BLOCK = new Set(['#', 'B', 'v', 'h', 'U', 'C', 'f', 'X', 'w', 'Z', 'y', 'n', 'E', 'O', 'g', 'S', 'W', 'K', 'c', 'm', 'e', 'D', 'F', 'Q', 'J']);
// walls, fences, bedrock and the tall solid things (crates, shelves, plank
// walls, containers, tents) hide what is behind them; barrels, sandbags,
// poles, sinkholes, wrecks, machines, furniture and fires are low: you see past them
export const OPAQUE = new Set(['#', 'B', 'v', 'h', 'U', 'C', 'f', 'X', 'g', 'S', 'W', 'K', 'D', 'J']);
// what blocked walking before solid objects did: the rules never cut off a
// place that could be reached with these (see solid())
const WALLS_ONLY = new Set(['#', 'B', 'v', 'h', 'U', 'C', 'f', 'X', 'w', 'Z', 'y', 'n', 'E', 'O', 'g', 'S', 'W', 'K']);

// Is this sector on the table showing the Ark's ground (big drawn props)?
// Works for the server's sector and the one the browser gets.
export const campGround = (s) => !!s?.camp && (s.floors?.[s.floor]?.level ?? 0) === 0;

// The tiles the rules run on, before the GM's marks: solid objects block
// walking and the big props of the Ark block their whole drawn footprint
// (stand-ins: '#' blocks walking and sight, 'y' blocks walking, '.' is open).
// Wrecks remain fixed. Other objects can yield where they
// would split a walkable area, the cheapest gap through them stays open.
let memo = { tiles: null, cols: 0, camp: false, out: '' };
export function solid(tiles, cols, camp = false) {
  if (memo.tiles === tiles && memo.cols === cols && memo.camp === !!camp) return memo.out;
  const t = tiles.split('');
  const vehicles = new Set();
  if (camp) for (const [i, v] of campSolids(tiles, cols, vehicles)) t[i] = v === 'o' ? '#' : v === 'b' ? 'y' : '.';
  // Route connectivity repairs around wrecks, never through their bodywork.
  for (const i of vehicles) if (t[i] === '.' && tiles[i] !== 'c') vehicles.delete(i);
  const out = keepOpen(tiles, t, cols, vehicles);
  memo = { tiles, cols, camp: !!camp, out };
  return out;
}

// t: the tiles with objects made solid; base: the same map before. Reopen
// object cells (never walls) until every area that was one piece in `base`
// is one piece again.
function keepOpen(base, t, cols, vehicles) {
  const n = t.length, rows = Math.floor(n / cols);
  const wasOpen = (i) => base[i] !== 'c' && !vehicles.has(i) && !WALLS_ONLY.has(base[i]);
  const open = (i) => !BLOCK.has(t[i]);
  const nbrs = (i, f) => {
    const x = i % cols, y = (i / cols) | 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const j = ny * cols + nx;
        // no cutting the corner of something solid
        if (dx && dy && (!f(y * cols + nx) || !f(ny * cols + x))) continue;
        if (f(j)) cb(j);
      }
  };
  let cb;
  const seen = new Uint8Array(n);
  for (let s0 = 0; s0 < n; s0++) {
    if (seen[s0] || !wasOpen(s0)) continue;
    // one area as the walls alone shape it
    const area = [s0];
    seen[s0] = 1;
    cb = (j) => { if (!seen[j]) { seen[j] = 1; area.push(j); } };
    for (let k = 0; k < area.length; k++) nbrs(area[k], wasOpen);
    const free = area.filter(open);
    if (free.length < 2) continue;
    // grow from the first free cell; when a part can't be reached, dig the
    // fewest object cells (0-1 search) to the nearest free cell not reached yet
    const inArea = new Uint8Array(n);
    for (const i of area) inArea[i] = 1;
    const reached = new Uint8Array(n);
    const flood = (from) => {
      const q = [from];
      reached[from] = 1;
      cb = (j) => { if (inArea[j] && !reached[j]) { reached[j] = 1; q.push(j); } };
      for (let k = 0; k < q.length; k++) nbrs(q[k], open);
    };
    flood(free[0]);
    for (;;) {
      const next = free.find((i) => !reached[i]);
      if (next === undefined) break;
      const dist = new Int32Array(n).fill(-1), prev = new Int32Array(n).fill(-1);
      const dq = [];
      for (const i of area) if (reached[i]) { dist[i] = 0; dq.push(i); }
      let head = 0, goal = -1;
      // 0-1 BFS as a two-ended queue: free steps first
      const front = [];
      while (front.length || head < dq.length) {
        const i = front.length ? front.pop() : dq[head++];
        if (!reached[i] && open(i)) { goal = i; break; }
        cb = (j) => {
          if (!inArea[j]) return;
          const w = open(j) ? 0 : 1, d = dist[i] + w;
          if (dist[j] === -1 || d < dist[j]) { dist[j] = d; prev[j] = i; (w ? dq : front).push(j); }
        };
        // dig in straight steps only, so a dug way is never a squeeze between two corners
        const x = i % cols;
        for (const j of [i - cols, i + cols, x > 0 ? i - 1 : -1, x < cols - 1 ? i + 1 : -1]) if (j >= 0 && j < n) cb(j);
      }
      if (goal < 0) break;
      for (let i = prev[goal]; i >= 0 && !reached[i]; i = prev[i]) if (!open(i)) t[i] = '.';
      flood(goal);
    }
  }
  return t.join('');
}

// cells where an object (not a wall) is in the way, for the GM's 🧱 view
export function objectCells(tiles, cols, camp = false) {
  const t = solid(tiles, cols, camp), out = [];
  for (let i = 0; i < t.length; i++) if (BLOCK.has(t[i]) && !WALLS_ONLY.has(tiles[i])) out.push(i);
  return out;
}

// The GM's own say on walls: `walls` maps "x,y" to 'b' (block: a wall) or
// 'p' (pass: not a wall). Rules run on these effective tiles; the map still
// draws the real ones. `camp`: the sector shows the Ark's ground (campGround).
export function effective(tiles, cols, walls, camp = false) {
  const base = solid(tiles, cols, camp);
  if (!walls) return base;
  const ks = Object.keys(walls);
  if (!ks.length) return base;
  const t = base.split('');
  for (const k of ks) {
    const [x, y] = k.split(',').map(Number);
    const i = y * cols + x;
    if (i >= 0 && i < t.length) t[i] = walls[k] === 'b' ? '#' : '.';
  }
  return t.join('');
}

const at = (tiles, cols, rows, x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : tiles[y * cols + x]);

// can a token of `size` stand with its top-left corner on (x, y)?
export function fits(tiles, cols, rows, x, y, size = 1) {
  for (let dy = 0; dy < size; dy++)
    for (let dx = 0; dx < size; dx++) {
      const t = at(tiles, cols, rows, x + dx, y + dy);
      if (t === null || BLOCK.has(t)) return false;
    }
  return true;
}

// Parked vehicle tokens occupy their entire footprint during path search.
export function vehicleTerrain(tiles, cols, tokens, actor) {
  let out;
  for (const t of tokens) {
    if (!t.veh || t.hidden || t.id === actor.id || t.ride) continue;
    out ||= tiles.split('');
    for (let y=t.y; y<t.y+(t.size || 1); y++)
      for (let x=t.x; x<t.x+(t.size || 1); x++)
        if (x>=0 && x<cols && y>=0 && y*cols+x<tiles.length) out[y*cols+x]='c';
  }
  return out ? out.join('') : tiles;
}

// Every cell a token can reach in at most `max` steps (8 directions, a
// diagonal counts as one square, no cutting the corner of a wall).
// Pass the actor's sector layer for maps with ledges. Checking each edge
// allows a legal detour up the steps even when a direct climb is too steep.
// Returns a Map "x,y" -> steps. max <= 0 means no limit on distance.
export function reachable(tiles, cols, rows, from, max, sector) {
  const size = from.size || 1;
  const raised = isCovil(sector);
  const limit = max > 0 ? max : cols * rows;
  const out = new Map([[`${from.x},${from.y}`, 0]]);
  let frontier = [[from.x, from.y]];
  for (let step = 1; step <= limit && frontier.length; step++) {
    const next = [];
    for (const [x, y] of frontier)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
          if (out.has(k) || !fits(tiles, cols, rows, nx, ny, size)) continue;
          if (dx && dy && (!fits(tiles, cols, rows, x + dx, y, size) || !fits(tiles, cols, rows, x, y + dy, size))) continue;
          if (raised && !canTraverse(sector, x, y, nx, ny, size)) continue;
          out.set(k, step);
          next.push([nx, ny]);
        }
    frontier = next;
  }
  return out;
}

// Is a move from the token's cell to (x, y) allowed? Returns { ok } or { error }.
// The errors say why: blocked square, too far, or a wall in the way of a short move.
export function checkMove(tiles, cols, rows, tok, x, y, max, sector) {
  if (!fits(tiles, cols, rows, x, y, tok.size || 1)) return { error: "You can't stand there: a wall or obstacle is in the way." };
  if (x === tok.x && y === tok.y) return { ok: true };
  if (max > 0 && Math.max(Math.abs(x - tok.x), Math.abs(y - tok.y)) > max) return { error: 'Too far: up to {n} squares per move.' };
  const r = reachable(tiles, cols, rows, tok, max, sector);
  if (r.has(`${x},${y}`)) return { ok: true };
  if (isCovil(sector)) return { error: 'No route here. Try the steps or a gentler slope.' };
  if (max > 0 && reachable(tiles, cols, rows, tok, 0, sector).has(`${x},${y}`)) return { error: 'A wall is in the way: going around it takes more than {n} squares.' };
  return { error: 'There is no way through: walls block every path.' };
}

// Keep each painted object distinct, even where two solid footprints touch.
// Ordinary walls have no owner. Explicit GM walls always take precedence.
export function sightObjects(s) {
  if (!s) return null;
  const { cols, rows, tiles } = s;
  const owners = new Map();
  const mark = (x, y, owner) => {
    if (x >= 0 && x < cols && y >= 0 && y < rows) owners.set(y * cols + x, owner);
  };
  if (campGround(s)) campSightObjects(tiles, cols, mark);
  for (const d of s.details || []) {
    if (d.w === 1 && d.h === 1) continue;
    for (let y = d.y; y < d.y + d.h; y++)
      for (let x = d.x; x < d.x + d.w; x++)
        if (tiles[y * cols + x] === 'J') mark(x, y, d);
  }
  const level = s.floors?.[s.floor]?.level ?? 0;
  if (level === 0 && isCovil(s)) {
    for (let x = SUB.x0; x <= SUB.x1; x++) {
      const h = subHalf(x, 5);
      for (let y = SUB.cy - h; y <= SUB.cy + h; y++) mark(x, y, SUB);
    }
    for (let x = 40; x <= 45; x++)
      for (let y = 38; y <= 48; y++)
        if (tiles[y * cols + x] === 'U') mark(x, y, SUB);
  }
  for (const a of s.anim || []) {
    if (a.kind !== 'eggshine' || (a.level || 0) !== level) continue;
    for (let y = a.y; y < a.y + a.h; y++)
      for (let x = a.x; x < a.x + a.w; x++)
        if (tiles[y * cols + x] === '#') mark(x, y, a);
  }
  for (const [key, value] of Object.entries(s.walls || {})) {
    const [x, y] = key.split(',').map(Number);
    if (value === 'b') owners.delete(y * cols + x);
  }
  return owners;
}

// What a token sees: cells in `clear` radius are seen well, cells out to `dim`
// are barely seen. Walls stop the view; the wall itself is seen.
// Returns { clear: [keys], dim: [keys] }.
export function sight(tiles, cols, rows, tok, clear, dim, owners) {
  const size = tok.size || 1;
  const cx = tok.x + (size - 1) / 2, cy = tok.y + (size - 1) / 2;
  const R = Math.max(clear, dim);
  const res = { clear: [], dim: [] };
  for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++)
    for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d > R + 0.3) continue;
      if (!lineOfSight(tiles, cols, rows, Math.round(cx), Math.round(cy), x, y, owners)) continue;
      (d <= clear + 0.3 ? res.clear : res.dim).push(`${x},${y}`);
    }
  return res;
}

// a straight line from (x0, y0) to (x1, y1) with nothing opaque between them
export function lineOfSight(tiles, cols, rows, x0, y0, x1, y1, owners) {
  return !obstruction(tiles, cols, rows, x0, y0, x1, y1, owners);
}

// Attacks never get the "reveal a whole object" shortcut used by exploration.
// A raised bank may interrupt a shot even between two unobstructed squares.
export function attackObstruction(s, tiles, cols, rows, a, b) {
  if (!s) return '';
  if (!isCovil(s)) return obstruction(tiles, cols, rows, a.x, a.y, b.x, b.y);
  const center = t => Math.floor((t.size || 1) / 2);
  const x = a.x + center(a), y = a.y + center(a);
  const u = b.x + center(b), v = b.y + center(b);
  const eye = t => (t.veh ? 0.4 : 0.9) * (t.size || 1);
  return obstruction(tiles, cols, rows, x, y, u, v, null, {
    sector: s,
    start: heightAtCell(s, x, y) + eye(a),
    end: heightAtCell(s, u, v) + eye(b),
  });
}

function obstruction(tiles, cols, rows, x0, y0, x1, y1, owners, ray) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  const surface = ray && (ray.sector.floors?.[ray.sector.floor]?.level ?? 0) === 0;
  const onHull = (x, y) => Math.abs(y - SUB.cy) <= subHalf(x, 5);
  const deck = owners?.get(y0 * cols + x0) === SUB || (surface && (onHull(x0, y0) || onHull(x1, y1)));
  // Trace back across only the contiguous part of the target object.
  // From on deck, internal walls still block the view as usual.
  let target = owners?.get(y1 * cols + x1);
  if (target && owners.get(y0 * cols + x0) === target) target = null;
  for (let i = Math.ceil(n) - 1; i > 0; i--) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
    if (target && owners.get(y * cols + x) === target) continue;
    target = null;
    const tile = at(tiles, cols, rows, x, y);
    // Low outer rails grant cover. The sail and all interior bulkheads
    // remain opaque, as do the GM's explicit walls (effective tile '#').
    const rail = deck && tile === 'U' && onHull(x, y) && !(x >= 66 && x <= 75 && y >= 40 && y <= 46);
    if (!rail && OPAQUE.has(tile)) return 'Obstáculo bloqueando a visão.';
    if (ray && !rail && heightAtCell(ray.sector, x, y) >= ray.start + (ray.end - ray.start) * i / n)
      return 'Terreno elevado bloqueando a visão.';
  }
  return '';
}

// walls a generator may break open to make a way in (never bedrock, water or a sinkhole)
export const BREAKABLE = new Set(['#', 'B', 'v', 'h', 'U', 'C', 'f', 'W', 'g', 'S', 'K', 'y', 'n', 'E']);

// Map makers use this: every walkable pocket (a room, a tank, a fenced yard)
// that can't be reached from `starts` gets a breach of rubble through the
// thinnest wall (one or two cells) that separates it from the reached part.
// Pockets smaller than `minSize` cells are left alone. Returns the new tiles.
export function openUp(tiles, cols, rows, starts, minSize = 1) {
  const t = tiles.split('');
  const s = () => t.join('');
  for (let round = 0; round < 300; round++) {
    const cur = s();
    const reached = new Set();
    for (const st of starts) if (fits(cur, cols, rows, st.x, st.y)) for (const k of reachable(cur, cols, rows, st, 0).keys()) reached.add(k);
    if (!reached.size) return cur;
    let opened = false;
    const done = new Set(reached);
    for (let i = 0; i < t.length && !opened; i++) {
      const x = i % cols, y = (i / cols) | 0, k = `${x},${y}`;
      if (done.has(k) || !fits(cur, cols, rows, x, y)) continue;
      const region = reachable(cur, cols, rows, { x, y }, 0);
      for (const rk of region.keys()) done.add(rk);
      if (region.size < minSize) continue;
      // breaches: from a region cell, through 1-2 breakable cells, to a reached cell
      const cands = [];
      for (const rk of region.keys()) {
        const [rx, ry] = rk.split(',').map(Number);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
          for (let w = 1; w <= 2; w++) {
            let ok = true;
            for (let j = 1; j <= w; j++) if (!BREAKABLE.has(at(cur, cols, rows, rx + dx * j, ry + dy * j))) ok = false;
            if (ok && reached.has(`${rx + dx * (w + 1)},${ry + dy * (w + 1)}`)) { cands.push({ rx, ry, dx, dy, w }); break; }
          }
      }
      if (!cands.length) continue;
      cands.sort((a, b) => a.w - b.w);
      const thin = cands.filter((c) => c.w === cands[0].w);
      const c = thin[Math.floor(thin.length / 2)];
      for (let j = 1; j <= c.w; j++) t[(c.ry + c.dy * j) * cols + c.rx + c.dx * j] = 'r';
      opened = true;
    }
    if (!opened) return s();
  }
  return s();
}

// the other token (if any) that would share a square with `tok` standing at x,y.
// Players can't stack their token on someone else's: the one on top would catch
// every click and theirs could no longer be dragged.
export function blockedBy(tokens, tok, x, y) {
  const size = tok.size || 1;
  // someone riding in a vehicle is inside it: the vehicle is what takes space
  return tokens.find((o) => o.id !== tok.id && !o.hidden && !o.ride &&
    x < o.x + (o.size || 1) && o.x < x + size && y < o.y + (o.size || 1) && o.y < y + size) || null;
}
