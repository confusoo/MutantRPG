import * as T from 'three';
import { prop } from './models.js';
import { PROP_INFO } from '../world-art.js';
// X and Z span the reserved cells. Heights are calibrated against the
// 1.2-unit survivor and 1.56-unit ground storey, never the area of a sign.
const transport = new Set(['boat', 'ferry', 'car', 'bus', 'bike', 'truck', 'cart', 'trolley', 'planewreck']);
const buildings = new Set(['shack', 'hut', 'coop', 'tent', 'fieldtent', 'bar', 'stall', 'arkbig', 'arklow']);
const heights = {
  bus: 1.87,
  car: 0.91,
  truck: 1.42,
  boat: 0.59,
  ferry: 1.48,
  bike: 0.64,
  cart: 0.81,
  trolley: 0.86,
  planewreck: 1.39,
  tower: 3.37,
  watertower: 4.99,
  scaffold: 3.31,
  crane: 3.95,
  smokestack: 3.23,
  sign: 1.25,
  billboard: 1.88,
  memorial: 1.61,
  altar: 0.91,
  counter: 0.63,
  bench: 0.75,
  chair: 0.87,
  table: 0.61,
  bed: 0.55,
  cots: 0.53,
  throne: 1.75,
  barrel: 0.74,
  barrels: 0.58,
  bigtree: 3.76,
  intake: 0.68,
  crossing: 0.55,
  feed: 0.61,
  manifold: 0.74,
  relay: 1.46,
  press: 1.87,
  engines: 1.19,
  capsule: 1.1,
  tank: 1.69,
  pod: 1.51,
  containers: 1.92,
  piano: 1.04,
  swing: 1.74,
  line: 1.46,
  planter: 0.54,
  rack: 1.23,
  board: 1.41,
  crate: 0.69,
  stove: 0.77,
  bucket: 0.46,
  firepit: 0.65,
  fire: 0.69,
  kiln: 1.4,
  catcher: 1.26,
  pump: 1.2,
  well: 1.26,
  lamp: 1.8,
};

// Evaluate the actual primitive vertices, including rotations and off-centre
// fittings, once per design. Draw calls remain instanced by shape and chunk.
const recipes = new WeakMap();
function measure(kit, id, v) {
  if (!recipes.has(kit)) recipes.set(kit, new Map());
  const cache = recipes.get(kit),
    key = id + ':' + v;
  if (cache.has(key)) return cache.get(key);
  const box = new T.Box3(),
    obj = new T.Object3D(),
    point = new T.Vector3();
  prop(
    (shape, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => {
      obj.position.set(x, y, z);
      obj.rotation.set(rx, ry, rz, 'YXZ');
      obj.scale.set(w, h, d);
      obj.updateMatrix();
      const positions = (kit.shapes[shape] || kit.shapes.box).attributes.position;
      for (let i = 0; i < positions.count; i++)
        box.expandByPoint(point.fromBufferAttribute(positions, i).applyMatrix4(obj.matrix));
    },
    id,
    v,
  );
  if (box.isEmpty()) throw Error('Missing prop ' + id);
  const result = {
    size: box.getSize(new T.Vector3()),
    center: box.getCenter(new T.Vector3()),
    bottom: box.min.y,
  };
  cache.set(key, result);
  return result;
}
export function layout(kit, id, w, d, v = 0, vertical = false) {
  const sideways = (transport.has(id) && w > d) || vertical;
  const length = sideways ? w : d,
    width = sideways ? d : w;
  const { size, center, bottom } = measure(kit, id, v);
  const small = PROP_INFO[id]?.cat === 'small';
  let sx = width,
    sz = length,
    height = heights[id];
  if (transport.has(id)) {
    // The local forward axis is +Z, including for parked vehicles.
    sx = (width * (id === 'bike' ? 0.53 : 0.91)) / size.x;
    sz = (length * 0.963) / size.z;
    height = Math.min(height, length * 0.71);
  } else if (buildings.has(id)) {
    height = id === 'coop' ? 1.21 : id === 'tent' ? 1.35 : id === 'stall' ? 1.78 : 2.12;
  } else if (['tank', 'watertower', 'bigtree'].includes(id)) {
    sx = sz = Math.min(width, length);
  } else if (small) {
    sx = sz = 0.64;
    height = Math.min(0.29, size.y * 0.61);
  }
  sx = Math.min(sx, (width * 0.99) / size.x);
  sz = Math.min(sz, (length * 0.99) / size.z);
  const sy = height ? height / size.y : Math.min(1.7, Math.sqrt(width * length));
  const dx = -center.x * sx,
    dz = -center.z * sz;
  return {
    sx,
    sy,
    sz,
    dx: sideways ? dz : dx,
    dz: sideways ? -dx : dz,
    dy: -bottom * sy,
    angle: sideways ? Math.PI / 2 : 0,
    height: size.y * sy,
    width: sideways ? size.z * sz : size.x * sx,
    depth: sideways ? size.x * sx : size.z * sz,
  };
}

export function fitLandmark(model, x, y, w, d) {
  const box = new T.Box3().setFromObject(model, true);
  const size = box.getSize(new T.Vector3()),
    center = box.getCenter(new T.Vector3());
  const factor = Math.min(1, w / size.x, d / size.z);
  model.scale.multiplyScalar(factor);
  model.position.set(x + w / 2 - center.x * factor, -box.min.y * factor, y + d / 2 - center.z * factor);
  return size.y * factor;
}
