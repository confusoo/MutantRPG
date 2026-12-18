// The campaign's thread, as the rulebook runs it (see docs/campanha.md):
// - the Zone map: a grid of sectors around the Ark (the book's "Registro da
//   Zona": coordinates, terrain, Rot, threat, notes). Each atlas place sits on
//   one sector. Players see only what they explored or heard of in rumours.
// - the Éden trail: the four artifacts of the metaplot, where they are and who
//   holds them. The Toca-fitas reveals the five command centres on the map,
//   the Câmera shows which one is Éden.
// - clocks: what gets worse at each place while the days go by.
// - outcomes: how a place's ending feeds back into the Ark (DEV, population).
// - threats against the Ark and the D66 events, one problem per session.
// All wording is this table's own; names follow the book.
import { LORE } from './zone-lore.js';
import { ENVIRONMENTS, activeSector, sectorHooks, tokenOnMap, tokenVisible, viewLevel } from './sectors.js';
import { gap } from './public/tactics.js';
import { change, d6, grow, dayHooks } from './mesa-core.js';
import { readFileSync, existsSync } from 'node:fs';

export const COLS = 11, ROWS = 9;
export const ARK = [5, 4];
export const key = (x, y) => `${x},${y}`;

// where each atlas place lies, Ark at the centre (GM can move any of them)
export const PLACES = {
  arca: [5, 4], cz_semente: [5, 5], campo: [6, 5], matagal: [7, 5], pantano: [4, 6], esp_estacao: [3, 7],
  povoado: [4, 3], ruinas_deterioradas: [6, 3], fabricas: [7, 2], ruinas_encobertas: [2, 4], esp_castelo: [1, 5],
  cz_saurios: [0, 3], cz_fazenda: [2, 2], deserto: [8, 7], ruinas_desabando: [8, 6], esp_helldrivers: [9, 7],
  cratera: [9, 4], cz_oraculo: [10, 4], ruinas_intactas: [9, 2], mata_morta: [5, 1], mata_densa: [3, 1],
  esp_culto_nova: [7, 1], esp_outra_arca: [8, 0], esp_delta: [1, 0],
};
// the five command centres of the Toca-fitas broadcast; Delta is Éden
export const CENTRES = { Alpha: [10, 1], Bravo: [0, 7], Charlie: [9, 8], Delta: [1, 0], Echo: [10, 6] };

export const ARTIFACTS = {
  diario: { name: 'Diário', does: 'Conta a história do Projeto Éden e traz o logo de Mimir. Não leva ao Éden.' },
  toca: { name: 'Toca-fitas', does: 'Transmissão de emergência com as coordenadas de cinco centros de comando (marca os cinco no mapa).' },
  camera: { name: 'Câmera de Vídeo', does: 'O vídeo mostra que o Éden é o Centro de Comando Delta, e como é o portão.' },
  cartao: { name: 'Cartão de Identificação', does: '"Segurança de Éden": abre o portão e as portas do Centro Delta.' },
};
const TRAIL = {
  diario: { where: 'esp_estacao', holder: 'Esqueleto no ninho da chaminé' },
  toca: { where: 'esp_helldrivers', holder: 'Cofre da Ilona (ou os sáurios, no rádio da Mãe-Casco)' },
  camera: { where: 'esp_outra_arca', holder: 'Naphta, na garagem' },
  cartao: { where: 'esp_culto_nova', holder: 'Plutônia' },
};

// what gets worse while nobody acts (days from the first visit)
export const CLOCKS = {
  esp_estacao: { label: 'Os Puros atacam a Sala de Controle', days: 3 },
  cz_saurios: { label: 'Lua cheia: as jangadas dos piratas chegam', days: 4 },
  esp_culto_nova: { label: 'Plutônia lança o míssil', days: 6 },
  esp_castelo: { label: 'O casco do Castelo cede', days: 8 },
  esp_helldrivers: { label: 'Os prisioneiros da Arca são vendidos', days: 5 },
  cz_semente: { label: 'Metade da Arca se senta nos bancos', days: 6 },
  esp_outra_arca: { label: 'O Presidente descobre onde fica a Arca', days: 7 },
};

