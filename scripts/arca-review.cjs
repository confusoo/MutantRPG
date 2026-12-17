// Screenshots of the Ark: node scripts/arca-review.cjs . out [port]. Env NIGHT=1 for night.
const { spawn } = require('node:child_process');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { chromium } = require('playwright');
const repo = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]), PORT = process.argv[4] || '4130';
const { io } = require(path.join(repo, 'node_modules/socket.io-client'));
const URL = 'http://localhost:' + PORT;
const emit = (s, ev, d) => new Promise((r) => s.emit(ev, d, r));
const wait = (ms) => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(out, { recursive: true });
const SPOTS = JSON.parse(process.env.SPOTS || '{"praca":[63,47],"oeste":[44,52],"nordeste":[78,30]}');
(async () => {
  const server = spawn(process.execPath, ['server.js'], { cwd: repo, env: { ...process.env, APP_USER: '', PORT, DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'ar-')) } });
  server.stderr.on('data', d => process.stderr.write(d));
  await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('running') && r()));
  const gm = io(URL); let last; gm.on('state', s => last = s);
  const room = await emit(gm, 'room:create', { name: 'GM' });
  await emit(gm, 'room:join', room);
  await emit(gm, 'atlas:open', { env: 'arca', open: true });
  await emit(gm, 'map:settings', { dynamicLight: false, arkNight: !!process.env.NIGHT });
  process.on('exit', () => server.kill());
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  await pg.goto(URL);
  try { await pg.locator('dialog.az-news .az-hot').click({ timeout: 4000 }); } catch {}
  await pg.fill('#j-name', 'Vanja'); await pg.fill('#j-code', room.code); await pg.click('#j-join');
  await pg.waitForTimeout(1500);
  try { await pg.getByText('Continuar depois').click({ timeout: 3000 }); } catch {}
  await emit(gm, 'handout:get', {}); await wait(300);
  const pid = last.players.find(p => p.name === 'Vanja').id;
  const first = Object.values(SPOTS)[0];
  await emit(gm, 'token:add', { owner: pid, label: 'Vanja', x: first[0], y: first[1] });
  await wait(300);
  const tid = Object.values(last.tokens).find(t => t.owner === pid).id;
  for (const [name, [x, y]] of Object.entries(SPOTS)) {
    await emit(gm, 'token:move', { id: tid, x, y });
    await pg.waitForTimeout(1800);
    try { await pg.getByText('Explorar', { exact: true }).click({ timeout: 800 }); } catch {}
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: `${out}/${name}.png` });
  }
  await browser.close(); server.kill();
})();
