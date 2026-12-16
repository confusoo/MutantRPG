// The GM's scene tools: enemy presets, effects on tokens, events on the map and
// weather. Shared by the server (rules) and the browser (panel and drawing).
// Names and numbers are this table's own, not taken from the rulebook.
import { ARC_FOES, ARC_EVENTS } from './compendium-data.js';

// [label, icon, size, attrs [str, agi, wit, emp], fight, shoot, weapon, armor, extra]
// weapon: [name, skill, bonus, damage, range]; size = squares per side;
// scale < 1 draws a small creature inside its square; count = how many come at once.
// Monster numbers follow the rulebook's Zone threats (Strength, Agility, skills,
// armour, natural weapons); monsters have no Wits or Empathy, kept at 1 here.
// The notes and the bosses are this table's own.
const F = (label, icon, size, [str, agi, wit, emp], fight, shoot, weapon, armor, extra = {}) => ({
  label, icon, size, attrs: { str, agi, wit, emp }, fight, shoot, weapon, armor, scale: 1, count: 1, ...extra,
});
export const FOES = {
  // small ones that come in packs
  rats: F('Rato da Zona', 'zrat', 1, [2, 4, 1, 1], 1, 0, ['Mordida', 'fight', 0, 1, 'arm'], 0,
    { kind: 'swarm', scale: 0.6, count: 6, page: 183, note: 'Cada mordida pode trazer Podridão.' }),
  ants: F('Formiga da Podridão', 'zant', 1, [1, 3, 1, 1], 2, 0, ['Mordida', 'fight', 0, 1, 'arm'], 1,
    { kind: 'swarm', scale: 0.55, count: 8, page: 181, note: 'Cegas e incontáveis. Espalham Podridão.' }),
  wasps: F('Vespa da Zona', 'zwasp', 1, [1, 5, 1, 1], 2, 0, ['Ferrão', 'fight', 0, 1, 'arm'], 0,
    { kind: 'swarm', scale: 0.55, count: 5, page: 184, note: 'Voam. O veneno confunde quem é picado.' }),
  leeches: F('Sanguessuga da Zona', 'zleech', 1, [1, 2, 1, 1], 2, 0, ['Mordida', 'fight', 0, 1, 'arm'], 0,
    { kind: 'swarm', scale: 0.55, count: 4, page: 184, note: 'Grudam: +1 de dano por turno até alguém arrancar.' }),
  crows: F('Corvo Sucateiro', 'zcrow', 1, [2, 6, 1, 1], 2, 0, ['Bico e garras', 'fight', 0, 1, 'arm'], 0,
    { kind: 'swarm', scale: 0.6, count: 5, page: 179, note: 'Atacam os olhos e roubam sucata brilhante.' }),
  dogs: F('Cão da Zona', 'zdog', 1, [4, 6, 1, 1], 2, 0, ['Mordida', 'fight', 0, 2, 'arm'], 0,
    { kind: 'swarm', scale: 0.8, count: 3, page: 179, note: 'Matilha sem pelos. Mover 3.' }),
  // one square
  hawk: F('Gavião do Lixo', 'zhawk', 1, [6, 8, 1, 1], 3, 0, ['Garras', 'fight', 0, 2, 'arm'], 1,
    { kind: 'normal', page: 182, note: 'Mergulha de longe e pode levar a presa voando.' }),
  grazer: F('Pastejador de duas cabeças', 'grazer', 1, [4, 3, 1, 1], 1, 0, ['Chifres', 'fight', 0, 1, 'arm'], 0,
    { kind: 'normal', page: 183, note: 'Gado mutante, ataca quem chega perto do rebanho.' }),
  rotfish: F('Peixe da Podridão', 'rotfish', 1, [7, 5, 1, 1], 3, 0, ['Mordida', 'fight', 0, 2, 'arm'], 5,
    { kind: 'normal', page: 183, note: 'Puxa a presa para a água: 1 de dano por turno até escapar.' }),
  pod: F('Vagem da Árvore', 'treepod', 1, [3, 3, 1, 1], 2, 0, ['Socos', 'fight', 0, 1, 'arm'], 0,
    { kind: 'normal', page: 179, note: 'Cópia verde de um mutante. Sem emoções.' }),
  ghoul: F('Carniçal', 'ghoul', 1, [3, 3, 2, 2], 1, 0, ['Garras', 'fight', 0, 1, 'arm'], 0, { kind: 'normal', page: 173 }),
  cannibal: F('Canibal', 'cannibal', 1, [5, 4, 3, 2], 2, 0, ['Cutelo', 'fight', 1, 2, 'arm'], 1, { kind: 'normal', page: 172 }),
  morlock: F('Morlock', 'morlock', 1, [3, 3, 3, 2], 1, 2, ['Lança', 'fight', 1, 2, 'arm'], 1,
    { kind: 'normal', page: 176, note: 'Vê no escuro.' }),
  raider: F('Helldriver', 'helldriver', 1, [4, 5, 2, 3], 1, 2, ['Espingarda de cano serrado', 'shoot', 1, 2, 'short'], 1,
    { kind: 'normal', page: 175 }),
  cultist: F('Cultista', 'cultist', 1, [3, 2, 3, 4], 1, 1, ['Faca ritual', 'fight', 1, 1, 'arm'], 0, { kind: 'normal', page: 173 }),
  // big ones: more than one square
  spider: F('Aranha da Zona', 'zspider', 2, [5, 3, 1, 1], 2, 0, ['Mordida venenosa', 'fight', 0, 1, 'arm'], 3,
    { kind: 'big', page: 178, note: '2×2. O veneno paralisa: use o efeito Preso.' }),
  devourer: F('Devorador', 'devourer', 2, [6, 4, 1, 1], 3, 0, ['Garras', 'fight', 0, 1, 'arm'], 2,
    { kind: 'big', page: 181, note: '2×2. Esgueirar 4. Mandíbula (dano 3) só em ataque furtivo.' }),
  bitter: F('Bestamarga', 'bitterbeast', 2, [5, 4, 1, 1], 2, 3, ['Mordida', 'fight', 0, 2, 'arm'], 2,
    { kind: 'big', page: 179, weapon2: ['Cuspe ácido', 'shoot', 0, 1, 'short'], note: '2×2. Lagarto gigante que cospe ácido.' }),
  automaton: F('Autômato', 'automech', 2, [8, 6, 1, 1], 4, 4, ['Serra elétrica', 'fight', 0, 2, 'arm'], 10,
    { kind: 'big', page: 180, weapon2: ['Arma laser', 'shoot', 0, 2, 'long'], note: '2×2. Nunca sofre fadiga.' }),
  worm: F('Verme Mortal', 'deathworm', 2, [8, 3, 1, 1], 3, 0, ['Bocarra', 'fight', 0, 2, 'arm'], 0,
    { kind: 'big', page: 184, note: '2×2. Agarra e arrasta para baixo da terra.' }),
  wormswarm: F('Enxame de Vermes', 'wormswarm', 2, [8, 1, 1, 1], 2, 0, ['Englobar', 'fight', 0, 1, 'arm'], 0,
    { kind: 'big', page: 181, note: '2×2. Só fogo ou explosão fere. Cresce a cada dano que causa.' }),
  javardo: F('Javardo', 'javardo', 3, [10, 6, 1, 1], 4, 0, ['Presas', 'fight', 0, 3, 'arm'], 8,
    { kind: 'big', page: 182, note: '3×3. Investida (dano 2) de distância Curta.' }),
  tree: F('Árvore Assassina', 'killtree', 3, [10, 6, 1, 1], 3, 0, ['Tentáculos', 'fight', 0, 1, 'near'], 6,
    { kind: 'big', still: true, page: 178, note: '3×3. Não anda. Tentáculos enrolam (Preso); a bocarra (dano 3) só em quem está preso.' }),
  // bosses: one of a kind, with their own mutations (this table's own)
  mudmother: F('Mãe-Lodo', 'mudmother', 3, [12, 3, 2, 1], 4, 0, ['Tentáculos', 'fight', 1, 2, 'near'], 4,
    { kind: 'boss', mp: 6, mutations: ['Tentáculos: divide o ataque entre até 3 alvos Perto', 'Papa-Podridão', 'Emitir podridão'],
      note: '3×3. Uma massa de lodo podre com oito tentáculos.' }),
  hound: F('Trincabeça', 'threehound', 3, [7, 6, 2, 1], 4, 0, ['Mordidas', 'fight', 1, 2, 'arm'], 2,
    { kind: 'boss', mp: 4, mutations: ['Três cabeças: uma mordida extra por turno', 'Rastreador', 'Nunca é pego de surpresa'],
      note: '3×3. Cão de três cabeças, cada uma com vontade própria.' }),
  twins: F('Irmãos Grude', 'twinbrute', 3, [8, 3, 3, 2], 4, 0, ['Marreta', 'fight', 2, 3, 'arm'], 3,
    { kind: 'boss', mp: 5, mutations: ['Duas cabeças: age duas vezes por rodada', 'Quatro Braços', 'Homem-Fera'],
      note: '3×3. Dois irmãos num só corpo; discutem entre si.' }),
  prophet: F('Profeta do Mofo', 'moldprophet', 3, [4, 3, 5, 6], 1, 0, ['Cajado', 'fight', 1, 1, 'arm'], 1,
    { kind: 'boss', mp: 8, skills: { manipulate: 4 }, mutations: ['Esporos', 'Telepatia', 'Titereiteiro'],
      note: '3×3. Líder de culto tomado por fungos. Fala na cabeça dos jogadores.' }),
  scrapking: F('Rei Ferro-Velho', 'scrapking', 3, [11, 2, 4, 3], 3, 3, ['Punhos de ferro', 'fight', 1, 3, 'arm'], 8,
    { kind: 'boss', mp: 6, weapon2: ['Sucata arremessada', 'shoot', 0, 2, 'short'],
      mutations: ['Ímã Humano', 'Corpo de sucata: recupera 1 de blindagem por turno', 'Puxa armas de metal das mãos'],
      note: '3×3. Gigante feito da sucata que o ímã do peito arrasta.' }),
  queen: F('Rainha Vespa', 'waspqueen', 3, [6, 6, 3, 2], 4, 0, ['Ferrão', 'fight', 1, 2, 'arm'], 4,
    { kind: 'boss', mp: 5, mutations: ['Asas de Inseto', 'Insetóide', 'Feromônio: chama mais 5 vespas'],
      note: '3×3. Voa. O veneno do ferrão confunde (Atordoado).' }),
  // the Compêndio da Zona I places (public/compendium-data.js)
  ...ARC_FOES,
};
export const FOE_KINDS = { swarm: 'Pequenos (bando)', normal: 'Do tamanho de gente', big: 'Monstros grandes', boss: 'Chefes (mutações únicas)' };

