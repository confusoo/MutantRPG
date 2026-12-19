// Exercise installed templates without writing campaign or room state.
const { readdirSync, readFileSync, mkdirSync } = require('node:fs');
module.exports = async function atlas(page) {
  const { volumes } = await import('../../sectors.js');
  const dest = 'review/zone3d';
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
  let count = 0;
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
          v.setState({ ...v.state, map: { cols, rows, grid: 70, fog: false, revealed: {} }, sector });
          v.fit();
          const gl = v.world.renderer.getContext();
          const output = [];
          for (let q = 0; q < 4; q++) {
            await new Promise((resolve) => requestAnimationFrame(resolve));
            if (!v.world || !v.world.land) throw Error('World unavailable');
            const info = v.world.renderer.info.render;
            if (gl.getError() || info.triangles < 2) throw Error('Rendering failed');
            output.push([info.calls, info.triangles]);
            v.world.rotate(1);
          }
          await new Promise((resolve) => requestAnimationFrame(resolve));
          return output;
        },
        { sector, cols, rows },
      );
      await page.locator('#mapwrap').screenshot({ path: dest + '/' + id + '-' + f.level + '.jpg', quality: 76 });
      console.log(++count, id, f.level, Math.max(...stats.map((s) => s[1])));
    }
  }
};
