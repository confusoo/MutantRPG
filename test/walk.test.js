import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { ICONS } from '../public/tokens.js';
import { DIRS, walks, framePixels } from '../public/walkers.js';
import { fits } from '../sector-rules.js';

test('every person, NPC and creature has 4 facings with a standing pose and two steps', () => {
  const walkers = ICONS.filter((i) => walks(i.id));
  for (const g of ['role', 'people', 'threat']) assert.ok(ICONS.filter((i) => i.group === g).every((i) => walks(i.id)), g);
  assert.ok(!walks('loot') && !walks('storm'), 'markers stay still');
  for (const { id } of walkers) {
    const f = (d, s) => JSON.stringify(framePixels(id, d, s));
    for (const d of DIRS)
      for (const s of [0, 1, 2]) {
        const grid = framePixels(id, d, s);
        assert.equal(grid.length, 32);
        assert.ok(grid.every((row) => row.length === 32 && row.every((c) => !c || /^#[0-9a-f]{6}$/.test(c))), `${id} ${d} ${s}`);
        assert.ok(grid.flat().filter(Boolean).length > 120, `${id} ${d} ${s} is drawn`);
      }
    for (const d of DIRS) assert.notEqual(f(d, 1), f(d, 2), `${id} ${d} steps differ`);
    if (id !== 'killertree') {
      assert.notEqual(f('left', 0), f('right', 0), id);
      assert.notEqual(f('up', 0), f('down', 0), id);
    }
  }
});

const PORT = 3990;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const nextState = (s, pred = () => true) => new Promise((r) => { const h = (st) => { if (pred(st)) { s.off('state', h); r(st); } }; s.on('state', h); });

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')) } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());

test('keyboard steps: one square at a time, facing kept, walls and taken squares refused', async () => {
  const url = `http://localhost:${PORT}`;
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  await emit(pl, 'token:add', { x: 1, y: 1 });
  let wait = nextState(gm, (s) => s.sector);
  await emit(gm, 'sector:generate', { env: 'ruinas_deterioradas', size: 'm', seed: 7, open: true });
  const g = await wait;
  const { cols, rows } = g.map, tiles = g.sector.tiles;
  const mine = g.tokens.find((t) => t.owner === me.playerId);
  const ok = (x, y) => fits(tiles, cols, rows, x, y, 1) && !g.tokens.some((t) => t.x === x && t.y === y);
  const dirs = { right: [1, 0], down: [0, 1], left: [-1, 0], up: [0, -1] };
  const [dir, [dx, dy]] = Object.entries(dirs).find(([, [dx, dy]]) => ok(mine.x + dx, mine.y + dy));

  wait = nextState(pl, (s) => s.tokens.find((t) => t.id === mine.id).x === mine.x + dx && s.tokens.find((t) => t.id === mine.id).y === mine.y + dy);
  let r = await emit(pl, 'token:move', { id: mine.id, x: mine.x + dx, y: mine.y + dy, dir, step: true });
  assert.ok(!r?.error, r?.error);
  let s = await wait;
  assert.equal(s.tokens.find((t) => t.id === mine.id).dir, dir, 'everyone sees which way it faces');
  const at = { x: mine.x + dx, y: mine.y + dy };

  // a step is one square, never a jump
  r = await emit(pl, 'token:move', { id: mine.id, x: at.x + 2 * dx, y: at.y + 2 * dy, dir, step: true });
  assert.match(r.error, /Too far/);

  // walking into a wall just turns the token
  const [wd] = Object.entries(dirs).find(([, [x, y]]) => !fits(tiles, cols, rows, at.x + x, at.y + y, 1)) || [];
  if (wd) {
    const [x, y] = dirs[wd];
    r = await emit(pl, 'token:move', { id: mine.id, x: at.x + x, y: at.y + y, dir: wd, step: true });
    assert.match(r.error, /in the way/);
  }
  wait = nextState(gm, (st) => st.tokens.find((t) => t.id === mine.id).dir === 'up');
  r = await emit(pl, 'token:move', { id: mine.id, x: at.x, y: at.y, dir: 'up', step: true });
  assert.ok(!r?.error);
  await wait;

  // a square someone stands on is taken
  const [fd] = Object.entries(dirs).find(([, [x, y]]) => fits(tiles, cols, rows, at.x + x, at.y + y, 1) && !(at.x + x === mine.x && at.y + y === mine.y)) || [];
  if (fd) {
    const [x, y] = dirs[fd];
    wait = nextState(gm, (st) => st.tokens.some((t) => t.label === 'Rat' && t.x === at.x + x && t.y === at.y + y));
    await emit(gm, 'token:add', { label: 'Rat', x: at.x + x, y: at.y + y });
    await wait;
    r = await emit(pl, 'token:move', { id: mine.id, x: at.x + x, y: at.y + y, dir: fd, step: true });
    assert.match(r.error, /taken/);
  }
  gm.close();
  pl.close();
});
