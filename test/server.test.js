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
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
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

  // Rot point: adds Rot, rolls one die per Rot point, 1s become Strength damage
  wait = nextState(pl, (s) => s.log.some((e) => e.type === 'ones' && e.rot));
  await emit(pl, 'rot:gain', {});
  st = await wait;
  const rotRoll = st.log.find((e) => e.type === 'ones' && e.rot);
  assert.equal(st.sheets[joined.playerId].rot, 1);
  assert.equal(rotRoll.vals.length, 1);

  // threat roll is GM-only and secret by default
  assert.ok((await emit(pl, 'threat', { level: 3 })).error);
  wait = nextState(pl);
  const tw = nextState(gm, (s) => s.log.some((e) => e.type === 'threat'));
  await emit(gm, 'threat', { level: 3, night: true, artifacts: true });
  assert.equal((await tw).log.find((e) => e.type === 'threat').vals.length, 6);
  assert.ok(!(await wait).log.some((e) => e.type === 'threat'));

  // initiative: D6 each, highest first; GM-only guide data hidden from players
  await emit(gm, 'init:set', { list: [{ name: 'A' }, { name: 'B' }, { name: 'C' }] });
  wait = nextState(pl, (s) => s.campaign.init.round === 1);
  await emit(gm, 'init:draw', {});
  st = await wait;
  const vals = st.campaign.init.list.map((x) => x.value);
  assert.deepEqual(vals, [...vals].sort((a, b) => b - a));
  assert.ok(vals.every((v) => v >= 1 && v <= 6));
  assert.equal(st.campaign.bookmarks, undefined);

  // rulebook: GM can upload, player gets 403
  const pdf = Buffer.from('%PDF-1.4 fake');
  const up = await fetch(`${url}/api/rooms/${room.code}/book`, { method: 'POST', headers: { 'content-type': 'application/pdf', 'x-player-id': joined.playerId, 'x-key': joined.key }, body: pdf });
  assert.equal(up.status, 403);
  const ok = await fetch(`${url}/api/rooms/${room.code}/book`, { method: 'POST', headers: { 'content-type': 'application/pdf', 'x-player-id': room.playerId, 'x-key': room.key }, body: pdf });
  assert.equal(ok.status, 200);
  assert.equal((await fetch(`${url}/api/rooms/${room.code}/book?pid=${joined.playerId}&key=${joined.key}`)).status, 403);
  assert.equal((await fetch(`${url}/api/rooms/${room.code}/book?pid=${room.playerId}&key=${room.key}`)).status, 200);
  gm.close(); pl.close();
});

test('book room prevents duplicate orders and stale edits, and restores the same seat', async (t) => {
  const gm = io(url),
    pl = io(url),
    again = io(url);
  t.after(() => [gm, pl, again].forEach((s) => s.close()));
  const room = await emit(gm, 'room:create', { name: 'GM', book: true });
  await emit(gm, 'room:join', room);
  const seat = await emit(pl, 'room:join', { code: room.code, name: 'B' });
  const who = seat.playerId;
  assert.ok((await emit(pl, 'mesa', { seq: 0, op: 'grant', who, bullets: 50 })).error);
  assert.ok((await emit(gm, 'mesa', { seq: 0, op: 'grant', who, bullets: 5 })).ok);
  await emit(gm, 'mesa', { seq: 1, op: 'price', key: 'water', price: 1, left: 1 });
  const buy = () => emit(pl, 'mesa', { seq: 2, op: 'order', key: 'water', cost: 1 });
  assert.match((await buy()).error, /Mercante/);
  const added = nextState(gm, st => st.tokens.some(t => t.label === 'Mercante'));
  await emit(gm, 'token:add', { label:'Mercante', x:3, y:3 });
  const merchant = (await added).tokens.find(t => t.label === 'Mercante');
  assert.equal(merchant.icon, 'merchant');
  const visit = () => emit(pl, 'merchant:open', {id:merchant.id});
  assert.ok((await visit()).error); // fog
  await emit(gm, 'fog:set', {cells:[[3,3]], reveal:true});
  assert.ok((await visit()).ok);
  await emit(pl, 'merchant:close');
  assert.ok((await buy()).error);
  assert.ok((await visit()).ok);
  await emit(gm, 'token:update', {id:merchant.id,hidden:true});
  await emit(gm, 'token:update', {id:merchant.id,hidden:false});
  assert.ok((await buy()).error);
  assert.ok((await visit()).ok);
  const orders = await Promise.all([buy(), buy()]);
  assert.equal(orders.filter((x) => x.ok).length, 1);
  await emit(gm, 'mesa', { seq: 3, op: 'start' });
  assert.ok((await emit(pl, 'sheet:update', { playerId: who, seq: 2, sheet: { xp: 99 } })).error);
  await emit(pl, 'sheet:update', { playerId: who, seq: 4, sheet: { name: 'B', xp: 88, mp: 88 } });
  pl.close();
  const st = nextState(again);
  await emit(again, 'room:join', seat);
  const state = await st;
  assert.equal(state.me, who);
  assert.equal(state.sheets[who].xp, 0);
  assert.equal(state.sheets[who].mp, 0);
  assert.equal(state.sheets[who].res.water, 2);
  assert.equal(state.sheets[who].res.bullets, 4);
  assert.deepEqual(state.table.stock, {});
  assert.equal(state.table.merchant, null);
  const opened = nextState(again, st => st.table.merchant === merchant.id);
  await emit(again,'merchant:open',{id:merchant.id});
  assert.equal((await opened).table.stock.water.left, 0);
});

