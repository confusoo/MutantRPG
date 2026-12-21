// Offline build of the Compêndio da Zona I places (scripts/world/compendium.mjs).
// Writes maps/cz_*.json, their previews in public/world/ and a catalog of its
// own (public/world/compendium.json), so the atlas build (build-world.mjs) and
// this one never rewrite each other's files.  Run: node scripts/build-compendium.mjs
import { openUp, reachable, effective } from '../sector-rules.js';
import { makeMap, reconcile, tidy } from './world/kit.mjs';
import { ARC, LAYOUTS, STORIES, DEEP } from './world/compendium.mjs';
import { NPCS } from './world/compendium-npcs.mjs';
import { sanitizeTalk } from '../talk.js';
import { WORLD_PROPS } from '../public/world-art.js';
import { writeFileSync, mkdirSync } from 'node:fs';

const PROPS = new Set(WORLD_PROPS);
const ALIAS = { map: 'paper', book: 'books', basket: 'sack' };
const COLORS = { Q: '#4a4438', J: '#36322a', '.': '#746048', ',': '#777348', ';': '#4a613b', '"': '#3f5530', t: '#4d4134', _: '#414345', '-': '#8a8a78', l: '#77776c', r: '#6d6258', s: '#4a4540', a: '#999082', d: '#85704f', w: '#2f525a', '~': '#4b7172', '%': '#4a3f2e', j: '#5b6b3a', R: '#719444', o: '#6c6a63', G: '#8fb0b0', B: '#925e46', W: '#806749', h: '#785d4e', '#': '#b8bcc4', U: '#7a4c32', C: '#5a5550', X: '#252b2a', I: '#cfd2d6', N: '#8c6b46', x: '#777d7a', k: '#9b7a4d', f: '#d8d4c8', L: '#c9b27c', F: '#d57a2c', D: '#7d6a4c' };
const svg = (tiles, cols, rows, bg) => {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${COLORS[bg] || '#615e45'}"/>`;
  for (let y = 0; y < rows; y++) { let st = 0; for (let x = 1; x <= cols; x++) if (x === cols || tiles[y * cols + x] !== tiles[y * cols + st]) { const ch = tiles[y * cols + st]; if (ch !== bg) s += `<path fill="${COLORS[ch] || '#615e45'}" d="M${st} ${y}h${x - st}v1H${st}z"/>`; st = x; } }
  return s + '</svg>';
};
const BLOCKY = 'eSyFDmcgQJ';

