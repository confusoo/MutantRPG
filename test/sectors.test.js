import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { ENVIRONMENTS, TILES, generateSector, generateFloor } from '../sectors.js';
import { reachable, checkMove, sight, fits, effective } from '../sector-rules.js';

test('every environment makes a full, deterministic sector with finds off the entry edge', () => {
  for (const env of Object.keys(ENVIRONMENTS)) {
    const a = generateSector({ env, seed: 42 });
    const b = generateSector({ env, seed: 42 });
    assert.equal(a.tiles, b.tiles, env);
    assert.equal(a.tiles.length, a.cols * a.rows, env);
    assert.ok([...a.tiles].every((c) => TILES.includes(c)), env);
    assert.ok(a.items.length >= 4, env);
    for (const it of a.items) {
      assert.ok(it.x >= 5 && it.x < a.cols && it.y >= 0 && it.y < a.rows, `${env} item in bounds`);
      assert.equal(it.found, false);
    }
    const all = [...a.items, ...a.floors.flatMap((f) => f.items || [])];
    assert.equal(all.some((i) => i.kind === 'artifact'), ENVIRONMENTS[env].artifacts, `${env} artifacts`);
    for (const f of a.floors) if (f.tiles) assert.equal(f.tiles.length, a.cols * a.rows, `${env} floor size`);
    if (ENVIRONMENTS[env].special) assert.ok(a.labels.length >= 4 && a.cols === 64 && a.floors.length >= 2 && all.some((i) => i.kind === 'threat'), `${env} special layout`);
  }
  assert.notEqual(generateSector({ env: 'campo', seed: 1 }).tiles, generateSector({ env: 'campo', seed: 2 }).tiles);
});

test('walls stop walking and sight; moves are counted around them', () => {
  // a 7x5 room: wall down the middle (x=3) with a gap at the bottom
  const tiles = [
    '...#...',
    '...#...',
    '...#...',
    '...#...',
    '.......',
  ].join('');
  const tok = { x: 1, y: 1, size: 1 };
  assert.ok(!fits(tiles, 7, 5, 3, 0));
  assert.ok(checkMove(tiles, 7, 5, tok, 2, 3, 4).ok, 'diagonal steps count as one');
  assert.match(checkMove(tiles, 7, 5, tok, 3, 1, 4).error, /in the way/);
  // straight across is 3 squares but around the gap (no corner cutting) it is 8
  assert.match(checkMove(tiles, 7, 5, tok, 4, 1, 4).error, /wall is in the way/);
  assert.match(checkMove(tiles, 7, 5, tok, 6, 4, 4).error, /Too far/);
  assert.match(checkMove(tiles, 7, 5, tok, 4, 1, 7).error, /wall is in the way/);
  assert.ok(checkMove(tiles, 7, 5, tok, 4, 1, 8).ok);
  assert.ok(checkMove(tiles, 7, 5, tok, 4, 1, 0).ok, '0 = no limit');
  // the GM's marks: a gap in the wall, and a new wall
  const opened = effective(tiles, 7, { '3,1': 'p', '1,2': 'b' });
  assert.ok(checkMove(opened, 7, 5, tok, 4, 1, 4).ok, 'walk through the marked gap');
  assert.match(checkMove(opened, 7, 5, tok, 1, 2, 4).error, /in the way/);
  assert.equal(reachable(tiles, 7, 5, tok, 1).size, 9);
  // no cutting the corner of a wall
  const corner = ['.#', '..'].join('');
  assert.ok(!reachable(corner, 2, 2, { x: 0, y: 0 }, 1).has('1,1'));
  // sight: the wall itself is seen, what is behind it is not
  const v = sight(tiles, 7, 5, { x: 1, y: 1 }, 2, 6);
  const seen = new Set([...v.clear, ...v.dim]);
  assert.ok(seen.has('3,1') && !seen.has('5,1'), 'nothing seen through the wall');
  assert.ok(v.clear.includes('1,2') && v.dim.includes('1,4'), 'near is clear, far is faint');
});

