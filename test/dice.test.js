import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoll, pushRoll } from '../dice.js';

const seq = (vals) => { let i = 0; return () => vals[i++]; };

test('counts sixes on base, skill and gear', () => {
  const r = newRoll({ base: 2, skill: 2, gear: 1 }, seq([6, 1, 6, 3, 6]));
  assert.equal(r.successes, 3);
  assert.equal(r.trauma, 0); // ones only count after a push
});

test('negative skill dice cancel successes, never below zero', () => {
  const r = newRoll({ base: 1, skill: -2, gear: 0 }, seq([6, 6, 6]));
  assert.equal(r.negative, true);
  assert.equal(r.successes, 0);
});

test('push keeps sixes and ones on base/gear, rerolls the rest', () => {
  const r = newRoll({ base: 3, skill: 2, gear: 2 }, seq([6, 1, 3, 1, 4, 1, 2]));
  pushRoll(r, seq([6, 2, 5, 6]));
  assert.deepEqual(r.base, [6, 1, 6]);
  assert.deepEqual(r.skill, [2, 5]);
  assert.deepEqual(r.gear, [1, 6]);
  assert.equal(r.successes, 3);
  assert.equal(r.trauma, 1);
  assert.equal(r.gearDamage, 1);
});

test('a roll can only be pushed once', () => {
  const r = newRoll({ base: 1 }, seq([3]));
  pushRoll(r, seq([4]));
  pushRoll(r, seq([6]));
  assert.deepEqual(r.base, [4]);
});
