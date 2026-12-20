// Exercise installed templates without writing campaign or room state.
const { readdirSync, readFileSync, mkdirSync } = require('node:fs');
module.exports = async function atlas(page) {
  const { volumes } = await import('../../sectors.js');
  const dest = process.env.ATLAS_OUT || 'review/zone3d';
  mkdirSync(dest, { recursive: true });
  await page.setViewportSize({ width: 820, height: 620 });
  await page.evaluate(() => {
    document.querySelector('#mv-close')?.click();
    const v = __mv;
    v.c.parentElement.querySelectorAll(':scope > :not(canvas)').forEach((el) => (el.style.display = 'none'));
    v.state = { ...v.state, tokens: [], isGM: true };
    v.fitted = true;
    v.world.low = true;
  });
  let count = 0,
    cutaways = 0;
  const results = [];
  for (const name of readdirSync('maps').filter((f) => f.endsWith('.json'))) {
    if (process.env.ATLAS_FILTER && !new RegExp(process.env.ATLAS_FILTER).test(name)) continue;
    const map = JSON.parse(readFileSync('maps/' + name));
    for (const [floor, f] of map.floors.entries()) {
      const id = name.slice(0, -5);
      const sector = {
        ...f,
        id,
        env: map.env,
        anim: map.anim,
        templateId: map.templateId,
        camp: id === 'arca' && f.level === 0,
        volumes: f.level >= 0 ? volumes(map, f.level) : null,
        floor,
        floors: map.floors.map(({ level }) => ({ level })),
        details: f.details || [],
        items: f.items || [],
      };
      const { cols, rows } = map;
      const stats = await page.evaluate(
        async ({ sector, cols, rows }) => {
          const v = __mv;
          const start = performance.now();
          v.setState({ ...v.state, map: { cols, rows, grid: 70, fog: false, revealed: {} }, sector });
          v.fit();
          const gl = v.world.renderer.getContext();
          const output = [],
            angles = new Set();
          const seen = new Set();
          const frames = [];
          // Exercise the real GM button while no token is present.
          const button = document.querySelector('#cutaway3d');
          if (v.cutaway) button.click();
          for (let q = 0; q < 4; q++) {
            await new Promise((resolve) => requestAnimationFrame(resolve));
            if (!v.world || !v.world.land) throw Error('World unavailable');
            const world = v.world;
            if (world.tween || world.prev.sector !== sector) throw Error('Stale camera or sector');
            const info = world.renderer.info.render;
            if (seen.has(info.frame)) throw Error('No new frame');
            seen.add(info.frame);
            angles.add(world.angle);
            frames.push(Math.round(performance.now() - start));
            if (gl.isContextLost()) throw Error('WebGL context lost');
            if (world.spotBoxes.length < v.spots.length) throw Error('Missing interaction volume');
            if (gl.getError() || info.triangles < 2) throw Error('Rendering failed');
            output.push([info.calls, info.triangles]);
            v.world.rotate(1);
          }
          await new Promise((resolve) => requestAnimationFrame(resolve));
          if (angles.size !== 4) throw Error('Not all camera angles rendered');
          const roofs = v.world.roofs;
          if (roofs.length) {
            if (v.world.roofs.some((r) => !r.group.visible)) throw Error('Missing roof');
            button.click();
            await new Promise((resolve) => requestAnimationFrame(resolve));
            if (v.world.roofs.some((r) => r.group.visible))
              throw Error('Cutaway failed on ' + sector.id + ' level ' + sector.level);
            button.click();
            await new Promise((resolve) => requestAnimationFrame(resolve));
            if (v.world.roofs.some((r) => !r.group.visible)) throw Error('Roof restoration failed');
          }
          return { output, frames, roofs: roofs.length, memory: { ...v.world.renderer.info.memory } };
        },
        { sector, cols, rows },
      );
      await page
        .locator('#mapwrap')
        .screenshot({ path: dest + '/' + id + '-' + f.level + '.jpg', quality: 76 });
      results.push({ id, level: f.level, ...stats });
      cutaways += stats.roofs;
      console.log(++count, id, f.level, Math.max(...stats.output.map((s) => s[1])));
    }
  }
  require('node:fs').writeFileSync(dest + '/stats.json', JSON.stringify(results, null, 2));
  console.log(count * 4, 'camera views and', cutaways, 'roof groups passed');
};
