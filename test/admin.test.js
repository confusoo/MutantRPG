import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { hashPassword } from '../auth.js';

const PORT = 3994;
const url = `http://localhost:${PORT}`;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '', APP_USER: '', ADMIN_PASS_HASH: hashPassword('boss-pass') } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());
process.on('exit', () => srv?.kill());

test('admin lists, deletes and blocks games', async () => {
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  const other = await emit(gm, 'room:create', { name: 'Ana' });

  assert.equal((await fetch(`${url}/api/admin/rooms`)).status, 401, 'needs the admin password');
  assert.equal((await fetch(`${url}/api/admin/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"pass":"nope"}' })).status, 401);
  const login = await fetch(`${url}/api/admin/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"pass":"boss-pass"}' });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const H = { cookie, 'content-type': 'application/json' };

  // a sound counts toward the room's space
  const snd = await fetch(`${url}/api/rooms/${room.code}/sounds?name=Boom`, { method: 'POST', headers: { 'content-type': 'audio/mpeg', 'x-player-id': room.playerId, 'x-key': room.key }, body: Buffer.alloc(5000, 1) });
  assert.equal(snd.status, 200);

  let list = await (await fetch(`${url}/api/admin/rooms`, { headers: H })).json();
  const r = list.rooms.find((x) => x.code === room.code);
  assert.equal(list.rooms.length, 2);
  assert.equal(r.openedBy, 'Gus');
  assert.deepEqual(r.players, ['Vanja']);
  assert.equal(r.online, 2);
  assert.ok(r.bytes.sounds >= 5000 && r.bytes.total > r.bytes.sounds);

  // deleting sends everyone in that game home and frees the sound
  const closed = new Promise((res) => pl.once('room:closed', res));
  assert.equal((await fetch(`${url}/api/admin/rooms/${room.code}`, { method: 'DELETE', headers: H })).status, 200);
  await closed;
  assert.equal((await emit(pl, 'room:join', { code: room.code, name: 'Vanja' })).error, 'No game with that code.');
  list = await (await fetch(`${url}/api/admin/rooms`, { headers: H })).json();
  assert.deepEqual(list.rooms.map((x) => x.code), [other.code]);

  // blocking new games
  await fetch(`${url}/api/admin/settings`, { method: 'POST', headers: H, body: '{"locked":true}' });
  assert.match((await emit(gm, 'room:create', { name: 'X' })).error, /closed/);
  assert.ok((await emit(gm, 'room:join', { code: other.code, playerId: other.playerId, key: other.key })).code, 'old games still open');
  await fetch(`${url}/api/admin/settings`, { method: 'POST', headers: H, body: '{"locked":false}' });
  assert.ok((await emit(gm, 'room:create', { name: 'X' })).code);
  gm.close(); pl.close();
});
