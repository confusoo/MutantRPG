import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { handValue, newDeck, deal, hit, stand, gap } from '../blackjack.js';

const C = (...rs) => rs.map((r) => ({ r, s: 'S' }));

test('hand values count aces as 1 or 11', () => {
  assert.equal(handValue(C('A', 'K')), 21);
  assert.equal(handValue(C('A', 'A', '9')), 21);
  assert.equal(handValue(C('A', '5', '9')), 15);
  assert.equal(handValue(C('K', 'Q', '2')), 22);
  assert.equal(newDeck().length, 52);
  assert.equal(new Set(newDeck().map((c) => c.r + c.s)).size, 52);
});

test('a stacked hand plays out by the rules', () => {
  // deal pops from the end: player, dealer, player, dealer, then hits
  const stacked = (cards) => { const g = deal(); g.deck = cards.slice().reverse(); return g; };
  let g = stacked([]); Object.assign(g, { p: C('10', '6'), d: C('10', '7'), phase: 'play', result: null, deck: C('K').reverse() });
  hit(g);
  assert.equal(g.result, 'bust');
  assert.equal(g.phase, 'done');
  g = stacked([]); Object.assign(g, { p: C('10', '9'), d: C('10', '6'), phase: 'play', result: null, deck: C('5') });
  stand(g);
  assert.equal(handValue(g.d), 21);
  assert.equal(g.result, 'lose');
  g = stacked([]); Object.assign(g, { p: C('10', '8'), d: C('10', '6'), phase: 'play', result: null, deck: C('9') });
  stand(g);
  assert.equal(g.result, 'win');
  assert.equal(g.phase, 'choose');
  g = stacked([]); Object.assign(g, { p: C('10', '7'), d: C('10', '7'), phase: 'play', result: null, deck: [] });
  stand(g);
  assert.equal(g.result, 'push');
  assert.equal(gap({ x: 3, y: 3, size: 1 }, { x: 4, y: 4, size: 1 }), 1);
  assert.equal(gap({ x: 3, y: 3, size: 1 }, { x: 5, y: 3, size: 1 }), 2);
  assert.equal(gap({ x: 1, y: 1, size: 2 }, { x: 3, y: 2, size: 1 }), 1);
});

const PORT = 3993;
const url = `http://localhost:${PORT}`;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const nextState = (s, pred = () => true) => new Promise((r) => { const h = (st) => { if (pred(st)) { s.off('state', h); r(st); } }; s.on('state', h); });

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '', APP_USER: '' } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());

