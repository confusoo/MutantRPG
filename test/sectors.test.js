import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { ENVIRONMENTS, TILES, generateSector, generateFloor, loadAtlasSector } from '../sectors.js';
import { reachable, checkMove, sight, sightObjects, fits, effective } from '../sector-rules.js';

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
      for (const st of starts) for (const k of reachable(effective(f.tiles, s.cols, null, f.level === 0 && s.camp), s.cols, s.rows, st, 0).keys()) seen.add(k);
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
  assert.equal(g.map.cols, 160);
  assert.equal(g.sector.items.length, 0);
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
  const reach = reachable(tiles, 160, 128, mine, 4);
  const far = [...reachable(tiles, 160, 128, mine, 0).entries()].find(([, d]) => d === 6)[0].split(',').map(Number);
  let r = await emit(pl, 'token:move', { id: mine.id, x: far[0], y: far[1] });
  assert.match(r.error, /Too far|wall is in the way/);
  assert.deepEqual(r.args, { n: 4 });
  const wall = tiles.indexOf('B');
  r = await emit(pl, 'token:move', { id: mine.id, x: wall % 160, y: (wall / 160) | 0 });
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
  assert.match((await emit(pl, 'sector:break', { x: wk % 160, y: (wk / 160) | 0 })).error, /Only the GM/);
  assert.match((await emit(gm, 'sector:break', { x: 0, y: 0 })).error || '', /Only walls|^$/);
  wait = nextState(gm, (s) => s.sector.tiles[wk] === 'r');
  assert.ok((await emit(gm, 'sector:break', { x: wk % 160, y: (wk / 160) | 0 })).ok);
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
  wait = nextState(gm, (s) => s.sector.walls[`${wk2 % 160},${(wk2 / 160) | 0}`] === 'p');
  await emit(gm, 'sector:walls', { cells: [[wk2 % 160, (wk2 / 160) | 0]], mode: 'p' });
  await wait;

  // each map keeps its own ambient sound volume, sent to everyone; only the GM sets it
  assert.equal(broken.sector.ambVol, 100);
  assert.match((await emit(pl, 'sector:update', { id: a.id, ambVol: 0 })).error, /Only the GM/);
  wait = nextState(pl, (s) => s.sector.ambVol === 200);
  await emit(gm, 'sector:update', { id: a.id, ambVol: 999 });
  await wait;
  wait = nextState(pl, (s) => s.sector.ambVol === 35);
  await emit(gm, 'sector:update', { id: a.id, ambVol: 35 });
  await wait;

  // walk next to a find (the GM lifts the limit for the test)
  await emit(gm, 'sector:update', { id: a.id, moveLimit: 0 });
  wait=nextState(gm,s=>s.sector.items.some(i=>i.name==='Manual find'));
  await emit(gm,'sector:item',{op:'add',kind:'scrap',name:'Manual find',x:fx+1,y:fy});
  g=await wait;
  const target=g.sector.items.find(i=>i.name==='Manual find');
  const all = reachable(tiles, 160, 128, { x: fx, y: fy }, 0);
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
  assert.equal(g.sector.tiles[10 * 160 + 10], 'w');
  assert.ok(g.sector.items.some((i) => i.name === 'Strange box' && !i.found));
  assert.ok(g.sector.items.find((i) => i.id === target.id).found, 'finds persist per sector');
  assert.equal(g.sectors.length, 2);

  // floors: a basement under the buildings, with its own fog and NPCs
  const before = g.tokens.length;
  const fl = await emit(gm, 'sector:floor', { op: 'add', dir: 'down', seed: 9 });
  assert.ok(fl.error);
  fl.index = 1;
  wait = nextState(gm, (s) => s.sector.floors[s.sector.floor].level === -1);
  await emit(gm, 'sector:floor', { op: 'switch', index: fl.index });
  g = await wait;
  assert.equal(g.sector.floors.length, loadAtlasSector('ruinas_deterioradas').floors.length, 'the permanent floors of this location');
  assert.ok(g.sector.tiles.includes('L'), 'stairs down');
  assert.ok(g.tokens.some((t) => t.owner === me.playerId), 'players go along');
  await emit(gm, 'token:add', { label: 'Cellar rat', x: 20, y: 20 });
  const ground = g.sector.floors.findIndex((f) => f.level === 0);
  wait = nextState(gm, (s) => s.sector.floor === ground);
  await emit(gm, 'sector:floor', { op: 'switch', index: ground });
  g = await wait;
  assert.ok(!g.tokens.some((t) => t.label === 'Cellar rat'), 'basement NPC stays downstairs');
  assert.equal(g.tokens.length, before);
  assert.equal(g.sector.tiles[10 * 160 + 10], 'w', 'ground tiles come back');

  // back to the free map brings the old NPC back
  wait = nextState(gm, (s) => !s.sector);
  await emit(gm, 'sector:switch', { id: null });
  g = await wait;
  assert.ok(g.tokens.some((t) => t.label === 'Old rat'));
  assert.equal(g.map.cols, 24);
  gm.close(); pl.close();
});

