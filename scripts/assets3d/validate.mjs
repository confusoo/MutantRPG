// Assemble the full production geometry without a GPU. Browser checks cover rasterization.
import { readFileSync, readdirSync } from 'node:fs';
import { Scene } from 'three';
import assert from 'node:assert/strict';
import { volumes } from '../../sectors.js';
import { kit } from '../../public/world3d/batch.js';
import { projection, yaw } from '../../public/world3d/projection.js';
import { updateForest, buildLand, disposeLayer } from '../../public/world3d/land.js';
import { surfaces } from '../../public/world3d/materials.js';
import { spotList } from '../../public/spots.js';

globalThis.document = {
  createElement(type) {
    assert.equal(type, 'canvas');
    return { getContext: () => ({ fillRect() {} }) };
  },
};
const parts = kit(),
  paint = surfaces();
let floors = 0,
  spots = 0;
for (const name of readdirSync('maps').filter((f) => f.endsWith('.json'))) {
  const m = JSON.parse(readFileSync('maps/' + name)),
    { cols, rows, env, templateId, anim } = m;
  for (const [floor, f] of m.floors.entries()) {
    const sector = {
      ...f,
      env,
      templateId,
      anim,
      camp: env === 'arca' && f.level === 0,
      floors: m.floors,
      floor,
      volumes: f.level >= 0 ? volumes(m, f.level) : null,
    };
    const view = {
      state: { sector, map: { cols, rows }, isGM: true },
      spots: spotList(f.details, { ...sector, cols }),
    };
    const scene = new Scene(),
      world = { kit: parts, scene, view, heroes: new Map(), paint };
    buildLand(world);
    world.axes = projection(yaw(0));
    assert.equal(world.forest.children.length, 0);
    updateForest(world, true, cols / 2, rows / 2, Infinity, Infinity);
    assert.equal(world.forest.children.length, world.groves.size);
    const targets = new Set(world.spotBoxes.map((entry) => entry.spot.id));
    for (const spot of view.spots) {
      assert.ok(targets.has(spot.id), name + ' level ' + f.level + ' missing ' + spot.id);
      spots++;
    }
    let count = 0;
    scene.traverse((m) => {
      if (!m.isInstancedMesh) return;
      count += m.count;
      assert.ok(m.instanceMatrix.array.every(Number.isFinite), name + ' invalid transform');
      assert.ok(m.instanceColor.array.every(Number.isFinite), name + ' invalid color');
      m.computeBoundingSphere();
      assert.ok(Number.isFinite(m.boundingSphere.radius));
    });
    console.log(name, f.level, count);
    disposeLayer(scene);
    floors++;
  }
}
paint.dispose();
parts.dispose();
console.log('Validated', floors, 'floors and', spots, 'interaction targets');
