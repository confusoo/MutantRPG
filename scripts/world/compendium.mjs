// Compêndio da Zona I: four special places in the spirit of the book's first
// Zone Compendium (a beached submarine full of lizard folk, a silver egg with an
// oracle inside, an evil seed in the Ark's old garden, a too-happy family farm).
// Every name, line and layout here is this table's own; nothing is copied from
// the book. Built offline by scripts/build-compendium.mjs, like layouts.mjs.
//
// Each layout returns:
//   out    the 8 landmarks (building records or {name, clue}) in story order
//   start  where the group arrives
//   below  floors under the surface: [{ name, build(m) -> { up, down?, clue[] } }]
//   anim   animated spots for public/compendium-anim.js: [kind, x, y, w, h, floor]
//   npcs   [x, y, key, floor] (see NPCS in scripts/world/compendium-npcs.mjs)

const SHORE = (m, x0, y0, w, h) => m.fill(x0, y0, w, h, (x, y) => {
  if (m.get(x, y) !== 'w') return;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!'w~'.includes(m.get(x + dx, y + dy) || 'w')) { m.put(x, y, '~'); return; }
});

// the Saurians' submarine: its squares on the island and inside, shared with
// the painting in public/compendium-anim.js (keep the numbers in step)
export const SUB = { x0: 42, x1: 101, cy: 43 };
// half the hull's width at column x for a hull of half width h: a straight
// body, a round bow to the east, a tapered stern to the west (-1: no hull)
export function subHalf(x, h) {
  if (x < SUB.x0 || x > SUB.x1) return -1;
  if (x > 92) return Math.floor(h * Math.sqrt(Math.max(0, 1 - ((x - 92) / 9.6) ** 2)) + 0.35);
  if (x < 54) return Math.round(2 + ((h - 2) * (x - SUB.x0)) / 12);
  return h;
}

// rooms carved one after another into a floor: each a walled box (neighbours
// share a wall), then the doors between them opened
function carve(b, wall, floor, rooms, doors = []) {
  for (const [x, y, w, h] of rooms)
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      const edge = xx === x || yy === y || xx === x + w - 1 || yy === y + h - 1;
      if (!edge) b.put(xx, yy, floor);
      else if (b.get(xx, yy) !== floor) b.put(xx, yy, wall);
    }
  for (const [x, y] of doors) b.put(x, y, floor);
}

export const ARC = [
  // [env, cols, rows, ground, name]
  ['cz_saurios', 120, 88, 'w', 'Ilha da Mãe-Casco'],
  ['cz_oraculo', 112, 84, ',', 'O Ovo de Prata'],
  ['cz_semente', 104, 80, ';', 'A Horta Velha'],
  ['cz_fazenda', 112, 84, ';', 'Fazenda Feliz'],
];

