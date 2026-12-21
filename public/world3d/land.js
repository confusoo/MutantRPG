import { drawBackground } from '../background.js';
import { station, plant, plantRoof, pipeline, stationMask, stationLevel } from './station.js';
import { fern, growth, arkSoil } from './ark-green.js';
import { yardVehicle } from './ark-yard.js';
import { succession } from './undergrowth.js';
import { commons, wreck, salvage, market, roofRepairs, palisade } from './ark.js';
import { facade, verge } from './habitat.js';
import { terrainIndex } from './finish.js';
import { layout, fitLandmark } from './scale.js';
import { ARK_SPOTS } from '../ark-spots.js';
import { campaignModels } from './compendium.js';
import { covilVillage, villageProp } from './covil-village.js';
import { covilInterior } from './covil-interior.js';
import { covilMarsh } from './covil-marsh.js';
import { heightAtCell, covilLevel, isCovil } from '../saurian-height.js';
import { folkRoute } from '../folk.js';
import * as T from 'three';
import { arena, camp, campDetails, campFootprint, propShown, wreckOffsets } from '../camp.js';
import { SCENE, DECOR, TOWERS, LINES, PLOTS, pieceShown, sceneOn } from '../ark-scene.js';
import { enclosed } from '../exploration.js';
import { Batch } from './batch.js';
import {
  tree,
  prop,
  seed,
  iron,
  zinc,
  soot,
  timber,
  oak,
  linen,
  moss,
  teal,
  rust,
  brass,
  glass,
} from './models.js';

const palette = {
  '.': '8f7250',
  ',': '98894d',
  ';': '687342',
  '"': '526840',
  T: '5e6a3d',
  t: '867450',
  '~': '407779',
  w: '244a54',
  '%': '655642',
  j: '48634a',
  a: '77716b',
  s: '4c4136',
  r: '776959',
  o: '716756',
  '=': '967a59',
  x: '576365',
  _: '545459',
  '-': '636263',
  l: '8b8880',
  d: 'a28259',
  R: '7b9638',
  N: 'a1744d',
  I: 'a69d84',
  P: '353238',
  Z: '28272a',
  J: '796044',
  Q: '856b4b',
  k: '926e46',
  A: '706760',
  X: '1c1c22',
};
export const tileModels = {
  c: 'car',
  e: 'chair',
  m: 'generator',
  p: 'pipe',
  F: 'fire',
  D: 'tent',
  L: 'ladder',
  H: 'hatch',
  C: 'smokestack',
  u: 'mushroom',
  b: 'bone',
  G: 'glass',
  z: 'roots',
  y: 'barrel',
  E: 'signal',
  g: 'crate',
  S: 'rack',
  K: 'containers',
  j: 'reeds',
  o: 'stone',
  r: 'rubble',
  O: 'ashpit',
  n: 'sack',
  R: 'rotpool',
  '"': 'grass',
};
export const allowed = (state, x, y) =>
  state.isGM ||
  !(state.map.fog || state.map.dynamicLight) ||
  state.map.revealed?.[Math.floor(x) + ',' + Math.floor(y)] === 1;
export function heightAt(b, x, y) {
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return 0;
  return b.hs.charCodeAt(x + y * b.w) - 48;
}
export function disposeLayer(group) {
  group.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
    m.userData.privateMaterial?.dispose();
    if (m.userData.own) {
      m.geometry.dispose();
      m.material.map?.dispose();
      m.material.dispose();
    }
  });
  group.removeFromParent();
}

// Feather only natural surfaces. Walls, water and unrevealed cells never
// contribute colour. The same noise field spans neighbouring tile edges.
function blendSoil(ctx, tiles, cols, rows, u) {
  if (u < 4 || !ctx.getImageData) return;
  const soil = '.,;"Tt%jasrodubz';
  const w = cols*u;
  const image = ctx.getImageData(0,0,w,rows*u);
  const pixels = image.data;
  const colors = {};
  for (const t of soil) colors[t] = (palette[t] || '827052').match(/../g).map(c => parseInt(c,16));
  for (let y=0; y<rows; y++) for (let x=0; x<cols; x++) {
    const i = y*cols+x, base = colors[tiles[i]];
    if (!base) continue;
    for (const dir of [-1,1,-cols,cols]) {
      const other = colors[tiles[i+dir]];
      if (!other || other === base || (dir === -1 && !x) || (dir === 1 && x === cols-1)) continue;
      const vertical = Math.abs(dir) === cols;
      for (let k=0; k<u; k++) {
        const px = x*u+(vertical ? k : dir>0 ? u-1 : 0);
        const py = y*u+(vertical ? dir>0 ? u-1 : 0 : k);
        const width = u*(.24+.32*seed(px>>2,py>>2,71)+.13*seed(px,py,72));
        for (let j=0; j<width; j++) {
          const index = 4*(py*w+px-j*(vertical ? w : 1)*Math.sign(dir));
          const f = .5*(1-j/width)**1.4;
          for (let c=0; c<3; c++) pixels[index+c] += (other[c]-base[c])*f;
        }
      }
    }
  }
  ctx.putImageData(image,0,0);
}

