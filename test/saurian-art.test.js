import test from 'node:test';
import assert from 'node:assert/strict';
import { SAURIAN_IDS, SAURIAN_SIZE, saurianGrid, saurianFrameAt, saurianSig, isSaurian } from '../public/saurian-art.js';
import { pixels } from '../public/sprites.js';
import { ICONS } from '../public/tokens.js';

test('Every Saurian is a token icon with art on its own grid', () => {
  const ids = new Set(ICONS.map((i) => i.id));
  for (const id of SAURIAN_IDS) {
    assert.ok(ids.has(id), id);
    assert.equal(pixels(id).length, 32 * (SAURIAN_SIZE[id] || 1), id);
  }
  assert.ok(!isSaurian('cultist'));
});

test('The idle loop has four distinct, valid frames for each Saurian', () => {
  for (const id of SAURIAN_IDS) {
    const frames = [0, 1, 2, 3].map((i) => saurianGrid(id, i));
    const n = 32 * (SAURIAN_SIZE[id] || 1);
    for (const g of frames) {
      assert.equal(g.length, n);
      assert.ok(g.every((r) => r.length === n && r.every((c) => !c || /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(c))), id);
    }
    // breathing and the tail move something; the still frame is the token icon
    assert.notEqual(JSON.stringify(frames[1]), JSON.stringify(frames[0]), id);
    assert.equal(JSON.stringify(frames[0]), JSON.stringify(pixels(id)), id);
  }
});

test('Frames change over time, each token on its own rhythm', () => {
  const seen = new Set();
  for (let t = 0; t < 20000; t += 50) seen.add(saurianFrameAt(11, t));
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
  const toks = [{ id: 'a', icon: 'saurguard' }, { id: 'b', icon: 'cultist' }];
  assert.equal(saurianSig(toks, 0).length, 1);
  assert.equal(saurianSig([{ id: 'b', icon: 'cultist' }], 0), '');
});
