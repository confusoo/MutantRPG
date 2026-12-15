import test from 'node:test';
import assert from 'node:assert/strict';
import { ENVIRONMENTS, loadAtlasSector } from '../sectors.js';
import { effective, reachable, BLOCK } from '../sector-rules.js';
import { residents, campDetails } from '../public/camp.js';
import { campLights } from '../public/night.js';

test('atlas: roofs do not overlap and at least one full lane crosses every doorway', () => {
  for (const env of Object.keys(ENVIRONMENTS)) {
    const s = loadAtlasSector(env);
    for (const f of s.floors) {
      for (const [i,b] of f.buildings.entries()) {
        for (const a of f.buildings.slice(0,i)) {
          assert.ok(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+a.h<=b.y || b.y+b.h<=a.y,
            env+' overlapping roofs '+a.id+' / '+b.id);
        }
        if (!b.door) continue;
        const {x,y}=b.door;
        const dx=x===b.x?-1:x===b.x+b.w-1?1:0;
        const dy=y===b.y?-1:y===b.y+b.h-1?1:0;
        assert.ok([0,1].some(lane=>[-1,0,1].every(step=>{
          const u=x+step*dx+lane*Math.abs(dy), v=y+step*dy+lane*Math.abs(dx);
          return !BLOCK.has(f.tiles[v*s.cols+u]);
        })), env+' blocked door '+b.id);
        assert.ok(!f.details.some(d=>d.x===x && d.y===y),env+' object in door '+b.id);
      }
    }
  }
});

test('Arca: residents, story cues and night lights do not occupy each other', () => {
  const s=loadAtlasSector('arca');
  assert.deepEqual(s.labels,s.floors[0].labels);
  assert.equal(s.labels.filter(l=>l.text==='Feira').length,1);
  assert.ok(!residents.some(r=>r[2].includes('Lia')));
  const clutter=campDetails(s.tiles,s.cols);
  const surface=effective(s.tiles,s.cols,{},true);
  for (const {x,y,kind} of campLights(s.tiles,s.cols)) if (kind==='torch') {
    const u=Math.floor(x),v=Math.floor(y);
    assert.ok(!BLOCK.has(surface[v*s.cols+u]),'torch on obstacle '+u+','+v);
    assert.ok(![...clutter,...s.details].some(d=>d.x===u&&d.y===v));
  }
  for(const f of s.floors){
    const tiles=f.level===0?surface:f.tiles;
    const walk=reachable(tiles,s.cols,s.rows,f.start||s.start,0);
    for(const [x,y,name,,level=0] of residents) if(level===f.level){
      assert.ok(walk.has(x+','+y),name);
      assert.ok(!f.details.some(d=>d.x===x&&d.y===y),name);
    }
    for(const d of f.details.filter(d=>d.x<115 && d.y<90)){
      assert.ok(!BLOCK.has(tiles[d.y*s.cols+d.x]) || ['bed','archive'].includes(d.type),d.type);
      if(!f.level)assert.ok(!clutter.some(p=>d.x===p.x&&d.y===p.y));
    }
  }
});

test('Vozes da Arca: all five scenes have accessible staging positions', () => {
  for (const [env,cues] of Object.entries({
    arca:[['radio',66,52],['paper',67,52],['pan',66,53]],
    fabricas:[['bell',62,113],['radio',59,110],['bowl',66,111],['bowl',67,111],['pump',151,91],['valve',152,91]],
    ruinas_intactas:[['relay',123,66],['terminal',121,67],['battery',121,68]],
  })) {
    const s=loadAtlasSector(env), walk=reachable(effective(s.tiles,s.cols,{},!!s.camp),s.cols,s.rows,s.start,0);
    for(const [type,x,y] of cues){
      assert.ok(s.details.some(d=>d.type===type&&d.x===x&&d.y===y),type);
      assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>walk.has((x+u)+','+(y+v))),type);
    }
    if(env==='fabricas'){
      assert.deepEqual(s.details.filter(d=>d.type==='arch').map(d=>d.x),[140,144,148,152]);
      for(let y=95;y<=102;y++)assert.ok(walk.has('153,'+y),'fourth crossing');
    }
    if(env==='arca') assert.ok(walk.has('63,43'),'arena');
  }
});
