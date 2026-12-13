// Movement and sight rules for sector maps, shared by the server (authority)
// and the browser (previews). Pure functions over a sector's tile string:
// one character per cell, row by row (see sectors.js / public/tiles.js).

// walls, fences, bedrock, deep water and open air can't be walked through;
// nor can barrels 'y', sandbags 'n', power poles 'E', sinkholes 'O',
// crates 'g', shelves 'S', plank walls 'W' and containers 'K'
export const BLOCK = new Set(['#', 'B', 'v', 'h', 'U', 'C', 'f', 'X', 'w', 'Z', 'y', 'n', 'E', 'O', 'g', 'S', 'W', 'K']);
// walls, fences, bedrock and the tall solid things (crates, shelves, plank
// walls, containers) hide what is behind them; barrels, sandbags, poles and
// sinkholes are low: you see past them
export const OPAQUE = new Set(['#', 'B', 'v', 'h', 'U', 'C', 'f', 'X', 'g', 'S', 'W', 'K']);

// The GM's own say on walls: `walls` maps "x,y" to 'b' (block: a wall) or
// 'p' (pass: not a wall). Rules run on these effective tiles; the map still
// draws the real ones.
export function effective(tiles, cols, walls) {
  if (!walls) return tiles;
  const ks = Object.keys(walls);
  if (!ks.length) return tiles;
  const t = tiles.split('');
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

// Every cell a token can reach in at most `max` steps (8 directions, a
// diagonal counts as one square, no cutting the corner of a wall).
// Returns a Map "x,y" -> steps. max <= 0 means no limit on distance.
export function reachable(tiles, cols, rows, from, max) {
  const size = from.size || 1;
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
          out.set(k, step);
          next.push([nx, ny]);
        }
    frontier = next;
  }
  return out;
}

// Is a move from the token's cell to (x, y) allowed? Returns { ok } or { error }.
// The errors say why: blocked square, too far, or a wall in the way of a short move.
export function checkMove(tiles, cols, rows, tok, x, y, max) {
  if (!fits(tiles, cols, rows, x, y, tok.size || 1)) return { error: "You can't stand there: a wall or obstacle is in the way." };
  if (x === tok.x && y === tok.y) return { ok: true };
  if (max > 0 && Math.max(Math.abs(x - tok.x), Math.abs(y - tok.y)) > max) return { error: 'Too far: up to {n} squares per move.' };
  const r = reachable(tiles, cols, rows, tok, max);
  if (r.has(`${x},${y}`)) return { ok: true };
  if (max > 0 && reachable(tiles, cols, rows, tok, 0).has(`${x},${y}`)) return { error: 'A wall is in the way: going around it takes more than {n} squares.' };
  return { error: 'There is no way through: walls block every path.' };
}

// What a token sees: cells in `clear` radius are seen well, cells out to `dim`
// are barely seen. Walls stop the view; the wall itself is seen.
// Returns { clear: [keys], dim: [keys] }.
export function sight(tiles, cols, rows, tok, clear, dim) {
  const size = tok.size || 1;
  const cx = tok.x + (size - 1) / 2, cy = tok.y + (size - 1) / 2;
  const R = Math.max(clear, dim);
  const res = { clear: [], dim: [] };
  for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++)
    for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d > R + 0.3) continue;
      if (!lineOfSight(tiles, cols, rows, Math.round(cx), Math.round(cy), x, y)) continue;
      (d <= clear + 0.3 ? res.clear : res.dim).push(`${x},${y}`);
    }
  return res;
}

// a straight line from (x0, y0) to (x1, y1) with nothing opaque between them
export function lineOfSight(tiles, cols, rows, x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 1; i < n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
    if (OPAQUE.has(at(tiles, cols, rows, x, y))) return false;
  }
  return true;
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
  return tokens.find((o) => o.id !== tok.id && !o.hidden &&
    x < o.x + (o.size || 1) && o.x < x + size && y < o.y + (o.size || 1) && o.y < y + size) || null;
}
