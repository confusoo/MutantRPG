// The Arca's new districts (south of the old camp and across the river), as
// one list of hand-placed scenery shared by the map build and the browser:
// scripts/world/layouts.mjs stamps the footprint of every solid piece on the
// tiles ('J' blocks walking and sight, 'Q' blocks walking) and adds an
// invisible prop there that carries the look / shop / act fields; the browser
// (public/ark-art.js) paints the picture over the ground, public/ark-anim.js
// moves the smoke, lamps and washing, and public/night.js lights it at night.
// Coordinates are cells of the 176 × 144 atlas map. The original 128 × 96
// camp keeps its own props (public/camp.js); the "old camp" sections below only
// add shacks, lines and signs on free ground between them, never over a camp
// prop, a resident, a district anchor or an interactive spot (ark-spots.js).

// how much each kind is in the way: 2 walking and sight, 1 walking, 0 nothing
export const SOLID = {
  shack: 2, bar: 2, watertower: 2, crane: 2, scaffold: 2, containers: 2, fieldtent: 2, hut: 2,
  stall: 1, coop: 1, scrap: 1, engines: 1, smokestack: 1, catcher: 1, arcade: 1, board: 1,
  jukebox: 1, pump: 1, memorial: 1, bench: 1, rack: 1, firepit: 1, kiln: 1, totem: 1,
};

const L = (t, d) => ({ t, d });