// endings that change the Ark: dev = dice per DEV (grow rolls D6s), pop = people
export const OUTCOMES = {
  esp_estacao: [
    { label: 'Acordo com os Puros: água limpa para a Arca', dev: { food: 1 } },
    { label: 'Os Puros expulsos: a estação é do Povo', dev: { food: 1, war: 1 }, pop: -2 },
  ],
  esp_castelo: [
    { label: 'Castelo salvo: rota de comércio com os Mecânicos', dev: { culture: 1, tech: 1 } },
    { label: 'O Castelo afundou', dev: { culture: -1 } },
  ],
  esp_helldrivers: [
    { label: 'Prisioneiros resgatados', pop: 5 },
    { label: 'Helldrivers derrotados: veículos e combustível', dev: { tech: 1, war: 1 } },
  ],
  esp_outra_arca: [
    { label: 'A revolta da Noia vence: aliança entre as Arcas', dev: { war: 1, culture: 1 } },
    { label: 'O Presidente leva dez mutantes como escravos', pop: -10 },
  ],
  esp_culto_nova: [
    { label: 'O lançamento foi impedido', dev: { culture: 1 } },
    { label: 'Abbetina e o bebê vêm para a Arca', pop: 2 },
  ],
  esp_delta: [
    { label: 'Voltaram do Éden (livro: +2D6 em Tecnologia e Cultura)', dev: { tech: 2, culture: 2 } },
  ],
  cz_saurios: [
    { label: 'Aliança com os sáurios: peixe e costa guardada', dev: { food: 1 } },
    { label: 'Saque da Mãe-Casco', dev: { tech: 1 } },
  ],
  cz_semente: [
    { label: 'A árvore queimou: a horta morre', dev: { food: -1 } },
    { label: 'O Coração foi cortado: os Mansos acordam', pop: 0 },
  ],
  cz_fazenda: [{ label: 'Fuga com os presos da Despensa', pop: 2 }],
  cz_oraculo: [{ label: 'O Ovo desligado: tesouro de artefatos', dev: { tech: 1 } }],
};

// threats against the Ark (one per session): name, what happens, how it gets worse
export const THREATS = [
  { id: 'fome', name: 'Fome', text: 'As rações não chegam ao fim do mês. Os Chefões discutem quem come primeiro.', worse: 'Alguém rouba o depósito à noite.' },
  { id: 'ultima_gota', name: 'A Última Gota', text: 'O poço da Arca dá água turva. Cada balde agora vem com Podridão.', worse: 'O poço seca de vez.', env: 'esp_estacao' },
  { id: 'febre', name: 'Febre da Zona', text: 'Três mutantes acordam ardendo em febre e falando de luzes no céu.', worse: 'A febre pula para os cuidadores.' },
  { id: 'desaparecida', name: 'Pessoa Desaparecida', text: 'Um PNJ querido não voltou da latrina. As pegadas param no muro.', worse: 'Acham um pedaço da roupa dele perto de um acampamento.' },
  { id: 'sabotado', name: 'Projeto Sabotado', text: 'A obra mais adiantada da Arca amanhece desmontada.', worse: 'Acontece de novo, e há uma testemunha com medo de falar.' },
  { id: 'chefao', name: 'Chefão vs Chefão', text: 'Dois Chefões disputam a mesma gangue e o mesmo depósito.', worse: 'Sangue no chão da Feira; a Assembleia tem de decidir.' },
  { id: 'carnicais', name: 'Ataque de Carniçais', text: 'Carniçais rondam a muralha à noite e testam os portões.', worse: 'Eles entram por um buraco na cerca.' },
  { id: 'helldrivers', name: 'Os Helldrivers', text: 'Motores ao longe. Sete do Povo, numa coleta, não voltaram.', worse: 'Os Helldrivers mandam um recado: querem resgate.', env: 'esp_helldrivers' },
  { id: 'messias', name: 'Messias Mutante', text: 'Um mutante da Arca diz que ouve o Éden e junta seguidores.', worse: 'Os seguidores param de trabalhar nos projetos.' },
  { id: 'nomades', name: 'Nômades', text: 'Uma caravana de humanos pede abrigo por uma noite. Têm crianças.', worse: 'Um deles é pego tentando sair com grude.' },
  { id: 'horta', name: 'A Horta Velha', text: 'A horta nunca deu tanto. Quem come a fruta da estufa fica calmo e sorri.', worse: 'Os Mansos se sentam nos bancos e não levantam mais.', env: 'cz_semente' },
  { id: 'outro_povo', name: 'Outro Povo', text: 'Batedores viram fumaça de outra Arca. Ninguém sabe se é amiga.', worse: 'Um ônibus blindado para diante do portão.', env: 'esp_outra_arca' },
  { id: 'culto', name: 'Culto da Zona', text: 'Bebês enrolados em pano aparecem perto da Arca. Alguém os larga ali.', worse: 'Um mutante de robe pede para falar com quem brilha no escuro.', env: 'esp_culto_nova' },
  { id: 'estrela', name: 'Estrela Cadente', text: 'Uma luz risca o céu e cai a poucos setores daqui. Todo mundo viu.', worse: 'Uma facção já está a caminho do lugar.' },
];

