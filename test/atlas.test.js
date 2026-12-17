import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAtlasSector, ENVIRONMENTS } from '../sectors.js';
test('all atlas templates are fixed, independent and contain no loot', () => {
  for (const env of Object.keys(ENVIRONMENTS)) {
    const a = loadAtlasSector(env), b = loadAtlasSector(env);
    assert.deepEqual(a, b);
    assert.equal(a.tiles.length, a.cols * a.rows);
    assert.equal(a.items.length, 0);
    for (const floor of a.floors) assert.equal((floor.items || []).length, 0);
    a.items.push({ name: 'GM loot' });
    a.tiles = '';
    assert.deepEqual(loadAtlasSector(env), b);
  }
  assert.equal(loadAtlasSector('invalid'), null);
});

import { reachable, effective, campGround } from '../sector-rules.js';
// the Estação's island is reached by boat: there the deep lake counts as a way
const ways = (s, tiles) => (s.templateId === 'esp_estacao' ? tiles.replace(/w/g, '~') : tiles);
import { WORLD_PROPS, PROP_INFO } from '../public/world-art.js';
test('all authored landmarks and floor landings are reachable and within bounds',()=>{
 for(const env of Object.keys(ENVIRONMENTS)){
  const s=loadAtlasSector(env);
  const walk=reachable(effective(ways(s,s.tiles),s.cols,{},campGround(s)),s.cols,s.rows,s.start,0);
  // every building with a door can be walked into (a roof sunk in the ash has none)
  for(const b of s.buildings.filter(b=>b.door))assert.ok(walk.has(`${b.door.x},${b.door.y}`),`${env}: ${b.name||b.id}`);
  for(const f of s.floors){
   assert.equal(f.tiles.length,s.cols*s.rows);
   for(const p of f.details||[])assert.ok(p.x>=0&&p.y>=0&&p.x+p.w<=s.cols&&p.y+p.h<=s.rows,`${env} prop ${p.type}`);
   for(const secret of f.secrets||[])assert.ok(secret.text&&secret.x>=0&&secret.x<s.cols&&secret.y>=0&&secret.y<s.rows);
   if(f.start){const cells=reachable(f.tiles,s.cols,s.rows,f.start,0);assert.ok(cells.size>40,env+' landing');}
  }
 }
 assert.equal(new Set(WORLD_PROPS).size,WORLD_PROPS.length);
});

// Phase 2: every location has its own layout and no large blank stretch.
test('atlas locations are composed differently and have no empty expanses', () => {
  const envs = Object.keys(ENVIRONMENTS), maps = envs.map((e) => loadAtlasSector(e));
  for (const s of maps) {
    // the largest square made only of the most common tile
    const count = {};
    for (const c of s.tiles) count[c] = (count[c] || 0) + 1;
    const common = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
    const dp = new Array(s.cols).fill(0);
    let best = 0;
    for (let y = 0; y < s.rows; y++) {
      let prev = 0;
      for (let x = 0; x < s.cols; x++) {
        const above = dp[x];
        dp[x] = s.tiles[y * s.cols + x] === common ? (x && y ? Math.min(dp[x], dp[x - 1], prev) + 1 : 1) : 0;
        prev = above;
        best = Math.max(best, dp[x]);
      }
    }
    assert.ok(best <= 32, `${s.templateId}: a blank ${best}×${best} stretch`);
  }
  // building footprints overlap little between any two locations
  const mask = (s) => new Set(s.buildings.flatMap((b) => Array.from({ length: b.w * b.h }, (_, i) => `${b.x + (i % b.w)},${b.y + Math.floor(i / b.w)}`)));
  for (let i = 0; i < maps.length; i++)
    for (let j = i + 1; j < maps.length; j++) {
      const a = mask(maps[i]), b = mask(maps[j]);
      let both = 0;
      for (const k of a) if (b.has(k)) both++;
      assert.ok(both / (a.size + b.size - both) < 0.35, `${envs[i]} and ${envs[j]} share their layout`);
    }
});

