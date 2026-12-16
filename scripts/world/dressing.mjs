// Ground storytelling, landmarks and interactive spots of the atlas places
// (every map but the Ark). Runs after LAYOUTS and voices() in
// scripts/build-world.mjs, before the large props are placed. Everything is
// placed by hand; the helpers only refuse a square that is taken (a wall,
// another prop, a doorway lane, the arrival point, a written find) and then
// look for the nearest free one, so a dressing never blocks a door.
//
// Interactive objects follow the shared contract: `look: {t, d}` (PT-BR
// examine card), optional `act` ('radio' | 'board' | 'well' | 'jukebox' |
// 'grave' | 'scope' | 'egg').

import { PROP_INFO } from '../../public/world-art.js';
import { BLOCK } from '../../sector-rules.js';

// ground that can take a pool, a scorch or a trail (natural, paved, rubble)
const GROUND = new Set('.,;"dasorl_%~jubGP-pk'.split(''));
// squares PR 31 staged for Vozes da Arca: never touched here
const KEEP = {
  fabricas: [[53, 105, 22, 12], [135, 85, 31, 20]],
  ruinas_intactas: [[117, 62, 12, 10]],
};

function dressKit(m, env, out, start) {
  const keep = KEEP[env] || [];
  const clues = out.map((b) => b.clue);
  const doors = m.buildings.filter((b) => b.door).map((b) => b.door);
  const inBuilding = (x, y) => m.buildings.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const taken = (x, y) => m.details.some((d) => x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h);
  const cellOk = (x, y, inside, onWater) => {
    if (!m.inb(x, y)) return false;
    const ch = m.get(x, y);
    if (ch === 'w' ? !onWater : BLOCK.has(ch) || ch === 'L' || ch === 'H') return false;
    if (!inside && inBuilding(x, y)) return false;
    if (keep.some(([kx, ky, kw, kh]) => x >= kx && x < kx + kw && y >= ky && y < ky + kh)) return false;
    if (Math.abs(x - start.x) <= 3 && Math.abs(y - start.y) <= 3) return false;
    if (clues.some((c) => Math.abs(c.x - x) <= 1 && Math.abs(c.y - y) <= 1)) return false;
    if (doors.some((d) => x >= d.x - 2 && x <= d.x + 3 && y >= d.y - 2 && y <= d.y + 3)) return false;
    return !taken(x, y);
  };
  const fits = (type, x, y, w, h, o = {}) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (!cellOk(xx, yy, o.inside, o.water) || (o.on && !o.on.includes(m.get(xx, yy)))) return false;
    // a solid thing never seals a lane: keep a walkable ring around it
    if (PROP_INFO[type]?.solid && !o.tight) {
      let open = 0, all = 0;
      for (let xx = x - 1; xx <= x + w; xx++) for (const yy of [y - 1, y + h]) { all++; if (m.inb(xx, yy) && !BLOCK.has(m.get(xx, yy))) open++; }
      for (let yy = y; yy < y + h; yy++) for (const xx of [x - 1, x + w]) { all++; if (m.inb(xx, yy) && !BLOCK.has(m.get(xx, yy))) open++; }
      if (open < all - 2) return false;
    }
    return true;
  };
  const missed = [];
  // a prop at (x, y) or the nearest free square within r; extra fields merged in
  const put = (type, x, y, o = {}) => {
    const info = PROP_INFO[type];
    const w = o.w ?? info.w, h = o.h ?? info.h, v = o.v ?? (x * 3 + y) % 7;
    const r = o.r ?? 3;
    for (let d = 0; d <= r; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== d || !fits(type, x + dx, y + dy, w, h, o)) continue;
      const n = m.details.length;
      m.prop(type, x + dx, y + dy, w, h, v);
      if (m.details.length === n) continue;
      const rec = m.details.at(-1);
      if (o.look) rec.look = o.look;
      if (o.act) rec.act = o.act;
      return rec;
    }
    if (o.look || o.need) missed.push(`${env}: no room for ${type} near ${x},${y}`);
    return null;
  };
  // an interactive object: title, description, optional act kind
  const spot = (type, x, y, t, d, act, o = {}) => put(type, x, y, { ...o, look: { t, d }, ...(act ? { act } : {}) });
  // paint a patch of ground tiles, only over open ground
  const patch = (cx, cy, rx, ry, paint, rough = 0.35) =>
    m.blob(cx, cy, rx, ry, (x, y, depth) => {
      if (!GROUND.has(m.get(x, y)) || inBuilding(x, y) || taken(x, y)) return;
      if (keep.some(([kx, ky, kw, kh]) => x >= kx && x < kx + kw && y >= ky && y < ky + kh)) return;
      const ch = paint(depth, x, y);
      if (ch) m.put(x, y, ch);
    }, rough, 4);
  // a pool of the Rot: sick bubbling heart, dead earth and fungus round it
  // (one puddle sprite over Rot squares, so it reads as a pool and still bubbles)
  const rot = (cx, cy, rx, ry = rx, wet = false) => {
    patch(cx, cy, rx + 0.5, ry + 0.5, (d, x, y) => d > 0.35 ? (wet ? '%' : 's') : m.noise(x, y, 2) > 0.5 ? 'u' : null);
    const big = rx >= 2.5, pool = put('rotpool', cx - (big ? 1 : 0), cy - (big ? 1 : 0), { r: 2, w: big ? 3 : 2, h: 2, v: (cx + cy) % 3 });
    // the bubbling heart under the middle of the sprite
    if (pool) m.put(pool.x + Math.floor(pool.w / 2), pool.y + 1, 'R');
    return pool;
  };
  // a burn scar: ash in the middle, scorched rim
  const scorch = (cx, cy, rx, ry = rx, ash = false) => patch(cx, cy, rx, ry, (d, x, y) => (ash && d > 0.6 ? 'a' : d > 0.5 || (d > 0.05 && m.noise(x + 17, y, 1.5) > 0.45) ? 's' : null));
  // small things dropped along a line: every `step` squares, jittered off the line
  const trail = (pts, types, step = 3, o = {}) => {
    let k = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let s = 0; s < n; s += step) {
        const j = ((k * 7) % 3) - 1;
        const x = Math.round(x0 + ((x1 - x0) * s) / n) + (y0 !== y1 ? j : 0), y = Math.round(y0 + ((y1 - y0) * s) / n) + (x0 !== x1 ? j : 0);
        put(types[k % types.length], x, y, { r: 1, v: (k * 3 + 1) % 10, ...o });
        k++;
      }
    }
  };
  // a scavengers' camp that is no longer used: tents, cold fire, bedding
  const camp = (x, y, extra = []) => {
    for (const [dx, dy] of [[0, 0], [5, 1]]) if (cellOk(x + dx, y + dy) && cellOk(x + dx + 1, y + dy)) { m.put(x + dx, y + dy, 'D'); m.put(x + dx + 1, y + dy, 'D'); }
    put('ashpit', x + 3, y + 2, { r: 1, v: 1 });
    put('bedroll', x + 1, y + 2, { r: 1, v: 1 }); put('bedroll', x + 5, y + 3, { r: 1, v: 4 });
    extra.forEach((t, i) => put(t, x + 2 + (i % 3) * 2, y + 4 + Math.floor(i / 3), { r: 2 }));
  };
  // dead vehicles along a road: [type, x, y, v]
  const wrecks = (list) => { for (const [type, x, y, v = 8] of list) put(type, x, y, { v, r: 2 }); };
  // a sandbag wall with a gap (never across a road: authored beside it)
  const sandbags = (x, y, len, dir = 'h', gap = -1) => {
    for (let i = 0; i < len; i++) {
      if (i === gap || i === gap + 1) continue;
      const xx = dir === 'h' ? x + i : x, yy = dir === 'h' ? y : y + i;
      if (cellOk(xx, yy)) m.put(xx, yy, 'n');
    }
  };
  // give an object the layout already placed a look (and an act)
  const tag = (type, x, y, t, d, act, r = 4) => {
    const near = m.details.filter((q) => q.type === type && Math.abs(q.x - x) <= r && Math.abs(q.y - y) <= r)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (!near) { missed.push(`${env}: no ${type} to tag near ${x},${y}`); return null; }
    near.look = { t, d };
    if (act) near.act = act;
    return near;
  };
  return { put, spot, tag, patch, rot, scorch, trail, camp, wrecks, sandbags, cellOk, missed };
}

