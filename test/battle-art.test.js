import { existsSync } from 'node:fs';
import { relics } from '../public/relics.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { GEAR, ARTIFACTS, RECIPES } from '../items.js';
import { combatIcon, weaponArt } from '../public/field-art.js';
import { atmosphere, debris, muzzleLight } from '../public/battle-light.js';

test('each combat weapon and command has a distinct illustration', () => {
  const keys = new Set([...GEAR,...ARTIFACTS,...relics,...RECIPES.map(r=>({...r.item,key:r.key}))]
    .filter(i=>['shoot','fight'].includes(i.skill)).map(i=>i.key));
  const images = [...keys].map(key=>{
    const markup=weaponArt(key);
    const src = markup.match(/src="([^"]+)"/)?.[1];
    assert.ok(src && existsSync(new URL('../public'+src,import.meta.url)),key);
    return markup;
  });
  assert.equal(new Set(images).size,keys.size);
  assert.equal(weaponArt('unknown'),'');
  const actions='move guard target aim ready stand cover fight shoot more next focus cancel mutate'.split(' ');
  assert.ok(existsSync(new URL('../public/art/orders.webp', import.meta.url)));
  assert.ok(actions.every(combatIcon));
  assert.equal(new Set(actions.map(combatIcon)).size,actions.length);
});

function trace(draw) {
  const calls=[];
  const ctx=new Proxy({}, {get:(_,name)=>(...args)=>{
    calls.push([name,...args]);
    return {addColorStop(){}};
  }});
  draw(ctx);
  assert.equal(calls.filter(([n])=>n==='save').length,calls.filter(([n])=>n==='restore').length);
  assert.ok(calls.flat().every(n=>typeof n!=='number'||Number.isFinite(n)));
  return calls;
}

test('motion settings freeze ambient particles and hidden combatants cast no light',()=>{
  const actor={id:'a',owner:'me',x:2,y:2,size:1};
  const view={state:{me:'me',table:{fight:{active:'a'}},tokens:[actor]},
    c:{width:720,height:480,clientWidth:360,clientHeight:240},cam:{x:0,y:0,z:1},
    glidePos:()=>null,g:60,reducedMotion:{matches:true}};
  const frame=t=>trace(ctx=>atmosphere(ctx,view,t));
  assert.deepEqual(frame(1),frame(1000));
  actor.hidden=true;
  assert.equal(frame(1).filter(([n])=>n==='createRadialGradient').length,1);
  view.reducedMotion.matches=false;
  assert.notDeepEqual(frame(1),frame(1000));
  view.state.table.fight=null;
  assert.deepEqual(frame(1),[]);
});

test('impacts distinguish damage, blocks and misses and keep canvas state balanced',()=>{
  const p={x:3,y:9,s:1};
  for (const k of [0,.5,1]) {
    const burst=kind=>trace(ctx=>debris(ctx,p,.8,.6,k,kind));
    assert.notDeepEqual(burst('metal'),burst('wound'));
    assert.notDeepEqual(burst('dust'),burst('wound'));
    trace(ctx=>muzzleLight(ctx,p,.8,.6,k));
  }
});