// Phase 3: stairs line up between floors, landings are clear, every clue can be reached.
test('atlas floors: matching stairs, clear landings, reachable clues', () => {
  for (const env of Object.keys(ENVIRONMENTS)) {
    if (env === 'arca') continue; // the Arca keeps its own hatch and lower level
    const s = loadAtlasSector(env);
    const at = (tiles, p) => tiles[p.y * s.cols + p.x];
    for (let i = 0; i < s.floors.length; i++) {
      const f = s.floors[i], start = i === 0 ? s.start : f.start;
      const walk = reachable(effective(ways(s, f.tiles), s.cols, {}, false), s.cols, s.rows, start, 0);
      if (i > 0) {
        // the stairs you arrive on are under (or over) stairs on the floor above
        assert.equal(at(f.tiles, f.start), 'L', `${env} ${f.name} landing`);
        // the floor next to it towards the surface (above a cellar, below an upper floor)
        const toward = f.level < 0 ? f.level + 1 : f.level - 1, parent = s.floors.find((p) => (p.level ?? 0) === toward) || s.floors[0];
        assert.equal(at(parent.tiles, f.start), 'L', `${env} ${f.name} stairs on the floor towards the surface`);
        assert.ok(walk.has(`${f.start.x},${f.start.y}`), `${env} ${f.name} landing walkable`);
      }
      if (i === 0 && s.floors.length > 1) assert.ok(walk.has(`${f.start.x},${f.start.y}`), `${env}: the stairs down can be reached`);
      // nothing stands on a landing, and a group of six has room around it
      const land = i === 0 ? f.start : f.start;
      if (land) {
        assert.ok(!(f.details || []).some((d) => d.x === land.x && d.y === land.y), `${env} ${f.name}: prop on the stairs`);
        let room = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (walk.has(`${land.x + dx},${land.y + dy}`)) room++;
        assert.ok(room >= 6, `${env} ${f.name}: only ${room} squares by the stairs`);
      }
      // every clue on this floor can be walked up to
      const near = (x, y) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => walk.has(`${x + dx},${y + dy}`)));
      for (const c of f.secrets || []) assert.ok(near(c.x, c.y), `${env} ${f.name}: clue at ${c.x},${c.y} out of reach`);
    }
  }
});

test('every written find in the atlas is its own text, eight per place', () => {
  const seen = new Map();
  for (const env of Object.keys(ENVIRONMENTS)) {
    const s = loadAtlasSector(env);
    assert.equal(s.floors[0].secrets.filter((x) => x.id.includes('-secret-')).length, 8, env);
    for (const f of s.floors) for (const x of f.secrets || []) {
      assert.ok(!seen.has(x.text), `${env} repeats ${seen.get(x.text)}`);
      seen.set(x.text, env);
    }
  }
  // whose badge 047 was is said in one place only, the Arca
  const reveal = [...seen].filter(([t]) => /Ancião/.test(t) && /047/.test(t));
  assert.deepEqual(reveal.map(([, env]) => env), ['arca']);
});

// Phase 4: what is drawn and what is in the way are the same squares
test('every prop is in the registry and its art covers exactly its blocking squares', () => {
  const walls = new Set('#BvhWUCXfwZ'.split(''));
  const used = new Set();
  for (const env of Object.keys(ENVIRONMENTS)) {
    const s = loadAtlasSector(env);
    s.floors.forEach((f, fi) => {
      const covered = new Set();
      for (const d of f.details || []) if (PROP_INFO[d.type]?.solid) for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) covered.add(y * s.cols + x);
      const clue = new Set((f.secrets || []).map((c) => `${c.x},${c.y}`));
      for (const d of f.details || []) {
        const info = PROP_INFO[d.type];
        assert.ok(info, `${env}: ${d.type} is not in the registry`);
        used.add(d.type);
        if (info.only) assert.ok(info.only.includes(env), `${env}: ${d.type} belongs to ${info.only}`);
        // a find is a thing to look at up close: its square stays walkable
        if (clue.has(`${d.x},${d.y}`) && d.w === 1) continue;
        for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) {
          const ch = f.tiles[y * s.cols + x];
          if (info.solid) {
            assert.ok(ch === (info.solid === 2 ? 'J' : 'Q') || walls.has(ch) || ch === 'Q', `${env} floor ${fi}: ${d.type} at ${x},${y} stands on '${ch}'`);
          } else assert.ok(ch !== 'Q' && ch !== 'J' || covered.has(y * s.cols + x), `${env}: open ${d.type} at ${x},${y} sits on a blocking mark`);
        }
      }
      // and no blocking mark without a solid prop drawn on it
      for (let i = 0; i < f.tiles.length; i++) if (f.tiles[i] === 'Q' || f.tiles[i] === 'J') assert.ok(covered.has(i), `${env} floor ${fi}: mark at ${i % s.cols},${Math.floor(i / s.cols)} has no prop`);
    });
  }
  // the large props are used, and each place-specific one in its place
  for (const k of ['car', 'truck', 'bus', 'tractor', 'stall', 'bigtree', 'watertower', 'press', 'tank', 'altar', 'bike', 'throne', 'pod']) assert.ok(used.has(k), k);
});

