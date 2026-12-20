import * as T from 'three';
import { iron, zinc, soot, rust, teal, oak, timber, glass, seed } from './models.js';

export const station = (s) => s?.env === 'esp_estacao' && !s.floor;
export const stackHeight = 35;
const half = Math.PI / 2;
const concrete = 0x918e80;
const turn = Math.PI * 2;

function gallery(draw, r, y, posts) {
  for (let i = 0; i < posts; i++) {
    const a = (turn * i) / posts,
      x = Math.sin(a),
      z = Math.cos(a);
    draw('round', iron, r * x, y + 0.41, r * z, 0.059, 0.84, 0.059);
    const mid = a + Math.PI / posts;
    for (const h of [0.4, 0.82])
      draw(
        'box',
        h > 0.5 ? rust : iron,
        Math.sin(mid) * r * Math.cos(Math.PI / posts),
        y + h,
        Math.cos(mid) * r * Math.cos(Math.PI / posts),
        2 * r * Math.sin(Math.PI / posts) + 0.02,
        0.049,
        0.049,
        0,
        mid,
      );
  }
}

// A single hollow flue spanning the concrete disc, separate from the playable summit.
export function chimney(draw) {
  const H = stackHeight;
  draw('drum', 0x605e51, 0, 1.3, 0, 8.94, 2.6, 8.94);
  draw('flue', concrete, 0, H / 2, 0, 7.36, H, 7.36);
  draw('drum', soot, 0, H - 0.34, 0, 4.93, 0.11, 4.93);
  for (let j = 0; j < 14; j++) {
    const y = 2.52 + j * 2.48,
      d = 7.36 * (1 - (0.33 * y) / H) + 0.12;
    draw('drum', j > 11 ? rust : iron, 0, y, 0, d, 0.115, d);
    if (j === 8 || j === 11) draw('drum', 0x953c29, 0, y - 0.51, 0, d + 0.1, 0.93, d + 0.1);
  }
  for (const y of [2.65, 14, 26, 34.3]) {
    const r = 3.68 * (1 - (0.33 * y) / H) + 0.75;
    draw('drum', iron, 0, y - 0.086, 0, 2 * r, 0.172, 2 * r);
    gallery(draw, r - 0.06, y, 24);
    for (let i = 0; i < 12; i++) {
      const a = (i * turn) / 12;
      draw(
        'box',
        rust,
        Math.sin(a) * (r - 0.42),
        y - 0.49,
        Math.cos(a) * (r - 0.42),
        0.095,
        1.06,
        0.104,
        0.72,
        a,
      );
    }
  }
  // A landing links the foot of the cage to the existing stair marker.
  for (let j = 0; j < 7; j++) {
    draw('box', iron, 0.08 * j, 0.08 + j * 0.132, 5.75 - 0.227 * j, 0.9, 0.13, 0.27);
    draw('box', rust, 0.08 * j, 0.15 + j * 0.132, 5.86 - 0.227 * j, 0.91, 0.032, 0.042);
  }
  // Cage ladder follows the taper on the south face above the stair tile.
  for (const side of [-1, 1]) {
    draw('round', rust, side * 0.37, H / 2, 3.54, 0.088, H, 0.088, -0.035);
    draw('round', iron, side * 0.41, H / 2, 4.09, 0.043, H, 0.043, -0.035);
  }
  for (let i = 0; i < 90; i++) {
    const y = 0.28 + i * 0.385;
    draw('box', zinc, 0, y, 4.15 - y * 0.035, 0.8, 0.046, 0.069);
    if (i % 4 === 0) draw('hoop', rust, 0, y, 4.43 - y * 0.035, 1.1, 1, 1.1);
  }
  for (let i = 0; i < 12; i++) {
    const a = (turn * i) / 12;
    draw('box', 0x6a695e, Math.sin(a) * 3.95, 1.83, Math.cos(a) * 3.95, 0.49, 3.9, 0.86, -0.18, a);
    if (i % 3 === 0) draw('glow', 0xff5124, 3.1 * Math.sin(a), H + 0.2, 3.1 * Math.cos(a), 0.16, 0.22, 0.16);
  }
  for (let i = 0; i < 85; i++) {
    const a = i * 2.39996,
      r = 1.35 + seed(i, 44) * 0.67;
    draw(
      'box',
      i % 9 === 0 ? rust : i % 3 ? timber : oak,
      r * Math.sin(a),
      H + 0.024 + i * 0.008,
      r * Math.cos(a),
      1.24 + seed(i, 12) * 1.33,
      0.09,
      0.13,
      0.23,
      a + 0.29 * seed(i, 9),
      0.29 * Math.sin(i),
    );
  }
}

