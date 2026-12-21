// Two players walk every way in and out of the Ilha da Mãe-Casco on a live
// server, one square at a time, with the island's own people in their places.
// Whoever arrives second must always find a free square.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { loadAtlasSector, layer } from '../sectors.js';
import { effective, reachable } from '../sector-rules.js';
import { tierAt, canTraverse } from '../public/saurian-height.js';

const PORT = 4131;
const map = loadAtlasSector('cz_saurios');
const sockets = [];
let srv, gm, players;

const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const connect = () => { const s = io('http://localhost:' + PORT, { forceNew: true }); sockets.push(s); return s; };
// moves are broadcast in batches, so wait for the state that shows the result
const until = (s, pred, what) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => { s.off('state', h); reject(Error('no state: ' + what)); }, 4000);
  const h = (st) => { if (pred(st)) { clearTimeout(timer); s.off('state', h); resolve(st); } };
  s.on('state', h);
  s.emit('chat', { text: '.' });
});

test.before(async () => {
  srv = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT, APP_USER: '', DB_HOST: '', DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-covil-')) },
  });
  await new Promise((r, fail) => {
    srv.stdout.on('data', (d) => String(d).includes('running') && r());
    srv.once('exit', (code) => fail(Error('server ' + code)));
  });
  gm = connect();
  const room = await emit(gm, 'room:create', { name: 'GM' });
  await emit(gm, 'room:join', room);
  assert.ok((await emit(gm, 'sector:generate', { env: 'cz_saurios', open: true })).ok);
  await emit(gm, 'map:settings', { fog: false, dynamicLight: false });
  players = [];
  for (const [i, name] of ['Vanja', 'Bo'].entries()) {
    const socket = connect();
    const seat = await emit(socket, 'room:join', { code: room.code, name });
    await emit(socket, 'token:add', { x: 3 + i, y: 46 });
    const st = await until(socket, (st) => st.tokens.some((t) => t.owner === seat.playerId), name + ' placed');
    players.push({ name, socket, id: st.tokens.find((t) => t.owner === seat.playerId).id });
  }
});
test.after(async () => {
  for (const s of sockets) s.close();
  if (srv && srv.exitCode === null) await new Promise((r) => { srv.once('exit', r); srv.kill('SIGTERM'); });
});

const view = async (p, pred = () => true, what = 'view') => {
  const st = await until(p.socket, pred, p.name + ' ' + what);
  return { st, me: st.tokens.find((t) => t.id === p.id), level: st.sector.floors[st.sector.floor].level };
};
const key = (c) => c.x + ',' + c.y;

// Shortest route by the published rules, around everyone the player can see.
// Squares in `avoid` (ladders, passages) are only stepped on as a destination.
function route(st, level, me, to, avoid) {
  const s = layer(map, level);
  const cells = effective(s.tiles, s.cols, s.walls).split('');
  for (const t of st.tokens) if (t.id !== me.id && !t.hidden)
    for (let y = t.y; y < t.y + t.size; y++) for (let x = t.x; x < t.x + t.size; x++) cells[y * s.cols + x] = '#';
  for (const c of avoid) if (key(c) !== key(to) && key(c) !== key(me)) cells[c.y * s.cols + c.x] = '#';
  const tiles = cells.join('');
  // distances from the goal, then walk downhill
  const far = reachable(tiles, s.cols, s.rows, { ...to, size: 1 }, 0, s);
  const steps = [];
  for (let at = me; key(at) !== key(to);) {
    const near = reachable(tiles, s.cols, s.rows, { x: at.x, y: at.y, size: 1 }, 1, s);
    const next = [...near.keys()].filter((k) => far.get(k) === far.get(key(at)) - 1)[0];
    assert.ok(next, `no route on level ${level} from ${key(me)} to ${key(to)}`);
    const [x, y] = next.split(',').map(Number);
    steps.push(at = { x, y });
  }
  return steps;
}
const portals = (level) => [
  ...map.links.flatMap((l) => [l.a, l.b]).filter((e) => e.level === level),
  ...[...layer(map, level).tiles].flatMap((c, i) => c === 'L' ? [{ x: i % map.cols, y: Math.floor(i / map.cols) }] : []),
];
async function walk(p, to) {
  const { st, me, level } = await view(p);
  const steps = route(st, level, me, to, portals(level));
  for (const c of steps) {
    const r = await emit(p.socket, 'token:move', { id: p.id, ...c, step: true });
    assert.ok(!r?.error, `${p.name} at ${key(c)}, level ${level}: ${r?.error}`);
  }
  return [me, ...steps];
}
// the GM drops both players at the start of a route, on the surface
async function place(spots) {
  for (const [i, p] of players.entries()) {
    const r = await emit(gm, 'token:move', { id: p.id, ...spots[i] });
    assert.ok(!r?.error, r?.error);
    await view(p, (st) => st.tokens.some((t) => t.id === p.id && key(t) === key(spots[i])), 'at the start');
  }
}
async function walkTo(p, to) {
  const path = await walk(p, to);
  const { me, level } = await view(p, (st) => st.tokens.some((t) => t.id === p.id && key(t) === key(to)), 'reaches ' + key(to));
  assert.equal(level, 0);
  assert.equal(me.y, to.y);
  return path;
}

