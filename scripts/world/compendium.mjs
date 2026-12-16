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
    m.fill(0, 0, 20, 88, (x, y) => { if (x < 13 + Math.round(m.noise(0, y, 6) * 6)) m.put(x, y, m.noise(x, y, 4) > 0.6 ? '.' : ','); });
    m.scatter(0, 0, 22, 88, 'j', 0.08, (c) => c === ',' || c === '~');
    m.scatter(0, 0, 16, 88, 'o', 0.03, (c) => c === ',');
    // the island
    m.blob(72, 46, 42, 34, (x, y, d) => m.put(x, y, d > 0.12 ? (m.noise(x, y, 5) > 0.66 ? '.' : m.noise(x, y, 3) > 0.7 ? '"' : ',') : '~'), 0.3, 7);
    m.blob(104, 26, 10, 9, (x, y, d) => m.put(x, y, d > 0.2 ? 'o' : '.'), 0.45, 3); // the rocky east point
    m.scatter(30, 10, 86, 72, 'j', 0.05, (c) => c === '~');
    m.scatter(34, 14, 80, 64, 'o', 0.02, (c) => c === ',');
    // the ford: a line of stepping stones and a sand bar out to the island
    m.stroke([[14, 46], [22, 44], [30, 47], [34, 46]], 4, (x, y) => m.put(x, y, '~'));
    m.stroke([[14, 46], [22, 44], [30, 47], [34, 46]], 2, (x, y) => m.put(x, y, m.noise(x, y, 2) > 0.5 ? 'o' : '.'));
    // a trail across the island from the ford to the village
    m.path([[34, 46], [44, 56], [58, 62], [74, 64], [90, 60]], 2, '.');
    m.path([[58, 62], [60, 30], [64, 20]], 2, '.');

    // the submarine: a long rusted hull lying east-west, its tower to the north
    const hx = 46, hy = 38, hw = 52, hh = 11;
    for (let y = hy; y < hy + hh; y++) for (let x = hx; x < hx + hw; x++) {
      const nx = (x + 0.5 - (hx + hw / 2)) / (hw / 2), ny = (y + 0.5 - (hy + hh / 2)) / (hh / 2);
      if (nx * nx * nx * nx + ny * ny <= 1) { m.put(x, y, 'U'); m.reserved.add(y * 120 + x); }
    }
    // the conning tower: a metal deck you can climb onto, with the hatch down
    m.rect(68, 34, 8, 6, 'U', true);
    m.rect(69, 35, 6, 4, 'x', true);
    m.put(71, 36, 'L');
    // a gangway of planks from the beach up to the tower (the tower's south side opens on it)
    m.rect(71, 39, 2, 1, 'x', true);
    for (let y = 40; y < 52; y++) { m.put(71, y, 'k'); m.put(72, y, 'k'); m.reserved.add(y * 120 + 71); m.reserved.add(y * 120 + 72); }
    // a breach in the stern, rusted open, that the pirates keep eyeing
    m.rect(93, 42, 3, 3, 'r', true);
    const sub = { name: 'Mãe-Casco', clue: { x: 70, y: 53 } };
    m.label(70, 33, 'Mãe-Casco');
    m.spot('sign', 74, 52, { look: { t: 'Marcas na areia', d: 'Pegadas de três dedos e o rastro largo de uma cauda arrastada vão e voltam da escada de tábuas até o casco.' } });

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
    m.spot('cage', 66, 20, { look: { t: 'Gaiola de redes', d: 'Uma gaiola feita de rede de pesca e vergalhão. Dentro, escamas soltas e um prato de peixe podre. Alguém pequeno esteve preso aqui há pouco.' } });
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
      stairs: { x: 71, y: 36 },
      anim: [['waves', 0, 0, 120, 88, 0], ['beacon', 106, 24, 1, 1, 0], ['steam', 94, 43, 1, 1, 0], ['nest', 84, 70, 1, 1, 0]],
      npcs: [[56, 66, 'matriarca'], [40, 64, 'xama'], [78, 66, 'kesh'], [74, 70, 'hssiv'], [56, 24, 'marola'], [62, 22, 'bicodelata']],
      below: [
        {
          name: 'Convés da Mãe-Casco',
          build(b) {
            // the hull from inside: a corridor of compartments, the tower's ladder in the middle
            b.building({ env, name: '', x: hx + 2, y: hy + 1, w: hw - 4, h: hh - 2, wall: 'U', floor: 'x', layout: 'corridor', span: 6, door: 'none', windows: false, props: ['bed', 'locker', 'pipe', 'valve', 'lamp', 'gauge'] });
            // the inside of the tower, open down into the hull
            b.rect(68, 34, 8, 6, 'U', true);
            b.rect(69, 35, 6, 5, 'x', true);
            b.rect(71, 39, 2, 3, 'x', true);
            b.label(56, 39, 'Beliches');
            b.label(71, 39, 'Sala do Periscópio');
            b.label(88, 39, 'Câmara dos Ovos de Ferro');
            b.label(52, 47, 'Rancho');
            for (const x of [85, 89]) b.prop('tank', x, 45, 2, 2, 1);
            b.spot('scope', 73, 37, { look: { t: 'Periscópio', d: 'O periscópio ainda gira. Pela lente rachada se vê a praia inteira, e a fogueira dos piratas ao norte.' } });
            return { up: { x: 71, y: 36 }, down: { x: 52, y: 41 }, clue: [{ x: 88, y: 43 }, { x: 60, y: 45 }] };
          },
        },
        {
          name: 'Casa das Máquinas',
          build(b) {
            b.building({ env, name: '', x: 47, y: 39, w: 22, h: 9, wall: 'U', floor: 'x', layout: 'split', door: 'none', windows: false, props: ['generator', 'engine', 'pipe', 'valve', 'gauge', 'battery'] });
            b.label(58, 38, 'Reator');
            for (const [x, y] of [[62, 44], [63, 44], [62, 45]]) b.put(x, y, 'R');
            return { up: { x: 52, y: 41 }, clue: [{ x: 64, y: 42 }] };
          },
        },
      ],
      belowAnim: [['reactor', 62, 44, 2, 2, 2], ['drip', 50, 40, 18, 6, 1]],
      belowNpcs: [[88, 43, 'ovos', 1]],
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
          b.building({ env, name: '', x: ex - 12, y: ey - 12, w: 25, h: 22, wall: '#', floor: 'I', layout: 'wings', door: 'none', windows: false, props: ['console', 'terminal', 'glass', 'battery', 'lamp'] });
          b.label(ex, ey - 13, 'Câmara do Oráculo');
          b.prop('chair', ex, ey - 9, 1, 1, 4); b.prop('console', ex - 2, ey - 10, 1, 1, 2); b.prop('console', ex + 2, ey - 10, 1, 1, 3);
          b.spot('console', ex + 3, ey - 6, { look: { t: 'Painel de luzes', d: 'Uma parede de luzes que piscam em ondas lentas, como respiração. Quando o Oráculo fala, elas param.' } });
          return { up: { x: ex, y: ey + 5 }, clue: [{ x: ex - 9, y: ey }, { x: ex + 9, y: ey }] };
        },
      }],
      belowAnim: [['lights', ex - 11, ey - 11, 23, 20, 1]],
      belowNpcs: [[ex, ey - 5, 'oraculo', 1], [ex - 7, ey + 2, 'zelador', 1]],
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
          b.blob(42, 50, 22, 16, (x, y, d) => b.put(x, y, d > 0.12 ? (b.noise(x, y, 2) > 0.78 ? 'o' : '.') : 'X'), 0.45, 3);
          b.blob(52, 32, 10, 8, (x, y, d) => b.put(x, y, d > 0.12 ? '.' : 'X'), 0.35, 3);
          b.stroke([[30, 60], [42, 50], [52, 34]], 3, (x, y) => b.put(x, y, '.'));
          for (const [x, y] of [[36, 46], [40, 58], [48, 54], [56, 44], [46, 40], [34, 54]]) b.prop('roots', x, y, 1, 1, (x + y) % 10);
          for (const [x, y] of [[44, 46], [38, 50], [52, 56]]) b.prop('sack', x, y, 1, 1, 7);
          b.label(52, 25, 'Coração da Semente');
          b.label(42, 42, 'Casulos');
          return { up: { x: 30, y: 60 }, clue: [{ x: 45, y: 47 }, { x: 52, y: 33 }] };
        },
      }],
      belowAnim: [['heart', 52, 31, 1, 1, 1], ['pollen', 30, 30, 34, 32, 1]],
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
    for (let x = 76; x < 84; x++) m.prop('rope', x, 34, 1, 1, 0);
    m.prop('sack', 78, 35, 1, 1, 2); m.prop('sack', 82, 35, 1, 1, 4);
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
          b.building({ env, name: '', x: 40, y: 52, w: 20, h: 14, wall: '#', floor: 'x', layout: 'cells', door: 'none', windows: false, props: ['chain', 'barrel', 'crate', 'bone', 'skull'] });
          b.label(50, 51, 'Despensa');
          return { up: { x: 47, y: 58 }, clue: [{ x: 56, y: 55 }, { x: 43, y: 62 }] };
        },
      }],
      belowAnim: [['drip', 41, 53, 18, 12, 1]],
      belowNpcs: [[54, 62, 'presos', 1]],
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
    ['O casco por dentro é quente e úmido. Nas paredes, os sáurios pintaram com lodo uma história: a Mãe-Casco chegando na tempestade, e eles saindo da água para recebê-la.',
      'Um diário de bordo em plástico, legível: a tripulação abandonou o navio "por ordem de quarentena". A última anotação pede que quem achar "não abra os tubos de proa".'],
    ['O reator ainda aquece a casa das máquinas. Uma poça verde borbulha no chão. Os sáurios trazem os ovos para cá nas noites frias, e os filhotes nascem com escamas que brilham.'],
  ],
  cz_oraculo: [
    ['Tubos de vidro com líquido âmbar correm do chão até a cadeira. Etiquetas: "memória", "anos", "tecido". Alguns estão quase cheios.',
      'Um crachá de plástico, de antes: um rosto jovem e sorridente, o mesmo rosto do Oráculo, sem os fios. Função: "técnico de sustentação". Turno: "indefinido".'],
  ],
  cz_semente: [
    ['Os casulos respiram em ritmo. Dentro deles, pessoas da Arca dormem sorrindo. Uma delas está ali faz tanto tempo que as raízes cresceram pelos dedos.',
      'O coração da Semente é uma bola de madeira viva, do tamanho de um homem, que bate. Ao redor, ofertas: frutas, brinquedos, um rádio da Arca ligado baixinho.'],
  ],
  cz_fazenda: [
    ['Uma parede de facas, limpas, em ordem de tamanho. Em cada cabo, uma marca de traço: uma por "jantar". Contando, são mais de cem.',
      'Um caderno de receitas da Vovó. Ao lado de cada receita, o nome de quem "veio jantar" e de onde veio. Três nomes são da Arca do Povo.'],
  ],
};
