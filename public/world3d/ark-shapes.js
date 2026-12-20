import * as T from 'three';

// Loft successive cross sections along the length of a body. Rings carry
// longitudinal position, sill, crown, half beam and roof taper.
function shell(rings) {
  const vertices = [],
    indices = [];
  for (const [x, base, top, w, taper] of rings) {
    for (const [z, y] of [
      [-w, base],
      [-w, base + (top - base) * 0.21],
      [-w * taper, top - 0.12],
      [-w * taper * 0.84, top - 0.035],
      [0, top],
      [w * taper * 0.84, top - 0.035],
      [w * taper, top - 0.12],
      [w, base + (top - base) * 0.21],
      [w, base],
    ])
      vertices.push(x, y, z);
  }
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < 9; j++) {
      const a = 9 * i + j,
        b = 9 * i + ((j + 1) % 9);
      indices.push(a, b, a + 9, b, b + 9, a + 9);
    }
  const end = (rings.length - 1) * 9;
  for (let j = 1; j < 8; j++) indices.push(0, j + 1, j, end, end + j, end + j + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function fabric() {
  const g = new T.BoxGeometry(1, 1, 1, 8, 1, 12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, p.getY(i) - 1.45 * (1 - 4 * z * z) + 0.47 * Math.sin(x * 11 + z * 2) * Math.cos(x * Math.PI));
  }
  g.computeVertexNormals();
  return g;
}

export function arkShapes() {
  return {
    canopy: fabric(),
    steelBody: shell([
      [-0.5, -0.4, 0.16, 0.41, 0.93],
      [-0.47, -0.5, 0.45, 0.48, 0.96],
      [-0.34, -0.5, 0.5, 0.5, 0.97],
      [0.27, -0.5, 0.5, 0.5, 0.98],
      [0.46, -0.48, 0.26, 0.48, 0.95],
      [0.5, -0.38, -0.03, 0.41, 0.94],
    ]),
    windshield: shell([
      [-0.5, -0.5, -0.25, 0.44, 0.89],
      [-0.27, -0.5, 0.43, 0.5, 0.8],
      [-0.06, -0.5, 0.5, 0.5, 0.82],
      [0.23, -0.5, 0.43, 0.5, 0.81],
      [0.5, -0.5, -0.27, 0.45, 0.96],
    ]),
    coachRoof: shell([
      [-0.5, -0.5, 0.04, 0.41, 0.87],
      [-0.476, -0.5, 0.39, 0.49, 0.79],
      [-0.38, -0.5, 0.48, 0.5, 0.83],
      [0.4, -0.5, 0.5, 0.5, 0.83],
      [0.478, -0.5, 0.36, 0.48, 0.85],
      [0.5, -0.5, -0.07, 0.42, 0.8],
    ]),
  };
}