// Effects a token can carry. secret = only that player and the GM see it.
// blocks = the token cannot walk until it frees itself (one action in a fight).
export const EFFECTS = {
  preso: { label: 'Preso', emoji: '🌿', color: '#6fae3a', blocks: true,
    text: 'Não pode andar. Gaste uma ação para se soltar.' },
  vozes: { label: 'Ouvindo vozes', emoji: '👂', color: '#b48ad8', secret: true,
    text: 'Só você ouve. O Mestre decide o que dizem.' },
  medo: { label: 'Apavorado', emoji: '😱', color: '#d8c35a', text: 'Quer fugir. Combinar com o Mestre.' },
  sangrando: { label: 'Sangrando', emoji: '🩸', color: '#d24a4a', text: 'Perde Força até alguém cuidar.' },
  veneno: { label: 'Envenenado', emoji: '☠', color: '#8bc34a', text: 'O veneno age a cada turno.' },
  chamas: { label: 'Em chamas', emoji: '🔥', color: '#ff8a3d', text: 'Apague o fogo ou continue se queimando.' },
  cego: { label: 'Cego', emoji: '🌑', color: '#7a7f8c', text: 'Não enxerga nada além do braço.' },
  tonto: { label: 'Atordoado', emoji: '💫', color: '#e3d27a', text: 'Perde a próxima ação.' },
  podre: { label: 'Podridão', emoji: '☣', color: '#a3c23a', text: 'Exposto à Podridão. Role ao final da cena.' },
  lento: { label: 'Lento', emoji: '🐌', color: '#9aa7b0', text: 'Anda metade.' },
};
export const DEFAULT_VOICES = [
  'eles sabem o que você fez…',
  'não confie no Chefão',
  'a Arca vai cair',
  'vire para trás',
  'tem alguém atrás de você',
  'você não é daqui',
  'escute… escute…',
  'o rádio está chamando seu nome',
];

