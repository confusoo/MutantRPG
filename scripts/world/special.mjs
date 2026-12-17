// The five Special Zone Sectors of the rulebook (Mutante Ano Zero, chapter
// "Setores Especiais da Zona"), each laid out over the whole map as the book
// describes the place: what is seen from afar, where each key location sits,
// and where the floors below are. Texts are our own wording; names of places
// and people follow the book so the GM can run the book's situation as is.
//
// Used by scripts/build-world.mjs through layouts.mjs (SPECIAL_LAYOUTS) and
// dressing.mjs (SPECIAL_DRESSING). The eight names of each place are in
// SPECIAL_NAMES, in the order the layout returns its buildings.

import { tower } from './tower.mjs';

export const SPECIAL_NAMES = {
  esp_estacao: ['Sala de Controle', 'A Chaminé', 'Tanques de purificação', 'Casa dos Poços', 'Casa de força', 'Galpão de filtros', 'Barracões arruinados', 'Tanque 3A'],
  esp_outra_arca: ['Torre do Presidente', 'Portão do holofote', 'Casa de banho quente', 'Pátio das crianças', 'Elevador manual', 'Defumadouro', 'Rampa da garagem', 'Posto das vigias'],
  esp_culto_nova: ['Escotilha do silo', 'Barraco do Ohm', 'Chiqueiro norte', 'Chiqueiro sul', 'Depósito de ração', 'Abrigo de patrulha', 'Antena caída', 'Tampa do silo'],
  esp_helldrivers: ['Estacionamento', 'Oficina', 'Trailer blindado da Ilona', 'Arena de lutas', 'Barracos', 'Poço', 'Portão do PARE', 'Galpão do espólio'],
  esp_castelo: ['Mercado', 'Guarita dos Grandões', 'Cozinha dos Mecânicos', 'Biblioteca da Ylora', 'Cabine do Nikkil', 'Alojamento dos Grandões', 'Escotilha de carga', 'Doca do Brasão de Aço'],
};

// the ground floor of the Torre do Presidente, on the plan of every storey
// (tower.mjs): the hall and the market are open, the rest are rooms
function towerGround(m) {
  const t = tower(m, {
    hall: '=',
    floors: { NW: 'I', N: 'N', NE: 'N', W: '=', C: 'x', E: '=', SW: 'x', S: 'N', SE: 'I' },
    open: ['W', 'E'],
    gates: [['w', 15], ['e', 15]],
    doors: [['NW', 's', 2], ['NW', 'e', 2], ['N', 's', 4], ['NE', 's', 2], ['NE', 'w', 2], ['C', 'n', 4], ['C', 's', 4], ['C', 'w', 4], ['C', 'e', 4],
      ['SW', 'n', 2], ['SW', 'e', 4], ['S', 'n', 4], ['SE', 'n', 2], ['SE', 'w', 4]],
  });
  const { P, look, label, row } = t;
  // NW: the laundry, at the foot of the stairs
  label(1, 6, 'Lavanderia');
  look('sink', 1, 1, 'Tanques de lavar', 'Mulheres esfregam macacões em água cinzenta e cantam uma cantiga de contar andares. Cada andar tem o seu dia de lavar, e ai de quem trocar.');
  P('sink', 2, 1); P('bath', 6, 1); P('bucket', 7, 1); P('bucket', 1, 3);
  for (let i = 1; i <= 7; i++) P(i % 2 ? 'rope' : 'banner', i, 7, i);
  // N: the dining hall, three sittings a day
  label(17, 7, 'Refeitório');
  look('counter', 12, 1, 'Balcão do refeitório', 'Três turnos por dia: as mães primeiro, depois as crianças, os homens por último e de pé. O cheiro de caldo de carne não sai das paredes.');
  P('stove', 14, 1); P('stove', 15, 1); P('kettle', 16, 1); P('pan', 17, 1); P('barrel', 19, 1);
  for (const j of [3, 5]) { row('table', 12, 14, j); row('table', 17, 19, j); }
  for (const [i, j] of [[12, 4], [14, 4], [18, 4], [12, 6], [14, 6], [18, 6]]) P('chair', i, j);
  P('cup', 13, 4); P('plate', 17, 4); P('cup', 19, 6);
  look('poster', 16, 0, 'Cardápio da semana', 'Sete linhas a giz, uma por dia: carne, caldo, carne, carne, caldo, carne, festa. Ninguém lembra a última festa.');
  // NE: the sewing room
  label(25, 6, 'Oficina de costura');
  look('mannequin', 30, 1, 'Manequins da costura', 'Macacões remendados com pano de cortina e lona de caminhão. Cada peça leva bordado o andar de quem vai usar.');
  P('mannequin', 28, 1); P('cabinet', 24, 1);
  for (const i of [25, 28]) { P('table', i, 3); P('chair', i, 4); }
  P('sack', 30, 5); P('sack', 30, 6); P('paper', 28, 6); P('rope', 27, 2);
  // W: the hall inside the west door
  label(2, 14, 'Átrio');
  look('poster', 0, 12, 'Quadro dos turnos', 'Tábuas com nomes a giz: quem caça, quem cozinha, quem gira a roda. Os nomes das mulheres em cima, com estrelas. Os dos homens embaixo, sem nada.', 'board');
  P('sofa', 2, 12); P('sofa', 2, 19); P('planter', 1, 13); P('planter', 1, 18); P('flower', 6, 19); P('lamp', 1, 11); P('lamp', 6, 12);
  look('photo', 11, 13, 'Desenhos das crianças', 'Centenas de desenhos de criança pregados na parede. Em quase todos, um homem alto e pálido, de capuz, com raios de sol saindo da cabeça.');
  // C: the lift
  label(12, 12, 'Elevador');
  look('rope', 14, 14, 'O elevador manual', 'Uma plataforma pendurada em cabos grossos. No porão, homens giram uma roda para subir e descer. A plataforma range a cada andar.');
  P('chain', 17, 17); P('lamp', 12, 19);
  // E: the market inside the back door
  label(25, 14, 'Feira do térreo');
  look('stall', 24, 12, 'Banca de trocas', 'Botões, agulhas, carne seca e fofoca. Quem paga em bala é atendido primeiro, e ninguém pergunta de onde veio a bala.');
  P('stall', 27, 12); P('stall', 24, 18);
  look('stall', 27, 18, 'Banca da carne seca', 'Tiras escuras penduradas num varal. A vendedora sorri e não diz de que bicho é. "Não se preocupe com isso."');
  P('cart', 29, 12); P('sack', 23, 12); P('crate', 30, 19); P('barrel', 23, 19);
  // SW: the guards at the cellar stairs
  label(1, 25, 'Guarda do porão');
  look('locker', 6, 24, 'Guarda da escada', 'Duas guardas com bastões vigiam a escada que desce. Ninguém desce sem ordem da Beca. Lá de baixo sobe um rangido de roda e um cheiro de ferro.');
  P('locker', 1, 24); P('locker', 7, 24); P('table', 7, 26); P('chair', 6, 26); P('helmet', 1, 27); P('bedroll', 1, 30); P('lamp', 7, 30);
  // S: the school
  label(17, 26, 'Escola');
  look('poster', 13, 23, 'Lousa', 'A lição do dia: "O Presidente é a fonte de toda a vida. Nós somos o futuro." Embaixo, contas de somar desenhadas com dedinhos.', 'board');
  P('table', 13, 25); P('books', 19, 24); P('books', 19, 25);
  for (const j of [27, 29]) for (const i of [12, 14, 16, 18]) P('chair', i, j);
  P('rug', 15, 28); P('teddy', 19, 30); P('paper', 17, 25);
  // SE: the infirmary and the births
  label(25, 29, 'Enfermaria');
  look('bed', 28, 24, 'Leitos da maternidade', 'Seis leitos, quatro ocupados. As mães seguram bebês cinzentos e sem pelos, parecidos demais uns com os outros.');
  P('bed', 30, 24); P('bed', 28, 27); P('bed', 30, 27); P('bed', 30, 30);
  P('cabinet', 24, 30); P('bucket', 26, 30); P('lamp', 26, 26); P('teddy', 29, 29);
  // the corridors: bicycles, plants, buckets of water
  P('bicycle', 10, 1); P('planter', 21, 1); P('planter', 22, 30); P('bucket', 9, 30); P('flower', 1, 9);
}

