import test from 'node:test';
import assert from 'node:assert/strict';
import { covers, stride, intent, stickKeys, cameraAxis, interiorAt } from '../public/exploration.js';
import { roadSector } from '../journey.js';

test('diagonal movement slides along walls but cannot cross a closed corner', () => {
  const keys = ['right','up'];
  const move = intent(keys,null,true);
  assert.deepEqual(move,intent([],stickKeys(.8,-1),true));
  assert.deepEqual(stride(move,()=>true),{dx:1,dy:-1,dir:'up'});
  assert.deepEqual(stride(move,(_,y)=>!y),{dx:1,dy:0,dir:'right'});
  assert.equal(stride(move,(x,y)=>x && y),null);
  assert.deepEqual(intent(keys,null,false),{dx:0,dy:-1,dir:'up'});
});

test('camera keeps the player centered at both edges and courtyards stay outside', () => {
  assert.equal(cameraAxis(30,500),220);
  assert.equal(cameraAxis(1190,500),-940);
  assert.equal(cameraAxis(10,500),240);
  const house = {x:4,y:3,w:5,h:5,door:{x:6,y:7},name:'Oficina'};
  assert.equal(interiorAt([house],6,7),house);
  assert.equal(interiorAt([house],6,8),undefined);
  assert.equal(interiorAt([{...house,name:'Curral'}],6,6),undefined);
});

test('feet determine depth except for overhead lines', () => {
  const stall = {left:4,top:2,w:3,h:4,depth:5};
  assert.ok(covers(stall,5,3,1));
  assert.ok(!covers(stall,5,4,1));
  assert.ok(covers({...stall,depth:Infinity},5,4,1));
  assert.ok(!covers(stall,7,3,1));
});

test('travel changes finds without moving the road, entry or sign', () => {
  for (const legs of [1,2,3,8]) {
    const [a,b] = [1,2].map(seed=>roadSector({legs,seed,toName:'Arca'}));
    assert.equal(a.tiles,b.tiles);
    assert.deepEqual(a.start,b.start);
    assert.deepEqual(a.labels,b.labels);
    assert.notDeepEqual(a.items.map(i=>i.x),b.items.map(i=>i.x));
    assert.equal(new Set(a.items.map(i=>i.y*a.cols+i.x)).size,5);
  }
});

import { ENVIRONMENTS, loadAtlasSector, volumes } from '../sectors.js';
import { enclosed } from '../public/exploration.js';

test('each enclosed atlas house has its own complete roof, even where buildings touch', () => {
  for (const env of Object.keys(ENVIRONMENTS)) {
    const sector = loadAtlasSector(env);
    const {blobs} = volumes(sector,0);
    for (const house of sector.buildings.filter(enclosed)) {
      const roof = blobs.find(b => b.id===house.id);
      assert.ok(roof,house.id);
      for (const k of ['x','y','w','h']) assert.equal(roof[k],house[k],house.id);
      assert.ok(!roof.hs.includes('0'),house.id);
    }
  }
});

test('the eastern entrance of the pilgrim camp only opens for its occupant', () => {
  const {buildings} = loadAtlasSector('cz_oraculo');
  const camp = buildings.find(b=>b.name==='Acampamento dos Peregrinos');
  assert.equal(interiorAt(buildings,25.5,34.5),undefined);
  assert.equal(interiorAt(buildings,24,34.5),undefined);
  assert.equal(interiorAt(buildings,23.5,34.5),camp);
});

test('older saves recover missing roof data without changing the saved layout', () => {
  const s = loadAtlasSector('cz_oraculo');
  const original = volumes(s,0);
  s.buildings = [];
  assert.deepEqual(volumes(s,0),original);
  assert.deepEqual(s.buildings,[]);
});