for (const [name, out, door, inside] of [
  ['Mirante da Costa', [{ x: 6, y: 30 }, { x: 7, y: 30 }], [[6, 27], [7, 27]], [{ x: 6, y: 24 }, { x: 7, y: 25 }]],
  ['Choça da Matriarca', [{ x: 57, y: 55 }, { x: 58, y: 55 }], [[57, 58], [58, 58]], [{ x: 54, y: 61 }, { x: 60, y: 61 }]],
  ['Toca do Olho-do-Periscópio', [{ x: 45, y: 63 }, { x: 45, y: 64 }], [[42, 63], [42, 64]], [{ x: 37, y: 62 }, { x: 39, y: 65 }]],
  ['Tendão dos Piratas', [{ x: 48, y: 23 }, { x: 49, y: 23 }], [[48, 20], [49, 20]], [{ x: 47, y: 17 }, { x: 50, y: 17 }]],
])
  test('both players use the door of ' + name, async () => {
    await place(out);
    for (const goal of [inside, out])
      for (const [i, p] of players.entries()) {
        const steps = await walkTo(p, goal[i]);
        assert.ok(steps.some((c) => door.some(([x, y]) => c.x === x && c.y === y)), `${p.name} went through the door`);
      }
  });

for (const [name, ground, deck, planks] of [
  ['southern', [{ x: 70, y: 56 }, { x: 71, y: 56 }], [{ x: 69, y: 47 }, { x: 72, y: 47 }], (c) => (c.x === 70 || c.x === 71) && c.y >= 48 && c.y <= 53],
  ['northern', [{ x: 84, y: 32 }, { x: 85, y: 32 }], [{ x: 83, y: 41 }, { x: 85, y: 41 }], (c) => c.x === 84 && c.y >= 35 && c.y <= 38],
])
  test(`both players climb the ${name} gangway and come back down`, async () => {
    await place(ground);
    for (const goal of [deck, ground])
      for (const [i, p] of players.entries()) {
        const steps = await walkTo(p, goal[i]);
        assert.ok(steps.filter(planks).length >= 4, `${p.name} used the planks`);
        for (let j = 1; j < steps.length; j++)
          assert.ok(Math.abs(tierAt(map, steps[j].x, steps[j].y) - tierAt(map, steps[j - 1].x, steps[j - 1].y)) <= 1);
      }
    for (const c of deck) assert.equal(tierAt(map, c.x, c.y), 4);
    for (const c of ground) assert.ok(tierAt(map, c.x, c.y) <= 1);
  });

// Take a passage: the first player goes alone, the second lands beside them.
async function cross(entry, from, to, exit) {
  const landed = [];
  for (const [i, p] of players.entries()) {
    await walk(p, entry);
    const { st, me, level } = await view(p, (st) => st.sector.floors[st.sector.floor].level === to, `arrives on ${to}`);
    assert.equal(level, to);
    assert.notEqual(key(me), key(exit), 'the way back is left clear for the next one');
    assert.ok(Math.max(Math.abs(me.x - exit.x), Math.abs(me.y - exit.y)) <= 2, `${p.name} lands by the exit: ${key(me)}`);
    const s = layer(map, to);
    assert.ok(reachable(effective(s.tiles, s.cols, s.walls), s.cols, s.rows, { ...exit, size: 1 }, 2, s).has(key(me)), 'on a walkable square');
    for (const t of st.tokens) if (t.id !== p.id && !t.hidden)
      assert.ok(me.x >= t.x + t.size || me.y >= t.y + t.size || t.x > me.x || t.y > me.y, `${p.name} shares a square with ${t.label}`);
    landed.push(key(me));
    // the other one is still where they were until they walk through too
    if (!i) assert.equal((await view(players[1])).level, from);
  }
  assert.notEqual(landed[0], landed[1]);
}
const hatch = { x: 70, y: 43 }, ladder = { x: 55, y: 43 };
const breach = map.links.find((l) => l.id === 'cz_saurios-rombo');

test('tower hatch, reactor ladder and both ways back, one player after the other', async () => {
  await place([{ x: 71, y: 42 }, { x: 72, y: 44 }]);
  await cross(hatch, 0, -1, hatch);
  await cross(ladder, -1, -2, ladder);
  await cross(ladder, -2, -1, ladder);
  await cross(hatch, -1, 0, hatch);
});
test('in through the stern breach, out through the tower, and the reverse', async () => {
  await place([{ x: 47, y: 51 }, { x: 49, y: 51 }]);
  await cross(breach.a, 0, -1, breach.b);
  await cross(hatch, -1, 0, hatch);
  await cross(hatch, 0, -1, hatch);
  await cross(breach.b, -1, 0, breach.a);
});
test('a ledge cannot be climbed: the server refuses the step and the player stays put', async () => {
  // beside the southern gangway: the plank is two tiers above the marsh or more
  const s = layer(map, 0), solid = effective(s.tiles, s.cols, s.walls);
  let step;
  for (let y = 48; y < 54 && !step; y++) for (const [x, u] of [[69, 70], [72, 71]])
    if (solid[y * s.cols + x] !== 'U' && !canTraverse(map, x, y, u, y)) step ??= [{ x, y }, { x: u, y }];
  assert.ok(step, 'the gangway has a drop at its side');
  await place([step[0], { x: 3, y: 46 }]);
  const r = await emit(players[0].socket, 'token:move', { id: players[0].id, ...step[1], step: true });
  assert.match(r?.error || '', /No route here/);
  assert.equal(key((await view(players[0])).me), key(step[0]));
});