test('every room has a way in: finds can be reached from the entry or the stairs', () => {
  const near = (set, x, y) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => set.has(`${x + dx},${y + dy}`)));
  for (const env of Object.keys(ENVIRONMENTS)) {
    const s = generateSector({ env, seed: 11 });
    if (!ENVIRONMENTS[env].special && ENVIRONMENTS[env].ruin) generateFloor(s, 'down', 5);
    const floors = s.floors.map((f, i) => (i === s.floor ? { level: 0, tiles: s.tiles, items: s.items } : f));
    for (const f of floors) {
      const seen = new Set();
      const starts = f.level === 0 ? [s.start] : [];
      if (f.level !== 0) for (let k = 0; k < f.tiles.length; k++) if ('LH'.includes(f.tiles[k])) starts.push({ x: k % s.cols, y: (k / s.cols) | 0 });
      for (const st of starts) for (const k of reachable(f.tiles, s.cols, s.rows, st, 0).keys()) seen.add(k);
      for (const it of f.items) if (it.auto !== false) assert.ok(near(seen, it.x, it.y), `${env} L${f.level} ${it.kind} at ${it.x},${it.y}`);
    }
  }
});

const PORT = 3996;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const nextState = (s, pred = () => true) => new Promise((r) => { const h = (st) => { if (pred(st)) { s.off('state', h); r(st); } }; s.on('state', h); });

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')) } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());

