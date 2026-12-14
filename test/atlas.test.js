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
  // every building with a door can be walked into (a roof sunk in the ash has none)
  for(const b of s.buildings.filter(b=>b.door))assert.ok(walk.has(`${b.door.x},${b.door.y}`),`${env}: ${b.name||b.id}`);
  for(const f of s.floors){
   assert.equal(f.tiles.length,s.cols*s.rows);
   for(const p of f.details||[])assert.ok(p.x>=0&&p.y>=0&&p.x+p.w<=s.cols&&p.y+p.h<=s.rows,`${env} prop ${p.type}`);
   for(const secret of f.secrets||[])assert.ok(secret.text&&secret.x>=0&&secret.x<s.cols&&secret.y>=0&&secret.y<s.rows);
   if(f.start){const cells=reachable(f.tiles,s.cols,s.rows,f.start,0);assert.ok(cells.size>40,env+' landing');}
  }
 }
 assert.equal(new Set(WORLD_PROPS).size,83);
});

// Phase 2: every location has its own layout and no large blank stretch.
test('atlas locations are composed differently and have no empty expanses', () => {
  const envs = Object.keys(ENVIRONMENTS), maps = envs.map((e) => loadAtlasSector(e));
  for (const s of maps) {
    // the largest square made only of the most common tile
    const count = {};
    for (const c of s.tiles) count[c] = (count[c] || 0) + 1;
    const common = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
    const dp = new Array(s.cols).fill(0);
    let best = 0;
    for (let y = 0; y < s.rows; y++) {
      let prev = 0;
      for (let x = 0; x < s.cols; x++) {
        const above = dp[x];
        dp[x] = s.tiles[y * s.cols + x] === common ? (x && y ? Math.min(dp[x], dp[x - 1], prev) + 1 : 1) : 0;
        prev = above;
        best = Math.max(best, dp[x]);
      }
    }
    assert.ok(best <= 32, `${s.templateId}: a blank ${best}×${best} stretch`);
  }
  // building footprints overlap little between any two locations
  const mask = (s) => new Set(s.buildings.flatMap((b) => Array.from({ length: b.w * b.h }, (_, i) => `${b.x + (i % b.w)},${b.y + Math.floor(i / b.w)}`)));
  for (let i = 0; i < maps.length; i++)
    for (let j = i + 1; j < maps.length; j++) {
      const a = mask(maps[i]), b = mask(maps[j]);
      let both = 0;
      for (const k of a) if (b.has(k)) both++;
      assert.ok(both / (a.size + b.size - both) < 0.35, `${envs[i]} and ${envs[j]} share their layout`);
    }
});
