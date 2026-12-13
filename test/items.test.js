import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { ARTIFACTS, SCRAP, rollArtifact, artifactFor, sanitizeItem, load } from '../items.js';

const PORT = 3997;
const url = `http://localhost:${PORT}`;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const nextState = (s, pred = () => true) => new Promise((r) => { const h = (st) => { if (pred(st)) { s.off('state', h); r(st); } }; s.on('state', h); });

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '' } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());
process.on('exit', () => srv?.kill());

test('artifact table covers 111-642 and honors switched-off entries', () => {
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) {
    const n = a * 100 + b * 10 + c;
    if (n < 643) assert.ok(artifactFor(n), `no artifact for ${n}`);
    else assert.equal(artifactFor(n), null);
  }
  assert.equal(SCRAP.length, 36);
  const off = ARTIFACTS.map((x) => x.key).filter((k) => k !== 'katana');
  for (let i = 0; i < 20; i++) assert.equal(rollArtifact(() => 1 + Math.floor(Math.random() * 6), off).key, 'katana');
});

test('load counts heavy, light and rations', () => {
  const items = [sanitizeItem({ weight: 2 }), sanitizeItem({ weight: 0.5 }), sanitizeItem({ weight: 0 })];
  assert.deepEqual(load({ items, res: { grub: 3, water: 2 }, attrs: { str: 4 } }), { used: 3.75, max: 8 });
});

test('loot, reveal, crafting, gear wear, donating to the Ark', async () => {
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  const pid = me.playerId;

  // players can't hand out loot
  assert.ok((await emit(pl, 'loot:roll', { src: 'artifact' })).error);
  const r = await emit(gm, 'loot:roll', { src: 'artifact' });
  assert.ok(r.ok && r.roll >= 111 && r.roll <= 642 && r.key);

  // giving an artifact reveals it to the player only, unknown while the Ark lacks the tech
  const reveal = new Promise((res) => pl.once('loot:reveal', res));
  let st = nextState(pl, (s) => s.sheets[pid].items.length === 1);
  await emit(gm, 'loot:give', { src: 'artifact', key: 'binoculars', to: pid });
  const rv = await reveal;
  assert.equal(rv.item.key, 'binoculars');
  assert.equal(rv.item.understood, false);
  let s = await st;
  assert.equal(s.campaign.loot, undefined, 'loot settings are GM-only');

  // scrap with resources goes to the counters
  st = nextState(pl, (x) => x.sheets[pid].res.grub === 1);
  await emit(gm, 'loot:give', { src: 'scrap', key: 'grub', to: pid });
  await st;

  // only a Gearhead can jury-rig
  st = nextState(pl, (x) => x.sheets[pid].items.length === 3);
  for (const k of ['springs', 'pipe']) await emit(gm, 'loot:give', { src: 'scrap', key: k, to: pid });
  s = await st;
  const scrap = s.sheets[pid].items.filter((i) => i.kind === 'scrap').map((i) => i.id);
  assert.equal((await emit(pl, 'roll', { base: 3, job: { type: 'craft', recipe: 'machete', scrap } })).error, 'Only the Gearhead can jury-rig.');
  st = nextState(pl, (x) => x.sheets[pid].role === 'Gearhead');
  await emit(pl, 'sheet:update', { playerId: pid, sheet: { ...s.sheets[pid], role: 'Gearhead', items: [] } });
  s = await st;
  assert.equal(s.sheets[pid].items.length, 3, 'a sheet save never wipes items');

  // craft with lots of dice: success, scrap used up
  st = nextState(pl, (x) => x.log.some((e) => e.job));
  await emit(pl, 'roll', { base: 12, skill: 0, attr: 'wit', label: 'Build', job: { type: 'craft', recipe: 'machete', scrap } });
  s = await st;
  const jobRoll = s.log.find((e) => e.job);
  st = nextState(pl, (x) => x.log.find((e) => e.id === jobRoll.id).job.done);
  await emit(pl, 'job:finish', { id: jobRoll.id });
  s = await st;
  const done = s.log.find((e) => e.id === jobRoll.id).job;
  const items = s.sheets[pid].items;
  assert.equal(items.filter((i) => i.kind === 'scrap').length, 0);
  if (jobRoll.successes > 0) {
    assert.equal(done.result.ok, true);
    const machete = items.find((i) => i.key === 'machete');
    assert.ok(machete.bonus >= 2 && machete.bonus <= 4);
    // pushing a roll with the machete can wear it down
    st = nextState(pl, (x) => x.log.some((e) => e.itemId === machete.id));
    await emit(pl, 'roll', { base: 0, skill: 0, itemId: machete.id, label: 'Hit' });
    s = await st;
    const hit = s.log.find((e) => e.itemId === machete.id);
    assert.equal(hit.gear.length, machete.bonus, 'gear dice come from the item');
    st = nextState(pl, (x) => x.log.find((e) => e.id === hit.id).pushed);
    await emit(pl, 'roll:push', { id: hit.id });
    s = await st;
    const pushed = s.log.find((e) => e.id === hit.id);
    assert.equal(s.sheets[pid].items.find((i) => i.id === machete.id).bonus, Math.max(0, machete.bonus - pushed.gearDamage));
  }

  // donating the binoculars raises the Ark's Technology
  const bino = s.sheets[pid].items.find((i) => i.key === 'binoculars');
  st = nextState(pl, (x) => !x.sheets[pid].items.some((i) => i.key === 'binoculars'));
  await emit(pl, 'item:donate', { playerId: pid, itemId: bino.id });
  s = await st;
  assert.ok(s.campaign.ark.tech >= 1 && s.campaign.ark.tech <= 6);
  assert.ok(s.log.some((e) => e.type === 'donate'));

  // GM switches entries off
  await emit(gm, 'loot:settings', { off: ARTIFACTS.filter((a) => a.key !== 'soda').map((a) => a.key) });
  for (let i = 0; i < 5; i++) assert.equal((await emit(gm, 'loot:roll', { src: 'artifact' })).key, 'soda');

  // soda heals 3 Strength damage, then it's gone (understood once the Ark has Tech 10)
  await emit(gm, 'camp:ark', { ...s.campaign.ark, tech: 10 });
  st = nextState(pl, (x) => x.sheets[pid].items.some((i) => i.key === 'soda'));
  await emit(gm, 'loot:give', { src: 'artifact', key: 'soda', to: pid });
  s = await st;
  const soda = s.sheets[pid].items.find((i) => i.key === 'soda');
  assert.equal(soda.understood, true);
  const dmgSet = nextState(pl, (x) => x.sheets[pid].dmg.str === 4);
  await emit(pl, 'sheet:update', { playerId: pid, sheet: { ...s.sheets[pid], attrs: { ...s.sheets[pid].attrs, str: 5 }, dmg: { ...s.sheets[pid].dmg, str: 4 } } });
  await dmgSet;
  st = nextState(pl, (x) => !x.sheets[pid].items.some((i) => i.key === 'soda'));
  await emit(pl, 'item:use', { playerId: pid, itemId: soda.id });
  s = await st;
  assert.equal(s.sheets[pid].dmg.str, 1);

  gm.close(); pl.close();
});