// [kind, x, y, w, h, variant, extra]
export const SCENE = [
  // ------------------------------------------------ south district (inside the palisade)
  // Mercado do Rio: stalls around a trodden square, a bar on its east side
  ['stall', 67, 112, 3, 2, 0, { shop: 'sucata', look: L('Banca da sucata', 'Parafusos separados por tamanho em latas de conserva. Um cartaz avisa: "PESAMOS NA HORA".') }],
  ['stall', 72, 112, 3, 2, 1, { shop: 'feira', look: L('Banca da feira', 'Panos, cordas, potes, pilhas que talvez funcionem. O dono jura que tudo "veio de antes".') }],
  ['stall', 86, 112, 3, 2, 2, { look: L('Banca das sementes', 'Saquinhos de pano com sementes, cada um com um nome bordado à mão: "abóbora boa", "milho teimoso".') }],
  ['stall', 91, 112, 3, 2, 3],
  ['stall', 69, 120, 3, 2, 3, { look: L('Banca do peixe seco', 'Peixes abertos ao sol em varais de arame. O cheiro chega antes da banca.') }],
  ['stall', 75, 120, 3, 2, 0],
  ['stall', 88, 120, 3, 2, 1],
  ['bar', 97, 119, 6, 4, 0, { shop: 'birita', look: L('Boteco da Margem', 'Garrafas de vidro verde na prateleira e um balcão feito de porta de geladeira. Alguém canta desafinado lá dentro.') }],
  ['jukebox', 104, 121, 1, 1, 0, { act: 'jukebox', look: L('Vitrola de lata', 'Uma caixa de som remendada com fita, ligada a uma bateria de carro. Ainda tem um disco preso.') }],
  ['arcade', 66, 113, 1, 1, 0, { act: 'egg', look: L('Fliperama morto', 'Um gabinete de jogo do mundo antigo. A tela rachada ainda mostra o fantasma de um placar: 999990.') }],
  ['board', 80, 111, 1, 1, 0, { act: 'board', look: L('Mural de recados', 'Papéis presos com pregos tortos: trocas, desaparecidos e um mapa rabiscado do rio.') }],
  ['pump', 83, 119, 1, 1, 0, { act: 'well', look: L('Bomba da praça', 'Uma bomba manual de ferro, alavanca polida de tanto uso. A água sai turva e depois clareia.') }],
  ['firepit', 80, 120, 1, 1, 0],
  ['bench', 84, 121, 2, 1, 0],
  // lanes of shacks between the houses and the square
  ['shack', 38, 111, 5, 3, 0, { look: L('Barraco de zinco', 'Chapas de três cores pregadas umas sobre as outras. Uma lata de tinta faz as vezes de chaminé.') }],
  ['shack', 45, 111, 4, 3, 1],
  ['shack', 51, 111, 5, 3, 2],
  ['shack', 30, 120, 4, 3, 3],
  ['shack', 36, 121, 5, 3, 4],
  ['coop', 42, 122, 2, 2, 0, { look: L('Galinheiro', 'Galinhas magras e uma de três pernas que manda em todas.') }],
  ['shack', 6, 137, 4, 3, 1],
  ['shack', 12, 136, 5, 3, 2],
  ['shack', 19, 137, 4, 3, 0],
  ['scrap', 25, 137, 3, 2, 0, { look: L('Monte de sucata', 'Calotas, molas, um carrinho de bebê sem rodas. Tudo isso ainda vai virar alguma coisa.') }],
  ['shack', 30, 137, 5, 3, 3],
  ['shack', 37, 137, 4, 3, 4],
  ['smokestack', 43, 138, 1, 1, 0],
  ['shack', 98, 101, 4, 3, 2],
  ['catcher', 103, 101, 2, 2, 0, { look: L('Coletor de chuva', 'Uma lona esticada em funil sobre dois tambores. Nos dias de chuva é a casa mais rica da rua.') }],
  ['shack', 98, 106, 5, 3, 0],
  ['catcher', 104, 106, 2, 2, 1],
  ['shack', 86, 137, 4, 3, 1],
  ['shack', 92, 137, 5, 3, 3],
  ['scrap', 99, 138, 3, 2, 1],
  ['kiln', 98, 132, 2, 2, 0, { look: L('Forno de barro', 'Um forno redondo de barro e tijolo quebrado. Dentro, o pão da semana e uma batata esquecida.') }],
  // the water tower beside the Reserva, and the corral's pen east of the barn
  ['watertower', 78, 131, 4, 4, 0, { shop: 'agua', look: L('Caixa d\'água', 'Um tanque enferrujado sobre pernas de trilho de trem. O nível está marcado a giz no costado: "AINDA DÁ".') }],
  ['totem', 26, 116, 1, 1, 0, { act: 'egg', look: L('Anão de jardim', 'Um anão de gesso sem nariz guarda o monte de composto. Alguém pintou nele um bigode e uma faixa de "XERIFE".') }],
  // the fishermen's bank outside the east wall
  ['hut', 112, 104, 4, 3, 0, { look: L('Cabana dos pescadores', 'Redes, boias de garrafa PET e um calendário de marés feito com pregos na parede.') }],
  ['rack', 112, 102, 3, 1, 0, { look: L('Varal de peixe', 'Peixes abertos secando ao vento. Um deles tem olhos demais, mas ninguém comenta.') }],
  ['rack', 113, 109, 3, 1, 1],

  // ------------------------------------------------ east district
  ['scaffold', 147, 12, 3, 3, 0, { act: 'scope', look: L('Torre do observatório', 'Andaimes amarrados com arame sustentam uma antena parabólica virada para o leste. Um banquinho no alto, e um binóculo preso por corrente.') }],
  ['containers', 160, 35, 6, 2, 0, { look: L('Contêineres do Arquivo', 'Contêineres empilhados, cheios de caixas de papel numeradas. Um cadeado novo em cada porta.') }],
  ['containers', 166, 35, 5, 2, 1],
  ['crane', 166, 40, 3, 3, 0, { look: L('Guindaste da oficina', 'Uma treliça soldada de restos de poste, com um motor de caminhão pendurado na corrente.') }],
  ['bench', 160, 43, 2, 1, 1, { shop: 'oficina', look: L('Bancada da oficina', 'Morsa, limas e um rádio sem tampa. Sobre a bancada, uma placa: "CONSERTA-SE QUASE TUDO".') }],
  ['engines', 161, 49, 4, 2, 0, { look: L('Pátio dos motores', 'Blocos de motor alinhados como lápides, cada um com o nome do veículo de onde saiu.') }],
  ['scrap', 166, 52, 4, 2, 2],
  ['fieldtent', 157, 76, 7, 3, 0, { shop: 'enfermaria', look: L('Tenda da enfermaria', 'Lona desbotada com uma cruz quase apagada. Macas de cano e lençóis fervidos ao sol.') }],
  ['memorial', 160, 111, 6, 1, 0, { act: 'grave', look: L('Muro dos ausentes', 'Fotos desbotadas, nomes escritos a carvão e velas que alguém sempre reacende.') }],
  ['shack', 133, 21, 4, 3, 0],
  ['shack', 139, 22, 5, 3, 1],
  ['shack', 133, 28, 5, 3, 2],
  ['coop', 140, 28, 2, 2, 1],
  ['shack', 133, 55, 4, 3, 3],
  ['shack', 139, 56, 5, 3, 4],
  ['smokestack', 145, 55, 1, 1, 1],
  ['shack', 133, 62, 5, 3, 0],
  ['shack', 140, 63, 4, 3, 2],
  ['shack', 132, 93, 4, 3, 1],
  ['shack', 138, 94, 5, 3, 3],
  ['catcher', 144, 93, 2, 2, 0],
  ['shack', 160, 9, 5, 3, 4],
  ['shack', 166, 10, 4, 3, 0],
  ['shack', 164, 81, 5, 3, 2],
  ['scrap', 141, 113, 3, 2, 0],
  ['firepit', 147, 85, 1, 1, 0],

  // ------------------------------------------------ old camp (x < 128, y < 96)
  // zinc shacks put up between the tents, mostly on the old burnt patches
  ['shack', 9, 7, 5, 3, 0, { look: L('Barraco da horta', 'Chapas de zinco sobre um esqueleto de cano. Na porta, enxadas penduradas por tamanho.') }],
  ['shack', 57, 6, 5, 3, 1],
  ['shack', 89, 19, 5, 3, 2],
  ['shack', 107, 18, 4, 3, 3],
  ['shack', 55, 24, 5, 3, 4],
  ['shack', 33, 30, 4, 3, 0],
  ['shack', 47, 29, 5, 3, 1, { look: L('Barraco dos curativos', 'Lençóis fervidos secam no telhado. Lá dentro, alguém conta ataduras em voz alta.') }],
  ['shack', 95, 32, 5, 3, 2],
  ['shack', 28, 38, 5, 3, 3],
  ['shack', 7, 47, 5, 3, 0],
  ['shack', 81, 45, 4, 3, 1],
  ['shack', 73, 63, 4, 3, 2, { look: L('Barraco do sapateiro', 'Botas de cinco tamanhos e uma de três dedos esperam conserto na janela.') }],
  ['shack', 61, 68, 5, 3, 3],
  ['shack', 74, 81, 4, 3, 4],
  ['shack', 66, 90, 5, 3, 0],
  ['shack', 35, 89, 5, 3, 1],
  ['shack', 16, 83, 4, 3, 2],
  ['shack', 2, 25, 4, 3, 3],
];

