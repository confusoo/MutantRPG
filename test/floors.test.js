// Each player on their own floor: a token that stops on a stair goes up or
// down by itself, sees only that floor, and the GM's floor buttons only change
// what the GM looks at. The buildings in height (volumes) go out for floors
// at and above the ground, never for the floors below.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { loadAtlasSector, volumes, storeyOf } from '../sectors.js';

const PORT = 3993;
const URL = 'http://localhost:' + PORT;
const DATA = mkdtempSync(path.join(tmpdir(), 'zt-floors-'));
let srv;
const sockets = [];
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const nextState = (s, pred = () => true) => new Promise((r) => {
  const h = (st) => { if (pred(st)) { s.off('state', h); r(st); } };
  s.on('state', h);
});
const connect = () => { const s = io(URL, { forceNew: true }); sockets.push(s); return s; };

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: DATA } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(async () => {
  for (const s of sockets) s.close();
  await new Promise((r) => { srv.once('exit', r); srv.kill('SIGTERM'); });
});

async function table(env) {
  const gm = connect(), pl = connect(), pl2 = connect();
  const room = await emit(gm, 'room:create', { name: 'GM' });
  await emit(gm, 'room:join', room);
  const seat = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  const seat2 = await emit(pl2, 'room:join', { code: room.code, name: 'Bo' });
  const opened = await emit(gm, 'sector:generate', { env, open: true });
  assert.ok(opened.ok, JSON.stringify(opened));
  let wait = nextState(pl, (st) => st.tokens.some((t) => t.owner === seat.playerId));
  await emit(pl, 'token:add', { x: 1, y: 1 });
  const token = (await wait).tokens.find((t) => t.owner === seat.playerId);
  wait = nextState(pl2, (st) => st.tokens.some((t) => t.owner === seat2.playerId));
  await emit(pl2, 'token:add', { x: 3, y: 3 });
  const token2 = (await wait).tokens.find((t) => t.owner === seat2.playerId);
  return { gm, pl, pl2, room, seat, seat2, token, token2 };
}

test('volumes: buildings rise from the ground, tall floors count their storeys, nothing below ground', () => {
  const s = loadAtlasSector('esp_outra_arca');
  const v = volumes(s, 0);
  assert.equal(v.base, 0);
  const tower = v.blobs.find((b) => b.id === 'esp_outra_arca-0');
  assert.ok(tower, 'the tower is a building');
  const top = Math.max(...[...tower.hs].map((c) => c.charCodeAt(0) - 48));
  assert.equal(top, 26, 'ground + 25 storeys');
  assert.equal(storeyOf({ level: 1, name: 'Andares da torre (2º ao 24º)' }), 24);
  assert.equal(volumes(s, 0), v, 'cached: the same object while nothing changes');
  // from the tower's floors only what stands higher still shows
  const tallest = (lv) => Math.max(...[...volumes(s, lv).blobs[0].hs].map((c) => c.charCodeAt(0) - 48));
  assert.equal(volumes(s, 1).blobs.length, 1);
  assert.ok(tallest(1) > 10, 'from the families (8º) the tower still rises far above');
  assert.ok(tallest(3) <= 2, 'from the 24º only the roof is left');
});