const HOME = ['bed', 'table', 'chair', 'cabinet', 'stove', 'rug', 'lamp', 'clock'];
const WORK = ['toolbox', 'engine', 'tire', 'wrench', 'battery', 'locker', 'lamp', 'barrel'];

// a filled disc of one tile, kept from later terrain passes
function disc(m, cx, cy, r, edge, inside = edge) {
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
    for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > r + 0.5 || !m.inb(x, y)) continue;
      m.put(x, y, d > r - 0.6 ? edge : inside);
      m.reserved.add(y * m.cols + x);
    }
}
// a place on the map that is not a building (a chimney, a silo lid): the
// layout still names it and gives it a written find
const landmark = (m, name, x, y, w, h, clue, at = clue) => {
  m.label(at.x, at.y, name);
  return { name, x, y, w, h, clue };
};
// a broken shell of a city block: walls with gaps, rubble inside
function ruin(m, x, y, w, h, wall = 'B') {
  for (let xx = x; xx < x + w; xx++) for (const yy of [y, y + h - 1]) if (m.chance(0.7)) m.soft(xx, yy, wall); else m.soft(xx, yy, 'r');
  for (let yy = y; yy < y + h; yy++) for (const xx of [x, x + w - 1]) if (m.chance(0.7)) m.soft(xx, yy, wall); else m.soft(xx, yy, 'r');
  m.scatter(x + 1, y + 1, w - 2, h - 2, 'r', 0.35);
}
const secretLabel = (m, x, y, text) => m.labels.push({ x, y, text, secret: true });

