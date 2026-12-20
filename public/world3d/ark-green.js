import * as T from 'three';
import { seed } from './models.js';

// Five bent fronds with paired, tapered leaflets. One instance per rosette.
export function fern() {
  const vertices = [];
  const face = (a, b, c) => vertices.push(...a, ...b, ...c, ...c, ...b, ...a);
  for (let j = 0; j < 5; j++) {
    const a = 2.4 * j,
      x = Math.cos(a),
      z = Math.sin(a);
    const point = (t, w) => {
      const r = t * (0.39 + 0.024 * j);
      return [x * r - z * w, t * (1.87 - 0.13 * j) - t * t * 1.14 - Math.abs(w) * 0.36, z * r + x * w];
    };
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      face(point(t, -0.007), point(t, 0.007), point(t + 0.13, 0));
      if (i === 0) continue;
      for (const s of [-1, 1]) {
        const tip = point(t + 0.113, s * (0.124 - 0.1 * t * t));
        face(point(t, 0), tip, point(t + 0.087, 0));
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return geo;
}

// Broad patches cross cell boundaries. Sample the same field for soil and plants.
export function growth(x, y) {
  return (
    0.49 +
    0.21 * Math.sin(0.84 * x + 0.47 * y) +
    0.18 * Math.cos(1.47 * y - 0.21 * x) +
    0.12 * Math.sin(2.17 * x - 1.42 * y)
  );
}
export function arkSoil(ctx, x, y, u, t) {
  const grass = ',;"Tj'.includes(t);
  for (let j = 0; j < u; j += 2)
    for (let i = 0; i < u; i += 2) {
      const g = growth(x + i / u, y + j / u) + 0.23 * (seed(x * u + i, y * u + j, 125) - 0.5);
      ctx.fillStyle = g > 0.7 ? '#364a29a8' : g > 0.51 ? '#53633979' : g > 0.32 ? '#77654164' : '#61483185';
      ctx.fillRect(x * u + i, y * u + j, 2, 2);
    }
  if (!grass) return;
  for (let j = 0; j < 13; j++) {
    const a = x * u + seed(x, y, 171 + j) * u,
      b = y * u + seed(y, x, 201 + j) * u;
    ctx.fillStyle = j % 3 ? '#2429144d' : '#d5b5685a';
    ctx.fillRect(a, b, 1.3, 0.81);
  }
}