test('GM switches sectors; players only see finds they walk up to', async () => {
  const url = `http://localhost:${PORT}`;
  const gm = io(url), pl = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });

  assert.equal((await emit(pl, 'sector:generate', { env: 'campo' })).error, 'Only the GM can do that.');
  await emit(pl, 'token:add', { x: 1, y: 1 });
  await emit(gm, 'token:add', { label: 'Old rat', x: 3, y: 3 }); // on the free map

  let wait = nextState(gm, (s) => s.sector);
  const a = await emit(gm, 'sector:generate', { env: 'ruinas_deterioradas', size: 'm', seed: 7, open: true });
  let g = await wait;
  assert.equal(g.sector.id, a.id);
  assert.equal(g.map.cols, 48);
  assert.ok(g.sector.items.length > 0);
  assert.ok(!g.tokens.some((t) => t.label === 'Old rat'), 'free-map NPC stays behind');
  const mine = g.tokens.find((t) => t.owner === me.playerId);
  assert.ok(mine.x <= 2, 'group arrives at the entry');
  assert.ok(Object.keys(g.map.revealed).length > 0, 'fog lifts around the group');

  // player sees no unfound finds
  wait = nextState(pl);
  await emit(pl, 'chat', { text: 'hi' });
  const p0 = await wait;
  assert.ok(p0.sector && p0.sector.items.length === 0);
  assert.equal(p0.sectors, undefined);

  // sight: seen well near the token, barely seen further out
  assert.ok(Object.values(g.map.revealed).includes(0.5), 'a faint ring of sight');
  assert.equal(g.sector.moveLimit, 4);

  // players move 4 squares at a time, never through a wall
  const tiles = g.sector.tiles;
  const reach = reachable(tiles, 48, 36, mine, 4);
  const far = [...reachable(tiles, 48, 36, mine, 0).entries()].find(([, d]) => d === 6)[0].split(',').map(Number);
  let r = await emit(pl, 'token:move', { id: mine.id, x: far[0], y: far[1] });
  assert.match(r.error, /Too far|wall is in the way/);
  assert.deepEqual(r.args, { n: 4 });
  const wall = tiles.indexOf('#');
  r = await emit(pl, 'token:move', { id: mine.id, x: wall % 48, y: (wall / 48) | 0 });
  assert.match(r.error, /in the way/);
  const step = [...reach.entries()].find(([, d]) => d === 4)[0].split(',').map(Number);
  r = await emit(pl, 'token:move', { id: mine.id, x: step[0], y: step[1] });
  assert.ok(!r?.error);
  // the GM moves anyone anywhere it fits
  const [fx, fy] = far;
  r = await emit(gm, 'token:move', { id: mine.id, x: fx, y: fy });
  assert.ok(!r?.error);

  // the GM breaks a wall block: it turns to rubble
  const wk = g.sector.tiles.search(/[#Bvh]/);
  assert.match((await emit(pl, 'sector:break', { x: wk % 48, y: (wk / 48) | 0 })).error, /Only the GM/);
  assert.match((await emit(gm, 'sector:break', { x: 0, y: 0 })).error || '', /Only walls|^$/);
  wait = nextState(gm, (s) => s.sector.tiles[wk] === 'r');
  assert.ok((await emit(gm, 'sector:break', { x: wk % 48, y: (wk / 48) | 0 })).ok);
  const broken = await wait;

  // the GM decides what is a wall: a mark blocks a free square, another frees a wall
  const free = step; // a square the player just stood on
  wait = nextState(gm, (s) => s.sector.walls[`${free[0]},${free[1]}`] === 'b');
  await emit(gm, 'sector:walls', { cells: [free], mode: 'b' });
  await wait;
  r = await emit(gm, 'token:move', { id: mine.id, x: free[0], y: free[1] });
  assert.ok(!r?.error, 'the GM still moves anywhere');
  await emit(gm, 'sector:walls', { cells: [free], mode: 'clear' });
  const wk2 = broken.sector.tiles.search(/[#Bvh]/);
  wait = nextState(gm, (s) => s.sector.walls[`${wk2 % 48},${(wk2 / 48) | 0}`] === 'p');
  await emit(gm, 'sector:walls', { cells: [[wk2 % 48, (wk2 / 48) | 0]], mode: 'p' });
  await wait;

  // walk next to a find (the GM lifts the limit for the test)
  await emit(gm, 'sector:update', { id: a.id, moveLimit: 0 });
  const target = g.sector.items.find((it) => it.auto !== false && it.kind !== 'threat');
  const all = reachable(tiles, 48, 36, { x: fx, y: fy }, 0);
  const spot = [...all.keys()].map((k) => k.split(',').map(Number)).find(([x, y]) => Math.abs(x - target.x) <= 1 && Math.abs(y - target.y) <= 1);
  wait = nextState(pl, (s) => s.sector.items.length === 1 && s.log.some((e) => e.text?.includes('found')));
  r = await emit(pl, 'token:move', { id: mine.id, x: spot[0], y: spot[1] });
  assert.ok(!r?.error);
  const p1 = await wait;
  assert.equal(p1.sector.items[0].id, target.id);
  // the find lands on the finder's sheet
  const sh = p1.sheets[me.playerId];
  const res = Object.values(sh.res || {}).reduce((a, b) => a + b, 0);
  assert.ok(sh.items.length + res > 0, 'find goes onto the sheet');

  // GM hides an extra find, paints a tile, opens a second sector and comes back
  await emit(gm, 'sector:item', { op: 'add', kind: 'artifact', name: 'Strange box', x: 30, y: 30 });
  await emit(gm, 'sector:paint', { cells: [[10, 10]], tile: 'w' });
  const b = await emit(gm, 'sector:generate', { env: 'pantano', size: 'p' });
  await emit(gm, 'sector:switch', { id: b.id });
  wait = nextState(gm, (s) => s.sector?.id === a.id);
  await emit(gm, 'sector:switch', { id: a.id });
  g = await wait;
  assert.equal(g.sector.tiles[10 * 48 + 10], 'w');
  assert.ok(g.sector.items.some((i) => i.name === 'Strange box' && !i.found));
  assert.ok(g.sector.items.find((i) => i.id === target.id).found, 'finds persist per sector');
  assert.equal(g.sectors.length, 2);

  // floors: a basement under the buildings, with its own fog and NPCs
  const before = g.tokens.length;
  const fl = await emit(gm, 'sector:floor', { op: 'add', dir: 'down', seed: 9 });
  assert.ok(fl.ok);
  wait = nextState(gm, (s) => s.sector.floors[s.sector.floor].level === -1);
  await emit(gm, 'sector:floor', { op: 'switch', index: fl.index });
  g = await wait;
  assert.equal(g.sector.floors.length, 2);
  assert.ok(g.sector.tiles.includes('L'), 'stairs down');
  assert.ok(g.tokens.some((t) => t.owner === me.playerId), 'players go along');
  await emit(gm, 'token:add', { label: 'Cellar rat', x: 20, y: 20 });
  const ground = g.sector.floors.findIndex((f) => f.level === 0);
  wait = nextState(gm, (s) => s.sector.floor === ground);
  await emit(gm, 'sector:floor', { op: 'switch', index: ground });
  g = await wait;
  assert.ok(!g.tokens.some((t) => t.label === 'Cellar rat'), 'basement NPC stays downstairs');
  assert.equal(g.tokens.length, before);
  assert.equal(g.sector.tiles[10 * 48 + 10], 'w', 'ground tiles come back');

  // back to the free map brings the old NPC back
  wait = nextState(gm, (s) => !s.sector);
  await emit(gm, 'sector:switch', { id: null });
  g = await wait;
  assert.ok(g.tokens.some((t) => t.label === 'Old rat'));
  assert.equal(g.map.cols, 24);
  gm.close(); pl.close();
});
