// Authoring kit for the atlas maps. Runs offline only (scripts/build-world.mjs):
// the server reads the compiled JSON. Every call places something at a
// coordinate chosen by hand in layouts.mjs; the seeded noise only roughens
// edges so a hand-placed forest or dune does not look like a perfect ellipse.

import { PROP_INFO } from '../../public/world-art.js';
import { BLOCK } from '../../sector-rules.js';

// tiles nothing can be stood on or built over: walls, bedrock, deep water, void
const HARD = new Set('#BvhWUCXfwZ'.split(''));

// After later passes (stairs cleared, tunnels dug, breaches opened) a solid
// prop may stand on squares that are open again: drop it, so nothing is drawn
// where nothing is in the way. Returns the props that still fit.
export function reconcile(tiles, cols, details) {
  return details.filter((d) => {
    const info = PROP_INFO[d.type];
    if (!info?.solid) return true;
    for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) {
      const ch = tiles[y * cols + x];
      if (ch !== 'Q' && ch !== 'J' && !HARD.has(ch)) return false;
    }
    return true;
  });
}

// Last pass on a floor's props: no two props on one square, nothing standing
// in a wall (except what hangs on one) or in deep water (except what floats).
// Finds keep their prop first, then windows, then solid things.
const ON_WALL = new Set(['window', 'vine', 'poster', 'banner', 'plaque', 'clock', 'photo', 'flag']);
const ON_WATER = new Set(['boat', 'reeds', 'net']);
export function tidy(tiles, cols, details, secrets = []) {
  const clue = new Set(secrets.map((c) => `${c.x},${c.y}`));
  const rank = (d) => (clue.has(`${d.x},${d.y}`) ? 0 : d.type === 'window' ? 1 : PROP_INFO[d.type]?.solid ? 2 : 3);
  const order = details.map((d, i) => [d, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]);
  const taken = new Set(), keep = new Set();
  for (const [d, i] of order) {
    let ok = true;
    for (let y = d.y; y < d.y + d.h && ok; y++) for (let x = d.x; x < d.x + d.w && ok; x++) {
      const ch = tiles[y * cols + x];
      if (taken.has(y * cols + x)) ok = false;
      else if (HARD.has(ch) && ch !== 'w' && !ON_WALL.has(d.type)) ok = false;
      else if (ch === 'w' && !ON_WATER.has(d.type)) ok = false;
    }
    if (rank(d) === 0) ok = true; // a find always keeps its object
    if (!ok) continue;
    keep.add(i);
    for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) taken.add(y * cols + x);
  }
  return details.filter((_, i) => keep.has(i));
}

const mulberry = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// tiles a building's walls and furniture use, so roads and terrain never paint over them
const SOLID = new Set('#BvhWUCXSgKeyFDmQJ'.split(''));

