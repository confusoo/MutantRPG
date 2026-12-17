// Browser check for A Estação Pura's deep lake, the slower walk/boat pace and
// the flashlight cone: GM opens the place, a player stands on the west shore,
// tries to wade east (blocked), equips a flashlight and looks over the lake,
// then rows a canoe. Run: node scripts/lake-review.cjs [outdir]
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { io } = require('socket.io-client');

const PORT = '4119';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/lake';

(async () => {
  mkdirSync(OUT, { recursive: true });
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'lake-review-')) } });
    await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
    browser = await chromium.launch();
    const dismiss = async (page) => { try { await page.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {} };
    const watch = (page, who) => {
      page.on('pageerror', (e) => problems.push(`${who} page error: ${e.message}`));
      page.on('console', (m) => m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text()) && problems.push(`${who} console: ${m.text()}`));
    };
    const gm = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })).newPage();
    gm.setDefaultTimeout(8000);
    watch(gm, 'GM');
    await gm.goto(URL + '/?review');
    await dismiss(gm);
    await gm.fill('#j-name', 'Mestre');
    await gm.click('#j-create');
    await gm.waitForFunction(() => document.querySelectorAll('.atlas-card').length > 0, null, { timeout: 15000 });
    await gm.evaluate(() => document.querySelector('.atlas-card[data-env="esp_estacao"]').click());
    await gm.waitForFunction(() => document.querySelector('#sg-current h4'), null, { timeout: 20000 });
    const seat = await gm.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats')))[0]);
    const code = seat[0];
    const side = io(URL);
    const emit = (ev, p) => new Promise((r) => side.emit(ev, p, r));
    await emit('room:join', { code, playerId: seat[1].playerId, key: seat[1].key });
    await emit('map:settings', { fog: true, dynamicLight: true });
    const state = () => new Promise((r) => { side.once('state', r); emit('chat', { text: '·' }); });

    const pl = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })).newPage();
    pl.setDefaultTimeout(8000);
    watch(pl, 'Player');
    await pl.goto(URL + '/?review');
    await dismiss(pl);
    await pl.fill('#j-name', 'Vanja');
    await pl.fill('#j-code', code);
    await pl.click('#j-join');
    await pl.waitForSelector('#game:not(.hidden)');
    try { await pl.getByText('Continuar depois').click({ timeout: 3000 }); } catch {}
    const plSeat = await pl.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats')))[0][1]);
    const pside = io(URL);
    const pemit = (ev, p) => new Promise((r) => pside.emit(ev, p, r));
    await pemit('room:join', { code, playerId: plSeat.playerId, key: plSeat.key });

    let st = await state();
    const { cols } = st.map;
    const tiles = st.sector.tiles;
    // the last walkable square of row 60 before the deep water
    let x = 10;
    while (tiles[60 * cols + x + 1] !== 'w') x++;
    console.log('shore edge at', x, 'next', tiles[60 * cols + x + 1]);
    console.log('add', await pemit('token:add', { x, y: 60, icon: 'stalker' }));
    st = await state();
    const me = st.tokens.find((t) => t.owner === plSeat.playerId);
    // wading east is refused
    const wade = await pemit('token:move', { id: me.id, x: x + 1, y: 60, dir: 'right', step: true });
    console.log('wade into deep water ->', wade);
    if (!wade?.error) problems.push('walked into the deep lake');
    const clear = async (page) => {
      for (const name of ['Começar', 'Explorar']) try { await page.getByRole('button', { name, exact: true }).click({ timeout: 1500 }); } catch {}
      try { await page.getByRole('button', { name: '×' }).first().click({ timeout: 1500 }); } catch {}
      await page.keyboard.press('Escape').catch(() => {});
    };
    await clear(gm);
    await clear(pl);
    const look = async (page, cx, cy, z) => page.evaluate(([x, y, z]) => { const v = window.__mv; v.cam.z = z; v.focusCell(x, y); v.dirty = true; }, [cx, cy, z]);
    await look(gm, 60, 70, 0.45);
    await gm.click('#mv-close').catch(() => {});
    await gm.waitForTimeout(800);
    await gm.screenshot({ path: OUT + '/01-mestre-lago-fundo.png' });
    await pl.waitForTimeout(800);
    await pl.screenshot({ path: OUT + '/02-jogador-sem-lanterna.png' });
    // a flashlight in the off hand
    console.log('lamp', await emit('item:add', { playerId: plSeat.playerId, src: 'artifact', key: 'flashlight' }));
    st = await state();
    const lamp = st.sheets[plSeat.playerId].items.find((i) => i.key === 'flashlight');
    await emit('item:update', { playerId: plSeat.playerId, itemId: lamp.id, patch: { understood: true } });
    console.log('equip', await pemit('item:equip', { playerId: plSeat.playerId, itemId: lamp.id, slot: 'off' }));
    await pemit('token:move', { id: me.id, x, y: 60, dir: 'right', step: true });
    await pl.waitForTimeout(1000);
    await pl.screenshot({ path: OUT + '/03-lanterna-para-leste.png' });
    await pemit('token:move', { id: me.id, x, y: 60, dir: 'up', step: true });
    await pl.waitForTimeout(1000);
    await pl.screenshot({ path: OUT + '/04-lanterna-para-cima.png' });
    // walking pace with the keys
    await pl.locator('#map').click({ position: { x: 5, y: 5 } }).catch(() => {});
    st = await state();
    const before = st.tokens.find((t) => t.id === me.id);
    await pl.keyboard.down('ArrowLeft');
    await pl.waitForTimeout(2000);
    await pl.keyboard.up('ArrowLeft');
    await pl.waitForTimeout(500);
    st = await state();
    const after = st.tokens.find((t) => t.id === me.id);
    console.log('walked in 2 s:', Math.abs(after.x - before.x) + Math.abs(after.y - before.y), 'squares');
  } catch (e) {
    problems.push('script: ' + e.stack);
  } finally {
    await browser?.close();
    server?.kill();
  }
  if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
  console.log('ok');
  process.exit(0);
})();
