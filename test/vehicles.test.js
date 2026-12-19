import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { dispatch } from '../mesa.js';
import { blankSheet } from '../sheet.js';
import { ensureTable } from '../mesa-core.js';
import { march } from '../conflict.js';
import { itemFrom, sanitizeItem } from '../items.js';
import { moveVehicle, harm, syncVehicles, travel } from '../vehicles.js';
import { VEHICLES, floats, sail, canGo } from '../public/vehicles-data.js';

function game() {
  const r = {
    map: { rows: 20, cols: 20 },
    table: { book: true },
    tokens: {},
    campaign: { phase: 'journey', init: { list: [] }, ark: { projects: [], food: 0, culture: 0, tech: 0, war: 0 } },
    sheets: {},
  };
  for (const [j, key] of ['a', 'b'].entries()) {
    const s = (r.sheets[key] = blankSheet(key));
    s.attrs.agi = 4;
    s.skills.move = 2;
    s.res.booze = 3;
    r.tokens[key] = { id: key, label: key, owner: key, x: 3 + j, y: 5, size: 1 };
  }
  ensureTable(r);
  const send = (who, op, z = {}) => dispatch(r, { id: who, isGM: who === 'gm', name: who }, { seq: r.table.seq, op, ...z });
  const car = (act, who, z = {}) => send(who, 'vehicle', { act, ...z });
  const only = (kind) => Object.values(r.tokens).find((t) => t.veh?.kind === kind);
  return { r, send, car, only };
}

test('every vehicle has the numbers from the rulebook cards', () => {
  assert.deepEqual([VEHICLES.car.bonus, VEHICLES.car.armor, VEHICLES.car.res, VEHICLES.car.seats], [3, 3, 1, 4]);
  assert.deepEqual([VEHICLES.steamcar.bonus, VEHICLES.steamcar.armor, VEHICLES.steamcar.res], [1, 3, 3]);
  assert.deepEqual([VEHICLES.moped.bonus, VEHICLES.moped.seats, VEHICLES.moped.fuel], [2, 2, 0.5]);
  assert.deepEqual([VEHICLES.motorboat.bonus, VEHICLES.motorboat.res, VEHICLES.motorboat.seats], [3, 2, 5]);
  assert.equal(VEHICLES.bicycle.fuel, 0);
  assert.ok(VEHICLES.canoe.water && VEHICLES.motorboat.water);
});

test('boats float only on water', () => {
  const tiles = '....' + '.ww.' + '.ww~' + '....';
  assert.ok(floats(tiles, 4, 4, 1, 1, 2));
  assert.ok(!floats(tiles, 4, 4, 0, 0, 1));
  const reach = sail(tiles, 4, 4, { x: 1, y: 1, size: 1 }, 3);
  assert.ok(reach.has('3,2') && !reach.has('0,0'));
});

test('get in, start the engine, drive, fuel and a found car that needs a Gearhead', () => {
  const { r, car, only } = game();
  assert.throws(() => car('spawn', 'a', { kind: 'car', x: 5, y: 5 }), /Mestre/);
  car('spawn', 'gm', { kind: 'car', x: 5, y: 5, fuel: 1 });
  const v = only('car');
  assert.equal(v.size, 2);
  assert.ok(v.x >= 5, 'not on top of anyone');
  // a step away, then aboard: the first one in takes the wheel
  r.tokens.a.x = v.x - 1;
  r.tokens.a.y = v.y;
  car('board', 'a', { id: v.id });
  assert.equal(r.tokens.a.ride, v.id);
  assert.equal(r.tokens[v.id].veh.driver, 'a');
  assert.equal(r.tokens.a.x, r.tokens[v.id].x, 'the rider sits in the vehicle');
  const V = r.tokens[v.id];
  assert.throws(() => moveVehicle(r, { id: 'a' }, V, V.x + 1, V.y, { step: true, march }), /motor/);
  car('engine', 'a', { id: v.id });
  assert.ok(r.tokens[v.id].veh.engine);
  const W = r.tokens[v.id];
  moveVehicle(r, { id: 'a' }, W, W.x + 1, W.y, { step: true, march });
  assert.equal(r.tokens.a.x, W.x, 'the rider goes along');
  // the passenger cannot steer; the tank takes birita
  r.tokens.b.x = W.x - 1;
  r.tokens.b.y = W.y;
  car('board', 'b', { id: v.id });
  assert.equal(r.tokens[v.id].veh.driver, 'a');
  car('refuel', 'b', { id: v.id, n: 2 });
  assert.equal(r.tokens[v.id].veh.fuel, 3);
  assert.equal(r.sheets.b.res.booze, 1);
  assert.throws(() => car('board', 'b', { id: v.id }), /outro veículo/);
  car('leave', 'b', { id: v.id });
  assert.ok(!r.tokens.b.ride);

  // a car from the Zone: on the map, but its engine needs a Jury-rig first
  const it = itemFrom('artifact', 'car', () => 3, 'car1');
  it.understood = true;
  r.sheets.b.items.push(it);
  assert.ok(it.dead);
  r.tokens.b.x = 15;
  r.tokens.b.y = 15;
  car('park', 'b', { item: it.id });
  const found = Object.values(r.tokens).find((t) => t.veh?.item === it.id);
  assert.ok(found);
  assert.throws(() => car('park', 'b', { item: it.id }), /já está no mapa/);
  car('board', 'b', { id: found.id });
  assert.throws(() => car('engine', 'b', { id: found.id }), /Engenhoqueiro/);
});

