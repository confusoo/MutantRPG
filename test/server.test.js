import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';

const PORT = 3999;
const url = `http://localhost:${PORT}`;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const nextState = (s, pred = () => true) => new Promise((r) => { const h = (st) => { if (pred(st)) { s.off('state', h); r(st); } }; s.on('state', h); });

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')) } });
  await new Promise((r) => srv.stdout.once('data', r));
});
test.after(() => srv.kill());

test('GM and player share a table with permissions, fog and pushes', async () => {
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  assert.match(room.code, /^[A-Z2-9]{5}$/);
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const joined = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  assert.ok(joined.ok);

  // player cannot do GM things
  assert.equal((await emit(pl, 'map:settings', { fog: false })).error, 'Only the GM can do that.');

  // hidden GM token not visible to player; fogged token not visible either
  await emit(gm, 'token:add', { label: 'Ghoul', x: 2, y: 2, hidden: true });
  await emit(gm, 'token:add', { label: 'Rat', x: 5, y: 5 });
  let wait = nextState(pl, (s) => s.tokens.some((t) => t.owner === joined.playerId));
  await emit(pl, 'token:add', { x: 1, y: 1 });
  let st = await wait;
  assert.deepEqual(st.tokens.map((t) => t.label), ['Vanja']);
  wait = nextState(pl, (s) => s.tokens.length === 2);
  await emit(gm, 'fog:set', { cells: [[5, 5]], reveal: true });
  st = await wait;
  assert.ok(st.tokens.some((t) => t.label === 'Rat'));

  // player cannot move GM token
  const rat = st.tokens.find((t) => t.label === 'Rat');
  assert.ok((await emit(pl, 'token:move', { id: rat.id, x: 0, y: 0 })).error);

  // roll + push applies trauma to sheet
  wait = nextState(pl, (s) => s.log.some((e) => e.type === 'roll'));
  await emit(pl, 'roll', { base: 12, skill: 0, gear: 0, attr: 'str', label: 'Force' });
  st = await wait;
  const roll = st.log.find((e) => e.type === 'roll');
  assert.equal(roll.base.length, 12);
  wait = nextState(pl, (s) => s.log.find((e) => e.id === roll.id)?.pushed);
  await emit(pl, 'roll:push', { id: roll.id });
  st = await wait;
  const pushed = st.log.find((e) => e.id === roll.id);
  const sheet = st.sheets[joined.playerId];
  assert.equal(sheet.mp, pushed.trauma);
  assert.equal(sheet.dmg.str, Math.min(3, pushed.trauma));
  assert.ok((await emit(pl, 'roll:push', { id: roll.id })).error);

  // secret GM roll hidden from player
  const gwait = nextState(gm, (s) => s.log.some((e) => e.secret));
  wait = nextState(pl);
  await emit(gm, 'roll', { base: 1, secret: true });
  assert.ok((await gwait).log.some((e) => e.secret));
  st = await wait;
  assert.ok(!st.log.some((e) => e.secret));

  // player cannot edit someone else's sheet
  assert.ok((await emit(pl, 'sheet:update', { playerId: room.playerId, sheet: {} })).error);
  gm.close(); pl.close();
});