const arkSurface = (s, cols, rows) => s?.camp && sceneOn(cols, rows) && !s.floor;

function ground(view) {
  const { map, sector: s } = view.state,
    { cols, rows } = map;
  const cv = document.createElement('canvas'),
    u = Math.max(1, Math.min(!s && view.bg ? 96 : 16, Math.floor(4096 / Math.max(cols, rows))));
  cv.width = cols * u;
  cv.height = rows * u;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#25211d';
  ctx.fillRect(0, 0, cv.width, cv.height);
  if (!s && view.bg)
    drawBackground(ctx, view.bg, map.placement, cv.width, cv.height);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x,
        t = s?.tiles[i],
        a = x * u,
        b = y * u;
      if (t === '?') {
        ctx.fillStyle = '#0d0b09';
        ctx.fillRect(a, b, u, u);
        continue;
      }
      if (!s) continue;
      ctx.fillStyle = '#' + (palette[t] || '827052');
      ctx.fillRect(a, b, u, u);
      if ((station(s) || arkSurface(s, cols, rows)) && '.,;"Tjt'.includes(t)) arkSoil(ctx, x, y, u, t);
      if (t === 'Z' && s.below?.[i]) {
        ctx.fillStyle = '#' + (palette[s.below[i]] || '57483c');
        ctx.fillRect(a, b, u, u);
        ctx.fillStyle = '#12131a90';
        ctx.fillRect(a, b, u, u);
      }
      if (t === 'X') continue;
      const water = '~w'.includes(t);
      for (let n = 0; n < 14; n++) {
        ctx.fillStyle = n % 2 ? '#ffebaf19' : '#20181220';
        ctx.fillRect(
          a + seed(x, y, n) * u,
          b + seed(y, x, n + 3) * u,
          water ? 4 : 1 + (n % 3),
          water ? 0.61 : 1 + (n % 2),
        );
      }
      // Contact bands follow neighbouring cells. Do not spread decoration
      // into an adjacent floor, or reveal the material of unknown terrain.
      if ((water || '.,;%"arsdj'.includes(t)) && u >= 8) {
        for (const [dx, dy] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          if (x + dx < 0 || x + dx >= cols || y + dy < 0 || y + dy >= rows) continue;
          const other = s.tiles[i + dx + dy * cols];
          const shore = '~w'.includes(other);
          if (other === '?' || (water ? shore : !shore && !'#BvhUWX'.includes(other))) continue;
          const band = (depth, color) => {
            ctx.fillStyle = color;
            ctx.fillRect(
              a + (dx > 0 ? u - depth : 0),
              b + (dy > 0 ? u - depth : 0),
              dx ? depth : u,
              dy ? depth : u,
            );
          };
          band(4, water ? '#b0e8d21d' : '#22191524');
          band(2, water ? '#c3eee340' : '#1a13132e');
          band(1, water ? '#dcf7ed62' : '#26191235');
        }
      }
      if ('NxIk='.includes(t)) {
        ctx.fillStyle = '#231b1950';
        for (let j = 0; j < u; j += t === 'I' ? u : u / 4) ctx.fillRect(a, b + j, u, 1);
        ctx.fillRect(a, b, 1, u);
      }
      if (t === '-') {
        ctx.fillStyle = '#ceac64';
        ctx.fillRect(a + 1, b + u * 0.44, u - 2, u * 0.12);
      }
      if (t === 'A') {
        ctx.fillStyle = '#383334';
        for (const k of [0.2, 0.77]) ctx.fillRect(a + k * u, b, 1, u);
      }
    }
  if (s) blendSoil(ctx, s.tiles, cols, rows, u);
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const geo = new T.PlaneGeometry(cols, rows, s ? cols : 1, s ? rows : 1);
  if (s) {
    const points = geo.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const x = i % (cols + 1),
        y = Math.floor(i / (cols + 1));
      if (
        x &&
        y &&
        x < cols &&
        y < rows &&
        [0, -1, -cols, -cols - 1].every((d) => '.,;Tt'.includes(s.tiles[y * cols + x + d]))
      )
        points.setZ(i, -seed(x, y, 4) * 0.068);
    }
    geo.computeVertexNormals();
  }
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, roughness: 1 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(cols / 2, 0, rows / 2);
  mesh.receiveShadow = true;
  mesh.userData.own = true;
  return mesh;
}
// Match the GM's collision paint without rewriting authored map data.
export function structureTile(s, i, cols) {
  const tile = s.tiles[i];
  const edit = s.walls?.[(i % cols) + ',' + Math.floor(i / cols)];
  if (edit === 'b') return '#';
  return edit && '#BvhUXWf'.includes(tile) ? '.' : tile;
}
function buildings(world, s, visible, covered) {
  const { map } = world.view.state;
  const walls = new Batch(world.kit),
    draw = walls.put.bind(walls);
  for (const b of s.volumes?.blobs || []) {
    const house = s.buildings?.find((h) => h.id === b.id);
    // The upper nest creates a synthetic two-floor block. The shaft below
    // replaces that projection, leaving the summit itself playable.
    if (station(s) && !house && b.x === 142 && b.y === 42) continue;
    const roofed =
      !s.volumes.base &&
      house &&
      enclosed(house) &&
      house.w === b.w &&
      house.h === b.h &&
      house.x === b.x &&
      house.y === b.y;
    const pitched = roofed && b.h >= 3 && /^1+$/.test(b.hs);
    const slope = pitched ? Math.min(0.34, 2.1 / b.h) : 0;
    const roof = new Batch(world.kit);
    for (let j = 0; j < b.h; j++)
      for (let i = 0; i < b.w; i++) {
        const n = heightAt(b, i, j),
          x = b.x + i,
          y = b.y + j;
        if (!n || !visible(x, y)) continue;
        if (!roofed && n === 1) continue;
        const index = x + y * map.cols;
        const solid = '#BvhUXW'.includes(structureTile(s, index, map.cols));
        const h = 1.56 + Math.min(n - 1, 5) * 1.31 + Math.max(n - 6, 0) * 0.13;
        const paint = [zinc, rust, teal, oak, iron][(Number(b.roof || 0) + (seed(x, y) > 0.75 ? 1 : 0)) % 5];
        if (station(s) && roofed) {
          plantRoof(roof, b, i, j);
          if (house.door.x === x && house.door.y === y) world.arkLamps.push([x + .5, 1.16, y + .5]);
        } else if (roofed || n > 1) {
          const lift = slope * Math.min(j + 0.5, b.h - j - 0.5);
          const angle = Math.sign(j + 0.5 - b.h / 2) * Math.atan(slope);
          roof.at(x + 0.5, h + lift, y + 0.5);
          const depth = 1.025 / Math.cos(angle);
          roof.put('box', paint, 0, 0, 0, 1.015, 0.114, depth, angle);
          for (let k = 0; k < 8; k++)
            roof.put('box', k === 0 ? iron : paint, k * 0.125 - 0.438, 0.061, 0, 0.044, 0.042, depth, angle);
          if (seed(x,y,17) > .84) {
            roof.put('box', rust, .07,.093,0,.54,.018,.4,angle,.04);
            for (const side of [-1,1]) roof.put('box', zinc,.07+side*.21,.108,0,.031,.027,.039,angle);
          }
          if (lift && (i === 0 || i === b.w - 1))
            roof.put('box', timber, i === 0 ? -0.438 : 0.438, -lift * 0.5, 0, 0.118, lift + 0.147, 1);
          if (pitched && j === Math.floor(b.h / 2))
            roof.put('box', zinc, 0, 0.088, b.h / 2 - j - 0.5, 1.014, 0.104, 0.21);
          if (pitched && (j === 0 || j === b.h - 1)) {
            const edge = j === 0 ? -1 : 1;
            roof.put('box', zinc, 0, -lift, edge * 0.536, 1.018, 0.107, 0.079);
            if (i === 0 || i === b.w - 1)
              roof.put(
                'box',
                iron,
                i === 0 ? -0.463 : 0.463,
                -lift - 0.139,
                edge * 0.513,
                0.054,
                0.326,
                0.065,
              );
          }
          if (i % 10 === Math.min(2, b.w - 1) && j % 10 === Math.floor(Math.min(10, b.h) / 2)) {
            roof.put('round', soot, 0, 0.31, 0, 0.243, 0.604, 0.243);
            roof.put('round', rust, 0, 0.612, 0, 0.353, 0.081, 0.353);
          }
        }
        for (const [dx, dz, angle] of [
          [0, 1, 0],
          [1, 0, Math.PI / 2],
          [0, -1, Math.PI],
          [-1, 0, -Math.PI / 2],
        ]) {
          const lower = heightAt(b, i + dx, j + dz);
          if (lower >= n) continue;
          const door = house?.door?.x === x && house.door.y === y && s.walls?.[x + ',' + y] !== 'b';
          const face = [x + 0.5 + dx * 0.443, 0, y + 0.5 + dz * 0.443, 1, 1, 1, angle];
          const color = [timber, iron, 0x806454, 0x90614b][Math.floor(seed(b.x, b.y, 3) * 4)];
          // Cut the higher floors away with their roof, including window frames.
          if (n > 1) {
            const start = Math.max(1, lower);
            const base = 1.56 + Math.min(start - 1, 5) * 1.31 + Math.max(start - 6, 0) * 0.13;
            roof.at(...face);
            facade(roof.put.bind(roof), s.env, x, y, dx, dz, start, n, false, world.low);
            roof.put('box', color, 0, (base + h) / 2, 0, 1, h - base, 0.122);
            roof.put('box', soot, 0.458, (base + h) / 2, 0.016, 0.081, h - base, 0.143);
            roof.put('box', oak, 0, h - 0.059, 0.055, 1, 0.087, 0.13);
          }
          // A volume describes the extent of a location. Its cells may be
          // open, breached, or occupied by a low prop instead of a wall.
          if (lower || (!solid && !door)) continue;
          covered.add(index);
          walls.at(...face);
          facade(draw, s.env, x, y, dx, dz, 0, 1, door, world.low);
          draw('box', color, 0, door ? 1.405 : 0.78, 0, 1, door ? 0.31 : 1.56, 0.122);
          draw('box', soot, 0.458, 0.78, 0.016, 0.081, 1.56, 0.143);
          draw('box', oak, 0, 1.501, 0.055, 1, 0.087, 0.13);
          if (door) {
            draw('box', brass, -0.416, 0.63, 0, 0.093, 1.26, 0.152);
            draw('box', rust, 0, 1.353, 0.22, 0.93, 0.061, 0.461, 0.18);
          } else if (!lower && seed(x, y, dz) > 0.42) {
            draw('box', glass, 0, 0.881, 0.07, 0.63, 0.498, 0.037);
            draw('box', zinc, 0, 0.622, 0.101, 0.696, 0.068, 0.142);
            draw('box', iron, 0, 0.88, 0.093, 0.041, 0.5, 0.031);
            draw('box', iron, 0, 0.88, 0.093, 0.629, 0.039, 0.031);
          }
        }
      }
    if (roof.pools.size) {
      const group = roof.seal(),
        material = world.paint.finish(world.kit.matte.clone());
      material.alphaHash = true;
      group.userData.privateMaterial = material;
      for (const mesh of group.children) mesh.material = material;
      world.land.add(group);
      world.roofs.push({ group, b, material });
    }
  }
  world.land.add(walls.seal());
}
// While the baked mesh is in transit, keep every usable floor at its actual
// elevation. This also supplies a playable terrain if the asset fails to load.
function covilGround(world, s, cols) {
  const mesh = world.heroes.get('covil-' + -covilLevel(s));
  if (mesh) return mesh.clone();
  const floor = new Batch(world.kit);
  for (let i=0;i<s.tiles.length;i++) {
    const t = s.tiles[i];
    if (t === 'X') continue;
    const x=i%cols, z=Math.floor(i/cols);
    const h = heightAtCell(s,x,z)+.2;
    floor.at(x+.5,h/2-.2,z+.5);
    floor.put('box',parseInt(palette[t] || '364952',16),0,0,0,1,h,1);
  }
  return floor.seal();
}

