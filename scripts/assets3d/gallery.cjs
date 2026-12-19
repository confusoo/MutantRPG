// One sheet for each category and bearing. Models keep identical coordinates.
const { mkdirSync } = require('node:fs');
module.exports = async function gallery(page) {
  const { inventory } = await import('./inventory.mjs');
  const { assets, units, vehicles } = inventory();
  mkdirSync('review/zone3d', { recursive: true });
  await page.setViewportSize({ width: 1370, height: 1010 });
  const roles = await page.evaluate(async () => {
    const v = __mv;
    document.querySelector('#mv-close')?.click();
    v.c.parentElement.querySelectorAll(':scope > :not(canvas)').forEach((el) => (el.style.display = 'none'));
    const { rigged } = await import('/world3d/registry.js');
    for (const role of rigged) v.world.rigs.load(role);
    return rigged;
  });
  await page.waitForFunction((ids) => ids.every(id => __mv.world.rigs.sources.get(id)), roles);
  if (process.env.RIGS_3D) {
    for (let start = 0; start < roles.length; start += 13) {
      const ids = roles.slice(start, start + 13);
      await page.evaluate((ids) => {
        const v = __mv;
        const tokens = ids.map((icon, i) => ({
          icon, id: 'rig-' + icon, label: icon, dir: 'down', size: 1,
          x: 1 + (i % 4) * 2, y: 1 + Math.floor(i / 4) * 2,
        }));
        const sector = { id: 'review', env: 'campo', tiles: '='.repeat(81),
          details: [], buildings: [], items: [], floors: [{level: 0}], floor: 0 };
        v.setState({...v.state, sector, tokens, map: {grid: 70, cols: 9, rows: 9, fog: false, revealed: {}}});
        v.fit();
        v.zoomAt(v.c.clientWidth / 2, v.c.clientHeight / 2, 1.13);
      }, ids);
      for (let q = 0; q < 4; q++) {
        await page.waitForFunction((ids) => !__mv.dirty &&
          ids.every(id => __mv.world.rigs.units.get('rig-' + id)?.role === id), ids);
        await page.locator('#mapwrap').screenshot({path: 'review/zone3d/rigs-' + start + '-' + q + '.png'});
        await page.evaluate(() => __mv.world.rotate(1));
      }
      await page.evaluate((ids) => {
        const v = __mv, rigs = v.world.rigs;
        const media = v.reducedMotion;
        try {
          v.reducedMotion = { matches: false };
          for (const id of ids) {
            const t = v.state.tokens.find(t => t.icon === id);
            const {model, bones} = rigs.units.get(t.id);
            model.updateMatrix();
            const root = model.matrix.clone();
            for (const type of ['shoot', 'swing', 'hit', 'block', 'dodge']) {
              rigs.play(t.id, type, 400, 0, 100);
              const start = rigs.actions.get(t.id).start;
              rigs.pose(t, root, 0, start - 50, false);
              const rest = [bones.Arm1.rotation.x, bones.Chest.rotation.z];
              rigs.pose(t, root, 0, start + 200, false);
              const change = Math.hypot(rest[0] - bones.Arm1.rotation.x, rest[1] - bones.Chest.rotation.z);
              if (!(change > .2)) throw Error(id + ' missing ' + type);
              v.reducedMotion.matches = true;
              rigs.pose(t, root, 0, start + 200, false);
              if (bones.Arm1.rotation.x || bones.Chest.rotation.z) throw Error('reduced motion');
              v.reducedMotion.matches = false;
              rigs.actions.delete(t.id);
            }
          }
        } finally {
          v.reducedMotion = media;
          v.dirty = true;
        }
      }, ids);
      console.log('Rig views verified', ids.join(', '));
    }
    return;
  }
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
