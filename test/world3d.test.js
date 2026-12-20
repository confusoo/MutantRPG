import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3, OrthographicCamera } from 'three';
import { yaw, elevation, projection, around, direction } from '../public/world3d/projection.js';
import { inventory } from '../scripts/assets3d/inventory.mjs';
import { heightAt, allowed, structureTile } from '../public/world3d/land.js';

test('3D ground and HUD match the WebGL frustum throughout a turn', () => {
  for (let turn = 0; turn < 4; turn += 0.125) {
    const a = yaw(turn),
      axes = projection(a);
    const cam = new OrthographicCamera(-16, 16, 10, -10, 0.1, 200);
    cam.position
      .set(Math.sin(a) * Math.cos(elevation), Math.sin(elevation), Math.cos(a) * Math.cos(elevation))
      .multiplyScalar(100);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
    for (const [x, y] of [
      [-2.7, 8],
      [6.5, -11],
      [13.2, 0],
      [0, 0],
    ]) {
      const p = axes.project(x, y),
        q = axes.inverse(p.x, p.y),
        clip = new Vector3(x, 0, y).project(cam);
      assert.ok(Math.hypot(p.x - 16 * clip.x, p.y + 10 * clip.y) < 1e-8);
      assert.ok(Math.hypot(q.x - x, q.y - y) < 1e-8);
    }
    const view = { c: { clientWidth: 375, clientHeight: 742 }, world: { axes } };
    const screen = around(view, 138, 162);
    const back = around(view, screen.x, screen.y, true);
    assert.ok(Math.hypot(back.x - 138, back.y - 162) < 1e-7);
  }
  assert.equal(yaw(4), yaw(0));
  assert.equal(yaw(-1), yaw(3));
  assert.deepEqual(
    [0, 1, 2, 3].map((q) => direction('up', q)),
    ['up', 'left', 'down', 'right'],
  );
});
test('3D building edges, holes and tall volumes preserve encoded storeys', () => {
  const b = { w: 2, h: 2, hs: '01:A' };
  assert.deepEqual(
    [heightAt(b, -1, 1), heightAt(b, 0, 0), heightAt(b, 2, 0), heightAt(b, 0, 1), heightAt(b, 1, 1)],
    [0, 0, 0, 10, 17],
  );
});
test('3D visibility requires full sight for player objects', () => {
  const state = { map: { fog: true, revealed: { '2,1': 1, '3,1': 0.5 } } };
  assert.ok(allowed(state, 2, 1));
  assert.ok(!allowed(state, 3, 1));
  assert.ok(!allowed(state, 0, 0));
  state.map.fog = false;
  state.map.dynamicLight = true;
  assert.ok(!allowed(state, 0, 0));
  state.isGM = true;
  assert.ok(allowed(state, 0, 0));
});
test('3D inventory validates all installed maps, object recipes, vehicles, tokens and GLBs', () => {
  const report = inventory();
  assert.ok(report.units.length >= 88 && report.assets.length >= 133 && report.maps.length >= 24);
  assert.ok(report.files.filter((f) => f.joints >= 11).length >= 11);
});

import { actor, prop, vehicle } from '../public/world3d/models.js';

// Compare coordinates without paint so recolours cannot masquerade as a new model.
function distinct(rows, build) {
  const seen = new Map();
  for (const { id } of rows) {
    const geometry = [];
    build((shape, color, ...args) => {
      assert.ok(args.every(Number.isFinite) && args.slice(3, 6).every((n) => n > 0), id);
      geometry.push([shape, ...args]);
    }, id);
    assert.ok(geometry.length, id);
    const key = JSON.stringify(geometry);
    assert.ok(!seen.has(key), id + ' duplicates ' + seen.get(key));
    seen.set(key, id);
  }
}
test('every unrigged token and vehicle has distinct geometry at rest and in motion', () => {
  const { units, vehicles } = inventory();
  for (const phase of [0, 0.51, -0.51]) {
    distinct(
      units.filter((t) => !t.rig),
      (draw, id) => actor(draw, id, 0, phase, phase * 0.03, Math.abs(phase)),
    );
    distinct(vehicles, (draw, id) => vehicle(draw, id, 0, phase));
  }
});
test('each map prop has distinct geometry before paint', () => {
  distinct(inventory().assets, (draw, id) => prop(draw, id, 0));
});

import { readFileSync } from 'node:fs';
import { physicalMap, terrainIndex } from '../public/world3d/finish.js';
test('the physical surface library supplies normal detail and roughness for each terrain layer', () => {
  const tiles = terrainIndex('.;drNxwI', 4, 2);
  assert.deepEqual([...tiles.image.data], [0, 1, 2, 3, 4, 5, 6, 3]);
  const data = readFileSync('public/assets3d/surfaces.bin');
  const texture = physicalMap(data);
  assert.equal(texture.image.depth, 8);
  for (let layer = 0; layer < 8; layer++) {
    const start = layer * 256 * 256 * 4;
    for (let channel = 0; channel < 4; channel++) {
      const values = new Set();
      for (let j = start + channel; j < start + 256 * 256 * 4; j += 4) values.add(data[j]);
      assert.ok(values.size > 10);
    }
  }
  tiles.dispose();
  texture.dispose();
});

