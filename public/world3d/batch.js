import { arkShapes } from './ark-shapes.js';
import { tussock } from './undergrowth.js';
import * as T from 'three';

// Matrix palette for repeated pieces. All dimensions are diameters, Y is up.
// A shared spray of folded leaves. Uneven radii break the outline in silhouette.
function foliage() {
  const vertices = [];
  for (let i = 0; i < 44; i++) {
    const a = i * 2.39996, y = (i + .5) / 44 - .5;
    const r = Math.sqrt(.25 - y*y) * (.84 + .15*Math.sin(i*37));
    const x = Math.sin(a), z = Math.cos(a), w = .11 + .055*Math.cos(i*13);
    const left = [x*r*.65-z*w, y*.7, z*r*.65+x*w];
    const right = [x*r*.65+z*w, y*.7, z*r*.65-x*w];
    const tip = [x*r, y-.055, z*r], root = [x*r*.23, y*.5+.09, z*r*.23];
    vertices.push(...left,...tip,...root, ...root,...tip,...right,
                  ...root,...tip,...left, ...right,...tip,...root);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
export function kit() {

  const shapes = {
    ...arkShapes(),
    foliage: foliage(),
    tussock: tussock(),
    box: new T.BoxGeometry(),
    round: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    cone: new T.CylinderGeometry(0.09, 0.5, 1, 7),
    stone: new T.IcosahedronGeometry(0.5, 0),
    ball: new T.DodecahedronGeometry(0.5, 0),
    ring: new T.TorusGeometry(0.36, 0.13, 5, 12),
  };
  shapes.base = new T.RingGeometry(0.414, 0.44, 36).rotateX(-Math.PI / 2);
  const matte = new T.MeshStandardMaterial({ roughness: 0.89, flatShading: true });
  const glow = new T.MeshBasicMaterial();
  const shadow = new T.MeshBasicMaterial({ transparent: true, opacity: 0.35, depthWrite: false });
  shapes.shade = new T.CircleGeometry(0.5, 12).rotateX(-Math.PI / 2);
  return {
    shapes,
    matte,
    glow,
    shadow,
    dispose() {
      for (const g of Object.values(shapes)) g.dispose();
      matte.dispose();
      glow.dispose();
      shadow.dispose();
    },
  };
}
const obj = new T.Object3D(),
  col = new T.Color(),
  local = new T.Matrix4();
export class Batch {
  constructor(kit) {
    this.kit = kit;
    this.group = new T.Group();
    this.pools = new Map();
    this.root = new T.Matrix4();
  }
  begin() {
    for (const p of this.pools.values()) p.n = 0;
  }
  at(x, y, z, w = 1, h = 1, d = 1, angle = 0, tilt = 0) {
    obj.position.set(x, y, z);
    obj.rotation.set(tilt, angle, 0, 'YXZ');
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    this.root.copy(obj.matrix);
    return this;
  }
  put(shape, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    let p = this.pools.get(shape);
    if (!p) this.pools.set(shape, (p = { n: 0, matrices: [], colors: [] }));
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz, 'YXZ');
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    local.multiplyMatrices(this.root, obj.matrix).toArray(p.matrices, p.n * 16);
    col.set(color).toArray(p.colors, p.n * 3);
    p.n++;
  }
  finish() {
    for (const [key, p] of this.pools) {
      if (!p.n) {
        if (p.mesh) p.mesh.count = 0;
        continue;
      }
      if (!p.mesh || p.mesh.instanceMatrix.count < p.n) {
        if (p.mesh) {
          p.mesh.dispose();
          this.group.remove(p.mesh);
        }
        const { shapes, matte, glow, shadow } = this.kit;
        const mesh = (p.mesh = new T.InstancedMesh(
          shapes[key] || shapes.box,
          key === 'glow' || key === 'base' ? glow : key === 'shade' ? shadow : matte,
          Math.ceil(p.n * 1.1),
        ));
        mesh.setColorAt(0, col);
        mesh.castShadow = mesh.material === matte;
        mesh.receiveShadow = mesh.castShadow;
        this.group.add(mesh);
      }
      const m = p.mesh;
      m.count = p.n;
      p.matrices.length = p.n * 16;
      p.colors.length = p.n * 3;
      m.instanceMatrix.array.set(p.matrices);
      m.instanceColor.array.set(p.colors);
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      m.boundingSphere = null;
    }
    return this.group;
  }
  seal() {
    const group = this.finish();
    this.pools.clear();
    return group;
  }
}