// Things the GM drops on the map. effect = what anyone inside (or walking in)
// gets; solid = nobody walks through; once = happens, then fades.
export const EVENTS = {
  raizes: { label: 'Raízes brotam', emoji: '🌿', effect: 'preso', size: 2, color: '#5c8a2c',
    text: 'Raízes saem do chão e prendem quem está ali.' },
  fogo: { label: 'Fogo', emoji: '🔥', effect: 'chamas', size: 2, color: '#ff7a2a', text: 'Quem entra pega fogo.' },
  nuvem: { label: 'Nuvem de podridão', emoji: '☣', effect: 'podre', size: 3, color: '#9cbc2a',
    text: 'Ar podre. Quem entra é exposto à Podridão.' },
  gas: { label: 'Gás tóxico', emoji: '☠', effect: 'veneno', size: 3, color: '#7fd06a', text: 'Quem respira fica envenenado.' },
  lama: { label: 'Lamaçal', emoji: '🟫', effect: 'lento', size: 3, color: '#6a4a2a', text: 'Terreno difícil: anda metade.' },
  escombros: { label: 'Desabamento', emoji: '🪨', solid: true, size: 2, color: '#8a7a68',
    text: 'Entulho bloqueia a passagem.' },
  sombra: { label: 'Escuridão', emoji: '🌑', effect: 'cego', size: 3, color: '#101018', text: 'Breu total: quem entra não enxerga.' },
  ...ARC_EVENTS,
};

