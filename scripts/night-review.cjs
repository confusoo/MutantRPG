// Screenshots and a walk video of the Ark at night with dynamic sight, desktop and phone.
// Run: node scripts/night-review.cjs . review/night   (pass another checkout to compare)
const { spawn } = require('node:child_process');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const repo = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]), PORT = process.argv[4] || '4120';
const { io } = require(path.join(repo, 'node_modules/socket.io-client'));
const URL = 'http://localhost:' + PORT;
const emit = (s, ev, d) => new Promise((r) => s.emit(ev, d, r));
const wait = (ms) => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(out, { recursive: true });
const SPOTS = { arena: [63, 47], fire: [18, 47], path: [40, 36], tents: [30, 26] };
(async () => {
  const server = spawn(process.execPath, ['server.js'], { cwd: repo, env: { ...process.env, APP_USER: '', PORT, DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'lt-')) } });
  server.stderr.on('data', d => process.stderr.write(d));
  await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
  const gm = io(URL);
  let last; gm.on('state', s => last = s);
  const room = await emit(gm, 'room:create', { name: 'GM' });
  await emit(gm, 'room:join', room);
  await emit(gm, 'atlas:open', { env: 'arca', open: true });
  await emit(gm, 'map:settings', { dynamicLight: true, arkNight: true, lightRadius: Number(process.env.RADIUS || 6) });
  process.on('exit', () => server.kill());
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const problems = [];
  const join = async (vp, name, mobile, video) => {
    const ctx = await browser.newContext({ viewport: vp, ...(mobile ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: mobile ? 2 : 1, ...(video && !process.env.NOVIDEO ? { recordVideo: { dir: out + '/video', size: vp } } : {}) });
    const pg = await ctx.newPage();
    pg.on('pageerror', e => problems.push(name + ' ' + e.message));
    pg.on('console', m => m.type() === 'error' && problems.push(name + ' console ' + m.text()));
    // Avoid depending on the availability of remote web fonts.
    await pg.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
    await pg.goto(URL);
    try { await pg.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {}
    await pg.fill('#j-name', name);
    await pg.fill('#j-code', room.code);
    await pg.click('#j-join');
    await pg.waitForTimeout(1500);
    try { await pg.getByText('Continuar depois').click({ timeout: 3000 }); } catch {}
    // Exercise the real Canvas resampler, including the inside corner of
    // a 2x2 shadow. The raw alpha array alone cannot detect interpolation.
    const minima = await pg.evaluate(async () => {
      const { MapView } = await import('/map.js');
      const revealed = {};
      for (let x=5;x<11;x++) for (let y=5;y<11;y++)
        if (!(x>=8 && x<10 && y>=8 && y<10)) revealed[x+','+y]=1;
      const mask = MapView.prototype.sightImage.call({}, {cols:20,rows:20,revealed}, '8,11,20', 3);
      return [16,32,64,96].map(g => {
        const c = document.createElement('canvas');
        c.width = c.height = 8*g;
        const ctx = c.getContext('2d');
        ctx.drawImage(mask.canvas,0,0,c.width,c.height);
        const data = ctx.getImageData(4*g,4*g,2*g,2*g).data;
        let min=255;
        for (let i=3;i<data.length;i+=4) min=Math.min(min,data[i]);
        if (ctx.getImageData(2*g,2*g,1,1).data[3] !== 0) throw Error('visible cell obscured');
        return min;
      });
    });
    assert.deepEqual(minima,[255,255,255,255], 'hidden corner after scaling');
    await pg.waitForTimeout(500);
    return { pg, ctx };
  };
  const pidOf = async (name) => { await emit(gm, 'handout:get', {}); await wait(300); return last.players.find(p => p.name === name).id; };
  const tokOf = (pid) => Object.values(last.tokens).find(t => t.owner === pid);
  const { pg: desk, ctx: dctx } = await join({ width: 1280, height: 800 }, 'Vanja', false, true);
  const pid = await pidOf('Vanja');
  await emit(gm, 'token:add', { owner: pid, label: 'Vanja', x: SPOTS.arena[0], y: SPOTS.arena[1] });
  await wait(300);
  const tid = tokOf(pid).id;
  for (const [name, [x, y]] of Object.entries(SPOTS)) {
    await emit(gm, 'token:move', { id: tid, x, y });
    await desk.waitForTimeout(1800);
    await desk.screenshot({ path: `${out}/desk-${name}.png` });
  }
  // walk with the keyboard: right x6, down x4
  await desk.locator('canvas').first().click({ position: { x: 5, y: 5 } }).catch(() => {});
  const t0 = Date.now(); const frames = [];
  await desk.evaluate(() => { window.__ft = []; let p = performance.now(); const f = (n) => { window.__ft.push(n - p); p = n; if (window.__ft.length < 2000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  for (const k of ['ArrowRight','ArrowRight','ArrowRight','ArrowRight','ArrowRight','ArrowRight','ArrowDown','ArrowDown','ArrowDown','ArrowDown']) {
    await desk.keyboard.down(k); await desk.waitForTimeout(260); await desk.keyboard.up(k); await desk.waitForTimeout(60);
  }
  await desk.waitForTimeout(800);
  const ft = await desk.evaluate(() => window.__ft);
  const sorted = [...ft].sort((a, b) => a - b);
  console.log('frames', ft.length, 'p50', sorted[ft.length >> 1]?.toFixed(1), 'p95', sorted[Math.floor(ft.length * .95)]?.toFixed(1), 'max', sorted.at(-1)?.toFixed(1));
  await desk.screenshot({ path: `${out}/desk-walked.png` });
  await dctx.close();
  // phone
  const { pg: ph } = await join({ width: 390, height: 844 }, 'Hudson', true, false);
  const pid2 = await pidOf('Hudson');
  await emit(gm, 'token:add', { owner: pid2, label: 'Hudson', x: SPOTS.fire[0], y: SPOTS.fire[1] });
  await ph.waitForTimeout(2200);
  for (const [name,[x,y]] of Object.entries(SPOTS)) {
    await emit(gm,'token:move',{id:tokOf(pid2).id,x,y});
    await wait(1400);
    assert.deepEqual([tokOf(pid2).x,tokOf(pid2).y],[x,y]);
    await ph.screenshot({ path: `${out}/phone-${name}.png` });
  }
  const cdp = await ph.context().newCDPSession(ph);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await ph.evaluate(() => { window.__lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(e.duration); }).observe({ type: 'longtask' }); });
  if (process.env.PROF) {
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.start');
    await ph.waitForTimeout(4000);
    const { profile } = await cdp.send('Profiler.stop');
    const self = {}; const dt = profile.timeDeltas; const idx = {}; profile.nodes.forEach(n => idx[n.id] = n);
    profile.samples.forEach((id, i) => { const n = idx[id]; const k = n.callFrame.functionName + ' ' + n.callFrame.url.split('/').pop() + ':' + n.callFrame.lineNumber; self[k] = (self[k] || 0) + (dt[i] || 0) / 1000; });
    console.log(Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => v.toFixed(0) + 'ms ' + k).join('\n'));
  }
  await ph.waitForTimeout(4000);
  const lt = await ph.evaluate(() => window.__lt);
  console.log('phone 4x idle long tasks', lt.length, 'max', Math.max(0, ...lt).toFixed(0));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await emit(gm,'token:move',{id:tokOf(pid2).id,x:18,y:47});
  await wait(1300);
  const stick = await ph.locator('.stick').boundingBox();
  assert.ok(stick, 'joystick visible');
  const x = stick.x + stick.width/2, y = stick.y + stick.height/2;
  const touch = (type,touchPoints) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await ph.evaluate(() => {
    window.ft = [];
    let last = performance.now();
    requestAnimationFrame(function tick(t) {
      ft.push(t-last); last=t;
      if (ft.length < 300) requestAnimationFrame(tick);
    });
  });
  await touch('touchStart',[{x,y}]);
  await touch('touchMove',[{x:x+stick.width*.4,y}]);
  await wait(1500);
  await touch('touchEnd',[]);
  await wait(500);
  assert.ok(tokOf(pid2).x > 18, 'joystick moved the player');
  const timings = await ph.evaluate(() => window.ft.sort((a,b)=>a-b));
  console.log('phone walk p50/p95', ...[.5,.95].map(q => timings[Math.floor(q*timings.length)].toFixed(1)));
  await ph.screenshot({path:out+'/phone-walk.png'});
  await ph.evaluate(async () => {
    const { MapView } = await import('/map.js');
    const original = MapView.prototype.zoomAt;
    MapView.prototype.zoomAt = function (...args) {
      const z = this.cam.z;
      original.apply(this,args);
      if (this.cam.z > z) window.zoomed = true;
    };
  });
  await touch('touchStart',[{x:155,y:350},{x:235,y:350}]);
  await touch('touchMove',[{x:120,y:350},{x:270,y:350}]);
  await touch('touchEnd',[]);
  await wait(450);
  assert.ok(await ph.evaluate(() => window.zoomed), 'pinch increased zoom');
  await ph.screenshot({path:out+'/phone-zoom.png'});
  console.log('problems:', problems.join('\n') || 'none');
  await browser.close(); gm.close(); server.kill();
  assert.deepEqual(problems, []);
})().catch(e => { console.error(e); process.exit(1); });