test('Dog Handler can place one separate dog and move it without granting access to another player', {timeout: 6000}, async (t) => {
  const gm = io(url), pl = io(url), other = io(url);
  t.after(() => [gm, pl, other].forEach(s => s.close()));
  const room = await emit(gm, 'room:create', { name: 'GM' });
  await emit(gm, 'room:join', room);
  const { playerId } = await emit(pl, 'room:join', { code: room.code, name: 'Sol' });
  await emit(other, 'room:join', { code: room.code, name: 'Eco' });
  const dog = { icon: 'companion', x: 2, y: 2 };
  assert.ok((await emit(pl, 'token:add', dog)).error);
  assert.ok((await emit(pl, 'sheet:update', { playerId, sheet: { role:'Dog Handler' } })).ok);
  await emit(pl, 'token:add', { ...dog, icon: 'doghandler' });
  const state = nextState(pl, st => st.tokens.length === 2);
  assert.ok((await emit(pl, 'token:add', dog)).ok);
  const tokens = (await state).tokens;
  const pet = tokens.find(x => x.handler === playerId);
  assert.equal(pet.icon, 'companion');
  assert.equal(pet.owner, null);
  assert.ok(pet.x !== 2 || pet.y !== 2);
  assert.ok((await emit(pl, 'token:add', dog)).error);
  const move = { id: pet.id, x: 4, y: 3 };
  assert.ok((await emit(other, 'token:move', move)).error);
  assert.ok((await emit(pl, 'token:move', move)).ok);
  const after = nextState(pl, st => st.tokens.length === 1);
  await emit(pl, 'sheet:update', { playerId, sheet: { role: 'Boss' } });
  assert.equal((await after).tokens[0].owner, playerId);
});