test('damage takes the Gear Bonus down one step per Resilience; armor shields the riders', () => {
  const { r, car, only } = game();
  car('spawn', 'gm', { kind: 'steamcar', x: 10, y: 10 });
  const v = only('steamcar');
  // Resilience 3: two points dent it, the third costs a step
  harm(r, v, 2);
  assert.equal(v.veh.bonus, 1);
  assert.equal(v.veh.hits, 2);
  harm(r, v, 1);
  assert.equal(v.veh.bonus, 0);
  assert.ok(!canGo(v), 'broken down');
  car('set', 'gm', { id: v.id, fix: true });
  assert.equal(r.tokens[v.id].veh.bonus, 1);
  // the GM's damage roll goes through the armor first
  const out = car('damage', 'gm', { id: v.id, n: 1, armor: false });
  assert.match(out, /sofre 1 de dano/);
});

test('the item and the vehicle stay in step (the workbench repairs the item)', () => {
  const { r, car } = game();
  const it = sanitizeItem({ key: 'moped', kind: 'vehicle', name: 'Moped', pt: 'Mobilete', bonus: 2, src: 'artifact' }, 'mp1');
  r.sheets.a.items.push(it);
  car('park', 'a', { item: it.id });
  const v = Object.values(r.tokens).find((t) => t.veh?.item === 'mp1');
  harm(r, v, 1);
  assert.equal(r.sheets.a.items[0].bonus, 1, 'damage reaches the inventory item');
  r.sheets.a.items[0].bonus = 2; // a Gearhead fixed it at the bench
  syncVehicles(r);
  assert.equal(v.veh.bonus, 2);
  car('stow', 'a', { id: v.id });
  assert.ok(!r.tokens[v.id]);
});

test('combat: getting in costs a manoeuvre, driving doubles each one, then running someone down', () => {
  const { r, send, car, only } = game();
  car('spawn', 'gm', { kind: 'car', x: 6, y: 5, fuel: 2 });
  const v = only('car');
  r.tokens.a.x = v.x - 1;
  r.tokens.a.y = v.y;
  r.tokens.b.x = 12;
  r.tokens.b.y = 5;
  send('gm', 'begin', { ids: ['a', 'b'] });
  // make it a's turn
  if (r.table.fight.active !== 'a') send('b', 'next');
  car('board', 'a', { id: v.id });
  assert.equal(r.table.fight.turn.a.moves, 0, 'boarding took the manoeuvre');
  car('engine', 'a', { id: v.id });
  assert.equal(r.table.fight.turn.a.action, false, 'the engine took the action');
  // next round: one manoeuvre drives four squares
  send('a', 'next');
  send('b', 'next');
  if (r.table.fight.active !== 'a') send('b', 'next');
  const V = r.tokens[v.id];
  const x0 = V.x;
  for (let i = 1; i <= 4; i++) moveVehicle(r, { id: 'a' }, V, x0 + i, V.y, { step: true, march });
  assert.equal(r.table.fight.turn.a.moves, 0);
  assert.equal(r.table.fight.turn.a.action, true, 'four squares for a single manoeuvre');
  // touching b now: run b down
  r.tokens.b.x = V.x + 2;
  r.tokens.b.y = V.y;
  send('a', 'attack', { kind: 'ram', to: 'b' });
  const q = r.table.fight.pending;
  assert.equal(q.kind, 'ram');
  send('b', 'respond', { id: q.id, defend: false });
  const a = r.table.fight.pending.attack;
  assert.equal(a.gear.length, 3, 'the car adds its three gear dice');
  assert.equal(a.damage, 1);
  send('a', 'resolve', { id: q.id, list: [] });
  assert.equal(r.table.fight.last.kind, 'ram');
});

