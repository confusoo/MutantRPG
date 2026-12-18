// Interactive spots of the map on screen: map details that carry `look`,
// `shop` or `act` (any map, any floor), plus the Ark camp's own spots
// (public/ark-spots.js). Shared by the server, which checks distances, and
// by the map, which highlights and opens them.
import { ARK_SPOTS, arkRect } from './ark-spots.js';
import { camp, propShown } from './camp.js';

export const REACH = 2; // squares between a player's token and the thing

export const ACTS = ['radio', 'board', 'well', 'jukebox', 'grave', 'scope', 'egg'];

const interactive = (d) => !!d && (d.look || d.shop || d.act);

// [{ id, x, y, w, h, look, shop, act, ark }] — x/y/w/h in cells (may be fractional)
export function spotList(details, { camp: isCamp = false, tiles = '', cols = 0 } = {}) {
  const out = [];
  (details || []).forEach((d, i) => {
    if (!interactive(d)) return;
    out.push({ id: 'd' + i, x: d.x, y: d.y, w: d.w || 1, h: d.h || 1, look: d.look, shop: d.shop, act: d.act, type: d.type });
  });
  if (isCamp)
    for (const s of ARK_SPOTS) {
      if (s.at && tiles) {
        const prop = camp.find((p) => p.kind === s.kind && p.x === s.at[0] && p.y === s.at[1]);
        if (prop && !propShown(prop, tiles, cols)) continue; // painted over by the GM
      }
      out.push({ id: 'a:' + s.key, ...arkRect(s), look: s.look, shop: s.shop, act: s.act, ark: true, type: s.kind });
    }
  return out;
}

// A find is inspectable once discovered. GM notes never become its description.
export function findCard(it) {
  return { id: 'item:' + it.id, x: it.x, y: it.y, w: 1, h: 1, look: { t: it.name } };
}

// whole cells a spot covers
export function cellBox(r) {
  const x0 = Math.floor(r.x + 0.001), y0 = Math.floor(r.y + 0.001);
  return { x0, y0, x1: Math.max(x0, Math.ceil(r.x + r.w - 0.001) - 1), y1: Math.max(y0, Math.ceil(r.y + r.h - 0.001) - 1) };
}

// squares between a token and a spot (0 = touching or on it; diagonals count as 1)
export function spotGap(t, r) {
  const b = cellBox(r), size = t.size || 1;
  const dx = Math.max(0, b.x0 - (t.x + size - 1), t.x - b.x1);
  const dy = Math.max(0, b.y0 - (t.y + size - 1), t.y - b.y1);
  return Math.max(dx, dy);
}

// the spot under a point in cells (top-most = lowest on screen wins)
export function spotAt(list, x, y) {
  let best = null;
  for (const s of list)
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h && (!best || s.y + s.h >= best.y + best.h)) best = s;
  return best;
}

// a short name for any spot, also when it only has an act or a shop
export const ACT_TITLE = {
  radio: 'Rádio', board: 'Mural', well: 'Poço', jukebox: 'Vitrola', grave: 'Memorial', scope: 'Luneta', egg: 'Algo curioso',
};
export function spotTitle(s, shops = {}) {
  return s.look?.t || (s.shop && shops[s.shop]?.name) || ACT_TITLE[s.act] || 'Objeto';
}
