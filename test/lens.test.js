import test from 'node:test';
import assert from 'node:assert/strict';
import { lens } from '../public/lens.js';

test('map projection covers the screen and round trips picks at every zoom', () => {
  for (const [w,h] of [[390,844],[1440,900],[844,390]]) {
    for (const unit of [4,10,15,22,31,70,280]) {
      const view=lens(w,h,unit);
      for (const x of [0,w/2,w]) for (const y of [0,h/2,h]) {
        const p=view.inverse(x,y);
        assert.ok(p.x>=0 && p.x<=w && p.y>=0 && p.y<=h);
        const q=view.project(p.x,p.y);
        assert.ok(Math.hypot(q.x-x,q.y-y)<1e-6);
      }
    }
  }
});

test('near objects appear larger and atlas mode keeps its flat scale', () => {
  const view=lens(800,600,45);
  assert.ok(view.project(500,500).x>view.project(500,100).x);
  assert.deepEqual(lens(800,600,5).project(200,460),{x:200,y:460});
});
