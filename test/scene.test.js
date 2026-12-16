import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { FOES, foeRow } from '../public/scene-data.js';

const PORT = 3991;
const url = `http://localhost:${PORT}`;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const sync = (s) => new Promise((r) => { s.once('state', r); emit(s, 'chat', { text: '.' }); });

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '', APP_USER: '' } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());

async function table() {
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Mestre' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  await emit(gm, 'map:settings', { fog: false });
  await emit(pl, 'token:add', { x: 2, y: 2 });
  return { gm, pl, me, close: () => { gm.close(); pl.close(); } };
}

test('every preset has the numbers the panel edits', () => {
  for (const [k, f] of Object.entries(FOES)) {
    assert.ok(f.size >= 1 && f.size <= 3, k);
    assert.ok(f.weapon.length === 5, k);
  }
  assert.ok(Object.values(FOES).some((f) => f.size > 1), 'some enemies are big');
  assert.ok(Object.values(FOES).some((f) => f.count > 1 && f.scale < 1), 'some come in small packs');
  const bosses = Object.values(FOES).filter((f) => f.kind === 'boss');
  assert.ok(bosses.length >= 5, 'at least five bosses');
  assert.equal(new Set(bosses.map((b) => b.mutations.join())).size, bosses.length, 'each boss has its own mutations');
});

test('the GM spawns a pack and a big one, then edits many at once', async () => {
  const { gm, pl, close } = await table();
  assert.ok((await emit(pl, 'scene:spawn', { preset: 'rats', x: 10, y: 8 })).error, 'only the GM');
  const pack = await emit(gm, 'scene:spawn', { preset: 'rats', count: 5, x: 10, y: 8 });
  assert.equal(pack.ids.length, 5);
  const big = await emit(gm, 'scene:spawn', { preset: 'devourer', x: 4, y: 10 });
  let st = await sync(gm);
  const rats = st.tokens.filter((t) => pack.ids.includes(t.id));
  assert.equal(new Set(rats.map((t) => t.x + ',' + t.y)).size, 5, 'no two rats on one square');
  assert.ok(rats.every((t) => t.scale < 1 && t.size === 1));
  const brute = st.tokens.find((t) => t.id === big.ids[0]);
  assert.equal(brute.size, 2, 'the beast covers 2×2');
  // one pack shares one initiative group
  assert.equal(new Set(pack.ids.map((id) => st.table.npc[id].group)).size, 1);
  const s = st.table.npc[pack.ids[0]];
  assert.equal(foeRow(s).wdmg, FOES.rats.weapon[3]);

  // +1 Força for the whole pack, armor 2, one of them hurt
  assert.ok((await emit(gm, 'scene:foes', { ids: pack.ids, add: { str: 1 }, set: { armor: 2 } })).ok);
  await emit(gm, 'scene:foes', { ids: [pack.ids[0]], hurt: { str: 1 } });
  st = await sync(gm);
  for (const id of pack.ids) {
    const r = foeRow(st.table.npc[id]);
    assert.equal(r.str, FOES.rats.attrs.str + 1);
    assert.equal(r.armor, 2);
  }
  assert.equal(st.table.npc[pack.ids[0]].dmg.str, 1);
  // players see the pack but not its numbers
  const ps = await sync(pl);
  assert.equal(ps.table.npc[pack.ids[0]].attrs, undefined);
  // a boss comes with its mutations, mutation points and a second weapon
  const boss = await emit(gm, 'scene:spawn', { preset: 'scrapking', x: 14, y: 2 });
  st = await sync(gm);
  const k = st.table.npc[boss.ids[0]];
  assert.match(k.mutations, /Ímã Humano/);
  assert.equal(k.mp, 6);
  assert.equal(k.items.filter((i) => i.natural && i.kind === 'weapon').length, 2);
  assert.equal(st.tokens.find((t) => t.id === boss.ids[0]).size, 3);
  await emit(gm, 'scene:foes', { ids: pack.ids.slice(0, 2), remove: true });
  st = await sync(gm);
  assert.equal(st.tokens.filter((t) => pack.ids.includes(t.id)).length, 3);
  close();
});

test('roots grab a player, who must spend an action to walk again', async () => {
  const { gm, pl, me, close } = await table();
  let st = await sync(gm);
  const mine = st.tokens.find((t) => t.owner === me.playerId);
  const r = await emit(gm, 'scene:event', { kind: 'raizes', x: mine.x, y: mine.y, w: 1, h: 1 });
  assert.deepEqual(r.caught, [mine.label]);
  let ps = await sync(pl);
  assert.ok(ps.tokens.find((t) => t.id === mine.id).effects.some((e) => e.key === 'preso'));
  assert.equal(ps.scene.events.length, 1);
  const stuck = await emit(pl, 'token:move', { id: mine.id, x: mine.x + 1, y: mine.y, step: true });
  assert.match(stuck.error, /preso/);
  assert.ok((await emit(pl, 'scene:free', { id: mine.id })).ok);
  assert.ok(!(await emit(pl, 'token:move', { id: mine.id, x: mine.x + 1, y: mine.y, step: true })).error);
  // walking back in gets caught again
  await emit(pl, 'token:move', { id: mine.id, x: mine.x, y: mine.y, step: true });
  ps = await sync(pl);
  assert.ok(ps.tokens.find((t) => t.id === mine.id).effects?.some((e) => e.key === 'preso'), 'caught again');
  close();
});

test('the voices are heard only by their player; rubble blocks; weather reaches everyone', async () => {
  const { gm, pl, me, close } = await table();
  const other = io(url);
  let st = await sync(gm);
  await emit(other, 'room:join', { code: st.code, name: 'Rudi' });
  const mine = st.tokens.find((t) => t.owner === me.playerId);
  await emit(gm, 'scene:effect', { ids: [mine.id], key: 'vozes', voices: 'corra\nnão olhe' });
  const ps = await sync(pl);
  const e = ps.tokens.find((t) => t.id === mine.id).effects[0];
  assert.deepEqual(e.voices, ['corra', 'não olhe']);
  const os = await sync(other);
  assert.equal(os.tokens.find((t) => t.id === mine.id).effects, undefined, 'the others hear nothing');
  assert.ok(!os.log.some((l) => /vozes/i.test(l.text || '')), 'nor read it in the log');
  await emit(gm, 'scene:effect', { ids: [mine.id], remove: 'vozes' });

  await emit(gm, 'scene:event', { kind: 'escombros', x: mine.x + 1, y: mine.y, w: 1, h: 1 });
  const blocked = await emit(pl, 'token:move', { id: mine.id, x: mine.x + 1, y: mine.y, step: true });
  assert.match(blocked.error, /Entulho/);
  // a hidden trap: invisible to players until it springs
  await emit(gm, 'scene:event', { kind: 'fogo', x: mine.x, y: mine.y + 1, w: 1, h: 1, hidden: true });
  assert.equal((await sync(pl)).scene.events.length, 1, 'only the rubble shows');
  await emit(pl, 'token:move', { id: mine.id, x: mine.x, y: mine.y + 1, step: true });
  const after = await sync(pl);
  assert.equal(after.scene.events.length, 2, 'the trap shows itself');
  assert.ok(after.tokens.find((t) => t.id === mine.id).effects.some((x) => x.key === 'chamas'));

  assert.ok((await emit(pl, 'scene:weather', { kind: 'rain' })).error);
  await emit(gm, 'scene:weather', { kind: 'storm', power: 3 });
  const ws = await sync(other);
  assert.equal(ws.scene.weather.kind, 'storm');
  other.close();
  close();
});
