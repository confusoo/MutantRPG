// Browser check of the 🏠 return recap: the GM leaves the Ark, the party finds an
// artifact and spends rations, then comes home. Screenshots for GM and phone player.
// Run: node scripts/recap-review.cjs [outdir]
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { io } = require('socket.io-client');

const PORT = '4117', URL = 'http://localhost:' + PORT, OUT = process.argv[2] || 'review/retorno';
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
(async () => {
  mkdirSync(OUT, { recursive: true });
  const problems = [];
  const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', DB_HOST: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'recap-review-')) } });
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
    const [code, seat] = await gm.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats')))[0]);
    const pl = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    watch(pl, 'Player');
    await pl.goto(URL); await dismiss(pl);
    await pl.fill('#j-name', 'Vanja'); await pl.fill('#j-code', code); await pl.click('#j-join');
    await pl.waitForSelector('#game:not(.hidden)');
    try { await pl.getByText('Continuar depois').click({ timeout: 3000 }); } catch {}
    const vid = await pl.evaluate(() => Object.values(JSON.parse(localStorage.getItem('zt:seats')))[0].playerId);
    const api = io(URL, { forceNew: true });
    await emit(api, 'room:join', { code, playerId: seat.playerId, key: seat.key });
    // start on the Ark, leave for the Station, bring back an artifact and come home
    await emit(api, 'loot:res', { to: vid, res: { grub: 6, water: 6, bullets: 6 } });
    await emit(api, 'sector:generate', { env: 'arca', open: true });
    await emit(api, 'sector:generate', { env: 'esp_estacao', open: true });
    await emit(api, 'loot:res', { to: vid, res: { grub: -2, water: -1 } });
    await emit(api, 'loot:give', { src: 'artifact', to: vid });
    await emit(api, 'sector:generate', { env: 'arca', open: true });
    await gm.waitForSelector('#recap:not([hidden])', { timeout: 8000 });
    await gm.waitForTimeout(7500);
    await gm.screenshot({ path: path.join(OUT, '1-mestre-retorno.png') });
    await gm.evaluate(() => document.querySelector('#recap .rc-body').scrollTo(0, 99999));
    await gm.waitForTimeout(400);
    await gm.screenshot({ path: path.join(OUT, '2-mestre-assembleia.png') });
    try { await gm.click('#recap [data-d="storage"]', { timeout: 2000 }); await gm.waitForTimeout(700); await gm.screenshot({ path: path.join(OUT, '3-mestre-carimbo.png') }); } catch (e) { problems.push('no artifact item: ' + e.message.split('\n')[0]); }
    await pl.waitForSelector('#recap:not([hidden])', { timeout: 8000 });
    await pl.mouse.click(195, 420); await pl.waitForTimeout(9000); await pl.mouse.click(195, 420); try { await pl.getByText('Guardar', { exact: true }).click({ timeout: 4000 }); } catch {} await pl.waitForTimeout(1200);
    await pl.waitForTimeout(500);
    await pl.screenshot({ path: path.join(OUT, '4-jogador-celular.png') });
    await pl.evaluate(() => document.querySelector('#recap .rc-body').scrollTo(0, 99999));
    await pl.waitForTimeout(300);
    await pl.screenshot({ path: path.join(OUT, '5-jogador-diario.png') });
    // the finished banner with a full party of four, straight from the canvas
    const shot = await gm.evaluate(async () => {
      const { drawReturn } = await import('/recap-art.js');
      const c = document.createElement('canvas');
      drawReturn(c, { walkers: 4 });
      await new Promise((r) => setTimeout(r, 12000));
      return c.toDataURL('image/png');
    });
    require('node:fs').writeFileSync(path.join(OUT, '6-banner-grupo.png'), Buffer.from(shot.split(',')[1], 'base64'));
    api.close();
  } catch (e) { problems.push(String(e)); }
  await browser.close(); server.kill();
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('ok', OUT);
})();