export const LAYOUTS = {
  // ------------------------------------------------------------------
  // Covil dos Sáurios: a coastal island with a rusted submarine beached on
  // it. The lizard folk live in and around the hull; scrap pirates moor
  // their rafts on the north beach.
  cz_saurios(m) {
    const env = 'cz_saurios';
    // the sea, with sand bars and rocks
    m.fill(0, 0, 120, 88, (x, y) => m.put(x, y, m.noise(x, y, 9) > 0.72 ? '~' : 'w'));
    // the mainland coast to the west, with a dead pier
    // (a drowned marsh: black mud, rank grass, reeds and dead trees; no sand)
    const MARSH = (x, y) => { const n = m.noise(x, y, 4), k = m.noise(x + 50, y, 3); return n > 0.64 ? '%' : k > 0.72 ? '~' : k < 0.22 ? '"' : ';'; };
    m.fill(0, 0, 20, 88, (x, y) => { if (x < 13 + Math.round(m.noise(0, y, 6) * 6)) m.put(x, y, MARSH(x, y)); });
    m.scatter(0, 0, 22, 88, 'j', 0.12, (c) => c === ';' || c === '~' || c === '%');
    m.scatter(0, 0, 16, 88, 't', 0.03, (c) => c === ';' || c === '"');
    m.scatter(0, 0, 16, 88, 'o', 0.02, (c) => c === ';');
    // the island
    m.blob(72, 46, 42, 34, (x, y, d) => m.put(x, y, d > 0.12 ? MARSH(x, y) : '~'), 0.3, 7);
    m.blob(104, 26, 10, 9, (x, y, d) => m.put(x, y, d > 0.2 ? 'o' : '%'), 0.45, 3); // the rocky east point
    m.scatter(30, 10, 86, 72, 'j', 0.14, (c) => c === '~');
    m.scatter(34, 14, 80, 64, 'j', 0.05, (c) => c === ';' || c === '%');
    m.scatter(34, 14, 80, 64, 't', 0.018, (c) => c === ';' || c === '"');
    m.scatter(34, 14, 80, 64, 'u', 0.01, (c) => c === '%');
    m.scatter(34, 14, 80, 64, 'o', 0.01, (c) => c === ';');
    // the ford: a line of stepping stones and a sand bar out to the island
    m.stroke([[14, 46], [22, 44], [30, 47], [34, 46]], 4, (x, y) => m.put(x, y, '~'));
    m.stroke([[14, 46], [22, 44], [30, 47], [34, 46]], 2, (x, y) => m.put(x, y, m.noise(x, y, 2) > 0.5 ? 'o' : '.'));
    // a trail across the island from the ford to the village
    m.path([[34, 46], [44, 56], [58, 62], [74, 64], [90, 60]], 2, '.');
    m.path([[58, 62], [60, 30], [64, 20]], 2, '.');

    // the submarine: a long grey hull lying east-west, bow to the east, the sail
    // (conning tower) on its back with the hatch inside, planes and rudder at
    // the stern. The deck is walkable: climb the gangway, walk the hull, go in
    // by the sail. public/compendium-anim.js paints it over these squares.
    const { x0, x1, cy } = SUB;
    for (let x = x0; x <= x1; x++) {
      const h = subHalf(x, 5);
      for (let y = cy - h; y <= cy + h; y++) {
        const rim = x === x0 || x === x1 || Math.abs(y - cy) === h || subHalf(x - 1, 5) < Math.abs(y - cy) || subHalf(x + 1, 5) < Math.abs(y - cy);
        m.put(x, y, rim ? 'U' : 'x'); m.reserved.add(y * 120 + x);
      }
    }
    // the sail, its fairwater planes, and the hatch down
    m.rect(66, 41, 10, 5, 'U', true);
    m.rect(67, 42, 8, 3, 'x', true);
    m.put(70, 45, 'x');
    for (const y of [40, 46]) for (const x of [68, 69]) m.put(x, y, 'U');
    // stern planes, rudder and the propeller half buried in the sand
    for (const y of [38, 39, 47, 48]) for (const x of [44, 45]) { m.put(x, y, 'U'); m.reserved.add(y * 120 + x); }
    for (const [x, y] of [[41, 43], [40, 41], [40, 42], [40, 43], [40, 44], [40, 45]]) { m.put(x, y, 'U'); m.reserved.add(y * 120 + x); }
    // a gangway of planks from the beach up onto the deck, under the sail's door
    for (let y = 48; y < 55; y++) for (const x of [70, 71]) { m.put(x, y, y === 48 ? 'x' : 'k'); m.reserved.add(y * 120 + x); }
    const sub = { name: 'Mãe-Casco', clue: { x: 80, y: 46 } };
    m.label(70, 35, 'Mãe-Casco');
    m.spot('sign', 73, 53, { look: { t: 'Marcas na areia', d: 'Pegadas de três dedos e o rastro largo de uma cauda arrastada vão e voltam da escada de tábuas até o casco.' } });
    m.spot('vent', 90, 43, { look: { t: 'Escotilha de proa', d: 'A escotilha por onde se carregavam os torpedos. Os sáurios a soldaram com lodo e cascas de ovo. Por baixo, alguma coisa faz tic… tic… tic.' } });
    m.spot('valve', 55, 43, { look: { t: 'Escotilha de ré', d: 'Emperrada de ferrugem. Marcas de pé de cabra em volta: os piratas tentaram abrir e só conseguiram entortar a alavanca.' } });
    m.spot('sack', 38, 43, { act: 'egg', look: { t: 'Hélice enterrada', d: 'Entre as pás da hélice, alguém escondeu uma bolsa de lona: dentro, um mapa da costa de um pirata, com cruzes nos naufrágios e uma anotação: "a fita que canta fica no rádio dos lagartos. Vale mais que os ovos".' } });

    // the Saurian village on the south beach
    const hut = (o) => m.building({ env, wall: 'W', floor: 'N', windows: false, ...o });
    const out = [];
    out.push(m.building({ env, name: 'Mirante da Costa', x: 2, y: 20, w: 10, h: 8, wall: 'B', floor: 'N', layout: 'hall', door: 's', props: ['scope', 'chair', 'journal', 'bottle'] }));
    out.push({ name: 'Vau das Pedras', clue: { x: 23, y: 44 } });
    m.label(22, 41, 'Vau das Pedras');
    out.push(sub);
    out.push(hut({ name: 'Choça da Matriarca', x: 52, y: 58, w: 12, h: 9, layout: 'split', door: 'n', props: ['rug', 'bone', 'skull', 'net', 'candle'] }));
    // the nursery: an open ring of stones in warm sand
    m.blob(84, 70, 7, 5, (x, y, d) => m.put(x, y, d > 0.25 ? '.' : 'o'), 0.2, 3);
    for (const [x, y] of [[82, 69], [85, 71], [87, 69], [83, 72]]) m.prop('stone', x, y, 1, 1, 3);
    out.push({ name: 'Berçário das Areias', clue: { x: 84, y: 70 } });
    m.label(84, 64, 'Berçário das Areias');
    out.push(hut({ name: 'Toca do Olho-do-Periscópio', x: 34, y: 60, w: 9, h: 8, layout: 'hall', door: 'e', props: ['glass', 'candle', 'skull', 'bottle', 'gauge'] }));
    // the pirates' camp on the north beach, rafts tied in the shallows
    m.blob(54, 18, 14, 6, (x, y, d) => m.put(x, y, d > 0.2 ? '.' : '~'), 0.3, 4);
    out.push(m.building({ env, name: 'Tendão dos Piratas', x: 44, y: 14, w: 10, h: 7, wall: 'h', floor: 'k', layout: 'hall', door: 's', windows: false, props: ['barrel', 'crate', 'rope', 'chain', 'bottle'] }));
    for (const [x, y] of [[56, 12], [62, 12], [68, 13]]) m.prop('boat', x, y, 2, 1, 5);
    m.put(58, 19, 'F');
    for (const [x, y] of [[60, 16], [64, 17]]) m.put(x, y, 'D');
    m.prop('firebarrel', 52, 22, 1, 1, 0);
    m.prop('cage', 64, 20, 1, 1, 2);
    m.spot('cage', 66, 20, { look: { t: 'Gaiola de redes', d: 'Uma gaiola feita de rede de pesca e vergalhão. Dentro, escamas soltas e um prato de peixe podre. Um filhote sáurio está amarrado nela, de olhos arregalados.' } });
    // the broken lighthouse on the rocky east point
    m.rect(104, 22, 5, 5, 'C', true);
    m.rect(105, 23, 3, 3, 'x', true);
    m.put(106, 26, 'x');
    out.push({ name: 'Farol Partido', clue: { x: 106, y: 29 } });
    m.label(106, 20, 'Farol Partido');

    // village life: drying racks, the council fire, the bone totem
    m.put(72, 66, 'F');
    for (const [x, y] of [[70, 64], [74, 64], [70, 68], [74, 68]]) m.prop('stump', x, y, 1, 1, 1);
    m.spot('statue', 66, 70, { look: { t: 'Totem dos ossos', d: 'Um poste de vergalhão coberto de espinhas de peixe, rebites e uma hélice pequena. Os sáurios tocam nele antes de entrar na água.' } });
    for (const [x, y] of [[78, 60], [80, 60], [92, 64]]) m.prop('net', x, y, 1, 1, 1);
    for (const [x, y] of [[46, 66], [48, 70], [96, 58]]) m.put(x, y, 'D');
    m.prop('rope', 79, 61, 1, 1, 0);
    SHORE(m, 0, 0, 120, 88);
    return {
      out,
      start: { x: 3, y: 46 },
      stairs: { x: 70, y: 43 },
      // the breach in the stern: squeeze in from the marsh straight into the
      // flooded stern (one player at a time; only they see the inside)
      links: [{ id: 'cz_saurios-rombo', a: { level: 0, x: 48, y: 48 }, b: { level: -1, x: 48, y: 46 }, name: 'o rombo da popa' }],
      anim: [['waves', 0, 0, 120, 88, 0], ['beacon', 106, 24, 1, 1, 0], ['steam', 49, 46, 1, 1, 0], ['nest', 84, 70, 1, 1, 0]],
      npcs: [[56, 66, 'matriarca'], [40, 64, 'xama'], [78, 66, 'kesh'], [74, 70, 'hssiv'], [56, 24, 'marola'], [62, 22, 'bicodelata'], [65, 21, 'ssil']],
      below: [
        {
          name: 'Dentro da Mãe-Casco',
          build(b) {
            // the hull from inside, stern to bow: flooded stern, engines, galley,
            // control room under the sail, radio room and captain's cabin,
            // bunks, and the torpedo room the Saurians made their nursery
            const H = 6, open = (x, y) => subHalf(x, H) >= Math.abs(y - cy);
            for (let x = x0; x <= x1; x++) for (let y = cy - H; y <= cy + H; y++) {
              if (!open(x, y)) continue;
              const inner = x > x0 && x < x1 && Math.abs(y - cy) < subHalf(x, H) && open(x - 1, y) && open(x + 1, y);
              b.put(x, y, inner ? 'x' : 'U');
            }
            // bulkheads, each with its round door on the keel line
            for (const x of [51, 59, 66, 78, 86, 94]) for (let y = cy - H; y <= cy + H; y++) if (open(x, y)) b.put(x, y, y === cy ? 'x' : 'U');
            // radio room to the north, captain's cabin to the south, a passage between
            for (let x = 79; x <= 85; x++) for (const y of [cy - 1, cy + 1]) b.put(x, y, x === 82 ? 'x' : 'U');
            // the flooded stern and the breach the sea comes in by
            for (let x = 43; x <= 50; x++) for (let y = cy - H; y <= cy + H; y++) if (b.get(x, y) === 'x' && (x < 48 || (x + y) % 3)) b.put(x, y, '~');
            for (const x of [47, 48, 49]) b.put(x, cy + subHalf(x, H), 'r');
            b.label(46, cy - 5, 'Popa Alagada');
            b.label(55, cy - 7, 'Motores');
            b.label(62, cy - 7, 'Rancho');
            b.label(72, cy - 7, 'Sala de Comando');
            b.label(82, cy - 7, 'Rádio e Sonar');
            b.label(82, cy + 7, 'Cabine do Capitão');
            b.label(90, cy - 7, 'Beliches');
            b.label(97, cy - 7, 'Câmara dos Ovos de Ferro');
            // flooded stern
            b.prop('skeleton', 46, 45, 1, 1, 1); b.prop('chain', 45, 41, 1, 1, 0); b.prop('barrel', 50, 39, 1, 1, 2);
            b.spot('debris', 49, 47, { look: { t: 'O rombo', d: 'Um rasgo no casco, por onde a maré entra e sai. Do lado de dentro, marcas de pé de cabra e um arpão torto: os piratas já tentaram entrar por aqui.' } });
            // engines
            b.prop('engine', 53, 39, 1, 1, 0); b.prop('engine', 53, 47, 1, 1, 1);
            b.prop('pipe', 56, 37, 1, 1, 0); b.prop('valve', 57, 37, 1, 1, 1); b.prop('gauge', 57, 49, 1, 1, 2); b.prop('pipe', 55, 49, 1, 1, 3);
            b.spot('generator', 57, 40, { look: { t: 'Painel de lastro', d: 'Alavancas com etiquetas: ENCHER, ESVAZIAR, EMERGIR. Os sáurios amarraram todas com cordas e penas. Uma delas ainda pode ser puxada.' } });
            // galley
            b.prop('table', 61, 40, 1, 1, 0); b.prop('chair', 62, 40, 1, 1, 1); b.prop('chair', 61, 39, 1, 1, 2);
            b.prop('stove', 64, 38, 1, 1, 0); b.prop('pan', 65, 39, 1, 1, 0); b.prop('net', 60, 47, 1, 1, 0); b.prop('plate', 62, 46, 1, 1, 0);
            b.spot('fridge', 65, 47, { act: 'egg', look: { t: 'Geladeira do rancho', d: 'Atrás de peixes secos e ovos de gaivota, uma lata de pêssegos em calda de antes do Apocalipse, intacta. A data de validade é de um ano que ninguém lembra.' } });
            // control room: the periscope, the chart table, the captain's chair turned altar
            b.spot('scope', 72, 41, { act: 'scope', look: { t: 'Periscópio', d: 'O periscópio ainda gira. Pela lente rachada se vê a praia inteira e a fogueira dos piratas ao norte.' } });
            b.prop('console', 67, 38, 1, 1, 0); b.prop('console', 68, 38, 1, 1, 1); b.prop('terminal', 76, 38, 1, 1, 2);
            b.spot('table', 75, 40, { look: { t: 'Mesa de cartas', d: 'Cartas náuticas presas com pedras. Uma rota a lápis sai do mar aberto e termina numa ilha marcada com um círculo e uma palavra apagada pela água.' } });
            b.spot('chair', 73, 47, { look: { t: 'Trono do Capitão', d: 'A cadeira do comandante, aparafusada no chão, coberta de conchas, dentes e penas. Ninguém senta: é o lugar da Mãe-Casco falar.' } });
            b.prop('skull', 72, 47, 1, 1, 0); b.prop('candle', 74, 47, 1, 1, 1); b.prop('candle', 72, 48, 1, 1, 2); b.prop('lamp', 67, 48, 1, 1, 0);
            // radio room
            b.spot('radio', 80, 39, { act: 'radio', look: { t: 'Rádio de bordo', d: 'Um rádio militar ligado num banco de baterias, com um toca-fitas velho preso por algas. Os sáurios deixam ligado para "ouvir o mar falar": a fita repete uma voz que lê letras e números.' } });
            b.spot('terminal', 84, 38, { look: { t: 'Tela do sonar', d: 'Um círculo verde gira na tela e, a cada volta, faz pííng. Às vezes aparece um ponto grande ao sul, longe, que se move devagar.' } });
            b.prop('chair', 81, 40, 1, 1, 3);
            // captain's cabin
            b.prop('bed', 84, 47, 1, 1, 0); b.prop('locker', 79, 47, 1, 1, 0); b.prop('photo', 85, 45, 1, 1, 0);
            b.spot('cabinet', 80, 45, { act: 'egg', look: { t: 'Cofre do capitão', d: 'O cofre está aberto e vazio, exceto por uma medalha e um bilhete: "Para quem vier depois: não fomos covardes. Fomos os últimos."' } });
            // bunks: the Saurians sleep in the old beds, nests of net and weed
            for (const [x, y] of [[88, 38], [91, 38], [88, 48], [91, 48]]) b.prop('bed', x, y, 1, 1, x % 3);
            b.prop('net', 90, 40, 1, 1, 1); b.prop('bedroll', 89, 46, 1, 1, 0); b.prop('locker', 93, 39, 1, 1, 1); b.prop('bone', 92, 46, 1, 1, 2);
            // torpedo room: the iron eggs in their racks, the real eggs in warm sand
            b.prop('tank', 95, 39, 2, 2, 1); b.prop('tank', 95, 46, 2, 2, 2);
            b.spot('tank', 98, 39, { act: 'egg', look: { t: 'O ovo que faz tic', d: 'Um torpedo inteiro, ainda armado, enrolado em algas como um bebê. O tic-tic-tic vem dele. Os sáurios cantam para ele dormir.' } });
            for (const [x, y] of [[97, 44], [98, 42], [96, 43]]) b.put(x, y, '.');
            return { up: { x: 70, y: 43 }, down: { x: 55, y: 43 }, clue: [{ x: 90, y: 44 }, { x: 82, y: 47 }, { x: 45, y: 43 }, { x: 63, y: 45 }] };
          },
        },
        {
          name: 'Porão do Reator',
          build(b) {
            // the deck below: batteries to the west, the reactor in the middle,
            // the propeller shaft and the bilge to the east
            const open = (x, y) => x >= 49 && x <= 84 && subHalf(x, 4) >= Math.abs(y - cy);
            for (let x = 49; x <= 84; x++) for (let y = cy - 4; y <= cy + 4; y++) {
              if (!open(x, y)) continue;
              b.put(x, y, open(x - 1, y) && open(x + 1, y) && open(x, y - 1) && open(x, y + 1) ? 'x' : 'U');
            }
            for (const x of [61, 74]) for (let y = cy - 4; y <= cy + 4; y++) if (open(x, y)) b.put(x, y, y === cy ? 'x' : 'U');
            for (const [x, y] of [[66, 42], [67, 42], [66, 43], [67, 43], [66, 44]]) b.put(x, y, 'R');
            for (let x = 76; x <= 83; x++) for (let y = cy - 3; y <= cy + 3; y++) if (b.get(x, y) === 'x' && (x + y * 2) % 4) b.put(x, y, '~');
            b.label(55, cy - 5, 'Baterias');
            b.label(67, cy - 5, 'Reator');
            b.label(79, cy - 5, 'Porão e Eixo');
            for (const [x, y] of [[51, 40], [53, 40], [57, 40], [51, 46], [53, 46], [57, 46]]) b.prop('battery', x, y, 1, 1, (x + y) % 4);
            b.spot('generator', 59, 46, { look: { t: 'Banco de baterias', d: 'Fileiras de baterias velhas, metade inchada. O ar arde no nariz. Uma ainda tem carga: dá um choque em quem encosta.' } });
            b.prop('pipe', 63, 40, 1, 1, 0); b.prop('valve', 70, 40, 1, 1, 1); b.prop('gauge', 71, 46, 1, 1, 2); b.prop('pipe', 63, 46, 1, 1, 3);
            b.prop('pump', 77, 40, 1, 1, 0); b.prop('pipe', 82, 43, 1, 1, 0);
            b.spot('engine', 79, 46, { look: { t: 'Eixo da hélice', d: 'O eixo grosso da hélice atravessa o porão alagado. Alguém o enrolou de ovos de ferro pequenos, amarrados com corda: um presente, ou uma armadilha.' } });
            return { up: { x: 55, y: 43 }, clue: [{ x: 64, y: 45 }, { x: 80, y: 41 }] };
          },
        },
      ],
      belowAnim: [['drip', 43, 38, 8, 10, 1], ['steam', 54, 40, 1, 1, 1], ['lights', 67, 37, 11, 13, 1], ['lights', 79, 37, 7, 6, 1], ['reactor', 66, 42, 2, 2, 2], ['drip', 75, 40, 9, 6, 2], ['steam', 79, 44, 1, 1, 2]],
      belowNpcs: [[98, 43, 'ovos', 1], [74, 44, 'sentinela', 1]],
    };
  },

  // ------------------------------------------------------------------
  // O Ovo de Prata: a smooth silver craft half sunk in a crater of glass,
  // a camp of pilgrims queueing to ask the man inside one question each.
  cz_oraculo(m) {
    const env = 'cz_oraculo';
    m.fill(0, 0, 112, 84, (x, y) => { const n = m.noise(x, y, 8); m.put(x, y, n > 0.78 ? 'a' : n > 0.52 ? '.' : n < 0.18 ? '"' : ','); });
    m.scatter(0, 0, 112, 84, 't', 0.012, (c) => c === ',');
    // the crater of fused glass
    m.blob(70, 40, 24, 20, (x, y, d) => m.put(x, y, d > 0.55 ? 'G' : d > 0.2 ? 's' : 'd'), 0.25, 5);
    // the egg: a silver shell, a door to the south that slid open long ago
    const ex = 70, ey = 38;
    for (let y = ey - 11; y <= ey + 11; y++) for (let x = ex - 8; x <= ex + 8; x++) {
      const d = ((x + 0.5 - ex) / 8.5) ** 2 + ((y + 0.5 - ey) / 11.5) ** 2 * (y < ey ? 1 : 0.85);
      if (d <= 1) { m.put(x, y, '#'); m.reserved.add(y * 112 + x); }
    }
    m.rect(ex - 3, ey + 4, 6, 5, 'x', true);
    m.rect(ex - 1, ey + 9, 2, 3, 'x', true);
    m.put(ex, ey + 5, 'L');
    m.label(ex, ey - 13, 'O Ovo de Prata');
    const out = [];
    // the pilgrims' camp to the west
    out.push(m.building({ env, name: 'Acampamento dos Peregrinos', x: 10, y: 30, w: 14, h: 10, wall: 'W', floor: 'N', layout: 'split', door: 'e', props: ['bedroll', 'pan', 'candle', 'sack', 'bedroll'] }));
    for (const [x, y] of [[8, 46], [14, 48], [20, 46], [26, 50], [10, 22], [18, 20]]) m.put(x, y, 'D');
    m.put(17, 44, 'F');
    // the queue: two fences funnel the faithful toward the egg
    for (let x = 30; x < 62; x++) { if (x % 6) { m.soft(x, 48, 'f'); m.soft(x, 53, 'f'); } }
    m.path([[26, 50], [62, 50], [70, 50]], 3, '.');
    out.push({ name: 'Fila da Penitência', clue: { x: 44, y: 50 } });
    m.label(44, 46, 'Fila da Penitência');
    out.push(m.building({ env, name: 'Muro das Perguntas', x: 32, y: 14, w: 16, h: 4, wall: 'B', floor: 'I', layout: 'hall', door: 's', windows: false, props: ['paper', 'poster', 'paper', 'candle'] }));
    for (let x = 33; x < 47; x += 2) m.spot('paper', x, 18, x === 39 ? { look: { t: 'Perguntas pregadas', d: 'Centenas de bilhetes presos com espinhos: "Onde fica o Éden?" "Meu filho vive?" "Por que eu?" Embaixo de cada um, alguém escreveu o preço que pagou.' } } : {});
    out.push(sub(m, ex, ey));
    out.push(m.building({ env, name: 'Abrigo do Velho Tonho', x: 92, y: 62, w: 10, h: 8, wall: 'h', floor: 'N', layout: 'hall', door: 'w', props: ['bed', 'journal', 'bottle', 'photo'] }));
    // graves of those who paid with their lives
    for (let y = 66; y < 78; y += 3) for (let x = 40; x < 58; x += 4) m.prop('cross', x, y, 1, 1, (x + y) % 10);
    out.push({ name: 'Cemitério dos Pagantes', clue: { x: 48, y: 71 } });
    m.label(48, 63, 'Cemitério dos Pagantes');
    // a bent antenna that still hums, and a lookout on the crater rim
    m.big('satellite', 96, 22, 0);
    m.prop('antenna', 94, 20, 1, 1, 0);
    out.push({ name: 'Antena Torta', clue: { x: 95, y: 26 } });
    m.label(96, 18, 'Antena Torta');
    out.push(m.building({ env, name: 'Mirante da Cratera', x: 80, y: 6, w: 9, h: 7, wall: 'B', floor: 'N', layout: 'hall', door: 's', props: ['scope', 'chair', 'journal'] }));
    m.path([[2, 42], [10, 35]], 2, '.');
    return {
      out,
      start: { x: 2, y: 42 },
      stairs: { x: ex, y: ey + 5 },
      anim: [['eggshine', ex - 8, ey - 11, 17, 23, 0], ['glitter', 46, 20, 48, 40, 0], ['beacon', 94, 20, 1, 1, 0]],
      npcs: [[20, 36, 'penitencia'], [40, 51, 'peregrino'], [96, 68, 'tonho']],
      below: [{
        name: 'Ventre do Ovo',
        build(b) {
          // inside the egg: an antechamber, the oracle's hall, the memory
          // tanks, the archive of everyone who paid, the egg's own heart, a
          // sick bay, a store room and a forgotten sleeper's capsule
          carve(b, '#', 'x', [
            [ex - 4, ey + 1, 9, 7], [ex - 7, ey - 11, 15, 13], [ex - 16, ey - 11, 10, 13], [ex + 7, ey - 11, 10, 13],
            [ex - 7, ey - 19, 15, 9], [ex - 16, ey - 19, 10, 9], [ex - 16, ey + 1, 13, 7], [ex + 4, ey + 1, 13, 7],
          ], [[ex, ey + 1], [ex - 7, ey - 5], [ex + 7, ey - 5], [ex, ey - 11], [ex - 12, ey - 11], [ex - 4, ey + 4], [ex + 4, ey + 4]]);
          b.label(ex, ey - 12, 'Câmara do Oráculo');
          b.label(ex - 11, ey - 12, 'Tanques da Memória');
          b.label(ex + 12, ey - 12, 'Arquivo dos Pagantes');
          b.label(ex, ey - 20, 'Coração do Ovo');
          b.label(ex - 11, ey - 20, 'Cápsula Esquecida');
          b.label(ex - 10, ey + 8, 'Enfermaria');
          b.label(ex + 10, ey + 8, 'Depósito');
          // the oracle's hall: the chair, its consoles, light panels
          b.prop('chair', ex, ey - 9, 1, 1, 4); b.prop('console', ex - 2, ey - 10, 1, 1, 2); b.prop('console', ex + 2, ey - 10, 1, 1, 3);
          b.spot('console', ex + 5, ey - 7, { look: { t: 'Painel de luzes', d: 'Uma parede de luzes que piscam em ondas lentas, como respiração. Quando o Oráculo fala, elas param.' } });
          for (const x of [ex - 5, ex + 5]) for (const y of [ey - 3, ey]) b.prop('lamp', x, y, 1, 1, (x + y) % 4);
          // memory tanks: glass tubes of amber liquid
          for (let y = ey - 9; y <= ey - 1; y += 2) for (const x of [ex - 15, ex - 13, ex - 10]) b.prop('glass', x, y, 1, 1, (x + y) % 6);
          b.spot('capsule', ex - 12, ey - 1, { act: 'egg', look: { t: 'Tubo com um nome', d: 'Um tubo pela metade, com a etiqueta escrita à mão: o nome de um de vocês. Vocês nunca fizeram uma pergunta aqui. Ainda.' } });
          // archive: shelves and terminals, a record for every price paid
          for (const y of [ey - 9, ey - 6, ey - 3]) { b.prop('archive', ex + 9, y, 1, 1, y % 3); b.prop('archive', ex + 14, y, 1, 1, (y + 1) % 3); }
          b.spot('terminal', ex + 12, ey - 1, { look: { t: 'Registro dos pagantes', d: 'Uma tela lista nomes, perguntas e preços. "Onde está meu filho? — o paladar." "Quanto tempo me resta? — um ano." A lista rola sem fim.' } });
          // the egg's heart: machines that hum
          b.prop('generator', ex - 4, ey - 17, 1, 1, 0); b.prop('engine', ex + 4, ey - 17, 1, 1, 1); b.prop('battery', ex - 2, ey - 13, 1, 1, 0); b.prop('pipe', ex + 2, ey - 13, 1, 1, 1);
          b.spot('generator', ex, ey - 17, { look: { t: 'O motor do Ovo', d: 'Uma máquina que zumbe numa nota só. Uma placa diz RESERVA 3%. Quando alguém paga ao Oráculo, o ponteiro sobe um pouquinho.' } });
          // the forgotten capsule
          b.prop('capsule', ex - 13, ey - 16, 1, 1, 2); b.prop('skeleton', ex - 10, ey - 15, 1, 1, 0);
          // sick bay and store room
          b.prop('bed', ex - 14, ey + 3, 1, 1, 0); b.prop('bed', ex - 14, ey + 5, 1, 1, 1); b.prop('cabinet', ex - 9, ey + 2, 1, 1, 0);
          b.prop('crate', ex + 13, ey + 3, 1, 1, 0); b.prop('barrel', ex + 15, ey + 5, 1, 1, 1); b.prop('locker', ex + 9, ey + 2, 1, 1, 2);
          b.spot('cabinet', ex + 11, ey + 6, { act: 'egg', look: { t: 'Caixa de rações', d: 'Rações de antes do Apocalipse, de um tipo que vocês nunca viram: tubos de pasta com o desenho de um ovo prateado sorridente. Ainda estão boas.' } });
          return { up: { x: ex, y: ey + 5 }, clue: [{ x: ex - 12, y: ey - 5 }, { x: ex + 11, y: ey - 5 }, { x: ex - 11, y: ey - 14 }] };
        },
      }],
      belowAnim: [['lights', ex - 7, ey - 11, 15, 13, 1], ['lights', ex - 16, ey - 11, 10, 13, 1], ['lights', ex - 7, ey - 19, 15, 9, 1]],
      belowNpcs: [[ex, ey - 5, 'oraculo', 1], [ex - 12, ey - 3, 'zelador', 1]],
    };
  },

  // ------------------------------------------------------------------
  // A Semente do Mal: the Ark's old garden outside the walls, where a seed
  // from the Zone was planted and grew into something that whispers.
  cz_semente(m) {
    const env = 'cz_semente';
    m.fill(0, 0, 104, 80, (x, y) => { const n = m.noise(x, y, 7); m.put(x, y, n > 0.7 ? '.' : n < 0.25 ? '"' : ';'); });
    // the Ark's wall to the west, its gate where the group comes out
    for (let y = 0; y < 80; y++) { m.put(0, y, 'h'); m.put(1, y, 'h'); }
    m.rect(0, 38, 2, 4, '.', true);
    m.label(4, 36, '← Arca do Povo');
    m.path([[0, 40], [20, 40], [40, 36], [52, 38]], 3, '.');
    // garden beds in rows, too green for the Zone
    for (let y = 14; y < 30; y += 4) for (let x = 14; x < 34; x += 5) { m.rect(x, y, 4, 2, ';', true); m.prop('planter', x + 1, y, 1, 1, (x + y) % 10); }
    // the old greenhouse: glass walls, the tree grown through its roof
    const gh = m.building({ env, name: 'Estufa Velha', x: 40, y: 22, w: 26, h: 20, wall: 'B', floor: '.', layout: 'hall', door: 'w', windowGap: 3, props: ['planter', 'roots', 'vine', 'flower'] });
    m.big('bigtree', 52, 30, 3);
    for (const [x, y] of [[50, 28], [55, 28], [50, 33], [55, 33], [48, 31], [57, 30]]) m.prop('roots', x, y, 1, 1, 2);
    // inside the glass: rows of planters reaching toward the tree, a hose, a stool
    for (const y of [25, 38]) for (let x = 43; x < 63; x += 3) m.prop(x % 2 ? 'planter' : 'flower', x, y, 1, 1, (x + y) % 10);
    for (const [x, y] of [[44, 29], [44, 34], [61, 29], [61, 34], [46, 36], [59, 26]]) m.prop('roots', x, y, 1, 1, (x * y) % 10);
    m.prop('bucket', 62, 36, 1, 1, 0); m.prop('chair', 42, 31, 1, 1, 0); m.prop('mushroom', 58, 36, 1, 1, 3);
    const out = [];
    out.push({ name: 'Portão da Horta', clue: { x: 5, y: 42 } });
    out.push({ name: 'Canteiros', clue: { x: 24, y: 32 } });
    out.push(gh);
    out.push(m.building({ env, name: 'Casa da Jardineira', x: 72, y: 12, w: 12, h: 9, wall: 'W', floor: 'N', layout: 'split', door: 's', props: ['bed', 'stove', 'journal', 'flower', 'photo'] }));
    out.push(m.building({ env, name: 'Galpão das Ferramentas', x: 76, y: 50, w: 10, h: 7, wall: 'W', floor: 'N', layout: 'hall', door: 'w', props: ['toolbox', 'wrench', 'sack', 'ladder'] }));
    // the cistern: a covered well, the way down under the roots
    m.blob(30, 60, 6, 4, (x, y) => m.put(x, y, 'l'), 0.1, 3);
    m.put(30, 60, 'L');
    out.push({ name: 'Cisterna Seca', clue: { x: 32, y: 62 } });
    m.label(30, 55, 'Cisterna Seca');
    // the quiet benches, where the tamed sit and smile
    for (const x of [44, 48, 52, 56]) m.prop('chair', x, 48, 1, 1, 2);
    out.push({ name: 'Bancos do Silêncio', clue: { x: 50, y: 50 } });
    m.label(50, 46, 'Bancos do Silêncio');
    m.blob(86, 68, 7, 5, (x, y) => m.put(x, y, 'a'), 0.3, 3);
    out.push({ name: 'Monte de Compostagem', clue: { x: 86, y: 68 } });
    m.label(86, 62, 'Monte de Compostagem');
    m.spot('scarecrow', 22, 24, { look: { t: 'Espantalho', d: 'O espantalho usa a jaqueta do Juca, que sumiu na última lua. Os corvos não chegam perto. Nenhum bicho chega perto.' } });
    m.path([[52, 38], [52, 46], [30, 58]], 2, '.');
    m.path([[66, 32], [78, 22]], 2, '.');
    m.path([[66, 32], [80, 54]], 2, '.');
    return {
      out,
      start: { x: 3, y: 40 },
      stairs: { x: 30, y: 60 },
      anim: [['pollen', 42, 22, 24, 22, 0], ['heart', 53, 31, 1, 1, 0], ['pollen', 12, 12, 26, 20, 0]],
      npcs: [[76, 24, 'celina'], [18, 44, 'bento'], [46, 49, 'juca']],
      below: [{
        name: 'Debaixo das Raízes',
        build(b) {
          // under the dry cistern: an old storm cellar of the Ark, then the
          // roots' tunnels to the cocoons, a pool the roots drink from, a
          // gallery of offerings and, at the end, the seed's heart
          b.blob(42, 50, 22, 16, (x, y, d) => b.put(x, y, d > 0.12 ? (b.noise(x, y, 2) > 0.78 ? 'o' : '.') : 'X'), 0.45, 3);
          b.blob(52, 32, 10, 8, (x, y, d) => b.put(x, y, d > 0.12 ? '.' : 'X'), 0.35, 3);
          b.blob(68, 48, 9, 7, (x, y, d) => b.put(x, y, d > 0.15 ? '.' : 'X'), 0.35, 3);
          b.blob(26, 40, 8, 6, (x, y, d) => b.put(x, y, d > 0.2 ? '~' : d > 0.08 ? '.' : 'X'), 0.3, 3);
          b.stroke([[30, 60], [42, 50], [52, 34]], 3, (x, y) => b.put(x, y, '.'));
          b.stroke([[52, 50], [62, 48], [68, 48]], 2, (x, y) => b.put(x, y, '.'));
          b.stroke([[36, 48], [30, 44]], 2, (x, y) => b.put(x, y, '.'));
          // the Ark's old storm cellar, where the stairs come down
          carve(b, 'B', '=', [[24, 55, 12, 10]], [[35, 59], [35, 60]]);
          b.label(29, 54, 'Porão Velho da Arca');
          b.prop('cabinet', 25, 56, 1, 1, 0); b.prop('crate', 33, 56, 1, 1, 1); b.prop('barrel', 25, 63, 1, 1, 2); b.prop('lamp', 33, 63, 1, 1, 0);
          b.spot('books', 27, 56, { look: { t: 'Prateleira da Assembleia', d: 'Atas antigas da Arca, mofadas. Numa delas: "votado: fechar o porão da horta. Motivo: barulhos." A assinatura é de um Chefão que morreu há muito tempo.' } });
          for (const [x, y] of [[36, 46], [40, 58], [48, 54], [56, 44], [46, 40], [34, 54], [60, 49], [64, 46], [50, 38]]) b.prop('roots', x, y, 1, 1, (x + y) % 10);
          for (const [x, y] of [[44, 46], [38, 50], [52, 56], [42, 54], [48, 46]]) b.prop('sack', x, y, 1, 1, 7);
          b.spot('vine', 40, 46, { look: { t: 'Casulo aberto', d: 'Um casulo rasgado por dentro. As marcas de unha são de alguém que acordou e não quis ficar. Uma trilha de terra leva para o túnel leste.' } });
          // the pool the roots drink from
          b.spot('reeds', 27, 43, { act: 'egg', look: { t: 'Água que lembra', d: 'Quem molha o rosto nessa água ouve por um instante a voz de alguém querido chamando seu nome, de muito longe, de dentro da terra.' } });
          // the gallery of offerings, east
          for (const [x, y] of [[66, 46], [70, 50], [72, 46], [64, 50]]) b.prop(['teddy', 'radio', 'flower', 'candle'][(x + y) % 4], x, y, 1, 1, (x + y) % 6);
          b.label(68, 41, 'Galeria das Oferendas');
          b.label(26, 35, 'Poça das Raízes');
          b.label(52, 25, 'Coração da Semente');
          b.label(42, 42, 'Casulos');
          return { up: { x: 30, y: 60 }, clue: [{ x: 45, y: 47 }, { x: 52, y: 33 }, { x: 69, y: 48 }] };
        },
      }],
      belowAnim: [['heart', 52, 31, 1, 1, 1], ['pollen', 30, 30, 34, 32, 1], ['drip', 22, 36, 10, 8, 1], ['lights', 63, 44, 10, 8, 1]],
      belowNpcs: [[44, 52, 'casulo', 1]],
    };
  },

  // ------------------------------------------------------------------
  // A Fazenda Feliz: a mowed lawn and a white fence in the middle of the
  // Zone, a family that smiles too much and a cellar no guest should see.
  cz_fazenda(m) {
    const env = 'cz_fazenda';
    m.fill(0, 0, 112, 84, (x, y) => { const n = m.noise(x, y, 8); m.put(x, y, n > 0.66 ? 'd' : n > 0.45 ? ',' : n < 0.2 ? '"' : '.'); });
    m.scatter(0, 0, 112, 84, 't', 0.01, (c) => c === ',');
    // the road in from the west, an old bus stop by it
    m.road([[0, 44], [30, 44], [38, 40]], 5, { mark: true });
    m.prop('signal', 22, 40, 1, 1, 0);
    // the lawn inside the white fence: too green, too even
    m.rect(36, 12, 64, 60, ';', true);
    m.frame(36, 12, 64, 60, 'f');
    m.rect(36, 38, 1, 4, ';', true);
    m.path([[37, 40], [60, 40], [62, 30]], 3, 'l');
    const out = [];
    out.push({ name: 'Ponto de Ônibus', clue: { x: 20, y: 42 } });
    m.label(18, 38, 'Ponto de Ônibus');
    out.push(m.building({ env, name: 'Casa Grande', x: 54, y: 16, w: 20, h: 14, wall: 'B', floor: 'N', layout: 'grid', door: 's', props: ['sofa', 'table', 'chair', 'clock', 'photo', 'piano', 'rug'] }));
    out.push(m.building({ env, name: 'Canil', x: 82, y: 18, w: 12, h: 8, wall: 'W', floor: '.', layout: 'cells', door: 'w', windows: false, props: ['bowl', 'bone', 'cage', 'bowl'] }));
    out.push(m.building({ env, name: 'Celeiro', x: 78, y: 46, w: 14, h: 12, wall: 'W', floor: 'k', layout: 'hall', door: 'w', props: ['hay', 'hay', 'sack', 'ladder', 'cart'] }));
    out.push(m.building({ env, name: 'Defumadouro', x: 44, y: 54, w: 8, h: 7, wall: 'B', floor: 'x', layout: 'hall', door: 'n', windows: false, props: ['chain', 'barrel', 'chain', 'stove'] }));
    // the pool, the swing, the barbecue, the caravan for holidays
    m.rect(44, 30, 8, 5, 'w', true);
    m.frame(43, 29, 10, 7, 'l');
    out.push({ name: 'Piscina', clue: { x: 47, y: 36 } });
    m.label(47, 27, 'Piscina');
    m.big('swing', 40, 20, 0);
    m.big('truck', 64, 56, 1);
    out.push({ name: 'Trailer de Férias', clue: { x: 66, y: 62 } });
    m.label(66, 53, 'Trailer de Férias');
    m.big('watertower', 90, 62, 0);
    out.push({ name: 'Horta da Vovó', clue: { x: 58, y: 44 } });
    for (let x = 54; x < 64; x += 3) m.prop('planter', x, 46, 1, 1, 4);
    m.label(58, 49, 'Horta da Vovó');
    m.put(60, 36, 'F');
    m.spot('mailbox', 38, 37, { look: { t: 'Caixa de correio', d: 'Uma caixa de correio pintada de branco: "FAMÍLIA FELIZ — VISITANTES SÃO BEM-VINDOS". Dentro, recibos de "compras" de lojas que caíram há décadas.' } });
    // a lawn kept like a postcard: trimmed trees along the fence, flower borders,
    // a clothesline, doghouses, a picnic table and the barbecue
    for (let x = 40; x < 98; x += 6) { if (x < 52 || x > 76) m.put(x, 14, 'T'); m.put(x + 3, 69, 'T'); }
    for (let y = 18; y < 68; y += 7) { m.put(38, y, 'T'); m.put(97, y, 'T'); }
    for (let x = 40; x < 60; x += 2) m.prop('flower', x, 42, 1, 1, x % 10);
    for (let x = 38; x < 60; x += 4) m.prop('flower', x, 38, 1, 1, (x + 3) % 10);
    m.prop('sack', 78, 35, 1, 1, 2); m.prop('sack', 82, 35, 1, 1, 4); m.prop('bucket', 80, 35, 1, 1, 0);
    for (const [x, y] of [[84, 28], [88, 28], [92, 28]]) m.prop('cage', x, y, 1, 1, 6);
    m.prop('table', 66, 38, 1, 1, 0); m.prop('chair', 65, 38, 1, 1, 0); m.prop('chair', 67, 38, 1, 1, 0);
    m.prop('stove', 62, 37, 1, 1, 3);
    for (const [x, y] of [[44, 46], [48, 50], [70, 46], [86, 40]]) m.prop('gnome', x, y, 1, 1, (x + y) % 10);
    for (const [x, y] of [[50, 40], [72, 40], [56, 32]]) m.prop('lamp', x, y, 1, 1, 0);
    m.spot('gnome', 46, 40, { look: { t: 'Anão de jardim', d: 'Sete anões de jardim, limpos e de rostos repintados. Um deles tem um dente humano colado como sorriso.' } });
    return {
      out,
      start: { x: 2, y: 44 },
      stairs: { x: 47, y: 58 },
      anim: [['smoke', 48, 54, 1, 1, 0], ['smoke', 70, 16, 1, 1, 0], ['sprinkler', 40, 14, 58, 56, 0]],
      npcs: [[62, 34, 'pai'], [58, 33, 'mae'], [56, 44, 'vovo'], [42, 22, 'menina'], [80, 22, 'junior']],
      below: [{
        name: 'Despensa',
        build(b) {
          // under the smokehouse: the larder, the wine cellar, the cold room
          // with its hooks, Granny's secret kitchen, the cells, and a tunnel
          // somebody started digging to get out
          carve(b, '#', 'x', [
            [42, 54, 11, 9], [52, 54, 9, 9], [33, 54, 10, 9], [42, 62, 11, 8], [52, 62, 9, 8], [33, 62, 10, 8],
          ], [[47, 62], [52, 58], [42, 58], [52, 65], [42, 66], [56, 62]]);
          b.label(47, 53, 'Despensa');
          b.label(56, 53, 'Adega');
          b.label(37, 53, 'Câmara Fria');
          b.label(47, 70, 'Cozinha da Vovó');
          b.label(56, 70, 'Celas');
          b.label(37, 70, 'Túnel');
          // larder
          b.prop('sack', 44, 55, 1, 1, 0); b.prop('crate', 50, 55, 1, 1, 1); b.prop('barrel', 44, 60, 1, 1, 2); b.prop('crate', 50, 60, 1, 1, 0);
          // wine cellar
          for (const [x, y] of [[54, 55], [56, 55], [58, 55], [54, 60], [58, 60]]) b.prop('barrel', x, y, 1, 1, (x + y) % 3);
          b.spot('bottle', 59, 57, { act: 'egg', look: { t: 'Garrafa da Vovó', d: 'Um licor de frutas com rótulo caprichado: "Para dias especiais". No fundo da garrafa, um dente de leite.' } });
          // cold room: hooks and chains, a fridge that still hums
          for (const [x, y] of [[35, 55], [37, 55], [39, 55]]) b.prop('chain', x, y, 1, 1, x % 3);
          b.prop('fridge', 34, 60, 1, 1, 0); b.prop('cabinet', 40, 60, 1, 1, 1);
          // Granny's kitchen
          b.prop('stove', 44, 63, 1, 1, 0); b.prop('table', 47, 66, 1, 1, 0); b.prop('chair', 46, 66, 1, 1, 1); b.prop('chair', 48, 66, 1, 1, 2); b.prop('pan', 45, 63, 1, 1, 0);
          b.spot('counter', 50, 63, { look: { t: 'Parede de facas', d: 'Facas limpas, em ordem de tamanho, cada uma com riscos no cabo. Ao lado, um avental bordado: "A melhor vovó do mundo".' } });
          // cells
          for (const x of [54, 57]) b.prop('cage', x, 67, 1, 1, x % 2);
          // the escape tunnel, half dug, ending in loose earth
          for (let x = 34; x <= 41; x++) for (let y = 63; y <= 68; y++) if ((x + y) % 5 === 0) b.put(x, y, '.');
          b.prop('toolbox', 36, 66, 1, 1, 0);
          b.spot('debris', 35, 64, { look: { t: 'Túnel inacabado', d: 'Alguém cavou com uma colher por meses. O túnel para numa pedra grande. Riscado na parede: os dias, em grupos de cinco. São muitos.' } });
          return { up: { x: 47, y: 58 }, clue: [{ x: 56, y: 58 }, { x: 46, y: 64 }, { x: 38, y: 58 }] };
        },
      }],
      belowAnim: [['drip', 33, 54, 28, 16, 1], ['lights', 42, 62, 11, 8, 1]],
      belowNpcs: [[56, 66, 'presos', 1]],
    };
  },
};

