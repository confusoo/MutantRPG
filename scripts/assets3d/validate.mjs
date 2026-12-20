// Assemble the full production geometry without a GPU. Browser checks cover rasterization.
import { readFileSync, readdirSync } from 'node:fs';
import { Scene } from 'three';
import assert from 'node:assert/strict';
import { volumes } from '../../sectors.js';
import { kit } from '../../public/world3d/batch.js';
import { fitArea, projection, yaw } from '../../public/world3d/projection.js';
import { updateForest, buildLand, disposeLayer } from '../../public/world3d/land.js';
import { surfaces } from '../../public/world3d/materials.js';
import { ARK_SPOTS } from '../../public/ark-spots.js';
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
    const targets = new Map(world.spotBoxes.map((entry) => [entry.spot.id, entry.box]));
    const area = fitArea(view.state);
    assert.equal(world.spotBoxes.length, targets.size, name + ' duplicate interaction');
    assert.equal(targets.size, view.spots.length, name + ' unexpected interaction');

    for (const spot of view.spots) {
      assert.ok(targets.has(spot.id), name + ' level ' + f.level + ' missing ' + spot.id);
      const { min, max } = targets.get(spot.id);
      const note = name + ' level ' + f.level + ' ' + spot.id;
      assert.ok(max.x > min.x && max.z > min.z && max.y > 0 && Number.isFinite(max.y), note);
      assert.ok(
        min.x >= area.x && max.x <= area.x + area.w && min.z >= area.y && max.z <= area.y + area.h,
        note,
      );
      // The Ark's 2D hit zones include the painted height. Match their
      // physical anchors. All other targets must match the exact floor plan.
      const anchor = spot.ark && ARK_SPOTS.find((entry) => spot.id === 'a:' + entry.key)?.at;
      if (anchor) {
        const [x, y] = anchor;
        assert.ok(x >= min.x && x < max.x && y >= min.z && y < max.z, note);
      } else {
        assert.deepEqual(
          [min.x, min.z, max.x, max.z],
          [spot.x, spot.y, spot.x + spot.w, spot.y + spot.h],
          note,
        );
      }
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
