// Atlas maps in play: rooms stay independent, GM loot and discoveries survive
// a restart and a terrain restore, and the terrain cache never leaves a
// client without the map it needs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { ENVIRONMENTS, loadAtlasSector } from '../sectors.js';

const PORT = 3995;
const URL = 'http://localhost:' + PORT;
const DATA = mkdtempSync(path.join(tmpdir(), 'zt-atlas-'));
let srv;
const start = async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: DATA } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
};
const stop = () => new Promise((r) => { srv.once('exit', r); srv.kill('SIGTERM'); });
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const nextState = (s, pred = () => true) => new Promise((r) => {
  const h = (st) => { if (pred(st)) { s.off('state', h); r(st); } };
  s.on('state', h);
});
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const sockets = [];
const connect = () => { const s = io(URL, { forceNew: true }); sockets.push(s); return s; };

test.before(start);
test.after(async () => { for (const s of sockets) s.close(); await stop(); });

// a room with a GM and one player, on an opened atlas location
async function table(env, { cache = false } = {}) {
  const gm = connect(), pl = connect();
  if (cache) pl.emit('atlas:cache');
  const room = await emit(gm, 'room:create', { name: 'GM' });
  await emit(gm, 'room:join', room);
  const seat = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  const opened = await emit(gm, 'sector:generate', { env, open: true });
  assert.ok(opened.ok, JSON.stringify(opened));
  let wait = nextState(pl, (st) => st.tokens.some((t) => t.owner === seat.playerId));
  await emit(pl, 'token:add', { x: 1, y: 1 });
  const st = await wait;
  const token = st.tokens.find((t) => t.owner === seat.playerId);
  return { gm, pl, room, seat, sectorId: opened.id, token, first: st };
}

test('two rooms on the same atlas location keep their own terrain and loot', async () => {
  const a = await table('campo'), b = await table('campo');
  await emit(a.gm, 'sector:item', { op: 'add', kind: 'artifact', name: 'Rádio de A', x: 20, y: 20 });
  const wait = nextState(a.gm, (st) => st.sector.tiles[0] === 'w');
  await emit(a.gm, 'sector:paint', { cells: [[0, 0]], tile: 'w' });
  await wait;
  const bState = nextState(b.gm);
  await emit(b.gm, 'chat', { text: 'oi' });
  const seen = await bState;
  assert.equal(seen.sector.items.length, 0, 'loot stays in its room');
  assert.equal(seen.sector.tiles, loadAtlasSector('campo').tiles, 'terrain stays in its room');
});

test('restore brings back the terrain but keeps loot and discoveries', async () => {
  const t = await table('campo');
  const secret = loadAtlasSector('campo').secrets[0];
  await emit(t.gm, 'sector:item', { op: 'add', kind: 'scrap', name: 'Sucata do mestre', x: 30, y: 30 });
  await emit(t.gm, 'sector:paint', { cells: [[2, 2], [3, 3]], tile: 'w' });
  let wait = nextState(t.gm, (st) => st.log.some((l) => l.args?.title === secret.title));
  await emit(t.gm, 'token:move', { id: t.token.id, x: secret.x, y: secret.y });
  await wait;
  wait = nextState(t.gm, (st) => st.sector.tiles === loadAtlasSector('campo').tiles);
  assert.ok((await emit(t.gm, 'sector:restore', { id: t.sectorId })).ok);
  const after = await wait;
  assert.ok(after.sector.items.some((i) => i.name === 'Sucata do mestre'), 'loot kept');
  // walking back over the note does not tell the story twice
  await emit(t.gm, 'token:move', { id: t.token.id, x: secret.x + 6, y: secret.y });
  wait = nextState(t.gm);
  await emit(t.gm, 'token:move', { id: t.token.id, x: secret.x, y: secret.y });
  const again = await wait;
  assert.equal(again.log.filter((l) => l.args?.title === secret.title).length, 1, 'discovery kept');
  assert.ok((await emit(t.pl, 'sector:restore', { id: t.sectorId })).error, 'players cannot restore');
});

