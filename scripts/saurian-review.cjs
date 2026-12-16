// Browser check of the Saurians: their tokens on a real map (idle loop running),
// a spear thrust, a thrown javelin, the Couraçado's tail whip and the
// Matriarch's roar and slam. Run: node scripts/saurian-review.cjs [outdir]
// (VIDEO=1 also records a webm). Fails on any page error.
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync, readdirSync, renameSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const PORT = '4117';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/saurian';

(async () => {
  mkdirSync(OUT, { recursive: true });
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'saur-review-')) } });
    await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
    browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: process.env.VIDEO ? 1 : 2, ...(process.env.VIDEO ? { recordVideo: { dir: OUT, size: { width: 1280, height: 800 } } } : {}) });
    const gm = await ctx.newPage();
    gm.setDefaultTimeout(8000);
    gm.on('pageerror', (e) => problems.push('page error: ' + e.message));
    gm.on('console', (m) => m.type() === 'error' && problems.push('console: ' + m.text()));
    await gm.goto(URL);
    try { await gm.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {}
    await gm.fill('#j-name', 'Mestre');
    await gm.click('#j-create');
    await gm.waitForFunction(() => document.querySelectorAll('.atlas-card').length > 0, null, { timeout: 10000 });
    await gm.evaluate(() => document.querySelector('.atlas-card[data-env="deserto"]').click());
    await gm.waitForFunction(() => document.querySelector('#sg-current h4'), null, { timeout: 15000 });
    const seat = await gm.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats')))[0]);
    const { io } = require('socket.io-client');
    const side = io(URL);
    const emit = (ev, p) => new Promise((r) => side.emit(ev, p, r));
    await emit('room:join', { code: seat[0], playerId: seat[1].playerId, key: seat[1].key });
    await emit('map:settings', { fog: false, dynamicLight: false });
    const st = await new Promise((r) => { side.once('state', r); emit('chat', { text: 'sáurios' }); });
    const cx = Math.floor(st.map.cols / 2) - 6, cy = Math.floor(st.map.rows / 2) - 2;
    const cast = [
      ['saurscout', 0, 2], ['saurguard', 1, 2], ['saurhatch', 2, 2], ['saurelder', 3, 2], ['saurshaman', 4, 2], ['saurkid', 5, 2], ['saureggs', 6, 2],
      ['saurbrute', 0, -1, 2], ['saurmatriarch', 3, -2, 3], ['stalker', 9, 1], ['enforcer', 9, -1],
    ];
    for (const [icon, dx, dy, size] of cast) await emit('token:add', { icon, x: cx + dx, y: cy + dy, size: size || 1, label: '' });
    await gm.click('#mv-close').catch(() => {});
    await gm.evaluate(([x, y]) => { window.__mv.focusCell(x, y); }, [cx + 5, cy + 1]);
    await gm.evaluate(() => { const v = window.__mv; v.cam.z = 1.6 * (v.cam.z || 1); v.dirty = true; });
    await gm.evaluate(([x, y]) => window.__mv.focusCell(x, y), [cx + 5, cy + 1]);
    await gm.waitForTimeout(1200);
    await gm.screenshot({ path: OUT + '/01-sauros-no-mapa.png' });
    // frames really change while nobody does anything
    const a = await gm.evaluate(() => window.__mv.saurSig);
    await gm.waitForTimeout(1700);
    const b = await gm.evaluate(() => window.__mv.saurSig);
    if (!a || a === b) problems.push('idle loop did not change frames: ' + a + ' / ' + b);
    // attacks, played by the same fx the server's results drive
    const ids = await gm.evaluate(() => Object.fromEntries(window.__mv.state.tokens.map((t) => [t.icon, t.id])));
    const play = async (from, to, kind, hit, damage, shot) => {
      await gm.evaluate(([last]) => window.__mv.fx.attack(last, window.__mv.state), [{ id: 'r' + Math.random(), from: ids[from], to: ids[to], kind, hit, damage }]);
      await gm.waitForTimeout(shot ? 300 : 1400);
      if (shot) { await gm.screenshot({ path: OUT + '/' + shot }); await gm.waitForTimeout(1100); }
    };
    await play('saurguard', 'stalker', 'fight', true, 1, '02-estocada.png');
    await play('saurscout', 'enforcer', 'shoot', true, 1, '03-azagaia.png');
    await play('saurbrute', 'enforcer', 'fight', true, 2, '04-cauda.png');
    await play('stalker', 'saurkid', 'fight', true, 1, '05-escamas.png');
    await gm.evaluate(([last]) => window.__mv.fx.attack(last, window.__mv.state), [{ id: 'm1', from: ids.saurmatriarch, to: ids.enforcer, kind: 'fight', hit: true, damage: 3 }]);
    await gm.waitForTimeout(420);
    await gm.screenshot({ path: OUT + '/06-rugido-ancora.png' });
    await gm.waitForTimeout(1500);
    await gm.evaluate(async ([id]) => { const m = await import('/saurian-fx.js'); m.saurianEnter(window.__mv, id); }, [ids.saurshaman]);
    await gm.waitForTimeout(2500);
    side.close();
    await ctx.close();
    if (process.env.VIDEO) for (const f of readdirSync(OUT)) if (f.endsWith('.webm') && !f.startsWith('sauros')) renameSync(path.join(OUT, f), path.join(OUT, 'sauros.webm'));
  } catch (e) {
    problems.push('step failed: ' + e.message);
  } finally {
    await browser?.close();
    server?.kill();
  }
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('ok', OUT);
})();
