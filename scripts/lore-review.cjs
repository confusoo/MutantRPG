// Browser check of the places' story: the GM opens a special zone, the player
// gets the arrival card, both open the 📜 journal, the GM plays a moment.
// Run: node scripts/lore-review.cjs [outdir] [env]   Fails on any page error.
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const PORT = '4114';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/lore';
const ENV = process.argv[3] || 'esp_outra_arca';

(async () => {
  mkdirSync(OUT, { recursive: true });
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'lore-review-')) } });
    await new Promise((r, j) => { server.stdout.on('data', (d) => String(d).includes('running') && r()); server.on('exit', () => j(new Error('server did not start'))); });
    browser = await chromium.launch();
    const dismiss = async (page) => { try { await page.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {} };
    const watch = (page, who) => {
      page.on('pageerror', (e) => problems.push(`${who} page error: ${e.message}`));
      page.on('console', (m) => m.type() === 'error' && problems.push(`${who} console: ${m.text()}`));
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
    const emit = (ev, p) => new Promise((r) => side.emit(ev, p, r));
    await emit('room:join', { code, playerId: seat[1].playerId, key: seat[1].key });
    await emit('map:settings', { fog: false, dynamicLight: false });

    const pl = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    pl.setDefaultTimeout(8000);
    watch(pl, 'Player');
    await pl.goto(URL);
    await dismiss(pl);
    await pl.fill('#j-name', 'Vanja');
    await pl.fill('#j-code', code);
    await pl.click('#j-join');
    await pl.waitForSelector('#game:not(.hidden)');
    try { await pl.getByText('Continuar depois').click({ timeout: 3000 }); } catch {}
    await pl.waitForSelector('#lore-arrive:not([hidden])', { timeout: 10000 });
    await pl.waitForTimeout(900);
    await pl.screenshot({ path: path.join(OUT, `1-chegada-jogador-${ENV}.png`) });
    await pl.click('#lore-arrive [data-lx="journal"]');
    await pl.waitForSelector('#lore:not([hidden])');
    await pl.waitForTimeout(500);
    if (await pl.locator('#lore .lore-box.gm').count()) problems.push('player sees GM part');
    await pl.screenshot({ path: path.join(OUT, `2-diario-jogador-${ENV}.png`) });

    // GM: close the arrival card if shown, open the journal
    try { await gm.click('#lore-arrive [data-lx="go"]', { timeout: 4000 }); } catch {}
    for (const b of await gm.locator('dialog[open] button').all()) { try { await b.click({ timeout: 500 }); } catch {} }
    await gm.click('#lore-open');
    await gm.waitForSelector('#lore .lore-box.gm');
    await gm.waitForTimeout(500);
    await gm.screenshot({ path: path.join(OUT, `3-diario-mestre-${ENV}.png`) });
    await gm.locator('#lore [data-moment]').first().click();
    await gm.waitForTimeout(1500);
    await gm.screenshot({ path: path.join(OUT, `4-momento-${ENV}.png`) });
    // every floor of the place, seen by the player: the GM takes the group up and down
    await pl.evaluate(() => document.querySelector('#lore')?.setAttribute('hidden', ''));
    const floors = null;
    const list = floors || JSON.parse(require('fs').readFileSync(`maps/${ENV}.json`)).floors.map((f) => ({ level: f.level, name: f.name }));
    for (let i = 1; i < list.length; i++) {
      await emit('sector:floor', { op: 'switch', index: i });
      await pl.waitForTimeout(1600);
      await pl.screenshot({ path: path.join(OUT, `5-andar-${list[i].level}-${ENV}.png`) });
    }
    side.close();
  } catch (e) {
    problems.push('step failed: ' + e.message.split('\n')[0]); if (process.env.SHOT) for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: OUT + '/fail-' + c.pages().indexOf(p) + Math.random().toString(36).slice(2, 5) + '.png' }).catch(() => {});
  } finally {
    await browser?.close();
    server?.kill();
  }
  if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
  console.log('lore review ok →', OUT);
})();
