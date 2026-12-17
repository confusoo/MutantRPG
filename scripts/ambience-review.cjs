// Browser check for the GM's per-map ambient volume: the GM opens a place,
// moves the slider in the sector card; the player's ambience follows; a second
// map keeps its own volume. Run: node scripts/ambience-review.cjs [outdir]
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const PORT = '4121';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/ambience';

(async () => {
  mkdirSync(OUT, { recursive: true });
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'amb-review-')) } });
    await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
    browser = await chromium.launch();
    const dismiss = async (page) => { try { await page.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {} };
    const watch = (page, who) => {
      page.on('pageerror', (e) => problems.push(`${who} page error: ${e.message}`));
      page.on('console', (m) => m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text()) && problems.push(`${who} console: ${m.text()}`));
    };
    const gm = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
    gm.setDefaultTimeout(8000);
    watch(gm, 'GM');
    await gm.goto(URL + '/?review');
    await dismiss(gm);
    await gm.fill('#j-name', 'Mestre');
    await gm.click('#j-create');
    await gm.waitForFunction(() => document.querySelectorAll('.atlas-card').length > 0, null, { timeout: 15000 });
    await gm.evaluate(() => document.querySelector('.atlas-card[data-env="esp_estacao"]').click());
    await gm.waitForFunction(() => document.querySelector('#sg-current .amb-vol'), null, { timeout: 20000 });
    const code = await gm.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('zt:seats')))[0]);

    const pl = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })).newPage();
    pl.setDefaultTimeout(8000);
    watch(pl, 'Player');
    await pl.goto(URL + '/?review');
    await dismiss(pl);
    await pl.fill('#j-name', 'Vanja');
    await pl.fill('#j-code', code);
    await pl.click('#j-join');
    await pl.waitForSelector('#game:not(.hidden)');
    const plVol = () => pl.evaluate(() => import('/ambience.js').then((m) => m.placeVolume()));
    console.log('player volume at start', await plVol());

    // the GM drags the slider to 30% (Zone tab, card of the map on the table)
    await gm.evaluate(() => document.querySelector('[data-tab="zone"]').click());
    for (const name of ['Começar', 'Explorar']) try { await gm.getByRole('button', { name, exact: true }).click({ timeout: 1500 }); } catch {}
    const slider = gm.locator('#sg-current .amb-vol input[type=range]');
    await slider.scrollIntoViewIfNeeded();
    await slider.evaluate((el) => { el.value = 30; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
    await pl.waitForFunction(() => import('/ambience.js').then((m) => m.placeVolume() === 30), null, { timeout: 5000 }).catch(() => problems.push('player did not follow 30%'));
    console.log('player volume after 30%', await plVol());
    await gm.waitForTimeout(400);
    await gm.locator('#sg-current').screenshot({ path: path.join(OUT, '1-mestre-30.png') });

    // mute and back
    await gm.locator('[data-sg="amb-mute"]').click();
    await pl.waitForFunction(() => import('/ambience.js').then((m) => m.placeVolume() === 0), null, { timeout: 5000 }).catch(() => problems.push('mute did not reach the player'));
    console.log('after mute', await plVol());
    await gm.waitForTimeout(300);
    await gm.locator('#sg-current .amb-vol').screenshot({ path: path.join(OUT, '2-mudo.png') });
    await gm.locator('[data-sg="amb-mute"]').click();
    await pl.waitForFunction(() => import('/ambience.js').then((m) => m.placeVolume() === 30), null, { timeout: 5000 }).catch(() => problems.push('unmute did not restore 30%'));
    console.log('after unmute', await plVol());

    // another map has its own volume (100), and coming back keeps 30
    await gm.evaluate(() => document.querySelector('.atlas-card[data-env="pantano"]').click());
    await pl.waitForFunction(() => import('/ambience.js').then((m) => m.placeVolume() === 100), null, { timeout: 15000 }).catch(() => problems.push('new map not at 100%'));
    console.log('other map', await plVol());
    await gm.evaluate(() => document.querySelector('.atlas-card[data-env="esp_estacao"]').click());
    await pl.waitForFunction(() => import('/ambience.js').then((m) => m.placeVolume() === 30), null, { timeout: 15000 }).catch(() => problems.push('first map lost its 30%'));
    console.log('back to first map', await plVol());
  } catch (e) {
    problems.push(String(e.stack || e));
  } finally {
    await browser?.close();
    server?.kill();
    console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'OK');
  }
})();
