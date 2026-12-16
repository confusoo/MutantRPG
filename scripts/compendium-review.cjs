// Browser check of the Compêndio da Zona I places: the GM opens each one from
// the atlas, looks at its heart and its floors below; a player walks up to a
// Saurian and talks. Run: node scripts/compendium-review.cjs [outdir]
// Fails on any page error.
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { io } = require('socket.io-client');

const PORT = '4117';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/compendio';
const SHOTS = [
  // env, floor index, focus cell, zoom, name
  ['cz_saurios', 0, [72, 44], 0.2, '01-ilha-submarino'],
  ['cz_saurios', 0, [70, 44], 0.5, '01b-submarino-perto'],
  ['cz_saurios', 0, [66, 64], 0.5, '02-aldeia-sauria'],
  ['cz_saurios', 0, [58, 18], 0.5, '03-piratas'],
  ['cz_saurios', 1, [71, 43], 0.36, '04-dentro-do-submarino'],
  ['cz_saurios', 1, [56, 43], 0.9, '04b-popa-motores-rancho'],
  ['cz_saurios', 1, [88, 43], 0.9, '04c-radio-beliches-ovos'],
  ['cz_saurios', 2, [66, 43], 0.7, '05-reator'],
  ['cz_oraculo', 0, [66, 42], 0.32, '06-ovo-de-prata'],
  ['cz_oraculo', 1, [70, 36], 0.45, '07-ventre-do-ovo'],
  ['cz_semente', 0, [50, 34], 0.4, '08-horta-arvore'],
  ['cz_semente', 1, [44, 46], 0.4, '09-raizes'],
  ['cz_fazenda', 0, [66, 40], 0.3, '10-fazenda'],
  ['cz_fazenda', 1, [50, 58], 0.5, '11-despensa'],
];

(async () => {
  mkdirSync(OUT, { recursive: true });
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'compendio-review-')) } });
    await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
    browser = await chromium.launch();
    const dismiss = async (page) => { try { await page.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {} };
    const watch = (page, who) => {
      page.on('pageerror', (e) => problems.push(`${who} page error: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ')}`));
      page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && problems.push(`${who} console: ${m.text()}`));
    };
    const gm = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(process.env.DSF || 1) });
    gm.setDefaultTimeout(8000);
    watch(gm, 'GM');
    await gm.goto(URL);
    await dismiss(gm);
    await gm.fill('#j-name', 'Mestre');
    await gm.click('#j-create');
    await gm.waitForFunction(() => document.querySelectorAll('.atlas-card[data-env^="cz_"]').length === 4, null, { timeout: 15000 });
    const seat = await gm.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats')))[0]);
    const code = seat[0];
    const side = io(URL);
    const emit = (ev, p) => new Promise((r) => side.emit(ev, p, r));
    await emit('room:join', { code, playerId: seat[1].playerId, key: seat[1].key });
    await emit('map:settings', { fog: false, dynamicLight: false });
    const state = () => new Promise((r) => { side.once('state', r); emit('chat', { text: '.' }); });
    let open = null;
    for (const [env, floor, [x, y], z, name] of SHOTS.filter((s) => !process.env.ONLY || s[4].startsWith(process.env.ONLY) || process.env.ONLY.split(',').some((o) => s[4].startsWith(o)))) {
      if (open !== env) {
        console.log(env, await emit('atlas:open', { env, open: true }));
        open = env;
        await gm.waitForTimeout(800);
      }
      const st = await state();
      console.log(' ', name, 'tokens here:', st.tokens.filter((t) => t.sector === st.sector?.id).length);
      await emit('sector:floor', { op: 'switch', index: st.sector.floors.findIndex((f, i) => i === floor) });
      await gm.click('#mv-close').catch(() => {});
      await gm.evaluate(([x, y, z]) => { const v = window.__mv; v.focusCell(x, y); v.cam.z = z; v.cam.x = v.c.clientWidth / 2 - (x + 0.5) * v.g * z; v.cam.y = v.c.clientHeight / 2 - (y + 0.5) * v.g * z; v.dirty = true; }, [x, y, z]);
      await gm.waitForTimeout(1800);
      await gm.screenshot({ path: `${OUT}/${name}.png` });
    }
    // the GM reads the guide of the place on the table
    await gm.click('[data-tab="zone"]').catch(() => {});
    await gm.evaluate(() => document.querySelector('[data-sg="arc-lore"]')?.scrollIntoView());
    await gm.click('[data-sg="arc-lore"]').catch((e) => problems.push('no guide button: ' + e.message));
    await gm.waitForTimeout(500);
    await gm.screenshot({ path: `${OUT}/13-roteiro-do-mestre.png` });
    await gm.keyboard.press('Escape');
    // a player walks up to Kesh on the island and talks
    console.log(await emit('atlas:open', { env: 'cz_saurios', open: true }));
    await emit('sector:floor', { op: 'switch', index: 0 });
    const pl = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    pl.setDefaultTimeout(8000);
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
    const st = await state();
    const kesh = st.tokens.find((t) => t.label === 'Kesh');
    console.log('kesh', kesh && [kesh.x, kesh.y, kesh.icon]);
    console.log('add', await pemit('token:add', { x: kesh.x - 1, y: kesh.y, icon: 'stalker' }));
    await pl.waitForTimeout(600);
    await pl.evaluate(([x, y]) => { const v = window.__mv; v.cam.z = 1.6; v.focusCell(x, y); v.cam.z = 1.6; v.focusCell(x, y); }, [kesh.x, kesh.y]);
    await pl.waitForTimeout(500);
    const at = await pl.evaluate(([x, y]) => window.__mv.cellToScreen(x, y), [kesh.x, kesh.y]);
    await pl.mouse.click(at.x, at.y);
    await pl.waitForTimeout(1200);
    await pl.screenshot({ path: `${OUT}/12-celular-falando-com-kesh.png` });
    const bubble = await pl.getByText('Kesh:').first().isVisible().catch(() => false);
    if (!bubble) problems.push('the talk with Kesh did not open');
    console.log('talk visible', bubble);
  } catch (e) {
    problems.push('script: ' + (e.stack || e.message));
  } finally {
    await browser?.close();
    server?.kill();
  }
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('ok');
  process.exit(0);
})();