test('Arca districts cover every project, with connected NPCs and hidden chambers',async()=>{
 const {districts,hatch,residents}=await import('../ark-map.js');
 const {projects}=await import('../public/livro.js');
 const {iconById}=await import('../public/tokens.js');
 const mapped=districts.flatMap(d=>d[3].split('|'));
 assert.deepEqual(mapped.sort(),[...projects.map(x=>x.name),'Expedição à Zona'].sort());
 const s=generateSector({env:'arca',seed:42});
 assert.deepEqual([s.cols,s.rows,s.rot],[128,96,0]);
 const index=hatch.y*s.cols+hatch.x;
 assert.equal(s.tiles[index],'e');
 assert.equal(s.floors[1].tiles[index],'H');
 const surface=reachable(effective(s.tiles,s.cols,null,true),s.cols,s.rows,s.start,0);
 const lower=reachable(effective(s.floors[1].tiles,s.cols),s.cols,s.rows,hatch,0);
 const besideHatch=[-1,0,1].some(dy=>[-1,0,1].some(dx=>surface.has((hatch.x+dx)+','+(hatch.y+dy))));
 for(const [x,y,label,icon,l] of residents){
   assert.ok(iconById[icon]);
   assert.ok((l?lower:surface).has(x+','+y),label);
 }
 for(const [x,y,title] of districts)assert.ok(surface.has(x+','+y),title);
 // the hatch hides under a cupboard: you can't stand on it, only next to it
 assert.ok(besideHatch);
});
test('Arca is playable with concealed lower level, discovery, visits, return and regeneration', {timeout:10000},async t=>{
 const gm=io('http://localhost:'+PORT),pl=io('http://localhost:'+PORT);
 t.after(()=>{gm.close();pl.close()});
 const room=await emit(gm,'room:create',{name:'GM',book:true});
 await emit(gm,'room:join',room);
 const seat=await emit(pl,'room:join',{code:room.code,name:'João'});
 await emit(pl,'token:add',{icon:'stalker',x:1,y:1});
 let wait=nextState(pl,st=>st.sector?.env==='arca');
 const {id}=await emit(gm,'sector:generate',{env:'arca',open:true});
 const surface=await wait;
 assert.equal(surface.sector.floors.length,1);
 assert.equal(surface.sector.camp,true);
 assert.doesNotMatch(JSON.stringify(surface),/Fiado só amanhã|317 riscos/);
 assert.equal(surface.tokens.length,15);
 assert.doesNotMatch(JSON.stringify(surface),/Nova Sect|Oráculo Nova|Passagem sob|Iniciado/);
 const player=surface.tokens.find(x=>x.owner===seat.playerId);
 const prego=surface.tokens.find(t=>t.label==='Prego');
 assert.ok(surface.tokens.some(t=>t.veh?.keyRequired));
 assert.ok(surface.sector.labels.some(l=>l.text.includes('Garagem')));
 await emit(gm,'token:move',{id:player.id,x:49,y:53});
 assert.ok((await emit(pl,'talk:open',{id:prego.id})).ok);
 assert.ok((await emit(pl,'talk:choose',{option:'o1-1'})).ok);
 wait=nextState(pl,st=>st.sheets[seat.playerId].items.some(i=>i.key==='arkkey'));
 assert.ok((await emit(pl,'talk:choose',{option:'o2-1'})).ok);
 await wait;
 const merchant=surface.tokens.find(x=>x.label==='Mercante');
 assert.ok((await emit(pl,'merchant:open',{id:player.id})).error);
 assert.ok((await emit(pl,'merchant:open',{id:merchant.id})).ok);
 wait=nextState(pl,st=>st.log.some(it=>it.args?.title==='Fiado só amanhã'));
 await emit(gm,'token:move',{id:player.id,x:59,y:49});
 const story=await wait;
 assert.ok(story.log.some(it=>it.args?.title==='Fiado só amanhã'));
 assert.match(JSON.stringify(story.log),/317 riscos/);
 const {hatch}=await import('../ark-map.js');
 wait=nextState(pl,st=>st.sector.tiles[hatch.y*176+hatch.x]==='H');
 await emit(gm,'token:move',{id:player.id,...hatch});
 const revealed=await wait;
 const preview=await emit(gm,'sector:restore',{id:revealed.sector.id,preview:true});
 assert.equal(preview.changes[0].cells,0,'discovered hatch is not an edit');
 wait=nextState(pl);
 assert.ok((await emit(gm,'sector:restore',{id:revealed.sector.id})).ok);
 const restored=await wait;
 assert.equal(restored.sector.tiles[hatch.y*176+hatch.x],'H');
 assert.ok(restored.sector.labels.some(l=>l.text==='Feira'));
 assert.ok(!restored.sector.labels.some(l=>l.secret));
 assert.ok((await emit(pl,'sector:floor',{op:'switch',index:1})).error);
 wait=nextState(pl,st=>st.sector.floors[0].level===-1);
 await emit(gm,'sector:floor',{op:'switch',index:1});
 const below=await wait;
 assert.equal(below.sector.camp,false);
 assert.equal(below.map.fog,true);
 assert.equal(below.table.merchant,null);
 assert.ok((await emit(pl,'merchant:open',{id:merchant.id})).error);
 assert.equal(below.tokens.find(x=>x.id===player.id).x,hatch.x);
 wait=nextState(pl,st=>st.sector.floors[0].level===0);
 await emit(gm,'sector:floor',{op:'switch',index:0});
 assert.equal((await wait).tokens.length,15);
 assert.ok((await emit(gm,'sector:reroll',{id,seed:9})).error);

});