// ------------------------------------------------------------- the places
const PLACES = {
  campo(D, m) {
    // the family graves under the old tree by the canal
    D.spot('cross', 33, 47, 'Túmulos da família Vale', 'Três cruzes de tábua sob a árvore grande. Os nomes foram entalhados e repassados a faca muitas vezes, por alguém que voltava sempre.', 'grave');
    D.put('cross', 35, 47, { v: 3 }); D.put('cross', 37, 48, { v: 8 }); D.put('flower', 34, 49, { v: 6 });
    // the farm's chore board and the hand pump behind the house
    D.spot('sign', 56, 53, 'Quadro de tarefas', 'Um quadro-negro pregado na cerca: ORDENHAR · CONSERTAR A BOMBA · NÃO DEIXAR O CACHORRO NO SILO. A última linha foi riscada e reescrita várias vezes.', 'board', { v: 1 });
    D.spot('pump', 64, 64, 'Bomba manual da casa', 'A alavanca ainda sobe e desce. Depois de muito ranger, sai uma água ferruginosa com gosto de moeda.', 'well');
    // the orchard north-east: rows of fruit trees, some dead, a ladder and fallen crates
    for (let y = 4; y < 26; y += 3) for (let x = 116 + (y % 2); x < 142; x += 3) m.put(x, y, (x * 7 + y) % 9 === 0 ? 't' : 'T');
    D.put('ladder', 125, 14, { v: 2 }); D.put('crate', 128, 17, { v: 3 }); D.put('crate', 122, 8, { v: 9 }); D.put('stump', 131, 23, { v: 1 });
    D.spot('mannequin', 134, 11, 'Espantalho de terno', 'Um espantalho vestindo terno e gravata de verdade, com um crachá enferrujado: GERENTE DO MÊS. Os corvos parecem respeitá-lo.', 'egg', { v: 2 });
    // scarecrows still guard the fields
    for (const [x, y, v] of [[20, 18, 1], [52, 12, 3], [18, 80, 2], [100, 96, 4], [126, 38, 0]]) D.put('scarecrow', x, y, { v, r: 2 });
    // a crop circle in the eastern field: the flattened rings of something that landed, or not
    m.blob(125, 42, 7, 6, (x, y, d) => { const r = 1 - d; if ((r > 0.55 && r < 0.75) || (r > 0.12 && r < 0.28) || r < 0.04) m.put(x, y, 'a'); }, 0, 4);
    D.spot('stone', 125, 42, 'Círculos na plantação', 'Anéis perfeitos de capim deitado, todos no mesmo sentido. No centro, uma pedra lisa e morna ao toque, mesmo à noite. Ninguém do Campo admite ter feito isso.', 'egg', { v: 3, r: 0 });
    // a crop-duster came down south of the homestead: a furrow of wreckage ending in a burn scar
    D.scorch(80, 100, 5, 3);
    D.trail([[64, 92], [72, 96], [78, 100]], ['debris', 'wire', 'debris', 'tire'], 2);
    D.spot('planewreck', 78, 98, 'Avião agrícola caído', 'Um avião de pulverizar lavoura enterrou o nariz na terra. A asa de lona apodreceu até as costelas de madeira; o tanque de veneno vazou faz tempo e nada cresce num raio de dez passos.', null, { v: 8, r: 2 });
    D.put('skeleton', 84, 101, { v: 1 }); D.put('helmet', 76, 102, { v: 8 }); D.put('engine', 73, 97, { v: 9 });
    // the Rot got into the low corner of the south-east field
    D.rot(92, 90, 4, 3);
    D.spot('sign', 86, 92, 'Aviso pintado à mão', '"PODRE — NÃO COMA NADA DAQUI". A tinta é recente; alguém passou por aqui há poucas semanas.', null, { v: 8 });
    // another group's camp beside the silo, abandoned in a hurry
    D.camp(82, 44, ['sack', 'pan', 'bottle']);
    D.spot('paper', 88, 45, 'Marcas de giz', 'Riscos de giz na tábua: cinco dias contados, um desenho de silo com um X e a palavra "BICHO" sublinhada duas vezes.', 'board');
    // the tractor's radio, wired to a battery
    D.spot('radio', 22, 17, 'Rádio do trator', 'Um rádio arrancado do painel e ligado a uma bateria. Gira o botão e o chiado às vezes forma palavras.', 'radio', { v: 1 });
    // sluice wheels on the ditches, hay stacked by the barn
    for (const [x, y] of [[21, 33], [21, 62], [101, 73], [123, 58]]) D.put('valve', x, y, { r: 2 });
    for (const [x, y] of [[38, 92], [40, 90], [12, 90], [14, 88]]) D.put('hay', x, y, { r: 2, v: (x + y) % 5 });
    // more of the crash: the gouge it cut, the wing's fabric, the spilled poison drums
    m.stroke([[62, 90], [72, 96], [79, 100]], 2, (x, y) => { if (GROUND.has(m.get(x, y))) m.put(x, y, 'd'); });
    D.trail([[63, 91], [71, 95], [77, 99]], ['glass', 'debris', 'crate', 'wire'], 2);
    D.put('barrel', 76, 104, { v: 9 }); D.put('barrel', 85, 103, { v: 8 });
    // beehives at the orchard's edge, the farm's sign on the road in, cattle bones in the pasture
    for (const x of [111, 113, 115]) D.put('crate', x, 25, { v: 2, r: 1 });
    D.spot('crate', 117, 27, 'Colmeias', 'Caixas de abelha empilhadas na beira do pomar. Ainda zumbem por dentro, e as abelhas que saem têm o tamanho de um polegar.', 'egg', { v: 5 });
    D.spot('sign', 8, 52, 'Placa da estrada', 'FAZENDA VALE · LEITE FRESCO · OVOS · 2 KM. Alguém acrescentou a carvão: "NÃO TEM MAIS".', null, { v: 3 });
    for (const [t, x, y] of [['bone', 112, 88], ['skull', 114, 89], ['bone', 116, 87], ['bone', 113, 91], ['skull', 128, 72]]) D.put(t, x, y, { r: 1 });
    D.put('bicycle', 48, 72, { v: 8 }); D.put('bucket', 60, 72); D.put('teddy', 45, 71, { v: 8, look: { t: 'Urso de pelúcia', d: 'Encharcado e descosturado, sentado de frente para a casa como se esperasse alguém sair.' } });
  },

  cratera(D, m) {
    // the interrupted evacuation: a column of dead vehicles on the west road, luggage dropped as people ran
    D.wrecks([['car', 6, 62, 8], ['car', 12, 69, 9], ['bus', 16, 61, 9], ['car', 24, 69, 7], ['car', 31, 62, 8]]);
    D.trail([[4, 64], [30, 64]], ['sack', 'paper', 'crate', 'bottle', 'sack', 'photo'], 3);
    D.trail([[6, 68], [28, 68]], ['paper', 'sack', 'cup', 'bottle'], 4);
    D.spot('teddy', 20, 67, 'Ursinho na estrada', 'Um ursinho de pelúcia caído entre os carros, com uma etiqueta de bagagem amarrada no pescoço: "ÔNIBUS 3 — ASSENTO 14".', null, { v: 9 });
    D.put('skeleton', 27, 66, { v: 3 }); D.put('skeleton', 10, 66, { v: 8 });
    D.spot('sign', 66, 109, 'Ordem de evacuação nº 7', 'Folha plastificada pregada num poste: "Um volume por pessoa. Ônibus às 6h, 9h e 12h. Mantenham a calma." Alguém escreveu embaixo: o das 12h nunca chegou.', 'board', { v: 2 });
    // the rim is ringed with old warning signs
    for (const [x, y, v] of [[34, 30, 8], [126, 28, 9], [132, 100, 8], [30, 98, 9], [112, 116, 8]]) D.put('sign', x, y, { v, r: 2 });
    D.spot('sign', 96, 17, 'Placa de perigo', 'PERIGO · ÁREA DE IMPACTO · ENTRADA PROIBIDA. O trevo amarelo foi furado a tiros por alguém com boa pontaria e nenhum medo.', null, { v: 8 });
    // the observers' telescope and the probes still transmitting
    D.spot('scope', 86, 14, 'Luneta do posto', 'Uma luneta de latão aparafusada ao parapeito, apontada para o fundo da cratera.', 'scope', { v: 1 });
    D.spot('radio', 128, 18, 'Receptor das sondas', 'Um receptor de telemetria ligado a uma bateria de carro. A cada minuto, um bipe vem do fundo da cratera. Às vezes dois.', 'radio', { v: 2 });
    // a geologists' camp left half way down the slope
    D.camp(104, 28, ['toolbox', 'rope', 'lamp']);
    D.spot('journal', 108, 33, 'Caderno de campo', 'Amostras numeradas de 1 a 63. A partir da 40, a letra fica tremida. A última anotação diz apenas: "o vidro está quente por baixo".', null, { v: 1 });
    D.put('skeleton', 111, 31, { v: 1 });
    // a clock fused into the glass ring: the old age stopped in it
    D.spot('clock', 50, 48, 'Relógio no vidro', 'Um relógio de parede derretido dentro do vidro verde, ponteiros parados às 11h58. Quem volta aqui jura que da última vez marcava 11h57.', 'egg', { v: 8 });
    // the Rot seeps from the slope in small pools
    D.rot(58, 82, 2.5); D.rot(104, 72, 2); D.rot(66, 46, 2);
    D.trail([[78, 18], [64, 26], [90, 36]], ['debris', 'stone', 'rope'], 5);
  },

  deserto(D, m) {
    // a half-buried hoarding by the motorway: the old world's promise of a holiday
    D.spot('billboard', 14, 86, 'Outdoor soterrado', 'MOTEL MIRAGEM · PISCINA AQUECIDA · TV EM CORES · 3 KM. A areia de cinza já cobre metade das letras; a piscina do desenho continua azul.', null, { v: 7 });
    D.put('billboard', 140, 26, { v: 1 });
    // the gas station: a vending machine that still has power from somewhere
    D.spot('vending', 128, 49, 'Máquina de refrigerantes', 'A máquina ainda tem luz. Quando alguém se aproxima, uma lâmpada verde pisca e uma voz gravada diz "OBRIGADO, VOLTE SEMPRE". Nunca sai nada.', 'egg', { v: 2 });
    for (const [t, x, y] of [['tire', 122, 48], ['barrel', 138, 48], ['sign', 142, 50], ['hydrant', 124, 63]]) D.put(t, x, y, { r: 2 });
    for (const x of [131, 135, 139]) D.put('fuelpump', x, 47, { r: 1, v: x === 139 ? 8 : 1 });
    // a lost caravan across the northern dunes: bones and dropped loads, ending at the cart
    D.trail([[34, 30], [60, 27], [88, 28], [100, 32]], ['bone', 'sack', 'skull', 'pan', 'bone', 'bottle', 'crate'], 4);
    D.spot('skeleton', 103, 34, 'Fim da caravana', 'Dois esqueletos encostados um no outro, de costas para o vento. Entre eles, um cantil vazio e um mapa com a Arca marcada a lápis.', null, { v: 1 });
    D.put('skeleton', 105, 33, { v: 4 }); D.put('sack', 101, 36, { v: 9 });
    // the buried playground still has its swing
    D.spot('swing', 107, 85, 'Balanço', 'O balanço range sozinho quando o vento sopra do leste. No assento, riscado com prego: "EU VOLTO".', 'egg', { v: 8, tight: true });
    D.spot('sign', 72, 80, 'Quadro de horários', 'Partidas para cidades que não existem mais. Todos os horários estão riscados, menos um: 14h10, PLATAFORMA 2.', 'board', { v: 8 });
    D.put('antenna', 148, 89, { v: 1, r: 1 }); D.put('antenna', 146, 89, { v: 2, r: 1 });
    D.spot('radio', 147, 90, 'Estação de rádio', 'A antena ainda capta alguma coisa. Entre o chiado, uma voz repete números em ordem crescente.', 'radio', { v: 1 });
    // fused sand where something very hot landed
    D.patch(146, 78, 5, 3, (d) => (d > 0.3 ? 'G' : 'a'));
    D.put('debris', 144, 76); D.put('glass', 150, 80);
    // ash drifts against the buried roofs, things poking out of it
    D.trail([[8, 50], [20, 52]], ['debris', 'tire', 'bone'], 3);
    D.trail([[60, 52], [70, 54]], ['debris', 'paper', 'crate'], 3);
    D.trail([[30, 84], [42, 86]], ['tire', 'debris', 'skull'], 3);
    // roadside crosses along the motorway shoulder, mile markers, a barrier across the old exit
    for (const [x, y, v] of [[24, 101, 1], [57, 86, 8], [92, 69, 3], [112, 59, 9], [160, 39, 1]]) D.put('cross', x, y, { v, r: 2 });
    D.tag('cross', 57, 86, 'Cruzes de beira de estrada', 'Cruzes de tábua fincadas na cinza ao longo da rodovia, uma por quem não chegou. A mais nova tem um cantil pendurado.', 'grave', 3);
    for (const [x, y] of [[10, 94], [48, 76], [84, 60], [116, 44], [150, 30]]) D.put('sign', x, y, { v: 8, r: 2 });
    D.put('barrier', 60, 68, { v: 8 }); D.put('signal', 66, 66, { v: 9 });
  },

  fabricas(D, m) {
    // the chemical store leaked: corroded drums, an oily stain and the Rot that came with it
    D.rot(52, 74, 3, 2.5);
    D.patch(56, 82, 4, 2, (d) => (d > 0.3 ? 'P' : null));
    for (const [x, y, v] of [[56, 70, 9], [57, 76, 8], [49, 79, 9], [55, 80, 8]]) D.put('barrel', x, y, { v, r: 1 });
    D.spot('sign', 52, 69, 'Tambores corroídos', 'Tambores com a caveira do perigo químico, comidos de ferrugem até a borda. Em volta, o chão borbulha devagar e cheira a ovo podre.', null, { v: 8 });
    // the yard: a forklift left mid-lift, pallets, the shift clock
    D.put('forklift', 88, 44, { v: 8 }); D.put('crate', 91, 44, { v: 2 }); D.put('crate', 91, 46, { v: 9 }); D.put('crate', 86, 47, { v: 3 });
    D.put('skeleton', 89, 47, { v: 1 });
    D.spot('clock', 66, 38, 'Relógio de ponto', 'Um relógio de ponto num poste de ferro, ao lado do portão do pátio. Uma fileira de cartões ainda no suporte. O último foi marcado SAÍDA 17:02, com um bilhete grampeado: "até amanhã, pessoal".', 'egg', { v: 20 });
    D.spot('radio', 44, 52, 'Alto-falante do pátio', 'Um alto-falante de corneta no poste, os fios descendo até uma caixa aberta. Quando venta, ele estala como se fosse anunciar a troca de turno.', 'radio', { v: 1 });
    D.spot('sign', 38, 44, 'Mural do sindicato', 'Avisos sobrepostos: ASSEMBLEIA SEXTA · TURNO EXTRA SEM PAGAMENTO NÃO · PERDEU-SE UM GATO CINZA. O gato aparece em três avisos diferentes.', 'board', { v: 2 });
    // an old worker's grave in the yard, and a vending machine that gave up
    D.put('vending', 36, 30, { v: 8 }); D.put('trolley', 40, 31, { v: 8 });
    D.spot('locker', 40, 28, 'Armário de vestiário', 'Um armário arrastado para o pátio, a porta amassada. Dentro, uma foto de família na praia, um par de botas e um bilhete: "volto no turno da noite".', 'egg', { v: 4 });
    D.trail([[104, 54], [128, 56]], ['debris', 'tire', 'wire'], 4);
    D.trail([[20, 66], [34, 62]], ['crate', 'debris', 'pipe'], 4);
  },

  mata_densa(D, m) {
    // a hikers' camp in the southern clearing
    D.camp(56, 98, ['rope', 'pan', 'lamp']);
    D.spot('paper', 62, 102, 'Mapa de trilha', 'Um mapa de trilha plastificado com o percurso marcado em caneta vermelha. A linha para no meio da floresta, onde não há nada desenhado.', null, { v: 1 });
    // an old forest road ate a car: roots through the windows
    D.spot('car', 128, 100, 'Carro engolido', 'Um carro de passeio com raízes saindo pelas janelas e uma árvore crescendo pelo teto solar. No porta-luvas, óculos de sol e uma fita cassete sem caixa.', null, { v: 9 });
    D.put('vine', 127, 99, { v: 6 }); D.put('vine', 131, 101, { v: 6 }); D.put('roots', 126, 101, { v: 2 });
    // a ring of mushrooms in the northern clearing
    m.blob(80, 24, 4, 3, (x, y, d) => { if (d < 0.3 && ';,."'.includes(m.get(x, y))) m.put(x, y, 'u'); }, 0.1, 4);
    D.spot('mushroom', 80, 24, 'Anel de cogumelos', 'Um círculo perfeito de cogumelos claros. Quem pisa dentro ouve uma flauta muito longe — ou é o vento nos galhos ocos.', 'egg', { v: 3, r: 1 });
    // signposts at the trail junctions
    for (const [x, y] of [[48, 47], [42, 82], [106, 54], [22, 63]]) D.put('sign', x, y, { v: 3, r: 2 });
    D.spot('scope', 70, 54, 'Luneta dos vigias', 'Uma luneta presa a um poste, virada para o vale do rio.', 'scope', { v: 2 });
    D.spot('radio', 32, 52, 'Rádio do posto florestal', 'Um rádio de mesa com microfone de mão. A etiqueta diz CANAL 9 — EMERGÊNCIAS.', 'radio', { v: 1 });
    D.spot('stone', 100, 18, 'Pilha de pedras', 'Um marco de pedras empilhadas junto da cascata, cada uma com um nome riscado. As mais novas estão no topo.', 'grave', { v: 2 });
    // the Rot sits in the wet gully in the south
    D.rot(40, 118, 3, 2, true);
    D.trail([[20, 112], [36, 116]], ['bone', 'mushroom', 'skull'], 4);
  },

  mata_morta(D, m) {
    // cars that tried to outrun the fire, burned where they stopped
    D.wrecks([['car', 78, 48, 9], ['car', 90, 50, 8], ['truck', 99, 51, 9], ['car', 112, 58, 9]]);
    D.scorch(92, 51, 6, 3);
    D.spot('sign', 52, 56, 'Placa de risco de incêndio', 'Um semicírculo colorido de BAIXO a EXTREMO. O ponteiro está em EXTREMO — o calor soldou ele ali.', 'egg', { v: 8 });
    D.spot('scope', 69, 62, 'Luneta do posto de incêndio', 'Uma luneta de vigia de incêndio, ainda com o mapa de setores colado na base.', 'scope', { v: 8 });
    D.spot('cross', 100, 94, 'Cemitério dos animais', 'Cruzes pequenas com nomes de cães, gatos, um cavalo e uma galinha chamada Senhora. Alguém ainda traz pedras brancas para enfeitar.', 'grave', { inside: true, v: 1 });
    // embers of a fire nobody was meant to see: a camp in the ash
    D.camp(116, 22, ['bone', 'pan', 'sack']);
    D.spot('firebarrel', 122, 28, 'Tonel ainda morno', 'As cinzas no fundo do tonel ainda estão mornas. Quem acampou aqui saiu há menos de um dia.', null, { v: 0 });
    D.tag('bell', 66, 29, 'Sinos nas árvores', 'Sinos pendurados nos galhos mortos, todos virados para o norte. Tocam mesmo quando não há vento.', 'egg');
    // the Rot in the dead river's pools, and the burned hamlet's square
    D.rot(48, 72, 2); D.rot(40, 44, 2);
    D.scorch(118, 58, 5, 3);
    D.trail([[104, 56], [126, 58]], ['skeleton', 'debris', 'pan', 'debris'], 6);
    D.trail([[10, 52], [30, 55]], ['stump', 'bone'], 6);
  },

  matagal(D, m) {
    // the playground's swing, and a shopping-cart race track the local kids built in the bike shop's lot
    D.spot('swing', 74, 86, 'Balanço da praça', 'As correntes rangem num ritmo constante, como se alguém balançasse. Não há ninguém.', 'egg', { inside: true, v: 1, tight: true });
    D.put('teddy', 78, 88, { inside: true, v: 9 });
    // an oval of beaten earth round a hub of stacked tyres, the start line chalked across it
    for (let y = 70; y <= 88; y++) for (let x = 114; x <= 140; x++) {
      const r = Math.hypot((x - 127) / 11, (y - 79) / 7.5);
      if (r > 0.62 && r < 1.02 && ';"'.includes(m.get(x, y))) m.put(x, y, '.');
    }
    for (let a = 0; a < 12; a++) D.put('tire', Math.round(127 + Math.cos(a * 0.524) * 5), Math.round(79 + Math.sin(a * 0.524) * 2.6), { r: 0, v: 1 });
    for (let y = 71; y <= 74; y++) m.put(127, y, 'l');
    for (const [x, y, v] of [[125, 72, 0], [129, 73, 1], [138, 79, 3], [117, 82, 8]]) D.put('trolley', x, y, { v, r: 1 });
    D.spot('flag', 127, 70, 'Grande Prêmio do Carrinho', 'Uma linha de chegada pintada a giz e uma tabela de recordes num pedaço de papelão: "1º TICO — 3 VOLTAS. 2º TICO DE NOVO."', 'egg', { v: 2 });
    // a ring of garden gnomes facing the house, as if waiting for someone to come out
    for (let a = 0; a < 8; a++) D.put('gnome', Math.round(28 + Math.cos(a * 0.785) * 4), Math.round(90 + Math.sin(a * 0.785) * 2.5), { r: 0, v: a });
    D.spot('gnome', 28, 90, 'Roda de anões de jardim', 'Oito anões de jardim em círculo, todos virados para a casa. Quem passa de novo jura que eles se mexeram meio passo.', 'egg', { v: 9, r: 1 });
    // the school yard: a time capsule and the class drawings
    D.spot('capsule', 20, 29, 'Cápsula do tempo', 'Um cilindro de aço com uma plaquinha: "TURMA DO 4º ANO — ABRIR DAQUI A 50 ANOS". Os parafusos estão intactos. Alguém já tentou com uma pedra.', 'egg', { v: 1 });
    D.spot('sign', 34, 29, 'Mural da escola', 'Desenhos desbotados sob plástico: "O QUE EU QUERO SER QUANDO CRESCER". Bombeiro, astronauta, veterinária, "dono de um cavalo".', 'board', { v: 4 });
    // mailboxes at the gates, cars left in the drives and swallowed by hedge
    for (const [x, y] of [[9, 45], [33, 45], [67, 35], [93, 35], [9, 69], [117, 49]]) D.put('mailbox', x, y, { r: 1 });
    D.tag('mailbox', 9, 45, 'Caixa de correio', 'Cheia de folhetos de supermercado de uma promoção que acabou com o mundo. Leite pela metade do preço.', null, 2);
    D.wrecks([['car', 100, 46, 8], ['car', 74, 52, 9], ['car', 18, 86, 8]]);
    D.put('vine', 102, 47, { v: 6 }); D.put('bicycle', 46, 37, { v: 8 }); D.put('hydrant', 52, 42, { v: 1 });
    D.trail([[58, 34], [58, 64]], ['debris', 'paper'], 7);
  },

  pantano(D, m) {
    // the Rot in the stagnant mud banks
    D.rot(62, 46, 3, 2.5, true); D.rot(124, 76, 3, 2, true); D.rot(24, 86, 2.5, 2, true);
    // lanterns on the boardwalks
    D.trail([[4, 59], [26, 59], [52, 31], [100, 27]], ['lamp'], 9);
    D.trail([[30, 66], [40, 94], [80, 66]], ['lamp'], 10);
    // a mailbox standing in the water, flag up
    D.spot('mailbox', 74, 90, 'Caixa de correio na água', 'Uma caixa de correio fincada no meio do alagado, com a bandeirinha levantada. Dentro, uma carta seca, sem destinatário: "Ainda estamos aqui".', 'egg', { v: 3, r: 8, on: '~' });
    // a bathtub that serves as a boat, oars inside
    D.spot('bath', 24, 64, 'Banheira-barco', 'Uma banheira de ferro com dois remos dentro e o ralo tapado com uma rolha de cortiça. Foi pintada com um nome: CORAJOSA.', 'egg', { v: 8 });
    D.spot('radio', 116, 28, 'Rádio da estação de bombeamento', 'Um rádio de serviço com os botões gastos. Uma voz lê o nível da água em centímetros, sempre subindo.', 'radio', { v: 1 });
    D.spot('cross', 28, 98, 'Memorial da capela', 'Uma cruz de ferro saindo da lama, enfeitada com linhas de pesca e conchas. Os pescadores deixam o primeiro peixe aqui.', 'grave', { v: 2 });
    D.spot('sign', 66, 32, 'Tábua das marés', 'Riscos de faca numa tábua: cada risco, uma enchente. Os últimos estão bem perto um do outro.', 'board', { v: 8 });
    // nets drying on poles, a half-sunk car with reeds through it
    for (const [x, y] of [[48, 34], [56, 30], [12, 62], [110, 98]]) D.put('net', x, y, { r: 2 });
    D.put('car', 92, 74, { v: 9, r: 3 }); D.put('reeds', 95, 75);
    D.trail([[100, 40], [116, 56]], ['bone', 'reeds', 'skull'], 5);
  },

  povoado(D, m) {
    // the square: a well at the fountain, a phone booth that rings, market leftovers
    D.spot('bucket', 77, 66, 'Fonte da praça', 'O balde desce preso a uma corrente. A água do poço sob a fonte é fria e limpa — limpa demais para o Povoado.', 'well', { v: 1 });
    D.spot('phonebooth', 64, 60, 'Cabine telefônica', 'O telefone toca quando alguém passa. Quem atende ouve só uma respiração e, ao fundo, uma música de festa de aniversário.', 'egg', { v: 0 });
    D.trail([[70, 70], [90, 70]], ['crate', 'sack', 'bottle', 'trolley'], 4);
    D.put('signal', 99, 59, { v: 0 }); D.put('signal', 58, 69, { v: 2 });
    // benches and lamp posts round the fountain, a bandstand flag, pigeons' leftovers
    for (const [x, y] of [[73, 60], [83, 60], [72, 68], [84, 68]]) D.put('chair', x, y, { r: 1, v: 3 });
    for (const [x, y] of [[70, 56], [88, 56], [66, 66], [90, 72], [76, 74]]) D.put('lamp', x, y, { r: 1, v: 2 });
    D.put('flag', 78, 58, { v: 1 }); D.put('planter', 74, 64); D.put('planter', 82, 64); D.put('paper', 80, 70);
    // the birthday house: a family of mannequins at the table. Its east wall
    // stays whole (no rubble heap in it) and the family photo hangs on the
    // inner wall instead of lying on the floor.
    // The family sits clear of the inner doorway (x 89-90), so the east room
    // stays reachable and the build never has to knock a hole in the outer wall.
    for (const d of m.details) if (d.type === 'photo' && d.x === 85 && d.y === 30 && m.get(85, 29) === 'W') d.y = 29;
    D.put('table', 87, 25, { inside: true, r: 0, tight: true });
    D.spot('mannequin', 86, 25, 'Família à mesa', 'Quatro manequins com chapéus de festa sentados em volta de um bolo petrificado. Um deles está virado para a porta.', 'egg', { inside: true, v: 1, r: 0, tight: true });
    D.put('mannequin', 88, 25, { inside: true, v: 3, r: 0, tight: true }); D.put('mannequin', 85, 27, { inside: true, v: 4, r: 0, tight: true });
    // the bus stop on the south-west road, someone still waiting
    D.put('sign', 46, 88, { v: 4, r: 2 });
    D.spot('skeleton', 44, 90, 'Ponto de ônibus', 'Um esqueleto sentado no banco do ponto, de pernas cruzadas e com a passagem na mão. O ônibus das 7h15.', null, { v: 3 });
    D.spot('sign', 70, 52, 'Mural da Câmara', 'Editais desbotados: FESTA DA COLHEITA ADIADA · VACINAÇÃO OBRIGATÓRIA · PROIBIDO ALIMENTAR OS POMBOS. Por cima, folhas novas de quem passou depois.', 'board', { v: 2 });
    D.tag('cross', 126, 106, 'Cemitério', 'Fileiras de cruzes antigas. As da primeira fileira têm flores secas novas — alguém do Povoado ainda vem aqui.', 'grave');
    D.spot('bell', 97, 76, 'Sino da igreja', 'O sino caiu da torre e está emborcado no chão. Ainda dá um som grave quando se bate nele.', null, { v: 2 });
    for (const [x, y] of [[40, 66], [100, 54], [88, 92], [62, 82]]) D.put('hydrant', x, y, { r: 2 });
    D.wrecks([['car', 26, 68, 8], ['car', 120, 52, 9], ['car', 94, 106, 8]]);
    D.trail([[30, 52], [52, 50]], ['debris', 'paper'], 5);
  },

  ruinas_desabando(D, m) {
    // façades slumped into the street: debris fans in front of the open faces
    for (let x = 10; x < 37; x += 2) D.put(x % 4 ? 'debris' : 'crack', x, 23 + (x % 3), { r: 1, v: x % 10 });
    for (let y = 38; y < 49; y += 2) D.put('debris', 137 + (y % 3), y, { r: 1, v: y % 10 });
    // the avenue jammed with cars nobody will move
    D.wrecks([['car', 14, 61, 8], ['car', 32, 66, 9], ['car', 60, 61, 8], ['car', 96, 66, 7], ['car', 124, 61, 9], ['car', 140, 66, 8]]);
    D.spot('piano', 28, 27, 'Piano na calçada', 'Um piano caiu de algum andar alto e se abriu na calçada. Três teclas ainda tocam, e formam o começo de uma música que todo mundo parece conhecer.', 'egg', { v: 8 });
    D.spot('sign', 126, 89, 'Quadro dos bombeiros', 'Escala de plantão de uma semana que nunca acabou. Na última linha: "SE ALGUÉM LER ISSO, O CAMINHÃO 2 FUNCIONA".', 'board', { v: 2 });
    // a last stand at the overpass: sandbags, a barrier, the defenders still at it
    D.sandbags(28, 69, 10, 'v', 4);
    D.put('barrier', 30, 66, { v: 8 }); D.put('helmet', 30, 72); D.put('skeleton', 31, 75, { v: 1 }); D.put('skeleton', 30, 70, { v: 4 });
    D.spot('radio', 66, 54, 'Rádio da obra', 'Um rádio de obra amarelo, à prova de queda. Foi o que sobrou de pé no prédio.', 'radio', { v: 1 });
    D.scorch(86, 58, 4, 2); D.put('skull', 85, 57);
    D.spot('scope', 134, 18, 'Mirante da ponte', 'Um binóculo de moeda na cabeceira da ponte dos cabos, apontado para o centro da cidade.', 'scope', { v: 8 });
    D.spot('cross', 116, 90, 'Memorial dos bombeiros', 'Capacetes pendurados numa cruz de mangueira enrolada. Sete capacetes, sete nomes, e um oitavo prego vazio.', 'grave', { v: 1 });
    D.trail([[110, 20], [114, 30]], ['rope', 'wire', 'debris'], 3);
    D.trail([[2, 60], [158, 60]], ['lamp', 'debris', 'crack', 'glass'], 7, { v: 8 });
    D.trail([[46, 2], [46, 126]], ['debris', 'lamp', 'crack'], 8, { v: 5 });
    D.trail([[114, 40], [114, 126]], ['crack', 'debris', 'lamp'], 8, { v: 2 });
  },

  ruinas_deterioradas(D, m) {
    // supermarket carts spilled along the sidewalk
    D.trail([[84, 67], [94, 66], [104, 68], [112, 67]], ['trolley', 'crate', 'trolley', 'bottle'], 3);
    D.spot('vending', 61, 54, 'Máquina de lanches', 'A máquina ainda pisca uma luz fria. Só tem um pacote lá dentro, preso na espiral há duzentos anos.', 'egg', { v: 3 });
    // mannequins set out on the sidewalk outside the laundry, as if waiting for a bus
    for (const [x, y, v] of [[40, 67, 1], [42, 67, 2], [44, 67, 4]]) D.put('mannequin', x, y, { v, r: 1 });
    D.tag('mannequin', 42, 67, 'Manequins na calçada', 'Três manequins arrumados lado a lado na calçada, de roupa limpa e passada. Ninguém sabe quem lava a roupa deles.', 'egg', 2);
    D.spot('plate', 70, 57, 'Mesa dos noivos', 'Um bolo de casamento petrificado com os dois bonequinhos no topo, de mãos dadas. Os pratos estão postos para cem convidados.', 'egg', { v: 1 });
    D.spot('radio', 140, 56, 'Oficina de televisões', 'As televisões empilhadas na vitrine mostram chuvisco. Uma delas, às vezes, mostra um rosto.', 'radio', { v: 1 });
    D.spot('sign', 128, 68, 'Painel do metrô', 'Um painel de horários de letras giratórias, parado em PRÓXIMO TREM: —. As letras se mexem um pouco quando a terra treme.', 'board', { v: 4 });
    D.tag('poster', 36, 53, 'Cartaz da última sessão', 'Um cartaz desbotado de um filme de ficção sobre o fim do mundo. A estreia estava marcada para a semana seguinte.', null, 4);
    for (const [x, y] of [[26, 55], [76, 55], [124, 66], [10, 66]]) D.put('hydrant', x, y, { r: 1 });
    D.wrecks([['car', 40, 58, 8], ['car', 86, 61, 9], ['bus', 112, 57, 8]]);
    D.trail([[0, 100], [60, 100]], ['debris', 'trolley', 'debris', 'bone'], 9);
    // dead street lamps on both kerbs, shop glass blown out onto the pavement, potholes
    D.trail([[4, 55], [156, 55]], ['lamp', 'glass', 'crack'], 6, { v: 2 });
    D.trail([[2, 66], [158, 66]], ['crack', 'lamp', 'glass'], 7, { v: 5 });
    D.put('barrier', 100, 58, { v: 1 }); D.put('barrier', 103, 62, { v: 8 });
  },

  ruinas_encobertas(D, m) {
    D.spot('statue', 60, 46, 'Estátua de musgo', 'Uma estátua de um homem lendo, tão coberta de musgo que o livro virou um ninho. Um passarinho mora nele.', 'egg', { inside: true, v: 9 });
    // the theatre: a cast of mannequins still on stage
    for (const [x, y, v] of [[58, 79, 1], [62, 79, 2], [66, 79, 4], [70, 79, 0]]) D.put('mannequin', x, y, { inside: true, v, r: 1 });
    D.tag('mannequin', 62, 79, 'Elenco de manequins', 'Quatro manequins de figurino no palco, em pose de agradecimento. A plateia de trepadeiras não aplaude há muito tempo.', 'egg', 3);
    D.spot('cabinet', 102, 80, 'Gabinete de curiosidades', 'Gavetas etiquetadas à mão: TAMPINHAS · CHAVES SEM PORTA · DENTES DE LEITE (NÃO MEUS) · PEDRAS QUE PARECEM ROSTOS.', 'egg', { inside: true, v: 3 });
    D.spot('sign', 12, 28, 'Quadro da biblioteca', 'LIVROS DEVOLVIDOS FORA DO PRAZO PAGAM MULTA. Embaixo, outra letra: "devolvo quando o mundo voltar".', 'board', { v: 3 });
    D.wrecks([['car', 62, 27, 9], ['car', 112, 68, 8], ['bus', 140, 100, 9]]);
    D.put('vine', 64, 28, { v: 6 }); D.put('vine', 114, 69, { v: 6 });
    D.rot(30, 72, 2.5, 2, true);
    D.spot('radio', 150, 34, 'Rádio do laboratório', 'Um rádio coberto de esporos verdes. Ainda liga, e o chiado tem cheiro de terra molhada.', 'radio', { v: 1 });
    D.trail([[90, 108], [90, 124]], ['roots', 'debris', 'mushroom'], 4);
    D.trail([[2, 32], [158, 32]], ['lamp', 'vine', 'fern', 'crack'], 8, { v: 8 });
    D.trail([[2, 106], [158, 106]], ['fern', 'lamp', 'roots'], 9, { v: 5 });
  },

  ruinas_intactas(D, m) {
    // a phone booth that rings as you pass, and a bus stop with a timetable
    D.spot('phonebooth', 53, 47, 'Cabine telefônica', 'O telefone toca quando alguém passa. Do outro lado, uma telefonista educada pergunta "para qual número deseja ligar?" e espera. Para sempre.', 'egg', { v: 1 });
    D.spot('sign', 60, 47, 'Ponto de ônibus', 'Horários impressos, limpos, sem uma mancha: ÚLTIMO ÔNIBUS 23h40. A lixeira ao lado está vazia. Alguém a esvazia.', 'board', { v: 2 });
    D.spot('statue', 20, 58, 'Exposição "O Futuro"', 'Uma vitrine do museu: um robô de papelão pintado de prata segurando uma placa: "NO ANO 2000, NINGUÉM PASSARÁ FOME".', 'egg', { inside: true, v: 1 });
    D.spot('scope', 92, 12, 'Luneta do Mirante', 'Uma luneta de moeda no terraço do restaurante. Ainda aceita fichas — e ainda tem uma presa no mecanismo.', 'scope', { inside: true, v: 1 });
    // traffic lights at the crossings, cars parked neatly along the kerbs
    for (const [x, y, v] of [[59, 41, 0], [103, 41, 1], [59, 87, 2], [103, 81, 0], [9, 41, 1], [151, 87, 2]]) D.put('signal', x, y, { v, r: 1 });
    for (const [x, y, v] of [[16, 47, 2], [24, 47, 4], [36, 81, 1], [118, 87, 3], [134, 41, 0], [72, 41, 2]]) D.put('car', x, y, { v, r: 1 });
    D.spot('vending', 110, 41, 'Máquina de bebidas', 'Abastecida, limpa, ligada. Todas as latas com a mesma data de validade, que ainda não venceu.', 'egg', { v: 1 });
    for (const [x, y] of [[50, 47], [108, 87], [8, 87], [150, 47]]) D.put('hydrant', x, y, { r: 1 });
    // street lamps that are somehow still lit, evenly spaced, and clean benches
    D.trail([[10, 41], [150, 41]], ['lamp', 'chair'], 10, { v: 1 });
    D.trail([[10, 87], [150, 87]], ['lamp', 'chair'], 10, { v: 0 });
  },

  esp_estacao(D, m) {
    D.spot('billboard', 4, 62, 'Painel de quarentena', 'ZONA LIMPA · PARE · DESCONTAMINAÇÃO OBRIGATÓRIA. Embaixo, menor: "Os que entram não saem até o fim da análise."', null, { v: 1 });
    D.spot('skeleton', 12, 34, 'Traje de proteção', 'Um traje de proteção amarelo com um esqueleto dentro, encostado na cerca de fora. O visor está riscado por dentro.', null, { v: 1 });
    D.spot('sign', 44, 66, 'Lista de quarentena', 'Uma prancheta presa ao portão com nomes e números. Ao lado de cada nome, um carimbo: LIMPO ou NÃO LIMPO. O último foi carimbado há três dias.', 'board', { v: 2 });
    D.spot('radio', 56, 60, 'Alto-falante da Estação', 'Uma voz calma repete em loop: "Mantenham distância da cerca. Aguardem a análise. A Estação agradece."', 'radio', { v: 1 });
    D.spot('planter', 28, 80, 'Planta de plástico', 'Uma samambaia de plástico num vaso, com um cartão de rega preso: todos os dias assinados, por décadas, com a mesma letra.', 'egg', { inside: true, v: 1 });
    for (const [x, y] of [[22, 66], [22, 76]]) D.put('barrier', x, y, { v: 0, r: 2 });
    D.scorch(40, 112, 4, 3); D.trail([[36, 110], [46, 114]], ['helmet', 'debris', 'bone'], 3);
    D.put('vending', 52, 86, { v: 2 });
    // a quarantine camp in the north-west apron: rows of tents, cots, floodlights
    for (let y = 28; y < 54; y += 7) for (let x = 28; x < 58; x += 8) {
      if (D.cellOk(x, y) && D.cellOk(x + 1, y)) { m.put(x, y, 'D'); m.put(x + 1, y, 'D'); }
      D.put('bedroll', x, y + 2, { r: 1, v: (x + y) % 5 });
    }
    for (const [x, y] of [[26, 26], [58, 26], [26, 54], [58, 54]]) D.put('lamp', x, y, { r: 1, v: 1 });
    D.spot('teddy', 45, 44, 'Brinquedo desinfetado', 'Um ursinho dentro de um saco plástico lacrado com a etiqueta LIMPO — AGUARDAR DONO. A data do lacre é de antes de qualquer um aqui ter nascido.', null, { v: 1 });
    // the south apron: where suits were burned, floodlights over it
    for (const [x, y] of [[30, 98], [54, 98], [30, 118], [54, 118]]) D.put('lamp', x, y, { r: 1, v: 0 });
    D.trail([[28, 104], [56, 108]], ['barrel', 'helmet', 'debris'], 4);
  },

  esp_outra_arca(D, m) {
    D.put('stall', 72, 108); D.put('stall', 80, 108, { v: 1 }); D.put('crate', 76, 112, { v: 2 });
    D.spot('pump', 101, 36, 'Poço comunitário', 'Uma bomba de mão com uma escala de horários de quem pode tirar água. O nome de cada família tem uma cor.', 'well', { v: 1 });
    D.spot('sign', 60, 68, 'Mural da assembleia', 'Votações riscadas a giz: 31 A FAVOR · 29 CONTRA. Embaixo, outra contagem, apagada às pressas.', 'board', { v: 2 });
    D.spot('stone', 52, 52, 'Memorial dos que partiram', 'Pedras com nomes pintados à mão. Algumas foram repintadas por cima de outros nomes, mais antigos.', 'grave', { v: 3 });
    D.spot('jukebox', 136, 108, 'Vitrola do refeitório', 'Uma vitrola remendada com fios de cobre. Só tem um disco, e todos sabem a letra.', 'jukebox', { inside: true, v: 1 });
    D.spot('capsule', 140, 92, 'Cápsula dos fundadores', 'Uma lata soldada com a inscrição: "PARA QUEM VIER DEPOIS — NÃO REPITAM O ERRO DA ÁGUA".', 'egg', { inside: true, v: 1 });
    // allotments between the wall and the ring road
    for (let y = 30; y < 38; y += 2) for (let x = 100; x < 126; x++) if (m.get(x, y) === ',') m.put(x, y, ';');
    D.put('scarecrow', 112, 33, { v: 2 });
    D.trail([[40, 60], [40, 82]], ['crate', 'barrel', 'sack'], 6);
    // tents of the newcomers south of the old foundation, each with its cold fire
    for (let x = 66; x < 126; x += 9) {
      if (D.cellOk(x, 98) && D.cellOk(x + 1, 98)) { m.put(x, 98, 'D'); m.put(x + 1, 98, 'D'); }
      D.put(x % 2 ? 'ashpit' : 'bedroll', x + 3, 99, { r: 1, v: x % 5 });
    }
    // crops north of the foundation
    for (let y = 43; y < 47; y += 2) for (let x = 66; x < 126; x++) if (',.'.includes(m.get(x, y))) m.put(x, y, ';');
    D.put('scarecrow', 90, 44, { v: 1 }); D.put('scarecrow', 112, 45, { v: 3 });
    // a goat pen west of the foundation, laundry lines and water barrels to the east
    m.wallRing(44, 58, 12, 9, 'f', [['e', 3, 2]]);
    for (const [t, x, y] of [['hay', 46, 60], ['hay', 46, 62], ['bucket', 50, 64], ['bone', 52, 60]]) D.put(t, x, y, { r: 1, inside: true });
    for (let y = 60; y < 82; y += 5) { D.put('rope', 134, y, { r: 1 }); D.put('banner', 136, y, { r: 1, v: (y % 5) }); D.put('barrel', 142, y + 1, { r: 1, v: 2 }); }
    // market stalls along the east-west street
    for (const x of [44, 52, 134, 144]) { D.put('stall', x, 66, { r: 2, v: x % 3 }); D.put('stall', x, 76, { r: 2, v: (x + 1) % 3 }); }
    D.put('firebarrel', 60, 70, { v: 0 }); D.put('firebarrel', 156, 70, { v: 0 });
  },

  esp_culto_nova(D, m) {
    for (const [x, y, v] of [[86, 30, 1], [89, 30, 1], [92, 30, 1], [101, 30, 1], [104, 30, 1]]) D.put('mannequin', x, y, { inside: true, v, r: 1 });
    D.tag('mannequin', 89, 30, 'Coro de manequins', 'Manequins de túnica branca enfileirados como um coro, bocas pintadas abertas. Os fiéis dizem que eles cantam quando o templo está vazio.', 'egg', 3);
    D.spot('scope', 140, 84, 'Luneta sagrada', 'Uma luneta apontada sempre para o mesmo ponto do céu, travada com arame. Ninguém pode girá-la.', 'scope', { inside: true, v: 1 });
    D.spot('radio', 46, 62, 'A Voz', 'Um rádio enrolado em fitas brancas. Uma voz suave fala de uma estrela nova a cada noite, sem pausa para respirar.', 'radio', { v: 1 });
    D.spot('sign', 128, 58, 'Mural das escrituras', 'Páginas copiadas à mão, todas com a mesma frase no fim: "E a luz voltará para os pacientes."', 'board', { v: 2 });
    D.spot('stone', 150, 124, 'Círculo de pedras', 'Dez pedras em círculo. No centro, a terra é morna e não cresce nada.', 'egg', { v: 3, r: 1 });
    for (const [x, y] of [[88, 100], [103, 100], [88, 120], [103, 120]]) { D.put('flower', x, y, { r: 1 }); D.put('bone', x, y + 2, { r: 1 }); }
  },

  esp_helldrivers(D, m) {
    // wreck piles at the turns
    D.wrecks([['car', 22, 34, 9], ['car', 24, 108, 8], ['car', 166, 34, 9], ['car', 166, 110, 8], ['car', 26, 112, 9]]);
    D.spot('sign', 137, 85, 'Quadro de apostas', 'Nomes de pilotos e odds a giz. Um nome está riscado com tanta força que furou a tábua.', 'board', { v: 2 });
    D.spot('jukebox', 133, 90, 'Jukebox do salão', 'Uma jukebox de luzes quebradas que só toca músicas rápidas. A seleção foi arrancada e trocada por nomes de corridas.', 'jukebox', { inside: true, v: 1 });
    D.spot('car', 150, 58, 'O Recordista', 'Um esqueleto de capacete ainda ao volante, com a mão no câmbio. Uma placa pregada no capô: RECORDE DA PISTA — NINGUÉM BATEU.', 'egg', { v: 4 });
    D.spot('radio', 100, 28, 'Cabine do narrador', 'Um microfone preso a um rádio de carro. Quando o motor de alguém ronca por perto, ele chia uma narração: "E LÁ VEM ELE!"', 'radio', { v: 1 });
    D.trail([[30, 60], [30, 96]], ['tire', 'debris', 'tire', 'helmet'], 5);
    D.scorch(156, 72, 4, 3);
    // the infield: a heap of crashed cars, a plank jump ramp, the starting grid on the straight
    D.scorch(42, 82, 6, 4);
    for (const [x, y, v] of [[38, 78, 9], [43, 80, 8], [37, 83, 9], [44, 85, 7], [40, 88, 8]]) D.put('car', x, y, { v, r: 1 });
    D.put('firebarrel', 48, 82, { v: 0 }); D.put('skull', 42, 77);
    m.rect(146, 64, 6, 4, 'k'); for (let y = 64; y < 68; y++) m.put(152, y, 'n');
    D.spot('flag', 145, 62, 'Rampa da morte', 'Uma rampa de pranchas e pneus, com marcas de queimado no topo. Uma placa: "PULOU, GANHOU. NÃO PULOU, ESQUECEU."', 'egg', { v: 1 });
    for (const [x, y, v] of [[86, 8, 0], [86, 11, 1], [80, 8, 2], [80, 11, 3]]) D.put('car', x, y, { v, r: 0 });
    for (const [x, y] of [[60, 60], [62, 100], [130, 60], [128, 104]]) D.put('tire', x, y, { r: 2 });
  },

  esp_castelo(D, m) {
    for (const [x, y] of [[34, 62], [36, 62], [34, 82], [36, 82]]) D.put('cage', x, y, { r: 1 });
    D.tag('cage', 34, 62, 'Gaiolas penduradas', 'Gaiolas de ferro do tamanho de uma pessoa, presas por correntes. Uma ainda está trancada, vazia.', null, 2);
    D.spot('sign', 52, 53, 'Decretos', 'Placas rebitadas com leis: QUEM ROUBA FERRO, VIRA FERRO. TODO DOMINGO É DIA DO REI. NINGUÉM SOBE NA TORRE.', 'board', { v: 8 });
    D.spot('scope', 146, 42, 'Luneta da torre', 'Uma luneta feita de canos e lentes de óculos, apontada para a estrada.', 'scope', { inside: true, v: 1 });
    D.spot('stone', 78, 120, 'Túmulos acorrentados', 'Lápides presas com correntes, como se os mortos pudessem fugir.', 'grave', { v: 8 });
    D.spot('teddy', 60, 114, 'O rei de pelúcia', 'Um ursinho com uma coroa de latas sentado num caixote, cercado de oferendas. As crianças do Castelo o chamam de Majestade.', 'egg', { v: 1 });
    for (const [x, y] of [[134, 66], [134, 82]]) D.put('firebarrel', x, y, { r: 2 });
    D.trail([[40, 32], [150, 32]], ['chain', 'debris', 'barrel'], 12);
    // the approach from the west gate: banners of the Rust King, braziers, a row of cages
    D.trail([[24, 69], [62, 69]], ['banner', 'firebarrel', 'banner', 'cage'], 5, { v: 1 });
    D.trail([[24, 76], [62, 76]], ['cage', 'banner', 'firebarrel', 'banner'], 5, { v: 3 });
    // scrap heaps where the castle's iron is sorted
    for (const [cx, cy] of [[172, 60], [40, 124], [170, 110]]) {
      D.patch(cx, cy, 3, 2, (d) => (d > 0.3 ? 'r' : null));
      for (const [t, dx, dy] of [['engine', 0, 0], ['chain', 2, 1], ['debris', -2, 1], ['tire', 1, -2], ['wire', -1, -1]]) D.put(t, cx + dx, cy + dy, { r: 1, v: 9 });
    }
  },
};

export function dress(m, env, { out, start }) {
  const place = PLACES[env];
  if (!place) return;
  const D = dressKit(m, env, out, start);
  place(D, m, out);
  for (const msg of D.missed) console.warn(msg);
}
