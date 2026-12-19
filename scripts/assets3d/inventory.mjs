import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { PROP_INFO } from '../../public/world-art.js';
import { ICONS } from '../../public/tokens.js';
import { VEHICLES } from '../../public/vehicles-data.js';
import { camp } from '../../public/camp.js';
import { SCENE, DECOR } from '../../public/ark-scene.js';
import { rigged, roleOf, landmarks } from '../../public/world3d/registry.js';
import { prop, actor, vehicle } from '../../public/world3d/models.js';
import { TILES, ITEM_KINDS, volumes } from '../../sectors.js';

export function inventory() {
  const props = new Set([
    ...Object.keys(PROP_INFO),
    ...camp.map((p) => p.kind),
    ...[...SCENE, ...DECOR].map((p) => p[0]),
  ]);
  const maps = [],
    tiles = new Set(TILES),
    stats = {},
    buildings = [];
  for (const name of readdirSync('maps').filter((f) => f.endsWith('.json'))) {
    const map = JSON.parse(readFileSync('maps/' + name));
    for (const f of map.floors) {
      const floor = name.slice(0, -5) + '/' + f.level;
      maps.push(floor);
      for (const ch of f.tiles) tiles.add(ch);
      for (const d of f.details || []) {
        props.add(d.type);
        const info = (stats[d.type] ??= { count: 0, maps: new Set(), variants: new Set(), dimensions: new Set() });
        info.count++;
        info.maps.add(floor);
        info.variants.add(d.v ?? 0);
        info.dimensions.add(d.w + 'x' + d.h);
      }
      if (f.level >= 0)
        for (const b of volumes(map, f.level).blobs) {
          if (b.hs.length !== b.w * b.h || [...b.hs].some((h) => h.charCodeAt(0) < 48))
            throw Error(floor + ' volume ' + b.id);
          buildings.push({ floor, id: b.id, w: b.w, h: b.h });
        }
    }
  }
  function check(name, create) {
    let parts = 0;
    const ok = create((shape, color, ...coords) => {
      if (
        color == null ||
        coords.length < 6 ||
        !coords.every(Number.isFinite) ||
        coords.slice(3, 6).some((k) => k <= 0)
      )
        throw Error(name + ' has invalid geometry');
      parts++;
    });
    if (ok === false || !parts) throw Error('Missing geometry for ' + name);
    return parts;
  }
  const assets = [...props].sort().map((id) => {
    const row = stats[id];
    return {
      id,
      category: PROP_INFO[id]?.cat || 'camp',
      solid: PROP_INFO[id]?.solid,
      parts: check(id, (draw) => prop(draw, id)),
      count: row?.count || 0,
      maps: [...(row?.maps || [])],
      variants: [...(row?.variants || [])],
      dimensions: [...(row?.dimensions || [])],
    };
  });
  const units = ICONS.map((t) => ({
    id: t.id,
    category: t.group,
    parts: check(t.id, (draw) => actor(draw, t.id, t.color, 0.3, 0.01)),
    rig: rigged.includes(roleOf(t.id)) ? roleOf(t.id) : null,
  }));
  const vehicles = Object.keys(VEHICLES).map((id) => ({ id, parts: check(id, (draw) => vehicle(draw, id)) }));
  const files = [...rigged, ...landmarks].map((id) => {
    const path = 'public/assets3d/' + id + '.glb',
      bytes = statSync(path).size;
    const glb = readFileSync(path);
    if (glb.toString('ascii', 0, 4) !== 'glTF' || glb.readUInt32LE(8) !== bytes) throw Error(path);
    const doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
    if (!doc.meshes?.length || (rigged.includes(id) && !doc.skins?.[0]?.joints.length)) throw Error(path);
    return { id, path, bytes, joints: doc.skins?.[0]?.joints.length || 0 };
  });
  return { maps, tiles: [...tiles], items: Object.keys(ITEM_KINDS), buildings, assets, units, vehicles, files };
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(inventory(), null, 2));