export function makeMap(cols, rows, ground, seed) {
  const cells = Array(cols * rows).fill(ground);
  const details = [], buildings = [], labels = [], secrets = [];
  const reserved = new Set(); // building footprints: terrain passes leave them alone
  const rng = mulberry(seed * 7919 + 13);
  const lattice = Array.from({ length: 64 * 64 }, rng);
  const inb = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;
  const get = (x, y) => (inb(x, y) ? cells[y * cols + x] : null);
  const put = (x, y, ch) => { if (inb(x, y)) cells[y * cols + x] = ch; };
  const soft = (x, y, ch) => { if (inb(x, y) && !reserved.has(y * cols + x)) cells[y * cols + x] = ch; };

  // smooth value noise in [0, 1]
  const noise = (x, y, scale = 8) => {
    const fx = x / scale, fy = y / scale, ix = Math.floor(fx), iy = Math.floor(fy);
    const at = (a, b) => lattice[((a & 63) * 64 + (b & 63))];
    const sx = fx - ix, sy = fy - iy, ux = sx * sx * (3 - 2 * sx), uy = sy * sy * (3 - 2 * sy);
    const top = at(ix, iy) * (1 - ux) + at(ix + 1, iy) * ux;
    const bot = at(ix, iy + 1) * (1 - ux) + at(ix + 1, iy + 1) * ux;
    return top * (1 - uy) + bot * uy;
  };
  const chance = (p) => rng() < p;
  const pick = (list) => list[Math.floor(rng() * list.length)];

  const rect = (x, y, w, h, ch, force = false) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) (force ? put : soft)(xx, yy, ch); };
  const frame = (x, y, w, h, ch) => {
    for (let xx = x; xx < x + w; xx++) { soft(xx, y, ch); soft(xx, y + h - 1, ch); }
    for (let yy = y; yy < y + h; yy++) { soft(x, yy, ch); soft(x + w - 1, yy, ch); }
  };

  // organic patch: paint(x, y, depth) with depth 0 at the edge, 1 at the centre
  const blob = (cx, cy, rx, ry, paint, rough = 0.35, scale = 6) => {
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++)
      for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
        if (!inb(x, y) || reserved.has(y * cols + x)) continue;
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        const edge = 1 + (noise(x, y, scale) - 0.5) * 2 * rough;
        if (d < edge) paint(x, y, 1 - d / edge);
      }
  };
  const fill = (x, y, w, h, paint) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (inb(xx, yy) && !reserved.has(yy * cols + xx)) paint(xx, yy); };

  // a thick polyline; paint(x, y, offset) gets the distance from the centre line
  const stroke = (pts, width, paint) => {
    const r = width / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 || 1;
      for (let k = 0; k <= n; k++) {
        const cx = x0 + ((x1 - x0) * k) / n, cy = y0 + ((y1 - y0) * k) / n;
        for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
          for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
            const d = Math.hypot(x + 0.5 - cx - 0.5, y + 0.5 - cy - 0.5);
            if (d <= r && inb(x, y) && !reserved.has(y * cols + x)) paint(x, y, d / Math.max(r, 0.5));
          }
      }
    }
  };
  const path = (pts, width = 3, ch = '.') => stroke(pts, width, (x, y) => soft(x, y, ch));
  const road = (pts, width = 6, { ch = '_', mark = true, edge = 'l' } = {}) => {
    stroke(pts, width + 2, (x, y, d) => { if (edge && get(x, y) !== ch && get(x, y) !== '-') soft(x, y, edge); });
    stroke(pts, width, (x, y) => soft(x, y, ch));
    if (mark) for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let k = 0; k <= n; k++) if (k % 4 < 2) soft(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), '-');
    }
  };
  const river = (pts, width = 5, bank = '~') => {
    stroke(pts, width + 4, (x, y) => soft(x, y, bank));
    stroke(pts, width, (x, y) => soft(x, y, 'w'));
  };
  // plank bridge across whatever is under it
  const bridge = (x, y, len, dir = 'h', width = 3) => {
    for (let i = 0; i < len; i++) for (let j = 0; j < width; j++) dir === 'h' ? soft(x + i, y + j, 'k') : soft(x + j, y + i, 'k');
    prop('rope', dir === 'h' ? x : x - 1, dir === 'h' ? y - 1 : y, 1, 1, 2);
  };
  const scatter = (x, y, w, h, ch, p, ok = () => true) => fill(x, y, w, h, (xx, yy) => { if (ok(get(xx, yy), xx, yy) && chance(p)) soft(xx, yy, ch); });
  // a prop from the registry (public/world-art.js). A solid one marks its
  // whole footprint as blocking ('Q': walking, 'J': walking and sight), so
  // what is drawn and what is in the way are the same squares. Walls and
  // water under it stay as they are.
  const prop = (type, x, y, w, h, v = (x * 3 + y) % 10) => {
    const info = PROP_INFO[type];
    w ??= info?.w ?? 1; h ??= info?.h ?? 1;
    if (!inb(x, y) || x + w > cols || y + h > rows) return;
    details.push({ type, x, y, w, h, v });
    if (info?.solid) for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++)
      if (!HARD.has(get(xx, yy))) { put(xx, yy, info.solid === 2 ? 'J' : 'Q'); reserved.add(yy * cols + xx); } // later terrain passes leave it alone
  };
  // a large prop near (x0, y0): the nearest spot where its footprint is open
  // ground, touches no other prop, stairs or doorway, and avoid() allows it
  const big = (type, x0, y0, v = 0, avoid = () => false) => {
    const { w, h } = PROP_INFO[type];
    const doors = buildings.filter((b) => b.door).map((b) => b.door);
    const fits = (x, y) => {
      if (!inb(x, y) || x + w > cols || y + h > rows || avoid(x, y, w, h)) return false;
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
        const ch = get(xx, yy);
        if (BLOCK.has(ch) || ch === 'L' || ch === 'H' || ch === '~') return false;
      }
      if (doors.some((d) => d.x >= x - 3 && d.x <= x + w + 2 && d.y >= y - 3 && d.y <= y + h + 2)) return false;
      if (secrets.some((c) => c.x >= x - 1 && c.x <= x + w && c.y >= y - 1 && c.y <= y + h)) return false;
      return !details.some((d) => d.x < x + w + 1 && d.x + d.w > x - 1 && d.y < y + h + 1 && d.y + d.h > y - 1);
    };
    for (let r = 0; r <= 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !fits(x0 + dx, y0 + dy)) continue;
      prop(type, x0 + dx, y0 + dy, w, h, v);
      return { x: x0 + dx, y: y0 + dy };
    }
    return null;
  };
  const label = (x, y, text) => labels.push({ x, y, text });

  // ------------------------------------------------------------ buildings
  // o: { x, y, w, h, name, wall, floor, door: 's'|'n'|'e'|'w', at, layout,
  //      back, windows, props, secret, roof, yard, porch }
  // layout: hall | split | splitH | grid | corridor | wings | cells
  const building = (o) => {
    const { x, y, w, h, wall = 'B', floor = 'I', layout = 'hall', door = 's', windows = true, roof = buildings.length % 3 } = o;
    const keep = new Set(); // doorways and the cells in front of them stay clear
    const keepAround = (cx, cy) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) keep.add(`${cx + dx},${cy + dy}`); };
    for (let yy = y - 1; yy <= y + h; yy++) for (let xx = x - 1; xx <= x + w; xx++) if (inb(xx, yy)) reserved.delete(yy * cols + xx);
    rect(x, y, w, h, wall, true);
    rect(x + 1, y + 1, w - 2, h - 2, floor, true);
    const rooms = [];
    const vwall = (wx, y0, y1, gap) => { for (let yy = y0; yy <= y1; yy++) if (yy !== gap && yy !== gap + 1) put(wx, yy, wall); keepAround(wx, gap); keepAround(wx, gap + 1); };
    const hwall = (wy, x0, x1, gap) => { for (let xx = x0; xx <= x1; xx++) if (xx !== gap && xx !== gap + 1) put(xx, wy, wall); keepAround(gap, wy); keepAround(gap + 1, wy); };
    const ix = x + 1, iy = y + 1, iw = w - 2, ih = h - 2;
    if (layout === 'hall') rooms.push([ix, iy, iw, ih]);
    else if (layout === 'split') {
      const m = x + Math.floor(w * (o.ratio || 0.45));
      vwall(m, iy, iy + ih - 1, iy + Math.floor(ih / 2) - 1);
      rooms.push([ix, iy, m - ix, ih], [m + 1, iy, x + w - 1 - (m + 1), ih]);
    } else if (layout === 'splitH') {
      const m = y + Math.floor(h * (o.ratio || 0.5));
      hwall(m, ix, ix + iw - 1, ix + Math.floor(iw / 2) - 1);
      rooms.push([ix, iy, iw, m - iy], [ix, m + 1, iw, y + h - 1 - (m + 1)]);
    } else if (layout === 'grid') {
      const mx = x + Math.floor(w / 2), my = y + Math.floor(h / 2);
      vwall(mx, iy, my - 1, iy + Math.floor((my - iy) / 2) - 1);
      vwall(mx, my + 1, iy + ih - 1, my + 1 + Math.floor((iy + ih - my - 1) / 2) - 1);
      hwall(my, ix, ix + iw - 1, ix + 2);
      hwall(my, mx + 1, ix + iw - 1, ix + iw - 4);
      put(mx, my, wall);
      rooms.push([ix, iy, mx - ix, my - iy], [mx + 1, iy, x + w - 2 - mx, my - iy], [ix, my + 1, mx - ix, y + h - 2 - my], [mx + 1, my + 1, x + w - 2 - mx, y + h - 2 - my]);
    } else if (layout === 'corridor' || layout === 'cells') {
      // a 2-row hall through the middle, small rooms on both sides
      const cy0 = y + Math.floor(h / 2) - 1, span = layout === 'cells' ? 4 : o.span || 6;
      hwall(cy0 - 1, ix, ix + iw - 1, -99);
      hwall(cy0 + 2, ix, ix + iw - 1, -99);
      for (let rx = ix; rx < ix + iw; rx += span + 1) {
        const rw = Math.min(span, ix + iw - rx);
        if (rw < 2) break;
        if (rx + span < ix + iw) { for (let yy = iy; yy < cy0 - 1; yy++) put(rx + span, yy, wall); for (let yy = cy0 + 3; yy < iy + ih; yy++) put(rx + span, yy, wall); }
        const dx = rx + Math.floor(rw / 2) - 1;
        put(dx, cy0 - 1, floor); put(dx + 1, cy0 - 1, floor); keepAround(dx, cy0 - 1); keepAround(dx + 1, cy0 - 1);
        put(dx, cy0 + 2, floor); put(dx + 1, cy0 + 2, floor); keepAround(dx, cy0 + 2); keepAround(dx + 1, cy0 + 2);
        if (layout === 'cells') { put(dx, cy0 - 1, 'f'); put(dx, cy0 + 2, 'f'); } // barred cell fronts, walkable gap beside
        rooms.push([rx, iy, rw, cy0 - 1 - iy], [rx, cy0 + 3, rw, iy + ih - cy0 - 3]);
      }
      for (let xx = ix; xx < ix + iw; xx++) { keep.add(`${xx},${cy0}`); keep.add(`${xx},${cy0 + 1}`); }
    } else if (layout === 'wings') {
      // a central hall with a side room at each end
      const a = x + Math.floor(w / 4), b = x + w - 1 - Math.floor(w / 4);
      vwall(a, iy, iy + ih - 1, iy + Math.floor(ih / 2) - 1);
      vwall(b, iy, iy + ih - 1, iy + Math.floor(ih / 2) - 1);
      rooms.push([a + 1, iy, b - a - 1, ih], [ix, iy, a - ix, ih], [b + 1, iy, x + w - 2 - b, ih]);
    }
    // doors (two cells wide) on the chosen side, plus an optional back door
    const doorAt = (side, at) => {
      let dx, dy, ox, oy;
      if (side === 's') { dx = x + (at ?? Math.floor(w / 2) - 1); dy = y + h - 1; ox = 0; oy = 1; }
      if (side === 'n') { dx = x + (at ?? Math.floor(w / 2) - 1); dy = y; ox = 0; oy = -1; }
      if (side === 'e') { dx = x + w - 1; dy = y + (at ?? Math.floor(h / 2) - 1); ox = 1; oy = 0; }
      if (side === 'w') { dx = x; dy = y + (at ?? Math.floor(h / 2) - 1); ox = -1; oy = 0; }
      const second = ox ? [dx, dy + 1] : [dx + 1, dy];
      for (const [cx, cy] of [[dx, dy], second]) {
        put(cx, cy, floor);
        keepAround(cx, cy);
        for (let k = 1; k <= 2; k++) if (SOLID.has(get(cx + ox * k, cy + oy * k)) || get(cx + ox * k, cy + oy * k) === 'w') put(cx + ox * k, cy + oy * k, o.apron || '.');
        keepAround(cx - ox, cy - oy);
      }
      return { x: dx, y: dy, out: { x: dx + ox * 2, y: dy + oy * 2 } };
    };
    // door 'none': an underground room entered only by its stairs or a breach
    const d = door === 'none' ? { x: x + 1, y: y + 1, out: { x: x + Math.floor(w / 2), y: y + Math.floor(h / 2) } } : doorAt(door, o.at);
    if (o.back) doorAt(o.back, o.backAt);
    // windows on the long walls, away from doors
    if (windows) {
      for (let xx = x + 3; xx < x + w - 3; xx += o.windowGap || 5) for (const wy of [y, y + h - 1]) {
        if (keep.has(`${xx},${wy}`) || keep.has(`${xx},${wy + (wy === y ? 1 : -1)}`) || get(xx, wy) !== wall) continue;
        put(xx, wy, 'Q'); prop('window', xx, wy, 1, 1, (xx + wy) % 10);
      }
    }
    // furnishing: props along room walls, never in a doorway lane
    const free = (cx, cy) => get(cx, cy) === floor && !keep.has(`${cx},${cy}`);
    const kit = o.props || ['table', 'chair', 'cabinet', 'lamp'];
    let k = 0;
    for (const [rx, ry, rw, rh] of rooms) {
      if (!kit.length || rw < 2 || rh < 2) continue;
      const spots = [];
      for (let xx = rx; xx < rx + rw; xx++) spots.push([xx, ry]);
      for (let yy = ry + 1; yy < ry + rh; yy++) spots.push([rx, yy], [rx + rw - 1, yy]);
      const want = Math.min(spots.length, Math.max(2, Math.round((rw * rh) / 9)));
      let placed = 0;
      for (let i = 0; i < spots.length && placed < want; i += Math.max(1, Math.floor(spots.length / want))) {
        const [sx, sy] = spots[i];
        if (!free(sx, sy)) continue;
        const type = kit[k++ % kit.length];
        // the registry says whether it is in the way (a bed is, a cup is not)
        prop(type, sx, sy, 1, 1, (buildings.length + k) % 10);
        placed++;
      }
    }
    // one written clue per building, in the largest room, off the walls
    const big = rooms.slice().sort((a, b) => b[2] * b[3] - a[2] * a[3])[0];
    let sx = big[0] + Math.floor(big[2] / 2), sy = big[1] + Math.floor(big[3] / 2);
    if (!free(sx, sy)) { sx = big[0] + 1; sy = big[1] + 1; }
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) reserved.add(yy * cols + xx);
    const rec = { id: `${o.env}-${buildings.length}`, name: o.name, x, y, w, h, door: door === 'none' ? null : { x: d.x, y: d.y }, roof };
    buildings.push(rec);
    if (o.name && door === 'none') label(d.out.x, d.out.y, o.name);
    else if (o.name) {
      label(d.out.x, d.out.y, o.name);
      prop('sign', d.out.x + (door === 'n' || door === 's' ? 2 : 0), d.out.y + (door === 'e' || door === 'w' ? 2 : 0), 1, 1, buildings.length % 10);
    }
    return { ...rec, rooms, clue: { x: sx, y: sy }, out: d.out };
  };

  // a walled compound: perimeter with gates (list of [side, offset])
  const wallRing = (x, y, w, h, ch, gates = []) => {
    frame(x, y, w, h, ch);
    for (const [side, at, size = 4] of gates)
      for (let i = 0; i < size; i++) {
        if (side === 'n') put(x + at + i, y, '.');
        if (side === 's') put(x + at + i, y + h - 1, '.');
        if (side === 'w') put(x, y + at + i, '.');
        if (side === 'e') put(x + w - 1, y + at + i, '.');
      }
  };

  // an interactive prop (see public/spots.js): look { t, d }, shop '<id>' from
  // public/shops.js, act 'radio'|'board'|'well'|'jukebox'|'grave'|'scope'|'egg'.
  // Returns the detail, or null when the prop did not fit on the map.
  const spot = (type, x, y, { look, shop, act, w, h, v } = {}) => {
    const n = details.length;
    prop(type, x, y, w, h, v);
    if (details.length === n) return null;
    const d = details.at(-1);
    if (look) d.look = { t: String(look.t || ''), d: String(look.d || '') };
    if (shop) d.shop = shop;
    if (act) d.act = act;
    return d;
  };

  return { cols, rows, cells, details, buildings, labels, secrets, reserved, rng, chance, pick, noise, inb, get, put, soft, rect, frame, blob, fill, stroke, path, road, river, bridge, scatter, prop, spot, big, label, building, wallRing };
}