export const SPECIAL_LAYOUTS = {
  // ------------------------------------------------------- A Estação Pura
  // "Por um gole d'água": a water plant still running on an island in a
  // misty lake. Beyond the reeds the lake is deep: the island needs a boat.
  esp_estacao(m, names) {
    const env = 'esp_estacao';
    m.fill(0, 0, 192, 144, (x, y) => m.put(x, y, m.noise(x, y, 9) > 0.7 ? 'w' : '~'));
    for (let y = 0; y < 144; y++) {
      const edge = 26 + Math.round((m.noise(0, y, 10) - 0.5) * 14);
      for (let x = 0; x < edge; x++) m.put(x, y, x > edge - 3 ? (m.chance(0.5) ? 'j' : '%') : m.noise(x, y, 5) > 0.62 ? ';' : ',');
    }
    m.scatter(18, 0, 28, 144, 'j', 0.22, (c) => c === '~');
    m.road([[0, 72], [22, 72]], 4, { mark: false, edge: false, ch: '_' });
    // the island, overgrown with weeds
    m.blob(122, 74, 52, 46, (x, y, d) => m.put(x, y, d < 0.07 ? (m.chance(0.5) ? 'j' : '%') : d < 0.14 ? '.' : m.noise(x, y, 4) > 0.64 ? '"' : m.noise(x + 40, y, 5) > 0.55 ? ';' : ','), 0.22, 10);
    // past the reeds along the west shore the lake turns deep: nobody wades
    // to the island, they need a boat (user's call; the book lets them wade)
    const deepFrom = (y) => 47 + Math.round((m.noise(3, y, 14) - 0.5) * 12);
    m.fill(0, 0, 192, 144, (x, y) => { if (x > deepFrom(y) && m.get(x, y) === '~') m.put(x, y, 'w'); });
    // a few rocks break the surface out in the deep (too far apart to hop across)
    m.scatter(50, 0, 142, 144, 'o', 0.012, (c) => c === 'w');
    // the old pier's shallows stay wadeable up to the deep line
    m.fill(20, 66, 60, 12, (x, y) => { if (x <= deepFrom(y) && m.get(x, y) === 'w') m.put(x, y, '~'); });
    for (let x = 20; x < 34; x++) if (x % 5) { m.put(x, 71, 'k'); m.put(x, 72, 'k'); }
    // pipelines run between the old works
    for (const pts of [[[92, 57], [100, 57]], [[110, 53], [110, 70], [128, 76]], [[104, 86], [104, 70]], [[146, 76], [156, 76]], [[150, 58], [150, 70]], [[120, 92], [138, 98]]]) m.path(pts, 1, 'p');
    m.scatter(74, 30, 100, 90, 'r', 0.03, (c) => ',;"'.includes(c));
    const out = [
      m.building({ env, name: names[0], x: 98, y: 40, w: 24, h: 13, wall: 'h', floor: 'x', layout: 'split', door: 's', props: ['console', 'terminal', 'chair', 'console', 'radio', 'table', 'lamp'] }),
    ];
    // the 35 m chimney: the landmark seen across the lake; the nest is at the top
    disc(m, 150, 50, 4, 'C');
    out.push(landmark(m, names[1], 145, 45, 11, 11, { x: 150, y: 57 }, { x: 146, y: 44 }));
    // three great purification tanks
    for (const [cx, cy] of [[88, 94], [104, 100], [120, 94]]) disc(m, cx, cy, 5, 'U');
    out.push(landmark(m, names[2], 82, 88, 44, 18, { x: 104, y: 89 }, { x: 98, y: 86 }));
    out.push(
      m.building({ env, name: names[3], x: 128, y: 70, w: 18, h: 12, wall: '#', floor: 'x', layout: 'hall', door: 'w', props: ['pipe', 'valve', 'pump', 'gauge', 'vent'] }),
      m.building({ env, name: names[4], x: 74, y: 52, w: 16, h: 11, wall: '#', floor: 'x', layout: 'split', door: 'e', props: ['generator', 'gauge', 'battery', 'pipe', 'valve', 'lamp'] }),
      m.building({ env, name: names[5], x: 140, y: 92, w: 22, h: 12, wall: 'h', floor: 'x', layout: 'corridor', span: 4, door: 'n', props: ['pipe', 'valve', 'sink', 'fan', 'vent', 'barrel'] }),
      m.building({ env, name: names[6], x: 98, y: 110, w: 22, h: 10, wall: 'B', floor: 'N', layout: 'grid', door: 'n', props: ['crate', 'table', 'chair', 'locker', 'debris'] }),
      m.building({ env, name: names[7], x: 156, y: 70, w: 14, h: 12, wall: '#', floor: '~', layout: 'hall', door: 'w', windows: false, props: ['valve', 'pipe', 'bucket', 'rope'] }),
    );
    secretLabel(m, 141, 40, 'Ninho do Gavião do Lixo (topo, 35 m)');
    secretLabel(m, 126, 66, 'Poços descem aos reservatórios dos Puros');
    secretLabel(m, 98, 38, 'A primeira expedição está entrincheirada aqui');
    return { out, start: { x: 1, y: 72 }, stairs: { x: out[3].x + 2, y: out[3].y + 2 } };
  },

  // --------------------------------------------------------- A Outra Arca
  // A ruined skyscraper lit like in the Old Age, behind a wall of car wrecks,
  // in a dead city full of Zone ghouls.
  esp_outra_arca(m, names) {
    const env = 'esp_outra_arca';
    m.fill(0, 0, 192, 144, (x, y) => m.put(x, y, m.noise(x, y, 6) > 0.66 ? 'r' : m.noise(x + 9, y, 7) > 0.7 ? 'd' : '.'));
    for (const y of [16, 128]) m.road([[0, y], [191, y]], 6);
    for (const x of [24, 168]) m.road([[x, 0], [x, 143]], 6);
    m.road([[0, 72], [56, 72]], 6, { mark: false });
    // dead blocks of the city all around the walled tower
    for (const [x, y, w, h] of [[2, 22, 16, 18], [2, 84, 16, 20], [32, 0, 22, 12], [60, 0, 26, 12], [96, 0, 30, 12], [134, 0, 28, 12], [174, 22, 16, 22], [174, 60, 16, 26], [174, 96, 16, 26],
      [32, 132, 24, 12], [62, 132, 30, 12], [100, 132, 26, 12], [134, 132, 28, 12], [2, 110, 16, 14], [30, 24, 18, 18], [30, 92, 18, 22], [154, 24, 10, 22], [154, 96, 10, 22]]) ruin(m, x, y, w, h, m.pick(['B', '#']));
    // the wall of wrecks and scrap, one gate to the west
    for (let x = 52; x < 150; x++) for (const y of [30, 118]) m.put(x, y, (x + y) % 3 ? 'c' : 'h');
    for (let y = 30; y < 119; y++) for (const x of [52, 149]) m.put(x, y, (x + y) % 3 ? 'c' : 'h');
    for (let y = 69; y < 76; y++) m.put(52, y, '_');
    m.road([[52, 72], [84, 66]], 4, { mark: false, edge: 'l' });
    m.fill(53, 31, 96, 87, (x, y) => { if (m.get(x, y) !== '_' && m.get(x, y) !== 'l') m.put(x, y, m.noise(x, y, 5) > 0.7 ? ',' : '.'); });
    const out = [
      m.building({ env, name: names[0], x: 84, y: 46, w: 32, h: 32, wall: '#', floor: '=', layout: 'hall', door: 'w', back: 'e', windows: false, props: [] }),
      m.building({ env, name: names[1], x: 56, y: 58, w: 10, h: 8, wall: 'h', floor: 'x', door: 's', props: ['chair', 'lamp', 'radio', 'crate'] }),
      m.building({ env, name: names[2], x: 62, y: 80, w: 16, h: 10, wall: 'B', floor: 'I', door: 'n', props: ['bath', 'sink', 'bucket', 'bath', 'stove'] }),
      m.building({ env, name: names[3], x: 124, y: 34, w: 20, h: 12, wall: 'W', floor: 'N', door: 's', props: ['bed', 'rug', 'teddy', 'bed', 'lamp', 'books'] }),
      m.building({ env, name: names[4], x: 122, y: 56, w: 9, h: 10, wall: 'h', floor: 'x', door: 'e', windows: false, props: ['chain', 'rope', 'gauge'] }),
      m.building({ env, name: names[5], x: 128, y: 90, w: 16, h: 10, wall: 'W', floor: '.', door: 'n', props: ['rope', 'barrel', 'hay', 'rope'] }),
      m.building({ env, name: names[6], x: 92, y: 96, w: 22, h: 10, wall: '#', floor: '_', door: 'n', props: ['engine', 'tire', 'barrel', 'toolbox'] }),
      m.building({ env, name: names[7], x: 60, y: 34, w: 14, h: 8, wall: 'h', floor: 'x', door: 's', props: ['chair', 'lamp', 'crate', 'radio'] }),
    ];
    towerGround(m);
    out[0].clue = { x: 84 + 26, y: 46 + 28 }; // in the infirmary, by the births
    secretLabel(m, 86, 44, '▲ Cobertura do Presidente (25º andar)');
    secretLabel(m, 120, 54, 'Doadores giram o elevador à mão');
    return { out, start: { x: 1, y: 72 }, stairs: { x: out[0].x + 2, y: out[0].y + 2 } };
  },

  // --------------------------------------------------------- O Culto Nova
  // Low scrubland. A round metal plate ten metres across in the ground,
  // Ohm's pigsties, and the missile silo underneath that the cult made a temple.
  esp_culto_nova(m, names) {
    const env = 'esp_culto_nova';
    m.fill(0, 0, 192, 144, (x, y) => { const n = m.noise(x, y, 4) * 0.6 + m.noise(x + 50, y, 2) * 0.4; m.put(x, y, n > 0.74 ? 'z' : n > 0.64 ? '"' : n > 0.5 ? ';' : n < 0.22 ? 'd' : ','); });
    m.scatter(0, 0, 192, 144, 't', 0.01, (c) => ',;'.includes(c));
    m.path([[0, 72], [40, 72], [70, 64], [96, 70]], 3, '.');
    m.path([[96, 70], [140, 50]], 2, '.');
    m.path([[96, 70], [140, 96]], 2, '.');
    // what is left of the old defence facility: a broken double fence, concrete aprons
    for (let x = 50; x < 144; x++) for (const y of [26, 116]) if (m.noise(x, y, 3) > 0.42) m.put(x, y, 'f');
    for (let y = 26; y < 117; y++) for (const x of [50, 143]) if (m.noise(x, y, 3) > 0.42 && Math.abs(y - 72) > 4) m.put(x, y, 'f');
    for (const [x, y, w, h] of [[110, 30, 18, 8], [112, 104, 14, 8], [150, 64, 16, 10]]) m.fill(x, y, w, h, (xx, yy) => m.put(xx, yy, m.chance(0.15) ? 'r' : 'l'));
    for (const [x, y, w, h] of [[114, 31, 8, 6], [154, 66, 9, 7]]) ruin(m, x, y, w, h, '#');
    // the silo lid: a ring of scorched earth where the steam comes out
    disc(m, 96, 70, 10, 's', 's');
    disc(m, 96, 70, 8, 'x', 'x');
    for (let a = 0; a < 16; a++) m.put(Math.round(96 + Math.cos(a / 16 * 6.283) * 8), Math.round(70 + Math.sin(a / 16 * 6.283) * 8), 'm');
    for (const [x, y] of [[96, 62], [96, 78], [88, 70], [104, 70]]) m.put(x, y, 'x');
    const out = [
      m.building({ env, name: names[0], x: 66, y: 52, w: 14, h: 10, wall: 'h', floor: 'x', door: 'w', windows: false, props: ['lamp', 'rope', 'crate'] }),
      m.building({ env, name: names[1], x: 50, y: 60, w: 12, h: 9, wall: 'h', floor: '.', door: 'e', props: ['bed', 'pan', 'bucket', 'table'] }),
      m.building({ env, name: names[2], x: 40, y: 34, w: 26, h: 12, wall: 'W', floor: '%', layout: 'cells', door: 's', windows: false, props: ['hay', 'hay', 'bowl', 'bucket'] }),
      m.building({ env, name: names[3], x: 40, y: 86, w: 26, h: 12, wall: 'W', floor: '%', layout: 'cells', door: 'n', windows: false, props: ['hay', 'hay', 'bowl', 'bucket'] }),
      m.building({ env, name: names[4], x: 28, y: 58, w: 12, h: 9, wall: 'h', floor: 'N', door: 'e', props: ['sack', 'hay', 'barrel', 'crate'] }),
      m.building({ env, name: names[5], x: 134, y: 38, w: 14, h: 9, wall: 'W', floor: 'N', door: 's', props: ['bedroll', 'sack', 'crate', 'candle'] }),
      m.building({ env, name: names[6], x: 136, y: 94, w: 12, h: 10, wall: '#', floor: 'x', door: 'n', props: ['antenna', 'console', 'battery', 'satellite'] }),
      landmark(m, names[7], 86, 60, 21, 21, { x: 96, y: 70 }, { x: 92, y: 58 }),
    ];
    // pig mud spills out of the pens
    for (const [cx, cy] of [[53, 48], [53, 84]]) m.blob(cx, cy, 9, 3, (x, y) => m.soft(x, y, '%'), 0.4, 4);
    secretLabel(m, 66, 50, 'Ohm vigia a escotilha');
    secretLabel(m, 98, 82, 'A tampa desliza: vapor, cantos e os Nova');
    return { out, start: { x: 1, y: 72 }, stairs: { x: out[0].x + 2, y: out[0].y + 2 } };
  },

  // ------------------------------------------------------- Os Helldrivers
  // An old eight-storey parking garage, a cube on the horizon, inside barbed
  // wire with red STOP signs. Shacks, trailers, wrecks and a fighting cage.
  esp_helldrivers(m, names) {
    const env = 'esp_helldrivers';
    m.fill(0, 0, 192, 144, (x, y) => m.put(x, y, m.noise(x, y, 6) > 0.6 ? 'd' : m.noise(x + 30, y, 8) > 0.72 ? 'r' : '.'));
    m.road([[0, 63], [72, 63]], 6, { mark: false });
    m.road([[122, 59], [191, 59]], 6, { mark: false });
    m.wallRing(10, 10, 172, 124, 'f', [['w', 50, 8], ['e', 46, 8]]);
    // the car graveyard: two hundred wrecks
    m.scatter(118, 110, 58, 20, 'c', 0.32, (c) => '.dr'.includes(c));
    m.scatter(14, 112, 34, 18, 'c', 0.22, (c) => '.dr'.includes(c));
    // trailers and shacks
    for (const [x, y] of [[62, 18], [70, 18], [78, 18], [140, 20], [150, 20], [160, 20], [160, 30]]) m.rect(x, y, 5, 2, 'K', true);
    for (const [x, y] of [[34, 44], [42, 44], [50, 44], [34, 50], [46, 50]]) { m.put(x, y, 'D'); m.put(x + 1, y, 'D'); }
    m.put(64, 74, 'F');
    const out = [
      m.building({ env, name: names[0], x: 72, y: 38, w: 50, h: 42, wall: '#', floor: '_', layout: 'grid', door: 'w', back: 'e', props: ['tire', 'barrel', 'engine', 'sign', 'crate', 'lamp'] }),
      m.building({ env, name: names[1], x: 132, y: 38, w: 22, h: 14, wall: 'h', floor: 'x', layout: 'split', door: 'w', props: WORK }),
      m.building({ env, name: names[2], x: 138, y: 92, w: 16, h: 7, wall: 'K', floor: 'N', door: 'n', props: ['bed', 'books', 'table', 'rug', 'lamp'] }),
      m.building({ env, name: names[3], x: 34, y: 88, w: 20, h: 16, wall: 'h', floor: 's', door: 'e', windows: false, props: ['skull', 'chain', 'bone', 'chain'] }),
      m.building({ env, name: names[4], x: 30, y: 24, w: 26, h: 12, wall: 'W', floor: 'N', layout: 'corridor', span: 5, door: 's', props: HOME }),
      m.building({ env, name: names[5], x: 128, y: 62, w: 9, h: 7, wall: 'B', floor: '.', door: 'w', props: ['pump', 'bucket'] }),
      m.building({ env, name: names[6], x: 16, y: 48, w: 10, h: 7, wall: 'h', floor: 'x', door: 's', props: ['chair', 'lamp', 'bottle'] }),
      m.building({ env, name: names[7], x: 86, y: 96, w: 24, h: 12, wall: 'h', floor: 'x', door: 'n', props: ['crate', 'sack', 'barrel', 'crate', 'locker', 'toolbox'] }),
    ];
    // parking bays painted on every level, wrecks left in some of them
    for (let y = 41; y < 78; y += 6) for (let x = 75; x < 120; x++) if (m.get(x, y) === '_' && x % 4) m.put(x, y, '-');
    for (const [x, y] of [[76, 43], [84, 49], [100, 43], [112, 61], [78, 67], [104, 73], [116, 49]]) if (m.get(x, y) === '_') { m.put(x, y, 'c'); m.put(x + 1, y, 'c'); }
    secretLabel(m, 74, 36, 'Grude no último andar (8º)');
    secretLabel(m, 136, 90, 'Ilona lê aqui; guarda os artefatos');
    return { out, start: { x: 1, y: 63 }, stairs: { x: out[0].x + 2, y: out[0].y + 2 } };
  },

  // ---------------------------------------------------- Castelo da Ferrugem
  // A passenger ship run aground in a dark bay, rust-red, half covered in
  // weed. The fallen stern ramp is a small harbour; the vehicle deck, a market.
  esp_castelo(m, names) {
    const env = 'esp_castelo';
    m.fill(0, 0, 192, 144, (x, y) => m.put(x, y, m.noise(x, y, 8) > 0.22 ? 'w' : '~'));
    for (let y = 0; y < 144; y++) {
      const edge = 36 + Math.round((m.noise(0, y, 11) - 0.5) * 16);
      for (let x = 0; x < edge; x++) m.put(x, y, x > edge - 4 ? (m.chance(0.4) ? 'j' : '%') : m.noise(x, y, 5) > 0.6 ? 'r' : m.noise(x + 20, y, 6) > 0.55 ? ',' : '.');
    }
    // a sandbank and a plank walk out to the stern
    m.fill(30, 66, 30, 13, (x, y) => { if (m.get(x, y) === 'w') m.put(x, y, '~'); });
    for (let x = 34; x < 58; x++) { m.put(x, 71, 'k'); m.put(x, 72, 'k'); }
    // the hull: stern to the west, the bow a point to the east
    const half = (x) => (x < 150 ? 26 : Math.round((26 * (178 - x)) / 28));
    for (let x = 58; x <= 178; x++) {
      const hh = half(x);
      for (let y = 72 - hh; y <= 72 + hh; y++) {
        const edge = x === 58 || x === 178 || Math.abs(y - 72) >= hh - 0.5;
        // a steel rim round a deck of old planks
        m.put(x, y, edge ? 'U' : Math.abs(y - 72) >= hh - 3 || x < 62 || x > 174 - (26 - hh) ? 'x' : (y % 4 ? 'N' : 'k'));
        m.reserved.add(y * m.cols + x);
      }
    }
    // the two funnels of the old liner, seen from far across the water
    disc(m, 120, 72, 3, 'C'); disc(m, 138, 72, 3, 'C');
    // the fallen stern ramp: a harbour of still water inside the vehicle deck
    for (let y = 66; y <= 78; y++) for (let x = 58; x < 72; x++) { m.put(x, y, y === 66 || y === 78 ? 'k' : '~'); }
    for (let x = 58; x < 72; x++) { m.put(x, 71, 'k'); m.put(x, 72, 'k'); }
    // rust running down to the waterline
    for (let x = 58; x <= 178; x++) for (const s of [-1, 1]) { const y = 72 + s * (half(x) + 1); if (m.inb(x, y) && m.chance(0.25)) m.put(x, y, 'P'); }
    const out = [
      m.building({ env, name: names[0], x: 74, y: 58, w: 34, h: 28, wall: 'h', floor: 'x', door: 'w', props: ['crate', 'sack', 'table', 'barrel', 'lamp', 'crate', 'bottle', 'net'] }),
      m.building({ env, name: names[1], x: 60, y: 50, w: 12, h: 8, wall: 'h', floor: 'x', door: 's', props: ['chair', 'locker', 'crate', 'lamp'] }),
      m.building({ env, name: names[2], x: 112, y: 52, w: 16, h: 10, wall: 'h', floor: 'N', door: 's', props: ['stove', 'pan', 'kettle', 'table', 'plate', 'barrel'] }),
      m.building({ env, name: names[3], x: 112, y: 82, w: 16, h: 10, wall: 'h', floor: 'N', door: 'n', props: ['books', 'books', 'table', 'chair', 'lamp', 'journal'] }),
      m.building({ env, name: names[4], x: 132, y: 56, w: 12, h: 9, wall: 'h', floor: 'N', door: 's', props: ['table', 'chair', 'archive', 'lamp', 'bed'] }),
      m.building({ env, name: names[5], x: 132, y: 80, w: 14, h: 9, wall: 'h', floor: 'N', door: 'n', props: ['bed', 'bed', 'bottle', 'table'] }),
      m.building({ env, name: names[6], x: 150, y: 66, w: 10, h: 12, wall: 'h', floor: 'x', door: 'w', props: ['ladder', 'chain', 'crate', 'lamp'] }),
      m.building({ env, name: names[7], x: 12, y: 92, w: 18, h: 10, wall: 'W', floor: 'k', door: 'n', props: ['net', 'rope', 'toolbox', 'barrel'] }),
    ];
    secretLabel(m, 64, 64, 'Grade de sucata: sobe e desce no guincho');
    secretLabel(m, 150, 62, 'Abaixo: labirinto e armadilhas de lanças');
    return { out, start: { x: 1, y: 72 }, stairs: { x: out[6].x + 2, y: out[6].y + 2 } };
  },
};

