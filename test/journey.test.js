// Journeys between places (journey.js): costs, seats, the road and arriving.
import test from 'node:test';
import assert from 'node:assert/strict';
import { quote, pay, roadSector, legsBetween, colsFor, FOOT_X } from '../journey.js';
import { ensureTrail } from '../trail.js';
import { blankSheet } from '../sheet.js';
import { solid, reachable } from '../sector-rules.js';
import { VEHICLES } from '../public/vehicles-data.js';

function room(withCar) {
  const r = {
    map: { cols: 20, rows: 20, sectorId: 'a' },
    sectors: { a: { id: 'a', env: 'arca', templateId: 'arca', cols: 20, rows: 20 } },
    campaign: { sector: { rot: 0 } },
    tokens: {}, sheets: {},
  };
  for (const k of ['p1', 'p2']) {
    const s = (r.sheets[k] = blankSheet(k));
    s.res.grub = 12; s.res.water = 12;
    r.tokens[k] = { id: k, label: k, owner: k, x: 2, y: 2, size: 1, sector: 'a' };
  }
  ensureTrail(r);
  Object.values(r.campaign.zone.cells).find((c) => c.env === 'campo').known = 1; // heard of
  if (withCar) {
    r.tokens.car = { id: 'car', x: 2, y: 3, size: 2, sector: 'a', veh: { kind: 'car', pt: 'Automóvel', bonus: 3, bonusMax: 3, prot: 3, protMax: 3, dmg: 0, res: 1, seats: 4, fuel: 3, engine: true, driver: 'p1', riders: ['p1', 'p2'] } };
    r.tokens.p1.ride = r.tokens.p2.ride = 'car';
  }
  return r;
}

test('seats: moped two, car four', () => {
  assert.equal(VEHICLES.moped.seats, 2);
  assert.equal(VEHICLES.car.seats, 4);
});

test('on foot costs ten times what the car does, per leg', () => {
  const foot = quote(room(false), 'campo');
  assert.equal(foot.legs, legsBetween('5,4', '6,5'));
  assert.equal(foot.walkers.length, 2);
  assert.equal(foot.walkers[0].grub + foot.walkers[0].water, FOOT_X * foot.legs);
  assert.equal(foot.vehicles.length, 0);
  const car = quote(room(true), 'campo');
  assert.equal(car.walkers.length, 0);
  assert.equal(car.vehicles[0].fuel, 1 * car.legs);
  assert.equal(FOOT_X * VEHICLES.car.fuel, foot.walkers[0].grub + foot.walkers[0].water);
  assert.ok(car.ok);
});

test('quote blocks what cannot go, and pay takes fuel and rations', () => {
  const r = room(true);
  r.tokens.car.veh.fuel = 0;
  assert.match(quote(r, 'campo').problems[0], /combustível/);
  r.tokens.car.veh.fuel = 2;
  const q = quote(r, 'campo');
  pay(r, q);
  assert.equal(r.tokens.car.veh.fuel, 2 - q.vehicles[0].fuel);
  const f = room(false), fq = quote(f, 'campo');
  pay(f, fq);
  assert.equal(f.sheets.p1.res.grub, 12 - fq.walkers[0].grub);
  assert.equal(f.sheets.p1.res.water, 12 - fq.walkers[0].water);
  assert.ok(quote(f, 'ruinas_intactas').error, 'nobody has heard of it');
  assert.ok(quote(f, 'ruinas_intactas', true).legs >= 1);
});


test('every player gathered by a sector switch is charged, even from another floor', () => {
  const r = room(false);
  r.sectors.a.floors = [{ level: 0 }, { level: 1 }];
  r.tokens.p2.level = 1;
  const q = quote(r, 'campo');
  assert.equal(q.walkers.length, 2);
  assert.deepEqual(new Set(q.walkers.map((w) => w.id)), new Set(['p1', 'p2']));
  assert.ok(pay(r, q));
  for (const id of ['p1', 'p2']) {
    assert.equal(r.sheets[id].res.grub, 12 - q.walkers.find((w) => w.id === id).grub);
    assert.equal(r.sheets[id].res.water, 12 - q.walkers.find((w) => w.id === id).water);
  }
});

test('payment is atomic when a resource changes after the quote', () => {
  const r = room(false);
  const q = quote(r, 'campo');
  r.sheets.p2.res.water = 0;
  assert.equal(pay(r, q), false);
  assert.equal(r.sheets.p1.res.grub, 12);
  assert.equal(r.sheets.p1.res.water, 12);
});

test('stale ride flags do not make a traveler free', () => {
  const r = room(false);
  r.tokens.p2.ride = 'vehicle-that-does-not-exist';
  const q = quote(r, 'campo');
  assert.equal(q.walkers.length, 2);
  assert.ok(q.ok);
});

