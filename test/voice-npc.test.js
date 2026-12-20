import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { toRelay, sensGain, gateLevel } from '../public/voice-ui.js';

const PORT = 3982;
const url = `http://localhost:${PORT}`;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const next = (s, ev, ms = 1500) =>
  new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('no ' + ev)), ms); s.once(ev, (d) => { clearTimeout(t); res(d); }); });
const none = (s, ev, ms = 300) =>
  new Promise((res, rej) => { const f = () => rej(new Error('unexpected ' + ev)); s.once(ev, f); setTimeout(() => { s.off(ev, f); res(); }, ms); });

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '', APP_USER: '' } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());

test('relay audio is resampled to 16 kHz 16-bit', () => {
  const carry = { t: 0 };
  const a = toRelay(new Float32Array(480).fill(0.5), 48000, carry);
  assert.equal(a.length, 160);
  assert.ok(Math.abs(a[0] - 16384) < 2);
  assert.ok(toRelay(new Float32Array(441).fill(-1), 44100, { t: 0 }).every((v) => v === -32767));
});

test('sensitivity maps to gain and gate level', () => {
  assert.equal(sensGain(0.5), 1);
  assert.ok(sensGain(0) < 0.3 && sensGain(1) > 3.9);
  assert.ok(gateLevel(1) < gateLevel(0.5) && gateLevel(0.5) < gateLevel(0));
});

test('any player can talk with effects to everyone or to one player only', async (t) => {
  const gm = io(url), a = io(url), b = io(url);
  t.after(() => [gm, a, b].forEach((s) => s.disconnect()));
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const pa = await emit(a, 'room:join', { code: room.code, name: 'Vanja' });
  const pb = await emit(b, 'room:join', { code: room.code, name: 'Rudi' });

  assert.ok((await emit(a, 'voice:talk', { on: true })).error, 'nothing to talk on yet');

  // Vanja (a player, not the GM) opens the channel; the GM and Rudi hear about it
  const readyGm = next(gm, 'voice:ready'), readyB = next(b, 'voice:ready');
  assert.ok((await emit(a, 'voice:open', {})).ok);
  const r = await readyGm;
  await readyB;
  assert.equal(r.from, a.id);
  assert.equal(r.name, 'Vanja');

  // listener -> speaker handshake, then speaker -> that listener only
  const hello = next(a, 'voice:sig');
  b.emit('voice:sig', { to: a.id, data: { type: 'hello' } });
  const h = await hello;
  assert.equal(h.from, b.id);
  assert.equal(h.pid, pb.playerId);
  const offer = next(b, 'voice:sig'), notGm = none(gm, 'voice:sig');
  a.emit('voice:sig', { to: b.id, data: { type: 'offer', sdp: 'x' } });
  assert.deepEqual((await offer).data, { type: 'offer', sdp: 'x' });
  await notGm;
  // two listeners cannot signal each other (neither is a speaker)
  const quiet = none(gm, 'voice:sig');
  b.emit('voice:sig', { to: gm.id, data: { type: 'hello' } });
  await quiet;

  // a late arrival asks and is told who is open
  const late = next(gm, 'voice:ready');
  gm.emit('voice:hello?');
  assert.equal((await late).from, a.id);

  // only the GM hears it
  const onGm = next(gm, 'voice:talk'), quietB = none(b, 'voice:talk');
  await emit(a, 'voice:talk', { on: true, to: room.playerId });
  assert.deepEqual(await onGm, { from: a.id, name: 'Vanja', on: true, solo: true });
  await quietB;

  // the relay only reaches a relay socket that is being spoken to
  gm.emit('voice:relay', { to: a.id });
  b.emit('voice:relay', { to: a.id });
  await next(a, 'voice:sig');
  await new Promise((res) => setTimeout(res, 100));
  const pcmGm = next(gm, 'voice:pcm'), noPcmB = none(b, 'voice:pcm');
  a.emit('voice:pcm', new Int16Array([1, 2, 3]).buffer);
  const got = await pcmGm;
  assert.equal(got.from, a.id);
  assert.deepEqual([...new Int16Array(new Uint8Array(got.buf).buffer)], [1, 2, 3]);
  await noPcmB;
  const fake = none(a, 'voice:pcm');
  gm.emit('voice:pcm', new Int16Array([9]).buffer);
  await fake;

  // switching to everyone tells Rudi; stopping tells both
  const onB = next(b, 'voice:talk');
  await emit(a, 'voice:talk', { on: true, to: null });
  assert.deepEqual(await onB, { from: a.id, name: 'Vanja', on: true, solo: false });
  const offGm = next(gm, 'voice:talk'), offB = next(b, 'voice:talk');
  await emit(a, 'voice:talk', { on: false });
  assert.equal((await offGm).on, false);
  assert.equal((await offB).on, false);

  // the speaker leaving closes only their channel
  const closed = next(b, 'voice:closed'), aid = a.id;
  a.disconnect();
  assert.equal((await closed).from, aid);
  assert.ok(pa.playerId);
});

test('the GM can mute a player\'s voice effects, only the GM', async (t) => {
  const gm = io(url), a = io(url), b = io(url);
  t.after(() => [gm, a, b].forEach((s) => s.disconnect()));
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const pa = await emit(a, 'room:join', { code: room.code, name: 'Vanja' });
  await emit(b, 'room:join', { code: room.code, name: 'Rudi' });
  assert.ok((await emit(b, 'voice:mute', { pid: pa.playerId, on: true })).error, 'players cannot mute');
  assert.ok((await emit(a, 'voice:open', {})).ok);
  await emit(a, 'voice:talk', { on: true });
  const cut = next(b, 'voice:talk'), mutes = next(a, 'voice:mutes');
  assert.ok((await emit(gm, 'voice:mute', { pid: pa.playerId, on: true })).ok);
  assert.equal((await cut).on, false);
  assert.deepEqual((await mutes).pids, [pa.playerId]);
  assert.equal((await emit(a, 'voice:talk', { on: true })).error, 'muted');
  assert.equal((await emit(a, 'voice:open', {})).error, 'muted');
  const un = next(a, 'voice:mutes');
  await emit(gm, 'voice:mute', { pid: pa.playerId, on: false });
  assert.deepEqual((await un).pids, []);
  assert.ok((await emit(a, 'voice:open', {})).ok);
});

test('player calls isolate tables and invalidate departed participants', async (t) => {
  const a = io(url), b = io(url), c = io(url);
  t.after(() => [a,b,c].forEach(s => s.disconnect()));
  const room = await emit(a, 'room:create', { name: 'GM' });
  const other = await emit(c, 'room:create', { name: 'GM' });
  for (const [s, code] of [[a, room.code], [b, room.code], [c, other.code]]) {
    await emit(s, 'room:join', { code, name: 'Player' });
  }
  async function join(s) {
    const started = next(s, 'call:start');
    s.emit('call:join');
    return started;
  }
  const id = await join(a);
  const peer = next(a, 'call:peer');
  const target = await join(b);
  assert.equal((await peer).id, target);
  await join(c);
  const signal = { to: target, type: 'offer', data: 'test' };
  const received = next(b, 'call:signal');
  a.emit('call:signal', signal);
  assert.equal((await received).from, id);
  const left = next(b, 'call:left');
  a.emit('call:leave');
  assert.equal(await left, id);
  const quiet = none(b, 'call:signal');
  c.emit('call:signal', signal);
  a.emit('call:signal', signal);
  await quiet;
});