function clarifier(draw, v) {
  draw('drum', concrete, 0, 1.34, 0, 10.36, 2.68, 10.36);
  draw('drum', 0x183e41, 0, 2.705, 0, 9.94, 0.04, 9.94);
  for (const h of [0.16, 1.96, 2.68]) draw('hoop', h > 2 ? zinc : rust, 0, h, 0, 10.29, 2.1, 10.29);
  gallery(draw, 5, 2.72, 28);
  draw('drum', iron, 0, 2.99, 0, 1.24, 0.62, 1.24);
  draw('round', teal, 0, 3.56, 0, 0.68, 0.59, 0.68);
  const a = v * 0.78 + 0.27;
  draw('box', zinc, 0, 3.05, 0, 10.32, 0.132, 0.87, 0, a);
  for (const s of [-1, 1]) {
    draw('box', rust, Math.sin(a) * s * 0.41, 3.46, Math.cos(a) * s * 0.41, 10.27, 0.065, 0.07, 0, a);
    for (let j = -4; j <= 4; j++)
      draw(
        'box',
        iron,
        j * Math.cos(a) + Math.sin(a) * s * 0.41,
        3.26,
        -j * Math.sin(a) + Math.cos(a) * s * 0.41,
        0.055,
        0.47,
        0.054,
        0,
        a,
      );
  }
  for (let j = 0; j < 14; j++) {
    const t = (j * turn) / 14;
    draw('box', iron, 5.16 * Math.sin(t), 1.27, 5.16 * Math.cos(t), 0.27, 2.58, 0.22, 0, t);
  }
}

export function plant(world, s, cols, at, occupied, visible) {
  const shapes = world.kit.shapes;
  shapes.flue ??= new T.CylinderGeometry(0.335, 0.5, 1, 40, 1, true);
  shapes.drum ??= new T.CylinderGeometry(0.5, 0.5, 1, 40);
  shapes.hoop ??= new T.TorusGeometry(0.5, 0.023, 6, 36).rotateX(half);
  for (const [x, y, t, r, v] of [
    [150, 50, 'C', 4, 0],
    [88, 94, 'U', 5, 0],
    [104, 100, 'U', 5, 1],
    [120, 94, 'U', 5, 2],
  ]) {
    let seen = false;
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        const index = (y + j) * cols + x + i;
        if (s.tiles[index] !== t) continue;
        occupied.add(index);
        seen ||= visible(x + i, y + j);
      }
    if (!seen) continue;
    const draw = at(x + 0.5, y + 0.5);
    if (t === 'C') chimney(draw);
    else clarifier(draw, v);
  }
}

