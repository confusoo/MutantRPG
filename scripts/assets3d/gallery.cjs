// One sheet for each category and bearing. Models keep identical coordinates.
const { mkdirSync } = require('node:fs');
module.exports = async function gallery(page) {
  const { inventory } = await import('./inventory.mjs');
  const { assets, units, vehicles } = inventory();
  mkdirSync('review/zone3d', { recursive: true });
  await page.setViewportSize({ width: 1370, height: 1010 });
  await page.evaluate(async () => {
    const v = __mv;
    document.querySelector('#mv-close')?.click();
    v.c.parentElement.querySelectorAll(':scope > :not(canvas)').forEach((el) => (el.style.display = 'none'));
    const { rigged } = await import('/world3d/registry.js');
    for (const role of rigged) v.world.rigs.load(role);
  });
  await page.waitForFunction(() => [...__mv.world.rigs.sources.values()].filter(Boolean).length === 11);
  for (const [category, rows] of Object.entries({ props: assets, tokens: units, vehicles })) {
    for (let start = 0; start < rows.length; start += 36) {
      await page.evaluate(
        ({ category, rows }) => {
          const v = __mv,
            cols = 24,
            grid = 70;
          const tokens = [],
            details = [];
          for (const [i, row] of rows.entries()) {
            const x = (i % 6) * 3 + 3,
              y = Math.floor(i / 6) * 3 + 3;
            if (category === 'props') details.push({ type: row.id, x, y, w: 1, h: 1, v: i % 5 });
            else
              tokens.push({
                id: 'model' + i,
                icon: row.id,
                x,
                y,
                dir: 'down',
                size: 1,
                label: row.id,
                veh: category === 'vehicles' ? { kind: row.id, bonus: 1 } : null,
              });
          }
          const sector = {
            id: 'review',
            env: 'campo',
            details,
            tiles: '='.repeat(cols * cols),
            items: [],
            labels: details.map((d) => ({ text: d.type, x: d.x + 0.5, y: d.y + 0.5 })),
            buildings: [],
            floors: [{ level: 0 }],
            floor: 0,
          };
          v.setState({ ...v.state, sector, tokens, map: { grid, cols, rows: cols, fog: false, revealed: {} } });
          v.fit();
          v.zoomAt(v.c.clientWidth / 2, v.c.clientHeight / 2, 1.3);
        },
        { category, rows: rows.slice(start, start + 36) },
      );
      for (let q = 0; q < 4; q++) {
        await page.waitForFunction(() => !!__mv.world && !__mv.dirty);
        await page
          .locator('#mapwrap')
          .screenshot({ path: 'review/zone3d/' + category + '-' + start + '-' + q + '.jpg', quality: 88 });
        await page.evaluate(() => __mv.world.rotate(1));
      }
      console.log('Gallery', category, start);
    }
  }
};
