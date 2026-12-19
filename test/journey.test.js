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


import { registerJourney, playerView, sweepRoad, roadGuard, pending } from '../journey.js';
function setup(){
 const r=room(true), h={};
 r.sectors.a.journey={manifest:[{id:'p1'},{id:'p2'}],to:'campo'};
 r.tokens.car.x=18; r.sectors.b={id:'b',name:'B',cols:10,rows:10,tiles:'.'.repeat(100),start:{x:1,y:1}};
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
// Earlier broadcasts can still be in flight on another player's socket.
let marker = 0;
const sync = (s) => new Promise((res, reject) => {
  const text = 'sync-' + ++marker;
  const timer = setTimeout(() => { s.off('state', read); reject(new Error(text)); }, 5000);
  function read(state) {
    if (!state.log.some(entry => entry.text === text)) return;
    clearTimeout(timer);
    s.off('state', read);
    res(state);
  }
  s.on('state', read);
  emit(s, 'chat', { text });
});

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
    assert.ok((await mesa(gm, { act: 'spawn', kind: 'bicycle', x: 2, y: 70 })).ok);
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

// ---- PR A: approval, privacy, one debit, recovery ----
function handlers(r, extra = {}) {
  const h = {}, logs = [];
  let n = 0;
  registerJourney((k, _o, f) => (h[k] = f), {
    broadcast() {}, addLog: (_r, l) => logs.push(l.args?.text || l.text), uid: () => 'id' + ++n,
    sectors: { hasEnv: () => false, openEnv: () => 'b', switchTo: (rm, id) => { rm.map.sectorId = id; } }, ...extra,
  });
  return { h, logs };
}
const gmP = { id: 'gm', isGM: true }, pl = (id) => ({ id, name: id });
function foot() {
  const r = room(false);
  r.map.sectorId = 'a';
  r.players = { p1: {}, p2: {}, gm: {} };
  return r;
}
const propose = (h, r, who = 'p1') => h['journey:propose'](r, pl(who), { env: 'campo' });

test('a request is repeated safely and approved only with the revision the GM saw', () => {
  const r = foot(), { h } = handlers(r);
  const a = propose(h, r), b = propose(h, r);
  assert.ok(a.id && b.existing && b.id === a.id);
  const pend = h['journey:pending'](r, gmP).proposals[0];
  assert.equal(pend.changed, false);
  assert.match(h['journey:go'](r, gmP, { id: a.id }).error, /Revise/); // no revision, no approval
  r.sheets.p2.res.grub = 11; // something changed after the GM looked
  const stale = h['journey:go'](r, gmP, { id: a.id, rev: pend.quote.rev });
  assert.ok(stale.changed && stale.error);
  assert.equal(r.sheets.p1.res.grub, 12, 'nothing was charged');
  const fresh = h['journey:pending'](r, gmP).proposals[0];
  assert.ok(h['journey:go'](r, gmP, { id: a.id, rev: fresh.quote.rev }).ok);
});

test('two GM tabs approving the same request pay once and make one road', () => {
  const r = foot(), { h } = handlers(r);
  const { id } = propose(h, r);
  const rev = h['journey:pending'](r, gmP).proposals[0].quote.rev;
  const first = h['journey:go'](r, gmP, { id, rev });
  r.map.sectorId = 'a'; // the second tab still sees the old map
  const second = h['journey:go'](r, gmP, { id, rev });
  assert.ok(first.ok && second.ok && second.already);
  assert.equal(second.tripId, first.tripId);
  assert.equal(Object.values(r.sectors).filter((s) => s.journey).length, 1);
  const q = quote(foot(), 'campo');
  assert.equal(r.sheets.p1.res.grub, 12 - q.walkers[0].grub, 'one debit');
});

test('requests expire when the map changes or a fight starts', () => {
  const r = foot(), { h } = handlers(r);
  propose(h, r);
  r.table = { fight: {} };
  assert.equal(pending(r).length, 0);
  r.table = {};
  propose(h, r);
  r.map.sectorId = 'other';
  assert.equal(pending(r).length, 0);
});

test('the free waiver covers payment only', () => {
  const r = foot(), { h } = handlers(r);
  r.sheets.p2.res.grub = 0; // payment shortage: waivable
  assert.ok(h['journey:go'](r, gmP, { env: 'campo', free: true }).ok);
  assert.equal(r.sheets.p1.res.grub, 12, 'waived trips are not charged');
  const c = foot(), hc = handlers(c).h;
  c.tokens.car = { id: 'car', x: 2, y: 3, size: 2, sector: 'a', veh: { kind: 'car', pt: 'Automóvel', bonus: 0, bonusMax: 3, prot: 3, protMax: 3, dmg: 0, res: 1, seats: 4, fuel: 3, engine: true, driver: 'p1', riders: ['p1'] } };
  c.tokens.p1.ride = 'car';
  const res = hc['journey:go'](c, gmP, { env: 'campo', free: true });
  assert.match(res.error, /quebrado/); // a broken car cannot travel, free or not
  c.tokens.car.veh.bonus = 3; c.tokens.car.veh.driver = null;
  assert.match(hc['journey:go'](c, gmP, { env: 'campo', free: true }).error, /motorista/);
});

test('players only get their own itemized cost', () => {
  const r = foot();
  r.sheets.p2.res.water = 0;
  const q = quote(r, 'campo');
  const v1 = playerView(q, 'p1');
  assert.deepEqual(v1.own, q.need.p1);
  assert.equal(v1.walkers.find((w) => w.name === 'p2').grub, undefined);
  assert.ok(v1.walkers.find((w) => w.name === 'p1').grub > 0);
  assert.ok(!JSON.stringify(v1).includes('tem 0'), 'no detail of what p2 owns');
  assert.ok(v1.problems.some((x) => /Alguém do grupo/.test(x)));
  assert.equal(v1.need, undefined);
  assert.equal(v1.from, undefined);
});

test('stranded vehicles and drops go to the origin, with fuel and condition', () => {
  const r = foot();
  r.sectors.a.start = { x: 3, y: 3 };
  r.sectors.a.tiles = '.'.repeat(400);
  const road = { id: 'rd', journey: { fromId: 'a' } };
  r.sectors.rd = road;
  r.tokens.bike = { id: 'bike', size: 1, sector: 'rd', x: 9, y: 9, veh: { kind: 'bicycle', pt: 'Bicicleta', bonus: 2, bonusMax: 2, fuel: 0, riders: ['p2'], driver: 'p2' } };
  r.tokens.p2.ride = 'bike';
  r.tokens.crate = { id: 'crate', size: 1, sector: 'rd', x: 5, y: 5, label: 'Caixa' };
  r.tokens.car = { id: 'car', size: 2, sector: 'rd', x: 6, y: 6, veh: { kind: 'car', pt: 'Automóvel', bonus: 3, bonusMax: 3, fuel: 2.5, riders: [], driver: null } };
  const { left } = sweepRoad(r, road, r.sectors.a);
  assert.equal(left.length, 3);
  for (const id of ['bike', 'crate', 'car']) assert.equal(r.tokens[id].sector, 'a');
  assert.equal(r.tokens.car.veh.fuel, 2.5);
  assert.equal(r.tokens.bike.veh.riders.length, 0);
  assert.equal(r.tokens.p2.ride, undefined);
});

test('a failed arrival leaves the road playable; map switches and deletes are guarded', () => {
  const r = foot(), { h } = handlers(r, { sectors: { hasEnv: () => false, openEnv: () => null, switchTo: (rm, id) => { rm.map.sectorId = id; } } });
  r.sectors.rd = { id: 'rd', journey: { fromId: 'a', to: 'campo', toName: 'Campo' } };
  r.map.sectorId = 'rd';
  assert.match(h['journey:arrive'](r, gmP).error, /continua na estrada/);
  assert.equal(r.map.sectorId, 'rd');
  assert.ok(r.sectors.rd);
  assert.ok(roadGuard(r, 'sector:switch', { id: 'a' }));
  assert.ok(roadGuard(r, 'sector:delete', { id: 'a' }), 'origin is protected');
  assert.ok(roadGuard(r, 'atlas:open', { open: true }));
  assert.equal(roadGuard(r, 'atlas:open', {}), '');
});

test('arriving by road sweeps what is left and logs it once', () => {
  const r = foot(), { h, logs } = handlers(r);
  r.sectors.b = { id: 'b', name: 'Campo', cols: 10, rows: 10, tiles: '.'.repeat(100), start: { x: 1, y: 1 } };
  r.sectors.a.tiles = '.'.repeat(400); r.sectors.a.start = { x: 3, y: 3 };
  r.sectors.rd = { id: 'rd', journey: { fromId: 'a', to: 'campo', toName: 'Campo', tripId: 't1' } };
  r.map.sectorId = 'rd';
  r.tokens.car = { id: 'car', size: 2, sector: 'rd', x: 6, y: 6, veh: { kind: 'car', pt: 'Automóvel', bonus: 3, bonusMax: 3, fuel: 2, riders: [], driver: null } };
  assert.ok(h['journey:arrive'](r, gmP).ok);
  assert.equal(r.sectors.rd, undefined);
  assert.equal(r.tokens.car.sector, 'a');
  assert.equal(logs.filter((l) => /chega/.test(l)).length, 1);
});

import { crossing, departure, exitOf } from '../departure.js';
import { loadAtlasSector, ENVIRONMENTS } from '../sectors.js';
import { effective } from '../sector-rules.js';

test('every atlas entry reaches its exit and a car fits through the Ark gate', () => {
  for (const env of Object.keys(ENVIRONMENTS)) {
    const s = loadAtlasSector(env), gate = exitOf(s);
    const cells = effective(s.tiles,s.cols,s.walls,s.camp);
    const walk = reachable(cells,s.cols,s.rows,s.start,0);
    assert.ok(walk.has((gate.x+Math.floor(gate.w/2))+','+(gate.y+Math.floor(gate.h/2))),env);
    if (env==='arca') assert.ok(reachable(cells,s.cols,s.rows,{...s.start,size:2},0).has('0,45'));
  }
});

for (const car of [false,true]) test('two players cross and confirm once '+(car?'in one car':'on foot'),()=>{
  const r = room(car), {h} = handlers(r), p = pl('p1');
  Object.assign(r.sectors.a,{start:{x:63,y:47},rows:144,cols:160,floors:[{level:0}],floor:0});
  r.campaign.zone.purchased=true;
  Object.values(r.campaign.zone.cells).find(c=>c.env==='campo').charted=true;
  const q = h['journey:quote'](r,p,{env:'campo'}).quote;
  const go = extra => h['journey:go'](r,p,{env:'campo',rev:q.rev,tripKey:'one',...extra});
  assert.ok(go().error);
  const cross = (t,y) => {
    const before = {x:1,y,size:t.size};
    Object.assign(t,{x:0,y});
    crossing(r,t,before);
  };
  if (car) {
    r.tokens.car.veh.engine=false;
    cross(r.tokens.car,45);
    assert.ok(go().error);
    r.tokens.car.veh.engine=true;
    assert.ok(go().error);
    cross(r.tokens.car,45);
  } else {
    cross(r.tokens.p1,45);
    assert.match(go().error,/p2/);
    cross(r.tokens.p2,46);
  }
  assert.ok(departure(r,p).ready);
  assert.ok(go({free:true}).error);
  assert.ok(go({rev:'stale'}).changed);
  const result=go();
  assert.ok(result.ok,JSON.stringify(result));
  assert.equal(r.sectors[r.map.sectorId].journey.manifest.length,2);
  go();
  if (car) assert.equal(r.tokens.car.veh.fuel,3-q.vehicles[0].fuel);
  else for (const id of ['p1','p2']) assert.equal(r.sheets[id].res.grub,12-q.own.grub);
});

test('live: driver and passenger depart the Ark in one car with the shared chart', async () => {
  const port = 4378;
  const srv = spawn('node',['server.js'],{env:{...process.env,PORT:port,DATA_DIR:mkdtempSync(path.join(tmpdir(),'zt-gate-')),DB_HOST:'',APP_USER:''}});
  await new Promise(resolve=>srv.stdout.on('data',d=>String(d).includes('running') && resolve()));
  const [gm,driver,passenger] = Array.from({length:3},()=>io('http://localhost:'+port));
  try {
    const room = await emit(gm,'room:create',{name:'Mestre'});
    await emit(gm,'room:join',room);
    const a = await emit(driver,'room:join',{code:room.code,name:'Ana'});
    const b = await emit(passenger,'room:join',{code:room.code,name:'Bia'});
    await emit(gm,'map:settings',{fog:false,dynamicLight:false});
    await emit(driver,'token:add',{x:4,y:5});
    await emit(gm,'token:add',{label:'Cronista Nilo',icon:'scribe',x:5,y:5});
    await emit(gm,'res:set',{playerId:a.playerId,res:{bullets:2}});
    assert.ok((await emit(driver,'trail:buy',{})).ok);
    await emit(passenger,'token:add',{x:6,y:5});
    await emit(gm,'atlas:open',{env:'arca',open:true,stock:false});
    await emit(gm,'trail:place',{x:6,y:5,env:'campo'});
    const st = await sync(gm);
    const token = seat=>st.tokens.find(t=>t.owner===seat.playerId).id;
    for (const [seat,y] of [[a,45],[b,46]]) await emit(gm,'token:move',{id:token(seat),x:3,y});
    const vehicle = async (socket,act,data) => {
      const result = await emit(socket,'mesa',{op:'vehicle',seq:(await sync(socket)).table.seq,act,...data});
      assert.ok(result.ok,JSON.stringify(result));
    };
    await vehicle(gm,'spawn',{kind:'car',x:1,y:45,fuel:3});
    const car = (await sync(gm)).tokens.find(t=>t.veh?.kind==='car' && !t.veh.keyRequired);
    const id = car.id;
    assert.equal(car.x,1);
    await vehicle(driver,'board',{id});
    await vehicle(passenger,'board',{id});
    await vehicle(gm,'engine',{id});
    const env = 'campo';
    const {quote} = await emit(passenger,'journey:quote',{env});
    const go = () => emit(passenger,'journey:go',{env,rev:quote.rev,tripKey:'car-trip'});
    assert.ok((await go()).error);
    const move = await emit(driver,'token:move',{id,x:0,y:45,dir:'left',step:true});
    assert.ok(!move.error,JSON.stringify(move));
    await vehicle(gm,'lights',{id});
    assert.equal((await sync(passenger)).sector.departure.ready,true);
    const res = await go();
    assert.ok(res.ok,JSON.stringify(res));
    const road = await sync(driver);
    assert.equal(road.sector.journey.to,env);
    const v = road.tokens.find(t=>t.id===id).veh;
    assert.deepEqual(v.riders,[token(a),token(b)]);
    assert.equal(v.driver,token(a));
    assert.equal(v.lights,false);
    assert.equal(v.fuel,2);
  } finally {
    gm.close(); driver.close(); passenger.close(); srv.kill();
  }
});
