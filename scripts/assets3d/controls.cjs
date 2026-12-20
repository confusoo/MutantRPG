const assert = require('node:assert/strict');

// A controlled, open floor keeps the test independent of campaign walls.
// Capture the request at the API boundary, never send a synthetic walk to a room.
module.exports = async function controls(page) {
  await page.evaluate(() => {
    const v = __mv;
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    const token = { id: 'pilot', x: 10, y: 10, dir: 'down', size: 1, owner: v.state.me, icon: 'gearhead' };
    v.setState({
      ...v.state,
      sector: null,
      tokens: [token],
      table: {},
      map: { cols: 21, rows: 21, grid: 70, fog: false, revealed: {} },
    });
    v.api.walk = async (step) => {
      window.steps.push(step);
      return {};
    };
    v.focusCell(10, 10);
    document.activeElement?.blur();
    if (v.world.turn) v.world.rotate(-v.world.turn);
  });
  const session = await page.context().newCDPSession(page);
  await page.waitForSelector('.stick:visible');
  const keys = ['w', 'd', 's', 'a'],
    arrows = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
  for (let turn = 0; turn < 4; turn++) {
    for (let i = 0; i < 4; i++) {
      const expected = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ][i];
      for (const key of [keys[i], arrows[i], null]) {
        await page.evaluate(() => {
          const v = __mv;
          Object.assign(v.walker.token(), { x: 10, y: 10 });
          v.walker.next = 0;
          window.steps = [];
        });
        if (key) await page.keyboard.down(key);
        else {
          const b = await page.locator('.stick').boundingBox();
          const point = {
            x: b.x + b.width * (0.5 + 0.26 * expected[0]),
            y: b.y + b.height * (0.5 + 0.26 * expected[1]),
          };
          await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        }
        await page
          .waitForFunction(() => window.steps.length > 0, null, { timeout: 4000 })
          .catch(async (e) => {
            console.log(
              { turn, key, i },
              await page.evaluate(() => {
                const w = __mv.walker,
                  b = w.stickEl.getBoundingClientRect();
                return [
                  w.dir,
                  w.stuck,
                  w.visible(),
                  w.token(),
                  __mv.drag?.type,
                  document.activeElement?.className,
                  document.querySelector('dialog[open]')?.className,
                  document
                    .elementFromPoint(b.x + b.width * 0.5, b.y + b.height * 0.25)
                    ?.outerHTML.slice(0, 200),
                ];
              }),
            );
            throw e;
          });
        if (key) await page.keyboard.up(key);
        else await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        const result = await page.evaluate(() => {
          const v = __mv,
            step = window.steps[0];
          const p = v.world.axes.project(step.x - 10, step.y - 10);
          return [Math.round(p.x) || 0, Math.round(p.y) || 0, v.walker.dir];
        });
        assert.deepEqual(result, [...expected, null], JSON.stringify({ turn, key, i, result }));
      }
    }
    await page.keyboard.press('e');
    await page.waitForFunction((t) => __mv.world.turn === t, (turn + 1) % 4);
  }
  await page.keyboard.press('q');
  assert.equal(await page.evaluate(() => __mv.world.turn), 3);
  console.log('Keyboard, arrows, touch and release at four bearings passed');
};