mkdirSync('public/world', { recursive: true });
const catalog = [];
ARC.forEach(([env, cols, rows, ground, name], si) => {
  const m = makeMap(cols, rows, ground, 900 + si);
  const L = LAYOUTS[env](m);
  const { out, start, stairs } = L;
  const secrets = [];
  out.forEach((b, i) => {
    const [prop, thing, lore] = STORIES[env][i];
    secrets.push({ id: `${env}-secret-${i}`, x: b.clue.x, y: b.clue.y, title: thing + ' · ' + b.name, text: lore, secret: true });
    m.details.push({ type: prop, x: b.clue.x, y: b.clue.y, w: 1, h: 1, v: i });
  });
  for (const d of m.details) if (!PROPS.has(d.type)) d.type = ALIAS[d.type] || 'crate';
  m.put(stairs.x, stairs.y, 'L');
  let cells = openUp(m.cells.join(''), cols, rows, [start, stairs]).split('');
  // the stairs and the squares around them stay clear of furniture
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = (stairs.y + dy) * cols + stairs.x + dx; if (BLOCKY.includes(cells[k])) cells[k] = 'x'; }
  const floors = [];
  const off = (p) => (d) => !(d.x <= p.x && p.x < d.x + d.w && d.y <= p.y && p.y < d.y + d.h);
  const surface = { level: 0, name: 'Superfície', tiles: '', items: [], labels: m.labels, details: m.details.filter(off(stairs)), buildings: m.buildings.map(({ id, name, x, y, w, h, door, roof }) => ({ id, name, x, y, w, h, door, roof })), secrets, revealed: {}, start: stairs };
  surface.labels.push({ x: stairs.x, y: stairs.y - 1, text: '▼ ' + L.below[0].name });
  floors.push(surface);
  // the floors below, one under the other
  let above = stairs;
  L.below.forEach((level, li) => {
    const b = makeMap(cols, rows, 'X', 950 + si * 7 + li);
    const r = level.build(b);
    if (r.up.x !== above.x || r.up.y !== above.y) throw new Error(`${env} ${level.name}: stairs do not line up`);
    b.put(r.up.x, r.up.y, 'L');
    if (r.down) b.put(r.down.x, r.down.y, 'L');
    const fsecrets = r.clue.map((c, n) => ({ id: `${env}-under-${li}-${n}`, x: c.x, y: c.y, title: 'Achado · ' + level.name, text: DEEP[env][li][n], secret: true }));
    const t = openUp(b.cells.join(''), cols, rows, [r.up, ...(r.down ? [r.down] : [])]).split('');
    for (const p of [r.up, r.down].filter(Boolean)) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = (p.y + dy) * cols + p.x + dx; if (BLOCKY.includes(t[k])) t[k] = 'x'; }
    const tiles = t.join('');
    let details = b.details.filter(off(r.up));
    if (r.down) details = details.filter(off(r.down));
    for (const d of details) if (!PROPS.has(d.type)) d.type = ALIAS[d.type] || 'crate';
    if (r.down) b.labels.push({ x: r.down.x, y: r.down.y - 1, text: '▼ ' + L.below[li + 1].name });
    floors.push({ level: -(li + 1), name: level.name, tiles, items: [], labels: b.labels, details: tidy(tiles, cols, reconcile(tiles, cols, details), fsecrets), buildings: [], secrets: fsecrets, revealed: {}, start: r.up });
    above = r.down;
  });
  floors[0].tiles = cells.join('');
  floors[0].details = tidy(floors[0].tiles, cols, reconcile(floors[0].tiles, cols, floors[0].details), secrets);
  // a blocking mark whose prop was dropped becomes the floor around it again
  floors.forEach((f) => {
    const t = f.tiles.split(''), covered = new Set();
    for (const d of f.details) for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) covered.add(y * cols + x);
    for (let i = 0; i < t.length; i++) if ((t[i] === 'Q' || t[i] === 'J') && !covered.has(i)) {
      const near = [i - 1, i + 1, i - cols, i + cols].map((k) => t[k]).filter((c) => c && !'QJ#BvhWUCXfZw'.includes(c));
      t[i] = near[0] || 'x';
    }
    f.tiles = t.join('');
  });
  // a clue nobody can walk up to moves to the nearest square that can be reached
  floors.forEach((f, fi) => {
    const walk = reachable(effective(f.tiles, cols, {}, false), cols, rows, fi ? f.start : start, 0);
    const cand = [...walk.keys()].map((k) => k.split(',').map(Number));
    for (const c of f.secrets) {
      if ('#BvhWUCXfZw'.includes(f.tiles[c.y * cols + c.x])) { const [x, y] = cand.reduce((bb, p) => (Math.hypot(p[0] - c.x, p[1] - c.y) < Math.hypot(bb[0] - c.x, bb[1] - c.y) ? p : bb)); const d = f.details.find((d) => d.x === c.x && d.y === c.y && d.w === 1); if (d) Object.assign(d, { x, y }); Object.assign(c, { x, y }); continue; }
      if ([-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => walk.has(`${c.x + dx},${c.y + dy}`)))) continue;
      const [x, y] = cand.reduce((bb, p) => (Math.hypot(p[0] - c.x, p[1] - c.y) < Math.hypot(bb[0] - c.x, bb[1] - c.y) ? p : bb));
      Object.assign(c, { x, y });
    }
  });
  // the people: each on the nearest free square it can be reached on
  const npcs = [];
  for (const [x0, y0, key, fl = 0] of [...L.npcs, ...(L.belowNpcs || [])]) {
    const def = NPCS[key];
    if (!def) throw new Error(`${env}: no NPC ${key}`);
    const f = floors[fl];
    const walk = reachable(effective(f.tiles, cols, {}, false), cols, rows, fl ? f.start : start, 0);
    const busy = new Set([...npcs.filter((n) => n.floor === fl).map((n) => `${n.x},${n.y}`), ...f.secrets.map((c) => `${c.x},${c.y}`), `${f.start.x},${f.start.y}`, `${start.x},${start.y}`]);
    let best = null;
    for (const k of walk.keys()) {
      if (busy.has(k) || f.tiles[(+k.split(',')[1]) * cols + +k.split(',')[0]] === 'L') continue;
      const [x, y] = k.split(',').map(Number), d = Math.hypot(x - x0, y - y0);
      if (!best || d < best.d) best = { x, y, d };
    }
    npcs.push({ key, x: best.x, y: best.y, floor: fl, level: f.level, label: def.label, icon: def.icon, foe: def.foe || null, hidden: !!def.hidden || (!!def.foe && !def.talk), talk: sanitizeTalk({ lines: def.talk }) });
  }
  const anim = [...L.anim, ...(L.belowAnim || [])].map(([kind, x, y, w, h, floor]) => ({ kind, x, y, w, h, level: floor ? -floor : 0 }));
  const s = { name, env, cols, rows, seed: 1, rot: 1, tiles: floors[0].tiles, items: [], revealed: {}, start, labels: floors[0].labels, autoReveal: true, sight: 5, glimpse: 10, moveLimit: 4, floors, floor: 0, templateId: env, templateVersion: env === 'cz_saurios' ? 3 : 1, details: floors[0].details, buildings: floors[0].buildings, secrets: floors[0].secrets, walls: {}, arc: 'compendio1', npcs, anim, ...(L.links ? { links: L.links } : {}) };
  writeFileSync(`maps/${env}.json`, JSON.stringify(s));
  writeFileSync(`public/world/${env}.svg`, svg(floors[0].tiles, cols, rows, ground));
  const floorList = floors.map((f, i) => { const preview = i ? `/world/${env}-${i}.svg` : `/world/${env}.svg`; if (i) writeFileSync(`public/world/${env}-${i}.svg`, svg(f.tiles, cols, rows, 'X')); return { level: f.level, name: f.name, preview }; });
  catalog.push({ id: env, name, special: true, arc: 'Compêndio da Zona I', cols, rows, floors: floors.length, floorList, landmarks: out.map((b) => m.labels.find((l) => l.text === b.name) || { x: b.clue.x, y: b.clue.y, text: b.name }), preview: `/world/${env}.svg` });
});
writeFileSync('public/world/compendium.json', JSON.stringify(catalog));
console.log(`Authored ${catalog.length} Compêndio maps.`);
