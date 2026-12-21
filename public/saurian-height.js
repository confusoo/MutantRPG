import { grids, RISE, WIDTH, MAX_TIER } from './covil-grid.js';

export { RISE, MAX_TIER };
export const isCovil = s => (s?.templateId || s?.env) === 'cz_saurios';
export const covilLevel = s => s?.floors?.[s.floor]?.level ?? 0;

// The atlas and live snapshots use different floor indices, especially when
// two players are in different compartments. Always key by physical level.
export function tierAt(s, x, y) {
  if (!isCovil(s) || x < 0 || y < 0 || x >= WIDTH) return 0;
  const row = grids[covilLevel(s)]?.[Math.floor(y)];
  return row ? row.charCodeAt(Math.floor(x)) - 48 : 0;
}
export const heightAtCell = (s, x, y) => RISE * tierAt(s, x, y);

// Check the entire footprint. A diagonal must clear both orthogonal routes
// around a corner, just like the wall test in sector-rules.
export function canTraverse(s, x, y, u, v, size = 1) {
  if (!isCovil(s)) return true;
  if (Math.max(Math.abs(x - u), Math.abs(y - v)) > 1) return false;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const a = tierAt(s, x+i, y+j), b = tierAt(s, u+i, v+j);
    if (Math.abs(a - b) > 1) return false;
    if (x !== u && y !== v) {
      const c = tierAt(s, x+i, v+j), d = tierAt(s, u+i, y+j);
      if (Math.max(Math.abs(a-c), Math.abs(b-c), Math.abs(a-d), Math.abs(b-d)) > 1) return false;
    }
  }
  return true;
}

// Sample the ends of the actual step. Bilinear filtering at a corner would
// pull the feet up onto adjacent walls as the miniature passed them.
export function footHeight(s, p, size = 1) {
  if (!isCovil(s)) return 0;
  const x = p.x + size / 2, y = p.y + size / 2;
  if (p.k == null) return heightAtCell(s, x, y);
  const a = heightAtCell(s, Math.round(p.x - p.dx * p.k) + size/2, Math.round(p.y - p.dy * p.k) + size/2);
  const b = heightAtCell(s, Math.round(p.x + p.dx * (1-p.k)) + size/2, Math.round(p.y + p.dy * (1-p.k)) + size/2);
  const f = Math.max(0, Math.min(1, (p.k - (a < b ? .06 : .28)) / .66));
  return a + (b-a)*f*f*(3-2*f);
}
