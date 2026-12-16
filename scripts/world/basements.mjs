// Permanent floors below the surface. Each location has its own: the rooms
// sit under the footprint of the building whose stairs lead down, so the
// architecture above explains them. A tunnel may run to the cellar of a second
// building. Some places go one level deeper.
import { makeMap, reconcile, tidy } from './kit.mjs';
import { DEEP } from './stories.mjs';
import { openUp } from '../../sector-rules.js';

const KINDS = {
  cellar: { floor: 'N', layout: 'grid', props: ['barrel', 'crate', 'bottle', 'sack', 'cabinet', 'lamp'] },
  vault: { floor: 'x', layout: 'hall', props: ['archive', 'crate', 'battery', 'locker', 'lamp'] },
  lab: { floor: 'I', layout: 'corridor', props: ['console', 'terminal', 'sink', 'glass', 'archive', 'gauge'] },
  crypt: { floor: 'I', layout: 'cells', props: ['candle', 'statue', 'skull', 'cross', 'candle', 'bone'] },
  workshop: { floor: 'x', layout: 'split', props: ['generator', 'pipe', 'valve', 'gauge', 'engine', 'toolbox'] },
  archive: { floor: 'N', layout: 'corridor', props: ['archive', 'archive', 'journal', 'clock', 'archive', 'lamp'] },
  bunker: { floor: 'x', layout: 'wings', props: ['bed', 'locker', 'radio', 'crate', 'lamp', 'console'] },
  garage: { floor: '_', layout: 'hall', props: ['engine', 'tire', 'barrel', 'toolbox', 'sign'] },
  flooded: { floor: '~', layout: 'grid', props: ['pump', 'valve', 'pipe', 'net', 'boat'] },
  cave: { floor: '.', layout: 'cave', props: ['stone', 'mushroom', 'bone', 'candle', 'skull'] },
  // the special sectors' own rooms below
  pens: { floor: 'x', layout: 'cells', props: ['chain', 'bucket', 'bedroll', 'chain', 'lamp'] },
  cold: { floor: 'I', layout: 'hall', props: ['chain', 'table', 'bucket', 'lamp', 'chain'] },
  silo: { floor: 'x', layout: 'hall', props: ['console', 'pipe', 'gauge', 'valve', 'lamp', 'ladder'] },
  temple: { floor: 'x', layout: 'wings', props: ['candle', 'books', 'statue', 'candle', 'bedroll', 'console'] },
  hold: { floor: 'x', layout: 'cells', props: ['crate', 'chain', 'pipe', 'lamp', 'rope'] },
};

// env -> levels. under: index of the landmark whose stairs lead down; link: a
// second landmark reached by tunnel; tunnel: how that tunnel looks.
export const BASEMENTS = {
  campo: [{ name: 'Adega e túnel do silo', under: 7, kind: 'cellar', link: 1, linkKind: 'cellar' }],
  cratera: [{ name: 'Laboratório enterrado', under: 2, kind: 'lab' }, { name: 'Fenda sob a cratera', under: 2, kind: 'cave' }],
  deserto: [{ name: 'Garagem soterrada', under: 3, kind: 'garage', link: 1, linkKind: 'vault' }],
  fabricas: [{ name: 'Casa das turbinas', under: 5, kind: 'workshop', link: 0, linkKind: 'workshop' }, { name: 'Arquivo do turno da noite', under: 5, kind: 'archive' }],
  mata_densa: [{ name: 'Galeria da cascata', under: 7, kind: 'cave', link: 2, linkKind: 'cave', tunnel: 'water' }],
  mata_morta: [{ name: 'Ossário', under: 7, kind: 'crypt', link: 6, linkKind: 'crypt' }],
  matagal: [{ name: 'Galeria pluvial', under: 7, kind: 'flooded', link: 5, linkKind: 'cellar', tunnel: 'water' }],
  pantano: [{ name: 'Casa das bombas', under: 1, kind: 'flooded', link: 2, linkKind: 'lab', tunnel: 'water' }],
  povoado: [{ name: 'Cripta e cofre', under: 2, kind: 'crypt', link: 0, linkKind: 'vault' }],
  ruinas_desabando: [{ name: 'Subsolo do estacionamento', under: 1, kind: 'garage' }],
  ruinas_deterioradas: [{ name: 'Plataforma do metrô', under: 7, kind: 'vault', link: 1, linkKind: 'cellar', tunnel: 'rail' }],
  ruinas_encobertas: [{ name: 'Banco de sementes', under: 7, kind: 'lab' }],
  ruinas_intactas: [{ name: 'Ala subterrânea', under: 1, kind: 'lab' }, { name: 'Morgue', under: 1, kind: 'crypt' }],
  // the special sectors, as in the rulebook (scripts/world/special.mjs)
  esp_estacao: [{ name: 'Reservatórios dos Puros', under: 3, kind: 'flooded', link: 0, linkKind: 'bunker', linkName: 'Túnel da Sala de Controle' }, { name: 'Saguão dos poços', under: 3, kind: 'flooded' }],
  esp_outra_arca: [{ name: 'Porão da torre', under: 0, kind: 'pens', link: 6, linkKind: 'garage', linkName: 'Garagem dos ônibus blindados' }, { name: 'Sala fria', under: 0, kind: 'cold' }],
  esp_culto_nova: [{ name: 'Templo subterrâneo', under: 0, kind: 'temple', link: 7, linkKind: 'silo', linkName: 'Poço do míssil' }, { name: 'Sala de lançamento', under: 0, kind: 'lab' }],
  esp_helldrivers: [{ name: 'Subsolo do espólio', under: 0, kind: 'garage', link: 7, linkKind: 'vault', linkName: 'Porão do galpão' }, { name: 'Subsolo dos acorrentados', under: 0, kind: 'pens' }],
  esp_castelo: [{ name: 'Conveses inferiores', under: 6, kind: 'hold', link: 0, linkKind: 'flooded', linkName: 'Porão alagado do mercado', tunnel: 'water' }, { name: 'Vigas submarinas', under: 6, kind: 'flooded' }],
};

