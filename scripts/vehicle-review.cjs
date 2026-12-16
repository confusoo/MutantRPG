// Browser check of the vehicles: the GM brings in a car, a moped and a boat,
// a player gets in, starts the engine, drives with the keys, refuels, the car
// takes damage until it smokes and breaks; then a conflict where the driver
// runs down a monster. Screenshots (and a video with VIDEO=1) for review.
// Run: node scripts/vehicle-review.cjs [outdir]   Fails on any page error.
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { io } = require('socket.io-client');

const PORT = '4117';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/vehicles';
const VIDEO = !!process.env.VIDEO;

(async () => {
  mkdirSync(OUT, { recursive: true });
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'veh-review-')) } });
    await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
    browser = await chromium.launch();
    const dismiss = async (page) => { try { await page.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {} };
    const watch = (page, who) => {
      page.on('pageerror', (e) => problems.push(`${who} page error: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ')}`));
      page.on('console', (m) => m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text()) && problems.push(`${who} console: ${m.text()}`));
    };
    const ctxOpts = (o) => (VIDEO ? { ...o, recordVideo: { dir: OUT + '/video', size: o.viewport } } : o);
    const gmCtx = await browser.newContext(ctxOpts({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: VIDEO ? 1 : 2 }));
    const gm = await gmCtx.newPage();
    gm.setDefaultTimeout(8000);
    watch(gm, 'GM');
    await gm.goto(URL + '/?review');
    await dismiss(gm);
    await gm.fill('#j-name', 'Mestre');
    await gm.click('#j-create');
    await gm.waitForFunction(() => document.querySelectorAll('.atlas-card').length > 0, null, { timeout: 15000 });
    await gm.evaluate(() => document.querySelector('.atlas-card[data-env="campo"]').click());
    await gm.waitForFunction(() => document.querySelector('#sg-current h4'), null, { timeout: 20000 });
    const seat = await gm.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats')))[0]);
    const code = seat[0];
    const side = io(URL);
    const emit = (ev, p) => new Promise((r) => side.emit(ev, p, r));
    await emit('room:join', { code, playerId: seat[1].playerId, key: seat[1].key });
    await emit('map:settings', { fog: false, dynamicLight: false });
    const state = () => new Promise((r) => { side.once('state', r); emit('chat', { text: '·' }); });

    const plCtx = await browser.newContext(ctxOpts({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: VIDEO ? 1 : 2 }));
    const pl = await plCtx.newPage();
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
    // give the player a body worth driving
    let st = await state();
    await emit('sheet:update', { playerId: plSeat.playerId, sheet: { ...st.sheets[plSeat.playerId], name: 'Vanja', attrs: { str: 4, agi: 4, wit: 3, emp: 2 }, skills: { ...st.sheets[plSeat.playerId].skills, move: 2 } } });
    await emit('loot:res', { to: plSeat.playerId, res: { booze: 4 } });

    // an open stretch of ground big enough for the scene; paint a pond next to it
    const sec = st.sector;
    const { cols, rows } = st.map;
    const BLOCK = new Set(['#', 'B', 'v', 'h', 'U', 'C', 'f', 'X', 'w', 'Z', 'y', 'n', 'E', 'O', 'g', 'S', 'W', 'K', 'c', 'm', 'e', 'D', 'F', 'Q', 'J', 'T', 't', 'k']);
    const open = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && !BLOCK.has(sec.tiles[y * cols + x]);
    let base = null;
    for (let y = Math.floor(rows / 3); y < rows - 12 && !base; y++)
      for (let x = Math.floor(cols / 3); x < cols - 22 && !base; x++) {
        let ok = true;
        for (let dy = 0; dy < 9 && ok; dy++) for (let dx = 0; dx < 20 && ok; dx++) if (!open(x + dx, y + dy)) ok = false;
        if (ok) base = { x, y };
      }
    if (!base) throw new Error('no open ground');
    const pond = [];
    for (let dy = 0; dy < 6; dy++) for (let dx = 14; dx < 20; dx++) pond.push([base.x + dx, base.y + dy + 3]);
    await emit('sector:paint', { cells: pond, tile: 'w' });
    await emit('sector:paint', { cells: pond.filter(([x, y]) => x === base.x + 14 || y === base.y + 3), tile: '~' });
    console.log('add', await pemit('token:add', { x: base.x + 2, y: base.y + 4, icon: 'stalker' }));
    st = await state();
    const me = st.tokens.find((t) => t.owner === plSeat.playerId);
    const mesa = async (who, z) => { const s = await state(); return who({ ...z, seq: s.table.seq }); };
    const gmMesa = (z) => mesa((x) => emit('mesa', { op: 'vehicle', ...x }), z);
    const plMesa = (z) => mesa((x) => pemit('mesa', { op: 'vehicle', ...x }), z);
    console.log('car', await gmMesa({ act: 'spawn', kind: 'car', x: me.x + 1, y: me.y - 1, fuel: 2 }));
    console.log('moped', await gmMesa({ act: 'spawn', kind: 'moped', x: base.x + 2, y: base.y + 8 }));
    console.log('steam', await gmMesa({ act: 'spawn', kind: 'steamcar', x: base.x + 8, y: base.y + 6 }));
    console.log('boat', await gmMesa({ act: 'spawn', kind: 'motorboat', x: base.x + 16, y: base.y + 5 }));
    console.log('bike', await gmMesa({ act: 'spawn', kind: 'bicycle', x: base.x + 5, y: base.y + 8 }));
    st = await state();
    const car = st.tokens.find((t) => t.veh?.kind === 'car');
    const look = async (page, x, y, z = 2.2) => page.evaluate(([x, y, z]) => { const v = window.__mv; v.cam.z = z; v.focusCell(x, y); v.dirty = true; }, [x, y, z]);
    for (const p of [gm, pl]) await look(p, base.x + 9, base.y + 5, p === gm ? 0.85 : 1.15);
    await gm.click('#mv-close').catch(() => {});
    await pl.waitForTimeout(800);
    await gm.screenshot({ path: OUT + '/01-mestre-veiculos.png' });

    // the GM's list of vehicles
    await gm.click('#veh-dock [data-act="gm"]');
    await gm.waitForTimeout(200);
    await gm.screenshot({ path: OUT + '/02-mestre-lista.png' });
    await gm.click('#veh-dock [data-act="gm"]');

    // the player walks up: the dock offers to get in
    await pl.waitForSelector('#veh-dock:not([hidden]) [data-act="board"]');
    await pl.screenshot({ path: OUT + '/03-jogador-perto.png' });
    await pl.click('#veh-dock [data-act="board"]');
    await pl.waitForSelector('#veh-dock [data-act="engine"]');
    await pl.click('#veh-dock [data-act="engine"]');
    await pl.waitForTimeout(700);
    await pl.screenshot({ path: OUT + '/04-motor-ligado.png' });
    // drive right with the keyboard, then down
    await pl.locator('#map').click({ position: { x: 5, y: 5 } }).catch(() => {});
    await pl.keyboard.down('ArrowDown');
    await pl.waitForTimeout(250);
    await pl.keyboard.up('ArrowDown');
    await pl.keyboard.down('ArrowRight');
    await pl.waitForTimeout(450);
    await pl.screenshot({ path: OUT + '/05-dirigindo.png' });
    await pl.keyboard.up('ArrowRight');
    await pl.waitForTimeout(400);
    st = await state();
    const moved = st.tokens.find((t) => t.id === car.id);
    console.log('car moved', [car.x, car.y], '->', [moved.x, moved.y], 'rider at', st.tokens.find((t) => t.id === me.id)?.x);
    if (moved.x === car.x && moved.y === car.y) problems.push('the car did not move with the keys');
    await pl.click('#veh-dock [data-act="refuel"]');
    await pl.waitForTimeout(500);
    // the GM hits it twice: it smokes, then breaks
    await gmMesa({ act: 'damage', id: car.id, n: 2, armor: false });
    await pl.waitForTimeout(1500);
    await pl.screenshot({ path: OUT + '/06-fumacando.png' });
    await gmMesa({ act: 'damage', id: car.id, n: 1, armor: false });
    await pl.waitForTimeout(1600);
    await pl.screenshot({ path: OUT + '/07-quebrou.png' });
    await gmMesa({ act: 'set', id: car.id, fix: true });

    // night: headlights
    await emit('map:settings', { dynamicLight: true });
    await pl.click('#veh-dock [data-act="engine"]').catch(() => {});
    await pl.waitForTimeout(900);
    await pl.screenshot({ path: OUT + '/08-farois-noite.png' });
    st = await state();
    const on = st.tokens.find((t) => t.id === car.id)?.veh?.engine;
    // the beam opens the dark ahead: compare with the engine off, then facing down
    await pl.click('#veh-dock [data-act="engine"]').catch(() => {});
    await pl.waitForTimeout(900);
    await pl.screenshot({ path: OUT + '/08b-farois-desligados.png' });
    await pl.click('#veh-dock [data-act="engine"]').catch(() => {});
    await pl.waitForTimeout(900);
    await pl.keyboard.down('ArrowDown');
    await pl.waitForTimeout(300);
    await pl.keyboard.up('ArrowDown');
    await pl.waitForTimeout(900);
    await pl.screenshot({ path: OUT + '/08c-farois-para-baixo.png' });
    console.log('engine on at night shot:', on);
    await emit('map:settings', { dynamicLight: false });

    // a conflict: a monster in front of the car; the driver runs it down
    st = await state();
    const now = st.tokens.find((t) => t.id === car.id);
    console.log('foe', await emit('scene:spawn', { preset: 'rats', count: 1, x: now.x + 2, y: now.y }));
    st = await state();
    const rat = st.tokens.find((t) => t.foe || (st.table.npc?.[t.id] && !t.owner));
    const s0 = await state();
    console.log('begin', await emit('mesa', { op: 'begin', ids: [me.id, rat.id], seq: s0.table.seq }));
    st = await state();
    if (st.table.fight.active !== me.id) console.log('next', await emit('mesa', { op: 'next', seq: st.table.seq }));
    st = await state();
    const V = st.tokens.find((t) => t.id === car.id);
    if (!V.veh.engine) console.log('engine', await pemit('mesa', { op: 'vehicle', act: 'engine', id: car.id, seq: st.table.seq }));
    // close the gap if needed (one manoeuvre drives four squares)
    st = await state();
    const R = st.tokens.find((t) => t.id === rat.id), V2 = st.tokens.find((t) => t.id === car.id);
    for (let x = V2.x + 1; x <= R.x - V2.size; x++) console.log('drive', await pemit('token:move', { id: me.id, x, y: V2.y, dir: 'right', step: true }));
    await pl.waitForTimeout(500);
    await look(pl, R.x, R.y, 1.3);
    await pl.waitForTimeout(400);
    await pl.screenshot({ path: OUT + '/09-combate-alvos.png' });
    console.log('car', [V2.x, V2.y], 'rat', [R.x, R.y]);
    const ramBtn = pl.locator(`#veh-dock [data-act="ram"][data-to="${rat.id}"]`);
    if (await ramBtn.count()) {
      await ramBtn.click();
      await pl.waitForTimeout(300);
      st = await state();
      const q = st.table.fight.pending;
      if (q?.step === 'react') console.log('respond', await emit('mesa', { op: 'respond', id: q.id, defend: false, seq: st.table.seq }));
      st = await state();
      const q2 = st.table.fight.pending;
      if (q2) console.log('resolve', await pemit('mesa', { op: 'resolve', id: q2.id, list: [], seq: st.table.seq }));
      await pl.waitForTimeout(350);
      await pl.screenshot({ path: OUT + '/10-atropelou.png' });
      await pl.waitForTimeout(1200);
    } else problems.push('no ram button in the dock');
    st = await state();
    console.log('last', st.table.fight?.last?.lines);
    console.log('log', st.log.slice(-6).map((e) => e.text));

    // a phone: the dock fits under the map
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    watch(phone, 'Phone');
    await phone.goto(URL + '/?review');
    await phone.evaluate(([c, s]) => localStorage.setItem('zt:seats', JSON.stringify({ [c]: s })), [code, plSeat]);
    await phone.goto(URL + '/?review&room=' + code);
    await dismiss(phone);
    await phone.waitForSelector('#game:not(.hidden)', { timeout: 10000 }).catch(() => {});
    await phone.waitForTimeout(800);
    await look(phone, V2.x + 1, V2.y + 1, 1);
    await phone.waitForTimeout(500);
    await phone.screenshot({ path: OUT + '/11-celular.png' });
    if (VIDEO) { await gmCtx.close(); await plCtx.close(); }
    side.close();
    pside.close();
  } catch (e) {
    problems.push('script: ' + e.stack);
  } finally {
    await browser?.close();
    server?.kill();
  }
  if (problems.length) {
    console.log('PROBLEMS:\n' + problems.join('\n'));
    process.exit(1);
  }
  console.log('ok');
})();
