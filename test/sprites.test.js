import test from 'node:test';
import assert from 'node:assert/strict';
import { ICONS, ROLE_ICON } from '../public/tokens.js';
import { pixels } from '../public/sprites.js';
import { ROLES } from '../sheet.js';

test('Each role, companion, NPC and marker has a distinct transparent 32px sprite', () => {
  const ids = ICONS.map(i => i.id);
  for (const role of ROLES.filter(r => r !== 'Other')) assert.ok(ids.includes(ROLE_ICON[role]));
  assert.ok(ids.includes('companion'));
  const unique = new Set();
  for (const id of ids) {
    const grid = pixels(id);
    // monsters bigger than a square are painted on 64 or 96 pixels, never scaled up
    const n = grid.length;
    assert.ok([32, 64, 96].includes(n), id);
    assert.ok(grid.every(row => row.length === n));
    assert.ok(grid.flat().includes(''));
    assert.ok(grid.flat().every(c => !c || /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(c)), id);
    unique.add(JSON.stringify(grid));
  }
  assert.equal(unique.size, ids.length);
});
