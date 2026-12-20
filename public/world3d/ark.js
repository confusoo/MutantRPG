import { iron, zinc, soot, rust, oak, timber, teal, linen, brass, glass, prop, seed } from './models.js';
import { ARK_SPOTS } from '../ark-spots.js';
import { WALKS } from '../ark-scene.js';
const sides = [-1, 1];
const half = Math.PI / 2;

// The three walk-up spots have explicit rectangles, no anchor tile in camp[].
export function commons(at, visible, reserve, hitbox, spots, tiles, cols) {
  for (const spec of ARK_SPOTS) {
    if (!spec.rect) continue;
    const { x, y, w, h } = spec.rect;
    let seen = false;
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++) {
        reserve.add((y + j) * cols + x + i);
        seen ||= visible(x + i, y + j);
      }
    if (!seen) continue;
    const draw = at(x + w / 2, y + h / 2);
    const spot = spots.find((s) => s.id === 'a:' + spec.key);
    if (spec.key === 'armario-vigia') {
      prop(draw, 'locker');
      draw('box', brass, 0.012, 0.742, 0.399, 0.114, 0.137, 0.063);
      hitbox(spot, x, y, w, h, 1.36);
    } else if (spec.key === 'cisterna') {
      draw('round', iron, 0, 0.259, 0, 2.77, 0.505, 2.77);
      draw('round', teal, 0, 0.523, 0, 2.58, 0.036, 2.58);
      draw('ring', zinc, 0, 0.579, 0, 2.992, 2.992, 0.814, half);
      for (let j = -6; j <= 6; j++) {
        const span = 2 * Math.sqrt(1.33 ** 2 - (j * 0.2) ** 2);
        draw('box', soot, j * 0.2, 0.598, 0, 0.024, 0.016, span);
        draw('box', soot, 0, 0.608, j * 0.2, span, 0.012, 0.026);
      }
      draw('box', oak, 0, 0.661, 1.174, 1.119, 0.094, 0.341);
      draw('round', linen, 0.239, 0.831, 1.164, 0.202, 0.253, 0.207);
      draw('ring', zinc, 0.359, 0.826, 1.164, 0.147, 0.152, 0.106);
      for (let j = 0; j < 7; j++)
        draw('ring', iron, -0.338 + j * 0.077, 0.721, 1.158, 0.136, 0.111, 0.069, j % 2 ? half : 0);
      hitbox(spot, x, y, w, h, 0.873);
    } else if (spec.key === 'palco-arena') {
      // The centre is a playable surface. Keep deck and stairs below token bases.
      for (let j = -8; j <= 8; j++)
        draw('box', j % 3 ? timber : oak, j * 0.404, 0.003, 0, 0.392, 0.014, 2.934);
      for (const i of sides) {
        draw('round', iron, i * 3.13, 1.26, -1.23, 0.094, 2.52, 0.092);
        draw('box', rust, i * 2.761, 2.134, -1.225, 0.667, 0.731, 0.052);
        draw('round', brass, i * 2.763, 2.144, -1.188, 0.388, 0.043, 0.384, half);
        draw('box', soot, i * 2.933, 0.589, -0.804, 0.749, 1.168, 0.631);
        for (const y of [0.336, 0.863]) {
          draw('round', iron, i * 2.933, y, -0.474, 0.453, 0.054, 0.453, half);
          draw('round', soot, i * 2.933, y, -0.426, 0.245, 0.069, 0.245, half);
        }
      }
      draw('box', oak, 0, 2.506, -1.241, 6.43, 0.101, 0.097);
      for (let j = -4; j <= 4; j++)
        draw('glow', j % 2 ? brass : linen, j * 0.503, 2.37, -1.245, 0.114, 0.165, 0.112);
      hitbox(spot, x, y, w, h, 0.12);
    }
  }
  for (const [x, y, n, dir] of WALKS)
    for (let i = 0; i < n; i++) {
      const u = x + (dir === 'h' ? i : 0),
        v = y + (dir === 'v' ? i : 0);
      if (tiles[v * cols + u] !== 'k' || !visible(u, v)) continue;
      const draw = at(u + 0.5, v + 0.5, 1, 1, 1, dir === 'v' ? half : 0);
      for (let j = 0; j < 4; j++)
        draw('box', j % 2 ? oak : timber, j * 0.25 - 0.375, 0, 0, 0.238, 0.024, 0.91 + seed(i, j) * 0.08);
    }
}

// A twelve-cell beached hull, with its bow on the river side.
export function wreck(draw) {
  for (let i = 0; i < 12; i++) {
    const x = i - 5.5;
    const width = i < 2 ? 1.38 + i * 0.32 : i < 9 ? 1.86 : 1.76 - (i - 9) * 0.562;
    const h = 1.521 + (i > 8 ? 0.32 * (i - 8) : 0);
    draw('box', timber, x, h, 0, 1.007, 0.106, width * 2);
    for (const side of sides) {
      draw('box', i % 3 ? rust : iron, x, h / 2, side * (width - 0.119), 1.019, h, 0.181, side * 0.138);
      draw('box', zinc, x, h + 0.074, side * width, 1.017, 0.107, 0.116);
      draw('round', soot, x, h - 0.399, side * (width + 0.04), 0.268, 0.091, 0.268, half);
      draw('box', iron, x - 0.437, h / 2, side * (width - 0.019), 0.062, h, 0.053, side * 0.138);
    }
  }
  draw('box', rust, -5.911, 0.75, 0, 0.152, 1.52, 2.791);
  draw('box', iron, 5.906, 1.212, 0, 0.139, 2.457, 1.283);
  draw('box', linen, -2.61, 2.194, 0, 3.54, 1.331, 2.58);
  draw('box', teal, -2.61, 2.925, 0, 3.829, 0.166, 2.814);
  for (const i of sides) {
    for (let j = 0; j < 4; j++) draw('box', glass, -3.791 + j * 0.795, 2.422, i * 1.298, 0.608, 0.459, 0.084);
    draw('box', glass, -2.61 + i * 1.789, 2.416, 0, 0.077, 0.45, 1.949);
  }
  draw('round', rust, -3.21, 3.847, 0, 0.737, 1.891, 0.739);
  draw('round', soot, -3.21, 4.729, 0, 0.789, 0.206, 0.789);
  draw('round', iron, 2.16, 3.02, 0, 0.115, 3.005, 0.117);
  draw('box', timber, 2.16, 4.073, 0, 0.099, 0.098, 2.737);
  draw('ring', rust, 3.743, 1.688, 0, 0.832, 0.835, 0.534, half);
}
export function salvage(draw, variant) {
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 5 - j; i++) {
      const x = (i - (4 - j) / 2) * 0.186;
      const z = (seed(i, j, variant) - 0.5) * 0.49;
      draw(
        'box',
        j % 2 ? iron : rust,
        x,
        0.094 + j * 0.18,
        z,
        0.198,
        0.188,
        0.446,
        0.09,
        seed(j, i) * 0.41,
        0.054,
      );
      draw('ring', soot, x, 0.154 + j * 0.18, z + 0.208, 0.144, 0.139, 0.161);
    }
  for (const i of sides) draw('box', zinc, i * 0.196, 0.393, -0.378, 0.04, 0.794, 0.052, 0.11, 0, i * 0.214);
}