test('GM loot and terrain edits survive a server restart', async () => {
  const t = await table('pantano');
  await emit(t.gm, 'sector:item', { op: 'add', kind: 'artifact', name: 'Bússola afogada', x: 40, y: 40 });
  await emit(t.gm, 'sector:paint', { cells: [[5, 5]], tile: 'B' });
  await pause(600); // the save runs shortly after a change
  await stop();
  await start();
  const gm = connect();
  const wait = nextState(gm, (st) => st.sector);
  await emit(gm, 'room:join', t.room);
  const back = await wait;
  assert.ok(back.sector.items.some((i) => i.name === 'Bússola afogada'));
  assert.equal(back.sector.tiles[5 * back.map.cols + 5], 'B');
  assert.equal(back.sector.templateId, 'pantano');
});

test('terrain cache: sent once, sent again on change, floor switch, reconnect and request', async () => {
  const t = await table('fabricas', { cache: true });
  await emit(t.gm, 'map:settings', { dynamicLight: true, lightRadius: 5 });
  // the terrain went out when the location opened; placing a token did not resend it
  assert.equal(t.first.sector.cachedTerrain, true);
  // Ignore any delayed map:settings broadcast. Check caching on the actual move.
  let wait = nextState(t.pl, s => s.tokens.some(k => k.id === t.token.id && k.x === t.token.x + 1));
  await emit(t.gm, 'token:move', { id: t.token.id, x: t.token.x + 1, y: t.token.y });
  let st = await wait;
  assert.equal(st.sector.cachedTerrain, true);
  assert.equal(st.sector.tiles, undefined);
  assert.equal(st.sector.details, undefined);
  // the GM paints: the terrain goes out again
  wait = nextState(t.pl);
  await emit(t.gm, 'sector:paint', { cells: [[0, 0]], tile: 'w' });
  st = await wait;
  assert.ok(!st.sector.cachedTerrain && st.sector.tiles[0] === 'w');
  // another floor has other terrain
  wait = nextState(t.pl, (s) => s.sector.floor === 1);
  await emit(t.gm, 'sector:floor', { op: 'switch', index: 1 });
  st = await wait;
  assert.ok(st.sector.tiles && !st.sector.cachedTerrain);
  // the client asks again (its copy did not match): it gets the full map at once
  wait = nextState(t.pl);
  t.pl.emit('atlas:cache');
  st = await wait;
  assert.ok(st.sector.tiles && !st.sector.cachedTerrain);
  // a reconnect starts from nothing, so the first state is whole
  t.pl.close();
  const again = connect();
  again.emit('atlas:cache');
  wait = nextState(again, (s) => s.sector);
  await emit(again, 'room:join', { code: t.room.code, playerId: t.seat.playerId, key: t.seat.key });
  st = await wait;
  assert.ok(st.sector.tiles && !st.sector.cachedTerrain, 'reconnect gets the terrain');
  // clients that never opted in always get the terrain
  wait = nextState(t.gm);
  await emit(t.gm, 'token:move', { id: t.token.id, x: st.tokens.find((k) => k.id === t.token.id).x, y: t.token.y + 1 });
  assert.ok((await wait).sector.tiles);
});

test('going down the stairs: the group lands by the stairs, each on a free square', async () => {
  const t = await table('fabricas');
  const second = connect();
  const seat2 = await emit(second, 'room:join', { code: t.room.code, name: 'Bo' });
  await emit(second, 'token:add', { x: 3, y: 3 });
  const s = loadAtlasSector('fabricas');
  const wait = nextState(t.gm, (st) => st.sector.floor === 1);
  await emit(t.gm, 'sector:floor', { op: 'switch', index: 1 });
  const below = await wait;
  const mine = below.tokens.filter((k) => k.owner === t.seat.playerId || k.owner === seat2.playerId);
  assert.equal(mine.length, 2);
  assert.notDeepEqual([mine[0].x, mine[0].y], [mine[1].x, mine[1].y], 'not stacked');
  const landing = s.floors[1].start;
  for (const k of mine) assert.ok(Math.abs(k.x - landing.x) <= 2 && Math.abs(k.y - landing.y) <= 2, 'by the stairs');
  // and back up: they come out at the stairs on the surface, not at the map edge
  const up = nextState(t.gm, (st) => st.sector.floor === 0);
  await emit(t.gm, 'sector:floor', { op: 'switch', index: 0 });
  const top = (await up).tokens.find((k) => k.owner === t.seat.playerId);
  assert.ok(Math.abs(top.x - s.floors[0].start.x) <= 2 && Math.abs(top.y - s.floors[0].start.y) <= 2);
});

