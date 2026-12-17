// Browser check of the buildings in perspective and the stairs: a player walks
// in front of the Torre do Presidente, behind it (it goes see-through), inside
// it (only the floor plan), then up the stairs alone (the GM stays below).
// Run: node scripts/perspective-review.cjs [outdir]   Fails on any page error.
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium, devices } = require('playwright');

const PORT = '4117';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/perspective';
const ENV = 'esp_outra_arca';

(async () => {
  mkdirSync(OUT, { recursive: true });
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'persp-review-')) } });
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

    await put(100, 82);
    await look(pl, 100, 66);
    await pl.screenshot({ path: path.join(OUT, '1-na-frente-da-torre.png') });
    await put(100, 41);
    await look(pl, 100, 50);
    await pl.screenshot({ path: path.join(OUT, '2-atras-da-torre.png') });
    // a one-storey house (Posto das vigias): in front, and right behind it
    await put(66, 43);
    await look(pl, 66, 37, 0.6);
    await pl.screenshot({ path: path.join(OUT, '2b-casa-na-frente.png') });
    await put(66, 33);
    await look(pl, 66, 37, 0.6);
    await pl.screenshot({ path: path.join(OUT, '2c-atras-da-casa.png') });
    await put(95, 70);
    await look(pl, 100, 62);
    await pl.screenshot({ path: path.join(OUT, '3-dentro-da-torre.png') });
    // the stairs up are at (88,50): the token climbs by itself
    await put(88, 51);
    await emit(me, 'token:move', { id: tokenId, x: 88, y: 50, step: true });
    await pl.waitForTimeout(1600);
    const lv = await pl.evaluate(() => { const s = window.__mv.state.sector; return s.floors[s.floor].level; });
    if (lv !== 1) problems.push('the stairs did not take the player up (level ' + lv + ')');
    await look(pl, 100, 60);
    await pl.screenshot({ path: path.join(OUT, '4-subiu-a-escada.png') });
    const gmLv = await gm.evaluate(() => { const s = window.__mv.state.sector; return s.floors[s.floor].level; });
    if (gmLv !== 0) problems.push('the GM moved floor too');
    // the GM: the town zoomed out, the dot on the floor button tells who is upstairs
    await closeCards(gm);
    await look(gm, 98, 62, 0.22);
    await gm.screenshot({ path: path.join(OUT, '5-mestre-cidade.png') });
    // back down, then the phone
    await emit(me, 'token:move', { id: tokenId, x: 88, y: 51, step: true });
    await pl.waitForTimeout(600);
    await emit(me, 'token:move', { id: tokenId, x: 88, y: 50, step: true });
    await pl.waitForTimeout(1200);
    const back = await pl.evaluate(() => { const s = window.__mv.state.sector; return s.floors[s.floor].level; });
    if (back !== 0) problems.push('the stairs did not bring the player down (level ' + back + ')');

    const phone = await browser.newPage({ ...devices['iPhone 13'] });
    watch(phone, 'Phone');
    await phone.goto(URL);
    await phone.evaluate(([c, s]) => localStorage.setItem('zt:seats', JSON.stringify({ [c]: s })), [code, pseat]);
    await phone.goto(URL + '/?room=' + code);
    await dismiss(phone);
    try { await phone.click('#j-join', { timeout: 2000 }); } catch {}
    await phone.waitForSelector('#game:not(.hidden)', { timeout: 10000 }).catch(() => problems.push('phone did not join'));
    try { await phone.getByText('Continuar depois').click({ timeout: 2000 }); } catch {}
    await closeCards(phone);
    await put(102, 42);
    await look(phone, 102, 46, 0.5);
    await phone.screenshot({ path: path.join(OUT, '6-celular-atras.png') });
    side.close();
    me.close();
  } catch (e) {
    problems.push('step failed: ' + e.message.split('\n')[0]);
  } finally {
    await browser?.close();
    server?.kill();
  }
  if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
  console.log('perspective review ok →', OUT);
})();