// the egg's landmark record, so the clue sits at its open door
function sub(m, ex, ey) {
  return { name: 'O Ovo de Prata', clue: { x: ex + 2, y: ey + 13 } };
}

// Eight written finds per place, one at each landmark, in the same order as `out`.
// Players find them; they carry the place's story without telling it all.
export const STORIES = {
  cz_saurios: [
    ['journal', 'Caderno do vigia', 'O vigia do mirante anotou por semanas: "o peixe de ferro não afunda nem quando a maré sobe". A última página só tem um desenho: um lagarto de pé, segurando uma lança e acenando.'],
    ['stone', 'Pedras numeradas', 'As pedras do vau foram marcadas com tinta: 1, 2, 3… até 19. Quem pisa fora dos números some na correnteza. Alguém riscou a 12 e escreveu "solta".'],
    ['plaque', 'Placa de bronze', 'Uma placa de bronze no casco, quase toda corroída. Dá para ler um número de série e a palavra "PROFUNDIDADE". Os sáurios a polem todo dia com areia.'],
    ['bone', 'Colar de rebites', 'Um colar de rebites e dentes de tubarão, deixado como oferenda. Cada rebite tem uma marca de garra: um nome, contam os sáurios, de quem nasceu dentro da Mãe-Casco.'],
    ['stone', 'Ovo rachado', 'Um ovo de casca grossa, maior que uma cabeça, rachado ao meio e vazio. Por dentro, a casca tem veios verdes que brilham fraco no escuro.'],
    ['glass', 'Lente do xamã', 'Um caco de lente de periscópio amarrado num cordão. Olhando por ele, a fogueira dos piratas parece estar logo ali, a dois passos.'],
    ['paper', 'Contrato rasgado', 'Um papel com o desenho de um submarino e uma lista: "casco = 40 sucatas, motores = 90, ovos de ferro = ???". Assinado por uma tal Capitã Marola, com um batom vermelho.'],
    ['journal', 'Livro do faroleiro', 'O faroleiro contava navios que nunca chegaram. A última linha diz: "veio um, enfim. Sem luzes, sem gente. Encalhou sozinho. Os lagartos saíram da água para ver".'],
  ],
  cz_oraculo: [
    ['candle', 'Vela de promessa', 'Uma vela de sebo com um nome raspado. Os peregrinos acendem uma para cada pergunta que ainda não tiveram coragem de fazer.'],
    ['paper', 'Senha da fila', 'Um pedaço de lata com o número 312. Na fila, ninguém sabe dizer qual número está sendo atendido agora. Dizem que a fila anda quando alguém não volta.'],
    ['paper', 'Bilhete preso', 'No muro: "Perguntei onde estava minha irmã. Ele me disse. Paguei com a lembrança do rosto dela. Agora sei onde ela está e não sei quem ela é."'],
    ['plaque', 'Inscrição na porta', 'Na borda da porta do ovo, letras gravadas fundo, de antes do Apocalipse: um nome de projeto, um número de unidade e a palavra "SUSTENTAÇÃO".'],
    ['journal', 'Diário do Tonho', 'O Velho Tonho fez três perguntas. Pagou com um olho, com o nome da mãe e com "o gosto das coisas doces". Ele diz que a terceira resposta valeu.'],
    ['cross', 'Cruz sem nome', 'Uma cruz com um prego e um bilhete: "pagou com o resto dos anos dele. Pediu que a resposta fosse dada à filha". Ninguém sabe quem é a filha.'],
    ['radio', 'Rádio na antena', 'Um rádio amarrado na antena chia baixinho. De madrugada, ele repete uma frase numa língua de antes, sempre a mesma, sempre às três horas.'],
    ['journal', 'Anotação do mirante', 'Do mirante alguém contou: o ovo esfria quando ninguém entra por muitos dias. As luzes ficam fracas. "Ele precisa de nós tanto quanto nós dele."'],
  ],
  cz_semente: [
    ['paper', 'Aviso no portão', 'Um aviso da Assembleia, pregado no portão: "A horta é de todos. Quem colher fora do turno, responde ao Chefão." Alguém escreveu por baixo, com letra caprichada: "a horta colhe quem ela quer".'],
    ['flower', 'Flor sem cheiro', 'Nos canteiros, as flores são perfeitas e não têm cheiro nenhum. As abelhas que pousam nelas não levantam voo de novo.'],
    ['roots', 'Raiz com anel', 'Uma raiz grossa atravessa o chão da estufa. Ela cresceu em volta de uma pulseira de cobre da Arca, que ainda tem um nome gravado.'],
    ['journal', 'Caderno da jardineira', 'Celina anotou: "Dia 1: achei a semente no Pântano, quente como um ovo. Dia 9: brotou. Dia 30: me pediu que eu não contasse. Dia 31: eu não conto."'],
    ['toolbox', 'Machado lascado', 'O machado do galpão tem o fio lascado e seiva seca, vermelha como sangue velho. Alguém tentou cortar a árvore e desistiu no terceiro golpe.'],
    ['rope', 'Corda na cisterna', 'Uma corda nova desce para a cisterna seca. Embaixo se ouve um som abafado e regular, como um coração atrás de uma porta.'],
    ['paper', 'Bilhete no banco', 'Escrito com carvão, no banco: "Eles sorriem o dia inteiro. Perguntei a meu pai do que ele ri. Ele disse: de nada. Ele nunca disse nada".'],
    ['bone', 'Ossinhos no composto', 'No monte de compostagem, entre cascas e folhas, ossinhos de ratos e de corvos, limpos demais. Nada apodrece aqui: é tudo levado para baixo.'],
  ],
  cz_fazenda: [
    ['paper', 'Folheto no ponto', 'Um folheto colado no ponto, de letras redondas: "Cansado da Zona? Venha jantar com a Família Feliz! Comida farta, cama limpa." Há um mapa desenhado à mão até a cerca branca.'],
    ['photo', 'Retrato de família', 'Na sala, um retrato da família: pai, mãe, vovó, os filhos. Atrás da moldura, outros retratos, de outras famílias, com as mesmas poses e a mesma sala.'],
    ['bone', 'Coleira sem cão', 'No canil, uma prateleira de coleiras com nomes de cães. E outras coleiras, maiores, com nomes de gente.'],
    ['journal', 'Livro de visitas', 'O livro de visitas do celeiro tem dezenas de assinaturas. Nenhuma tem data de saída. A última é de um mutante da Arca, que vocês reconhecem.'],
    ['chain', 'Gancho limpo', 'No defumadouro, ganchos polidos e um avental pendurado. Cheira a fumaça doce e a outra coisa que ninguém quer nomear.'],
    ['paper', 'Bilhete na piscina', 'Boiando na piscina, um bilhete numa garrafa: "Não comam o assado. Não durmam no quarto de hóspedes. Saiam antes de a Vovó cantar."'],
    ['photo', 'Fotos das férias', 'No trailer, fotos de "férias" em lojas abandonadas: a família sorri na frente de vitrines vazias, com sacolas cheias de coisas que não servem para nada.'],
    ['flower', 'Horta perfeita', 'A horta da Vovó é adubada com algo que deixa as abóboras enormes. Debaixo de uma delas, um botão de casaco da Arca.'],
  ],
};