test('a player who stops on the stairs goes down alone, sees only that floor, and comes back up', async () => {
  const t = await table('fabricas');
  const s = loadAtlasSector('fabricas');
  const stair = s.floors.find((f) => f.level === 0).start; // the stairs down on the surface
  const below = s.floors.findIndex((f) => f.level === -1);
  // the player's own client is the one that switches floor
  let wait = nextState(t.pl, (st) => st.sector.floor === below);
  const gmSees = nextState(t.gm, (st) => st.sector.people?.some((p) => p.level === -1));
  await emit(t.gm, 'token:move', { id: t.token.id, x: stair.x, y: stair.y });
  let st = await wait;
  assert.equal(st.sector.tiles, s.floors[below].tiles, 'the floor below, and only it');
  assert.equal(st.sector.volumes, undefined, 'nothing in height underground');
  const me = st.tokens.find((k) => k.id === t.token.id);
  assert.equal(me.level, -1);
  assert.ok(Math.abs(me.x - stair.x) <= 1 && Math.abs(me.y - stair.y) <= 1, 'lands by the stairs');
  assert.ok(!st.tokens.some((k) => k.id === t.token2.id), 'the other player stayed upstairs');
  assert.ok(st.log.some((e) => e.text?.includes('desce')));
  // the GM still looks at the surface and sees who went where
  const gst = await gmSees;
  assert.equal(gst.sector.floors[gst.sector.floor].level, 0);
  assert.ok(!gst.tokens.some((k) => k.id === t.token.id), 'not on the GM floor');
  // the other player is still on the surface, with the buildings standing up
  const other = await new Promise((r) => { const h = (x) => { t.pl2.off('state', h); r(x); }; t.pl2.on('state', h); t.gm.emit('chat', { text: '.' }); });
  assert.equal(other.sector.floors[other.sector.floor].level, 0);
  assert.ok(other.sector.volumes?.blobs.length > 0);
  // the GM peeks below: the players stay where they are
  wait = nextState(t.gm, (x) => x.sector.floor === below);
  await emit(t.gm, 'sector:floor', { op: 'switch', index: below, peek: true });
  const peek = await wait;
  assert.ok(peek.tokens.some((k) => k.id === t.token.id), 'the GM finds the player down here');
  assert.ok(!peek.tokens.some((k) => k.id === t.token2.id), 'and not the one upstairs');
  // step off the stairs and back on: up again
  const off = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: me.x + dx, y: me.y + dy }))
    .find((c) => !'#BvhUCWXQgSWKyEnO'.includes(s.floors[below].tiles[c.y * s.cols + c.x]));
  if (me.x === stair.x && me.y === stair.y) {
    await emit(t.pl, 'token:move', { id: t.token.id, ...off, step: true });
  }
  wait = nextState(t.pl, (x) => x.sector.floors[x.sector.floor].level === 0);
  const r = await emit(t.pl, 'token:move', { id: t.token.id, x: stair.x, y: stair.y, step: true });
  assert.ok(!r?.error, JSON.stringify(r));
  st = await wait;
  assert.equal(st.tokens.find((k) => k.id === t.token.id).level, 0);
  assert.equal(st.sector.tiles.length, s.cols * s.rows);
  assert.ok(st.sector.volumes?.blobs.length > 0, 'the surface buildings again');
});

test('a passage takes only the player who steps on it to its other end, on another floor', async () => {
  const t = await table('cz_saurios');
  const s = loadAtlasSector('cz_saurios');
  const breach = s.links.find((l) => l.id === 'cz_saurios-rombo');
  assert.ok(breach, 'the stern breach is a passage of the map');
  const below = s.floors.findIndex((f) => f.level === -1);
  let wait = nextState(t.pl, (st) => st.sector.floor === below);
  await emit(t.gm, 'token:move', { id: t.token.id, x: breach.a.x, y: breach.a.y });
  let st = await wait;
  const me = st.tokens.find((k) => k.id === t.token.id);
  assert.ok(Math.hypot(me.x - breach.b.x, me.y - breach.b.y) <= 2, 'arrives next to the far end');
  assert.ok(!(me.x === breach.b.x && me.y === breach.b.y), 'not on it: that would take them back');
  assert.ok(st.sector.doors.some((d) => d.id === breach.id && d.level === 0), 'sees the way back');
  // the other player stays outside, on the surface
  const other = await new Promise((r) => { t.pl2.once('state', r); t.gm.emit('map:settings', {}); });
  assert.equal(other.sector.floors[other.sector.floor].level, 0);
  // the GM makes a new passage between two squares of the surface and removes it
  const made = await emit(t.gm, 'sector:link', { a: { level: 0, x: 3, y: 46 }, b: { level: 0, x: 4, y: 46 } });
  assert.ok(made.ok, JSON.stringify(made));
  assert.ok((await emit(t.gm, 'sector:link', { a: { level: 0, x: 3, y: 46 }, b: { level: -2, x: 55, y: 43 } })).error, 'one passage per square');
  const gmView = await new Promise((r) => { t.gm.once('state', r); t.gm.emit('map:settings', {}); });
  const mine = gmView.sector.doors.find((d) => d.x === 3 && d.y === 46);
  assert.ok((await emit(t.gm, 'sector:unlink', { id: mine.id })).ok);
});
