// Hand-placed composition of every atlas location. Each function receives the
// map kit (kit.mjs) and the eight landmark names, and returns the buildings in
// the order of the names plus where the group arrives and where the stairs to
// the basement are. Coordinates are authored here, once, and compiled to JSON.

import { SCENE, DECOR, SOLID, TOWERS, WALKS, PLOTS, footprint } from '../../public/ark-scene.js';
import { ARK_SCENE_EGGS } from './ark-eggs.mjs';

// furniture sets by purpose
const HOME = ['bed', 'table', 'chair', 'cabinet', 'stove', 'rug', 'lamp', 'clock'];
const SHOP = ['crate', 'cabinet', 'sack', 'bottle', 'poster', 'crate', 'lamp', 'clock'];
const OFFICE = ['table', 'chair', 'archive', 'terminal', 'lamp', 'clock', 'books', 'fan'];
const WORK = ['toolbox', 'engine', 'tire', 'wrench', 'battery', 'locker', 'lamp', 'barrel'];
const LAB = ['console', 'terminal', 'sink', 'glass', 'archive', 'lamp', 'bottle', 'gauge'];
const CLINIC = ['bed', 'sink', 'cabinet', 'bottle', 'lamp', 'chair', 'bath', 'clock'];
const FARM = ['hay', 'sack', 'barrel', 'toolbox', 'crate', 'rope', 'lamp', 'scarecrow'];
const SACRED = ['candle', 'statue', 'bell', 'cross', 'banner', 'books', 'candle', 'rug'];
const FACTORY = ['conveyor', 'generator', 'gauge', 'locker', 'toolbox', 'valve', 'pipe', 'engine'];

// a cluster of small unnamed houses along a line, for towns and villages
function houses(m, env, spots, o = {}) {
  for (const [x, y, w = 8, h = 7, door = 's'] of spots)
    m.building({ env, x, y, w, h, wall: o.wall || m.pick(['B', 'W', '#']), floor: o.floor || 'N', layout: w >= 10 ? 'split' : 'hall', door, props: o.props || HOME, windows: w >= 8 });
}
const trees = (m, x, y, w, h, p = 0.35, ch = 'T') => m.scatter(x, y, w, h, ch, p, (c) => ',;".d'.includes(c));

