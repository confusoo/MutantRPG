import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3 } from 'three';
import { kit, Batch } from '../public/world3d/batch.js';
import { plant, plantRoof, station } from '../public/world3d/station.js';

const map = JSON.parse(readFileSync(new URL('../maps/esp_estacao.json', import.meta.url)));

test('Estação Pura has one 35-unit shaft, three clarifiers and an open ladder cell', () => {
  const parts = kit(),
    batch = new Batch(parts),
    occupied = new Set();
  const at = (x, z) => batch.at(x, 0, z).put.bind(batch);
  plant({ kit: parts }, map, map.cols, at, occupied, () => true);
  const scene = batch.seal();
  const shaft = scene.children.find((m) => m.geometry === parts.shapes.flue);
  assert.equal(shaft.count, 1);
  const bounds = new Box3().setFromObject(shaft);
  assert.equal(bounds.max.y, 35);
  assert.equal(bounds.min.y, 0);
  assert.equal(occupied.size, [...map.tiles].filter((t) => 'CU'.includes(t)).length);
  assert.ok(!occupied.has(56 * map.cols + 151));
  assert.ok(station(map));
  assert.ok(!station({ ...map, floor: 1 }));
  assert.ok(!station({ env: 'arca' }));
  parts.dispose();
});

test('each station roof and upper facade fits in a separate cutaway below the chimney', () => {
  const parts = kit();
  assert.equal(map.buildings.length, 6);
  for (const b of map.buildings) {
    const roof = new Batch(parts);
    for (let i = 0; i < b.w; i++) for (let j = 0; j < b.h; j++) plantRoof(roof, b, i, j);
    const bounds = new Box3().setFromObject(roof.seal());
    assert.ok(bounds.min.y > 1.45 && bounds.max.y > 3.5 && bounds.max.y < 12, b.name);
    assert.ok(bounds.min.x <= b.x && bounds.max.x >= b.x + b.w, b.name);
  }
  parts.dispose();
});