// non-solid dressing drawn on the ground: [kind, x, y, variant, extra]
export const DECOR = [
  ['tires', 23, 110, 0], ['tires', 33, 117, 1], ['tires', 56, 114, 2], ['tires', 137, 26, 0], ['tires', 146, 66, 1], ['tires', 137, 98, 2],
  ['tires', 10, 133, 1], ['tires', 90, 141, 0],
  ['sign', 64, 99, 0, { text: ['MERCADO', 'DO RIO'], look: L('Placa', '"MERCADO DO RIO ↓  ÁGUA →". Pintada à mão, com uma seta corrigida duas vezes.') }],
  ['sign', 113, 116, 1, { text: ['TRAVESSIA'] }],
  ['sign', 132, 116, 2, { text: ['MARGEM', 'LESTE'] }],
  ['sign', 155, 98, 3, { text: ['MEMORIAL'] }],
  ['sign', 26, 101, 0, { text: ['HORTAS'] }],
  ['days', 64, 109, 0, { act: 'egg', look: L('Placa da contagem', '"ESTAMOS HÁ 3 DIAS SEM ATAQUE DA ZONA". O 3 foi riscado tantas vezes que a madeira afundou.') }],
  ['cots', 165, 75, 0], ['cots', 166, 78, 1],
  ['candles', 159, 112, 0], ['candles', 166, 112, 1], ['candles', 157, 106, 2],
  ['animals', 64, 131, 0], ['animals', 70, 135, 1], ['animals', 66, 137, 2],
  ['chickens', 40, 124, 0], ['chickens', 142, 30, 1],
  ['puddle', 61, 106, 0], ['puddle', 63, 121, 1], ['puddle', 151, 74, 2], ['puddle', 151, 30, 0], ['puddle', 94, 127, 1], ['puddle', 25, 112, 2],
  ['oil', 158, 46, 0], ['oil', 155, 52, 1], ['oil', 163, 53, 2], ['oil', 166, 47, 0],
  ['rubble', 14, 101, 0], ['rubble', 57, 122, 1], ['rubble', 108, 126, 2], ['rubble', 133, 46, 0], ['rubble', 170, 58, 1], ['rubble', 143, 117, 2],
  ['nets', 113, 107, 0], ['nets', 126, 102, 1],
  ['boat', 118, 101, 0], ['boat', 119, 108, 1], ['boat', 127, 110, 2],
  ['ferry', 147, 128, 0],
  ['cart', 77, 117, 0], ['cart', 153, 38, 1],
  ['crates', 95, 118, 0], ['crates', 70, 117, 1], ['crates', 166, 46, 2], ['crates', 151, 112, 0],
  ['barrels', 106, 118, 0], ['barrels', 96, 109, 1], ['barrels', 135, 34, 2], ['barrels', 157, 58, 0],
  // yards and leftovers on the open ground of both districts
  ['junk', 9, 96, 2], ['tires', 20, 100, 2], ['barrels', 49, 96, 2], ['tires', 69, 100, 2], ['junk', 76, 100, 0], ['barrels', 83, 96, 2],
  ['tires', 162, 97, 2], ['puddle', 1, 107, 2], ['puddle', 6, 102, 0], ['rubble', 69, 106, 2], ['barrels', 138, 104, 1], ['rubble', 152, 105, 2],
  ['junk', 6, 110, 1], ['barrels', 7, 116, 0], ['woodpile', 137, 117, 0], ['puddle', 148, 117, 0], ['woodpile', 157, 119, 2], ['woodpile', 170, 117, 2],
  ['rubble', 114, 121, 2], ['puddle', 155, 124, 1], ['woodpile', 2, 126, 0], ['woodpile', 25, 130, 0], ['barrels', 70, 127, 1], ['tires', 116, 127, 1],
  ['junk', 2, 133, 1], ['puddle', 2, 139, 1], ['tires', 128, 141, 1], ['tires', 154, 142, 0],
  ['barrels', 161, 2, 1], ['puddle', 133, 13, 1], ['tires', 159, 15, 1], ['junk', 132, 40, 2], ['tires', 145, 37, 1], ['woodpile', 149, 55, 2],
  ['tires', 147, 60, 1], ['puddle', 133, 70, 0], ['crates', 133, 79, 0], ['junk', 147, 81, 0], ['woodpile', 156, 83, 0], ['rubble', 171, 93, 1],
  ['stump', 113, 136, 1, { act: 'egg', look: L('Toco com machado', 'Um machado cravado fundo num toco velho. Gravado no cabo: "QUEM TIRAR, É DONO". Ninguém conseguiu ainda.') }],
  ['stump', 149, 8, 0, { look: L('Toco de árvore', 'Os anéis do toco contam mais anos que qualquer um na Arca. Alguém marcou à faca o ano em que chegou.') }],
  ['junk', 80, 139, 2, { act: 'egg', look: L('Perna de boneca', 'No meio da sucata, uma perna de boneca de plástico aponta para o céu. Alguém amarrou nela uma fita vermelha, como se fosse um troféu.') }],
  // old camp: hand-painted signposts at the crossings, pointing to the districts
  ['sign', 51, 46, 0, { text: ['← OFICINA', '↑ ARENA'], look: L('Placa de setas', 'Duas tábuas pregadas num cabo de vassoura. A seta da Oficina foi repintada; a da Arena, ninguém precisa.') }],
  ['sign', 76, 44, 1, { text: ['PRAÇA →', '↓ FEIRA'] }],
  ['sign', 66, 66, 3, { text: ['↓ PÁTIO', '← TOCAS'] }],
  ['sign', 65, 28, 1, { text: ['↑ ANCIÃO', 'ARQUIVO →'], look: L('Placa do caminho', 'Letras caprichadas, com sombra e tudo. Embaixo, menor: "FALE BAIXO PERTO DA TENDA".') }],
  ['sign', 24, 50, 2, { text: ['← MURALHAS'] }],
  ['sign', 96, 40, 0, { text: ['CAIS →'] }],
  ['junk', 12, 52, 1], ['woodpile', 13, 50, 0], ['barrels', 99, 36, 2], ['tires', 34, 34, 1], ['woodpile', 60, 9, 1], ['crates', 79, 49, 1],
];

