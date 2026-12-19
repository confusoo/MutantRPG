import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { toRelay } from '../public/voice-ui.js';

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

test('the GM talks as an NPC to everyone or to one player only', async () => {
  const gm = io(url), a = io(url), b = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const pa = await emit(a, 'room:join', { code: room.code, name: 'Vanja' });
  await emit(b, 'room:join', { code: room.code, name: 'Rudi' });

  assert.ok((await emit(a, 'voice:open', {})).error, 'a player cannot open the channel');
  assert.ok((await emit(gm, 'voice:talk', { on: true })).error, 'nothing to talk on yet');

  const readyA = next(a, 'voice:ready'), readyB = next(b, 'voice:ready');
  assert.ok((await emit(gm, 'voice:open', {})).ok);
  const { gm: gmSid } = await readyA;
  await readyB;
  assert.equal(gmSid, gm.id);

  // handshake goes player -> GM with the player id, and GM -> that socket only
  const hello = next(gm, 'voice:sig');
  a.emit('voice:sig', { data: { type: 'hello' } });
  const h = await hello;
  assert.equal(h.from, a.id);
  assert.equal(h.pid, pa.playerId);
  const offer = next(a, 'voice:sig');
  const notB = none(b, 'voice:sig');
  gm.emit('voice:sig', { to: a.id, data: { type: 'offer', sdp: 'x' } });
  assert.deepEqual((await offer).data, { type: 'offer', sdp: 'x' });
  await notB;

  // a late player asks and is told where the GM is
  const late = next(b, 'voice:ready');
  b.emit('voice:hello?');
  assert.equal((await late).gm, gm.id);

  // "voices in the head": only Vanja hears it
  const onA = next(a, 'voice:talk'), quietB = none(b, 'voice:talk');
  await emit(gm, 'voice:talk', { on: true, to: pa.playerId });
  assert.deepEqual(await onA, { on: true, solo: true });
  await quietB;

  // the server relay only reaches a relay socket that is being spoken to
  a.emit('voice:relay');
  b.emit('voice:relay');
  await next(gm, 'voice:sig');
  await new Promise((r) => setTimeout(r, 100));
  const pcmA = next(a, 'voice:pcm'), noPcmB = none(b, 'voice:pcm');
  gm.emit('voice:pcm', new Int16Array([1, 2, 3]).buffer);
  assert.deepEqual([...new Int16Array(new Uint8Array(await pcmA).buffer)], [1, 2, 3]);
  await noPcmB;
  const fake = none(gm, 'voice:pcm');
  a.emit('voice:pcm', new Int16Array([9]).buffer);
  await fake;

  // switching to everyone tells Rudi; stopping tells both
  const onB = next(b, 'voice:talk');
  await emit(gm, 'voice:talk', { on: true, to: null });
  assert.deepEqual(await onB, { on: true, solo: false });
  const offA = next(a, 'voice:talk'), offB = next(b, 'voice:talk');
  await emit(gm, 'voice:talk', { on: false });
  assert.equal((await offA).on, false);
  assert.equal((await offB).on, false);

  // the GM leaving closes the channel
  const closed = next(a, 'voice:closed');
  gm.disconnect();
  await closed;
  a.disconnect(); b.disconnect();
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