import { intent, stride, stickKeys } from '../public/exploration.js';
import { screenStep } from '../public/world3d/projection.js';
test('the joystick and keyboard point along all eight screen directions at every bearing', () => {
  for (let q = 0; q < 4; q++)
    for (const x of [-1, 0, 1])
      for (const y of [-1, 0, 1]) {
        if (!x && !y) continue;
        const keys = [x && (x > 0 ? 'right' : 'left'), y && (y > 0 ? 'down' : 'up')].filter(Boolean);
        const raw = intent(keys, null, true);
        const step = screenStep(raw, q);
        assert.deepEqual(step, screenStep(intent([], stickKeys(x, y), true), q));
        const pt = projection(yaw(q)).project(step.dx, step.dy);
        assert.equal(Math.round(pt.x) || 0, x);
        assert.equal(Math.round(pt.y) || 0, y);
        const cardinal = screenStep(raw, q, false);
        assert.equal(Math.abs(cardinal.dx) + Math.abs(cardinal.dy), 1);
        const p = projection(yaw(q)).project(cardinal.dx, cardinal.dy);
        assert.ok(p.x * x + p.y * y > 0);
        if (step.dx && step.dy)
          assert.equal(
            stride(step, (dx, dy) => dx && dy),
            null,
          );
      }
});

import { layout } from '../public/world3d/scale.js';
import { kit } from '../public/world3d/batch.js';
import { SCENE } from '../public/ark-scene.js';
test('props stay in their actual footprints, vehicles face along the longer axis and furniture stays human-scale', () => {
  const parts = kit();
  const check = (id, w, d, v = 0) => {
    const fit = layout(parts, id, w, d, v);
    assert.ok(Object.values(fit).every(Number.isFinite), id);
    assert.ok(fit.width <= w && fit.depth <= d && fit.height > 0, id);
    return fit;
  };
  for (const asset of inventory().assets) {
    for (const dims of asset.dimensions.length ? asset.dimensions : ['1x1']) {
      const [w, d] = dims.split('x').map(Number);
      for (const v of asset.variants.length ? asset.variants : [0]) check(asset.id, w, d, v);
    }
  }
  for (const entry of SCENE) check(entry[0], entry[3], entry[4], entry[5]);
  for (const id of ['car', 'bus', 'bike', 'boat', 'truck']) {
    const parked = check(id, 3, 1);
    assert.ok(parked.width > 2.8 && parked.depth <= 1 && parked.angle === Math.PI / 2, id);
  }
  assert.equal(check('counter', 2, 1).height, check('counter', 1, 1).height);
  assert.ok(check('bench', 2, 1).height < 1);
  assert.ok(check('ladder', 1, 1).height > 1.4);
  assert.ok(check('hatch', 1, 1).height < 1);
  parts.dispose();
});

test('3D structural cells follow GM passages and block edits without changing tiles', () => {
  const s = { tiles: 'WXf.B.', walls: { '0,0': 'o', '1,0': 'o', '2,0': 'o', '0,1': 'b' } };
  assert.equal(Array.from(s.tiles, (_, i) => structureTile(s, i, 3)).join(''), '...#B.');
  assert.equal(s.tiles, 'WXf.B.');
});

test('atmosphere follows active floor, visibility and reduced motion time', async () => {
  const { emit, lightPalette } = await import('../public/world3d/atmosphere.js');
  const sector = { anim: [{ kind: 'smoke', x: 2, y: 1, w: 1, h: 1, level: -1 }] };
  function sample(level, seen, time) {
    const parts = [];
    emit(sector, level, 10, { at() {}, put(...args) { parts.push(args); } }, () => seen, time, false);
    return parts;
  }
  assert.equal(sample(0, true, 0).length, 0);
  assert.equal(sample(-1, false, 0).length, 0);
  assert.equal(sample(-1, true, 0).length, 6);
  assert.deepEqual(sample(-1, true, 0), sample(-1, true, 0));
  assert.notDeepEqual(sample(-1, true, 0), sample(-1, true, 1));
  assert.deepEqual(lightPalette('deserto', 0, true), lightPalette('mata_densa', -1, true));
  assert.notDeepEqual(lightPalette('deserto', 0, false), lightPalette('deserto', -1, false));
});

test('underground fit keeps outlying chambers, unknown cells and tokens in frame', async () => {
  const { fitArea } = await import('../public/world3d/projection.js');
  const sector = { floor: 0, floors: [{ level: -1 }], tiles: 'X'.repeat(400) };
  const state = { map: { cols: 20, rows: 20 }, sector };
  assert.deepEqual(fitArea(state), { x: 0, y: 0, w: 20, h: 20 });
  sector.tiles = 'X'.repeat(210) + '.' + 'X'.repeat(188) + '?';
  assert.deepEqual(fitArea(state), { x: 7, y: 7, w: 13, h: 13 });
  state.tokens = [{ x: 1, y: 1, size: 2 }];
  assert.deepEqual(fitArea(state), { x: 0, y: 0, w: 20, h: 20 });
});