// ------------------------------------------------------------ the dressing
// Interactive objects and ground storytelling, after the layout (see the
// helpers in dressing.mjs: put, spot, tag, patch, rot, scorch, trail, camp,
// wrecks, sandbags). Look texts are what a player sees when examining.
export const SPECIAL_DRESSING = {
  esp_estacao(D, m) {
    // the Ark's second group arrives here: the first group's cold camp on the shore
    D.camp(8, 58, ['sack', 'bottle']);
    D.spot('paper', 12, 64, 'Marcas da primeira expedição', 'Riscos de faca numa tábua: seis traços, um desenho de chaminé e uma seta para a água. Alguém da Arca passou por aqui, e não voltou por este caminho.', 'board', { v: 1 });
    D.spot('sign', 18, 76, 'Placa da estação', 'Uma placa de lata meio afundada no barro: ESTAÇÃO DE TRATAMENTO — ÁGUA POTÁVEL PARA A REGIÃO. Alguém riscou "PARA A REGIÃO" e pintou por cima: "NOSSA".', null, { v: 2 });
    D.spot('net', 26, 80, 'Papel indicador', 'Tiras de papel colorido presas num barbante, secando ao vento. Cada uma tem uma data e uma cor anotada a lápis. Alguém mede esta água todos os dias.', 'egg', { v: 1 });
    D.spot('ladder', 145, 55, 'Escada da chaminé', 'Degraus de ferro presos ao concreto, subindo trinta e cinco metros até um amontoado de galhos e sucata lá em cima. Faltam alguns. Algo grande grita lá de cima de vez em quando.', null, { v: 1 });
    for (const [x, y] of [[148, 58], [153, 57], [151, 60]]) D.put('bone', x, y, { r: 2 });
    D.put('debris', 152, 59, { r: 2, v: 2 });
    // the barricade of the first expedition around the control room
    D.trail([[97, 54], [123, 54]], ['debris', 'barrel', 'crate'], 3);
    D.spot('helmet', 112, 56, 'Cartuchos e sangue seco', 'Cápsulas vazias no chão diante da porta barricada e marcas de algo arrastado para a água. Por trás das tábuas, alguém prende a respiração.', null, { v: 8 });
    D.spot('gauge', 132, 82, 'Painel da Casa dos Poços', 'Ponteiros ainda tremem. Uma lâmpada verde pisca devagar: as bombas lá embaixo continuam trabalhando, como trabalharam por gerações.', null, { v: 1 });
    D.spot('rope', 168, 84, 'Varal de macacões', 'Macacões de plástico transparente pendurados para secar, cada um com um nome bordado. Ao lado, máscaras de proteção alinhadas como rostos.', 'egg', { v: 2 });
    D.spot('stone', 92, 108, 'Pedra das oferendas', 'Ossos de animais limpos e arrumados em círculo à beira de um poço tampado. Das frestas sobe um cheiro de lodo e, às vezes, um som molhado e enorme.', 'grave', { v: 3 });
    D.rot(170, 108, 3, 2, true);
    D.trail([[76, 70], [96, 80]], ['pipe', 'valve', 'debris'], 4);
    for (const [x, y] of [[80, 40], [128, 46], [160, 104], [86, 116]]) D.put('reeds', x, y, { r: 3, water: true });
    // life on the island: the Pure keep it tidy, the weeds keep coming back
    D.trail([[84, 66], [96, 64], [112, 66], [126, 64]], ['bucket', 'barrel', 'valve'], 6);
    D.trail([[132, 60], [140, 64], [146, 70]], ['pipe', 'debris'], 4);
    for (const [x, y] of [[90, 40], [118, 34], [166, 62], [170, 96], [134, 112], [84, 112], [78, 80], [160, 84]]) D.put(m.pick(['debris', 'barrel', 'crate', 'tire']), x, y, { r: 3 });
    for (const [x, y] of [[30, 30], [36, 104], [44, 60], [52, 120], [40, 20], [60, 96]]) D.put('reeds', x, y, { r: 4, water: true });
    D.camp(4, 96, ['bottle']);
    D.spot('boat', 34, 84, 'Bote furado', 'Um bote de plástico com um rombo no fundo, amarrado a uma estaca. Dentro, um remo e uma marca de mão em sangue seco.', null, { v: 8, r: 3, water: true });
  },

  esp_outra_arca(D, m) {
    // outside the wall: the dead of the long war with the ghouls
    for (const [x, y] of [[40, 66], [44, 80], [36, 58], [46, 90], [34, 76]]) D.put('skeleton', x, y, { r: 3, v: (x + y) % 3 });
    D.spot('lamp', 50, 64, 'O holofote', 'Um holofote enorme sobre o muro de carros, varrendo a Zona devagar. Quando a luz para em você, alguém lá em cima também para.', null, { v: 1, r: 3 });
    D.spot('sign', 46, 72, 'Aviso no portão', 'Pintado em letras grandes num capô: PARE. FALE ALTO. MÃOS VAZIAS. Embaixo, menor e mais novo: "Bem-vindos, outros".', null, { v: 2 });
    // inside: children everywhere, laundry, the smoke of the smokehouse
    D.spot('swing', 132, 50, 'Balanço das crianças', 'Um pneu pendurado numa viga. Há marcas de pés pequenos por toda parte; ninguém do Povo vê tantas crianças juntas desde que era uma delas.', 'egg', { v: 1 });
    for (const [x, y] of [[126, 52], [138, 54], [120, 48]]) D.put('teddy', x, y, { r: 2, v: x % 3 });
    D.spot('sign', 80, 60, 'Mural do Presidente', 'Um retrato pintado de um homem pálido de capuz, com raios de sol saindo da cabeça. Embaixo: "A FONTE DE TODA A VIDA". Flores secas aos pés do mural.', 'board', { v: 3 });
    D.spot('radio', 72, 70, 'Alto-falante da torre', 'Uma voz de mulher lê os turnos do dia: quem caça, quem cozinha, quem empurra a roda. Os nomes dos homens vêm sempre por último.', 'radio', { v: 1 });
    D.trail([[56, 100], [86, 100]], ['rope', 'banner', 'rope'], 5, { v: 2 });
    D.spot('pan', 136, 104, 'Carne seca', 'Tiras de carne escura penduradas na fumaça. Ninguém diz de que bicho é. Quem pergunta ouve sempre a mesma resposta: "Não se preocupe com isso."', null, { v: 2 });
    D.sandbags(66, 46, 8, 'h', 3); D.sandbags(140, 70, 8, 'v', 3);
    D.scorch(62, 112, 4, 3);
    // inside the wall: gardens, laundry, tents of the guards, toys
    m.fill(98, 34, 22, 8, (x, y) => { if ('.,'.includes(m.get(x, y)) && y % 2) m.put(x, y, ';'); });
    for (const [x, y] of [[100, 36], [110, 38], [116, 36]]) D.put('scarecrow', x, y, { r: 2, v: x % 3 });
    for (let x = 60; x < 80; x += 6) { D.put('rope', x, 52, { r: 1 }); D.put('banner', x + 2, 52, { r: 1, v: x % 5 }); }
    for (const [x, y] of [[66, 106], [74, 108], [82, 106]]) { if (D.cellOk(x, y) && D.cellOk(x + 1, y)) { m.put(x, y, 'D'); m.put(x + 1, y, 'D'); } D.put('bedroll', x, y + 2, { r: 1 }); }
    for (const [x, y] of [[90, 86], [120, 86], [80, 44], [140, 60], [64, 96], [118, 110]]) D.put(m.pick(['firebarrel', 'barrel', 'crate', 'bucket']), x, y, { r: 3 });
    for (const [x, y] of [[54, 40], [54, 100], [146, 40], [146, 100], [100, 32], [100, 116]]) D.put('lamp', x, y, { r: 2, v: 1 });
    for (const [x, y] of [[20, 50], [40, 120], [160, 60], [180, 100], [10, 100], [120, 20], [60, 124]]) D.put('skeleton', x, y, { r: 4, v: (x + y) % 3 });
    D.wrecks([['car', 30, 62, 8], ['car', 14, 80, 9], ['car', 160, 124, 7], ['truck', 176, 20, 8]]);
  },

  esp_culto_nova(D, m) {
    for (const [x, y] of [[88, 64], [104, 64], [88, 76], [104, 76], [96, 60]]) D.put('vent', x, y, { r: 1, v: 1 });
    D.spot('vent', 100, 73, 'A grande chapa', 'Uma chapa de metal redonda, de dez metros, rente ao chão e morna. Às vezes ela treme. O capim em volta está chamuscado, como se respirasse fogo de baixo.', null, { v: 1, r: 2 });
    D.spot('bucket', 66, 50, 'Balde do Ohm', 'Um balde de lavagem com o nome de cada porco riscado na alça. Trinta nomes. Ao lado, um banquinho baixo e uma pele de cobra trocada, inteira.', 'egg', { v: 1 });
    D.spot('candle', 112, 56, 'Velas no capim', 'Tocos de vela derretidos em linha reta, da chapa até o mato. Alguém dança aqui em transe, à noite, e volta pela mesma linha.', null, { v: 2 });
    D.spot('radio', 140, 100, 'Rádio da antena caída', 'Um velho painel militar que ainda chia quando o vento bate no mastro. Às vezes, entre os chiados, uma voz lê números.', 'radio', { v: 1, inside: true });
    D.spot('sign', 132, 48, 'Escrita na parede', 'Riscado em carvão: "A LUZ SAGRADA LIMPARÁ O MUNDO. A CRIANÇA QUE BRILHA ANUNCIA O FIM." Alguém escreveu "NÃO" em letras pequenas, e depois tentou apagar.', 'board', { v: 2 });
    D.spot('teddy', 160, 124, 'Embrulho no mato', 'Um embrulho de pano amarrado com cuidado, deixado numa pedra longe de tudo. Está vazio. As flores em volta foram colocadas por mão de alguém.', 'grave', { v: 2 });
    for (const [x, y] of [[44, 50], [60, 52], [46, 82], [62, 80]]) D.put('bucket', x, y, { r: 2 });
    D.trail([[30, 72], [48, 72]], ['sack', 'hay'], 6);
    // a ring of candles and robes on stakes round the lid, the cult's dance floor
    for (let a = 0; a < 12; a++) D.put(a % 2 ? 'candle' : 'mannequin', Math.round(96 + Math.cos(a / 12 * 6.283) * 12), Math.round(70 + Math.sin(a / 12 * 6.283) * 12), { r: 1, v: 2 });
    // Ohm grows grub behind his shack
    m.fill(46, 70, 14, 5, (x, y) => { if (',;"d'.includes(m.get(x, y))) m.put(x, y, y % 2 ? ';' : 'u'); });
    D.put('planter', 48, 71, { r: 1 }); D.put('planter', 54, 72, { r: 1 }); D.put('scarecrow', 58, 71, { r: 2, v: 1 });
    for (const [x, y] of [[36, 30], [70, 40], [70, 100], [36, 104], [22, 50], [22, 92]]) D.put(m.pick(['hay', 'sack', 'bucket', 'sack']), x, y, { r: 3 });
    for (const [x, y] of [[120, 30], [160, 50], [170, 90], [120, 120], [80, 120], [20, 20], [176, 130], [10, 130]]) D.put(m.pick(['stone', 'stump', 'bone', 'skull']), x, y, { r: 4 });
    D.trail([[106, 66], [134, 48]], ['candle'], 4, { v: 1 });
    for (const [x, y] of [[50, 40], [143, 50], [80, 26], [120, 116]]) D.spot('sign', x, y + 1, 'Placa militar', 'Uma placa de aço caída: ÁREA DE SEGURANÇA — ACESSO SOMENTE COM AUTORIZAÇÃO. Alguém desenhou por cima uma estrela de oito pontas.', null, { v: 4, r: 3 });
    D.trail([[106, 74], [136, 94]], ['candle'], 4, { v: 1 });
  },

  esp_helldrivers(D, m) {
    for (const [x, y] of [[9, 40], [9, 70], [60, 9], [120, 9], [182, 40], [182, 70], [60, 134], [120, 134]]) D.put('sign', x, y, { r: 2, v: 5 });
    D.spot('sign', 8, 58, 'PARE', 'Uma placa vermelha de PARE pregada no arame, cheia de furos de bala. Embaixo dela, os restos do último que não parou.', null, { v: 5 });
    for (const [x, y] of [[6, 52], [6, 66], [4, 60]]) D.put('skeleton', x, y, { r: 2, v: 2 });
    D.spot('radio', 70, 72, 'Fogueira dos motores', 'Um rádio de carro ligado a uma bateria, tocando chiado alto. Em volta do fogo, cadeiras de carro, garrafas de birita e um haltere feito de rodas.', 'radio', { v: 1 });
    D.spot('chair', 58, 94, 'Arquibancada da arena', 'Bancos de carro em volta de uma jaula de metal. O chão de dentro está escuro. Uma lousa marca vitórias, e um nome se repete muito mais que os outros: ILONA.', 'board', { v: 1 });
    D.spot('bike', 132, 100, 'A moto da Ilona', 'Uma moto preta coberta de pinos e parafusos, a única que ninguém ousa encostar. No guidão, um mapa de estradas meio queimado.', 'egg', { v: 0 });
    D.spot('chain', 112, 84, 'Correntes nas vigas', 'Correntes presas às colunas do estacionamento, cada uma com um cadeado e um nome escrito a giz. Alguns nomes são da sua Arca.', null, { v: 1 });
    D.trail([[124, 46], [124, 80]], ['tire', 'engine', 'debris'], 5);
    D.put('firebarrel', 58, 70, { v: 0, r: 2 });
    // the camp: tents, a weights pit, trophies on poles, wrecks turned into homes
    for (const [x, y] of [[40, 56], [44, 60], [36, 64]]) D.put(m.pick(['tire', 'engine', 'barrel']), x, y, { r: 2 });
    D.spot('tire', 62, 82, 'Halteres de roda', 'Rodas de caminhão soldadas num cano grosso. Alguém levanta isto todo dia, gritando.', null, { v: 1, r: 2 });
    for (const [x, y] of [[60, 30], [120, 30], [150, 70], [70, 120], [30, 80], [160, 120]]) D.put(m.pick(['skull', 'flag', 'banner']), x, y, { r: 3, v: 2 });
    for (const [x, y] of [[96, 34], [128, 82], [66, 100], [40, 40], [150, 60], [110, 90]]) D.put(m.pick(['barrel', 'firebarrel', 'crate', 'tire']), x, y, { r: 3 });
    D.wrecks([['car', 140, 28, 8], ['car', 146, 80, 7], ['bus', 24, 110, 9], ['truck', 160, 96, 8]]);
    for (let x = 36; x < 54; x += 4) D.put('chair', x, 86, { r: 1, v: 3 });
  },

  esp_castelo(D, m) {
    D.spot('sign', 40, 70, 'Regras do Castelo', 'Uma chapa rebitada na ponta do cais: ARMAS FICAM NA PORTA. TODO MUNDO PAGA A TAXA. TODA TROCA É LIVRE. QUEM BRIGA, NUNCA MAIS VOLTA.', 'board', { v: 1 });
    for (const [x, y] of [[42, 68], [46, 76], [52, 66], [54, 77]]) D.put('boat', x, y, { r: 2, water: true, v: x % 4 });
    D.spot('net', 18, 62, 'Redes dos Mecânicos', 'Redes de pesca finíssimas secando em armações baixas, feitas para mãos pequenas. São as melhores redes que você já viu.', null, { v: 1 });
    for (const [x, y] of [[14, 58], [22, 58], [14, 66]]) D.put('net', x, y, { r: 2 });
    D.spot('boat', 28, 106, 'O Brasão de Aço', 'Um barco a vapor pequeno, remendado com placas de cores diferentes. A caldeira está fria. Alguém deixou um bilhete na roda do leme: "Peças. Konior saberia."', null, { v: 2, r: 3, water: true });
    D.spot('chain', 62, 72, 'A grade de sucata', 'Uma grade enorme de ferro velho erguida por um guincho manual. Lá em cima, figuras do tamanho de crianças vigiam quem entra.', null, { v: 1, r: 3 });
    D.spot('stall', 84, 66, 'Banca de troca', 'Peixe seco, canoas de couro, parafusos separados por tamanho. Um Mecânico de tapa-olho anota cada troca num caderno.', null, { v: 1, r: 2, inside: true });
    D.spot('crack', 168, 72, 'Rachadura no casco', 'O aço aqui virou pó vermelho entre os dedos. Pela fresta se ouve a água batendo por dentro do navio.', 'egg', { v: 1, r: 3 });
    D.trail([[76, 50], [146, 50]], ['rope', 'chain', 'barrel'], 8);
    D.trail([[76, 94], [146, 94]], ['net', 'rope', 'crate'], 8);
    // lifeboats on davits along both rails, the market's stalls, the shore huts
    for (let x = 80; x < 160; x += 14) { D.put('boat', x, 48, { r: 1, inside: true, v: 2 }); D.put('boat', x + 6, 95, { r: 1, inside: true, v: 3 }); }
    for (const [x, y] of [[80, 62], [90, 70], [100, 78], [80, 80], [96, 62]]) D.put(m.pick(['crate', 'sack', 'barrel', 'net']), x, y, { r: 2, inside: true });
    for (const [x, y] of [[10, 30], [18, 40], [8, 110], [20, 128], [26, 20]]) D.put(m.pick(['net', 'barrel', 'crate', 'rope', 'boat']), x, y, { r: 3 });
    D.camp(6, 46, ['net', 'bottle']);
    for (const [x, y] of [[90, 30], [150, 30], [120, 116], [170, 110], [60, 120]]) D.put('reeds', x, y, { r: 4, water: true });
  },
};