const clear = (m, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ('#BvhWUCXSgKeyFDmcQJ'.includes(m.get(x + dx, y + dy)) && (dx || dy)) m.put(x + dx, y + dy, m.get(x, y) === 'L' ? 'x' : m.get(x, y)); };

// carve one room set under a building footprint
function carve(m, env, b, kind, name) {
  const k = KINDS[kind];
  if (k.layout === 'cave') {
    m.blob(b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + 3, b.h / 2 + 2, (x, y, d) => m.put(x, y, d > 0.15 ? (m.noise(x, y, 2) > 0.8 ? 'o' : '.') : 'X'), 0.45, 3);
    m.label(b.x + Math.floor(b.w / 2), b.y + 1, name);
    for (let i = 0; i < 4; i++) m.prop(k.props[i], b.x + 2 + i * 2, b.y + Math.floor(b.h / 2), 1, 1, i);
    return { clue: { x: b.x + Math.floor(b.w / 2), y: b.y + Math.floor(b.h / 2) + 1 } };
  }
  return m.building({ env, name, x: b.x, y: b.y, w: b.w, h: b.h, wall: '#', floor: k.floor, layout: k.layout, door: 'none', windows: false, props: k.props, span: 4 });
}

export function buildBasements(env, cols, rows, ground, si, out, title) {
  const plan = BASEMENTS[env];
  if (!plan) return { floors: [], stairs: [] };
  const floors = [], stairs = [];
  plan.forEach((level, li) => {
    const m = makeMap(cols, rows, 'X', si * 31 + li + 5);
    const b = out[level.under];
    const main = carve(m, env, b, level.kind, level.name);
    const secrets = [];
    // the written find of each room, if this level has one (see stories.mjs)
    const clue = (where, n) => {
      const text = DEEP[env]?.[li]?.[n];
      if (text) secrets.push({ id: `${env}-under-${li}-${n}`, x: where.x, y: where.y, title: 'Achado · ' + level.name, secret: true, text });
    };
    clue(main.clue, 0);
    if (level.link !== undefined) {
      const t = out[level.link];
      const room = carve(m, env, t, level.linkKind, level.linkName || (level.linkKind === 'cave' ? 'Caverna' : 'Porão · ' + t.name));
      clue(room.clue, 1);
      // the tunnel between the two: walls, then a walkway (water or rails along it)
      const a = [b.x + Math.floor(b.w / 2), b.y + Math.floor(b.h / 2)], z = [t.x + Math.floor(t.w / 2), t.y + Math.floor(t.h / 2)];
      const pts = [a, [z[0], a[1]], z];
      m.reserved.clear(); // the tunnel cuts through the walls of the rooms it joins
      m.stroke(pts, 5, (x, y) => { if (m.get(x, y) === 'X') m.put(x, y, '#'); });
      m.stroke(pts, 3, (x, y) => m.put(x, y, level.tunnel === 'water' ? '~' : 'x'));
      if (level.tunnel === 'water') m.stroke(pts, 1, (x, y) => m.put(x, y, 'w'));
      if (level.tunnel === 'water') m.stroke(pts.map(([x, y]) => [x, y + 1]), 1, (x, y) => m.put(x, y, 'k'));
      if (level.tunnel === 'rail') m.stroke(pts, 1, (x, y) => m.put(x, y, 'A'));
      m.label(Math.round((a[0] + z[0]) / 2), a[1] - 2, level.tunnel === 'water' ? 'Canal' : level.tunnel === 'rail' ? 'Túnel dos trilhos' : 'Túnel');
    }
    // stairs: arrival from above at the top-left of the room; the way further down at the bottom-right
    const up = li === 0 ? { x: b.x + 2, y: b.y + 2 } : stairs[li - 1].down;
    m.put(up.x, up.y, 'L'); clear(m, up.x, up.y);
    let down = null;
    if (plan[li + 1]) { down = { x: b.x + b.w - 3, y: b.y + b.h - 3 }; m.put(down.x, down.y, 'L'); clear(m, down.x, down.y); }
    const tiles = openUp(m.cells.join(''), cols, rows, [up]);
    // no props or clues on the stairs squares
    const free = (p) => !(p.x === up.x && p.y === up.y) && !(down && p.x === down.x && p.y === down.y);
    floors.push({ level: -(li + 1), name: level.name, tiles, items: [], labels: m.labels, details: tidy(tiles, cols, reconcile(tiles, cols, m.details.filter(free)), secrets.filter(free)), buildings: [], secrets: secrets.filter(free), revealed: {}, start: up });
    stairs.push({ up, down });
  });
  return { floors, stairs };
}
