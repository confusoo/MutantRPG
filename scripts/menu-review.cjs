// Browser review of the character window, the 3D dice and the combat/mutation
// animations. A GM (Node socket) sets up a Gearhead with mutations, items and XP,
// then a player opens the table in Chromium on desktop and on a phone.
// Run: node scripts/menu-review.cjs [outdir]   (fails on page errors)
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const PORT = '4117';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/menu';
const VIDEO = process.env.VIDEO === '1';
mkdirSync(OUT, { recursive: true });

(async () => {
  const { io } = await import('socket.io-client');
  const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
  let latest = null;
  // a harmless GM change makes the server broadcast; resolve with that state
  const fresh = (gm, pid) =>
    new Promise((r) => {
      gm.once('state', r);
      gm.emit('res:set', { playerId: pid, res: {} });
    });
  let server, browser, r0;
  const problems = [];
  try {
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'menu-review-')) } });
    await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
    const gm = io(URL),
      pl = io(URL);
    const room = await emit(gm, 'room:create', { name: 'Mestre', book: true });
    await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
    const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
    let st = await fresh(gm, me.playerId);
    const sheet = {
      ...st.sheets[me.playerId],
      name: 'Vanja Ferrugem',
      role: 'Gearhead',
      attrs: { str: 3, agi: 4, wit: 5, emp: 2 },
      dmg: { str: 1, agi: 0, wit: 0, emp: 0 },
      skills: { ...st.sheets[me.playerId].skills, fight: 2, shoot: 3, comprehend: 2, scout: 1, move: 1 },
      roleSkill: { name: 'Fazer Gambiarra', attr: 'wit', value: 3 },
      mp: 6,
      xp: 12,
      rot: 1,
      mutations: 'Asas de Inseto\nPirocinese',
      talents: 'Inventor',
      dream: 'Achar o Éden antes dos outros.',
      relationships: 'Parceiro: Grito. Rival: Magro.',
    };
    await emit(gm, 'sheet:update', { playerId: me.playerId, sheet, seq: st.table.seq });
    for (const key of ['machete', 'scrappistol', 'scraparmor']) await emit(gm, 'item:add', { playerId: me.playerId, src: 'gear', key });
    for (const key of ['springs', 'pipe', 'caps', 'wire', 'nails']) await emit(gm, 'item:add', { playerId: me.playerId, src: 'scrap', key });
    await emit(gm, 'res:set', { playerId: me.playerId, res: { grub: 3, water: 2, bullets: 6, booze: 1 } });
    const its = (await fresh(gm, me.playerId)).sheets[me.playerId].items;
    await emit(gm, 'item:equip', { playerId: me.playerId, itemId: its.find((i) => i.key === 'machete').id, slot: 'main' });
    await emit(gm, 'item:equip', { playerId: me.playerId, itemId: its.find((i) => i.key === 'scraparmor').id, slot: 'body' });
    await emit(pl, 'token:add', { x: 6, y: 5 });
    await emit(gm, 'map:settings', { fog: false });

    browser = await chromium.launch();
    const watch = (page, who) => {
      page.on('pageerror', (e) => problems.push(`${who} page error: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ')}`));
      page.on('console', (m) => m.type() === 'error' && !/favicon|fonts\.g/.test(m.text()) && problems.push(`${who} console: ${m.text()}`));
    };
    const openAs = async (viewport, scale, extra = {}) => {
      const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, ...extra, ...(VIDEO ? { recordVideo: { dir: OUT, size: viewport } } : {}) });
      const page = await ctx.newPage();
      watch(page, viewport.width + 'px');
      await page.addInitScript(([code, seat]) => {
        localStorage.setItem('zt:seats', JSON.stringify({ [code]: seat }));
        localStorage.setItem('zt:lang', 'pt');
      }, [room.code, { playerId: me.playerId, key: me.key, name: 'Vanja' }]);
      await page.goto(URL + '/?review&room=' + room.code);
      try { await page.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {}
      await page.waitForSelector('#game:not(.hidden)', { timeout: 10000 });
      await page.waitForTimeout(800);
      // close the Ações panel and frame the mutant up close
      await page.evaluate(() => document.querySelector('#mv-close')?.click());
      await page.evaluate(() => {
        const v = window.__zt.mapView;
        const t = v.state.tokens.find((x) => x.owner === v.state.me);
        v.cam.z = innerWidth < 700 ? 1.3 : 1.7;
        v.focusCell(t.x + 1, t.y);
      });
      await page.waitForTimeout(200);
      return page;
    };
    const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });

    // ---- desktop ----
    const d = await openAs({ width: 1440, height: 900 }, 1);
    await d.keyboard.press('c');
    await d.waitForSelector('#cm:not(.hidden)');
    await d.waitForTimeout(400);
    await d.click('.cm-cell[data-item]');
    await d.waitForTimeout(200);
    await shot(d, '01-inventario');
    await d.keyboard.press('2');
    await d.waitForTimeout(250);
    await shot(d, '02-arvore');
    await d.click('.cm-node.buy');
    await d.waitForTimeout(200);
    await shot(d, '03-arvore-confirmar');
    await d.click('[data-pop="yes"]');
    await d.waitForTimeout(500);
    await d.keyboard.press('3');
    await d.waitForTimeout(250);
    await shot(d, '04-mutacoes');
    await d.keyboard.press('4');
    await d.waitForTimeout(250);
    await shot(d, '05-bancada');
    await d.keyboard.press('5');
    await d.waitForTimeout(250);
    await shot(d, '06-ficha');
    // fly with the insect wings
    await d.keyboard.press('3');
    await d.waitForTimeout(200);
    await d.click('.cm-effect[data-key="Asas de Inseto"][data-index="0"]');
    await d.waitForTimeout(300);
    await d.keyboard.press('Escape');
    await d.waitForTimeout(250);
    await shot(d, '07-voando-inicio');
    await d.waitForTimeout(900);
    await shot(d, '08-voando');
    // a plain roll from the dice tray
    await emit(pl, 'roll', { base: 4, skill: 3, gear: 2, attr: 'agi', label: 'Atirar' });
    await d.waitForTimeout(450);
    await shot(d, '09-dados-rolando');
    await d.waitForTimeout(1200);
    await shot(d, '10-dados-parados');

    // a fight: player attacks the ghoul
    st = await fresh(gm, me.playerId);
    const mine = st.tokens.find((t) => t.owner === me.playerId);
    r0 = await emit(gm, 'mesa', { op: 'npc', kind: 'ghoul', name: 'Carniçal', seq: st.table.seq, x: mine.x + 1, y: mine.y });
    if (r0?.error) problems.push('npc: ' + r0.error);
    st = await fresh(gm, me.playerId);
    const fighters = st.tokens.filter((t) => t.owner === me.playerId || st.table.npc[t.id]).map((t) => t.id);
    let r = await emit(gm, 'mesa', { op: 'begin', ids: fighters, scale: 2, seq: st.table.seq });
    if (r?.error) problems.push('begin: ' + r.error);
    st = await fresh(gm, me.playerId);
    // make sure the player acts first
    for (let i = 0; i < 3 && st.table.fight && st.table.fight.active !== mine.id; i++) {
      await emit(gm, 'mesa', { op: 'next', seq: st.table.seq });
      st = await fresh(gm, me.playerId);
    }
    await d.waitForTimeout(900);
    await shot(d, '11-turno');
    const target = st.tokens.find((t) => st.table.npc?.[t.id]);
    // swap to the pistol and shoot
    r = await emit(pl, 'mesa', { op: 'attack', kind: 'fight', to: target.id, seq: st.table.seq });
    if (r?.error) problems.push('attack: ' + r.error);
    await d.waitForTimeout(500);
    await shot(d, '12-ataque-dados');
    st = await fresh(gm, me.playerId);
    const q = st.table.fight?.pending;
    if (q?.step === 'react') {
      await emit(gm, 'mesa', { op: 'respond', id: q.id, seq: st.table.seq });
      st = await fresh(gm, me.playerId);
    }
    await d.waitForTimeout(1600);
    r = await emit(pl, 'mesa', { op: 'resolve', id: q.id, list: [], seq: st.table.seq });
    if (r?.error) problems.push('resolve: ' + r.error);
    await d.waitForTimeout(330);
    await shot(d, '13-golpe');
    await d.waitForTimeout(500);
    await shot(d, '14-golpe-resultado');

    // ---- phone ----
    const p = await openAs({ width: 390, height: 844 }, 3, { isMobile: true, hasTouch: true });
    await p.waitForTimeout(500);
    await shot(p, '20-celular-mapa');
    const fab = p.locator('#cm-fab');
    if (await fab.isVisible()) await fab.click();
    else await p.evaluate(() => document.dispatchEvent(new CustomEvent('cm:open', { detail: { tab: 'inv' } })));
    await p.waitForTimeout(400);
    await shot(p, '21-celular-inventario');
    await p.click('[data-cm-tab="tree"]');
    await p.waitForTimeout(250);
    await shot(p, '22-celular-arvore');
    await p.click('[data-cm-tab="mut"]');
    await p.waitForTimeout(250);
    await shot(p, '23-celular-mutacoes');

    console.log(JSON.stringify({ room: room.code, problems }, null, 2));
    gm.close();
    pl.close();
  } catch (err) {
    console.error(err);
    problems.push(String(err));
  } finally {
    await browser?.close();
    server?.kill();
    if (problems.length) process.exitCode = 1;
  }
})();