// the book's D66 event names (p. 139 of the group's PDF), with our own prompts
export const EVENTS = {
  ark: [
    [14, 'A Ameaça Piora', 'A ameaça da sessão dá o próximo passo, agora.'],
    [22, 'Briga por Equipamento', 'Dois PNJs querem a mesma peça, e um PJ está no meio.'],
    [26, 'Brigar por causa de Projetos', 'Uma gangue quer mão de obra para outra obra.'],
    [33, 'Consequências Inesperadas', 'Algo que os PJs fizeram na última sessão volta para cobrar.'],
    [41, 'Uma Oferta Atraente', 'Alguém oferece exatamente o que um PJ quer. O preço vem depois.'],
    [45, 'Perigo Adiante', 'Um sinal de que algo vai dar errado: um muro rachado, uma ausência.'],
    [53, 'Um PJ Se Encrenca', 'Um PJ é acusado de algo que não fez (ou fez).'],
    [56, 'Um PNJ Se Encrenca', 'Alguém que um PJ precisa proteger está em apuros.'],
    [63, 'PJ vs PJ', 'O Grande Sonho de um PJ bate de frente com o de outro.'],
    [66, 'Um Vislumbre Do Sonho', 'Um PJ sonha com corredores brancos e uma voz de mulher.'],
  ],
  zone: [
    [14, 'Um Encontro Inesperado', 'Gente da Zona cruza o caminho: amiga, inimiga ou nenhuma das duas.'],
    [22, 'Equipamento É Perdido', 'Uma alça arrebenta, uma arma cai na lama.'],
    [25, 'Uma Escolha Difícil', 'Dois caminhos, e cada um custa algo.'],
    [33, 'Uma Luz Ao Longe', 'Uma luz pisca no horizonte, sempre no mesmo lugar.'],
    [36, 'Noite Insone', 'Ninguém dorme direito; barulhos rondam o acampamento.'],
    [44, 'Perigo Adiante', 'Rastros frescos, ossos roídos, silêncio demais.'],
    [52, 'Um PJ Se Encrenca', 'Um PJ escorrega, se perde ou é pego sozinho.'],
    [55, 'Um PNJ Se Encrenca', 'O PNJ que veio junto some ou se fere.'],
    [62, 'PJ vs PJ', 'O grude acaba e alguém escondeu uma ração.'],
    [66, 'A Zona vs Todos', 'Um fenômeno da Zona cai sobre o grupo inteiro.'],
  ],
};
const d66 = () => d6() * 10 + d6();
const pick = (list, n) => list.find(([max]) => n <= max) || list.at(-1);

const mapRot = (env) => {
  const f = new URL(`./maps/${env}.json`, import.meta.url);
  try { return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).rot ?? 1 : 1; } catch { return 1; }
};
const ROT = Object.fromEntries(Object.keys(PLACES).map((e) => [e, mapRot(e)]));

export function blankZone() {
  const cells = {};
  for (const [env, [x, y]] of Object.entries(PLACES)) {
    if (env !== 'esp_delta' || ENVIRONMENTS.esp_delta) cells[key(x, y)] = { env, rot: env === 'arca' ? 0 : ROT[env], known: env === 'arca' ? 2 : 0 };
  }
  for (const [name, [x, y]] of Object.entries(CENTRES)) (cells[key(x, y)] ||= { rot: 1, known: 0 }).centre = name;
  return { cells };
}