// lines hung between two points: lights (bulbs) and washing
export const LINES = [
  ['lights', 66, 111, 95, 111], ['lights', 67, 119, 93, 119], ['lights', 66, 111, 67, 119], ['lights', 95, 111, 96, 117],
  ['lights', 158, 41, 166, 46], ['lights', 145, 100, 156, 100],
  ['laundry', 43, 114, 49, 115], ['laundry', 8, 135, 15, 135], ['laundry', 135, 25, 141, 26], ['laundry', 135, 60, 141, 60],
  ['laundry', 133, 97, 139, 98], ['laundry', 158, 81, 163, 81], ['laundry', 100, 105, 103, 105],
  // old camp: bulbs strung between the tents, washing beside the shacks
  ['lights', 56, 34, 68, 34], ['lights', 84, 50, 94, 50], ['lights', 38, 73, 45, 72], ['lights', 36, 47, 41, 44], ['lights', 52, 10, 55, 12],
  ['laundry', 9, 11, 13, 11], ['laundry', 28, 42, 33, 42], ['laundry', 62, 72, 66, 72], ['laundry', 89, 22, 93, 22],
];

// plank walks laid over the mud by the river, and the jetties
export const WALKS = [
  // [x, y, length, 'h'|'v']
  [116, 102, 4, 'h'], [116, 107, 4, 'h'], [112, 110, 2, 'v'],
];

// the crop plots south-west of the camp: [x, y, w, h, crop]
export const PLOTS = [[8, 104, 14, 10, 0], [8, 120, 14, 15, 1], [30, 124, 16, 11, 2], [74, 102, 22, 8, 3]];

// watchtowers stand on the 2 × 2 sandbag posts of the palisades
export const TOWERS = [[4, 98], [110, 98], [4, 140], [110, 140], [130, 4], [172, 4], [172, 120], [130, 120],
  // two more on the south district's north wall, watching over the old camp
  [42, 98], [88, 98]];

// the two palisades (x, y, w, h) as the layout builds them
export const WALLS = [[4, 98, 108, 44], [130, 4, 44, 118]];

// graffiti on the palisade: [x, y, text]
export const GRAFFITI = [
  [10, 98, 'A ARCA É NOSSA'], [40, 141, 'VOLTA LOGO TIÃO'], [72, 98, 'NÃO DÊ COMIDA AOS PORCOS'],
  [150, 4, 'FUI PESCAR'], [158, 121, 'OLHE O CÉU'], [86, 141, 'ZONA →'], [136, 121, 'SEM MEDO'],
];

// Is this the big atlas Arca (the scene's coordinates only make sense there)?
export const sceneOn = (cols, rows) => cols === 176 && rows === 144;

// the cells a scene piece covers
export function footprint([, x, y, w, h]) {
  const out = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push([x + i, y + j]);
  return out;
}

// Is the piece still on the map? A GM painting over its anchor removes it,
// like the camp's props.
export function pieceShown(p, tiles, cols) {
  const solid = SOLID[p[0]] || 0;
  if (!solid) return true;
  const ch = tiles[p[2] * cols + p[1]];
  return ch === (solid === 2 ? 'J' : 'Q');
}

// Warm lights at night: [x, y, radius, kind] (kinds of public/night.js)
export function sceneLights(tiles, cols) {
  const out = [];
  for (const p of SCENE) {
    if (!pieceShown(p, tiles, cols)) continue;
    const [k, x, y, w, h] = p;
    if (k === 'shack' || k === 'hut') out.push([x + w / 2, y + h + 0.3, 2.1, 'window']);
    else if (k === 'bar') out.push([x + w / 2, y + h + 0.2, 4.2, 'market']);
    else if (k === 'stall') out.push([x + w / 2, y + h - 0.2, 3.4, 'market']);
    else if (k === 'firepit') out.push([x + 0.5, y + 0.6, 5.2, 'fire']);
    else if (k === 'fieldtent') out.push([x + w / 2, y + h + 0.2, 3.6, 'lamp']);
    else if (k === 'memorial') out.push([x + w / 2, y + 1.2, 2.6, 'window']);
    else if (k === 'kiln') out.push([x + 1, y + 1.6, 3.4, 'fire']);
    else if (k === 'scaffold') out.push([x + 1.5, y + 3.3, 3.2, 'lamp']);
    else if (k === 'bench' && p[6]?.shop) out.push([x + 1, y + 1, 3.6, 'lamp']);
  }
  for (const [x, y] of TOWERS) out.push([x + 1, y + 1.2, 5, 'lamp']);
  for (const [k, x1, y1, x2, y2] of LINES) {
    if (k !== 'lights') continue;
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 6));
    for (let i = 0; i <= n; i++) out.push([x1 + ((x2 - x1) * i) / n + 0.5, y1 + ((y2 - y1) * i) / n + 0.6, 3, 'lamp']);
  }
  // a lamp over the door of every house and hall (doors as layouts.mjs builds them)
  for (const [x, y] of [[43, 107], [52, 107], [104, 136], [136, 72], [136, 84], [160, 90], [90, 126], [26, 107], [155, 45], [156, 67], [54, 128], [158, 103], [156, 27], [140, 17]]) out.push([x + 0.5, y + 0.5, 2.8, 'lamp']);
  // the workshop works late: its skylights glow
  for (const x of [139, 144, 149]) out.push([x, 46, 2.6, 'window']);
  // torches at the gates
  for (const [x, y] of [[61, 99], [68, 99], [110, 111], [110, 117], [129, 110], [129, 116], [147, 122], [153, 122], [23, 99], [28, 99]]) out.push([x + 0.5, y + 0.2, 4.6, 'torch']);
  return out;
}
