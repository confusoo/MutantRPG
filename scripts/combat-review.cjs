// Visual regression fixture. Run with Node and Playwright installed.
// node scripts/combat-review.cjs /tmp/field-review
const { spawn } = require('node:child_process');
const { mkdtempSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const PORT = '4198';
const URL = 'http://localhost:' + PORT;
const OUT = process.argv[2] || 'review/combat';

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
    await emit(gm, 'item:equip', { playerId: me.playerId, itemId: its.find(i=>i.key==='scrappistol').id, slot: 'off' });
    await emit(gm,'sector:generate',{env:'fabricas',open:true});
    await emit(pl, 'token:add', { x: 10, y: 11 });
    await emit(gm, 'map:settings', { fog: false });

    browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
    const watch = (page, who) => {
      page.on('pageerror', (e) => problems.push(`${who} page error: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ')}`));
      page.on('console', (m) => m.type() === 'error' && !/favicon|fonts\.g/.test(m.location().url) && problems.push(`${who} console: ${m.text()} ${m.location().url}`));
    };
    const openAs = async (viewport, scale, extra = {}, seat = me) => {
      const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, ...extra });
      const page = await ctx.newPage();
      watch(page, viewport.width + 'px');
      await page.addInitScript(([code, seat]) => {
        localStorage.setItem('zt:seats', JSON.stringify({ [code]: seat }));
        localStorage.setItem('zt:lang', 'pt');
      }, [room.code, { playerId: seat.playerId, key: seat.key, name: seat===me?'Vanja':'Ivo' }]);
      await page.goto(URL + '/?review&room=' + room.code,{waitUntil:'domcontentloaded'});
      try { await page.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {}
      await page.waitForSelector('#game:not(.hidden)', { timeout: 10000 });
      await page.waitForTimeout(800);
      await page.evaluate(()=>document.querySelector('[data-lx=go]')?.click());
      // close the Ações panel and frame the mutant up close
      await page.evaluate(() => document.querySelector('#mv-close')?.click());
      await page.evaluate(() => {
        const v = window.__zt.mapView;
        const t = v.state.tokens.find((x) => x.owner === v.state.me);
        v.cam.z = innerWidth < 700 ? 1.3 : 1.7;
        if(t) v.focusCell(t.x + 1, t.y);
      });
      await page.waitForTimeout(200);
      return page;
    };
    const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });

    const d = await openAs({ width: 1280, height: 800 }, 1);

    // a fight: player attacks the ghoul
    st = await fresh(gm, me.playerId);
    const {fits,effective,campGround}=await import('../sector-rules.js');
    const sec=st.sector, cols=st.map.cols, rows=st.map.rows;
    const tiles=effective(sec.tiles,cols,sec.walls,campGround(sec));
    const pos=[];
    for(let y=7;y<rows-7;y++)for(let x=9;x<cols-9;x++){
      if(![0,1,2].every(dx=>fits(tiles,cols,rows,x+dx,y))||!fits(tiles,cols,rows,x,y+1))continue;
      let rank=0;
      for(let a=-4;a<=5;a++)for(let b=-3;b<=3;b++)if(!fits(tiles,cols,rows,x+a,y+b)) rank++;
      pos.push({x,y,rank:Math.abs(rank-16)+Math.hypot(x-cols/2,y-rows/2)*.1});
    }
    const here=pos.sort((a,b)=>a.rank-b.rank)[0];
    if(here) await emit(gm,'token:move',{id:st.tokens.find(t=>t.owner===me.playerId).id,x:here.x,y:here.y});
    st=await fresh(gm,me.playerId);
    const mine = st.tokens.find((t) => t.owner === me.playerId);
    r0 = await emit(gm, 'mesa', { op: 'npc', kind: 'ghoul', name: 'Carniçal', seq: st.table.seq, x: mine.x + 2, y: mine.y });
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

    const viewer = io(URL);
    const seat = await emit(viewer,'room:join',{code:room.code,name:'Ivo'});
    const watching = await openAs({width:1024,height:740},1,{},seat);
    await d.locator('#tactics [data-order=move]').click({timeout:4000});
    await d.evaluate(()=>{
      const v=window.__zt.mapView,t=v.state.tokens.find(x=>x.owner===v.state.me);
      v.tactics.hover({x:t.x*v.g,y:(t.y+1)*v.g});
    });
    await watching.locator('#tactics .tx-hint').filter({hasText:'manobra'}).waitFor({timeout:5000});
    if (await watching.locator('#tactics [data-order=go]').count()) problems.push('spectator has movement controls');
    await shot(watching,'watching');
    await d.keyboard.press('Escape');
    await d.locator('#tactics [data-order=weapon]').click({timeout:4000});
    await shot(d,'weapons');
    await d.keyboard.press('Escape');

    for (const [width,height] of [[1280,800],[390,844],[844,390]]) {
      await d.setViewportSize({width,height});
      await d.locator('#tactics [data-order=target]').click({timeout:3000});
      await d.waitForTimeout(500);
      await d.evaluate(()=>document.fonts.ready);
      const issues = await d.evaluate(()=>{
        const dock = document.querySelector('#tactics');
        const errors = [...dock.querySelectorAll('footer .tx-lbl')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.innerText);
        if (dock.scrollWidth>dock.clientWidth+1) errors.push('dock overflow');
        if (!dock.querySelector('.weapon-print img')?.naturalWidth) errors.push('weapon art');
        return errors;
      });
      problems.push(...issues.map(issue=>width+'px: '+issue));
      await shot(d,'aim'+width);
      const move=d.locator('#tactics [data-order="move"]');
      if(await move.isVisible()){
        await move.click({timeout:3000});
        await d.waitForTimeout(480);
        await d.evaluate(()=>{const v=window.__zt.mapView,t=v.state.tokens.find(x=>x.owner===v.state.me);v.tactics.hover({x:t.x*v.g,y:(t.y+1)*v.g})});
        await d.waitForTimeout(160);
        await shot(d,'move'+width);
        await d.keyboard.press('Escape');
      }
    }
    d.once('dialog',dialog=>dialog.accept());
    await d.locator('#tactics [data-order=weapon]').click({timeout:4000});
    await d.locator('#tactics [data-order=swap]:enabled').first().click({timeout:4000});
    await d.waitForFunction(()=>{const f=window.__zt.mapView.state.table.fight;return !f.turn[f.active].action && f.turn[f.active].moves===1;},null,{timeout:5000});
    await d.locator('#tactics [data-order=next]').click({timeout:4000});
    await watching.waitForFunction(()=>{const v=window.__zt.mapView;return !v.state.tokens.find(t=>t.id===v.state.table.fight.active).owner;},null,{timeout:5000});
    viewer.close();
    if (problems.length) throw Error(problems.join('\n'));
    console.log('Verified combat views in '+OUT);
    gm.close(); pl.close();
  } catch(e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server?.kill();
    process.exit(process.exitCode || 0);
  }
})();