test('the road is long enough to drive and open from end to end', () => {
  for (const legs of [1, 3, 8]) for (const seed of [1, 7, 99, 12345]) {
    const s = roadSector({ legs, toName: 'X', seed });
    assert.equal(s.cols, colsFor(legs));
    const eff = solid(s.tiles, s.cols);
    const reach = reachable(eff, s.cols, s.rows, s.start, 0);
    assert.ok([...reach.keys()].some((k) => Number(k.split(',')[0]) >= s.cols - 3), `walkable ${legs}/${seed}`);
    const wide = reachable(eff, s.cols, s.rows, { ...s.start, size: 2 }, 0);
    assert.ok([...wide.keys()].some((k) => Number(k.split(',')[0]) >= s.cols - 4), `a car fits ${legs}/${seed}`);
  }
});


import { registerJourney } from './journey.js';
function setup(){
 const r=room(true), h={};
 r.sectors.a.journey={manifest:[{id:'p1'},{id:'p2'}],to:'campo'};
 r.tokens.car.x=18;
 const j=registerJourney((k,opt,f)=>h[k]=f,{broadcast(){},addLog(){},sectors:{openEnv:()=> 'b',switchTo:(r,id)=>r.map.sectorId=id}});
 return {r,h,j};
}
test('vehicle reaches exit',()=>{const {j,r}=setup();assert.ok(j.arrived(r));assert.equal(r.map.sectorId,'b')});
test('combat blocks automatic arrival',()=>{const {j,r}=setup();r.table={fight:{}};delete r.tokens.p1.ride;r.tokens.p1.x=18;assert.equal(j.arrived(r),false)});

test('pending job keeps the convoy on the road',()=>{const {j,r}=setup();r.table={jobs:{p1:{}}};assert.equal(j.arrived(r),false)});
test('legacy saves can arrive without a manifest',()=>{const {j,r}=setup();delete r.sectors.a.journey.manifest;assert.ok(j.arrived(r))});
test('unrelated driver cannot finish travel',()=>{const {j,r}=setup();r.sectors.a.journey.manifest=[{id:'p2'}];assert.equal(j.arrived(r),false)});

// ---- through the server: a car goes to the next place along the road ----
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
const PORT = 3983;
const emit = (s, ev, p) => new Promise((res) => s.emit(ev, p, res));
const sync = (s) => new Promise((res) => { s.once('state', res); emit(s, 'chat', { text: '.' }); });

test('live: the group drives the road and arrives at the destination', async () => {
  const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '', APP_USER: '' } });
  await new Promise((res) => srv.stdout.on('data', (d) => String(d).includes('running') && res()));
  const url = `http://localhost:${PORT}`, gm = io(url), pl = io(url);
  try {
    const room = await emit(gm, 'room:create', { name: 'Mestre' });
    await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
    await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
    await emit(gm, 'map:settings', { fog: false });
    assert.ok((await emit(gm, 'atlas:open', { env: 'povoado', open: true })).ok);
    await emit(pl, 'token:add', { x: 2, y: 2 });
    const mesa = async (s, z) => { const now = await sync(s); return emit(s, 'mesa', { seq: now.table.seq, op: 'vehicle', ...z }); };
    assert.ok((await mesa(gm, { act: 'spawn', kind: 'bicycle', x: 3, y: 2 })).ok);
    let st = await sync(pl);
    const bike = st.tokens.find((t) => t.veh), me = st.tokens.find((t) => t.owner === st.me);
    const bd = await mesa(pl, { act: 'board', id: bike.id }); assert.ok(bd.ok, JSON.stringify(bd));
    // a place nobody heard of: refused for players, free for the GM
    assert.ok((await emit(pl, 'journey:go', { env: 'campo' })).error);
    const q = await emit(gm, 'journey:quote', { env: 'campo' });
    assert.ok(q.quote.legs >= 1 && q.quote.vehicles[0].rations === q.quote.legs);
    assert.ok((await emit(gm, 'journey:go', { env: 'campo', free: true })).ok);
    st = await sync(pl);
    assert.match(st.sector.name, /Estrada para/);
    assert.equal(st.sector.journey.legs, q.quote.legs);
    // ride a few squares along the road, then the GM drops the bike at the far end
    let cur = st.tokens.find((t) => t.id === bike.id);
    for (let i = 0; i < 3; i++) {
      await emit(pl, 'token:move', { id: me.id, x: cur.x + 1, y: cur.y, dir: 'right', step: true });
      st = await sync(pl);
      cur = st.tokens.find((t) => t.id === bike.id) || cur;
    }
    assert.ok(cur.x > bike.x, 'the rider drove');
    assert.ok(st.sector.journey, 'still on the road');
    const far = st.sector.journey.cols - 2;
    await emit(gm, 'token:move', { id: bike.id, x: far, y: cur.y });
    st = await sync(pl);
    assert.ok(!st.sector.journey, 'arrived');
    assert.equal(st.sector.templateId, 'campo');
  } finally {
    gm.close(); pl.close(); srv.kill();
  }
});