test('Camp has no asphalt, road markings or unreachable story props',async()=>{
 const {camp}=await import('../public/camp.js');
 const {residents,districts,hatch}=await import('../ark-map.js');
 for(const seed of [1,9,42,99,334,500,9821]){
  const s=generateSector({env:'arca',seed});
  assert.doesNotMatch(s.tiles,/[_-]/);
  const reach=reachable(effective(s.tiles,s.cols,null,true),s.cols,s.rows,s.start,0);
  const near=(x,y)=>[-1,0,1].some(dy=>[-1,0,1].some(dx=>reach.has((x+dx)+','+(y+dy))));
  assert.equal(s.items.filter(it=>it.story).length,5);
  for(const {x,y,tile} of camp)assert.equal(s.tiles[y*s.cols+x],tile,x+','+y);
  for(const [x,y] of [...districts,...residents.filter(r=>!r[4])]){
    assert.ok(reach.has(x+','+y),seed+' at '+x+','+y);
  }
  // story signs and the cupboard over the hatch are solid: you read them from beside them
  for(const [x,y] of [[hatch.x,hatch.y],...s.items.map(it=>[it.x,it.y])])assert.ok(near(x,y),seed+' near '+x+','+y);
 }
});

test('Camp props use one-cell humans as reference across all size variants', async () => {
  const { camp } = await import('../public/camp.js');
  const { propWidth } = await import('../public/camp-art.js');
  const widths = (kind) => camp.filter(p => p.kind === kind).map(propWidth);
  assert.ok(camp.every(p => propWidth(p) > 0));
  assert.ok(widths('tent').every(w => w >= 1.5 && w <= 2.5));
  assert.ok(widths('stall').every(w => w >= 2 && w <= 2.5));
  assert.ok(Math.max(...widths('tent')) * 2 < Math.min(...widths('bus')));
  assert.ok(Math.max(...widths('fire')) < Math.min(...widths('tent')));
});

