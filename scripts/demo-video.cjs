// Records a short demo of the handcrafted atlas: the GM's atlas, a few
// locations up close, a find told in the log, going down a floor, and a
// player on a phone. Run: node scripts/demo-video.cjs <out.mp4>
// Needs ffmpeg. Uses its own server with a throwaway data folder.
const { spawn, execFileSync } = require('node:child_process');
const { mkdtempSync, readFileSync, readdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { io } = require('socket.io-client');

const PORT = '4111', URL = 'http://localhost:' + PORT;
const OUT = path.resolve(process.argv[2] || 'review/atlas-demo.mp4');
const BLOCKING = new Set('#BvhUCfXwZyneEOgSKcmDFWQJ'.split(''));
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));

(async () => {
  const work = mkdtempSync(path.join(tmpdir(), 'atlas-demo-'));
  const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', PORT, DATA_DIR: path.join(work, 'data') } });
  await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
  const browser = await chromium.launch();
  const sockets = [];
  try {
    const size = { width: 1280, height: 800 };
    const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: path.join(work, 'gm'), size } });
    const gm = await ctx.newPage();
    gm.on('dialog', (d) => d.dismiss());
    const pause = (ms) => gm.waitForTimeout(ms);
    // a caption at the bottom of the screen, in Portuguese like the table
    const say = (text) => gm.evaluate((text) => {
      let el = document.querySelector('#demo-cap');
      if (!el) {
        el = document.createElement('div'); el.id = 'demo-cap';
        el.style.cssText = 'position:fixed;left:24px;bottom:24px;z-index:99999;max-width:760px;padding:12px 18px;border-radius:10px;background:rgba(14,12,9,.88);color:#f0e4c4;font:600 20px/1.35 system-ui,sans-serif;border:1px solid #c8792f;pointer-events:none';
        document.body.appendChild(el);
      }
      el.textContent = text;
    }, text);
    const zone = async () => { try { await gm.getByRole('button', { name: 'Zona', exact: true }).first().click({ timeout: 3000 }); } catch {} await pause(300); };
    const closePanel = () => gm.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '×' && x.offsetParent); b?.click(); });
    // move the camera: reuse a landmark button of the GM panel
    const focus = (x, y) => gm.evaluate(([x, y]) => {
      const b = document.querySelector('[data-sg=landmark]');
      const ox = b.dataset.x, oy = b.dataset.y; b.dataset.x = x; b.dataset.y = y; b.click(); b.dataset.x = ox; b.dataset.y = oy;
    }, [x, y]);
    const zoom = async (steps) => {
      const box = await gm.locator('canvas').first().boundingBox();
      await gm.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      for (let i = 0; i < Math.abs(steps); i++) { await gm.mouse.wheel(0, steps > 0 ? -120 : 120); await pause(90); }
    };
    const pan = async (dx, dy, ms = 1600) => {
      const box = await gm.locator('canvas').first().boundingBox();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      await gm.mouse.move(x, y); await gm.mouse.down();
      const n = Math.round(ms / 40);
      for (let i = 1; i <= n; i++) { await gm.mouse.move(x - (dx * i) / n, y - (dy * i) / n); await pause(40); }
      await gm.mouse.up();
    };
    const open = async (env) => {
      await zone();
      await gm.evaluate((env) => document.querySelector(`.atlas-card[data-env="${env}"]`).click(), env);
      await gm.waitForFunction(() => document.querySelector('#sg-current h4'), null, { timeout: 15000 });
      await unfog();
      await pause(800);
    };

    await gm.goto(URL);
    try { await gm.locator('dialog.az-news .az-hot').click({ timeout: 5000 }); } catch {}
    await gm.fill('#j-name', 'Mestre');
    await gm.click('#j-create');
    await gm.waitForFunction(() => document.querySelectorAll('.atlas-card').length > 0, null, { timeout: 10000 });
    const [code, gmSeat] = await gm.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('zt:seats') || '{}'))[0]);
    // a second connection on the GM's seat, to lift the fog for the camera
    const gms = io(URL, { forceNew: true }); sockets.push(gms);
    await emit(gms, 'room:join', { code, playerId: gmSeat.playerId, key: gmSeat.key });
    const unfog = () => emit(gms, 'fog:all', { reveal: true });

    // 1. the atlas
    await zone();
    await gm.evaluate(() => document.querySelector('#sectors-card')?.scrollIntoView());
    await say('Atlas da Zona: 19 locais desenhados à mão, iguais em toda campanha.');
    await pause(2500);
    const type = async (v) => { for (let i = 1; i <= v.length; i++) { await gm.evaluate((v) => { const q = document.querySelector('#atlas-q'); q.value = v; q.dispatchEvent(new Event('input')); }, v.slice(0, i)); await pause(120); } };
    await say('O Mestre busca por local ou por marco: "silo" acha o Campo.');
    await type('silo'); await pause(2000);
    await gm.evaluate(() => { const q = document.querySelector('#atlas-q'); q.value = ''; q.dispatchEvent(new Event('input')); });
    await pause(600);

    // 2. Fábricas up close
    await say('Abrindo as Fábricas Abandonadas.');
    await open('fabricas');
    await gm.evaluate(() => document.querySelector('img.minimap')?.scrollIntoView({ block: 'center' }));
    await say('Minimapa: um clique leva a câmera até o ponto. Só o Mestre vê.');
    await pause(2500);
    await focus(60, 20); await zoom(4); await pause(500);
    await closePanel();
    await say('Prensas, caminhões e tanques ocupam várias casas. O que está desenhado é o que bloqueia.');
    await pan(260, 0, 2200); await pause(400);
    await pan(0, 420, 2400); await pause(1200);

    // 3. a player walks up to a find: it is told once, in the log
    const s = JSON.parse(readFileSync('maps/fabricas.json'));
    const clue = s.floors[0].secrets[0];
    let spot = null;
    for (let r = 1; r <= 3 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {
      const x = clue.x + dx, y = clue.y + dy;
      if (!BLOCKING.has(s.tiles[y * s.cols + x]) && !BLOCKING.has(s.tiles[y * s.cols + x - 1])) spot = { x, y };
    }
    const pl = io(URL, { forceNew: true }); sockets.push(pl);
    let last = null; pl.on('state', (x) => { last = x; });
    const seat = await emit(pl, 'room:join', { code, name: 'Vanja' });
    await emit(pl, 'token:add', { x: spot.x - 1, y: spot.y });
    await zone(); await focus(spot.x, spot.y); await closePanel();
    await zoom(2);
    await say('Uma jogadora chega perto de um marco da linha de montagem...');
    await pause(1800);
    const tok = (last?.tokens || []).find((t) => t.owner === seat.playerId);
    if (tok) await emit(pl, 'token:move', { id: tok.id, x: spot.x, y: spot.y, step: true });
    await pause(1200);
    const told = (last?.log || []).some((e) => e.args?.story === clue.text);
    console.log('find told in the log:', told);
    await say('...e o achado aparece no registro da mesa, uma vez por campanha.');
    await gm.evaluate(() => document.querySelector('[data-tab=log]')?.click());
    await pause(4000);
    await gm.evaluate(() => document.querySelector('[data-tab=zone]')?.click());

    // 4. down a floor
    await say('Andares permanentes: o grupo desce e chega ao lado da escada.');
    await gm.evaluate(() => document.querySelector('[data-floor="1"]')?.click());
    await pause(1500);
    await zoom(-2); await pause(2500);
    await gm.evaluate(() => document.querySelector('[data-floor="0"]')?.click());
    await pause(1200);

    // 5. other places
    for (const [env, x, y, text] of [
      ['esp_estacao', 80, 30, 'A Estação Pura: cápsulas no laboratório, com bolhas subindo.'],
      ['esp_outra_arca', 151, 34, 'A Outra Arca: barris queimando, carroças e bancas. O fogo e as velas se mexem.'],
      ['povoado', 86, 60, 'O Povoado: bancas na praça, árvores e carros nas ruas.'],
      ['esp_helldrivers', 40, 28, 'Helldrivers: as motos na garagem dos campeões.'],
      ['deserto', 86, 85, 'Deserto de Cinzas: os carros e ônibus da evacuação, abandonados na cinza.'],
    ]) {
      await say(text);
      await open(env);
      await pause(700); await focus(x, y); await closePanel(); await zoom(3);
      await pause(1800); await pan(160, 40, 1600); await pause(1000);
    }
    await say('Fim. Tudo isto está no ramo feature/handcrafted-world.');
    await pause(2000);
    await ctx.close();

    // 6. the player's phone: Vanja, back at the Fábricas by the find
    const back = await emit(gms, 'sector:generate', { env: 'fabricas', open: true });
    console.log('back to fabricas:', back?.ok);
    const phone = { width: 390, height: 844 };
    const pctx = await browser.newContext({ viewport: phone, isMobile: true, hasTouch: true, recordVideo: { dir: path.join(work, 'phone'), size: phone } });
    await pctx.addInitScript(([code, seat]) => localStorage.setItem('zt:seats', JSON.stringify({ [code]: seat })), [code, { playerId: seat.playerId, key: seat.key, name: 'Vanja' }]);
    pl.close();
    const ph = await pctx.newPage();
    await ph.goto(URL);
    try { await ph.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {}
    await ph.locator(`[data-rejoin="${code}"]`).click();
    await ph.waitForTimeout(1500);
    try { await ph.getByText('Continuar depois').click({ timeout: 3000 }); } catch {}
    await ph.waitForTimeout(5000);
    await pctx.close();

    // stitch: the GM's screen, then the phone centred on the same frame
    const gmVid = path.join(work, 'gm', readdirSync(path.join(work, 'gm'))[0]);
    const phVid = path.join(work, 'phone', readdirSync(path.join(work, 'phone'))[0]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', gmVid, '-i', phVid, '-filter_complex',
      '[0:v]fps=25,setsar=1[a];[1:v]scale=-2:760,pad=1280:800:(ow-iw)/2:20:color=0x14110d,fps=25,setsar=1[b];[a][b]concat=n=2:v=1[v]',
      '-map', '[v]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-movflags', '+faststart', OUT]);
    console.log('demo: ' + OUT);
  } finally {
    for (const s of sockets) s.close();
    await browser.close();
    server.kill();
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });
