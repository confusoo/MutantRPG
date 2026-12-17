// Browser check of the 🧭 campaign panel: GM opens a place, looks at the four
// tabs; a player sees only the Zone map. Run: node scripts/trail-review.cjs [outdir]
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { io } = require('socket.io-client');

const PORT = '4115', URL = 'http://localhost:' + PORT, OUT = process.argv[2] || 'review/trail';
(async () => {
  mkdirSync(OUT, { recursive: true });
  const problems = [];
  const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'trail-review-')) } });
  await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
  const browser = await chromium.launch();
  try {
    const dismiss = async (page) => { try { await page.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {} };
    const watch = (page, who) => page.on('pageerror', (e) => problems.push(`${who}: ${e.message}`));
    const gm = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    watch(gm, 'GM');
    await gm.goto(URL); await dismiss(gm);
    await gm.fill('#j-name', 'Mestre'); await gm.click('#j-create');
    await gm.waitForFunction(() => document.querySelectorAll('.atlas-card').length > 0, null, { timeout: 10000 });
    await gm.evaluate(() => document.querySelector('.atlas-card[data-env="esp_estacao"]').click());
    await gm.waitForFunction(() => document.querySelector('#sg-current h4'), null, { timeout: 15000 });
    try { await gm.click('#lore-arrive [data-lx="go"]', { timeout: 3000 }); } catch {}
    await gm.click('#trail-open');
    await gm.waitForSelector('#trail .tz-grid');
    await gm.click('#trail [data-cell="3,7"]');
    await gm.waitForTimeout(300);
    await gm.screenshot({ path: path.join(OUT, '1-mestre-mapa.png') });
    for (const [i, t] of [['2', 'eden'], ['3', 'clocks'], ['4', 'threats']]) {
      await gm.click(`#trail [data-tab="${t}"]`);
      if (t === 'threats') { await gm.click('#trail [data-th="draw"]'); await gm.waitForTimeout(300); await gm.click('#trail [data-tab="threats"]'); }
      await gm.waitForTimeout(300);
      await gm.screenshot({ path: path.join(OUT, `${i}-mestre-${t}.png`) });
    }
    const seat = await gm.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats')))[0]);
    const pl = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    watch(pl, 'Player');
    await pl.goto(URL); await dismiss(pl);
    await pl.fill('#j-name', 'Vanja'); await pl.fill('#j-code', seat[0]); await pl.click('#j-join');
    await pl.waitForSelector('#game:not(.hidden)');
    try { await pl.getByText('Continuar depois').click({ timeout: 3000 }); } catch {}
    try { await pl.click('#lore-arrive [data-lx="go"]', { timeout: 6000 }); } catch {}
    await pl.evaluate(() => document.querySelector('#trail-open').click());
    await pl.waitForSelector('#trail .tz-grid');
    await pl.waitForTimeout(300);
    await pl.screenshot({ path: path.join(OUT, '5-jogador-celular.png') });
  } catch (e) { problems.push(String(e)); }
  await browser.close(); server.kill();
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('ok', OUT);
})();