test(
  'Light follows walls, hides old finds and closes merchant access outside sight',
  { timeout: 10000 },
  async (t) => {
    const gm = io('http://localhost:' + PORT),
      pl = io('http://localhost:' + PORT);
    t.after(() => {
      gm.close();
      pl.close();
    });
    const room = await emit(gm, 'room:create', { name: 'GM', book: true });
    await emit(gm, 'room:join', room);
    const seat = await emit(pl, 'room:join', { code: room.code, name: 'João' });
    await emit(gm, 'sector:generate', { env: 'arca', seed: 42, open: true });
    await emit(gm, 'map:settings', { dynamicLight: true, lightRadius: 5, arkNight: true });
    // wait for the state that has the token: an earlier update can still be on its way
    let wait = nextState(pl, (st) => st.tokens.some((t) => t.owner === seat.playerId));
    await emit(pl, 'token:add', { x: 0, y: 0 });
    const start = await wait;
    const id = start.tokens.find((t) => t.owner === seat.playerId).id;
    // the layout goes whole (darkness hides it) so the map doesn't redraw differently at each step
    assert.ok(!start.sector.tiles.includes('?'));
    assert.ok(!start.tokens.some((t) => t.label === 'Mercante'));
    await emit(gm, 'token:move', { id, x: 59, y: 49 });
    await emit(gm, 'token:move', { id, x: 64, y: 56 });
    // moves are sent a moment later in one batch: wait for the state with the new wall
    wait = nextState(pl, (st) => st.sector.walls['64,55'] === 'b');
    await emit(gm, 'sector:walls', { cells: [[64, 55]], mode: 'b' });
    const wall = await wait;
    assert.equal(wall.map.revealed['64,55'], 1);
    assert.ok(!wall.map.revealed['64,54']);
    assert.ok(!wall.sector.items.some((i) => i.story));
    wait = nextState(pl, (st) => st.sector.walls['64,55'] !== 'b');
    await emit(gm, 'sector:walls', { cells: [[64, 55]], mode: 'p' });
    const merchant = (await wait).tokens.find((t) => t.label === 'Mercante');
    assert.ok(merchant);
    assert.ok((await emit(pl, 'merchant:open', { id: merchant.id })).ok);
    wait = nextState(pl, (st) => !st.sector.camp);
    await emit(gm, 'sector:floor', { op: 'switch', index: 1 });
    const below = await wait;
    assert.equal(below.table.merchant, null);
    assert.ok(!below.map.revealed['64,54']);
    assert.ok(below.map.revealed['43,19']);
    assert.ok(!below.sector.labels.some((l) => l.text === 'Feira'));
    assert.ok((await emit(pl, 'merchant:open', { id: merchant.id })).error);
    wait = nextState(pl);
    await emit(gm, 'map:settings', { dynamicLight: false });
    assert.deepEqual((await wait).map.revealed, {});
  },
);

test('Night sources track painted fires and cover the stage and the stands', async () => {
  const { campLights } = await import('../public/night.js');
  const s = generateSector({ env: 'arca', seed: 42 });
  const lights = campLights(s.tiles, s.cols);
  assert.ok(lights.filter((l) => l.kind === 'torch').length > 35);
  assert.ok(lights.filter((l) => l.kind === 'lamp').length >= 10);
  assert.ok(lights.some((l) => l.kind === 'arena' && l.radius >= 10));
  assert.ok(lights.filter((l) => l.kind === 'fire').length >= 10);
  const extra = campLights('F' + s.tiles.slice(1), s.cols);
  assert.ok(extra.some((l) => l.kind === 'fire' && l.x === 0.5 && l.y < 1));
});

test('solid objects: the Ark\'s bus, cars, stalls and tents block walking over their whole drawing', async () => {
  const { camp, residents, districts, arkStart } = await import('../public/camp.js');
  const { sectorMove } = await import('../sectors.js');
  const { lineOfSight, campGround } = await import('../sector-rules.js');
  const s = generateSector({ env: 'arca', seed: 42 });
  assert.ok(campGround(s));
  const t = effective(s.tiles, s.cols, null, true);
  const free = (x, y) => fits(t, s.cols, s.rows, x, y);
  const bus = camp.find((p) => p.kind === 'bus' && p.x === 46 && p.y === 51);
  for (let dy = -2; dy <= 0; dy++) for (let dx = -2; dx <= 2; dx++) assert.ok(!free(bus.x + dx, bus.y + dy), `bus ${dx},${dy}`);
  for (const kind of ['tent', 'stall']) for (const p of camp.filter((p) => p.kind === kind)) assert.ok(!free(p.x, p.y), `${kind} ${p.x},${p.y}`);
  // the big bus hides what is behind it; a car does not
  const view = sight(t, s.cols, s.rows, { x: bus.x, y: bus.y - 3 }, 5, 5, sightObjects(s));
  assert.ok(view.clear.includes("46,51"));
  assert.ok(!view.clear.includes("46,52"));
  assert.ok(!lineOfSight(t, s.cols, s.rows, bus.x, bus.y - 3, bus.x, bus.y + 1));
  // where people stand and gather stays open
  for (const [x, y, , , level] of [...residents, ...districts]) if (!level) assert.ok(free(x, y), `${x},${y}`);
  assert.ok(free(arkStart.x, arkStart.y));
  // the server refuses a player's step onto the bus, the GM goes anywhere
  const tok = { x: bus.x, y: bus.y + 1, size: 1 };
  assert.ok(free(tok.x, tok.y));
  assert.match(sectorMove(s, tok, bus.x, bus.y, false).error, /in the way/);
  assert.ok(sectorMove(s, tok, bus.x, bus.y, true).ok);
  // the GM's 🧱 can open any cell of it
  s.walls = { [`${bus.x},${bus.y}`]: 'p' };
  assert.ok(sectorMove(s, tok, bus.x, bus.y, false).ok);
  // below ground there are no props
  assert.ok(!campGround({ ...s, floor: s.floors.findIndex((f) => f.level === -1) }));
});

test('wrecks stay solid even at a choke point, other objects allow connectivity repairs', () => {
  // a corridor one cell wide, closed by a car wreck, and a room with a table in a corner
  const map = [
    '##########',
    '#........#',
    '####c#####',
    '#e.......#',
    '##########',
  ].join('');
  const t = effective(map, 10, null);
  assert.ok(!fits(t, 10, 5, 4, 2), 'a car cannot become a passage');
  assert.ok(fits(effective(map.replace('c', 'e'), 10, null), 10, 5, 4, 2));
  assert.ok(!fits(t, 10, 5, 1, 3), 'a table in a corner still blocks');
  assert.ok(!reachable(t, 10, 5, { x: 1, y: 1 }, 0).has('8,3'));
  // two ways round: the wreck blocks, nothing is cut off
  const loop = [
    '#######',
    '#.....#',
    '#.#c#.#',
    '#.....#',
    '#######',
  ].join('');
  assert.ok(!fits(effective(loop, 7, null), 7, 5, 3, 2));
  // furniture, machines, tents and fires block; trees in the wild do not
  for (const ch of 'cmeDF') assert.ok(!fits(ch, 1, 1, 0, 0), ch);
  for (const ch of 'Tt.,;') assert.ok(fits(ch, 1, 1, 0, 0), ch);
});

test('the submarine deck is visible from either beach, but the opposite beach is hidden', () => {
  const s = loadAtlasSector('cz_saurios');
  const owners = sightObjects(s);
  for (const [y, far] of [[51, 37], [35, 49]]) {
    const view = sight(s.tiles, s.cols, s.rows, { x: 58, y }, 5, 16, owners);
    assert.ok(view.clear.includes('58,' + (y === 51 ? 46 : 40)));
    assert.ok(view.dim.includes('58,43'));
    assert.ok(!view.dim.includes('58,' + far));
  }
  const deck = sight(s.tiles, s.cols, s.rows, { x: 72, y: 47 }, 10, 10, owners);
  assert.ok(!deck.clear.includes('72,43'), 'the sail still blocks sight from on deck');
});

test('touching objects stay distinct and GM walls interrupt the visible surface', () => {
  const s = { tiles: '.JJJJ.......', cols: 6, rows: 2, details: [1, 3].map(x => ({ x, y: 0, w: 2, h: 1 })) };
  const view = () => sight(effective(s.tiles, 6, s.walls), 6, 2, { x: 0, y: 0 }, 6, 6, sightObjects(s)).clear.filter(key => key.endsWith(',0'));
  assert.deepEqual(view(), ['0,0', '1,0', '2,0']);
  s.walls = { '1,0': 'b' };
  assert.deepEqual(view(), ['0,0', '1,0']);
});

test('First arc keeps dialogue edits and the nest is reachable without restocking',async()=>{
  const {installArc}=await import('../first-arc.js');
  const sector=loadAtlasSector('esp_estacao');
  sector.id='station';
  const tokens=['Grit','Lambda','Gargantua','Lutrell'].map(label=>({sector:'station',loreNpc:true,label}));
  let count=0;
  const install=()=>installArc({tokens},sector,()=>String(++count));
  install();
  for (const t of tokens) assert.ok(t.talk.lines.length>=2);
  const nest=sector.floors.find(f=>f.level===1);
  const walk=reachable(effective(nest.tiles,sector.cols,nest.walls),sector.cols,sector.rows,nest.start,0);
  for (const item of nest.items) assert.ok(walk.has(item.x+','+item.y));
  const rifle=nest.items.find(i=>i.key==='scraprifle');
  rifle.found=true;
  tokens[0].talk=null;
  install();
  assert.equal(tokens[0].talk,null);
  assert.equal(nest.items.filter(i=>i.key==='scraprifle').length,1);
  assert.ok(rifle.found);
});

test('parked vehicles block every occupied cell and paths through a narrow lane', async () => {
  const { vehicleTerrain } = await import('../sector-rules.js');
  const actor = {id:'walker',x:0,y:0}, car = {id:'car',veh:{},x:2,y:0,size:2};
  const floor = '.'.repeat(12);
  const terrain = vehicleTerrain(floor,6,[car],actor);
  assert.equal(terrain,'..cc....cc..');
  assert.ok(checkMove(terrain,6,2,actor,4,0,6).error);
  assert.equal(vehicleTerrain(floor,6,[car],car),floor);
});
