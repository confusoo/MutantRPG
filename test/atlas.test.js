import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAtlasSector, ENVIRONMENTS } from '../sectors.js';
test('all atlas templates are fixed, independent and contain no loot', () => {
  for (const env of Object.keys(ENVIRONMENTS)) {
    const a = loadAtlasSector(env), b = loadAtlasSector(env);
    assert.deepEqual(a, b);
    assert.equal(a.tiles.length, a.cols * a.rows);
    assert.equal(a.items.length, 0);
    for (const floor of a.floors) assert.equal((floor.items || []).length, 0);
    a.items.push({ name: 'GM loot' });
    a.tiles = '';
    assert.deepEqual(loadAtlasSector(env), b);
  }
  assert.equal(loadAtlasSector('invalid'), null);
});

import { reachable, effective, campGround } from '../sector-rules.js';
import { WORLD_PROPS } from '../public/world-art.js';
test('all authored landmarks and floor landings are reachable and within bounds',()=>{
 for(const env of Object.keys(ENVIRONMENTS)){
  const s=loadAtlasSector(env);
  const walk=reachable(effective(s.tiles,s.cols,{},campGround(s)),s.cols,s.rows,s.start,0);
  for(const b of s.buildings)assert.ok(walk.has(`${b.door.x},${b.door.y}`),`${env}: ${b.name}`);
  for(const f of s.floors){
   assert.equal(f.tiles.length,s.cols*s.rows);
   for(const p of f.details||[])assert.ok(p.x>=0&&p.y>=0&&p.x+p.w<=s.cols&&p.y+p.h<=s.rows,`${env} prop ${p.type}`);
   for(const secret of f.secrets||[])assert.ok(secret.text&&secret.x>=0&&secret.x<s.cols&&secret.y>=0&&secret.y<s.rows);
   if(f.start){const cells=reachable(f.tiles,s.cols,s.rows,f.start,0);assert.ok(cells.size>40,env+' landing');}
  }
 }
 assert.equal(new Set(WORLD_PROPS).size,83);
});
