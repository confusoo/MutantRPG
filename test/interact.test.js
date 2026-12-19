import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { spotList, spotGap, cellBox, spotAt } from '../public/spots.js';
import { ARK_SPOTS, arkRect } from '../public/ark-spots.js';
import { SHOPS, sells, shopGoods, CATEGORIES } from '../public/shops.js';
import { goods } from '../public/livro.js';
import { publicDetails, DEFAULT_RUMOURS } from '../interact.js';
import { camp } from '../public/camp.js';
import { ARK_SCENE_EGGS } from '../scripts/world/ark-eggs.mjs';

test('map details with look/shop/act become spots; the Ark camp adds its own', () => {
  const details = [
    { type: 'crate', x: 3, y: 4, w: 1, h: 1, v: 0 },
    { type: 'radio', x: 10, y: 2, w: 2, h: 1, v: 0, act: 'radio', look: { t: 'Rádio', d: 'Chia.' } },
    { type: 'stall', x: 20, y: 20, w: 3, h: 2, v: 1, shop: 'birita' },
  ];
  const list = spotList(details);
  assert.deepEqual(list.map((s) => s.id), ['d1', 'd2']);
  assert.equal(spotAt(list, 11.5, 2.5).id, 'd1');
  assert.equal(spotAt(list, 3.5, 4.5), null, 'a plain prop is not interactive');
  assert.equal(spotGap({ x: 12, y: 3, size: 1 }, list[0]), 1);
  assert.equal(spotGap({ x: 14, y: 2, size: 1 }, list[0]), 3);
  const ark = spotList([], { camp: true });
  assert.ok(ark.length >= 15 && ark.length <= 25);
  assert.ok(ark.every((s) => s.id.startsWith('a:') && s.look?.t && s.look?.d));
});

test('every Ark spot sits on an existing camp prop and every shop is defined', () => {
  for (const s of ARK_SPOTS) {
    if (s.at) assert.ok(camp.some((p) => p.kind === s.kind && p.x === s.at[0] && p.y === s.at[1]), s.key);
    const b = cellBox(arkRect(s));
    assert.ok(b.x1 >= b.x0 && b.y1 >= b.y0 && b.x1 - b.x0 < 18, s.key);
    if (s.shop) assert.ok(SHOPS[s.shop], s.shop);
  }
  for (const id of ['feira', 'birita', 'oficina', 'enfermaria', 'sucata', 'agua']) {
    assert.ok(ARK_SPOTS.some((s) => s.shop === id), 'a counter for ' + id);
    const keys = goods({ projects: [], food: 0 }).map((g) => g.key);
    for (const g of shopGoods(id, goods({ projects: [], food: 0 }))) assert.ok(keys.includes(g.key));
  }
  assert.ok(sells('feira', 'mount') && sells('birita', 'booze') && !sells('birita', 'rope') && !sells('nope', 'water'));
  // every good has a shelf
  const shelved = CATEGORIES.flatMap(([, , k]) => k);
  for (const g of goods({ projects: [], food: 0 })) assert.ok(shelved.includes(g.key), g.key);
});

test('the reveal of an easter egg detail stays off the players\' copy', () => {
  const details = [{ type: 'rock', x: 1, y: 1, act: 'egg', look: { t: 'Pedra', d: 'Segredo do Mestre' } }, { type: 'x', x: 2, y: 2 }];
  const shown = publicDetails(details);
  assert.equal(shown[0].look.d, undefined);
  assert.equal(shown[0].look.t, 'Pedra');
  assert.equal(details[0].look.d, 'Segredo do Mestre', 'the map keeps it');
  assert.equal(publicDetails(details), shown, 'same array each time: the map cache keeps working');
  const plain = [{ type: 'x', x: 0, y: 0 }];
  assert.equal(publicDetails(plain), plain);
});

const PORT = 3981;
const url = `http://localhost:${PORT}`;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const sync = (s) => new Promise((r) => { s.once('state', r); emit(s, 'chat', { text: '.' }); });
const nextState = (s, pred = () => true) => new Promise((r) => { const h = (st) => { if (pred(st)) { s.off('state', h); r(st); } }; s.on('state', h); });

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '', APP_USER: '' } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());

test('the served Ark files carry no easter egg reveal', async () => {
  const reveals = [...Object.values(ARK_SCENE_EGGS), 'garrafa com um bilhete', 'PREÁS 214', 'Guardiã da Arca'];
  for (const f of ['/ark-scene.js', '/ark-spots.js']) {
    const res = await fetch(url + f);
    assert.equal(res.status, 200, f);
    const text = await res.text();
    for (const r of reveals) assert.ok(!text.includes(r), `${f} leaks "${r.slice(0, 30)}"`);
  }
  assert.ok(!(await (await fetch(url + '/ark-scene.js')).text()).includes('999990'));
});

