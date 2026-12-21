// Loading time, frame rate and readability of the Ilha da Mãe-Casco in 3D,
// on a desktop and an emulated phone, at the four camera angles.
//   node scripts/covil-profile.cjs [outdir]
// DEVICE=desktop or DEVICE=phone runs one of them; PART=speed or PART=view
// runs one half. The two halves of a device can run side by side with
// different REVIEW_PORTs, but measure speed with nothing else running.
// HEADED=1 opens a window and uses this computer's GPU. Without a GPU the
// browser draws in software: compare those numbers with each other only.
// Fails when a roof hides its own visitor, fog leaks, a target is lost behind
// scenery, or the fight's own framing leaves someone under the interface.
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium, devices } = require('playwright');
const { io } = require('socket.io-client');

const PORT = process.env.REVIEW_PORT || '4133';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/covil';
const SECONDS = Number(process.env.SECONDS || 4);
const PART = process.env.PART;
const problems = [];

const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
async function call(s, ev, p) {
  const r = await emit(s, ev, p);
  if (r?.error) throw Error(ev + ': ' + r.error);
  return r;
}
const fresh = (s) => new Promise((r) => { s.once('state', r); s.emit('chat', { text: '.' }); });

(async () => {
  mkdirSync(OUT, { recursive: true });
  const server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'covil-profile-')) },
  });
  let browser;
  const sockets = [];
  const report = [];
  try {
    await new Promise((r, fail) => {
      server.stdout.on('data', (d) => String(d).includes('running') && r());
      server.once('exit', (code) => fail(Error('server ' + code)));
    });
    const gm = io(URL), pl = io(URL);
    sockets.push(gm, pl);
    const room = await call(gm, 'room:create', { name: 'Mestre', book: true });
    await call(gm, 'room:join', room);
    const seat = await call(pl, 'room:join', { code: room.code, name: 'Vanja' });
    await call(gm, 'sector:generate', { env: 'cz_saurios', open: true });
    await call(gm, 'map:settings', { fog: false, dynamicLight: false });
    await call(gm, 'item:add', { playerId: seat.playerId, src: 'gear', key: 'scraprifle' });
    const rifle = (await fresh(gm)).sheets[seat.playerId].items.find((i) => i.key === 'scraprifle');
    await call(gm, 'item:equip', { playerId: seat.playerId, itemId: rifle.id, slot: 'main' });
    await call(gm, 'res:set', { playerId: seat.playerId, res: { bullets: 9 } });
    await call(pl, 'token:add', { icon: 'stalker' });
    let st = await fresh(gm);
    const me = st.tokens.find((t) => t.owner === seat.playerId);
    await call(gm, 'mesa', { op: 'npc', kind: 'ghoul', name: 'Alvo', seq: st.table.seq, x: 70, y: 47 });
    st = await fresh(gm);
    const foe = st.tokens.find((t) => t.label === 'Alvo');
    const move = async (t, x, y) => call(gm, 'token:move', { id: t.id, x, y });

    const order = async (op, z = {}) => call(gm, 'mesa', { op, seq: (await fresh(gm)).table.seq, ...z });

    browser = await chromium.launch({ headless: !process.env.HEADED, executablePath: process.env.CHROMIUM || undefined });
    for (const [name, options] of [
      ['desktop', { viewport: { width: 1280, height: 800 } }],
      ['phone', devices['Pixel 7']],
    ].filter(([name]) => !process.env.DEVICE || process.env.DEVICE === name)) {
      await call(gm, 'map:settings', { fog: false, dynamicLight: false });
      await move(me, 70, 54);
      await move(foe, 70, 47);
      const ctx = await browser.newContext(options);
      const page = await ctx.newPage();
      page.setDefaultTimeout(10000);
      page.on('pageerror', (e) => problems.push(`${name} page error: ${e.message}`));
      let bytes = 0;
      page.on('response', (r) => { bytes += Number(r.headers()['content-length'] || 0); });
      await page.addInitScript(([code, seat]) => {
        localStorage.setItem('zt:seats', JSON.stringify({ [code]: seat }));
        // the news window holds the table back until it is dismissed
        const news = setInterval(() => {
          const ok = document.querySelector('dialog.az-news .az-hot');
          if (ok) { ok.click(); clearInterval(news); }
        }, 20);
      }, [room.code, { playerId: seat.playerId, key: seat.key, name: 'Vanja' }]);
      // the clock starts at navigation, with an empty cache
      await page.goto(URL + '/?review&room=' + room.code, { waitUntil: 'commit' });
      await page.waitForFunction(() => {
        const w = window.__mv?.world;
        return w?.land && w.heroes.has('covil-0') && w.heroes.has('covil-hull') && w.heroCount === w.heroes.size;
      }, null, { timeout: 30000, polling: 50 });
      const load = await page.evaluate(async () => {
        await __mv.world.materialsReady;
        __mv.dirty = true;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return performance.now();
      });
      await page.evaluate(() => {
        document.querySelector('[data-lx=go]')?.click();
        document.querySelector('#mv-close')?.click();
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
      });
      const cells = name === 'phone' ? 16 : 24; // squares across the map
      const frame = (x, y, cells) => page.evaluate(([x, y, cells]) => {
        const v = window.__mv;
        v.cam.z = v.c.clientWidth / cells / v.g;
        v.focusCell(x, y);
        v.dirty = true;
      }, [x, y, cells]);
      const settle = () => page.evaluate(async () => {
        const v = window.__mv;
        do {
          v.dirty = true;
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        } while (v.world.tween);
      });

      // ----- frame rate: a full redraw every frame while the camera pans -----
      const speed = {};
      if (PART !== 'view') for (const [where, x, y, cells] of [['close', 70, 50, 24], ['island', 62, 46, 70]]) {
        await frame(x, y, cells);
        await settle();
        speed[where] = await page.evaluate(async (ms) => {
          const v = window.__mv, info = v.world.renderer.info, x0 = v.cam.x, gaps = [];
          info.autoReset = false;
          let last = performance.now();
          const start = last;
          let draws = 0, triangles = 0;
          while (last - start < ms) {
            v.cam.x = x0 + 60 * Math.sin((last - start) / 400);
            v.dirty = true;
            info.reset();
            const now = await new Promise(requestAnimationFrame);
            gaps.push(performance.now() - last);
            last = performance.now();
            draws = Math.max(draws, info.render.calls);
            triangles = Math.max(triangles, info.render.triangles);
          }
          info.autoReset = true;
          v.cam.x = x0;
          gaps.sort((a, b) => a - b);
          return { fps: +(gaps.length / ((last - start) / 1000)).toFixed(1), slowMs: Math.round(gaps[Math.floor(gaps.length * 0.95)]), draws, triangles };
        }, SECONDS * 1000);
      }
      const gpu = await page.evaluate(() => {
        const gl = window.__mv.world.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info');
        return { renderer: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown', quality: window.__mv.world.quality };
      });
      report.push({ device: name, ...gpu, ...(PART === 'view' ? {} : { loadMs: Math.round(load), megabytes: +(bytes / 1e6).toFixed(1) }), ...speed });
      if (PART === 'speed') { await ctx.close(); continue; }

      // ----- readability -----
      // still pictures: no tweens, idle loops or flicker between two shots
      await page.emulateMedia({ reducedMotion: 'reduce' });
      // Pixels that change when one token leaves the picture, as a share of a
      // square on screen: what the players can actually see of it.
      const seen = (id) => page.evaluate((id) => {
        const v = window.__mv, w = v.world, gl = w.renderer.domElement;
        const shot = () => {
          const c = document.createElement('canvas');
          [c.width, c.height] = [gl.width, gl.height];
          const now = performance.now();
          w.render(now);
          const g = c.getContext('2d');
          g.drawImage(gl, 0, 0);
          return g.getImageData(0, 0, c.width, c.height).data;
        };
        const whole = v.state, a = shot();
        const drawn = !!w.shown?.has(id);
        v.state = { ...whole, tokens: whole.tokens.filter((t) => t.id !== id) };
        const b = shot();
        v.state = whole;
        v.dirty = true;
        let n = 0;
        for (let i = 0; i < a.length; i += 4)
          if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 36) n++;
        const u = v.g * v.cam.z * gl.width / v.c.clientWidth;
        // and nothing of the interface sits on top of it
        const t = whole.tokens.find((t) => t.id === id);
        let covered = '';
        if (t) {
          const at = v.tokenAnchor(t, 0.55), p = v.project(at.x, at.y, 0), box = v.c.parentElement.getBoundingClientRect();
          const top = document.elementFromPoint(box.left + p.x, box.top + p.y);
          if (!top) covered = 'off screen';
          else if (top !== v.c && !top.contains(v.c)) covered = top.closest('[id]')?.id || top.className || top.tagName;
        }
        return { drawn, covered, fight: !!whole.table.fight, area: +(n / (u * u)).toFixed(2) };
      }, id);
      const turns = async (scene, center, check) => {
        for (let i = 0; i < 4; i++) {
          await page.evaluate(() => { document.querySelector('#mv-close')?.click(); });
          await center();
          await settle();
          await check(i);
          await page.screenshot({ path: path.join(OUT, `${name}-${scene}-${i}.png`) });
          await page.evaluate(() => window.__mv.world.rotate(1));
        }
      };
      const sees = async (scene, i, who, id, least = 0.15) => {
        const s = await seen(id);
        report.at(-1).visible ??= {};
        (report.at(-1).visible[scene + ' ' + who] ??= [])[i] = s.area;
        // the fight frames itself; elsewhere the camera is ours and panels can move
        if (!s.drawn || (s.fight && s.covered) || s.area < least) problems.push(`${name} ${scene}, angle ${i}: ${who} is lost (${JSON.stringify(s)})`);
      };
      const at = (t, x, y) => page.waitForFunction(([id, x, y]) => window.__mv.state.tokens.some((t) => t.id === id && t.x === x && t.y === y), [t.id, x, y]);
      const roofs = () => page.evaluate(() => Object.fromEntries(window.__mv.world.roofs.map((r) => [r.b.id, r.group.visible])));

      // outside the Matriarch's hut: every roof on, nobody inside gives it away
      await move(me, 57, 56); await move(foe, 60, 62);
      await at(me, 57, 56); await at(foe, 60, 62);
      const hut = () => frame(58, 61, cells);
      await turns('roof-closed', hut, async (i) => {
        const r = await roofs();
        if (Object.values(r).some((on) => !on)) problems.push(`${name} angle ${i}: a roof is open with nobody under it`);
        if ((await seen(foe.id)).drawn) problems.push(`${name} angle ${i}: the hut shows who is inside`);
        await sees('roof-closed', i, 'player', me.id);
      });
      // inside: only that roof goes, and both are in view
      await move(me, 58, 60); await at(me, 58, 60);
      await turns('roof-open', hut, async (i) => {
        const r = await roofs();
        for (const [id, on] of Object.entries(r)) if (on !== (id !== 'cz_saurios-1')) problems.push(`${name} angle ${i}: roof ${id} ${on ? 'closed' : 'open'}`);
        await sees('roof-open', i, 'player', me.id);
        await sees('roof-open', i, 'target', foe.id);
      });
      // targets around the high ground: on deck, below the hull, behind the tower
      for (const [scene, mine, theirs] of [
        ['uphill', [70, 54], [70, 47]],
        ['downhill', [70, 47], [70, 54]],
        ['north-bank', [84, 42], [84, 34]],
        ['tower', [64, 47], [72, 39]],
      ]) {
        await move(me, ...mine); await move(foe, ...theirs);
        await at(me, ...mine); await at(foe, ...theirs);
        // the fight's own view: it is the player's turn, with the target picked
        await order('begin', { ids: [me.id, foe.id], scale: 2 });
        for (let i = 0; i < 3 && (st = await fresh(gm)).table.fight.active !== me.id; i++) await order('next');
        await page.waitForFunction((id) => window.__mv.state.table.fight?.active === id, me.id);
        await page.evaluate(() => { window.__mv.tactics.moving || document.querySelector('#tactics [data-order=target]')?.click(); });
        await page.waitForFunction((id) => window.__mv.tactics.targetId === id, foe.id)
          .catch(() => problems.push(`${name} ${scene}: the target cannot be picked`));
        // reframe with the dock's own button, as a player would after turning
        await turns(scene, () => page.evaluate(() => { document.querySelector('#tactics [data-order=focus]').click(); }), async (i) => {
          await sees(scene, i, 'player', me.id);
          await sees(scene, i, 'target', foe.id);
        });
        await order('end');
        await page.waitForFunction(() => !window.__mv.state.table.fight);
      }
      // night eyes: what is out of sight is neither sent nor drawn
      await move(me, 70, 54); await move(foe, 100, 60);
      await call(gm, 'map:settings', { dynamicLight: true });
      await page.waitForFunction((id) => window.__mv.state.map.dynamicLight && !window.__mv.state.tokens.some((t) => t.id === id), foe.id, { timeout: 5000 })
        .catch(() => problems.push(name + ': the fog lets a far target through'));
      const planks = () => frame(70, 52, cells);
      await turns('fog', planks, async (i) => { await sees('fog', i, 'player', me.id); });
      await move(foe, 71, 50); await at(foe, 71, 50);
      await turns('fog-near', planks, async (i) => { await sees('fog-near', i, 'target', foe.id); });
      await ctx.close();
    }
  } catch (e) {
    problems.push('script: ' + e.stack);
  } finally {
    await browser?.close();
    for (const s of sockets) s.close();
    server.kill();
  }
  writeFileSync(path.join(OUT, ['report', process.env.DEVICE, PART].filter(Boolean).join('-') + '.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 1).replace(/\n {3,}/g, ' '));
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
  else console.log('ok', OUT);
})();