// the written finds under the surface: [floor][clue]
export const DEEP = {
  cz_saurios: [
    ['O casco por dentro é quente e úmido. Nas paredes dos beliches, os sáurios pintaram com lodo uma história: a Mãe-Casco chegando na tempestade, e eles saindo da água para recebê-la.',
      'Um diário de bordo em plástico, legível: a tripulação abandonou o navio "por ordem de quarentena". A última anotação pede que quem achar "não abra os tubos de proa".',
      'Preso entre as algas da popa, um pirata afogado ainda segura um saco de ferramentas. No bolso, um bilhete: "entra pelo rombo, pega um ovo, sai antes da maré. Fácil." Não foi.',
      'Na parede do rancho, riscos de garra fazem uma tabela: peixes pescados por dia, ovos chocados por lua. As últimas luas têm menos ovos. Ao lado, um desenho de jangada riscado com raiva.'],
    ['O reator ainda aquece o porão. Uma poça verde borbulha no chão. Os sáurios trazem os ovos para cá nas noites frias, e os filhotes nascem com escamas que brilham.',
      'Na água do porão boia uma caixa de munição selada, com o símbolo de uma caveira e um peixe. Dentro, cartuchos secos: alguém guardou isso aqui para o dia em que a Mãe-Casco precisasse lutar.'],
  ],
  cz_oraculo: [
    ['Tubos de vidro com líquido âmbar correm do chão até a cadeira. Etiquetas: "memória", "anos", "tecido". Alguns estão quase cheios.',
      'Um crachá de plástico, de antes: um rosto jovem e sorridente, o mesmo rosto do Oráculo, sem os fios. Função: "técnico de sustentação". Turno: "indefinido".',
      'Na cápsula esquecida, um esqueleto de jaleco segura um bilhete: "Se o Ovo acordar sozinho, não o deixem perguntar. Deixem que vocês perguntem. Ele precisa de quem pague para continuar vivo".'],
  ],
  cz_semente: [
    ['Os casulos respiram em ritmo. Dentro deles, pessoas da Arca dormem sorrindo. Uma delas está ali faz tanto tempo que as raízes cresceram pelos dedos.',
      'O coração da Semente é uma bola de madeira viva, do tamanho de um homem, que bate. Ao redor, ofertas: frutas, brinquedos, um rádio da Arca ligado baixinho.',
      'Na galeria das oferendas, entre bonecos e flores, um bilhete com a letra da Celina: "Ela pediu só um de cada vez. Eu escolhi os que ninguém ia sentir falta. Errei: todo mundo sente falta de alguém".'],
  ],
  cz_fazenda: [
    ['Uma parede de facas, limpas, em ordem de tamanho. Em cada cabo, uma marca de traço: uma por "jantar". Contando, são mais de cem.',
      'Um caderno de receitas da Vovó. Ao lado de cada receita, o nome de quem "veio jantar" e de onde veio. Três nomes são da Arca do Povo.',
      'Na câmara fria, um mapa desenhado a giz na porta: a estrada, a cerca branca e uma seta para a Arca, com a frase "próxima visita: muitas bocas".'],
  ],
};
