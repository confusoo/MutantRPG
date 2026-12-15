import test from 'node:test';
import assert from 'node:assert/strict';
import { softSight } from '../public/soft-light.js';

const at = (s, px, py) => s.alpha[(py - s.y * 8) * s.w + (px - s.x * 8)];

test('soft sight: smooth ramp inside the seen cells, nothing lit outside them', () => {
  // a 5x5 seen square in a 20x20 map, with a wall notch: (7,7) not seen
  const revealed = {};
  for (let x = 5; x < 10; x++) for (let y = 5; y < 10; y++) revealed[`${x},${y}`] = 1;
  const s = softSight(20, 20, revealed, 8, 2);
  assert.deepEqual([s.x, s.y, s.cols, s.rows], [4, 4, 7, 7]);
  assert.equal(s.w, 56); assert.equal(s.h, 56);
  // middle of the square is clear, every pixel outside it fully dark
  assert.equal(at(s, 60, 60), 0);
  for (let p = 32; p < 88; p++) {
    assert.equal(at(s, p, 39), 255, 'above');
    assert.equal(at(s, 39, p), 255, 'left');
    assert.equal(at(s, p, 80), 255, 'below');
  }
  // the rim fades in over several pixels instead of one hard step
  const row = [40, 41, 42, 43, 44, 45, 46].map((x) => at(s, x, 60));
  for (let i = 1; i < row.length; i++) assert.ok(row[i] <= row[i - 1], 'fades inward');
  assert.ok(row[0] > 200 && row[row.length - 1] < 10 && row.filter((v) => v > 10 && v < 245).length >= 3, String(row));
  // corners are rounded: the very corner pixel is darker than the middle of an edge
  assert.ok(at(s, 40, 40) > at(s, 40, 60));
});

test('soft sight: nothing seen gives no mask; one-cell corridors stay open', () => {
  assert.equal(softSight(10, 10, {}), null);
  const corridor = {};
  for (let x = 0; x < 10; x++) corridor[`${x},4`] = 1;
  const s = softSight(10, 10, corridor, 8, 2);
  assert.ok(at(s, 40, 36) < 40, 'centre of a one-cell corridor is mostly clear');
});

test('soft sight: the camp\'s wider blur (3) still lights nothing outside sight', () => {
  // a 6x6 seen square with a 2x2 shadow cut out of it, as a tent makes at the Ark
  const revealed = {};
  for (let x = 5; x < 11; x++) for (let y = 5; y < 11; y++) if (!(x >= 8 && x < 10 && y >= 8 && y < 10)) revealed[`${x},${y}`] = 1;
  const s = softSight(20, 20, revealed, 8, 3);
  for (let p = 40; p < 88; p++) assert.equal(at(s, p, 39), 255, 'above the seen square');
  for (let px = 64; px < 80; px++) for (let py = 64; py < 80; py++) assert.equal(at(s, px, py), 255, 'inside the shadow');
  assert.equal(at(s, 52, 52), 0, 'well inside sight is clear');
});
