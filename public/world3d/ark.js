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

// A short canvas fly leaves the goods visible from the tactical camera.
// Local dimensions follow the fitted stall, including the old camp kiosks.
export function market(draw, v) {
  const box = (...args) => draw('box', ...args);
  const cloth = [0xb55732, 0x327a79, 0x717e41, 0x995039][v % 4];
  for (const s of sides) {
    for (const z of [-0.38, 0.11]) box(timber, s * 0.42, 0.444, z, 0.034, 0.888, 0.04);
    box(oak, s * 0.42, 0.698, -0.12, 0.024, 0.044, 0.647, -0.27);
    box(iron, s * 0.42, 0.12, 0.11, 0.041, 0.087, 0.055);
    box(timber, 0, 0.71, s * 0.258 - 0.14, 0.931, 0.032, 0.048);
  }
  for (let j = 0; j < 9; j++) {
    const x = (j - 4) * 0.11;
    const c = j % 3 === 0 ? 0xdbc996 : cloth;
    const drop = 0.067 + seed(v, j, 9) * 0.061;
    draw('canopy', c, x, 0.862 - 0.073 * (1 - 4 * x * x), -0.166, 0.111, 0.018, 0.616, 0.18, 0, 0.57 * x);
    box(c, x, 0.807 - drop / 2 - 0.073 * (1 - 4 * x * x), 0.132, 0.108, drop, 0.018, -0.09);
    box(j % 2 ? oak : timber, x, 0.145, 0.404, 0.103, 0.288, 0.04);
    box(timber, x, 0.367, -0.37, 0.102, 0.727, 0.041);
  }

  box(iron, 0, 0.09, 0.43, 0.979, 0.034, 0.022);
  box(oak, 0, 0.309, 0.317, 1, 0.051, 0.267);
  box(oak, 0, 0.522, -0.289, 0.891, 0.029, 0.121);
  for (let j = 0; j < 8; j++) {
    const x = j * 0.102 - 0.36;
    draw('round', j % 3 ? teal : brass, x, 0.588, -0.273, 0.055, 0.116, 0.067);
    draw('round', zinc, x, 0.666, -0.273, 0.023, 0.048, 0.03);
  }
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.31;
    box(timber, x, 0.343, 0.315, 0.289, 0.021, 0.206);
    for (const s of sides) box(oak, x, 0.381, 0.315 + s * 0.103, 0.294, 0.063, 0.017);
    for (let i = -1; i <= 1; i++) {
      const px = x + i * 0.084;
      if (v === 0) {
        draw('ring', i === 1 ? rust : zinc, px, 0.427, 0.321, 0.095, 0.152, 0.108, 0.41);
        draw('round', iron, px, 0.43, 0.265, 0.041, 0.129, 0.042, 0, 0, 0.25);
      } else if (v === 1) {
        draw('round', [teal, linen, rust][i + 1], px, 0.424, 0.31, 0.079, 0.17, 0.103, half);
        draw('round', soot, px, 0.424, 0.399, 0.039, 0.013, 0.046, half);
      } else if (v === 2) {
        draw('ball', linen, px, 0.434, 0.31, 0.103, 0.174, 0.144);
        draw('round', timber, px, 0.501, 0.31, 0.062, 0.025, 0.073);
        draw('ball', brass, px, 0.53, 0.31, 0.084, 0.056, 0.073);
      } else {
        draw('ball', zinc, px, 0.41, 0.315, 0.057, 0.062, 0.174);
        draw('cone', teal, px, 0.409, 0.403, 0.061, 0.071, 0.047, -half);
      }
    }
  }
  draw('round', iron, 0.398, 0.646, 0.152, 0.075, 0.161, 0.085);
  draw('glow', 0xffb94a, 0.398, 0.638, 0.155, 0.084, 0.101, 0.092);
}

export function roofRepairs(draw, v) {
  for (const s of sides) {
    for (let i = -2; i <= 2; i++) {
      if ((i + v + 3) % 3 === 0 || (s < 0 && i < 0)) continue;
      const x = i * 0.202,
        color = [teal, 0x98603c, iron, 0x9ca39a, rust][(i + v + 2) % 5];
      draw('box', color, x, 0.899, s * 0.265, 0.202, 0.019, 0.568, s * 0.314);
      for (let j = -1; j <= 1; j++)
        draw('box', color, x + j * 0.062, 0.913, s * 0.265, 0.012, 0.017, 0.572, s * 0.314);
    }
    draw('box', iron, 0, 0.785, s * 0.54, 1.05, 0.061, 0.024);
  }
  draw('box', rust, 0, 1.005, 0, 1.066, 0.04, 0.068);
  draw('ring', soot, 0.279, 0.987, 0.177, 0.176, 0.241, 0.179, half + 0.314);
  draw('box', oak, -0.157, 0.943, 0.244, 0.391, 0.038, 0.057, 0.314, 0.14);
}

// Salvaged railway sleepers, sheet patches and wire along the old perimeter.
// The wall still follows its blocking cells, including T junctions.
export function palisade(draw, x, y, low) {
  const age = seed(x, y, 59);
  draw('box', timber, 0, 0.47, 0, 1.005, 0.94, 0.18);
  const boards = low ? 3 : 6;
  for (let i = 0; i < boards; i++) {
    const r = seed(x, y, 101 + i);
    const h = 1.03 + 0.42 * r;
    const px = (i + 0.5) / boards - 0.5;
    draw(
      'box',
      r > 0.78 ? 0x5c4231 : r > 0.35 ? timber : oak,
      px,
      h / 2,
      0.006,
      h > 1.3 ? 0.95 / boards : 0.985 / boards,
      h,
      0.208 + 0.1 * r,
      0,
      0.12 * (age - 0.5),
      0.05 * (r - 0.5),
    );
    if (r > 0.74 && !low) draw('cone', oak, px, h + 0.091, 0, 0.17, 0.22, 0.21, 0.03, 0, 0.076);
  }
  for (const s of sides) {
    for (const h of [0.31, 0.9]) draw('box', iron, 0, h, s * 0.172, 1.015, 0.065, 0.044);
    if (age > 0.61) {
      draw('box', age > 0.81 ? zinc : rust, -0.075, 0.575, s * 0.202, 0.78, 0.797, 0.037, 0, 0, 0.07);
      if (!low)
        for (let j = 0; j < 6; j++)
          draw('box', iron, -0.38 + j * 0.118, 0.57, s * 0.229, 0.023, 0.803, 0.024, 0, 0, 0.07);
    } else draw('box', oak, 0, 0.606, s * 0.216, 1.12, 0.093, 0.076, 0, 0, s * 0.64);
    if (!low && age < 0.44) {
      draw('tussock', 0x596631, s * 0.17, -0.01, s * 0.34, 0.71, 0.69, 0.52, 0, age * 9);
      draw('foliage', 0x445828, s * 0.27, 0.49, s * 0.252, 0.44, 0.92, 0.35, 0, 0, 0.18);
    }
  }
  if (age > 0.84) {
    draw('round', iron, 0.32, 0.88, 0, 0.067, 1.76, 0.067);
    draw('box', soot, 0.32, 1.71, 0, 0.23, 0.087, 0.23);
    draw('glow', 0xffbc62, 0.32, 1.6, 0, 0.133, 0.154, 0.135);
  }
}
