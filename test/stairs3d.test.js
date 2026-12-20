import test from 'node:test';
import assert from 'node:assert/strict';
import { stairPose } from '../public/world3d/stairs.js';

test('3D stairs climb in both directions, release the ladder and stop on movement', () => {
  const token = {id:'player', x:3, y:7};
  for (const up of [true,false]) {
    const motion = {...token, up, start:100};
    const first = stairPose(motion,token,100), last = stairPose(motion,token,1149);
    assert.equal(first.lift < 0, up);
    assert.ok(Math.abs(last.lift)<.001 && last.grip<.01);
    assert.equal(stairPose(motion,token,1150), null);
    assert.equal(stairPose(motion,{...token,x:4},300), null);
    assert.equal(stairPose(motion,{...token,id:'other'},300), null);
  }
});
