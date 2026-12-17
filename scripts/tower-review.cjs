// Browser check of the Torre do Presidente, storey by storey: a player walks
// in at the ground floor and climbs the stairs round the corners up to the
// roof, a picture of each floor with its residents walking about.
// Run: node scripts/tower-review.cjs [outdir]   Fails on any page error.
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium, devices } = require('playwright');

const PORT = '4118';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/tower';
const ENV = 'esp_outra_arca';

(async () => {
  mkdirSync(OUT, { recursive: true });
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'tower-review-')) } });
    await new Promise((r, j) => { server.stdout.on('data', (d) => String(d).includes('running') && r()); server.on('exit', () => j(new Error('server did not start'))); });
    browser = await chromium.launch();
    const dismiss = async (page) => { try { await page.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {} };
    const watch = (page, who) => {
      page.on('pageerror', (e) => problems.push(`${who} page error: ${e.message}`));
      page.on('console', (m) => m.type() === 'error' && problems.push(`${who} console: ${m.text()}`));
    };
    const closeCards = async (page) => {
      try { await page.click('#lore-arrive [data-lx="go"]', { timeout: 2500 }); } catch {}
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); document.querySelector('#lore')?.setAttribute('hidden', ''); });
      // the side panel closed, so the map has the screen
      await page.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.id === 'mv-close' && b.offsetParent) b.click(); });
      await page.waitForTimeout(300);
    };
    const gm = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    gm.setDefaultTimeout(8000);
    watch(gm, 'GM');
    await gm.goto(URL);
    await dismiss(gm);
    await gm.fill('#j-name', 'Mestre');
    await gm.click('#j-create');
    await gm.waitForFunction(() => document.querySelectorAll('.atlas-card').length > 0, null, { timeout: 10000 });
    await gm.evaluate((env) => document.querySelector(`.atlas-card[data-env="${env}"]`).click(), ENV);
    await gm.waitForFunction(() => document.querySelector('#sg-current h4'), null, { timeout: 15000 });
    const seat = await gm.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats')))[0]);
    const code = seat[0];
    const { io } = require('socket.io-client');
    const side = io(URL);
    const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
    await emit(side, 'room:join', { code, playerId: seat[1].playerId, key: seat[1].key });
    await emit(side, 'map:settings', { fog: false, dynamicLight: false });

    const join = async (page) => {
      await page.goto(URL);
      await dismiss(page);
      await page.fill('#j-name', 'Vanja');
      await page.fill('#j-code', code);
      await page.click('#j-join');
      await page.waitForSelector('#game:not(.hidden)');
      try { await page.getByText('Continuar depois').click({ timeout: 3000 }); } catch {}
    };
    const pl = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    pl.setDefaultTimeout(8000);
    watch(pl, 'Player');
    await join(pl);
    const pseat = await pl.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats')))[0][1]);
    const me = io(URL);
    await emit(me, 'room:join', { code, playerId: pseat.playerId, key: pseat.key });
    await emit(me, 'token:add', { x: 100, y: 82 });
    await pl.waitForTimeout(1200);
    await closeCards(pl);
    const tokenId = await pl.evaluate(() => window.__mv.state.tokens.find((t) => t.owner === window.__mv.state.me).id);
    // the camera on the token, close enough to read the squares
    const look = async (page, x, y, z = 0.42) => {
      await page.evaluate(([x, y, z]) => {
        const mv = window.__mv, c = mv.c, g = mv.g;
        mv.cam.z = z;
        mv.cam.x = c.clientWidth / 2 - x * g * z;
        mv.cam.y = c.clientHeight / 2 - y * g * z;
        mv.dirty = true;
      }, [x, y, z]);
      await page.waitForTimeout(700);
    };
    const put = async (x, y) => { await emit(side, 'token:move', { id: tokenId, x, y }); await pl.waitForTimeout(1300); };

    // the backpack panel off, so the map has the screen
    await pl.addStyleTag({ content: '#hud{display:none!important}' });
    // ground floor: the token in the hall inside the west door
    await put(90, 62);
    await look(pl, 100, 62, 0.34);
    await pl.screenshot({ path: path.join(OUT, '0-terreo.png') });
    // climb: stairs at the corners, NW -> NE -> SE -> SW
    const climb = async (from, to, want, shot) => {
      await put(from[0], from[1]);
      await emit(me, 'token:move', { id: tokenId, x: to[0], y: to[1], step: true });
      await pl.waitForTimeout(1600);
      const lv = await pl.evaluate(() => { const s = window.__mv.state.sector; return s.floors[s.floor].level; });
      if (lv !== want) problems.push(`stairs at ${to} did not reach level ${want} (level ${lv})`);
      await look(pl, 100, 62, 0.34);
      await pl.waitForTimeout(900);
      await pl.screenshot({ path: path.join(OUT, shot) });
    };
    await climb([88, 51], [88, 50], 1, '1-familias.png');
    await climb([112, 51], [112, 50], 2, '2-meio.png');
    await climb([112, 73], [112, 74], 3, '3-altos.png');
    await climb([88, 73], [88, 74], 4, '4-cobertura.png');
    // a close look at a corner of the families' floor, to see people walking
    await climb([88, 73], [88, 74], 3, '3b-altos-de-novo.png');
    await look(pl, 95, 55, 1.1);
    await pl.screenshot({ path: path.join(OUT, '3c-altos-perto.png') });
    side.close();
    me.close();
  } catch (e) {
    problems.push('step failed: ' + e.message.split('\n')[0]);
  } finally {
    await browser?.close();
    server?.kill();
  }
  if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
  console.log('tower review ok →', OUT);
})();