test('equip slots and the sheet picture', async () => {
  const gm = io(url), pl = io(url), other = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const pid = (await emit(pl, 'room:join', { code: room.code, name: 'Vanja' })).playerId;
  const oid = (await emit(other, 'room:join', { code: room.code, name: 'Krull' })).playerId;
  let st = nextState(pl, (s) => s.sheets[pid].items.length === 3);
  for (const k of ['scrapknife', 'scraparmor', 'scrapspear']) await emit(pl, 'item:add', { playerId: pid, src: 'gear', key: k });
  let s = await st;
  const [knife, armor, spear] = s.sheets[pid].items;
  assert.ok((await emit(pl, 'item:equip', { playerId: pid, itemId: knife.id, slot: 'body' })).error, 'a knife is not body armor');
  assert.ok((await emit(other, 'item:equip', { playerId: pid, itemId: knife.id, slot: 'main' })).error, 'not your sheet');
  await emit(pl, 'item:equip', { playerId: pid, itemId: knife.id, slot: 'main' });
  await emit(pl, 'item:equip', { playerId: pid, itemId: armor.id, slot: 'body' });
  st = nextState(pl, (x) => x.sheets[pid].items.find((i) => i.id === spear.id).slot === 'main');
  await emit(pl, 'item:equip', { playerId: pid, itemId: spear.id, slot: 'main' });
  s = await st;
  assert.equal(s.sheets[pid].items.find((i) => i.id === knife.id).slot, '', 'one item per slot');
  assert.equal(s.sheets[pid].items.find((i) => i.id === armor.id).slot, 'body');
  st = nextState(other, (x) => x.sheets[oid].items.length === 1);
  await emit(pl, 'item:give', { playerId: pid, itemId: spear.id, to: oid });
  s = await st;
  assert.equal(s.sheets[oid].items[0].slot, '', 'a given item is not worn by the new owner');

  const img = 'data:image/jpeg;base64,' + 'A'.repeat(200);
  assert.ok((await emit(pl, 'avatar:set', { playerId: pid, img: 'javascript:alert(1)' })).error);
  assert.ok((await emit(other, 'avatar:set', { playerId: pid, img })).error);
  st = nextState(pl, (x) => x.sheets[pid].avatar === img);
  await emit(pl, 'avatar:set', { playerId: pid, img });
  s = await st;
  st = nextState(pl, (x) => x.sheets[pid].name === 'V2');
  await emit(pl, 'sheet:update', { playerId: pid, sheet: { ...s.sheets[pid], name: 'V2', avatar: null } });
  s = await st;
  assert.equal(s.sheets[pid].avatar, img, 'a sheet save keeps the picture');
  gm.close(); pl.close(); other.close();
});

test('soundboard: GM uploads, players can fetch, only GM plays', async () => {
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  const body = Buffer.from('RIFF....WAVEfake');
  const bad = await fetch(`${url}/api/rooms/${room.code}/sounds?name=Boom`, { method: 'POST', body, headers: { 'content-type': 'audio/wav', 'x-player-id': me.playerId, 'x-key': me.key } });
  assert.equal(bad.status, 403);
  const ok = await fetch(`${url}/api/rooms/${room.code}/sounds?name=Boom&emoji=%F0%9F%92%A5`, { method: 'POST', body, headers: { 'content-type': 'audio/wav', 'x-player-id': room.playerId, 'x-key': room.key } }).then((r) => r.json());
  assert.ok(ok.id);
  const got = await fetch(`${url}/api/rooms/${room.code}/sounds/${ok.id}?pid=${me.playerId}&key=${me.key}`);
  assert.equal(got.status, 200);
  assert.equal(Buffer.from(await got.arrayBuffer()).toString(), body.toString());
  assert.equal((await fetch(`${url}/api/rooms/${room.code}/sounds/${ok.id}`)).status, 404, 'strangers get nothing');
  assert.ok((await emit(pl, 'sound:play', { id: ok.id, all: true })).error);
  const heard = new Promise((r) => pl.once('sound:play', r));
  await emit(gm, 'sound:play', { id: ok.id, all: true, vol: 0.5 });
  assert.equal((await heard).id, ok.id);
  gm.close(); pl.close();
});
