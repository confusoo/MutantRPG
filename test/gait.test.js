import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walkingPhase, legPose } from '../public/world3d/gait.js';

test('walking alternates supporting legs and clears the toe during recovery', () => {
  const phase = k => walkingPhase({ k, dx: 0, dy: 1 });
  assert.equal(phase(1), 0);
  assert.equal(phase(.5), Math.PI);
  assert.equal(legPose(phase(.5), 1).knee, 0);
  assert.ok(legPose(phase(.5), -1).knee > .9);
  for (const side of [-1,1]) {
    const a=legPose(phase(.25),side), b=legPose(phase(.75),-side);
    assert.ok(Math.abs(a.thigh-b.thigh)<1e-6);
    assert.ok(Math.abs(a.thigh)>.49);
  }
  assert.ok(walkingPhase({k:.5, dx:1, dy:1}) > phase(.5));
});