test('the group drives into the next sector and spends fuel', () => {
  const { r, car, only } = game();
  car('spawn', 'gm', { kind: 'moped', x: 8, y: 8, fuel: 1 });
  const v = only('moped');
  r.tokens.a.x = v.x - 1;
  r.tokens.a.y = v.y;
  car('board', 'a', { id: v.id });
  const to = { id: 'S2', cols: 20, rows: 20, start: { x: 2, y: 2 }, floors: [{ level: 0, start: { x: 2, y: 2 } }], floor: 0 };
  const lines = [];
  travel(r, null, to, (t) => lines.push(t));
  const V = r.tokens[v.id];
  assert.equal(V.sector, 'S2');
  assert.equal(V.veh.fuel, 0.5);
  assert.match(lines[0], /atravessou/);
  // empty tank: it stays behind and the rider walks
  V.veh.fuel = 0;
  travel(r, to, { ...to, id: 'S3' }, (t) => lines.push(t));
  assert.equal(r.tokens[v.id].sector, 'S2');
  assert.ok(!r.tokens.a.ride);
  assert.match(lines.at(-1), /ficou para trás/);
});

// ---- through the socket server: keys steer the vehicle ----
const PORT = 3987;
const url = `http://localhost:${PORT}`;
const emit = (s, ev, p) => new Promise((res) => s.emit(ev, p, res));
const sync = (s) => new Promise((res) => { s.once('state', res); emit(s, 'chat', { text: '.' }); });
// the next state that shows what we wait for (other updates may arrive first)
async function until(s, ok) {
  for (let i = 0; i < 20; i++) {
    const st = await sync(s);
    if (ok(st)) return st;
  }
  throw new Error('state never came');
}

test('the driver walks the vehicle with the keys; passengers cannot', async () => {
  const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '', APP_USER: '' } });
  await new Promise((res) => srv.stdout.on('data', (d) => String(d).includes('running') && res()));
  const gm = io(url), pl = io(url);
  try {
    const room = await emit(gm, 'room:create', { name: 'Mestre' });
    await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
    await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
    await emit(gm, 'map:settings', { fog: false });
    await emit(pl, 'token:add', { x: 2, y: 2 });
    let st = await sync(gm);
    const mesa = async (s, z) => { const now = await sync(s); return emit(s, 'mesa', { seq: now.table.seq, op: 'vehicle', ...z }); };
    assert.ok((await mesa(gm, { act: 'spawn', kind: 'bicycle', x: 3, y: 2 })).ok);
    st = await until(pl, (x) => x.tokens.some((t) => t.veh));
    const bike = st.tokens.find((t) => t.veh);
    const me = st.tokens.find((t) => t.owner === st.me);
    assert.ok((await mesa(pl, { act: 'board', id: bike.id })).ok);
    // the rider's own token id steers the bike (no motor to start)
    const res = await emit(pl, 'token:move', { id: me.id, x: bike.x + 1, y: bike.y, dir: 'right', step: true });
    assert.ok(!res?.error, res?.error);
    st = await until(pl, (x) => x.tokens.find((t) => t.id === bike.id)?.x === bike.x + 1);
    const b2 = st.tokens.find((t) => t.id === bike.id);
    assert.equal(b2.x, bike.x + 1);
    assert.equal(st.tokens.find((t) => t.id === me.id).x, b2.x);
  } finally {
    gm.close();
    pl.close();
    srv.kill();
  }
});

