import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEM_KINDS } from '../sectors.js';
import { findModel } from '../public/world3d/finds.js';
import { kit } from '../public/world3d/batch.js';

test('each find has a distinct portable model with valid instance parameters', () => {
  const parts=kit(), designs=new Set();
  for (const kind of Object.keys(ITEM_KINDS)) {
    const pieces=[];
    findModel((shape,color,...coords)=>{
      assert.ok(parts.shapes[shape] || shape==='glow',shape);
      assert.ok([color,...coords].every(Number.isFinite),kind);
      assert.ok(coords.slice(3,6).every(d=>d>0),kind);
      pieces.push([shape,color,...coords]);
    },kind);
    assert.ok(pieces.length>2,kind);
    designs.add(JSON.stringify(pieces));
  }
  assert.equal(designs.size,Object.keys(ITEM_KINDS).length);
  parts.dispose();
});
