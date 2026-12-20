const assert = require('node:assert/strict');

module.exports = async function stationReview(page) {
  await page.evaluate(() => document.querySelector('#mv-close')?.click());
  await page.setViewportSize({ width: 1560, height: 980 });
  for (const [name, x, y, scale] of [
    ['stack', 139, 39, 26],
    ['control', 109, 45, 32],
    ['filters', 146, 95, 31],
    ['tanks', 104, 93, 24],
    ['island', 122, 67, 10],
  ]) {
    await page.evaluate(
      ([x, y, scale]) => {
        const v = __mv;
        v.cutaway = false;
        v.state.map.fog = false;
        v.focusCell(x, y);
        v.zoomAt(v.c.clientWidth / 2, v.c.clientHeight / 2, scale / (v.g * v.cam.z));
      },
      [x, y, scale],
    );
    await page.waitForFunction(() => !__mv.dirty);
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'review/station-' + name + '.png' });
  }
  assert.equal(await page.evaluate(() => __mv.world.roofs.length), 6);
  assert.ok(await page.evaluate(() => __mv.world.paint.uniforms.arkActive.value));
  await page.evaluate(() => document.querySelector('#cutaway3d').click());
  await page.waitForFunction(() => __mv.world.roofs.every((r) => !r.group.visible));
  await page.selectOption('#quality3d', 'low', { force: true });
  await page.waitForFunction(() => __mv.world?.low && __mv.world.paint.uniforms.arkActive.value);
  await page.evaluate(() => document.querySelector('#cutaway3d').click());
  await page.waitForFunction(
    () => __mv.world.roofs.length === 6 && __mv.world.roofs.every((r) => r.group.visible),
  );
};