// what moves on the map: found once, drawn only in view, still at t = 0
import { animLayer } from '../public/world-anim.js';
test('animated flames, glows and bubbles are found and drawn only in view', () => {
  const sec = { tiles: 'F..R' + '....', details: [{ type: 'candle', x: 1, y: 1, w: 1, h: 1, v: 0 }, { type: 'pod', x: 2, y: 0, w: 2, h: 2, v: 0 }, { type: 'pod', x: 0, y: 0, w: 2, h: 2, v: 8 }, { type: 'lamp', x: 0, y: 1, w: 1, h: 1, v: 2 }] };
  const a = animLayer(sec, 4);
  assert.equal(a.count, 4, 'fire, pool, candle, one working pod (a broken pod and an unlit lamp do not move)');
  const calls = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => calls.push(k)), set: () => true });
  assert.equal(a.draw(ctx, 16, 0, { left: 0, top: 0, right: 4, bottom: 2 }), 4);
  assert.ok(calls.includes('fillRect'));
  assert.equal(a.draw(ctx, 16, 500, { left: 40, top: 40, right: 50, bottom: 50 }), 0, 'nothing in view, nothing drawn');
  assert.equal(animLayer({ ...sec, camp: true }, 4), null, "the Ark's camp has its own lights");
  // every atlas place with a burn barrel or a pod has something that moves
  for (const env of ['esp_estacao', 'esp_helldrivers', 'cratera']) assert.ok(animLayer(loadAtlasSector(env), loadAtlasSector(env).cols)?.count > 0, env);
});

// no two props on a square, none stuck in walls or deep water, none on stairs
// or a landing; only things that hang on a wall or float may sit there
test('no overlapping props, and none in walls, water, stairs or landings', () => {
  const WALL = new Set('#BvhWUCXfZ'.split(''));
  const ON_WALL = new Set(['window', 'vine', 'poster', 'banner', 'plaque', 'clock', 'photo', 'flag']);
  const ON_WATER = new Set(['boat', 'reeds', 'net']);
  for (const env of Object.keys(ENVIRONMENTS)) {
    const s = loadAtlasSector(env);
    s.floors.forEach((f, fi) => {
      const seen = new Map();
      for (const d of f.details || []) for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) {
        const k = `${x},${y}`, ch = f.tiles[y * s.cols + x], at = `${env} floor ${fi}: ${d.type} at ${k}`;
        assert.ok(!seen.has(k), `${at} overlaps ${seen.get(k)}`);
        seen.set(k, d.type);
        if (WALL.has(ch)) assert.ok(ON_WALL.has(d.type), `${at} is inside a wall`);
        if (ch === 'w') assert.ok(ON_WATER.has(d.type), `${at} is in deep water`);
        assert.ok(ch !== 'L' && ch !== 'H', `${at} is on the stairs`);
      }
      const start = f.start || (fi === 0 ? s.start : null);
      if (start) assert.ok(!seen.has(`${start.x},${start.y}`), `${env} floor ${fi}: a prop on the landing`);
    });
  }
});

test('A Estação Pura: past the reeds the lake is deep, the island needs a boat', () => {
  const s = loadAtlasSector('esp_estacao');
  const feet = reachable(effective(s.tiles, s.cols, {}, false), s.cols, s.rows, s.start, 0);
  for (const b of s.buildings.filter((b) => b.door)) assert.ok(!feet.has(`${b.door.x},${b.door.y}`), `${b.name} reached on foot`);
  assert.ok(feet.size > 2000, 'the west shore is still walkable');
});
