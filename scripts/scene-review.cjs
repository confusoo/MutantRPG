// Browser check of the GM's scene tools: the GM spawns a pack and a big enemy,
// edits them together, roots grab a player, rain falls, the player hears voices.
// Run: node scripts/scene-review.cjs [outdir]   Fails on any page error.
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
// a step that hangs should fail fast, not after 30 s
const STEP = 6000;

const PORT = '4113';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/scene';

(async () => {
  mkdirSync(OUT, { recursive: true });
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'scene-review-')) } });
    await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
    browser = await chromium.launch();
    browser.on?.('disconnected', () => {});
    const dismiss = async (page) => { try { await page.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {} };
    const watch = (page, who) => {
      page.on('pageerror', (e) => problems.push(`${who} page error: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ')}`));
      page.on('console', (m) => m.type() === 'error' && problems.push(`${who} console: ${m.text()}`));
    };
    const gm = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    gm.setDefaultTimeout(STEP);
    watch(gm, 'GM');
    await gm.goto(URL);
    await dismiss(gm);
    await gm.fill('#j-name', 'Mestre');
    await gm.click('#j-create');
    await gm.waitForFunction(() => document.querySelectorAll('.atlas-card').length > 0, null, { timeout: 10000 });
    await gm.evaluate(() => document.querySelector('.atlas-card[data-env="fabricas"]').click());
    await gm.waitForFunction(() => document.querySelector('#sg-current h4'), null, { timeout: 15000 });
    const seat = await gm.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats')))[0]);
    const code = seat[0];
    // a side line to the server, as the GM, to set things up quickly
    const { io } = require('socket.io-client');
    const side = io(URL);
    const emit = (ev, p) => new Promise((r) => side.emit(ev, p, r));
    await emit('room:join', { code, playerId: seat[1].playerId, key: seat[1].key });
    await emit('map:settings', { fog: false, dynamicLight: false });

    const pl = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    pl.setDefaultTimeout(STEP);
    watch(pl, 'Player');
    await pl.goto(URL);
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
    const st = await new Promise((r) => { side.once('state', r); emit('chat', { text: 'cena' }); });
    // a walkable spot near the middle
    const mid = { x: Math.floor(st.map.cols / 2), y: Math.floor(st.map.rows / 2) };
    console.log('add', await pemit('token:add', { x: mid.x, y: mid.y, icon: 'stalker' }));
    const st2 = await new Promise((r) => { side.once('state', r); emit('chat', { text: '.' }); });
    const mine = st2.tokens.find((t) => t.owner === plSeat.playerId);
    console.log('mine', mine && [mine.x, mine.y]);

    // the GM opens the panel and spawns a pack through the UI
    await gm.evaluate(([x, y]) => window.__mv.focusCell(x, y), [mine.x, mine.y]);
    await gm.click('#mv-close').catch(() => {});
    await gm.click('#scene-open');
    await gm.waitForTimeout(300);
    await gm.screenshot({ path: OUT + '/01-panel.png' });
    await gm.click('[data-preset="rats"]');
    await gm.click('[data-x="pick-foe"]');
    // click on the map a few squares right of the player
    const cellPx = async (x, y) => gm.evaluate(([x, y]) => window.__mv.cellToScreen(x, y), [x, y]);
    let p = await cellPx(mine.x + 3, mine.y + 1);
    await gm.mouse.move(p.x, p.y);
    await gm.waitForTimeout(200);
    await gm.screenshot({ path: OUT + '/02-pick.png' });
    await gm.mouse.click(p.x, p.y);
    await gm.waitForTimeout(500);
    await gm.click('[data-preset="javardo"]');
    await gm.click('[data-x="pick-foe"]');
    p = await cellPx(mine.x - 6, mine.y - 3);
    await gm.mouse.click(p.x, p.y);
    await gm.waitForTimeout(500);
    await gm.click('[data-preset="mudmother"]');
    await gm.click('[data-x="pick-foe"]');
    p = await cellPx(mine.x + 2, mine.y - 5);
    await gm.mouse.click(p.x, p.y);
    await gm.waitForTimeout(500);
    await gm.click('[data-preset="hound"]');
    await gm.click('[data-x="pick-foe"]');
    p = await cellPx(mine.x + 6, mine.y - 4);
    await gm.mouse.click(p.x, p.y);
    await gm.waitForTimeout(500);
    await gm.evaluate(() => document.querySelector('#scene .sc-body').scrollTop = 0);
    await gm.click('[data-preset="mudmother"]');
    await gm.screenshot({ path: OUT + '/02b-bosses.png' });
    // select the rats' group and make them stronger
    await gm.locator('[data-grp]').first().click();
    await gm.waitForTimeout(200);
    await gm.click('[data-bulk="stronger"]');
    await gm.waitForTimeout(300);
    const first = gm.locator('tr.on input[data-f="armor"]').first();
    await first.fill('2');
    await first.press('Tab');
    await gm.waitForTimeout(500);
    await gm.screenshot({ path: OUT + '/03-roster.png' });

    // roots under the player
    await gm.click('[data-tab="events"]');
    await gm.click('[data-ev="raizes"]');
    await gm.click('[data-x="pick-event"]');
    p = await cellPx(mine.x, mine.y);
    await gm.mouse.click(p.x, p.y);
    await gm.waitForTimeout(300);
    await gm.click('#scene-pick [data-x="stop"]');
    await gm.click('[data-ev="fogo"]');
    await gm.click('[data-x="pick-event"]');
    p = await cellPx(mine.x - 3, mine.y + 2);
    await gm.mouse.click(p.x, p.y);
    await gm.waitForTimeout(300);
    await gm.click('#scene-pick [data-x="stop"]');
    await gm.click('[data-ev="nuvem"]');
    await gm.click('[data-x="pick-event"]');
    p = await cellPx(mine.x + 4, mine.y + 3);
    await gm.mouse.click(p.x, p.y);
    await gm.waitForTimeout(300);
    await gm.click('#scene-pick [data-x="stop"]');
    await gm.waitForTimeout(1600);
    await gm.screenshot({ path: OUT + '/04-events.png' });

    // the voices for the player, and rain for everyone
    await gm.click('[data-tab="fx"]');
    await gm.click('[data-x="none"]');
    await gm.locator('.sc-chip[data-sel]').first().click();
    await gm.fill('textarea[data-opt="voices"]', 'eles estão vindo\nnão confie no Mestre\ncorra');
    await gm.click('[data-fx="vozes"]');
    await gm.waitForTimeout(300);
    await gm.screenshot({ path: OUT + '/05-effects.png' });
    await gm.click('[data-tab="weather"]');
    await gm.click('[data-wx="storm"]');
    await gm.waitForTimeout(600);
    await gm.screenshot({ path: OUT + '/06-weather-gm.png' });
    await gm.click('#scene [data-x="close"]');
    await gm.waitForTimeout(1200);
    await gm.screenshot({ path: OUT + '/07-map-gm.png' });

    // the player: stuck in roots, rain, voices
    await pl.evaluate(([x, y]) => window.__mv.focusCell(x, y), [mine.x, mine.y]);
    await pl.waitForTimeout(3500);
    await pl.screenshot({ path: OUT + '/08-player.png' });
    const stuck = await pemit('token:move', { id: mine.id, x: mine.x + 1, y: mine.y, step: true });
    if (!/preso/.test(stuck.error || '')) problems.push('player walked out of the roots: ' + JSON.stringify(stuck));
    await pl.click('[data-free]');
    await pl.waitForTimeout(600);
    const free = await pemit('token:move', { id: mine.id, x: mine.x + 1, y: mine.y, step: true });
    if (free.error) problems.push('could not walk after breaking free: ' + free.error);
    await pl.screenshot({ path: OUT + '/09-player-free.png' });
    // the GM on a phone: the panel fills the screen
    await gm.setViewportSize({ width: 390, height: 844 });
    await gm.click('#scene-open').catch(() => {});
    await gm.waitForTimeout(400);
    await gm.click('[data-tab="foes"]').catch(() => {});
    await gm.evaluate(() => document.querySelector('#scene .sc-table')?.scrollIntoView());
    await gm.screenshot({ path: OUT + '/10-gm-phone.png' });
    side.close();
    pside.close();
    console.log(JSON.stringify(problems));
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server?.kill();
  }
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
})();
