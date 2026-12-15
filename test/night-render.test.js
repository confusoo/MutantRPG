import test from 'node:test';
import assert from 'node:assert/strict';
import { gridAlpha, lightRuns, farLights } from '../public/night.js';
import { softSight, guardedAlpha } from '../public/soft-light.js';
import { effective, lineOfSight } from '../sector-rules.js';

test('night light reaches the near face of a wall and follows GM changes', () => {
  const source = { x: 1.5, y: 1.12, radius: 5 };
  function row(walls) {
    const tiles = effective('.....'+'..#..'+'.....', 5, walls);
    const runs = lightRuns(source,5,3,(...args) => lineOfSight(tiles,5,3,...args));
    return runs.filter(([,y]) => y === 1);
  }
  assert.deepEqual(row({}), [[0,1,3]]);
  assert.deepEqual(row({'2,1':'p'}), [[0,1,5]]);
  assert.deepEqual(row({'2,1':'p','3,1':'b'}), [[0,1,4]]);
});

test('night grid prioritises editing, movement, combat and exploration', () => {
  assert.deepEqual([gridAlpha(true,true,true),gridAlpha(false,true,true),
    gridAlpha(false,false,true),gridAlpha(false,false,false)], [.2,.15,.1,.035]);
});

test('a visible fire receives no second glow, concealed fire remains a beacon', () => {
  let draws = 0;
  const ctx = { save(){}, restore(){}, createRadialGradient(){return {addColorStop(){}};}, fillRect(){draws++;} };
  const lights = [{kind:'fire',x:3.5,y:2.65,phase:0}];
  const view = {left:0,top:0,right:10,bottom:10};
  farLights(ctx,lights,1,0,view,{'3,2':1});
  assert.equal(draws,0);
  farLights(ctx,lights,1,0,view,{});
  assert.equal(draws,2);
});

test('smoothing guard protects every edge, including diagonal and map-border joins', () => {
  for (const blur of [2,3]) {
    const revealed = {'0,0':1,'0,1':1,'1,0':1,'2,2':1};
    const mask = softSight(3,3,revealed,8,blur);
    const pixels = guardedAlpha(mask);
    for (let y=7;y<=16;y++) for (let x=7;x<=16;x++)
      assert.equal(pixels[y*mask.w+x],255);
    assert.equal(pixels[3*mask.w+3],mask.alpha[3*mask.w+3]);
    assert.equal(pixels[15],255);
  }
});
