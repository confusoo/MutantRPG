// Fixed viewpoints for comparing the Ark across art passes.
module.exports = async function arkReview(page) {
  await page.evaluate(() => document.querySelector('#mv-close')?.click());
  await page.setViewportSize({ width: 1440, height: 920 });
  for (const [name, x, y, zoom] of [
    ['yard', 45, 51, 1.12],
    ['market', 72, 113, 1],
    ['homes', 94, 137, 1],
    ['camp', 64, 51, 0.84],
  ]) {
    await page.evaluate(
      ([x, y, zoom]) => {
        const v = __mv;
        v.zoomAt(v.c.clientWidth / 2, v.c.clientHeight / 2, zoom);
        v.focusCell(x, y);
      },
      [x, y, zoom],
    );
    await page.waitForFunction(() => !__mv.dirty);
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'review/ark-' + name + '.png' });
  }
};
