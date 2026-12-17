// Browser check for the Saurians' swamp (Ilha da Mãe-Casco): its dark, misty
// look by day and by night, and a player going in through the stern breach
// (a passage) while the other player stays outside.
// Run: node scripts/swamp-review.cjs [outdir]
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { io } = require('socket.io-client');

const PORT = '4123';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/swamp';

(async () => {
  mkdirSync(OUT, { recursive: true });
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'swamp-review-')) } });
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
    await gm.evaluate(() => document.querySelector('.atlas-card[data-env="cz_saurios"]').click());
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
    const clear = async (page) => {
      for (const name of ['Começar', 'Explorar']) try { await page.getByRole('button', { name, exact: true }).click({ timeout: 1500 }); } catch {}
      try { await page.getByRole('button', { name: '×' }).first().click({ timeout: 1500 }); } catch {}
      await page.keyboard.press('Escape').catch(() => {});
    };
    await clear(gm);
    await clear(pl);
    const look = async (page, cx, cy, z) => page.evaluate(([x, y, z]) => { const v = window.__mv; v.cam.z = z; v.focusCell(x, y); v.dirty = true; }, [cx, cy, z]);
    await gm.click('#mv-close').catch(() => {});
    await look(gm, 66, 54, 0.5);
    await gm.waitForTimeout(1200);
    await gm.screenshot({ path: OUT + '/01-mestre-pantano-dia.png' });
    await look(gm, 60, 44, 0.22);
    await gm.waitForTimeout(1500);
    await gm.screenshot({ path: OUT + '/02-mestre-ilha-inteira.png' });
    await emit('map:settings', { arkNight: true });
    await look(gm, 70, 62, 0.6);
    await gm.waitForTimeout(1500);
    await gm.screenshot({ path: OUT + '/03-mestre-pantano-noite.png' });
    // a player by the stern of the submarine, another one by the gangway
    console.log('add', await pemit('token:add', { x: 47, y: 51, icon: 'stalker' }));
    st = await state();
    const me = st.tokens.find((t) => t.owner === plSeat.playerId);
    await look(gm, 50, 48, 0.75);
    await gm.waitForTimeout(1000);
    await gm.screenshot({ path: OUT + '/04-mestre-ve-o-rombo.png' });
    await pl.waitForTimeout(1200);
    await pl.screenshot({ path: OUT + '/05-jogador-na-popa-noite.png' });
    // step onto the breach: only this player's scene changes
    console.log('in', await pemit('token:move', { id: me.id, x: 48, y: 48 }));
    await pl.waitForTimeout(350);
    await pl.screenshot({ path: OUT + '/06-jogador-entrando.png' });
    await pl.waitForTimeout(1600);
    await pl.screenshot({ path: OUT + '/07-jogador-dentro-do-casco.png' });
    const pst = await new Promise((r) => { pside.once('state', r); pemit('chat', { text: '·' }); });
    const inside = pst.tokens.find((t) => t.id === me.id);
    st = await state();
    console.log('player now at', inside.x, inside.y, 'level', inside.level);
    if (inside.level !== -1) problems.push('player did not go inside');
    const gmLevel = st.sector.floors[st.sector.floor].level;
    console.log('GM still on level', gmLevel);
    if (gmLevel !== 0) problems.push('GM view moved with the player');
    // by day, inside
    await emit('map:settings', { arkNight: false });
    await pl.waitForTimeout(1200);
    await pl.screenshot({ path: OUT + '/08-jogador-dentro-dia.png' });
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
