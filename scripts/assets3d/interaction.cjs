const assert = require('node:assert/strict');
module.exports = async function interaction(browser, gm, url) {
  const pl = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const errors = [];
  pl.on('pageerror', (err) => errors.push(err.message));
  pl.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await pl.route(/^https:/, (route) => route.fulfill({ body: '', contentType: 'text/css' }));
  await pl.goto(url);
  await pl
    .locator('dialog.az-news .az-hot')
    .click({ timeout: 3000 })
    .catch(() => {});
  await pl.fill('#j-name', 'Vanja');
  await pl.fill('#j-code', await gm.evaluate(() => __mv.state.code));
  await pl.click('#j-join');
  await pl.waitForFunction(() => window.__mv?.state?.sector);
  await pl.evaluate(() => {
    document.querySelector('[data-lx=go]')?.click();
    document.querySelector('#mode3d').click();
    document.querySelector('#mv-close')?.click();
  });
  await pl.waitForFunction(() => __mv.world?.land);
  await pl.evaluate(() => document.querySelector('[data-turn="-1"]').click());
  await pl.waitForFunction(() => __mv.world?.turn === 3);
  assert.equal(await gm.evaluate(() => __mv.world.turn), 0);
  assert.equal(await pl.evaluate(() => __mv.state.isGM), false);
  console.log('Independent GM and phone views');
  await pl.evaluate(() => {
    const v = __mv;
    const tokens = [
      { id: 'one', owner: v.state.me, x: 64, y: 46, label: 'Vanja', size: 1, icon: 'gearhead' },
      { id: 'two', x: 64, y: 49, label: 'Hidden', size: 1, icon: 'boss' },
    ];
    const revealed = { '64,46': 1, '64,47': 1, '65,46': 1, '65,47': 1 };
    v.setState({
      ...v.state,
      tokens,
      map: { ...v.state.map, dynamicLight: true, fog: true, arkNight: true, revealed },
    });
    v.focusCell(64, 46);
  });
  await pl.waitForFunction(() => __mv.world?.shown?.has('one'));
  for (let i = 0; i < 4; i++) {
    assert.ok(
      await pl.evaluate(() => {
        const v = __mv,
          w = v.world;
        const hidden = v.cellToScreen(64, 49);
        const pointer = v.toWorld({ clientX: hidden.x, clientY: hidden.y });
        return (
          !v.tokenAt(pointer) && !w.shown.has('two') && w.shown.has('one') && w.paint.uniforms.restricted.value
        );
      }),
    );
    await pl.evaluate(() => document.querySelector('[data-turn="1"]').click());
    await pl.waitForFunction(() => !__mv.dirty);
  }
  if (process.env.INPUT_3D) await require('./controls.cjs')(pl);
  await pl.evaluate(() => document.querySelector('#mode3d').click());
  await pl.waitForFunction(() => !__mv.world);
  assert.deepEqual(errors, []);
  console.log('Night, fog, hidden token picking, 2D fallback passed');
  await pl.close();
};