test('spots on the Ark: distance, shops at a counter, acts and eggs', { timeout: 20000 }, async (t) => {
  const gm = io(url), pl = io(url), pl2 = io(url);
  t.after(() => { gm.close(); pl.close(); pl2.close(); });
  const room = await emit(gm, 'room:create', { name: 'GM', book: true });
  await emit(gm, 'room:join', room);
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  const two = await emit(pl2, 'room:join', { code: room.code, name: 'Rudi' });
  await emit(pl, 'token:add', { icon: 'stalker', x: 1, y: 1 });
  await emit(pl2, 'token:add', { icon: 'stalker', x: 2, y: 1 });
  const wait = nextState(pl, (st) => st.sector?.env === 'arca');
  await emit(gm, 'sector:generate', { env: 'arca', open: true });
  let st = await wait;
  const mine = st.tokens.find((x) => x.owner === me.playerId);
  const theirs = st.tokens.find((x) => x.owner === two.playerId);
  await emit(gm, 'res:set', { playerId: me.playerId, res: { bullets: 20 } });

  // too far: no look text, nothing opens
  await emit(gm, 'token:move', { id: mine.id, x: 64, y: 44 });
  let r = await emit(pl, 'spot:use', { id: 'a:banca-trocas' });
  assert.equal(r.error, 'Chegue mais perto.');
  assert.equal(r.look, undefined);
  assert.ok((await emit(pl, 'spot:use', { id: 'a:nada' })).error);
  // ordering without a visit fails
  st = await sync(gm);
  r = await emit(gm, 'mesa', { op: 'price', key: 'water', price: 2, left: 5, vendor: 'Mercante', seq: st.table.seq });
  assert.ok(r.ok, r.error);
  st = await sync(pl);
  assert.equal(st.table.merchant, null);
  assert.deepEqual(st.table.stock, {}, 'stock is only shown at a counter');
  r = await emit(pl, 'mesa', { op: 'order', key: 'water', lots: 1, cost: 2, seq: st.table.seq });
  assert.match(r.error, /Mercante/);

  // next to the stall: the shop opens and the order goes through
  await emit(gm, 'token:move', { id: mine.id, x: 64, y: 48 });
  r = await emit(pl, 'spot:use', { id: 'a:banca-trocas' });
  assert.ok(r.ok, r.error);
  assert.equal(r.shop, 'feira');
  st = await sync(pl);
  assert.equal(st.table.merchant, 'a:banca-trocas');
  assert.equal(st.table.shop, 'feira');
  assert.equal(st.table.stock.water.price, 2);
  const water = st.sheets[me.playerId].res.water;
  r = await emit(pl, 'mesa', { op: 'order', key: 'water', lots: 2, cost: 4, seq: st.table.seq });
  assert.ok(r.ok, r.error);
  st = await sync(pl);
  assert.equal(st.sheets[me.playerId].res.bullets, 16);
  assert.ok(st.sheets[me.playerId].res.water > water);

  // a counter only sells its own goods
  await emit(gm, 'token:move', { id: mine.id, x: 69, y: 63 });
  r = await emit(pl, 'spot:use', { id: 'a:caixa-dagua' });
  assert.equal(r.error, 'Chegue mais perto.', 'the old counter no longer counts');
  st = await sync(pl);
  assert.equal(st.table.merchant, null, 'walking away ends the visit');
  r = await emit(pl, 'spot:use', { id: 'a:ferro-velho' });
  assert.equal(r.shop, 'sucata');
  st = await sync(pl);
  r = await emit(pl, 'mesa', { op: 'order', key: 'water', lots: 1, cost: 2, seq: st.table.seq });
  assert.match(r.error, /não vende/);
  // and walking off stops the sale
  await emit(gm, 'token:move', { id: mine.id, x: 69, y: 68 });
  st = await sync(pl);
  r = await emit(pl, 'mesa', { op: 'order', key: 'rope', lots: 1, cost: 1, seq: st.table.seq });
  assert.match(r.error, /Mercante/);
  assert.ok((await emit(pl, 'spot:leave', {})).ok);

  const commission = { op: 'commission', key: 'scrapknife', seq: st.table.seq };
  assert.match((await emit(pl, 'mesa', commission)).error, /Oficina/);
  await emit(gm, 'mesa', { op: 'scrap', roll: 111, who: me.playerId, seq: st.table.seq });
  await emit(gm, 'token:move', { id: mine.id, x: 46, y: 53 });
  r = await emit(pl, 'spot:use', { id: 'a:oficina-onibus' });
  assert.equal(r.shop, 'oficina', r.error);
  st = await sync(pl);
  const part = st.sheets[me.playerId].items.find(i => i.kind === 'scrap');
  r = await emit(pl, 'mesa', { ...commission, seq: st.table.seq, scrap: [part.id] });
  assert.ok(r.ok, r.error);
  st = await sync(pl);
  assert.ok(st.sheets[me.playerId].items.some(i => i.key === 'scrapknife'));
  assert.equal(st.sheets[me.playerId].res.bullets, 15);
  await emit(gm, 'token:move', { id: mine.id, x: 69, y: 68 });

  // the notice board: three rumours to whoever stands there; the list stays with the GM
  st = await sync(pl);
  const text = JSON.stringify(st);
  for (const x of DEFAULT_RUMOURS) assert.ok(!text.includes(x.slice(0, 30)), 'no rumour in the state');
  assert.ok(!/preás|garrafa com um bilhete/i.test(text), 'no egg reveal in the state');
  r = await emit(pl, 'spot:use', { id: 'a:mural-oficina' });
  assert.equal(r.error, 'Chegue mais perto.');
  assert.equal(r.notes, undefined);
  await emit(gm, 'token:move', { id: mine.id, x: 41, y: 58 });
  r = await emit(pl, 'spot:use', { id: 'a:mural-oficina' });
  assert.equal(r.act, 'board');
  assert.equal(r.notes.length, 3);
  assert.equal(r.all, undefined, 'players do not get the whole list');
  assert.ok((await emit(pl, 'rumours:set', { list: ['x'] })).error);
  assert.ok((await emit(gm, 'rumours:set', { list: ['O rio subiu.', '  ', 'A ponte caiu.'] })).ok);
  r = await emit(pl, 'spot:use', { id: 'a:mural-oficina' });
  assert.deepEqual([...r.notes].sort(), ['A ponte caiu.', 'O rio subiu.']);
  r = await emit(gm, 'spot:use', { id: 'a:mural-praca' });
  assert.deepEqual(r.all, ['O rio subiu.', 'A ponte caiu.'], 'the GM reads it from anywhere');

  // other acts answer with flavour
  r = await emit(gm, 'spot:use', { id: 'a:antena' });
  assert.ok(r.text && r.freq);
  r = await emit(gm, 'spot:use', { id: 'a:vitrola' });
  assert.ok(r.title && Number.isInteger(r.tune));
  r = await emit(gm, 'spot:use', { id: 'a:placa-ausentes' });
  assert.equal(r.names.length, 6);

  // an easter egg: the reveal only to someone there, logged once per player
  r = await emit(pl, 'spot:use', { id: 'a:garrafa' });
  assert.equal(r.error, 'Chegue mais perto.');
  assert.equal(r.text, undefined);
  await emit(gm, 'token:move', { id: mine.id, x: 108, y: 74 });
  await emit(gm, 'token:move', { id: theirs.id, x: 110, y: 74 });
  let logged = nextState(gm, (s) => s.log.some((x) => /curioso/.test(x.text)));
  r = await emit(pl, 'spot:use', { id: 'a:garrafa' });
  assert.ok(r.ok, r.error);
  assert.equal(r.first, true);
  assert.match(r.text, /garrafa/);
  assert.equal(r.look.d, undefined, 'the teaser is replaced by the reveal');
  st = await logged;
  const count = (s) => s.log.filter((x) => /curioso/.test(x.text)).length;
  assert.equal(count(st), 1);
  assert.ok(!JSON.stringify(st.log).includes('bilhete'), 'the log names the find, not the secret');
  r = await emit(pl, 'spot:use', { id: 'a:garrafa' });
  assert.equal(r.first, false);
  logged = nextState(gm, (s) => count(s) === 2);
  r = await emit(pl2, 'spot:use', { id: 'a:garrafa' });
  assert.equal(r.first, true, 'once per player');
  st = await logged;
  st = await sync(gm);
  assert.equal(count(st), 2);
  const edit = { id: 'a:garrafa', sector: st.sector.id, level: 0, title: 'Bilhete', description: 'Siga o rio.', dialogue: 'Quem está aí?\nSou eu.' };
  assert.ok((await emit(pl, 'spot:edit', edit)).error);
  assert.ok((await emit(gm, 'spot:edit', { ...edit, level: -1 })).error);
  assert.ok((await emit(gm, 'spot:edit', edit)).ok);
  r = await emit(pl, 'spot:use', { id: edit.id });
  assert.equal(r.text, edit.description);
  assert.equal(r.dialogue, edit.dialogue);
  assert.equal(r.look.t, edit.title);
  assert.ok((await emit(gm, 'spot:edit', { ...edit, reset: true })).ok);
  assert.match((await emit(pl, 'spot:use', { id: edit.id })).text, /garrafa/);
  const item = await emit(gm, 'sector:item', { op:'add', kind:'artifact', x:108, y:74 });
  const id = 'item:' + item.id;
  assert.ok((await emit(gm, 'spot:edit', { ...edit, id })).ok);
  assert.ok((await emit(pl, 'spot:use', { id })).error);
  await emit(gm, 'sector:item', { id:item.id, found:true });
  assert.equal((await emit(pl, 'spot:use', { id })).look.d, edit.description);
});
