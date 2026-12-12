import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { ENVIRONMENTS, TILES, generateSector, sightCells } from '../sectors.js';

test('every environment makes a full, deterministic sector with finds off the entry edge', () => {
  for (const env of Object.keys(ENVIRONMENTS)) {
    const a = generateSector({ env, seed: 42 });
    const b = generateSector({ env, seed: 42 });
    assert.equal(a.tiles, b.tiles, env);
    assert.equal(a.tiles.length, a.cols * a.rows, env);
    assert.ok([...a.tiles].every((c) => TILES.includes(c)), env);
    assert.ok(a.items.length >= 4, env);
    for (const it of a.items) {
      assert.ok(it.x >= 5 && it.x < a.cols && it.y >= 0 && it.y < a.rows, `${env} item in bounds`);
      assert.equal(it.found, false);
    }
    const all = [...a.items, ...a.floors.flatMap((f) => f.items || [])];
    assert.equal(all.some((i) => i.kind === 'artifact'), ENVIRONMENTS[env].artifacts, `${env} artifacts`);
    for (const f of a.floors) if (f.tiles) assert.equal(f.tiles.length, a.cols * a.rows, `${env} floor size`);
    if (ENVIRONMENTS[env].special) assert.ok(a.labels.length >= 4 && a.cols === 64 && a.floors.length >= 2 && all.some((i) => i.kind === 'threat'), `${env} special layout`);
  }
  assert.notEqual(generateSector({ env: 'campo', seed: 1 }).tiles, generateSector({ env: 'campo', seed: 2 }).tiles);
  assert.equal(sightCells(5, 5, 1, 0, 20, 20).length, 1);
});

const PORT = 3996;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const nextState = (s, pred = () => true) => new Promise((r) => { const h = (st) => { if (pred(st)) { s.off('state', h); r(st); } }; s.on('state', h); });

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')) } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());

test('GM switches sectors; players only see finds they walk up to', async () => {
  const url = `http://localhost:${PORT}`;
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });

  assert.equal((await emit(pl, 'sector:generate', { env: 'campo' })).error, 'Only the GM can do that.');
  await emit(pl, 'token:add', { x: 1, y: 1 });
  await emit(gm, 'token:add', { label: 'Old rat', x: 3, y: 3 }); // on the free map

  let wait = nextState(gm, (s) => s.sector);
  const a = await emit(gm, 'sector:generate', { env: 'ruinas_deterioradas', size: 'm', seed: 7, open: true });
  let g = await wait;
  assert.equal(g.sector.id, a.id);
  assert.equal(g.map.cols, 48);
  assert.ok(g.sector.items.length > 0);
  assert.ok(!g.tokens.some((t) => t.label === 'Old rat'), 'free-map NPC stays behind');
  const mine = g.tokens.find((t) => t.owner === me.playerId);
  assert.ok(mine.x <= 2, 'group arrives at the entry');
  assert.ok(Object.keys(g.map.revealed).length > 0, 'fog lifts around the group');

  // player sees no unfound finds
  wait = nextState(pl);
  await emit(pl, 'chat', { text: 'hi' });
  const p0 = await wait;
  assert.ok(p0.sector && p0.sector.items.length === 0);
  assert.equal(p0.sectors, undefined);

  // walk next to a find
  const target = g.sector.items[0];
  wait = nextState(pl, (s) => s.sector.items.length === 1 && s.log.some((e) => e.text?.includes('found')));
  await emit(pl, 'token:move', { id: mine.id, x: Math.min(47, target.x + 1), y: target.y });
  const p1 = await wait;
  assert.equal(p1.sector.items[0].id, target.id);
  // the find lands on the finder's sheet
  const sh = p1.sheets[me.playerId];
  const res = Object.values(sh.res || {}).reduce((a, b) => a + b, 0);
  assert.ok(sh.items.length + res > 0, 'find goes onto the sheet');

  // GM hides an extra find, paints a tile, opens a second sector and comes back
  await emit(gm, 'sector:item', { op: 'add', kind: 'artifact', name: 'Strange box', x: 30, y: 30 });
  await emit(gm, 'sector:paint', { cells: [[10, 10]], tile: 'w' });
  const b = await emit(gm, 'sector:generate', { env: 'pantano', size: 'p' });
  await emit(gm, 'sector:switch', { id: b.id });
  wait = nextState(gm, (s) => s.sector?.id === a.id);
  await emit(gm, 'sector:switch', { id: a.id });
  g = await wait;
  assert.equal(g.sector.tiles[10 * 48 + 10], 'w');
  assert.ok(g.sector.items.some((i) => i.name === 'Strange box' && !i.found));
  assert.ok(g.sector.items.find((i) => i.id === target.id).found, 'finds persist per sector');
  assert.equal(g.sectors.length, 2);

  // floors: a basement under the buildings, with its own fog and NPCs
  const before = g.tokens.length;
  const fl = await emit(gm, 'sector:floor', { op: 'add', dir: 'down', seed: 9 });
  assert.ok(fl.ok);
  wait = nextState(gm, (s) => s.sector.floors[s.sector.floor].level === -1);
  await emit(gm, 'sector:floor', { op: 'switch', index: fl.index });
  g = await wait;
  assert.equal(g.sector.floors.length, 2);
  assert.ok(g.sector.tiles.includes('L'), 'stairs down');
  assert.ok(g.tokens.some((t) => t.owner === me.playerId), 'players go along');
  await emit(gm, 'token:add', { label: 'Cellar rat', x: 20, y: 20 });
  const ground = g.sector.floors.findIndex((f) => f.level === 0);
  wait = nextState(gm, (s) => s.sector.floor === ground);
  await emit(gm, 'sector:floor', { op: 'switch', index: ground });
  g = await wait;
  assert.ok(!g.tokens.some((t) => t.label === 'Cellar rat'), 'basement NPC stays downstairs');
  assert.equal(g.tokens.length, before);
  assert.equal(g.sector.tiles[10 * 48 + 10], 'w', 'ground tiles come back');

  // back to the free map brings the old NPC back
  wait = nextState(gm, (s) => !s.sector);
  await emit(gm, 'sector:switch', { id: null });
  g = await wait;
  assert.ok(g.tokens.some((t) => t.label === 'Old rat'));
  assert.equal(g.map.cols, 24);
  gm.close(); pl.close();
});