test(
  'Dynamic sight isolates seats, follows movement and restores the original fog',
  { timeout: 10000 },
  async (t) => {
    const gm = io(url),
      a = io(url),
      b = io(url);
    t.after(() => [gm, a, b].forEach((s) => s.close()));
    const room = await emit(gm, 'room:create', { name: 'GM' });
    await emit(gm, 'room:join', room);
    const seat = await emit(a, 'room:join', { code: room.code, name: 'João' });
    await emit(b, 'room:join', { code: room.code, name: 'Hudson' });
    const settings = { dynamicLight: true, lightRadius: 3, arkNight: true };
    assert.ok((await emit(a, 'map:settings', settings)).error);
    for (const lightRadius of [0, 31, 1.5, '5'])
      assert.ok((await emit(gm, 'map:settings', { lightRadius })).error);
    // the GM's ack can arrive before the player's own copy of that update
    await emit(gm, 'fog:set', { cells: [[23, 15]], reveal: true });
    await emit(a, 'handout:get', {});
    let wait = nextState(a);
    await emit(gm, 'map:settings', settings);
    const empty = await wait;
    assert.deepEqual(empty.map.revealed, {});
    assert.equal(empty.map.arkNight, true);
    await emit(a, 'token:add', { x: 3, y: 4 });
    await emit(b, 'token:add', { x: 15, y: 4 });
    await emit(gm, 'token:add', { x: 4, y: 4, label: 'Secret', hidden: true });
    // a round trip on each socket: every earlier update has reached it
    await Promise.all([a, b, gm].map((s) => emit(s, 'handout:get', {})));
    const snapshots = Promise.all([a, b, gm].map((s) => nextState(s)));
    await emit(gm, 'token:add', { x: 6, y: 4, label: 'Vigia' });
    const [one, two, all] = await snapshots;
    assert.deepEqual(one.tokens.map((x) => x.label).sort(), ['João', 'Vigia']);
    assert.deepEqual(
      two.tokens.map((x) => x.label),
      ['Hudson'],
    );
    assert.equal(all.tokens.length, 4);
    assert.equal(one.map.revealed['6,4'], 1);
    assert.equal(one.map.revealed['7,4'], undefined);
    assert.equal(two.map.revealed['3,4'], undefined);
    wait = nextState(a);
    await emit(gm, 'map:settings', { lightRadius: 2 });
    assert.equal((await wait).tokens.length, 1);
    const id = one.tokens.find((x) => x.owner === seat.playerId).id;
    wait = nextState(a);
    await emit(a, 'token:move', { id, x: 14, y: 4 });
    const moved = await wait;
    assert.equal(moved.map.revealed['3,4'], undefined);
    assert.equal(moved.map.revealed['14,4'], 1);
    assert.equal(moved.tokens.length, 2);
    wait = nextState(a);
    await emit(gm, 'map:settings', { dynamicLight: false });
    assert.deepEqual((await wait).map.revealed, { '23,15': 1 });
  },
);

test('combat proposals follow the active player without granting control or consuming the turn', {timeout:8000}, async t=>{
  const gm=io(url), a=io(url), b=io(url);
  t.after(()=>[gm,a,b].forEach(s=>s.close()));
  const room=await emit(gm,'room:create',{name:'GM',book:true});
  await emit(gm,'room:join',{code:room.code, playerId:room.playerId,key:room.key});
  const seat=await emit(a,'room:join',{code:room.code,name:'A'});
  await emit(b,'room:join',{code:room.code,name:'B'});
  await emit(gm,'map:settings',{fog:false});
  await emit(a,'token:add',{x:2,y:2});
  const ready=nextState(gm,s=>s.tokens.filter(t=>t.owner).length===2);
  await emit(b,'token:add',{x:5,y:2});
  const st=await ready;
  const ids=st.tokens.filter(t=>t.owner).map(t=>t.id);
  const started=nextState(gm,s=>s.table.fight);
  const result=await emit(gm,'mesa',{op:'begin',ids,seq:st.table.seq});
  assert.equal(result.error,undefined);
  const {table,tokens}=await started;
  const actor=tokens.find(x=>x.id===table.fight.active);
  const [owner,watcher]=actor.owner===seat.playerId?[a,b]:[b,a];
  const msg={fight:table.fight.id,seq:table.seq,actor:actor.id};
  const seen=[];
  gm.on('combat:preview',x=>seen.push(x));
  watcher.emit('combat:preview',{...msg,cell:'1,1'});
  assert.ok((await emit(watcher,'mesa',{op:'next',seq:table.seq})).error);
  const preview=new Promise(resolve=>watcher.once('combat:preview',resolve));
  owner.emit('combat:preview',{...msg,cell:'3,2',secret:'private'});
  assert.deepEqual(await preview,{...msg,x:actor.x,y:actor.y,cell:'3,2'});
  const changed=nextState(gm,s=>s.table.fight.active!==actor.id);
  assert.equal((await emit(owner,'mesa',{op:'next',seq:table.seq})).error,undefined);
  await changed;
  assert.equal(seen.length,1);
});