// ------------------------------------------- Centro de Comando Delta (Éden)
// The end of the Éden trail (book ch. "Projeto Éden"): a steel gate in a
// cliff face, with a card reader and a camera, a sentry booth, an old road of
// wrecks. Everything else is underground (special-floors.mjs).
SPECIAL_NAMES.esp_delta = ['Portão do Éden', 'Guarita', 'Garagem de fora', 'Torre de rádio', 'Casa de bombas', 'Acampamento de catadores', 'Posto de controle', 'Respiros do abrigo'];
SPECIAL_LAYOUTS.esp_delta = function (m, names) {
  const env = 'esp_delta';
  // the cliff: bedrock across the north, ragged, with scree at its foot
  const cliff = (x) => 26 + Math.round(m.noise(x, 0, 9) * 10);
  m.fill(0, 0, 192, 144, (x, y) => {
    const c = cliff(x);
    if (y < c) return m.put(x, y, 'X');
    if (y < c + 3) return m.put(x, y, m.chance(0.5) ? 'r' : 's');
    const n = m.noise(x, y, 5);
    m.put(x, y, n > 0.72 ? 'T' : n > 0.6 ? '"' : n > 0.45 ? ';' : n < 0.2 ? 'd' : ',');
  });
  // the apron in front of the gate, cut square into the rock
  m.fill(82, 22, 29, 22, (x, y) => m.put(x, y, y < 30 ? (x < 84 || x > 108 ? 'X' : '#') : 'x'));
  for (let x = 90; x <= 102; x++) m.put(x, 30, 'm');
  for (let x = 84; x <= 108; x++) if (m.get(x, 29) !== '#') m.put(x, 29, '#');
  m.road([[96, 143], [96, 110], [92, 80], [96, 44]], 6, { mark: false });
  m.path([[96, 96], [140, 108]], 2, '.');
  m.path([[92, 70], [66, 62]], 2, '.');
  m.path([[100, 52], [134, 56]], 2, '.');
  for (const [x, y] of [[150, 44], [160, 40], [168, 48]]) m.fill(x - 3, y - 3, 7, 7, (xx, yy) => m.put(xx, yy, Math.hypot(xx - x, yy - y) < 3 ? 'x' : m.get(xx, yy)));
  const out = [
    landmark(m, names[0], 84, 22, 25, 14, { x: 96, y: 34 }, { x: 92, y: 32 }),
    m.building({ env, name: names[1], x: 104, y: 38, w: 9, h: 7, wall: '#', floor: 'x', door: 'w', props: ['console', 'chair', 'lamp'] }),
    m.building({ env, name: names[2], x: 54, y: 54, w: 16, h: 11, wall: '#', floor: '_', door: 'e', windows: false, props: ['tire', 'engine', 'toolbox', 'barrel'] }),
    m.building({ env, name: names[3], x: 134, y: 50, w: 10, h: 10, wall: '#', floor: 'x', door: 'w', props: ['antenna', 'console', 'battery'] }),
    m.building({ env, name: names[4], x: 40, y: 92, w: 12, h: 9, wall: 'B', floor: 'x', door: 'e', props: ['pump', 'pipe', 'valve'] }),
    m.building({ env, name: names[5], x: 136, y: 102, w: 14, h: 10, wall: 'W', floor: 'N', door: 'w', props: ['bedroll', 'firebarrel', 'sack', 'pan'] }),
    m.building({ env, name: names[6], x: 104, y: 112, w: 12, h: 8, wall: '#', floor: 'x', door: 'w', props: ['sign', 'barrel', 'crate'] }),
    landmark(m, names[7], 146, 36, 26, 16, { x: 158, y: 44 }, { x: 152, y: 37 }),
  ];
  secretLabel(m, 88, 34, 'O cartão abre o portão; a câmera vigia');
  secretLabel(m, 150, 50, 'Os respiros sopram ar quente de muito fundo');
  return { out, start: { x: 96, y: 142 }, stairs: { x: 96, y: 33 } };
};

