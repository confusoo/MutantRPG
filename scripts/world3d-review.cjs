const { spawn } = require('node:child_process');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const port = process.env.REVIEW_PORT || '4143';
  const data = mkdtempSync(tmpdir() + '/zone3d-');
  const server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: port, APP_USER: '', DB_HOST: '', DATA_DIR: data },
  });
  let browser;
  try {
    server.stderr.pipe(process.stderr);
    await new Promise((ok, fail) => {
      server.stdout.on('data', (d) => {
        if (String(d).includes('running')) ok();
      });
      server.on('exit', (code) => fail(Error('server ' + code)));
    });
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
      args: ['--no-proxy-server', '--enable-unsafe-swiftshader', '--no-sandbox'],
    });
    const p = await browser.newPage({ viewport: { width: 1250, height: 840 }, reducedMotion: 'reduce' });
    const errors = [];
    p.on('pageerror', (err) => {
      errors.push(err.message);
      console.log(err.stack);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text());
        console.log(m.text(), m.location());
      }
    });
    await p.route(/^https:/, (route) => route.fulfill({ body: '', contentType: 'text/css' }));
    const url = 'http://127.0.0.1:' + port + '/?review';
    await p.goto(url);
    await p
      .locator('dialog.az-news .az-hot')
      .click({ timeout: 3000 })
      .catch(() => {});
    await p.fill('#j-name', 'Mestre');
    await p.click('#j-create');
    await p.waitForFunction(() => window.__mv?.state);
    await p.evaluate(() => document.querySelector('dialog.az-news .az-hot')?.click());
    console.log(await p.evaluate(() => [__mv.state.sector?.env, __mv.c.clientWidth, __mv.state.map.cols]));
    await p.evaluate(() => document.querySelector('#mode3d').click());
    await p.waitForFunction(() => __mv.world?.land, null, { timeout: 15000 });
    if (process.env.ATLAS_ONLY) {
      await p.selectOption('#quality3d', 'low', { force: true });
      await p.waitForFunction(() => __mv.world?.land && __mv.world.low);
      await require('./assets3d/atlas.cjs')(p);
      assert.deepEqual(errors, []);
      return;
    }
    const env = process.argv[2] || 'arca';
    await p.evaluate((env) => document.querySelector('.atlas-card[data-env="' + env + '"]').click(), env);
    await p.waitForFunction((env) => __mv.state.sector?.env === env, env);
    await p.waitForTimeout(500);
    await p.evaluate(async () => {
      await __mv.world.loading;
      await __mv.world.materialsReady;
      if (!__mv.world.low && __mv.world.paint.uniforms.physicalMap.value.image.width !== 256) throw Error('Missing physical surfaces');
      document.querySelector('[data-lx=go]')?.click();
      __mv.focusCell(...(__mv.state.sector?.env === 'arca' ? [79, 132] : [12, 12]));
    });
    if (env === "esp_estacao" && process.env.STATION_REVIEW) {
      await require("./assets3d/station-review.cjs")(p);
      assert.deepEqual(errors, []);
      return;
    }
    if (process.env.SEATS_3D) await require('./assets3d/interaction.cjs')(browser, p, url);
    await p.waitForTimeout(350);
    await p.evaluate(() => {
      const view = __mv;
      const [x, y] = view.state.sector?.env === 'arca' ? [76, 136] : [9, 12];
      view.state.tokens.push(
        ...['stalker', 'medic', 'enforcer', 'gearhead', 'companion', 'saurguard'].map((icon, i) => ({
          id: 'check-' + i,
          icon,
          label: icon,
          x: x + i,
          y,
          size: 1,
          dir: 'down',
        })),
      );
      view.focusCell(x + 2, y);
      view.zoomAt(view.c.clientWidth / 2, view.c.clientHeight / 2, 2);
    });
    await p.waitForFunction(() => __mv.world?.rigs.units.has('check-0'), null, { timeout: 10000 });
    await p.waitForTimeout(450);
    console.log(
      await p.evaluate(() => [__mv.state.sector?.env, __mv.world.heroes.size, __mv.world.renderer.info.render]),
    );
    if (process.env.WALK_CHECK) await require('./assets3d/walk-check.cjs')(p);
    if (process.env.ARK_REVIEW) {
      await require('./assets3d/ark-review.cjs')(p);
      assert.deepEqual(errors, []);
      return;
    }
    for (let i = 0; i < 4; i++) {
      const metrics = await p.evaluate(() => {
        const v = __mv;
        for (const [x, y] of [
          [0, 0],
          [4, 9],
          [51, 32],
          [85, 131],
        ]) {
          const pt = v.cellToScreen(x, y);
          const cam = v.world.camera;
          const clip = cam.position
            .clone()
            .set(x + 0.5, 0, y + 0.5)
            .project(cam);
          const rect = v.c.getBoundingClientRect();
          if (
            Math.abs(pt.x - rect.left - ((1 + clip.x) * rect.width) / 2) > 0.01 ||
            Math.abs(pt.y - rect.top - ((1 - clip.y) * rect.height) / 2) > 0.01
          )
            throw Error('WebGL projection');
          const w = v.toWorld({ clientX: pt.x, clientY: pt.y });
          if (Math.abs(w.x / v.g - x - 0.5) > 1e-6 || Math.abs(w.y / v.g - y - 0.5) > 1e-6)
            throw Error('projection');
        }
        const token = v.state.tokens.find((t) => t.id === 'check-0');
        const point = v.cellToScreen(token.x, token.y);
        const event = { clientX: point.x, clientY: point.y };
        if (v.tokenAt(v.toWorld(event)) !== token) throw Error('token picking');
        const old = v.toWorld(event),
          local = v.local(event);
        v.zoomAt(local.x, local.y, 1.08);
        const after = v.toWorld(event);
        if (Math.hypot(old.x - after.x, old.y - after.y) > 1e-6) throw Error('zoom drift');
        v.zoomAt(local.x, local.y, 1 / 1.08);
        return v.world.turn;
      });
      assert.equal(metrics, i);
      await p.screenshot({ path: 'review/zone3d-' + i + '.png' });
      await p.evaluate(() => document.querySelector('[data-turn="1"]').click());
      await p.waitForFunction(() => !__mv.dirty);
      await p.waitForTimeout(200);
    }
    await p.evaluate(() => {
      document.querySelector('#mv-close')?.click();
      const v = __mv;
      v.api.moveToken = (id, x, y) => {
        window.drop = { id, x, y };
      };
      v.setTool('move');
    });
    const [start, end] = await p.evaluate(() => {
      const v = __mv,
        t = v.state.tokens.find((t) => t.id === 'check-2');
      return [v.cellToScreen(t.x, t.y), v.cellToScreen(t.x, t.y + 1)];
    });
    await p.mouse.move(start.x, start.y);
    await p.mouse.down();
    await p.mouse.move(end.x, end.y, { steps: 3 });
    await p.mouse.up();
    assert.equal(await p.evaluate(() => window.drop?.id), 'check-2');
    await p.selectOption('#quality3d', 'low', { force: true });
    await p.waitForFunction(() => __mv.world?.land && __mv.world.low);
    await p.evaluate(() => document.querySelector('#quality3d').blur());
    await p.setViewportSize({ width: 390, height: 810 });
    await p.evaluate(() => __mv.focusCell(...(__mv.state.sector?.env === 'arca' ? [78, 136] : [11, 12])));
    await p.waitForTimeout(400);
    await p.screenshot({ path: 'review/zone3d-mobile.png' });
    console.log('Camera, picking, zoom, drag and detail setting passed');
    assert.equal(await p.evaluate(() => __mv.world.turn), 0);
    if (process.env.GALLERY_3D || process.env.RIGS_3D) await require('./assets3d/gallery.cjs')(p);
    if (process.env.ATLAS_3D) await require('./assets3d/atlas.cjs')(p);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
