import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { hashPassword } from '../auth.js';

const PORT = 3998;
const url = `http://localhost:${PORT}`;
let srv;
test.before(async () => {
  srv = spawn('node', ['server.js'], {
    env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), APP_USER: 'mutant', APP_PASS_HASH: hashPassword('s3cret#'), SESSION_SECRET: 'x'.repeat(40) },
  });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());

const login = (user, pass) => fetch(`${url}/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ user, pass }) });

test('pages and sockets need a login', async () => {
  const home = await fetch(url + '/?room=ABCDE', { redirect: 'manual' });
  assert.equal(home.status, 302);
  assert.equal(home.headers.get('location'), '/login.html?room=ABCDE');
  assert.equal((await fetch(url + '/app.js')).status, 401);
  assert.equal((await fetch(url + '/login.html')).status, 200);

  assert.equal((await login('mutant', 'wrong')).status, 401);
  assert.equal((await login('other', 's3cret#')).status, 401);

  const s = io(url, { reconnection: false, transports: ['polling'] });
  const err = await new Promise((r) => s.on('connect_error', r));
  assert.ok(err);
  s.close();

  const ok = await login('mutant', 's3cret#');
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(url + '/app.js', { headers: { cookie } })).status, 200);
  const s2 = io(url, { reconnection: false, extraHeaders: { cookie }, transports: ['polling'] });
  await new Promise((r, j) => { s2.on('connect', r); s2.on('connect_error', j); });
  s2.close();

  // tampered cookie is rejected
  assert.equal((await fetch(url + '/app.js', { headers: { cookie: cookie.slice(0, -2) + 'xx' } })).status, 401);
});
