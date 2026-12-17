// The places' story: zone-lore.js (server only), lore:get / lore:moment, the
// cast of the special zones as hidden tokens, and secret labels kept from players.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { LORE, loreFor } from '../zone-lore.js';

const PORT = 3989;
const url = `http://localhost:${PORT}`;
let srv;
const sockets = [];
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const nextState = (s, pred = () => true) => new Promise((r) => {
  const h = (st) => { if (pred(st)) { s.off('state', h); r(st); } };
  s.on('state', h);
});
const connect = () => { const s = io(url, { forceNew: true }); sockets.push(s); return s; };

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '', APP_USER: '' } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => { for (const s of sockets) s.close(); srv.kill(); });

test('every place has a story, and every rumour points to a real place', () => {
  const maps = readdirSync('maps').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  for (const env of maps) {
    const l = LORE[env];
    assert.ok(l, `${env} has lore`);
    assert.ok(l.name && l.arrival && l.goal && l.landmark?.name, env);
    assert.ok(l.objectives.length >= 2, env);
    for (const r of l.rumors) assert.ok(!r.points || LORE[r.points], `${env}: ${r.points}`);
  }
  const player = loreFor('esp_estacao', false);
  assert.equal(player.gm, undefined, 'players never get the GM part');
  assert.ok(loreFor('esp_estacao', true).gm.npcs.length > 0);
});

test('the GM part of the story is never served to the browser', () => {
  const served = readdirSync('public').filter((f) => f.endsWith('.js')).map((f) => readFileSync(path.join('public', f), 'utf8')).join('\n');
  for (const l of Object.values(LORE)) {
    if (!l.gm) continue;
    assert.ok(!served.includes(l.gm.situation.slice(0, 40)), l.name);
    if (l.gm.eden) assert.ok(!served.includes(l.gm.eden.slice(0, 40)), l.name);
  }
});

test('special zone: cast placed hidden, players get the story without secrets', async () => {
  const gm = connect(), pl = connect();
  const room = await emit(gm, 'room:create', { name: 'GM' });
  await emit(gm, 'room:join', room);
  const seat = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  const opened = await emit(gm, 'sector:generate', { env: 'esp_estacao', open: true });
  assert.ok(opened.ok, JSON.stringify(opened));
  const wait = nextState(pl, (st) => st.tokens.some((t) => t.owner === seat.playerId));
  await emit(pl, 'token:add', { x: 1, y: 72 });
  const st = await wait;
  assert.ok(!st.tokens.some((t) => t.loreNpc), 'players do not see the hidden cast');
  assert.ok(!(st.sector.labels || []).some((l) => l.secret), 'no secret labels for players');

  const gst = await new Promise((r) => { gm.once('state', r); emit(gm, 'chat', { text: '.' }); });
  const cast = gst.tokens.filter((t) => t.loreNpc);
  assert.ok(cast.length >= 3, 'the GM sees the cast');
  assert.ok(cast.every((t) => t.hidden));

  const p = await emit(pl, 'lore:get', { env: 'esp_estacao' });
  assert.equal(p.lore.gm, undefined);
  assert.ok((await emit(pl, 'lore:get', { env: 'esp_castelo' })).error, 'players only read where they are');
  const g = await emit(gm, 'lore:get', { env: 'esp_castelo' });
  assert.ok(g.lore.gm && g.moments.length > 0);

  assert.ok((await emit(pl, 'lore:moment', { id: 'hawk' })).error, 'only the GM plays moments');
  const heard = new Promise((r) => pl.once('lore:moment', r));
  await emit(gm, 'lore:moment', { id: 'hawk' });
  assert.equal((await heard).id, 'hawk');
});

test('Centro de Comando Delta: four floors, the cast hidden below, the story for players', async () => {
  const gm = connect(), pl = connect();
  const room = await emit(gm, 'room:create', { name: 'GM' });
  await emit(gm, 'room:join', room);
  await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  const opened = await emit(gm, 'sector:generate', { env: 'esp_delta', open: true });
  assert.ok(opened.ok, JSON.stringify(opened));
  const gst = await new Promise((r) => { gm.once('state', r); emit(gm, 'chat', { text: '.' }); });
  assert.deepEqual(gst.sector.floors.map((f) => f.level).sort(), [-1, -2, -3, 0]);
  assert.ok(!gst.tokens.some((t) => t.loreNpc), 'nobody waits at the gate');
  const waitDeep = nextState(gm, (st) => st.tokens.some((t) => t.loreNpc));
  assert.ok((await emit(gm, 'sector:floor', { op: 'switch', index: 3 })).ok !== false);
  const deep = await waitDeep;
  const cast = deep.tokens.filter((t) => t.loreNpc);
  assert.equal(cast.length, 4, 'Retzius, Ômegas, Titã and Melvind on the Lower Circle');
  assert.ok(cast.every((t) => t.hidden && t.level === -3));
  const p = await emit(pl, 'lore:get', {});
  assert.equal(p.lore?.name, 'Centro de Comando Delta', JSON.stringify(p));
  assert.ok(!p.lore.gm);
  gm.close(); pl.close();
});
