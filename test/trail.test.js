// The campaign thread (trail.js): Zone map, Éden trail, clocks, endings, threats.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { PLACES, CENTRES, CLOCKS, OUTCOMES, THREATS, blankZone, arrive, tickClocks, ensureTrail, zoneView, COLS, ROWS } from '../trail.js';
import { LORE } from '../zone-lore.js';

test('every place sits on its own sector inside the map, and the map data is sound', () => {
  const spots = Object.values(PLACES).map(String);
  assert.equal(new Set(spots).size, spots.length, 'no two places share a sector');
  for (const [x, y] of [...Object.values(PLACES), ...Object.values(CENTRES)]) assert.ok(x >= 0 && x < COLS && y >= 0 && y < ROWS);
  for (const env of Object.keys(LORE)) assert.ok(PLACES[env], `${env} is on the map`);
  for (const env of [...Object.keys(CLOCKS), ...Object.keys(OUTCOMES)]) assert.ok(PLACES[env], env);
  assert.equal(new Set(THREATS.map((t) => t.id)).size, THREATS.length);
});

test('arriving explores the sector, reveals its rumours and starts its clock; days run it down', () => {
  const room = { campaign: { sector: { rot: 1 } } };
  const logs = [];
  arrive(room, 'esp_estacao', (t) => logs.push(t));
  const c = room.campaign;
  const at = (env) => Object.values(c.zone.cells).find((v) => v.env === env);
  assert.equal(at('esp_estacao').known, 2);
  for (const r of LORE.esp_estacao.rumors) if (r.points !== 'esp_estacao') assert.ok(at(r.points).known >= 1, r.points);
  assert.equal(c.clocks.esp_estacao.left, CLOCKS.esp_estacao.days);
  for (let i = 0; i < CLOCKS.esp_estacao.days; i++) tickClocks(room, (t) => logs.push(t));
  assert.ok(c.clocks.esp_estacao.done);
  assert.ok(logs.some((l) => l.startsWith('⌛')));
  const pv = zoneView(room, false);
  assert.ok(Object.values(pv.cells).every((v) => v.known || v.centre), 'players see only what they know');
  assert.equal(pv.trail, undefined);
  assert.ok(Object.keys(blankZone().cells).length > Object.keys(pv.cells).length);
});

const PORT = 3984;
let srv;
const sockets = [];
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const connect = () => { const s = io(`http://localhost:${PORT}`, { forceNew: true }); sockets.push(s); return s; };
test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '', APP_USER: '' } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => { for (const s of sockets) s.close(); srv.kill(); });

test('live: GM runs the trail, players see only their map', async () => {
  const gm = connect(), pl = connect();
  const room = await emit(gm, 'room:create', { name: 'GM' });
  await emit(gm, 'room:join', room);
  await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  assert.ok((await emit(gm, 'sector:generate', { env: 'esp_estacao', open: true })).ok);
  const g = (await emit(gm, 'trail:get', {})).view;
  assert.ok(g.clocks.esp_estacao && g.trail.diario.where === 'esp_estacao');
  const p = (await emit(pl, 'trail:get', {})).view;
  assert.ok(Object.values(p.cells).some((v) => v.name === LORE.esp_estacao.name && v.known === 2));
  assert.ok(!Object.values(p.cells).some((v) => v.centre), 'centres hidden before the Toca-fitas');
  assert.ok((await emit(pl, 'trail:artifact', { id: 'toca', status: 'found' })).error, 'only the GM');
  await emit(gm, 'trail:artifact', { id: 'toca', status: 'found' });
  const p2 = (await emit(pl, 'trail:get', {})).view;
  assert.equal(Object.values(p2.cells).filter((v) => v.centre).length, 5);
  const before = (await emit(gm, 'trail:get', {})).view;
  assert.ok((await emit(gm, 'trail:outcome', { env: 'esp_estacao', i: 0 })).ok);
  assert.ok((await emit(gm, 'trail:outcome', { env: 'esp_estacao', i: 0 })).error, 'an ending applies once');
  const after = (await emit(gm, 'trail:get', {})).view;
  assert.equal(after.clocks.esp_estacao, undefined, 'the ending closes the clock');
  assert.ok(after.applied['esp_estacao:0'] && !before.applied['esp_estacao:0']);
  assert.ok((await emit(gm, 'trail:threat', { op: 'draw' })).ok);
  assert.ok((await emit(gm, 'trail:get', {})).view.threats.current);
  const ev = await emit(gm, 'trail:event', { where: 'zone' });
  assert.ok(ev.n >= 11 && ev.n <= 66 && ev.name);
  assert.ok((await emit(gm, 'trail:cell', { x: 0, y: 0, known: 1, note: 'ruína' })).ok);
});