export function ensureTrail(room) {
  const c = room.campaign;
  c.zone ||= blankZone();
  c.trail ||= Object.fromEntries(Object.entries(TRAIL).map(([k, v]) => [k, { ...v, status: 'hidden' }]));
  c.clocks ||= {};
  c.threats ||= { current: null, used: [], log: [] };
  c.outcomes ||= {};
  return c;
}

export const cellOf = (c, env) => Object.entries(c.zone.cells).find(([, v]) => v.env === env);
export const nameOf = (env) => LORE[env]?.name || ENVIRONMENTS[env]?.name || env;

// learn about a place: 1 = heard of it (a "?" on the players' map), 2 = been there
function learn(c, env, level) {
  const hit = cellOf(c, env);
  if (hit && c.zone.purchased) hit[1].charted = true;
  if (hit && (hit[1].known || 0) < level) hit[1].known = level;
}

// the group arrives somewhere: the sector is explored, its rumours show up,
// its clock starts and the Ark's Rot meter follows the sector's Rot level
export function arrive(room, env, log) {
  const c = ensureTrail(room);
  learn(c, env, 2);
  for (const r of LORE[env]?.rumors || []) if (r.points && r.points !== env) learn(c, r.points, 1);
  const hit = cellOf(c, env);
  if (hit && c.sector) c.sector.rot = hit[1].rot;
  if (CLOCKS[env] && !c.clocks[env]) {
    c.clocks[env] = { left: CLOCKS[env].days, done: false };
    log?.(`⏳ Relógio: ${CLOCKS[env].label} (${CLOCKS[env].days} dias)`);
  }
}

// one day passes: every running clock moves; at zero the worst happens
export function tickClocks(room, log) {
  const c = ensureTrail(room);
  for (const [env, k] of Object.entries(c.clocks)) {
    if (k.done || k.paused) continue;
    k.left = Math.max(0, k.left - 1);
    if (!k.left) { k.done = true; log?.(`⌛ ${nameOf(env)}: ${CLOCKS[env]?.label || 'o prazo acabou'}`); }
  }
}

// what a player may see of the Zone map: explored and rumoured sectors only
const MAP_PRICE = 1;

function nearbyChronicler(room, p) {
  const level = viewLevel(room, p);
  const tokens = Object.values(room.tokens).filter(t => tokenOnMap(room, t, level));
  return tokens.find(n => !n.owner && !n.handler && ['scribe', 'archivist', 'chronicler'].includes(n.icon)
    && tokenVisible(room, n, p) && tokens.some(t => t.owner === p.id && !t.veh && gap(t, n) <= 1));
}

export function zoneView(room, isGM) {
  const c = ensureTrail(room);
  if (!isGM && !c.zone.purchased) return { locked: true, price: MAP_PRICE, cells: {} };
  const s = room.map ? activeSector(room) : null;
  const here = s?.journey ? null : s?.templateId || s?.env;
  const cells = {};
  for (const [k, v] of Object.entries(c.zone.cells)) {
    if (isGM) { cells[k] = { ...v, name: v.env ? nameOf(v.env) : '' }; continue; }
    const centre = v.centre && c.trail.toca.status === 'found' ? (v.centre === 'Delta' && c.trail.camera.status === 'found' ? 'Delta · Éden' : v.centre) : undefined;
    if (!v.charted || !v.known) {
      if (centre) cells[k] = { known: 0, centre };
      continue;
    }
    cells[k] = { known: v.known || 0, rot: v.known === 2 ? v.rot : undefined, name: v.known && v.env ? nameOf(v.env) : '', env: v.known && v.env ? v.env : undefined, centre, note: v.note };
  }
  const out = { cols: COLS, rows: ROWS, cells, here, onRoad: !!s?.journey };
  if (!isGM) return out;
  const clocks = Object.fromEntries(Object.entries(c.clocks).map(([env, k]) => [env, { ...k, label: CLOCKS[env]?.label, days: CLOCKS[env]?.days, name: nameOf(env) }]));
  return {
    ...out, purchased: !!c.zone.purchased,
    trail: Object.fromEntries(Object.entries(c.trail).map(([k, v]) => [k, { ...v, ...ARTIFACTS[k], whereName: nameOf(v.where) }])),
    clocks, clockDefs: CLOCKS, outcomes: OUTCOMES, applied: c.outcomes,
    threats: { ...c.threats, list: THREATS }, places: Object.keys(PLACES).filter((e) => LORE[e] || e === 'arca').map((e) => ({ env: e, name: nameOf(e) })),
  };
}