export function buildLand(world) {
  const { view, kit } = world,
    { sector: s, map } = view.state,
    { cols, rows } = map;
  const visible = (x, y) => allowed(view.state, x, y);
  const covil = isCovil(s), inside = covil && covilLevel(s) < 0;
  const land = (world.land = new T.Group());
  world.scene.add(land);
  world.spotBoxes = [];
  world.arkLamps = [];
  world.roofs = [];
  world.groves = world.forest = world.distant = null;
  if (!world.surface) {
    const { terrainMap, physicalMap, lakeMask } = world.paint.uniforms;
    lakeMask.value?.dispose();
    lakeMask.value = station(s) ? stationMask(s, cols, rows) : null;
    terrainMap.value?.dispose();
    terrainMap.value = s && (physicalMap.value || s.camp || station(s)) ? terrainIndex(s.tiles, cols, rows) : null;
    world.surface = covil ? covilGround(world,s,cols) : ground(view);
    if (!covil) world.paint.finish(world.surface.material, s ? 'terrain' : 'board');
    world.scene.add(world.surface);
  }
  world.water = !!s && /[w~]/.test(s.tiles);

  world.residents = folkRoute(s);
  if (!s) return;
  const covered = new Set(),
    occupied = new Set(),
    chunks = new Map();
  const forest = (world.groves = new Map()),
    distant = new Batch(kit);
  world.forest = new T.Group();
  land.add(world.forest);
  if (!covil) buildings(world, s, visible, covered);
  function at(x, z, w = 1, h = 1, d = 1, angle = 0, lift = 0) {
    const key = (x >> 5) + ',' + (z >> 5);
    if (!chunks.has(key)) chunks.set(key, new Batch(kit));
    const batch = chunks.get(key).at(x, heightAtCell(s,x,z) + 0.009 + lift, z, w, h, d, angle);
    return batch.put.bind(batch);
  }
  function hitbox(spot, x, y, w, d, h) {
    if (!spot) return;
    const floor = heightAtCell(s,x+w/2,y+d/2);
    const box = new T.Box3(new T.Vector3(x, floor, y), new T.Vector3(x + w, floor+h, y + d));
    world.spotBoxes.push({ box, spot: { ...spot, footprint: { x, y, w, h: d } } });
  }
  const ark = arkSurface(s, cols, rows);
  function fitted(id, x, z, w, d, v, vertical = false) {
    const fit = layout(kit, id, w, d, v, vertical);
    const draw = at(x + w / 2 + fit.dx, z + d / 2 + fit.dz, fit.sx, fit.sy, fit.sz, fit.angle, fit.dy);
    if (ark && id === 'stall') {
      market(draw, v);
      world.arkLamps.push([x + w * .85, 1.13, z + d * .81]);
    } else prop(draw, id, v);
    if (ark && (id === 'shack' || id === 'hut')) roofRepairs(draw, v);
    return { draw, fit };
  }
  function place(id, x, y, w = 1, d = 1, v = 0, top = []) {
    let seen = false;
    for (let i = 0; i < w; i++)
      for (let j = 0; j < d; j++) {
        occupied.add(x + i + (y + j) * cols);
        seen ||= visible(x + i, y + j);
      }
    if (!seen) return;
    const cx = x + w / 2,
      cz = y + d / 2;
    const spot = view.spots?.find((p) => p.x === x && p.y === y && !p.ark);
    if (covil) {
      if (y === 43 && (x === 55 || x === 90) && world.heroes.has('covil-hull')) {
        hitbox(spot,x,y,w,d,.58);
        return;
      }
      const height = villageProp(at,id,x,y,w,d,v);
      if (height) {
        hitbox(spot,x,y,w,d,height);
        return;
      }
    }
    if (s.camp && world.heroes.has(id) && SCENE.some((p) => p[0] === id && p[1] === x && p[2] === y)) {
      const model = world.heroes.get(id).clone();
      hitbox(spot, x, y, w, d, fitLandmark(model, x, y, w, d));
      land.add(model);
      return;
    }
    const vertical =
      id === 'window' && [y - 1, y + 1].every((row) => '#BvhUWSJ'.includes(s.tiles[row * cols + x]));
    const { fit } = fitted(id, x, y, w, d, v, vertical);
    hitbox(spot, x, y, w, d, fit.height);
    at(cx, cz)('shade', soot, 0, 0.001, 0, fit.width, 1, fit.depth);
    if (id === 'counter' && Array.isArray(top))
      top.forEach((type, index) => {
        const px = x + (w * (index + 0.5)) / top.length;
        const item = layout(kit, type, 1, 1, v);
        const ratio = Math.min(
          0.61,
          (0.86 * w) / top.length / item.width,
          0.53 / item.depth,
          0.35 / item.height,
        );
        const draw = at(
          px + item.dx * ratio,
          cz + item.dz * ratio,
          item.sx * ratio,
          item.sy * ratio,
          item.sz * ratio,
          item.angle,
          fit.height + item.dy * ratio,
        );
        prop(draw, type, v);
      });
  }
  if (inside) covilInterior(world,s,cols,at,occupied,visible,hitbox);
  else if (covil) {
    const hull = world.heroes.get('covil-hull');
    if (hull) {
      land.add(hull.clone());
      for (let i=0;i<s.tiles.length;i++) if (s.tiles[i]==='U' || s.tiles[i]==='L') occupied.add(i);
    }
    covilVillage(world,s,cols,at,occupied,visible);
    covilMarsh(s,cols,at,occupied,visible,world.low,kit.shapes);
  } else campaignModels(s, cols, at, occupied, visible);
  const lushSurface = ark || station(s);
  if (station(s)) plant(world, s, cols, at, occupied, visible);
  if (lushSurface && !world.low) kit.shapes.fern ??= fern();
  if (ark) {
    for (const p of SCENE) if (pieceShown(p, s.tiles, cols)) place(...p);
    for (const [id, x, y, v] of DECOR) place(id, x, y, 1, 1, v);
    for (const [x, y] of TOWERS) if (s.tiles[x + y * cols] === 'n') place('tower', x, y, 2, 2);
    for (const [id, x, z, a, b] of LINES) {
      const len = Math.hypot(a - x, b - z);
      for (let i = 0; i <= len; i++) {
        const u = x + ((a - x) * i) / len,
          v = z + ((b - z) * i) / len;
        if (!visible(u, v)) continue;
        const draw = at(u + 0.5, v + 0.5, 1, 1, 1, -Math.atan2(b - z, a - x));
        const h = 1.9 - 0.33 * Math.sin((i / len) * Math.PI);
        draw('box', soot, 0, h, 0, 1.03, 0.024, 0.024);
        if (id === 'lights') draw('glow', i % 2 ? brass : linen, 0, h - 0.087, 0, 0.122, 0.144, 0.122);
        else draw('box', i % 2 ? teal : rust, 0, h - 0.29, 0, 0.519, 0.565, 0.043);
      }
    }
    for (const [x, y, w, d] of PLOTS)
      for (let i = 1; i < w; i += 2)
        for (let j = 1; j < d; j += 2) if (visible(x + i, y + j)) prop(at(x + i + 0.5, y + j + 0.5), 'fern');
  }
  if (s.camp) {
    commons(at, visible, occupied, hitbox, view.spots || [], s.tiles, cols);
    for (const p of camp) {
      if (!propShown(p, s.tiles, cols)) continue;
      const cells = campFootprint(p);
      const xs = cells.map(([dx]) => p.x + dx),
        zs = cells.map(([, dz]) => p.y + dz);
      const x = Math.min(...xs),
        z = Math.min(...zs);
      const w = Math.max(...xs) - x + 1,
        d = Math.max(...zs) - z + 1;
      for (const [dx, dz] of cells) occupied.add((p.y + dz) * cols + p.x + dx);
      if (!cells.some(([dx, dz]) => visible(p.x + dx, p.y + dz))) continue;

      const spec = ARK_SPOTS.find(
        (item) => item.at?.[0] === p.x && item.at[1] === p.y && item.kind === p.kind,
      );
      const spot = spec && view.spots.find((item) => item.id === 'a:' + spec.key);
      if (p.kind === 'bus' && ark) {
        yardVehicle(at(x + w / 2, z + d / 2, w, 1.87, Math.min(2.24, w * 0.35)), true, p.variant);
        hitbox(spot, x, z, w, d, 1.92);
        continue;
      }
      if (p.kind === 'hulk') {
        wreck(at(x + w / 2, z + d / 2));
        hitbox(spot, x, z, w, d, 2.46);
        continue;
      }
      if (p.kind === 'stack') {
        salvage(at(x + w / 2, z + d / 2, w, 4, d), p.variant);
        hitbox(spot, x, z, w, d, 3.24);
        continue;
      }
      const type = spec?.shop === 'agua' ? 'watertower' : p.kind;
      const { draw, fit } = fitted(type, x, z, w, d, p.variant);
      hitbox(spot, x, z, w, d, spec?.act === 'radio' ? fit.sy * 3.46 : fit.height);
      if (spec) {
        if (spec?.shop === 'enfermaria') {
          draw('box', linen, 0, 0.649, 0.447, 0.42, 0.366, 0.057);
          for (const [w, h] of [
            [0.267, 0.067],
            [0.067, 0.267],
          ])
            draw('box', rust, 0, 0.649, 0.483, w, h, 0.018);
        }
        if (spec?.act === 'radio') {
          draw('round', zinc, 0, 2.38, 0, 0.041, 1.976, 0.042);
          for (let i = 0; i < 4; i++)
            draw('box', iron, 0, 2.416 + i * 0.191, 0, 0.731 - i * 0.097, 0.036, 0.042);
          draw('glow', rust, 0, 3.396, 0, 0.096, 0.106, 0.096);
        }
      }
    }
    const clutter = [
      'barrels',
      'crates',
      'planter',
      'kettle',
      'bench',
      'bicycle',
      'woodpile',
      'bedroll',
      'board',
      'bath',
      'rack',
      'lamp',
    ];
    for (const { x, y, kind } of campDetails(s.tiles, cols)) place(clutter[kind], x, y);
    for (const side of [-1, 1])
      for (let row = 0; row < 3; row++)
        for (let j = -5; j <= 5; j++) {
          if (j === 0) continue;
          const a = j * 0.215,
            r = 6 + row * 0.729;
          const x = arena.x + 0.5 + side * r * Math.cos(a),
            z = arena.y + 0.5 + r * 0.734 * Math.sin(a);
          if (visible(x, z)) prop(at(x, z, 1.17, 0.77 + row * 0.37, 0.56, (side * Math.PI) / 2 - a), 'bench');
        }
    if (visible(arena.x, arena.y)) {
      const draw = at(arena.x + 0.5, arena.y + 0.5);
      draw('round', timber, 0, 0.016, 0, 6.52, 0.045, 4.59);
      draw('base', oak, 0, 0.043, 0, 6.9, 1, 4.83);
    }
  }
  for (const { type, x, y, w = 1, h = 1, v = 0, top } of s.details || []) {
    if (inside) continue;
    if (ark && type.startsWith('ark') && occupied.has(y * cols + x)) continue;
    place(type, x, y, w, h, v, top);
  }
  for (let i = 0; i < s.tiles.length; i++) {
    const x = i % cols,
      y = Math.floor(i / cols),
      t = structureTile(s, i, cols);
    if (!visible(x, y) || occupied.has(i) || t === '?' || t === 'Z') continue;
    if (s.env === 'esp_estacao' && s.floor && '#Nx'.includes(t) &&
      stationLevel(at(x+.5,y+.5), t, x, y, s.floors[s.floor].level)) continue;
    const r = seed(x, y, 1),
      v = Math.floor(r * 5);
    if (!covil && s.floors?.[s.floor]?.level >= 0 && !covered.has(i) && '.,;"jasrTt'.includes(t)) {
      const lush = lushSurface && ',;"Tj'.includes(t) && growth(x + 0.5, y + 0.5) > 0.57;
      if (lush && !world.low && r > 0.25) {
        const scale = 0.62 + r * 0.53;
        at(x + 0.2 + seed(x, y, 51) * 0.6, y + 0.2 + seed(x, y, 52) * 0.6, scale, 0.65 * scale, scale, 6 * r)(
          'fern',
          r > 0.78 ? 0x7d913f : 0x48642f,
          0,
          0,
          0,
          1,
          1,
          1,
        );
      }
      if (!lushSurface || lush || seed(x, y, 54) > 0.41) succession(at, s, x, y, cols, t, world.low);
    }
    if (lushSurface && !world.low && !covered.has(i) && '.,;asr'.includes(t) && seed(x,y,352)>.918) {
      // Torn notices, washers and bent strips accumulate in small windrows.
      const scrap=at(x+.5,y+.5,1,1,1,seed(x,y,350)*6);
      for(let j=0;j<4;j++) {
        const q=seed(x,y,340+j);
        scrap('box',q>.77 ? linen : q>.43 ? 0x897864 : rust,j*.153-.23,.019+j*.004,q*.52-.26,.095+q*.087,.012,.074+.162*q,0,q*4,.051);
      }
      if(r>.56) scrap('ring',zinc,.19,.04,.06,.12,.12,.09,1.5);
    }
    if (t === 'T' || t === 't') {
      if (s.camp && Math.hypot((x - arena.x) / 8, (y - arena.y) / 6) < 1) continue;
      const key = (x >> 4) + ',' + (y >> 4);
      if (!forest.has(key)) forest.set(key, { x: (x & ~15) + 8, z: (y & ~15) + 8, trees: [] });
      const args = [
        x + 0.29 + seed(x, y, 44) * 0.42,
        0,
        y + 0.29 + seed(x, y, 45) * 0.42,
        0.8 + r * 0.42,
        0.74 + r * 0.6,
        0.8 + r * 0.42,
        r * 6,
      ];
      forest.get(key).trees.push({ args, v, dead: t === 't' });
      distant.at(...args);
      distant.put('cone', timber, 0, 0.81, 0, 0.29, 1.65, 0.3);
      if (t === 'T')
        distant.put(world.low ? 'stone' : 'foliage', v % 2 ? moss : 0x546431, 0, 1.63, 0, 1.53, 1.84, 1.42);
      else distant.put('cone', timber, 0.176, 0.97, 0, 0.16, 0.84, 0.16, 0, 0, -0.8);
    } else if ('#BvhUXW'.includes(t)) {
      if (covered.has(i)) continue;
      if (t === 'X') {
        // Only exposed strata project above the dark unexcavated floor.
        const exposed =
          (x > 0 && s.tiles[i - 1] !== 'X') ||
          (x + 1 < cols && s.tiles[i + 1] !== 'X') ||
          (y > 0 && s.tiles[i - cols] !== 'X') ||
          (y + 1 < rows && s.tiles[i + cols] !== 'X');
        if (!exposed) continue;
        const ledge = at(x + 0.5, y + 0.5);
        ledge('box', 0x342f32, 0, 0.28, 0, 1, 0.56, 1);
        ledge('stone', v % 2 ? 0x504843 : 0x433d3c, 0, 0.57, 0, 1.26, 0.65 + r * 0.49, 1.26, 0, r);
        ledge('stone', 0x696059, 0.18, 0.76, -0.13, 0.79, 0.32 + r * 0.42, 0.81, r);
        continue;
      }
      const draw = at(x + 0.5, y + 0.5);
      if (ark && t === 'W') {
        const alongZ = s.tiles[i-cols] === 'W' || s.tiles[i+cols] === 'W';
        const alongX = s.tiles[i-1] === 'W' || s.tiles[i+1] === 'W';
        if (!alongZ || alongX) palisade(draw,x,y,world.low);
        if (alongZ) palisade(at(x+.5,y+.5,1,1,1,Math.PI/2),x,y,world.low);
        continue;
      }
      const silver = s.templateId === 'cz_oraculo' && t === '#';
      draw(
        'box',
        silver
          ? 0xb5c9d2
          : t === 'U'
            ? iron
            : t === 'h'
              ? rust
              : t === 'B'
                ? 0x995942
                : t === 'W'
                  ? timber
                  : iron,
        0,
        0.559,
        0,
        0.986,
        1.115,
        0.991,
      );
      draw('box', zinc, 0, 1.124, 0, 1, 0.067, 1);
      if (t === 'U' || silver) {
        draw('box', t === 'U' ? rust : iron, 0, 0.524, 0, 1.087, 0.139, 1.087);
        draw('glow', silver ? 0x97fffa : brass, 0, 0.84, 0, 0.275, 0.081, 1.105);
      }
    } else if (t === 'f') {
      const draw = at(x + 0.5, y + 0.5, 1, 1, 1, s.tiles[i + cols] === 'f' ? Math.PI / 2 : 0);
      draw('box', timber, 0, 0.44, 0, 0.088, 0.88, 0.092);
      for (const h of [0.26, 0.656]) draw('box', iron, 0, h, 0, 1.02, 0.083, 0.045);
    } else if (station(s) && t === 'p') {
      pipeline(at(x + .5, y + .5), s.tiles, i, cols);
    } else if (t === 'c' && ark) {
      const offsets = wreckOffsets(x, y, cols).filter((dx) => !occupied.has(i + dx));
      const length = offsets.length;
      yardVehicle(
        at(x + offsets[0] + length / 2, y + 0.5, length, Math.min(0.98, length * 0.61), 1),
        false,
        v,
      );
    } else if (lushSurface && ',;"'.includes(t)) {
      // Leave breaks between clumps instead of marking every tile centre.
      if (growth(x, y) > 0.43 && r > 0.46)
        verge(
          at(x + 0.12 + seed(x, y, 66) * 0.76, y + 0.12 + seed(x, y, 67) * 0.76, 1, 1, 1, r * 24),
          t,
          r,
          s.env,
        );
    } else if (tileModels[t]) {
      fitted(tileModels[t], x, y, 1, 1, v);
    } else if (
      '.,;"jar'.includes(t) &&
      r > (',;"j'.includes(t) ? (world.low ? 0.67 : 0.32) : world.low ? 0.9 : 0.73) &&
      !covered.has(i)
    ) {
      verge(
        at(x + 0.23 + seed(x, y, 3) * 0.51, y + 0.23 + seed(x, y, 4) * 0.51, 1, 1, 1, r * 24),
        t,
        r,
        s.env,
      );
    }
  }
  for (const chunk of chunks.values()) land.add(chunk.seal());
  world.distant = distant.seal();
  land.add(world.distant);
}

// A 16-cell square projects to at most 11.32 cells either side of centre.
// Leave a further margin for crowns, height, and directional shadows.
export function updateForest(world, detailed, x, z, width, height) {
  if (!world.forest) return;
  world.forest.visible = detailed;
  world.distant.visible = !detailed;
  if (!detailed) return;
  for (const grove of world.groves.values()) {
    const p = world.axes.project(grove.x - x, grove.z - z);
    const near = Math.abs(p.x) < width / 2 + 18 && Math.abs(p.y) < height / 2 + 18;
    if (near && !grove.group) {
      const stand = new Batch(world.kit);
      const put = stand.put.bind(stand);
      for (const { args, v, dead } of grove.trees) {
        stand.at(...args);
        tree(put, v, dead, world.low, world.view.state.sector.env);
        put('shade', soot, 0, 0.01, 0, 1.31, 1, 1.28);
      }
      world.forest.add((grove.group = stand.seal()));
      grove.trees = null;
    }
    if (grove.group) grove.group.visible = near;
  }
}
