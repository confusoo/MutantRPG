// Browser smoke test of the atlas: a GM on desktop opens a location, a player
// on a 390 px phone joins and walks. Fails on any page error or console error.
// Run: node scripts/browser-review.cjs   (screenshots go to review/)
const { spawn } = require('node:child_process');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const PORT = '4109';
const URL = 'http://localhost:' + PORT;
const ENV = process.argv[2] || 'fabricas';

(async () => {
  let server, browser;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'atlas-review-')) } });
    await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
    browser = await chromium.launch();
    // the "what's new" note opens once per release; close it like a returning user
    const dismiss = async (page) => {
      const btn = page.locator('dialog.az-news .az-hot');
      try { await btn.click({ timeout: 6000 }); } catch {}
    };
    const watch = (page, who) => {
      page.on('pageerror', (e) => problems.push(`${who} page error: ${e.message} ${(e.stack || "").split("\n").slice(1, 3).join(" ")}`));
      page.on('console', (m) => m.type() === 'error' && problems.push(`${who} console: ${m.text()}`));
    };

    // GM on desktop
    const gm = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    watch(gm, 'GM');
    await gm.goto(URL);
    await dismiss(gm);
    await gm.fill('#j-name', 'Mestre');
    await gm.click('#j-create');
    await gm.waitForFunction(() => document.querySelectorAll('.atlas-card').length > 0, null, { timeout: 10000 });
    const cards = await gm.locator('.atlas-card').count();
    const broken = await gm.evaluate(() => [...document.querySelectorAll('.atlas-card img')].filter((i) => i.complete && !i.naturalWidth).map((i) => i.alt));
    // long tasks while the map is built: the cost of drawing the terrain
    const watchLong = (page) => page.evaluate(() => { window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(e.duration); }).observe({ type: 'longtask', buffered: false }); });
    const longest = (page) => page.evaluate(() => Math.round(Math.max(0, ...window.__long)));
    const heap = (page) => page.evaluate(() => Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576));
    await watchLong(gm);
    let t0 = Date.now();
    await gm.evaluate((env) => document.querySelector(`.atlas-card[data-env="${env}"]`).click(), ENV);
    await gm.waitForFunction(() => document.querySelector('#sg-current h4'), null, { timeout: 15000 });
    await gm.waitForTimeout(500);
    const openMs = Date.now() - t0;
    const gmLongestTaskMs = await longest(gm), gmHeapMB = await heap(gm);
    // atlas tools: search by landmark, campaign filter, minimap, floor plans
    // the Zone tab may be closed: drive the controls directly
    const type = (v) => gm.evaluate((v) => { const q = document.querySelector('#atlas-q'); q.value = v; q.dispatchEvent(new Event('input')); }, v);
    const filter = (f) => gm.evaluate((f) => document.querySelector(`[data-sg=atlas-filter][data-f=${f}]`).click(), f);
    await type('silo');
    const silo = await gm.locator('.atlas-card').count();
    await type('');
    await filter('here');
    const here = await gm.locator('.atlas-card').count();
    await filter('all');
    const minimap = await gm.locator('img.minimap').count();
    if (silo !== 1) problems.push(`search "silo" found ${silo} cards`);
    if (here !== 1) problems.push(`"in this campaign" shows ${here} cards`);
    if (!minimap) problems.push('no minimap for the open location');
    const code = await gm.evaluate(() => (location.hash.match(/[A-Z0-9]{4,8}/) || location.search.match(/[A-Z0-9]{4,8}/) || [])[0]
      || JSON.parse(localStorage.getItem('zt:seats') || '{}') && Object.keys(JSON.parse(localStorage.getItem('zt:seats') || '{}'))[0]);
    await gm.screenshot({ path: 'review/browser-desktop.png' });
    // the GM's Zone tab: atlas, minimap, floors and finds
    try {
      await gm.getByRole('button', { name: 'Zona', exact: true }).first().click({ timeout: 3000 });
      await gm.waitForTimeout(400);
      await gm.evaluate(() => document.querySelector('#sectors-card')?.scrollIntoView());
      await gm.screenshot({ path: 'review/browser-atlas.png' });
      await gm.evaluate(() => document.querySelector('img.minimap')?.scrollIntoView());
      await gm.screenshot({ path: 'review/browser-minimap.png' });
    } catch (e) { problems.push('could not open the Zone tab: ' + e.message.split('\n')[0]); }

    // player on a phone
    const pl = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    // a mid-range phone is roughly four times slower than this machine
    const cdp = await pl.context().newCDPSession(pl);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    watch(pl, 'Player');
    await pl.goto(URL);
    await dismiss(pl);
    await pl.fill('#j-name', 'Vanja');
    await pl.fill('#j-code', code || '');
    await watchLong(pl);
    t0 = Date.now();
    await pl.click('#j-join');
    await pl.waitForTimeout(2000);
    const joinMs = Date.now() - t0;
    const phoneLongestTaskMs = await longest(pl), phoneHeapMB = await heap(pl);
    const layout = await pl.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: innerWidth }));
    await pl.screenshot({ path: 'review/browser-mobile.png' });
    // skip the character guide and look at the map
    try { await pl.getByText('Continuar depois').click({ timeout: 3000 }); } catch {}
    await pl.waitForTimeout(1500);
    const canvas = await pl.evaluate(() => { const c = document.querySelector('canvas'); return c ? { w: c.clientWidth, h: c.clientHeight } : null; });
    await pl.screenshot({ path: 'review/browser-mobile-map.png' });
    if (!canvas || !canvas.w || !canvas.h) problems.push('mobile map canvas missing');

    console.log(JSON.stringify({ env: ENV, cards, broken, code, openMs, gmLongestTaskMs, gmHeapMB, joinMs, phoneLongestTaskMs, phoneHeapMB, mobileLayout: layout }, null, 1));
    if (cards !== 19) problems.push(`expected 19 atlas cards, saw ${cards}`);
    if (broken.length) problems.push('broken previews: ' + broken.join(', '));
    if (!code) problems.push('could not read the game code');
    if (layout.width > layout.viewport + 1) problems.push(`mobile page scrolls sideways (${layout.width}px)`);
  } finally {
    if (browser) await browser.close();
    if (server) server.kill();
  }
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
  else console.log('browser review: ok');
})().catch((e) => { console.error(e); process.exitCode = 1; });