// Additional storeys belong to the cutaway batch. Keep the ground-floor
// walls, actual openings and interior furniture in the persistent batch.
export function plantRoof(roof, b, i, j) {
  const x = b.x + i,
    z = b.y + j;
  const type = Number(b.id.split('-').at(-1));
  const eaves = [4.95, 3.8, 4.32, 4.6, 2.4, 3.32][type] ?? 3.8;
  const pitch = [0, 0.29, 0.34, 0.45, 0.32, 0.21][type] || 0;
  const span = type === 3 ? 4 : b.h;
  const row = j % span;
  const rise = pitch * Math.min(row + 0.5, span - row - 0.5);
  const tilt = Math.atan(pitch) * Math.sign(row + 0.5 - span / 2);
  const h = eaves + rise;
  const sheet = [0x697778, teal, iron, 0x65746b, rust, 0x637b83][type] || iron;
  const draw = roof.put.bind(roof);
  roof.at(x + 0.5, h, z + 0.5);
  const skylight =
    type !== 0 && i % 7 >= 2 && i % 7 <= 4 && row > 0 && row < span - 1 && (row < 3 || row === span - 2);
  if (type === 4 && seed(i, j, 96) > 0.7) {
    for (const k of [-0.44, 0, 0.44])
      draw('box', timber, k, -0.09, 0, 0.083, 0.1, 1.04 / Math.cos(tilt), tilt);
    draw('box', iron, 0, -0.11, 0, 1.04, 0.081, 0.075);
  }
  const color = skylight ? glass : seed(x, z, 76) > 0.91 ? rust : sheet;
  const depth = 1.02 / Math.cos(tilt);
  if (type !== 4 || seed(i, j, 96) <= 0.7) draw('box', color, 0, 0, 0, 1.008, 0.114, depth, tilt);
  for (const u of [-0.47, 0]) draw('box', skylight ? zinc : iron, u, 0.075, 0, 0.03, 0.046, depth, tilt);
  if (skylight) draw('box', zinc, 0, 0.077, 0, 1, 0.036, 0.034);
  if (row === Math.floor(span / 2) && pitch)
    draw('box', zinc, 0, 0.144, span / 2 - row - 0.5, 1.012, 0.12, 0.19);
  if (type === 0 && j === 6 && i > 2 && i < b.w - 3) {
    for (const z of [-0.24, 0.24])
      draw('round', z < 0 ? iron : rust, 0, 0.24, z, 0.19, 1.02, 0.19, 0, 0, half);
    if (i % 3 === 0) draw('box', soot, 0, 0.125, 0, 0.17, 0.22, 0.85);
  }
  if (type === 0 && (j === 3 || j === 9) && i % 6 === 3) {
    draw('box', iron, 0, 0.41, 0, 2.28, 0.82, 1.88);
    draw('box', zinc, 0, 0.85, 0, 2.37, 0.13, 1.96);
    draw('round', soot, 0, 0.951, 0, 1.49, 0.12, 1.49);
    for (let k = 0; k < 4; k++) draw('box', iron, 0, 1.02, 0, 1.36, 0.06, 0.12, 0, (k * Math.PI) / 4);
    for (let k = 0; k < 6; k++) draw('box', soot, 0, 0.17 + k * 0.093, 0.951, 1.9, 0.055, 0.05);
  }
  if (type === 0 && i === b.w - 4 && j === 4) {
    draw('round', rust, 0, 2.37, 0, 0.12, 4.74, 0.12);
    for (let k = 0; k < 5; k++) draw('box', zinc, 0, 3.23 + k * 0.28, 0, 2.1 - 0.22 * k, 0.06, 0.055);
    draw('glow', 0xff4624, 0, 4.77, 0, 0.16, 0.17, 0.16);
  }
  for (const [edge, dx, dz, angle, u] of [
    [j === 0, 0, -1, Math.PI, i],
    [j === b.h - 1, 0, 1, 0, i],
    [i === 0, -1, 0, -half, j],
    [i === b.w - 1, 1, 0, half, j],
  ]) {
    if (!edge) continue;
    roof.at(x + 0.5 + 0.45 * dx, 0, z + 0.5 + 0.45 * dz, 1, 1, 1, angle);
    const wall = type === 4 ? 0x844638 : concrete;
    draw('box', wall, 0, (1.54 + h) / 2, 0, 1.018, h - 1.54, 0.134);
    draw('box', iron, 0, 1.61, 0.062, 1, 0.17, 0.128);
    draw('box', zinc, 0, h, 0.104, 1.02, 0.16, 0.27, 0, 0, dx * tilt);
    if (u % 4 === 0) {
      draw('box', iron, 0, (1.56 + h) / 2, 0.106, 0.236, h - 1.56, 0.225);
      draw('round', rust, 0.212, (1.56 + h) / 2, 0.181, 0.113, h - 1.56, 0.113);
    } else if (type !== 4) {
      const mid = eaves - 0.93;
      draw('box', iron, 0, mid, 0.096, 1.02, 1.38, 0.093);
      draw('box', seed(x, z) > 0.88 ? 0xe9a957 : glass, 0, mid, 0.15, 0.917, 1.19, 0.041);
      draw('box', zinc, 0, mid, 0.182, 0.047, 1.24, 0.045);
      draw('box', iron, 0, mid + 0.15, 0.184, 0.99, 0.049, 0.043);
      draw('box', zinc, 0, mid - 0.65, 0.175, 1.01, 0.087, 0.26);
    }
    if (type === 0) draw('box', wall, 0, h + 0.25, 0.03, 1, 0.51, 0.19);
  }
}

export function pipeline(draw, tiles, index, cols) {
  let count = 0;
  for (let dx = -1; dx <= 1; dx++)
    for (let dz = -1; dz <= 1; dz++) {
      if ((!dx && !dz) || tiles[index + dx + dz * cols] !== 'p') continue;
      if (dx && dz && (tiles[index + dx] === 'p' || tiles[index + dz * cols] === 'p')) continue;
      const a = Math.atan2(dx, dz);
      draw(
        'round',
        rust,
        dx * 0.25,
        0.36,
        dz * 0.25,
        0.392,
        Math.hypot(dx, dz) * 0.5 + 0.035,
        0.392,
        half,
        a,
      );
      if (dx > 0 || (!dx && dz > 0))
        draw('round', iron, dx * 0.5, 0.36, dz * 0.5, 0.48, 0.086, 0.48, half, a);
      count++;
    }
  draw('ball', rust, 0, 0.36, 0, 0.43, 0.43, 0.43);
  if (count !== 2 || index % 3 === 0) draw('box', concrete, 0, 0.092, 0, 0.55, 0.18, 0.55);
}