test('atlas:open reuses the saved location; restore says what it will change first', async () => {
  const t = await table('povoado');
  const again = await emit(t.gm, 'atlas:open', { env: 'povoado' });
  assert.equal(again.id, t.sectorId, 'the same location is reopened, not made twice');
  assert.ok((await emit(t.pl, 'atlas:open', { env: 'campo' })).error, 'players cannot open atlas locations');
  await emit(t.gm, 'sector:paint', { cells: [[1, 1], [2, 1], [3, 1]], tile: 'B' });
  await emit(t.gm, 'sector:walls', { cells: [[10, 10]], mode: 'b' });
  const preview = await emit(t.gm, 'sector:restore', { id: t.sectorId, preview: true });
  const surface = preview.changes.find((c) => c.floor === 'Superfície');
  assert.equal(surface.cells, 3);
  assert.equal(surface.walls, 1);
  // a preview changes nothing
  const st = nextState(t.gm);
  await emit(t.gm, 'chat', { text: 'x' });
  assert.equal((await st).sector.tiles[1 * 160 + 1], 'B');
});

test('a find below ground is told once, and stays found after going up and down again', async () => {
  const t = await table('fabricas');
  const s = loadAtlasSector('fabricas');
  const clue = s.floors[1].secrets[0];
  const tiles = s.floors[1].tiles, cols = s.cols;
  // a free square next to the find, the GM carries the token there
  const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].map(([dx, dy]) => ({ x: clue.x + dx, y: clue.y + dy }))
    .find((c) => '.,_lduGPNIzAbrxt'.includes(tiles[c.y * cols + c.x]));
  assert.ok(spot, 'a square to stand on');
  let wait = nextState(t.gm, (st) => st.sector.floor === 1);
  await emit(t.gm, 'sector:floor', { op: 'switch', index: 1 });
  await wait;
  const told = (st) => st.log.filter((e) => e.args?.story === clue.text).length;
  wait = nextState(t.gm, (st) => told(st) > 0);
  await emit(t.gm, 'token:move', { id: t.token.id, ...spot });
  assert.equal(told(await wait), 1);
  // up and back down, and walk past it again: nothing new in the log
  wait = nextState(t.gm, (st) => st.sector.floor === 0);
  await emit(t.gm, 'sector:floor', { op: 'switch', index: 0 });
  await wait;
  wait = nextState(t.gm, (st) => st.sector.floor === 1);
  await emit(t.gm, 'sector:floor', { op: 'switch', index: 1 });
  await wait;
  wait = nextState(t.gm, (st) => st.tokens.some((k) => k.id === t.token.id && k.x === spot.x && k.y === spot.y));
  await emit(t.gm, 'token:move', { id: t.token.id, ...spot });
  assert.equal(told(await wait), 1);
});

test('new atlas locations stock once and keep their original terrain', async () => {
  const gm = connect(), room = await emit(gm,'room:create',{name:'GM'});
  await emit(gm,'room:join',room);
  const open = async env => {
    const state = nextState(gm,s=>s.sector?.templateId===env);
    assert.ok((await emit(gm,'atlas:open',{env,open:true})).ok);
    return state;
  };
  for (const env of Object.keys(ENVIRONMENTS)) {
    const first = await open(env);
    assert.equal(first.sector.tiles,loadAtlasSector(env).tiles,env);
    assert.equal(first.sector.items.length,4,env);
    assert.ok(first.tokens.some(t=>t.label==='Nina, socorrista' || t.label==='Téo, cronista viajante'),env);
    if (env==='campo') {
      const again = await open(env);
      assert.deepEqual(first.sector.items,again.sector.items);
      assert.deepEqual(first.tokens,again.tokens);
    }
  }
});