export const WEATHER = {
  none: { label: 'Tempo limpo', emoji: '☀' },
  rain: { label: 'Chuva', emoji: '🌧' },
  storm: { label: 'Tempestade', emoji: '⛈' },
  acid: { label: 'Chuva ácida', emoji: '🧪' },
  ash: { label: 'Cinzas caindo', emoji: '🌫' },
  dust: { label: 'Tempestade de poeira', emoji: '🌪' },
  snow: { label: 'Neve suja', emoji: '❄' },
};

// The numbers the GM edits on an enemy, as one flat row.
export const FOE_FIELDS = [
  ['str', 'For'],
  ['agi', 'Agi'],
  ['wit', 'Ast'],
  ['emp', 'Emp'],
  ['fight', 'Luta'],
  ['shoot', 'Tiro'],
  ['wdmg', 'Dano'],
  ['wbonus', 'Arma'],
  ['armor', 'Blind'],
];
export const ATTR_KEYS = ['str', 'agi', 'wit', 'emp'];
export const natural = (s) => s.items?.find((i) => i.natural && i.kind === 'weapon' && !i.second);
export const hide = (s) => s.items?.find((i) => i.natural && i.kind === 'armor');
export function foeRow(s) {
  const w = natural(s), a = hide(s);
  return {
    str: s.attrs.str, agi: s.attrs.agi, wit: s.attrs.wit, emp: s.attrs.emp,
    hurt: { ...s.dmg },
    fight: s.skills.fight || 0,
    shoot: s.skills.shoot || 0,
    wdmg: w?.dmg ?? 1,
    wbonus: w?.bonus ?? 0,
    armor: a?.prot ?? 0,
    weapon: w?.pt || '',
  };
}
