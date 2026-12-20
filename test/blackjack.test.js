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
  assert.equal(g.phase, 'done');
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

const sync = (s) => new Promise((r) => { s.once('state', r); emit(s, 'chat', { text: '.' }); });
// play hands until one is decided (ties re-deal, standing on whatever comes)
async function playOut(pl) {
  let st = await sync(pl);
  for (;;) {
    if (st.bj.phase === 'next') { const w = nextState(pl, (s) => s.bj && s.bj.id !== st.bj.id); await emit(pl, 'bj:again', {}); st = await w; continue; }
    if (st.bj.phase === 'play') { const w = nextState(pl, (s) => s.bj?.phase !== 'play'); await emit(pl, 'bj:stand', {}); st = await w; continue; }
    if (st.bj.result === 'push') { const w = nextState(pl, (s) => s.bj && s.bj.id !== st.bj.id); await emit(pl, 'bj:again', {}); st = await w; continue; }
    return sync(pl); // the payout lands after the hand's first update
  }
}

test('El Tigre asks first, takes a stake, and pays double or keeps it', async () => {
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  await emit(gm, 'map:settings', { fog: false });
  await emit(gm, 'token:add', { label: 'Dealer', icon: 'dealer', x: 10, y: 5 });
  for (const key of ['chain', 'chain', 'chain']) await emit(pl, 'item:add', { playerId: me.playerId, src: 'gear', key });
  let wait = nextState(pl, (s) => s.tokens.some((t) => t.owner === me.playerId));
  await emit(pl, 'token:add', { x: 2, y: 5 });
  let st = await wait;
  const mine = st.tokens.find((t) => t.owner === me.playerId);
  const dealer = st.tokens.find((t) => t.icon === 'dealer');
  assert.equal(st.bj, null);

  // two squares away: tapping him does nothing; one square away: walking up alone
  // does nothing either, the tap is what makes him ask (no cards yet)
  await emit(pl, 'token:move', { id: mine.id, x: 8, y: 5 });
  assert.match((await emit(pl, 'talk:open', { id: dealer.id })).error, /Walk up/);
  await emit(pl, 'token:move', { id: mine.id, x: 9, y: 6 });
  assert.equal((await sync(pl)).bj, null, 'no automatic trigger');
  wait = nextState(pl, (s) => s.bj);
  assert.ok((await emit(pl, 'talk:open', { id: dealer.id })).dealer);
  st = await wait;
  assert.equal(st.bj.phase, 'ask');
  assert.deepEqual(st.bj.p, []);
  assert.equal(st.bj.left, 1, 'one hand each by default');
  assert.equal((await sync(gm)).bj, null, 'the GM sees no hand of their own');

  // no thanks: he lets you be until you tap him again
  await emit(pl, 'bj:play', { yes: false });
  await emit(pl, 'token:move', { id: mine.id, x: 9, y: 4 });
  assert.equal((await sync(pl)).bj, null);
  wait = nextState(pl, (s) => s.bj);
  await emit(pl, 'talk:open', { id: dealer.id });
  st = await wait;

  // yes: the bet, then the deal
  await emit(pl, 'bj:play', { yes: true });
  st = await sync(pl);
  assert.equal(st.bj.phase, 'bet');
  assert.equal((await emit(pl, 'bj:bet', { items: [] })).error, 'Put at least one item on the table.');
  const bag = st.sheets[me.playerId].items;
  const stake = bag.filter((i) => i.key === 'chain').slice(0, 2);
  assert.ok((await emit(pl, 'bj:bet', { items: stake.map((i) => i.id) })).ok);
  st = await sync(pl);
  assert.equal(st.bj.stake.length, 2);
  const spectator = (await sync(gm)).bj;
  assert.equal(spectator.watching, 'Vanja');
  assert.deepEqual(spectator.p, st.bj.p);
  assert.deepEqual(spectator.d, st.bj.d);
  assert.equal(spectator.deck, undefined);
  assert.equal(spectator.stake[0].id, undefined);
  assert.ok((await emit(gm, 'bj:hit', {})).error);
  assert.ok((await emit(gm, 'bj:stand', {})).error);
  if (st.bj.phase === 'play') { // (a natural on the deal settles at once)
    assert.equal(st.sheets[me.playerId].items.length, bag.length - 2, 'the stake leaves the bag');
    assert.deepEqual(st.bj.d[1], { hidden: true }, 'his second card stays face down');
  }
  st = await playOut(pl);
  assert.ok(!st.bj.d.some((c) => c.hidden), 'cards shown at the end');
  const won = st.bj.result === 'win' || st.bj.result === 'blackjack';
  assert.equal(st.sheets[me.playerId].items.length, bag.length - 2 + (won ? 4 : 0), won ? 'doubled' : 'he keeps it');
  wait = nextState(pl, (s) => !s.bj);
  await emit(pl, 'bj:leave', {});
  await wait;

  // one hand only: back at his table he says no more
  await emit(pl, 'token:move', { id: mine.id, x: 9, y: 5 });
  wait = nextState(pl, (s) => s.bj);
  await emit(pl, 'talk:open', { id: dealer.id });
  st = await wait;
  assert.equal(st.bj.left, 0);
  assert.equal((await emit(pl, 'bj:play', { yes: true })).error, "El Tigre won't deal to you again.");
  await emit(pl, 'bj:leave', {});

  // the GM sets a prize and three hands; a shuffle lets everyone play again
  assert.ok((await emit(pl, 'bj:config', { id: dealer.id, limit: 5 })).error, 'players cannot set him up');
  assert.ok((await emit(gm, 'bj:config', { id: dealer.id, prize: 'gear:nope' })).error);
  await emit(gm, 'bj:config', { id: dealer.id, prize: 'gear:chain', limit: 3 });
  await emit(gm, 'bj:reset', { id: dealer.id });
  wait = nextState(pl, (s) => s.bj);
  await emit(pl, 'talk:open', { id: dealer.id });
  st = await wait;
  assert.equal(st.bj.left, 3);
  assert.equal(st.bj.prize.key, 'chain');
  await emit(pl, 'bj:play', { yes: true });
  st = await sync(pl);
  const n = st.sheets[me.playerId].items.length;
  await emit(pl, 'bj:bet', { items: [st.sheets[me.playerId].items[0].id] });
  st = await playOut(pl);
  const win2 = st.bj.result === 'win' || st.bj.result === 'blackjack';
  assert.equal(st.sheets[me.playerId].items.length, n - 1 + (win2 ? 2 : 0), win2 ? 'stake back plus his prize' : 'he keeps it');
  if (win2) assert.equal(st.bj.won[0].key, 'chain');
  await emit(pl, 'bj:leave', {});

  // a dealer token added without the icon, only his name, still asks
  for (const t of st.tokens.filter((t) => t.icon === 'dealer')) await emit(gm, 'token:remove', { id: t.id });
  await emit(gm, 'token:add', { label: 'El Tigre (vinte-e-um)', x: 14, y: 5 });
  await emit(pl, 'token:move', { id: mine.id, x: 11, y: 5 });
  await emit(pl, 'token:move', { id: mine.id, x: 13, y: 5 });
  st = await sync(pl);
  wait = nextState(pl, (s) => s.bj);
  await emit(pl, 'talk:open', { id: st.tokens.find((t) => t.label.startsWith('El Tigre')).id });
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
  await emit(pl, 'token:move', { id: mine.id, x: 9, y: 5 });
  wait = nextState(pl, (s) => s.bj);
  await emit(pl, 'talk:open', { id: st.tokens.find((t) => t.icon === 'dealer').id });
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

test('resources go on the table too, and bullets make it best of three', async () => {
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  await emit(gm, 'map:settings', { fog: false });
  await emit(gm, 'token:add', { label: 'Dealer', icon: 'dealer', x: 10, y: 5 });
  let st = await sync(gm);
  const dealer = st.tokens.find((t) => t.icon === 'dealer');
  await emit(gm, 'bj:config', { id: dealer.id, limit: 0 });
  await emit(gm, 'loot:res', { to: me.playerId, res: { water: 6, grub: 2, bullets: 10 } });
  let wait = nextState(pl, (s) => s.tokens.some((t) => t.owner === me.playerId));
  await emit(pl, 'token:add', { x: 6, y: 5 });
  st = await wait;
  const mine = st.tokens.find((t) => t.owner === me.playerId);
  const sit = async () => {
    await emit(pl, 'token:move', { id: mine.id, x: 9, y: 5 });
    const w = nextState(pl, (s) => s.bj);
    await emit(pl, 'talk:open', { id: dealer.id });
    await w;
    await emit(pl, 'bj:play', { yes: true });
  };

  // water, grub and booze: 4 at most; never more than you have
  await sit();
  assert.equal((await emit(pl, 'bj:bet', { res: { water: 5 } })).error, 'At most {n} of each.');
  assert.equal((await emit(pl, 'bj:bet', { res: { grub: 3 } })).error, 'You do not have that much.');
  assert.equal((await emit(pl, 'bj:bet', { res: { bullets: 11 } })).error, 'You do not have that much.');

  // a plain resource bet: one hand, doubled on a win
  assert.ok((await emit(pl, 'bj:bet', { res: { water: 4 } })).ok);
  st = await sync(pl);
  if (st.bj.phase === 'play') assert.equal(st.sheets[me.playerId].res.water, 2, 'the stake leaves the sheet');
  assert.equal(st.bj.bo3, null);
  st = await playOut(pl);
  assert.equal(st.sheets[me.playerId].res.water, st.bj.match === 'win' ? 10 : 2);
  await emit(pl, 'bj:leave', {});

  // bullets on the table: best of three, he only pays once someone has two hands
  await sit();
  const water = (await sync(pl)).sheets[me.playerId].res.water;
  assert.ok((await emit(pl, 'bj:bet', { res: { bullets: 10, water: 1 } })).ok);
  st = await sync(pl);
  assert.ok(st.bj.bo3, 'bullets make it best of three');
  if (st.bj.phase === 'play') assert.deepEqual([st.bj.bo3.p, st.bj.bo3.d, st.sheets[me.playerId].res.bullets], [0, 0, 0]);
  st = await playOut(pl);
  const { p, d } = st.bj.bo3;
  assert.ok(Math.max(p, d) === 2 && Math.min(p, d) <= 1, `a match ends at two hands: ${p} x ${d}`);
  assert.equal(st.bj.match, p === 2 ? 'win' : 'lose');
  assert.equal(st.sheets[me.playerId].res.bullets, p === 2 ? 20 : 0);
  assert.equal(st.sheets[me.playerId].res.water, water - 1 + (p === 2 ? 2 : 0));
  await emit(pl, 'bj:leave', {});

  // walking out mid-match forfeits it
  await sit();
  await emit(gm, 'loot:res', { to: me.playerId, res: { bullets: 3 } });
  const before = (await sync(pl)).sheets[me.playerId].res.bullets;
  await emit(pl, 'bj:bet', { res: { bullets: 3 } });
  await emit(pl, 'bj:leave', {});
  st = await sync(pl);
  assert.equal(st.bj, null);
  assert.equal(st.sheets[me.playerId].res.bullets, before - 3);
  gm.close(); pl.close();
});

test('El Tigre keeps one seat across concurrent taps and reconnects', async t => {
  const gm = io(url), a = io(url), b = io(url);
  t.after(() => [gm,a,b].forEach(s => s.close()));
  const room = await emit(gm, 'room:create', { name: 'GM' });
  await emit(gm, 'room:join', room);
  const seats = await Promise.all([a,b].map((s,i) => emit(s,'room:join',{code:room.code,name:'Player '+i})));
  await emit(gm,'map:settings',{fog:false});
  await emit(gm,'token:add',{label:'Dealer',icon:'dealer',x:3,y:3});
  await emit(a,'token:add',{x:2,y:3});
  await emit(b,'token:add',{x:4,y:3});
  const {id} = (await sync(gm)).tokens.find(t => t.icon === 'dealer');
  const results = await Promise.all([a,b].map(s => emit(s,'talk:open',{id})));
  assert.equal(results.filter(r => r.dealer).length,1);
  const i = results.findIndex(r => r.dealer);
  const active = [a,b][i], viewer = [a,b][1-i];
  await emit(active,'bj:play',{yes:true});
  const before = (await sync(viewer)).bj;
  assert.equal(before.watching,'Player '+i);
  active.disconnect();
  active.connect();
  await emit(active,'room:join',{...seats[i],code:room.code});
  assert.equal((await sync(active)).bj.id,before.id);
  await emit(active,'bj:leave',{});
  assert.ok((await emit(viewer,'talk:open',{id})).dealer);
});
