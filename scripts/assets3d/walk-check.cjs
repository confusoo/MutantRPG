const assert = require('node:assert/strict');

// Check the rendered skeleton, including when secondary motion is reduced.
module.exports = async function walkCheck(page) {
  const poses = await page.evaluate(() => {
    const v = __mv, t = v.state.tokens.find(t => t.id === 'check-0');
    const start = performance.now();
    const saved = {...t};
    v.glideFrom(t.id,t.x,t.y,start,250);
    t.x++;
    const frames = [.25,.5,.75,1].map(k => {
      v.world.render(start+k*250);
      const { bones } = v.world.rigs.units.get(t.id);
      const a = bones.Boot1, b = bones['Boot-1'];
      return [a.matrixWorld.elements[12]-b.matrixWorld.elements[12], b.rotation.x];
    });
    Object.assign(t,saved);
    v.glides.delete(t.id);
    v.dirty=true;
    return frames;
  });
  assert.ok(poses[0][0] > .16 && poses[2][0] < -.16, JSON.stringify(poses));
  assert.ok(poses[1][1] > .9 && poses[3][1] === 0);
};