test('headlights light a cone ahead in dynamic sight', async () => {
  const { beam, beamCells } = await import('../public/vehicles-data.js');
  const { currentLight } = await import('../sectors.js');
  const car = { id: 'car', x: 2, y: 10, size: 2, dir: 'right', veh: { kind: 'car', engine: true, bonus: 3 } };
  assert.equal(beam({ ...car, veh: { ...car.veh, engine: false } }), null, 'off: no light');
  assert.equal(beam({ ...car, veh: { kind: 'bicycle', engine: false, bonus: 2 } }), null, 'no motor: no light');
  const open = () => true;
  const cells = new Set(beamCells(car, 5, 40, 40, open));
  assert.ok(cells.has('12,10'), 'lights ten squares ahead');
  assert.ok(!cells.has('0,10'), 'nothing behind');
  assert.ok(!cells.has('3,2'), 'nothing to the side');
  // a wall blocks the beam
  const walled = beamCells(car, 5, 40, 40, (x0, y0, x, y) => x <= 6);
  assert.ok(!walled.includes('9,10'));
  // the server's dynamic light for the rider includes the cone
  const room = {
    map: { cols: 40, rows: 40, dynamicLight: true, lightRadius: 5, sectorId: null },
    tokens: { car: { ...car, owner: null }, me: { id: 'me', owner: 'p', x: 2, y: 10, size: 1, ride: 'car' } },
  };
  const lit = currentLight(room, { id: 'p', isGM: false });
  assert.equal(lit['12,10'], 1);
  room.tokens.car.veh.engine = false;
  assert.equal(currentLight(room, { id: 'p', isGM: false })['12,10'], undefined);
});

test('a flashlight in hand lights further the way the mutant faces', async () => {
  const { handBeam, holdsLight } = await import('../public/vehicles-data.js');
  const { currentLight } = await import('../sectors.js');
  const { slotFits } = await import('../items.js');
  const lamp = { key: 'flashlight', slot: 'off' };
  assert.ok(slotFits({ key: 'flashlight', kind: 'artifact' }, 'off'), 'held in a hand');
  assert.ok(holdsLight({ items: [lamp] }));
  assert.ok(!holdsLight({ items: [{ ...lamp, slot: '' }] }), 'in the backpack: off');
  const me = { id: 'me', owner: 'p', x: 10, y: 10, size: 1, dir: 'up' };
  assert.equal(handBeam(me, { items: [] }), null);
  const room = {
    map: { cols: 40, rows: 40, dynamicLight: true, lightRadius: 5, sectorId: null },
    tokens: { me }, sheets: { p: { items: [lamp] } },
  };
  const lit = currentLight(room, { id: 'p', isGM: false });
  assert.equal(lit['10,1'], 1, 'nine squares ahead');
  assert.equal(lit['10,19'], undefined, 'not behind');
  assert.equal(lit['19,10'], undefined, 'not to the side');
  room.sheets.p.items[0].slot = '';
  assert.equal(currentLight(room, { id: 'p', isGM: false })['10,1'], undefined, 'put away: only the round light');
});

test('GM controls a car without a character, lights obey the driver, cars cannot talk', async () => {
  const {beam} = await import('../public/vehicles-data.js');
  const {isNpc} = await import('../talk.js');
  const {r,car,only} = game();
  car('spawn','gm',{kind:'car',x:5,y:5,fuel:2});
  const {id,x,y} = only('car');
  assert.equal(isNpc(r.tokens[id]),false);
  car('engine','gm',{id});
  assert.ok(beam(r.tokens[id]));
  car('lights','gm',{id});
  assert.equal(beam(r.tokens[id]),null);
  assert.ok(r.tokens[id].veh.engine);
  assert.throws(()=>car('lights','b',{id}),/dirige/);
  Object.assign(r.tokens.a,{x:x-1,y});
  car('board','a',{id});
  car('lights','a',{id});
  assert.ok(beam(r.tokens[id]));
  car('engine','gm',{id});
  assert.equal(beam(r.tokens[id]),null);
  assert.equal(r.tokens[id].veh.driver,'a');
});

test('Ferrugem requires a real key for the driver only and rechecks ignition', () => {
  const {r,car,only}=game();
  car('spawn','gm',{kind:'car',x:5,y:5});
  const v=only('car'), ref={id:v.id};
  v.veh.keyRequired=true;
  Object.assign(r.tokens.a,{x:v.x-1,y:v.y});
  Object.assign(r.tokens.b,{x:v.x-1,y:v.y+1});
  assert.throws(()=>car('board','a',ref),/Chave/);
  const key=itemFrom('gear','arkkey',null,'key');
  r.sheets.a.items.push(key);
  car('board','a',ref);
  car('board','b',ref);
  r.sheets.a.items.pop();
  assert.throws(()=>car('engine','a',ref),/Chave/);
  r.sheets.a.items.push(key);
  car('engine','a',ref);
  assert.equal(only('car').veh.engine,true);
});