export const LAYOUTS = {
  // ------------------------------------------------------------------ Arca
  // The original 128 × 96 settlement stays as it is in the top-left corner.
  // The river at its east edge runs south through the new land; the new
  // districts sit south of the camp and across the river to the east.
  arca(m, names, { old }) {
    const env = 'arca';
    for (let y = 0; y < old.rows; y++) for (let x = 0; x < old.cols; x++) m.put(x, y, old.tiles[y * old.cols + x]);
    for (let y = 0; y < old.rows; y++) for (let x = 0; x < old.cols; x++) m.reserved.add(y * m.cols + x);
    const fresh = (x, y) => x >= old.cols || y >= old.rows;
    // The camp's wide river leaves the old map at its south edge: taper it
    // down to the channel that runs south, then bends east out of the map.
    m.river([[120, 100], [120, 108], [124, 122], [140, 132], [176, 136]], 6);
    for (const [y, a, b] of [[96, 108, 127], [97, 110, 126], [98, 113, 125], [99, 115, 124], [100, 117, 123]])
      for (let x = a - 2; x <= b + 2; x++) if (fresh(x, y)) m.soft(x, y, x < a || x > b ? '~' : 'w');
    // The same ground as the camp: patches of green grass, brush, scorched
    // earth and rubble, mud along the water, so the old edge shows no seam.
    const inside = (x, y) => (x > 4 && x < 111 && y > 98 && y < 141) || (x > 130 && x < 173 && y > 4 && y < 121);
    m.fill(0, 0, m.cols, m.rows, (x, y) => {
      if (!fresh(x, y) || m.get(x, y) !== ',') return;
      const n = m.noise(x, y, 7), k = m.noise(x + 40, y + 23, 4);
      if (n < 0.3) m.put(x, y, ';');
      else if (n > 0.74 && !inside(x, y)) m.put(x, y, '"');
      else if (k > 0.82) m.put(x, y, k > 0.9 ? 's' : 'a'); // one rubble patch, darker at its heart (not a checkerboard of greys)
    });
    m.fill(0, 0, m.cols, m.rows, (x, y) => {
      if (!fresh(x, y) || !',;"sar'.includes(m.get(x, y))) return;
      let wet = false;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (m.get(x + i, y + j) === '~') wet = true;
      if (wet && m.noise(x, y, 3) > 0.42) m.put(x, y, m.noise(x + 9, y, 2) > 0.7 ? 'j' : '%');
      // the wild land outside the walls has trees, as the camp's edge does
      else if (!inside(x, y) && (x < 3 || x > 173 || y > 141 || (x > 111 && x < 130 && y > 120)) && m.noise(x, y, 5) > 0.55 && (x * 5 + y * 3) % 4 === 0) m.put(x, y, (x + y) % 3 ? 'T' : 't');
    });
    // the palisades of the new districts, with gates on the roads
    m.wallRing(4, 98, 108, 44, 'W', [['n', 58, 6], ['n', 20, 4], ['e', 14, 5], ['w', 20, 4]]);
    m.wallRing(130, 4, 44, 118, 'W', [['w', 107, 5], ['w', 30, 4], ['s', 18, 5]]);
    // roads: from the camp's south edge through the gate, the market street to
    // the bridge, the east bank's long road past every house of note
    m.path([[63, 90], [62, 100], [61, 112], [62, 126], [63, 129]], 3, '.');
    m.path([[62, 116], [80, 116], [96, 116], [112, 113]], 3, '.');
    m.path([[54, 126], [62, 124], [90, 124]], 3, '.');
    m.path([[25, 99], [24, 118], [60, 118]], 3, '.');
    m.path([[5, 119], [24, 118]], 3, '.');
    m.path([[131, 113], [140, 108], [150, 98], [152, 70], [152, 56], [157, 50], [157, 40], [152, 32], [150, 20], [141, 19]], 3, '.');
    m.path([[151, 27], [155, 27]], 3, '.');
    m.path([[150, 100], [156, 103]], 3, '.');
    m.path([[150, 122], [150, 125]], 3, '.');
    m.bridge(112, 112, 19, 'h', 3);
    // crop plots: furrows with paths between
    for (const [x, y, w, h] of PLOTS) {
      m.rect(x, y, w, h, 'd');
      for (let yy = y + 1; yy < y + h; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx++) { m.put(xx, yy, ';'); if ((xx + yy) % 5 === 0) m.prop('flower', xx, yy, 1, 1, 6); }
      m.prop('scarecrow', x + Math.floor(w / 2), y + Math.floor(h / 2), 1, 1, 4);
    }
    m.label(78, 114, 'Mercado do Rio');
    // the corral's pen, fenced, with a gate towards the road
    m.frame(64, 130, 12, 10, 'f');
    for (const x of [68, 69, 70]) m.put(x, 130, '.');
    // guard posts at the palisades' corners carry the watchtowers
    for (const [x, y] of TOWERS) m.rect(x, y, 2, 2, 'n', true);
    // plank walks and jetties over the mud and the water
    for (const [x, y, n, dir] of WALKS) for (let i = 0; i < n; i++) m.put(dir === 'h' ? x + i : x, dir === 'h' ? y : y + i, 'k');
    // car wrecks outside the workshop and beyond the walls
    for (const [x, y] of [[166, 47], [169, 56], [134, 47], [119, 139], [2, 120]]) m.put(x, y, 'c');
    // improvised homes inside the walls
    houses(m, env, [[40, 102, 8, 6], [50, 102, 7, 6], [101, 130, 8, 7], [136, 70, 9, 7, 'w'], [136, 82, 9, 7, 'w'], [160, 88, 9, 7, 'w']], { wall: 'W', floor: 'N' });
    const out = [
      m.building({ env, name: names[0], x: 84, y: 126, w: 14, h: 10, wall: 'W', floor: 'x', layout: 'split', door: 'n', props: ['pump', 'barrel', 'valve', 'gauge', 'pipe', 'lamp'] }),
      m.building({ env, name: names[1], x: 26, y: 104, w: 12, h: 9, wall: 'W', floor: 'N', layout: 'hall', door: 'w', props: FARM }),
      m.building({ env, name: names[2], x: 136, y: 40, w: 20, h: 12, wall: 'h', floor: 'x', layout: 'split', door: 'e', props: WORK }),
      m.building({ env, name: names[3], x: 156, y: 62, w: 16, h: 12, wall: 'B', floor: 'I', layout: 'corridor', span: 4, door: 'w', props: CLINIC }),
      m.building({ env, name: names[4], x: 48, y: 128, w: 14, h: 10, wall: 'W', floor: 'k', layout: 'hall', door: 'n', props: ['hay', 'hay', 'rope', 'sack', 'barrel'] }),
      m.building({ env, name: names[5], x: 158, y: 100, w: 12, h: 9, wall: '#', floor: 'I', layout: 'hall', door: 'w', props: ['candle', 'photo', 'plaque', 'flower', 'candle', 'bell'] }),
      m.building({ env, name: names[6], x: 156, y: 22, w: 16, h: 12, wall: 'B', floor: 'N', layout: 'grid', door: 'w', props: OFFICE }),
      m.building({ env, name: names[7], x: 136, y: 8, w: 10, h: 10, wall: '#', floor: 'x', layout: 'hall', door: 's', props: ['antenna', 'console', 'satellite', 'journal', 'lamp'] }),
    ];
    // the hand-drawn scenery (public/ark-scene.js): every solid piece blocks
    // its whole footprint; an invisible prop there carries what it says and
    // sells. Whatever small prop stood there gives way.
    const doors = m.buildings.filter((b) => b.door).map((b) => b.door);
    const take = (x, y, w, h) => {
      for (let i = m.details.length - 1; i >= 0; i--) {
        const d = m.details[i];
        if (d.x < x + w && d.x + d.w > x && d.y < y + h && d.y + d.h > y) m.details.splice(i, 1);
      }
    };
    const extra = (o = {}) => {
      const out = Object.fromEntries(['look', 'shop', 'act'].filter((k) => o[k]).map((k) => [k, o[k]]));
      // an egg's reveal lives server-side (scripts/world/ark-eggs.mjs), never in the public scene file
      if (o.egg) out.look = { ...out.look, d: ARK_SCENE_EGGS[o.egg] };
      return out;
    };
    for (const p of SCENE) {
      const [kind, x, y, w, h, v, o] = p, solid = SOLID[kind] || 0;
      for (const [cx, cy] of footprint(p)) {
        const ch = m.get(cx, cy);
        if (!',;"saro%jdTt.'.includes(ch) || ch === '.') console.warn(`arca: ${kind} at ${x},${y} covers '${ch}' at ${cx},${cy}`);
        if (doors.some((d) => Math.abs(d.x - cx) <= 2 && Math.abs(d.y - cy) <= 2)) console.warn(`arca: ${kind} at ${x},${y} blocks a door`);
        if (ch === 'T' || ch === 't') m.put(cx, cy, ',');
      }
      take(x, y, w, h);
      m.prop(solid === 2 ? 'arkbig' : solid === 1 ? 'arklow' : 'arkspot', x, y, w, h, v);
      Object.assign(m.details.at(-1), extra(o));
    }
    for (const [kind, x, y, v, o] of DECOR) {
      if (!o?.look) continue;
      take(x, y, 1, 1);
      m.prop('arkspot', x, y, 1, 1, v);
      Object.assign(m.details.at(-1), extra(o));
    }
    return { out, start: old.start, stairs: null };
  },

  // ------------------------------------------------------------------ Campo
  campo(m, names) {
    const env = 'campo';
    // fields: furrowed blocks that follow the farm roads
    const field = (x, y, w, h, crop = ';', dir = 'h') => {
      m.rect(x, y, w, h, 'd');
      if (dir === 'h') for (let yy = y + 1; yy < y + h; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx++) m.put(xx, yy, crop);
      else for (let xx = x + 1; xx < x + w; xx += 2) for (let yy = y + 1; yy < y + h - 1; yy++) m.put(xx, yy, crop);
    };
    field(6, 6, 30, 22, ';'); field(40, 6, 22, 16, ',', 'v'); field(6, 64, 26, 30, ';', 'v'); field(84, 84, 40, 22, ';');
    field(112, 30, 26, 24, ',', 'v'); field(40, 96, 20, 12, 'u');
    // irrigation: a canal along the fields, with ditches feeding them
    m.river([[0, 40], [30, 42], [58, 50], [80, 66], [110, 76], [144, 78]], 2, '~');
    for (const [x, y] of [[20, 30], [20, 62], [100, 74], [122, 58]]) m.path([[x, y], [x, y + 10]], 1, '~');
    m.bridge(58, 46, 3, 'v', 4); m.bridge(108, 72, 3, 'v', 4);
    // farm roads: dirt tracks, the main one from the west edge to the homestead
    m.path([[0, 56], [28, 56], [44, 52], [60, 40], [96, 28], [116, 20]], 3, '.');
    m.path([[44, 52], [48, 80], [64, 92], [86, 80]], 3, '.');
    m.path([[60, 40], [76, 58], [100, 62], [124, 64]], 3, '.');
    // windbreak of trees along the main road
    for (let x = 4; x < 40; x += 3) { m.put(x, 53, 'T'); }
    for (let x = 64; x < 110; x += 4) { m.put(x, 24, 'T'); }
    // broken machinery left in the fields
    for (const [x, y, v] of [[18, 14, 1], [52, 12, 8], [96, 92, 3], [20, 80, 9]]) m.big('tractor', x, y, v);
    for (const [x, y] of [[118, 38], [130, 46]]) { m.put(x, y, 'm'); m.prop('tire', x + 1, y, 1, 1, 3); }
    // the windmill hill and its pole
    m.blob(98, 12, 9, 6, (x, y) => m.soft(x, y, 'd'));
    m.put(98, 10, 'E');
    const out = [
      m.building({ env, name: names[0], x: 42, y: 56, w: 20, h: 13, wall: 'B', floor: 'N', layout: 'grid', door: 'n', back: 'e', props: HOME }),
      m.building({ env, name: names[1], x: 68, y: 34, w: 10, h: 10, wall: 'U', floor: 'x', layout: 'hall', door: 's', props: ['sack', 'sack', 'ladder', 'hay', 'barrel'] }),
      m.building({ env, name: names[2], x: 94, y: 13, w: 8, h: 8, wall: 'W', floor: 'k', layout: 'hall', door: 's', props: ['sack', 'rope', 'ladder', 'lamp'] }),
      m.building({ env, name: names[3], x: 66, y: 66, w: 18, h: 10, wall: 'y', floor: ';', layout: 'hall', door: 'w', windows: false, props: ['planter', 'flower', 'planter', 'fern', 'planter', 'grass'] }),
      m.building({ env, name: names[4], x: 104, y: 52, w: 24, h: 14, wall: 'h', floor: '.', layout: 'split', ratio: 0.6, door: 'w', props: WORK }),
      m.building({ env, name: names[5], x: 4, y: 34, w: 10, h: 8, wall: '#', floor: 'x', layout: 'hall', door: 'e', props: ['pump', 'valve', 'gauge', 'pipe'] }),
      m.building({ env, name: names[6], x: 16, y: 94, w: 20, h: 14, wall: 'W', floor: 'k', layout: 'splitH', door: 'n', props: FARM }),
      m.building({ env, name: names[7], x: 128, y: 92, w: 10, h: 9, wall: 'X', floor: '.', layout: 'hall', door: 'w', windows: false, props: ['barrel', 'bottle', 'barrel', 'candle'] }),
    ];
    return { out, start: { x: 1, y: 56 }, stairs: { x: out[0].x + 3, y: out[0].y + 3 } };
  },

  // ---------------------------------------------------------------- Cratera
  cratera(m, names) {
    const env = 'cratera', cx = 80, cy = 66;
    // rings from the rim inward: ejecta, a terrace, fused glass, the slope, the pool
    m.blob(cx, cy, 58, 50, (x, y, depth) => {
      const r = Math.sqrt(1 - depth); // 1 at the rim, 0 at the centre
      if (r > 0.88) m.soft(x, y, 'o');
      else if (r > 0.72) m.soft(x, y, 'd');
      else if (r > 0.55) m.soft(x, y, 'G');
      else if (r > 0.32) m.soft(x, y, m.noise(x, y, 3) > 0.6 ? 'o' : 'r');
      else if (r > 0.18) m.soft(x, y, m.noise(x, y, 3) > 0.55 ? 'R' : '~');
      else m.soft(x, y, 'R');
    }, 0.12, 10);
    // rock outcrops that force the descent to wind
    for (const [x, y, r] of [[60, 40, 5], [104, 52, 6], [70, 92, 5], [96, 86, 4], [52, 70, 4]]) m.blob(x, y, r, r - 1, (xx, yy) => m.soft(xx, yy, 'X'));
    // the costly descent: switchbacks from the north rim, sandbagged turns
    m.path([[80, 4], [80, 16], [62, 26], [92, 36], [70, 48], [84, 58], [80, 66]], 2, '.');
    for (const [x, y] of [[62, 26], [92, 36], [70, 48]]) { m.put(x - 2, y + 2, 'n'); m.prop('rope', x, y, 1, 1, 2); }
    // a second, shorter and riskier way through the pools from the west
    m.path([[2, 66], [30, 66]], 3, '.'); m.path([[30, 66], [56, 64], [76, 66]], 2, 'r');
    // excavation equipment along the rim
    for (const [x, y, v] of [[36, 30, 1], [124, 30, 8], [130, 96, 3], [28, 102, 9]]) m.big('truck', x, y, v);
    for (let x = 20; x < 140; x += 12) { m.put(x, 8, 'E'); }
    const out = [
      m.building({ env, name: names[0], x: 72, y: 4, w: 16, h: 8, wall: '#', floor: 'x', layout: 'split', door: 's', at: 7, props: ['console', 'antenna', 'journal', 'lamp', 'satellite'] }),
      m.building({ env, name: names[1], x: 6, y: 44, w: 16, h: 12, wall: 'h', floor: '.', layout: 'hall', door: 'e', props: ['sack', 'rope', 'toolbox', 'lamp', 'crate', 'map'] }),
      m.building({ env, name: names[2], x: 134, y: 50, w: 20, h: 14, wall: '#', floor: 'I', layout: 'corridor', span: 5, door: 'w', props: LAB }),
      m.building({ env, name: names[3], x: 140, y: 96, w: 9, h: 14, wall: 'B', floor: 'N', layout: 'splitH', door: 'w', props: ['clock', 'clock', 'ladder', 'lamp', 'bell'] }),
      m.building({ env, name: names[4], x: 6, y: 100, w: 18, h: 12, wall: 'W', floor: 'N', layout: 'split', door: 'n', props: HOME }),
      m.building({ env, name: names[5], x: 132, y: 8, w: 18, h: 10, wall: 'h', floor: 'x', layout: 'hall', door: 'w', props: ['crate', 'battery', 'antenna', 'gauge', 'crate'] }),
      m.building({ env, name: names[6], x: 62, y: 112, w: 22, h: 10, wall: '#', floor: 'I', layout: 'wings', door: 'n', props: ['sack', 'bottle', 'paper', 'chair', 'photo'] }),
      m.building({ env, name: names[7], x: 94, y: 62, w: 10, h: 8, wall: '#', floor: 'G', layout: 'hall', door: 'w', windows: false, props: ['glass', 'glass', 'statue', 'lamp'] }),
    ];
    // the vehicles of the interrupted evacuation are in large.mjs
    return { out, start: { x: 2, y: 66 }, stairs: { x: out[2].x + 2, y: out[2].y + 2 } };
  },

  // --------------------------------------------------------------- Deserto
  deserto(m, names) {
    const env = 'deserto';
    // dunes: long ridges of drift, packed ash between
    for (const [x, y, rx, ry] of [[30, 20, 26, 7], [110, 14, 34, 6], [150, 60, 18, 22], [40, 96, 30, 8], [120, 110, 40, 7], [80, 60, 14, 5]])
      m.blob(x, y, rx, ry, (xx, yy, d) => m.soft(xx, yy, d > 0.55 ? 'o' : 'd'), 0.4, 5);
    // the motorway: a wide diagonal, half buried
    m.road([[0, 104], [60, 76], [120, 48], [176, 22]], 9, { edge: 'a' });
    m.fill(0, 0, 176, 128, (x, y) => { if ('_-'.includes(m.get(x, y)) && m.noise(x, y, 5) > 0.68) m.put(x, y, 'a'); });
    for (const [x, y] of [[20, 94], [44, 84], [70, 71], [98, 58], [132, 41], [158, 30]]) { m.put(x, y, 'c'); m.prop('tire', x + 1, y + 1, 1, 1, 1); }
    // an old street grid, only partly showing through the ash
    for (const y of [36, 70]) m.road([[8, y], [70, y]], 4, { mark: false, edge: false });
    for (const x of [24, 54]) m.road([[x, 20], [x, 90]], 4, { mark: false, edge: false });
    m.fill(0, 0, 90, 100, (x, y) => { if (m.get(x, y) === '_' && m.noise(x, y, 4) > 0.55) m.put(x, y, 'a'); });
    // roofs at street level: buildings sunk up to the eaves (walls with no door, roof showing)
    for (const [x, y, w, h] of [[8, 40, 10, 8], [60, 40, 9, 9], [30, 74, 12, 8]]) { m.rect(x, y, w, h, 'h'); m.rect(x + 1, y + 1, w - 2, h - 2, 'a'); m.buildings.push({ id: `deserto-roof-${x}`, name: '', x, y, w, h, door: null, roof: 1 }); } // sunk to the eaves: no way in
    // the buried playground
    m.rect(98, 84, 18, 12, 'a');
    for (const [x, y, t] of [[100, 86, 'ladder'], [104, 88, 'tire'], [110, 86, 'rope'], [106, 92, 'bicycle'], [112, 92, 'bench']]) m.prop(t === 'bench' ? 'chair' : t, x, y, 1, 1, 6);
    m.frame(97, 83, 20, 14, 'f'); m.put(106, 96, 'a'); m.put(107, 96, 'a');
    const out = [
      m.building({ env, name: names[0], x: 124, y: 52, w: 18, h: 10, wall: 'B', floor: 'I', layout: 'split', door: 'n', props: ['barrel', 'crate', 'bottle', 'cabinet', 'clock'] }),
      m.building({ env, name: names[1], x: 26, y: 46, w: 26, h: 18, wall: '#', floor: 'I', layout: 'corridor', span: 7, door: 'e', back: 'w', props: SHOP }),
      m.building({ env, name: names[2], x: 150, y: 6, w: 14, h: 9, wall: '#', floor: 'x', layout: 'hall', door: 's', props: ['sack', 'bed', 'lamp', 'bottle'] }),
      m.building({ env, name: names[3], x: 78, y: 22, w: 18, h: 12, wall: 'h', floor: '_', layout: 'hall', door: 's', props: WORK }),
      m.building({ env, name: names[4], x: 98, y: 98, w: 20, h: 14, wall: 'B', floor: 'N', layout: 'grid', door: 'n', props: ['table', 'chair', 'books', 'poster', 'clock', 'lamp'] }),
      m.building({ env, name: names[5], x: 4, y: 108, w: 22, h: 10, wall: 'B', floor: 'N', layout: 'corridor', span: 4, door: 'n', props: HOME }),
      m.building({ env, name: names[6], x: 74, y: 82, w: 20, h: 10, wall: '#', floor: 'l', layout: 'wings', door: 'n', props: ['chair', 'poster', 'sign', 'clock', 'sack'] }),
      m.building({ env, name: names[7], x: 152, y: 92, w: 14, h: 12, wall: '#', floor: 'x', layout: 'split', door: 'w', props: ['radio', 'antenna', 'console', 'tape', 'satellite'] }),
    ];
    for (let y = 70; y < 92; y += 6) m.put(150, y, 'E'); // the radio mast line
    return { out, start: { x: 1, y: 104 }, stairs: { x: out[1].x + 2, y: out[1].y + 2 } };
  },

  // -------------------------------------------------------------- Fábricas
  fabricas(m, names) {
    const env = 'fabricas';
    m.fill(0, 0, 176, 128, (x, y) => m.put(x, y, x > 10 && x < 170 && y > 6 && y < 122 ? 'l' : m.noise(x, y, 5) > 0.6 ? 'r' : '.'));
    // the yard: oil stains where the trucks stood, weeds breaking the slabs, rubble drifts
    m.fill(0, 0, 176, 128, (x, y) => {
      if (m.noise(x + 40, y, 2) > 0.93) m.put(x, y, 'P');
      else if (m.noise(x, y + 30, 4) > 0.84) m.put(x, y, 'r');
      else if (m.get(x, y) === 'l' && m.noise(x + 90, y + 7, 6) > 0.7) m.put(x, y, m.noise(x, y, 2) > 0.55 ? '"' : ';');
    });
    // the campus fence, the gate on the west road, the rail spur to the docks
    m.wallRing(10, 6, 160, 116, 'f', [['w', 52, 6], ['s', 30, 5]]);
    m.road([[0, 58], [40, 58], [40, 100], [140, 100]], 6, { mark: false });
    m.road([[40, 58], [130, 58]], 6, { mark: false });
    for (let x = 0; x < 150; x++) m.soft(x, 114, 'A');
    // pipes carry steam from the power plant to the production hall
    m.path([[142, 36], [142, 50], [100, 50], [100, 44]], 1, 'p');
    m.path([[142, 50], [150, 66], [150, 86]], 1, 'p');
    // power line poles
    for (let y = 12; y < 110; y += 8) m.soft(166, y, 'E');
    // containers stacked at the dock, crates in the yard
    for (let x = 100; x < 146; x += 7) { m.rect(x, 104, 5, 2, 'K'); m.rect(x, 108, 5, 2, 'K'); }
    m.scatter(20, 80, 16, 16, 'g', 0.08); m.scatter(56, 66, 30, 10, 'y', 0.05);
    const out = [
      m.building({ env, name: names[0], x: 46, y: 14, w: 56, h: 22, wall: '#', floor: 'x', layout: 'corridor', span: 8, door: 's', back: 'e', props: FACTORY }),
      m.building({ env, name: names[1], x: 16, y: 12, w: 22, h: 16, wall: 'B', floor: 'I', layout: 'corridor', span: 4, door: 's', props: OFFICE }),
      m.building({ env, name: names[2], x: 16, y: 34, w: 18, h: 14, wall: 'B', floor: 'I', layout: 'split', door: 'e', props: ['table', 'chair', 'plate', 'cup', 'stove', 'kettle', 'table'] }),
      m.building({ env, name: names[3], x: 60, y: 66, w: 24, h: 14, wall: '#', floor: 'x', layout: 'grid', door: 'n', props: ['barrel', 'barrel', 'valve', 'bottle', 'gauge'] }),
      m.building({ env, name: names[4], x: 96, y: 66, w: 40, h: 14, wall: 'h', floor: 'x', layout: 'hall', door: 's', back: 'n', props: ['crate', 'forklift', 'crate', 'sack', 'crate', 'ladder'] }),
      m.building({ env, name: names[5], x: 130, y: 14, w: 26, h: 20, wall: '#', floor: 'x', layout: 'split', door: 's', props: ['generator', 'battery', 'gauge', 'valve', 'console', 'generator'] }),
      m.building({ env, name: names[6], x: 108, y: 40, w: 20, h: 10, wall: 'B', floor: 'x', layout: 'hall', door: 'w', props: ['toolbox', 'engine', 'wrench', 'locker', 'lamp'] }),
      m.building({ env, name: names[7], x: 16, y: 86, w: 18, h: 12, wall: 'B', floor: 'N', layout: 'corridor', span: 3, door: 'e', props: ['archive', 'archive', 'photo', 'clock', 'archive', 'journal'] }),
    ];
    // conveyor flow inside the assembly hall and out to the dock
    for (let x = 48; x < 100; x += 3) m.prop('conveyor', x, 24, 1, 1, 3);
    for (const [x, y] of [[132, 15], [148, 15], [154, 30]]) m.put(x, y, 'C');
    return { out, start: { x: 1, y: 58 }, stairs: { x: out[1].x + 3, y: out[1].y + 2 } };
  },

  // ------------------------------------------------------------ Mata Densa
  mata_densa(m, names) {
    const env = 'mata_densa';
    // forest masses: dense canopy with brush, clearings left open
    m.fill(0, 0, 160, 128, (x, y) => {
      const n = m.noise(x, y, 11);
      if (n > 0.36) m.put(x, y, m.noise(x, y, 2) > 0.3 ? 'T' : '"');
      if (n > 0.7 && m.noise(x + 9, y, 3) > 0.7) m.put(x, y, 'z');
    });
    for (const [x, y, rx, ry] of [[24, 60, 14, 10], [80, 24, 16, 10], [120, 90, 16, 12], [60, 100, 12, 9], [134, 30, 12, 10]]) m.blob(x, y, rx, ry, (xx, yy) => m.soft(xx, yy, ';'), 0.3);
    // the river from the falls in the north to the south edge
    m.blob(98, 6, 10, 6, (x, y) => m.soft(x, y, 'o'), 0.4);
    m.river([[98, 0], [98, 10], [92, 30], [100, 52], [88, 76], [96, 100], [90, 128]], 4);
    m.put(98, 12, 'R'); m.prop('reeds', 96, 14);
    m.bridge(82, 51, 22, 'h', 3); m.bridge(84, 95, 18, 'h', 2);
    // trails between the clearings
    m.path([[0, 60], [24, 60], [46, 44], [80, 52], [80, 24]], 2, '.');
    m.path([[104, 52], [130, 40], [134, 30]], 2, '.');
    m.path([[46, 44], [44, 80], [60, 100], [84, 96]], 2, '.');
    m.path([[102, 96], [120, 90], [150, 112]], 2, '.');
    m.scatter(0, 0, 160, 128, 'u', 0.01, (c) => c === '"');
    const out = [
      m.building({ env, name: names[0], x: 18, y: 54, w: 12, h: 9, wall: 'W', floor: 'N', layout: 'split', door: 'e', props: ['radio', 'table', 'journal', 'rope', 'lamp', 'map'] }),
      m.building({ env, name: names[1], x: 52, y: 36, w: 12, h: 10, wall: 'v', floor: 'N', layout: 'hall', door: 's', props: ['roots', 'bed', 'table', 'mushroom', 'lamp'] }),
      m.building({ env, name: names[2], x: 106, y: 10, w: 12, h: 8, wall: 'W', floor: 'k', layout: 'hall', door: 's', props: ['rope', 'sack', 'net', 'lamp'] }),
      m.building({ env, name: names[3], x: 72, y: 44, w: 8, h: 8, wall: 'W', floor: 'k', layout: 'hall', door: 'e', props: ['rope', 'bell', 'lamp'] }),
      m.building({ env, name: names[4], x: 112, y: 82, w: 18, h: 12, wall: 'y', floor: 'I', layout: 'split', door: 'w', windows: false, props: ['planter', 'fern', 'books', 'glass', 'planter', 'flower'] }),
      m.building({ env, name: names[5], x: 128, y: 24, w: 10, h: 9, wall: 'W', floor: 'N', layout: 'hall', door: 'w', props: ['rope', 'rope', 'bed', 'lamp'] }),
      m.building({ env, name: names[6], x: 14, y: 96, w: 14, h: 10, wall: '#', floor: 'N', layout: 'split', door: 'n', props: HOME }),
      m.building({ env, name: names[7], x: 110, y: 0, w: 14, h: 8, wall: 'X', floor: '.', layout: 'hall', door: 's', windows: false, props: ['stone', 'candle', 'skull', 'stone'] }),
    ];
    m.path([[20, 106], [20, 112], [44, 80]], 2, '.');
    return { out, start: { x: 1, y: 60 }, stairs: { x: out[0].x + 2, y: out[0].y + 2 } };
  },

  // ------------------------------------------------------------- Mata Morta
  mata_morta(m, names) {
    const env = 'mata_morta';
    // damage grows from the living west edge to the burn centre in the east
    m.fill(0, 0, 144, 112, (x, y) => {
      const burn = x / 144 + (m.noise(x, y, 9) - 0.5) * 0.35;
      const tree = m.noise(x, y, 2) > 0.62;
      if (burn < 0.22) m.put(x, y, tree ? 'T' : ';');
      else if (burn < 0.5) m.put(x, y, tree ? 't' : m.noise(x, y, 4) > 0.5 ? ',' : 'd');
      else if (burn < 0.75) m.put(x, y, tree ? 't' : 's');
      else m.put(x, y, m.noise(x, y, 3) > 0.7 ? 'b' : 'a');
    });
    // the dead river: a dry bed of stones with a few stagnant pools
    m.stroke([[30, 0], [44, 30], [36, 56], [60, 80], [56, 112]], 5, (x, y, d) => m.soft(x, y, d > 0.6 ? 'o' : 'd'));
    for (const [x, y] of [[44, 30], [36, 56], [60, 80]]) m.put(x, y, 'R');
    m.path([[0, 50], [36, 56], [70, 50], [110, 56], [128, 70]], 2, '.');
    m.path([[70, 50], [80, 20], [104, 14]], 2, '.');
    // bells hung on dead trees, facing north
    for (const [x, y] of [[66, 30], [78, 40], [90, 26], [100, 70]]) { m.put(x, y, 't'); m.prop('bell', x, y - 1, 1, 1, 7); }
    // the burned hamlet: roofless houses around a scorched square
    houses(m, env, [[104, 44, 8, 7], [114, 44, 8, 7], [124, 60, 8, 7, 'w'], [104, 66, 8, 7, 'n']], { wall: 'h', floor: 's', props: ['bone', 'pan', 'skull', 'candle'] });
    const out = [
      m.building({ env, name: names[0], x: 112, y: 70, w: 14, h: 10, wall: 'h', floor: 's', layout: 'split', door: 'n', props: ['bone', 'pan', 'candle', 'skull'] }),
      m.building({ env, name: names[1], x: 10, y: 20, w: 12, h: 9, wall: 'W', floor: 'N', layout: 'hall', door: 's', props: ['rope', 'skull', 'bed', 'lamp', 'journal'] }),
      m.building({ env, name: names[2], x: 84, y: 30, w: 7, h: 7, wall: '#', floor: 'N', layout: 'hall', door: 's', props: ['bell', 'rope', 'ladder'] }),
      m.building({ env, name: names[3], x: 56, y: 60, w: 12, h: 9, wall: 'B', floor: 'x', layout: 'split', door: 'n', props: ['helmet', 'ladder', 'radio', 'barrel'] }),
      m.building({ env, name: names[4], x: 22, y: 76, w: 22, h: 12, wall: 'W', floor: 'k', layout: 'wings', door: 'n', props: ['stump', 'engine', 'rope', 'toolbox', 'stump'] }),
      m.building({ env, name: names[5], x: 46, y: 92, w: 12, h: 8, wall: 'W', floor: 'N', layout: 'hall', door: 'w', props: ['net', 'bed', 'photo', 'lamp'] }),
      m.building({ env, name: names[6], x: 94, y: 90, w: 16, h: 10, wall: 'f', floor: 'd', layout: 'hall', door: 'n', windows: false, props: ['bone', 'skull', 'cross', 'bone', 'flower'] }),
      m.building({ env, name: names[7], x: 128, y: 92, w: 10, h: 8, wall: 'X', floor: 'a', layout: 'hall', door: 'w', windows: false, props: ['bone', 'candle', 'skull'] }),
    ];
    m.path([[96, 104], [70, 104], [60, 80]], 2, '.');
    m.path([[16, 29], [16, 50]], 2, '.');
    return { out, start: { x: 1, y: 50 }, stairs: { x: out[3].x + 2, y: out[3].y + 2 } };
  },

  // --------------------------------------------------------------- Matagal
  matagal(m, names) {
    const env = 'matagal';
    // the old suburb: winding streets, overgrown lots behind hedges
    const street = [[0, 40], [40, 40], [56, 30], [100, 30], [120, 44], [144, 44]];
    m.road(street, 4, { mark: false });
    m.road([[56, 30], [56, 100]], 4, { mark: false });
    m.road([[56, 72], [110, 72], [126, 96]], 4, { mark: false });
    m.fill(0, 0, 144, 112, (x, y) => { if ('_l'.includes(m.get(x, y)) && m.noise(x, y, 4) > 0.6) m.put(x, y, '"'); });
    // lots: hedges with a gap at the gate
    for (const [x, y, w, h] of [[6, 46, 22, 18], [30, 46, 20, 18], [64, 36, 22, 30], [90, 36, 22, 30], [6, 70, 44, 26], [64, 78, 40, 24], [114, 50, 26, 40], [6, 6, 40, 28], [64, 4, 50, 22]]) {
      m.frame(x, y, w, h, 'z');
      m.soft(x + 3, y, ';'); m.soft(x + 4, y, ';'); m.soft(x + 3, y + h - 1, ';'); m.soft(x + 4, y + h - 1, ';');
      m.scatter(x + 1, y + 1, w - 2, h - 2, 'T', 0.05); m.scatter(x + 1, y + 1, w - 2, h - 2, '"', 0.25);
    }
    // the drainage route: an open channel crossing the lots to the culvert
    m.river([[0, 100], [30, 98], [56, 104], [100, 106], [130, 108], [144, 106]], 1, '~');
    m.bridge(53, 98, 3, 'v', 8);
    // fences and a play area
    for (let x = 70; x < 100; x += 1) m.soft(x, 66, 'f');
    m.soft(84, 66, ';'); m.soft(85, 66, ';');
    const out = [
      m.building({ env, name: names[0], x: 66, y: 6, w: 26, h: 14, wall: 'B', floor: 'I', layout: 'split', ratio: 0.6, door: 's', props: ['planter', 'sack', 'flower', 'cabinet', 'planter', 'fern'] }),
      m.building({ env, name: names[1], x: 96, y: 6, w: 16, h: 12, wall: 'y', floor: ';', layout: 'hall', door: 's', windows: false, props: ['planter', 'fern', 'flower', 'vine'] }),
      m.building({ env, name: names[2], x: 10, y: 50, w: 14, h: 10, wall: 'v', floor: 'N', layout: 'split', door: 'n', props: HOME }),
      m.building({ env, name: names[3], x: 10, y: 10, w: 30, h: 16, wall: 'B', floor: 'I', layout: 'corridor', span: 6, door: 's', props: ['table', 'chair', 'books', 'poster', 'clock'] }),
      m.building({ env, name: names[4], x: 70, y: 82, w: 14, h: 10, wall: 'f', floor: ';', layout: 'hall', door: 'n', windows: false, props: ['tire', 'rope', 'ladder', 'bicycle', 'chair'] }),
      m.building({ env, name: names[5], x: 32, y: 50, w: 12, h: 9, wall: 'W', floor: 'N', layout: 'hall', door: 'n', props: ['toolbox', 'planter', 'bed', 'lamp'] }),
      m.building({ env, name: names[6], x: 118, y: 54, w: 18, h: 12, wall: 'h', floor: 'x', layout: 'split', door: 'n', props: ['bicycle', 'tire', 'wrench', 'toolbox', 'bicycle'] }),
      m.building({ env, name: names[7], x: 120, y: 96, w: 12, h: 8, wall: '#', floor: 'x', layout: 'hall', door: 'w', windows: false, props: ['pipe', 'valve', 'grate', 'lamp'] }),
    ];
    // small houses on the remaining lots
    houses(m, env, [[94, 42, 10, 8], [68, 40, 10, 8], [12, 76, 10, 8], [30, 76, 10, 8], [88, 84, 10, 8]], { wall: 'B', floor: 'N' });
    return { out, start: { x: 1, y: 40 }, stairs: { x: out[3].x + 2, y: out[3].y + 2 } };
  },

  // --------------------------------------------------------------- Pântano
  pantano(m, names) {
    const env = 'pantano';
    // open water everywhere but a few mud banks; deep channels between
    m.fill(0, 0, 160, 128, (x, y) => { const n = m.noise(x, y, 10); m.put(x, y, n > 0.58 ? '%' : n > 0.4 ? '~' : 'w'); });
    for (const [x, y, rx, ry] of [[14, 60, 14, 10], [60, 30, 16, 10], [120, 26, 18, 12], [40, 96, 16, 12], [110, 92, 20, 14], [80, 62, 10, 8]]) m.blob(x, y, rx, ry, (xx, yy, d) => m.soft(xx, yy, d > 0.25 ? '%' : '~'), 0.4);
    m.scatter(0, 0, 160, 128, 'j', 0.06, (c) => c === '~' || c === '%');
    // boardwalks join the raised buildings; the shallows offer a slower, wet way round
    const walk = (pts) => m.stroke(pts, 2, (x, y) => m.soft(x, y, 'k'));
    walk([[0, 60], [26, 60], [52, 32], [100, 28], [120, 26]]);
    walk([[26, 60], [40, 96], [80, 64], [110, 92]]);
    walk([[80, 64], [100, 28]]);
    walk([[110, 92], [150, 110]]);
    // boats tied at the piers
    for (const [x, y] of [[30, 64], [56, 36], [114, 96], [84, 68]]) m.prop('boat', x, y, 2, 1, 4);
    const out = [
      m.building({ env, name: names[0], x: 50, y: 18, w: 22, h: 12, wall: 'W', floor: 'N', layout: 'corridor', span: 4, door: 's', props: ['net', 'bed', 'pan', 'rope', 'lamp'] }),
      m.building({ env, name: names[1], x: 112, y: 14, w: 18, h: 11, wall: '#', floor: 'x', layout: 'split', door: 's', props: ['pump', 'valve', 'gauge', 'pipe', 'generator'] }),
      m.building({ env, name: names[2], x: 100, y: 96, w: 18, h: 12, wall: '#', floor: '~', layout: 'grid', door: 'n', props: LAB }),
      m.building({ env, name: names[3], x: 8, y: 50, w: 12, h: 9, wall: 'W', floor: 'N', layout: 'hall', door: 'e', props: ['net', 'bed', 'boat', 'lamp', 'journal'] }),
      m.building({ env, name: names[4], x: 74, y: 56, w: 12, h: 8, wall: 'W', floor: 'k', layout: 'hall', door: 'w', props: ['lamp', 'lamp', 'rope', 'net'] }),
      m.building({ env, name: names[5], x: 30, y: 100, w: 18, h: 12, wall: 'v', floor: '~', layout: 'wings', door: 'n', props: SACRED }),
      m.building({ env, name: names[6], x: 140, y: 102, w: 14, h: 10, wall: 'W', floor: 'N', layout: 'hall', door: 'w', props: ['boat', 'rope', 'bed', 'net'] }),
      m.building({ env, name: names[7], x: 134, y: 50, w: 16, h: 10, wall: 'B', floor: 'N', layout: 'split', door: 'w', props: ['archive', 'clock', 'archive', 'journal'] }),
    ];
    walk([[120, 26], [130, 55], [134, 55]]);
    walk([[22, 54], [26, 60]]);
    return { out, start: { x: 1, y: 60 }, stairs: { x: out[0].x + 2, y: out[0].y + 2 } };
  },

  // --------------------------------------------------------------- Povoado
  povoado(m, names) {
    const env = 'povoado';
    m.fill(0, 0, 160, 128, (x, y) => m.put(x, y, m.noise(x, y, 7) > 0.62 ? '.' : m.noise(x, y, 3) > 0.7 ? ';' : ','));
    // an irregular square with streets leaving at odd angles
    m.blob(78, 64, 20, 14, (x, y) => m.soft(x, y, 'l'), 0.35);
    m.put(78, 64, 'H'); m.prop('statue', 79, 63, 1, 1, 2);
    for (const pts of [[[0, 70], [58, 66]], [[98, 60], [160, 50]], [[76, 50], [70, 0]], [[84, 78], [100, 128]], [[60, 74], [30, 110]], [[96, 70], [150, 100]]])
      m.road(pts, 4, { mark: false });
    for (const [x, y] of [[44, 68], [112, 56], [72, 30], [92, 100]]) { m.put(x, y, 'c'); }
    // houses with varied fronts along the streets
    houses(m, env, [[20, 56, 10, 8], [32, 58, 8, 7], [20, 74, 9, 8, 'n'], [40, 76, 10, 7, 'n'], [104, 40, 10, 8], [118, 38, 8, 8], [132, 36, 10, 8],
      [112, 62, 9, 8, 'n'], [126, 66, 10, 8, 'n'], [56, 20, 9, 8, 'e'], [56, 32, 9, 7, 'e'], [104, 108, 10, 8, 'w'], [60, 100, 9, 8, 'n']], {});
    const out = [
      m.building({ env, name: names[0], x: 66, y: 40, w: 22, h: 10, wall: 'B', floor: 'I', layout: 'wings', door: 's', props: OFFICE }),
      m.building({ env, name: names[1], x: 14, y: 90, w: 24, h: 14, wall: 'B', floor: 'N', layout: 'corridor', span: 7, door: 'n', props: ['table', 'chair', 'books', 'poster', 'clock'] }),
      m.building({ env, name: names[2], x: 100, y: 72, w: 14, h: 22, wall: '#', floor: 'I', layout: 'splitH', ratio: 0.75, door: 'w', props: SACRED }),
      m.building({ env, name: names[3], x: 42, y: 54, w: 14, h: 10, wall: 'B', floor: 'I', layout: 'split', door: 'e', props: SHOP }),
      m.building({ env, name: names[4], x: 120, y: 82, w: 18, h: 12, wall: '#', floor: 'I', layout: 'corridor', span: 4, door: 'n', props: CLINIC }),
      m.building({ env, name: names[5], x: 84, y: 24, w: 12, h: 10, wall: 'W', floor: 'N', layout: 'grid', door: 's', props: ['table', 'cake', 'chair', 'photo', 'clock'] }),
      m.building({ env, name: names[6], x: 128, y: 14, w: 14, h: 10, wall: 'B', floor: 'I', layout: 'split', door: 's', props: ['sack', 'mailbox', 'archive', 'paper'] }),
      m.building({ env, name: names[7], x: 140, y: 108, w: 16, h: 12, wall: '#', floor: 'I', layout: 'hall', door: 'n', props: ['archive', 'candle', 'book', 'cross'] }),
    ];
    // the cemetery behind the archive, graves in rows
    m.frame(124, 104, 14, 20, 'f'); m.soft(130, 104, ';'); m.soft(131, 104, ';');
    for (let y = 106; y < 122; y += 3) for (let x = 126; x < 136; x += 3) m.prop('cross', x, y, 1, 1, 0);
    return { out, start: { x: 1, y: 70 }, stairs: { x: out[0].x + 2, y: out[0].y + 2 } };
  },

  // ------------------------------------------------------ Ruínas Desabando
  ruinas_desabando(m, names) {
    const env = 'ruinas_desabando';
    m.fill(0, 0, 160, 128, (x, y) => m.put(x, y, m.noise(x, y, 6) > 0.55 ? 'r' : '_'));
    // the main avenue, broken by a fallen span and sinkholes
    m.road([[0, 64], [160, 64]], 7, { edge: 'l' });
    m.road([[50, 0], [50, 128]], 6, { edge: 'l' });
    m.road([[110, 0], [110, 128]], 6, { edge: 'l' });
    // fallen spans: concrete laid across the avenue as cover
    for (const [x, y, w, h] of [[70, 58, 6, 14], [104, 30, 14, 4], [24, 60, 4, 10]]) m.rect(x, y, w, h, '#');
    for (const [x, y, r] of [[86, 66, 4], [44, 96, 3], [126, 82, 3], [20, 20, 3]]) m.blob(x, y, r, r, (xx, yy) => m.soft(xx, yy, 'O'), 0.2);
    // rubble slopes against the broken blocks
    for (const [x, y, rx, ry] of [[30, 40, 10, 6], [80, 96, 14, 8], [136, 46, 10, 8], [64, 20, 8, 6]]) m.blob(x, y, rx, ry, (xx, yy, d) => m.soft(xx, yy, d > 0.6 ? 'o' : 'r'));
    const open = (b, side) => { // exposed flats: a façade gone
      const { x, y, w, h } = b;
      for (let i = 1; i < (side === 's' || side === 'n' ? w : h) - 1; i++) {
        if (side === 's' && m.chance(0.7)) m.put(x + i, y + h - 1, 'r');
        if (side === 'e' && m.chance(0.7)) m.put(x + w - 1, y + i, 'r');
      }
    };
    const out = [
      m.building({ env, name: names[0], x: 8, y: 6, w: 30, h: 16, wall: '#', floor: 'N', layout: 'corridor', span: 6, door: 's', props: HOME }),
      m.building({ env, name: names[1], x: 60, y: 74, w: 40, h: 16, wall: '#', floor: '_', layout: 'hall', door: 'n', back: 'e', props: ['tire', 'engine', 'barrel', 'sign'] }),
      m.building({ env, name: names[2], x: 118, y: 6, w: 34, h: 10, wall: '#', floor: 'x', layout: 'hall', door: 's', props: ['rope', 'chain', 'wire'] }),
      m.building({ env, name: names[3], x: 58, y: 40, w: 18, h: 12, wall: 'h', floor: 'x', layout: 'split', door: 's', props: ['table', 'archive', 'helmet', 'paper', 'lamp'] }),
      m.building({ env, name: names[4], x: 120, y: 92, w: 24, h: 14, wall: 'B', floor: 'x', layout: 'split', ratio: 0.6, door: 'n', props: ['helmet', 'ladder', 'hose', 'locker', 'engine'] }),
      m.building({ env, name: names[5], x: 4, y: 72, w: 20, h: 12, wall: '#', floor: '_', layout: 'hall', door: 'e', props: ['sign', 'tire', 'poster'] }),
      m.building({ env, name: names[6], x: 118, y: 36, w: 18, h: 14, wall: 'B', floor: 'N', layout: 'grid', door: 'w', props: HOME }),
      m.building({ env, name: names[7], x: 14, y: 100, w: 22, h: 14, wall: '#', floor: 'x', layout: 'wings', door: 'n', props: ['sack', 'bed', 'lamp', 'crate'] }),
    ];
    open(out[0], 's'); open(out[6], 'e');
    return { out, start: { x: 1, y: 64 }, stairs: { x: out[3].x + 2, y: out[3].y + 2 } };
  },

  // --------------------------------------------------- Ruínas Deterioradas
  ruinas_deterioradas(m, names) {
    const env = 'ruinas_deterioradas';
    m.fill(0, 0, 160, 128, (x, y) => { if (m.noise(x, y, 5) > 0.7) m.put(x, y, 'r'); });
    // the commercial avenue: shopfronts face it from both sides
    m.road([[0, 60], [160, 60]], 8, { edge: 'l' });
    m.rect(0, 54, 160, 2, 'l'); m.rect(0, 66, 160, 2, 'l');
    // service alleys behind the shops
    m.path([[0, 22], [160, 22]], 3, '_'); m.path([[0, 100], [160, 100]], 3, '_');
    for (const x of [30, 78, 126]) { m.path([[x, 22], [x, 54]], 2, 'l'); m.path([[x, 68], [x, 100]], 2, 'l'); }
    for (const [x, y] of [[20, 59], [60, 62], [104, 58], [140, 61]]) m.big('car', x, y, (x + y) % 10);
    // shopfronts side by side: north row opens south, south row opens north
    const out = [
      m.building({ env, name: names[0], x: 34, y: 26, w: 26, h: 28, wall: '#', floor: 'N', layout: 'splitH', ratio: 0.3, door: 's', props: ['chair', 'chair', 'poster', 'chair', 'lamp', 'tape'] }),
      m.building({ env, name: names[1], x: 82, y: 70, w: 30, h: 22, wall: '#', floor: 'I', layout: 'corridor', span: 6, door: 'n', back: 's', props: SHOP }),
      m.building({ env, name: names[2], x: 12, y: 70, w: 16, h: 14, wall: 'B', floor: 'I', layout: 'split', door: 'n', props: ['cabinet', 'bottle', 'sink', 'cabinet', 'bottle'] }),
      m.building({ env, name: names[3], x: 62, y: 38, w: 14, h: 16, wall: 'B', floor: 'N', layout: 'splitH', ratio: 0.4, door: 's', props: ['table', 'chair', 'plate', 'cup', 'stove', 'table'] }),
      m.building({ env, name: names[4], x: 30, y: 70, w: 14, h: 12, wall: 'B', floor: 'I', layout: 'hall', door: 'n', props: ['sink', 'sink', 'basket', 'rope', 'cabinet'] }),
      m.building({ env, name: names[5], x: 96, y: 4, w: 28, h: 50, wall: '#', floor: 'N', layout: 'corridor', span: 5, door: 's', props: HOME }),
      m.building({ env, name: names[6], x: 128, y: 40, w: 16, h: 14, wall: 'B', floor: 'I', layout: 'split', door: 's', props: ['television', 'radio', 'wire', 'console', 'toolbox'] }),
      m.building({ env, name: names[7], x: 130, y: 70, w: 14, h: 10, wall: '#', floor: 'l', layout: 'hall', door: 'n', props: ['sign', 'poster', 'ladder'] }),
    ];
    // the restaurant's terrace and the cinema's poster wall
    for (let x = 64; x < 74; x += 3) m.prop('table', x, 56, 1, 1, 4);
    for (let x = 36; x < 58; x += 4) m.prop('poster', x, 53, 1, 1, 7);
    return { out, start: { x: 1, y: 60 }, stairs: { x: out[7].x + 2, y: out[7].y + 2 } };
  },

  // ---------------------------------------------------- Ruínas Encobertas
  ruinas_encobertas(m, names) {
    const env = 'ruinas_encobertas';
    // a street grid under a green blanket
    for (const y of [30, 70, 104]) m.road([[0, y], [160, y]], 5, { mark: false });
    for (const x of [40, 90, 136]) m.road([[x, 0], [x, 128]], 5, { mark: false });
    m.fill(0, 0, 160, 128, (x, y) => {
      const n = m.noise(x, y, 7), c = m.get(x, y);
      if (n > 0.45 && '_l-'.includes(c)) m.put(x, y, m.noise(x, y, 2) > 0.6 ? 'T' : '"');
      else if (c === ';' && n > 0.55) m.put(x, y, 'T');
    });
    // flooded lanes in the low part of town
    m.stroke([[0, 70], [90, 70]], 5, (x, y) => m.soft(x, y, m.noise(x, y, 3) > 0.5 ? '~' : 'w'));
    m.bridge(38, 66, 3, 'v', 9);
    m.path([[0, 74], [40, 74]], 2, 'l');
    const out = [
      m.building({ env, name: names[0], x: 46, y: 36, w: 40, h: 28, wall: 'y', floor: ';', layout: 'grid', door: 'w', windows: false, props: ['planter', 'fern', 'flower', 'vine', 'planter', 'roots'] }),
      m.building({ env, name: names[1], x: 96, y: 4, w: 36, h: 22, wall: 'v', floor: 'I', layout: 'corridor', span: 6, door: 's', props: OFFICE }),
      m.building({ env, name: names[2], x: 4, y: 4, w: 30, h: 22, wall: 'v', floor: 'N', layout: 'wings', door: 's', props: ['books', 'archive', 'roots', 'books', 'lamp', 'chair'] }),
      m.building({ env, name: names[3], x: 96, y: 36, w: 34, h: 28, wall: 'y', floor: ';', layout: 'split', door: 'w', windows: false, props: ['planter', 'planter', 'fern', 'flower'] }),
      m.building({ env, name: names[4], x: 4, y: 78, w: 32, h: 22, wall: 'v', floor: '~', layout: 'hall', door: 'n', props: ['statue', 'reeds', 'poster', 'statue'] }),
      m.building({ env, name: names[5], x: 46, y: 76, w: 40, h: 24, wall: 'v', floor: 'N', layout: 'splitH', ratio: 0.35, door: 'n', props: ['chair', 'chair', 'banner', 'chair', 'vine', 'lamp'] }),
      m.building({ env, name: names[6], x: 96, y: 76, w: 34, h: 24, wall: 'B', floor: 'N', layout: 'grid', door: 'n', props: ['statue', 'clock', 'books', 'cabinet', 'photo', 'rug'] }),
      m.building({ env, name: names[7], x: 142, y: 36, w: 16, h: 28, wall: '#', floor: 'I', layout: 'corridor', span: 4, door: 'w', props: LAB }),
    ];
    // vines over the roofs and walls
    for (const b of out) for (let x = b.x; x < b.x + b.w; x += 4) m.prop('vine', x, b.y, 1, 1, 6);
    return { out, start: { x: 1, y: 30 }, stairs: { x: out[2].x + 2, y: out[2].y + 2 } };
  },

  // ------------------------------------------------------- Ruínas Intactas
  ruinas_intactas(m, names) {
    const env = 'ruinas_intactas';
    // an unsettlingly tidy block: straight streets, unbroken pavement
    for (const y of [4, 44, 84, 122]) m.road([[0, y], [160, y]], 5, { edge: 'l' });
    for (const x of [4, 56, 106, 154]) m.road([[x, 0], [x, 128]], 5, { edge: 'l' });
    for (let x = 12; x < 150; x += 8) for (const y of [41, 47, 81, 87]) { m.put(x, y, 'T'); }
    for (const [x, y] of [[30, 44], [80, 84], [130, 44]]) m.prop('bicycle', x, y, 1, 1, 3);
    const out = [
      m.building({ env, name: names[0], x: 10, y: 9, w: 42, h: 30, wall: '#', floor: 'I', layout: 'corridor', span: 6, door: 's', props: ['bed', 'lamp', 'bath', 'table', 'bed', 'rug'] }),
      m.building({ env, name: names[1], x: 112, y: 9, w: 38, h: 30, wall: '#', floor: 'I', layout: 'corridor', span: 5, door: 's', props: CLINIC }),
      m.building({ env, name: names[2], x: 62, y: 50, w: 22, h: 14, wall: '#', floor: 'I', layout: 'wings', door: 's', props: ['cabinet', 'table', 'clock', 'cabinet', 'chair'] }),
      m.building({ env, name: names[3], x: 86, y: 50, w: 14, h: 12, wall: 'B', floor: 'N', layout: 'grid', door: 's', props: ['bed', 'table', 'clock', 'photo', 'rug', 'lamp'] }),
      m.building({ env, name: names[4], x: 62, y: 9, w: 38, h: 14, wall: '#', floor: 'N', layout: 'hall', door: 's', props: ['table', 'chair', 'plate', 'table', 'cup', 'chair'] }),
      m.building({ env, name: names[5], x: 10, y: 50, w: 42, h: 30, wall: '#', floor: 'I', layout: 'grid', door: 'e', props: ['statue', 'plaque', 'photo', 'statue', 'clock', 'rug'] }),
      m.building({ env, name: names[6], x: 112, y: 50, w: 38, h: 14, wall: '#', floor: 'I', layout: 'corridor', span: 4, door: 'w', props: ['console', 'terminal', 'radio', 'chair'] }),
      m.building({ env, name: names[7], x: 62, y: 90, w: 38, h: 28, wall: '#', floor: 'I', layout: 'corridor', span: 5, door: 'n', props: ['archive', 'archive', 'archive', 'clock', 'lamp'] }),
    ];
    houses(m, env, [[112, 90, 18, 12], [132, 90, 18, 12], [10, 90, 18, 12], [32, 90, 18, 12], [112, 106, 18, 12, 'n'], [10, 106, 18, 12, 'n']], { wall: '#', floor: 'I' });
    return { out, start: { x: 1, y: 44 }, stairs: { x: out[2].x + 2, y: out[2].y + 2 } };
  },

  // ------------------------------------------------------- A Estação Pura
  esp_estacao(m, names) {
    const env = 'esp_estacao';
    // the clean zone: a metal apron and a double fence with one checkpoint
    m.fill(20, 20, 152, 104, (x, y) => m.put(x, y, m.noise(x, y, 8) > 0.6 ? 'x' : 'l'));
    m.wallRing(20, 20, 152, 104, 'f', [['w', 50, 6]]);
    m.wallRing(16, 16, 160, 112, 'f', [['w', 54, 6]]);
    m.road([[0, 72], [60, 72]], 6, { mark: false });
    // decontamination tents in a row at the checkpoint
    for (let i = 0; i < 4; i++) { m.put(26 + i * 6, 62, 'D'); m.prop('sink', 27 + i * 6, 63, 1, 1, 5); }
    m.label(30, 60, 'Descontaminação');
    // the inner lab wings around the old heart, joined by glazed corridors
    m.path([[60, 72], [60, 40], [132, 40], [132, 104], [60, 104], [60, 72]], 3, 'x');
    const out = [
      m.building({ env, name: names[0], x: 24, y: 76, w: 26, h: 14, wall: '#', floor: 'I', layout: 'wings', door: 'e', props: ['chair', 'table', 'terminal', 'sink', 'chair'] }),
      m.building({ env, name: names[1], x: 66, y: 24, w: 30, h: 13, wall: '#', floor: 'I', layout: 'corridor', span: 5, door: 's', props: LAB }),
      m.building({ env, name: names[2], x: 100, y: 24, w: 28, h: 13, wall: '#', floor: 'I', layout: 'split', door: 's', props: ['window', 'chair', 'console', 'glass'] }),
      m.building({ env, name: names[3], x: 136, y: 24, w: 30, h: 16, wall: 'B', floor: 'N', layout: 'cells', door: 's', props: ['bed', 'locker', 'bed', 'lamp'] }),
      m.building({ env, name: names[4], x: 136, y: 46, w: 30, h: 20, wall: '#', floor: 'I', layout: 'corridor', span: 3, door: 'w', props: ['archive', 'archive', 'terminal', 'archive'] }),
      m.building({ env, name: names[5], x: 136, y: 72, w: 30, h: 18, wall: '#', floor: 'x', layout: 'grid', door: 'w', props: ['console', 'terminal', 'gauge', 'radio', 'console'] }),
      m.building({ env, name: names[6], x: 66, y: 108, w: 40, h: 12, wall: 'h', floor: 'x', layout: 'hall', door: 'n', props: ['fan', 'vent', 'pipe', 'fan', 'valve'] }),
      m.building({ env, name: names[7], x: 136, y: 96, w: 30, h: 22, wall: '#', floor: 'I', layout: 'cells', door: 'w', props: ['bed', 'console', 'glass', 'bed'] }),
    ];
    return { out, start: { x: 1, y: 72 }, stairs: { x: out[4].x + 2, y: out[4].y + 2 } };
  },

  // --------------------------------------------------------- A Outra Arca
  esp_outra_arca(m, names) {
    const env = 'esp_outra_arca';
    // a settlement of rings: the old foundation in the middle, banner streets around
    m.wallRing(24, 24, 144, 96, 'W', [['w', 44, 6], ['e', 44, 6], ['n', 68, 6], ['s', 68, 6]]);
    m.stroke([[30, 72], [162, 72]], 4, (x, y) => m.soft(x, y, '.'));
    m.stroke([[96, 30], [96, 114]], 4, (x, y) => m.soft(x, y, '.'));
    m.path([[0, 72], [30, 72]], 4, '.');
    m.path([[40, 40], [152, 40], [152, 104], [40, 104], [40, 40]], 3, '.');
    // banners down the streets
    for (let x = 34; x < 160; x += 6) { m.prop('banner', x, 69, 1, 1, 8); m.prop('banner', x, 76, 1, 1, 8); }
    // old foundations outside the wall: earlier settlements
    for (const [x, y, w, h] of [[4, 4, 14, 10], [170, 6, 16, 12], [6, 124, 18, 14], [168, 124, 18, 12]]) { m.frame(x, y, w, h, 'r'); m.prop('stone', x + 2, y + 2, 1, 1, 3); }
    const out = [
      m.building({ env, name: names[0], x: 30, y: 26, w: 28, h: 12, wall: 'W', floor: 'k', layout: 'hall', door: 's', props: ['banner', 'chair', 'chair', 'banner', 'table', 'chair'] }),
      m.building({ env, name: names[1], x: 130, y: 26, w: 34, h: 12, wall: 'W', floor: 'N', layout: 'corridor', span: 5, door: 's', props: HOME }),
      m.building({ env, name: names[2], x: 30, y: 106, w: 34, h: 12, wall: 'W', floor: '.', layout: 'hall', door: 'n', props: SHOP }),
      m.building({ env, name: names[3], x: 130, y: 44, w: 20, h: 12, wall: 'B', floor: 'N', layout: 'grid', door: 'w', props: OFFICE }),
      m.building({ env, name: names[4], x: 130, y: 106, w: 34, h: 12, wall: 'W', floor: 'k', layout: 'wings', door: 'n', props: ['table', 'table', 'pan', 'stove', 'plate', 'kettle'] }),
      m.building({ env, name: names[5], x: 30, y: 84, w: 24, h: 12, wall: 'h', floor: 'x', layout: 'split', door: 'n', props: WORK }),
      m.building({ env, name: names[6], x: 30, y: 44, w: 18, h: 10, wall: '#', floor: 'I', layout: 'hall', door: 'e', props: ['plaque', 'candle', 'photo', 'flower', 'plaque'] }),
      m.building({ env, name: names[7], x: 134, y: 84, w: 22, h: 12, wall: 'r', floor: '.', layout: 'hall', door: 'n', windows: false, props: ['stone', 'bone', 'stone'] }),
    ];
    return { out, start: { x: 1, y: 72 }, stairs: { x: out[3].x + 2, y: out[3].y + 2 } };
  },

  // --------------------------------------------------------- O Culto Nova
  esp_culto_nova(m, names) {
    const env = 'esp_culto_nova';
    // the processional way: from the south gate straight to the temple, lined with candles
    m.wallRing(10, 10, 172, 124, 'v', [['s', 92, 8], ['w', 60, 6]]);
    m.stroke([[96, 134], [96, 96]], 8, (x, y) => m.soft(x, y, 'l'));
    for (let y = 98; y < 132; y += 3) { m.prop('candle', 91, y, 1, 1, 2); m.prop('candle', 100, y, 1, 1, 2); }
    m.path([[0, 72], [64, 72]], 3, '.');
    // the hidden service network: narrow walled passages behind everything
    const tunnel = (pts) => { m.stroke(pts, 4, (x, y) => m.soft(x, y, 'h')); m.stroke(pts, 2, (x, y) => m.soft(x, y, 'x')); };
    tunnel([[20, 20], [20, 120]]); tunnel([[20, 20], [172, 20]]); tunnel([[172, 20], [172, 120]]); tunnel([[20, 120], [80, 120]]);
    m.put(20, 70, 'x'); m.put(21, 70, 'x'); m.put(19, 70, 'x'); // a hidden door into the service way
    // pilgrims camp in the west court, a stone circle in the east court
    for (let y = 46; y < 70; y += 7) for (let x = 30; x < 58; x += 8) { m.soft(x, y, 'D'); m.prop(m.pick(['sack', 'candle', 'pan']), x + 1, y + 1, 1, 1, 2); }
    m.soft(44, 58, 'F'); m.label(40, 44, 'Acampamento dos peregrinos');
    for (let a = 0; a < 10; a++) m.soft(Math.round(150 + Math.cos(a / 10 * 6.283) * 7), Math.round(124 + Math.sin(a / 10 * 6.283) * 5), 'o');
    m.blob(66, 112, 10, 6, (x, y) => m.soft(x, y, ';'));
    // twin reflecting pools flank the procession, statues at their heads
    for (const px of [80, 112]) { m.blob(px, 116, 6, 9, (x, y, d) => m.soft(x, y, d > 0.4 ? 'w' : '~'), 0.1); m.soft(px, 104, 'o'); m.prop('statue', px, 103, 1, 1, 4); }
    m.fill(84, 98, 24, 32, (x, y) => { if (m.get(x, y) === 'l' && (x < 91 || x > 100) && (x + y) % 2) m.put(x, y, ','); });
    // gardens with stained-glass shards between beds
    m.fill(140, 104, 28, 14, (x, y) => m.put(x, y, (x + y) % 4 ? ';' : 'G'));
    const out = [
      m.building({ env, name: names[0], x: 74, y: 26, w: 44, h: 18, wall: '#', floor: 'I', layout: 'wings', door: 's', props: SACRED }),
      m.building({ env, name: names[1], x: 28, y: 26, w: 34, h: 14, wall: 'W', floor: 'N', layout: 'cells', door: 's', props: ['bed', 'candle', 'bed', 'books'] }),
      m.building({ env, name: names[2], x: 134, y: 30, w: 30, h: 16, wall: '#', floor: 'G', layout: 'hall', door: 'w', props: ['candle', 'statue', 'candle', 'bell', 'candle'] }),
      m.building({ env, name: names[3], x: 30, y: 100, w: 28, h: 14, wall: 'v', floor: ';', layout: 'hall', door: 'e', windows: false, props: ['flower', 'planter', 'statue', 'flower'] }),
      m.building({ env, name: names[4], x: 134, y: 56, w: 30, h: 14, wall: '#', floor: 'N', layout: 'corridor', span: 4, door: 'w', props: ['books', 'archive', 'candle', 'books'] }),
      m.building({ env, name: names[5], x: 28, y: 76, w: 22, h: 12, wall: 'B', floor: 'N', layout: 'hall', door: 'e', props: ['candle', 'candle', 'candle', 'crate', 'candle'] }),
      m.building({ env, name: names[6], x: 134, y: 78, w: 18, h: 18, wall: '#', floor: 'x', layout: 'hall', door: 'w', props: ['satellite', 'antenna', 'books', 'lamp'] }),
      m.building({ env, name: names[7], x: 160, y: 98, w: 12, h: 12, wall: 'X', floor: 'I', layout: 'hall', door: 'n', windows: false, props: ['statue', 'candle', 'chain'] }),
    ];
    return { out, start: { x: 1, y: 72 }, stairs: { x: out[1].x + 2, y: out[1].y + 2 } };
  },

  // ------------------------------------------------------- Os Helldrivers
  esp_helldrivers(m, names) {
    const env = 'esp_helldrivers';
    m.fill(0, 0, 192, 144, (x, y) => m.put(x, y, m.noise(x, y, 6) > 0.6 ? 'd' : '.'));
    // the circuit: an oval of asphalt around the compound, a straight past the stands
    m.blob(96, 72, 84, 62, (x, y, d) => { if (d < 0.2) m.soft(x, y, '_'); }, 0.04, 20);
    m.blob(96, 72, 84, 62, (x, y, d) => { if (d > 0.09 && d < 0.105 && (x + y) % 4 < 2) m.soft(x, y, '-'); }, 0.04, 20);
    m.road([[20, 10], [172, 10]], 6, { mark: false });
    m.blob(96, 72, 84, 62, (x, y, d) => { if (d > 0.2 && d < 0.215 && (x + y) % 5 === 0) m.prop('tire', x, y, 1, 1, 1); }, 0.04, 20);
    m.path([[0, 72], [64, 72]], 4, '.');
    // tire walls on the turns, the start line and its graffiti
    for (const [x, y] of [[18, 40], [18, 104], [174, 40], [174, 104]]) m.blob(x, y, 4, 6, (xx, yy) => m.soft(xx, yy, 'n'), 0.2);
    for (let y = 4; y < 16; y++) m.soft(96, y, 'l');
    for (let x = 40; x < 150; x += 10) m.prop('poster', x, 17, 1, 1, 9);
    // fuel drums by the pits
    m.scatter(150, 120, 30, 16, 'y', 0.12);
    const out = [
      m.building({ env, name: names[0], x: 26, y: 22, w: 34, h: 14, wall: 'h', floor: 'x', layout: 'corridor', span: 7, door: 's', props: ['engine', 'tire', 'helmet', 'trophy', 'toolbox'] }),
      m.building({ env, name: names[1], x: 134, y: 22, w: 30, h: 14, wall: 'h', floor: '_', layout: 'split', door: 's', props: WORK }),
      m.building({ env, name: names[2], x: 150, y: 110, w: 20, h: 10, wall: '#', floor: 'P', layout: 'hall', door: 'n', props: ['barrel', 'barrel', 'valve', 'pump'] }),
      m.building({ env, name: names[3], x: 70, y: 18, w: 52, h: 8, wall: 'h', floor: 'k', layout: 'hall', door: 's', props: ['chair', 'chair', 'flag', 'chair', 'banner'] }),
      m.building({ env, name: names[4], x: 26, y: 104, w: 34, h: 14, wall: 'K', floor: 'x', layout: 'cells', door: 'n', props: ['bed', 'locker', 'bed', 'lamp'] }),
      m.building({ env, name: names[5], x: 70, y: 118, w: 40, h: 14, wall: 'h', floor: '.', layout: 'hall', door: 'n', props: ['engine', 'tire', 'crate', 'engine'] }),
      m.building({ env, name: names[6], x: 130, y: 88, w: 24, h: 12, wall: 'B', floor: 'N', layout: 'split', door: 'n', props: ['table', 'chair', 'poster', 'bottle', 'table'] }),
      m.building({ env, name: names[7], x: 26, y: 46, w: 22, h: 14, wall: '#', floor: '_', layout: 'hall', door: 'e', props: ['engine', 'tire', 'sack'] }),
    ];
    return { out, start: { x: 1, y: 72 }, stairs: { x: out[7].x + 2, y: out[7].y + 2 } };
  },

  // ---------------------------------------------------- Castelo da Ferrugem
  esp_castelo(m, names) {
    const env = 'esp_castelo';
    m.fill(0, 0, 192, 144, (x, y) => m.put(x, y, m.noise(x, y, 6) > 0.5 ? 'r' : '.'));
    // outer wall with corner towers, a terrace ring inside, the keep at the heart
    m.wallRing(8, 8, 176, 128, 'h', [['w', 60, 6]]);
    m.wallRing(28, 22, 136, 100, 'h', [['w', 46, 6], ['s', 60, 6], ['n', 60, 6]]);
    for (const [x, y] of [[6, 6], [180, 6], [6, 132], [180, 132], [26, 20], [160, 20], [26, 118], [160, 118]]) { m.rect(x, y, 6, 6, 'C', true); m.rect(x + 2, y + 2, 2, 2, 'L', true); }
    m.path([[0, 72], [64, 72]], 4, '.');
    // terraces: stepped strips with ladders between levels
    for (const y of [30, 112]) { m.rect(34, y, 124, 2, 'x'); for (let x = 40; x < 156; x += 20) m.put(x, y - 1, 'L'); }
    // chains and rivets, the foundry's slag
    m.scatter(140, 100, 20, 16, 'P', 0.1);
    for (let x = 34; x < 160; x += 9) m.prop('chain', x, 24, 1, 1, 3);
    const out = [
      m.building({ env, name: names[0], x: 10, y: 62, w: 12, h: 20, wall: 'h', floor: 'x', layout: 'splitH', door: 'w', back: 'e', props: ['chain', 'chain', 'gauge', 'lamp'] }),
      m.building({ env, name: names[1], x: 140, y: 38, w: 14, h: 14, wall: 'C', floor: 'x', layout: 'hall', door: 'w', props: ['ladder', 'antenna', 'bell', 'flag'] }),
      m.building({ env, name: names[2], x: 44, y: 36, w: 30, h: 14, wall: 'h', floor: 'I', layout: 'wings', door: 's', props: ['banner', 'statue', 'rug', 'banner', 'candle'] }),
      m.building({ env, name: names[3], x: 132, y: 96, w: 28, h: 14, wall: 'h', floor: 'x', layout: 'cells', door: 'w', props: ['chain', 'bed', 'bone', 'chain'] }),
      m.building({ env, name: names[4], x: 140, y: 60, w: 18, h: 30, wall: 'U', floor: 'x', layout: 'corridor', span: 4, door: 'w', props: ['engine', 'generator', 'pipe', 'valve'] }),
      m.building({ env, name: names[5], x: 34, y: 96, w: 30, h: 12, wall: 'h', floor: 'N', layout: 'corridor', span: 5, door: 'n', props: HOME }),
      m.building({ env, name: names[6], x: 116, y: 36, w: 16, h: 12, wall: 'U', floor: 'x', layout: 'hall', door: 's', props: ['chain', 'ladder', 'engine', 'gauge'] }),
      m.building({ env, name: names[7], x: 82, y: 124, w: 22, h: 10, wall: 'X', floor: 'x', layout: 'hall', door: 'n', windows: false, props: ['plaque', 'chain', 'stone'] }),
    ];
    return { out, start: { x: 1, y: 72 }, stairs: { x: out[6].x + 2, y: out[6].y + 2 } };
  },
};