let hooked = false;
export function registerTrail(on, { broadcast, addLog, emitRoom }) {
  const log = (room) => (text) => addLog(room, { type: 'system', text: '{text}', args: { text } });
  const changed = (room) => { emitRoom(room, 'trail:changed', {}); broadcast(room); };
  // registerTrail runs for every connection; the hooks only once
  if (!hooked) {
    hooked = true;
    sectorHooks.afterSwitch.push((room, _from, to) => {
      const env = to?.templateId || to?.env;
      if (env && !to.journey) { arrive(room, env, log(room)); emitRoom(room, 'trail:changed', {}); }
    });
    dayHooks.push((room) => tickClocks(room, log(room)));
  }

  on('trail:get', {}, (room, p) => {
    const view = zoneView(room, p.isGM);
    if (view.locked) view.seller = nearbyChronicler(room, p)?.label;
    return { view };
  });

  on('trail:buy', {}, (room, p) => {
    const { zone } = ensureTrail(room);
    if (zone.purchased) return { error: 'O grupo já tem o mapa.' };
    if (p.isGM || room.table?.fight || !nearbyChronicler(room, p))
      return { error: 'Aproxime-se de um cronista fora de combate.' };
    const sheet = room.sheets[p.id];
    if (!(sheet?.res?.bullets >= MAP_PRICE)) return { error: 'Você precisa de uma bala.' };
    change(sheet, 'bullets', -MAP_PRICE);
    zone.purchased = true;
    log(room)(`${p.name} comprou o mapa da Zona para o grupo por ${MAP_PRICE} bala.`);
    changed(room);
    return { ok: true };
  });

  // Moving a stamp preserves both locations, their notes and travel coordinates.
  on('trail:place', { gm: true }, (room, _p, { env, x, y }) => {
    if (!Object.hasOwn(PLACES, env) || !Number.isInteger(x) || !Number.isInteger(y)
      || x < 0 || x >= COLS || y < 0 || y >= ROWS) return { error: 'Setor inválido.' };
    const c = ensureTrail(room), cells = c.zone.cells, dest = key(x, y);
    const [from, place] = cellOf(c, env) || [null, { env, rot: ROT[env] }];
    if (from !== dest) {
      if (!from && cells[dest]?.env) return { error: 'Escolha uma casa livre.' };
      if (from && cells[dest]) cells[from] = cells[dest];
      else if (from) delete cells[from];
      if (!from && cells[dest]) Object.assign(place, cells[dest]);
    }
    cells[dest] = { ...place, known: 2, charted: true };
    changed(room);
    return { ok: true };
  });

  // the GM edits one sector of the map
  on('trail:cell', { gm: true }, (room, _p, o = {}) => {
    const c = ensureTrail(room);
    const k = key(Math.trunc(o.x), Math.trunc(o.y));
    if (!(o.x >= 0 && o.x < COLS && o.y >= 0 && o.y < ROWS)) return { error: 'Fora do mapa.' };
    const cell = (c.zone.cells[k] ||= { rot: 1, known: 0 });
    if (o.env !== undefined) {
      if (o.env && !Object.hasOwn(PLACES, o.env)) return { error: 'Lugar desconhecido.' };
      if (o.env) for (const v of Object.values(c.zone.cells)) if (v.env === o.env) delete v.env;
      if (o.env) cell.env = o.env; else delete cell.env;
    }
    if (o.rot !== undefined) cell.rot = Math.max(0, Math.min(3, Math.trunc(o.rot)));
    if (o.known !== undefined) {
      cell.known = Math.max(0, Math.min(2, Math.trunc(o.known)));
      cell.charted = !!cell.known;
    }
    if (o.note !== undefined) cell.note = String(o.note).slice(0, 80);
    changed(room);
    return { ok: true };
  });

  // an Éden artifact: where it is, who holds it, whether the group knows
  on('trail:artifact', { gm: true }, (room, _p, o = {}) => {
    const c = ensureTrail(room);
    const a = c.trail[o.id];
    if (!a) return { error: 'Artefato desconhecido.' };
    if (o.where !== undefined && (LORE[o.where] || o.where === '')) a.where = o.where;
    if (o.holder !== undefined) a.holder = String(o.holder).slice(0, 80);
    if (['hidden', 'heard', 'found'].includes(o.status) && a.status !== o.status) {
      a.status = o.status;
      const name = ARTIFACTS[o.id].name;
      if (o.status === 'heard' && a.where) learn(c, a.where, 1);
      if (o.status === 'found') {
        log(room)(`✦ Trilha do Éden: ${name}. ${ARTIFACTS[o.id].does}`);
        if (o.id === 'toca') log(room)('📻 Cinco centros de comando aparecem no mapa da Zona: Alpha, Bravo, Charlie, Delta e Echo.');
        if (o.id === 'camera') log(room)('🎞️ O vídeo diz "Éden" sobre o portão, e embaixo "Centro de Comando Delta".');
      }
    }
    changed(room);
    return { ok: true };
  });

  on('trail:clock', { gm: true }, (room, _p, o = {}) => {
    const c = ensureTrail(room);
    if (!CLOCKS[o.env]) return { error: 'Este lugar não tem relógio.' };
    if (o.op === 'start') c.clocks[o.env] = { left: CLOCKS[o.env].days, done: false };
    else if (o.op === 'stop') delete c.clocks[o.env];
    else if (c.clocks[o.env] && o.op === 'pause') c.clocks[o.env].paused = !c.clocks[o.env].paused;
    else if (c.clocks[o.env] && o.left !== undefined) {
      c.clocks[o.env].left = Math.max(0, Math.min(30, Math.trunc(o.left)));
      c.clocks[o.env].done = !c.clocks[o.env].left;
    }
    changed(room);
    return { ok: true };
  });

  // a place's ending changes the Ark (once per ending)
  on('trail:outcome', { gm: true }, (room, _p, o = {}) => {
    const c = ensureTrail(room);
    const end = OUTCOMES[o.env]?.[o.i];
    if (!end) return { error: 'Final desconhecido.' };
    const id = `${o.env}:${o.i}`;
    if (c.outcomes[id]) return { error: 'Este final já foi aplicado.' };
    const parts = [];
    if (end.dev) parts.push(grow(c.ark, end.dev));
    if (end.pop && room.table) {
      room.table.population = Math.max(0, (room.table.population ?? 200) + end.pop);
      parts.push(`População ${end.pop > 0 ? '+' : ''}${end.pop}`);
    }
    c.outcomes[id] = true;
    delete c.clocks[o.env];
    log(room)(`🏁 ${nameOf(o.env)}: ${end.label}${parts.length ? ' · ' + parts.join(' · ') : ''}`);
    changed(room);
    return { ok: true };
  });

  // a threat against the Ark: drawn at random (unused first) or chosen
  on('trail:threat', { gm: true }, (room, _p, o = {}) => {
    const c = ensureTrail(room);
    const t = c.threats;
    if (o.op === 'clear') t.current = null;
    else if (o.op === 'worse' && t.current) log(room)(`⚠️ A ameaça piora: ${THREATS.find((x) => x.id === t.current)?.worse}`);
    else {
      const pool = THREATS.filter((x) => !t.used.includes(x.id));
      const th = o.id ? THREATS.find((x) => x.id === o.id) : (pool.length ? pool : THREATS)[Math.floor(Math.random() * (pool.length || THREATS.length))];
      if (!th) return { error: 'Ameaça desconhecida.' };
      t.current = th.id;
      if (!t.used.includes(th.id)) t.used.push(th.id);
      if (th.env) learn(c, th.env, 1);
      log(room)(`☠️ Ameaça contra a Arca: ${th.name}. ${th.text}`);
    }
    changed(room);
    return { ok: true };
  });

  on('trail:event', { gm: true }, (room, _p, o = {}) => {
    const list = EVENTS[o.where === 'zone' ? 'zone' : 'ark'];
    const n = d66();
    const [, name, prompt] = pick(list, n);
    log(room)(`🎲 Evento ${o.where === 'zone' ? 'na Zona' : 'na Arca'} (D66 = ${n}): ${name}. ${prompt}`);
    broadcast(room);
    return { n, name, prompt };
  });
}