SPECIAL_DRESSING.esp_delta = function (D, m) {
  D.spot('terminal', 88, 31, 'Leitor de cartão', 'Uma caixa de aço fosco na rocha, ao lado do portão, com uma fenda estreita e uma luzinha vermelha que ainda acende. Sobre ela, gravado no metal: uma árvore estilizada.', null, { v: 1 });
  D.spot('scope', 104, 31, 'A câmera', 'Uma lente presa na rocha, acima do portão. Quando alguém se aproxima, ela gira devagar, com um zumbido, e acompanha.', null, { v: 1 });
  D.spot('plaque', 96, 33, 'Placa do portão', 'Letras em relevo, meio cobertas de musgo: CENTRO DE COMANDO DELTA. Embaixo, menor: ACESSO SOMENTE COM CREDENCIAL.', 'board', { v: 1 });
  D.spot('skeleton', 110, 47, 'O último vigia', 'Um esqueleto de farda dentro da guarita, cabeça sobre o painel. No crachá, o mesmo desenho de árvore. Não morreu de ferimento.', null, { v: 1, inside: true });
  D.spot('vent', 158, 42, 'Respiro na encosta', 'Uma grade no chão sopra um ar quente e seco que cheira a máquina limpa. Encostando o ouvido, um ronco grave, constante, lá do fundo.', null, { v: 1 });
  D.spot('sign', 96, 108, 'Placa da estrada', 'Uma placa de aço caída: ÁREA DE SEGURANÇA. VEÍCULOS AUTORIZADOS. Alguém riscou por cima, com faca: "NINGUÉM VOLTA".', null, { v: 2 });
  D.spot('firebarrel', 131, 106, 'Fogueira dos catadores', 'Cinzas de semanas. Os catadores acampavam aqui esperando o portão abrir. Em volta, latas abertas e um mapa rasgado da encosta.', null, { v: 1 });
  for (const [x, y] of [[150, 44], [160, 40], [168, 48]]) D.put('vent', x, y, { r: 1, v: 1 });
  D.wrecks([['car', 94, 60, 8], ['truck', 99, 74, 9], ['car', 90, 88, 7], ['bus', 100, 98, 9], ['car', 93, 126, 8]]);
  for (const [x, y] of [[80, 40], [114, 52], [70, 80], [120, 90], [60, 120], [150, 130], [30, 60], [176, 80]]) D.put(m.pick(['skeleton', 'bone', 'skull', 'stone', 'stump']), x, y, { r: 3 });
  D.trail([[96, 40], [96, 50]], ['debris', 'bone'], 4);
};