// Linear sampling of this appearance-only field rounds the banks. The
// underlying tile string still controls depth, sight and navigation.
export function stationMask(s, cols, rows) {
  const data = new Uint8Array(cols * rows * 4);
  for (let i = 0; i < cols * rows; i++) {
    const x = i % cols,
      y = Math.floor(i / cols),
      t = s.tiles[i];
    data[i * 4] = '~w'.includes(t) ? 255 : 0;
    data[i * 4 + 1] = t === 'w' ? 255 : 0;
    let wear = 0;
    for (const b of s.buildings || []) {
      const dx = Math.max(b.x - x, 0, x - b.x - b.w + 1);
      const dz = Math.max(b.y - y, 0, y - b.y - b.h + 1);
      const distance = Math.hypot(dx, dz);
      if (distance > 0) wear = Math.max(wear, 1 - distance * 0.29);
      if (b.door) wear = Math.max(wear, 1 - Math.hypot(x - b.door.x, y - b.door.y) * 0.154);
    }
    for (const [a, b, r] of [
      [150, 50, 4],
      [88, 94, 5],
      [104, 100, 5],
      [120, 94, 5],
    ])
      wear = Math.max(wear, 1 - Math.abs(Math.hypot(x - a, y - b) - r) * 0.24);
    data[i * 4 + 2] = Math.round(255 * wear);
    data[i * 4 + 3] = 255;
  }
  const map = new T.DataTexture(data, cols, rows);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export const lakeside = `
  if (onLake) {
    vec2 wobble=(vec2(dust,fleck)-.5)*.81;
    vec3 field=texture2D(lakeMask,(st3d+wobble)/boardSize).rgb;
    float water=smoothstep(.22,.74,field.r);
    float chop=texture2D(grainMap,st3d*vec2(.055,.37)+elapsed*vec2(.012,.036)).r;
    float haze=texture2D(grainMap,st3d*.009+elapsed*.002).r;
    vec3 lake=mix(vec3(.052,.159,.144),vec3(.014,.055,.081),field.g);
    lake+=vec3(.055,.083,.093)*smoothstep(.44,.8,chop);
    lake+=vec3(.16,.19,.2)*smoothstep(.44,.79,haze);
    vec3 grit=arkSample(st3d*.21,vec2(1.,1.))*.61;
    float bank=1.-smoothstep(.03,.41,abs(field.r-.45));
    float path=smoothstep(.25,.87,field.b+dust*.28);
    diffuseColor.rgb=mix(diffuseColor.rgb,grit,max(path*.86,bank));
    diffuseColor.rgb=mix(diffuseColor.rgb,lake,water);
    roughnessFactor=mix(roughnessFactor,.73,water);
  }
`;

// Gratings on the playable summit, and waterworks along the cellar walls.
export function stationLevel(draw, t, x, y, level) {
  if (level === 1) {
    if (t === '#') {
      const a = Math.atan2(x - 150, y - 50);
      draw('box', concrete, 0, 0.14, 0, 1.08, 0.28, 1.08);
      draw('round', rust, 0, 0.61, 0, 0.088, 1.22, 0.088);
      for (const h of [0.59, 1.14]) draw('box', iron, 0, h, 0, 1.55, 0.069, 0.069, 0, a);
      return true;
    }
    if (t === 'N')
      for (let j = 0; j < 7; j++)
        draw(
          'box',
          j % 3 ? timber : oak,
          seed(x, y, j) - 0.5,
          0.036 + j * 0.007,
          seed(y, x, j) - 0.5,
          0.78,
          0.062,
          0.059,
          0,
          j + x * 0.9,
        );
    if (t === 'x') for (let j = -2; j <= 2; j++) draw('box', iron, j * 0.19, 0.007, 0, 0.04, 0.021, 1);
  } else if (level < 0 && t === '#') {
    const a = seed(x, y, 13);
    draw('box', concrete, 0, 0.68, 0, 1, 1.36, 1);
    draw('box', iron, 0, 1.38, 0, 1.01, 0.094, 1.01);
    if (a > 0.68) draw('round', rust, 0.25, 0.83, 0.3, 0.26, 1.66, 0.26);
    if (a > 0.93) draw('glow', 0xffb450, 0, 1.48, 0, 0.27, 0.12, 0.27);
    return true;
  }
  return false;
}