test('walking up to the Dealer deals a hand; a win pays out a prize', async () => {
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  await emit(gm, 'map:settings', { fog: false });
  await emit(gm, 'token:add', { label: 'Dealer', icon: 'dealer', x: 10, y: 5 });
  let wait = nextState(pl, (s) => s.tokens.some((t) => t.owner === me.playerId));
  await emit(pl, 'token:add', { x: 2, y: 5 });
  let st = await wait;
  const mine = st.tokens.find((t) => t.owner === me.playerId);
  const dealer = st.tokens.find((t) => t.icon === 'dealer');
  assert.equal(st.bj, null);

  // two squares away: nothing
  await emit(pl, 'token:move', { id: mine.id, x: 8, y: 5 });
  // one square away: he deals
  wait = nextState(pl, (s) => s.bj);
  await emit(pl, 'token:move', { id: mine.id, x: 9, y: 6 });
  st = await wait;
  const gmState = await new Promise((r) => { gm.once('state', r); emit(gm, 'chat', { text: 'hi' }); });
  assert.equal(gmState.bj, null, 'the GM sees no hand of their own');
  assert.equal(st.bj.p.length, 2);
  assert.equal(st.bj.d.length, 2);
  if (st.bj.phase === 'play') {
    assert.deepEqual(st.bj.d[1], { hidden: true }, 'his second card stays face down');
    wait = nextState(pl, (s) => s.bj?.phase !== 'play');
    await emit(pl, 'bj:stand', {});
    st = await wait;
  }
  // replay ties until somebody wins
  while (st.bj.result === 'push') {
    wait = nextState(pl, (s) => s.bj && s.bj.result !== 'push' || s.bj?.phase === 'play');
    await emit(pl, 'bj:again', {});
    st = await wait;
    if (st.bj.phase === 'play') { wait = nextState(pl, (s) => s.bj?.phase !== 'play'); await emit(pl, 'bj:stand', {}); st = await wait; }
  }
  assert.ok(!st.bj.d.some((c) => c.hidden), 'cards shown at the end');
  const before = st.sheets[me.playerId].items.length;
  if (st.bj.phase === 'choose') {
    assert.equal((await emit(pl, 'bj:leave', {})).error, 'Pick your prize first.');
    const reveal = new Promise((r) => pl.once('loot:reveal', r));
    wait = nextState(pl, (s) => !s.bj);
    const res = await emit(pl, 'bj:choose', { prize: 'weapon' });
    assert.equal(res.item.kind, 'weapon');
    assert.equal((await reveal).item.kind, 'weapon');
    st = await wait;
    assert.equal(st.sheets[me.playerId].items.length, before + 1);
  } else {
    wait = nextState(pl, (s) => !s.bj);
    await emit(pl, 'bj:leave', {});
    st = await wait;
  }
  // he won't deal to the same player twice, until the GM shuffles
  await emit(pl, 'token:move', { id: mine.id, x: 7, y: 6 });
  await emit(pl, 'token:move', { id: mine.id, x: 9, y: 4 });
  st = await new Promise((r) => { pl.once('state', r); emit(pl, 'chat', { text: 'again?' }); });
  assert.equal(st.bj, null);
  assert.ok((await emit(pl, 'bj:reset', { id: dealer.id })).error);
  await emit(gm, 'bj:reset', { id: dealer.id });
  await emit(pl, 'token:move', { id: mine.id, x: 7, y: 6 });
  wait = nextState(pl, (s) => s.bj);
  await emit(pl, 'token:move', { id: mine.id, x: 9, y: 5 });
  st = await wait;
  assert.ok(st.bj);
  await emit(pl, 'bj:leave', {});

  // a dealer token added without the icon, only his name, still deals
  for (const t of st.tokens.filter((t) => t.icon === 'dealer')) await emit(gm, 'token:remove', { id: t.id });
  await emit(gm, 'token:add', { label: 'El Tigre (vinte-e-um)', x: 14, y: 5 });
  await emit(pl, 'token:move', { id: mine.id, x: 11, y: 5 });
  wait = nextState(pl, (s) => s.bj);
  await emit(pl, 'token:move', { id: mine.id, x: 13, y: 5 });
  st = await wait;
  assert.equal(st.tokens.find((t) => t.label.startsWith('El Tigre')).icon, 'dealer');
  gm.close(); pl.close();
});

test('El Tigre deals in a room opened in modo Livro too', async () => {
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus', book: true });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  await emit(gm, 'map:settings', { fog: false });
  await emit(gm, 'token:add', { label: 'El Tigre (vinte-e-um)', icon: 'dealer', x: 10, y: 5 });
  let wait = nextState(pl, (s) => s.tokens.some((t) => t.owner === me.playerId));
  await emit(pl, 'token:add', { x: 6, y: 5 });
  const st = await wait;
  assert.equal(st.table.tiger, true, 'on by default');
  const mine = st.tokens.find((t) => t.owner === me.playerId);
  wait = nextState(pl, (s) => s.bj);
  await emit(pl, 'token:move', { id: mine.id, x: 9, y: 5 });
  assert.ok((await wait).bj);
  gm.close(); pl.close();
});

test('a player cannot drop their token on a square another token stands on', async () => {
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  await emit(gm, 'map:settings', { fog: false });
  await emit(gm, 'token:add', { label: 'Chefão', x: 10, y: 5 });
  await emit(gm, 'token:add', { label: 'Ogro', x: 14, y: 5, size: 2 });
  let wait = nextState(pl, (s) => s.tokens.some((t) => t.owner === me.playerId));
  await emit(pl, 'token:add', { x: 6, y: 5 });
  let st = await wait;
  const mine = st.tokens.find((t) => t.owner === me.playerId);
  assert.equal((await emit(pl, 'token:move', { id: mine.id, x: 10, y: 5 })).error, 'That square is taken.');
  const big = st.tokens.find((t) => t.label === 'Ogro');
  if (big.size === 2) assert.ok((await emit(pl, 'token:move', { id: mine.id, x: 15, y: 6 })).error, 'any square of a big token');
  st = await new Promise((r) => { pl.once('state', r); emit(pl, 'chat', { text: 'where am I?' }); });
  assert.deepEqual([st.tokens.find((t) => t.id === mine.id).x, st.tokens.find((t) => t.id === mine.id).y], [6, 5]);
  assert.ok((await emit(pl, 'token:move', { id: mine.id, x: 11, y: 5 })).ok, 'the square next to him is fine');
  const npc = st.tokens.find((t) => t.label === 'Chefão');
  assert.ok((await emit(gm, 'token:move', { id: npc.id, x: 11, y: 5 })).ok, 'the GM can still stack tokens');
  gm.close(); pl.close();
});
