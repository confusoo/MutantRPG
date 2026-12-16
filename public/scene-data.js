// The GM's scene tools: enemy presets, effects on tokens, events on the map and
// weather. Shared by the server (rules) and the browser (panel and drawing).
// Names and numbers are this table's own, not taken from the rulebook.

// [label, icon, size, attrs [str, agi, wit, emp], fight, shoot, weapon, armor, extra]
// weapon: [name, skill, bonus, damage, range]; size = squares per side;
// scale < 1 draws a small creature inside its square; count = how many come at once.
const F = (label, icon, size, [str, agi, wit, emp], fight, shoot, weapon, armor, extra = {}) => ({
  label, icon, size, attrs: { str, agi, wit, emp }, fight, shoot, weapon, armor, scale: 1, count: 1, ...extra,
});
export const FOES = {
  // small ones that come in packs
  rats: F('Rato da Zona', 'rat', 1, [1, 4, 1, 1], 1, 0, ['Mordida', 'fight', 0, 1, 'arm'], 0,
    { kind: 'swarm', scale: 0.62, count: 6, note: 'Pequeno, vem em bando. Age numa só iniciativa.' }),
  ants: F('Formiga da Podridão', 'rotant', 1, [1, 3, 1, 1], 2, 0, ['Ferrão', 'fight', 0, 1, 'arm'], 1,
    { kind: 'swarm', scale: 0.6, count: 8, note: 'Carapaça dura. Um ferrão pode trazer Podridão.' }),
  wasps: F('Vespa da Zona', 'wasps', 1, [1, 5, 1, 1], 2, 0, ['Ferroada', 'fight', 0, 1, 'arm'], 0,
    { kind: 'swarm', scale: 0.55, count: 5, note: 'Voa: ignora terreno difícil.' }),
  dogs: F('Cão Sarnento', 'zonedog', 1, [3, 4, 1, 2], 2, 0, ['Mordida', 'fight', 0, 1, 'arm'], 0,
    { kind: 'swarm', scale: 0.82, count: 3, note: 'Matilha. Cerca quem estiver sozinho.' }),
  // one square, people and monsters
  ghoul: F('Carniçal', 'ghoul', 1, [3, 3, 2, 2], 1, 0, ['Garras', 'fight', 0, 1, 'arm'], 0, { kind: 'normal' }),
  cannibal: F('Canibal', 'cannibal', 1, [4, 3, 2, 2], 2, 0, ['Cutelo', 'fight', 1, 2, 'arm'], 1, { kind: 'normal' }),
  morlock: F('Morlock', 'morlock', 1, [3, 3, 3, 2], 1, 2, ['Lança', 'fight', 1, 2, 'arm'], 1,
    { kind: 'normal', note: 'Vê no escuro.' }),
  raider: F('Saqueador', 'helldriver', 1, [3, 4, 2, 2], 1, 2, ['Espingarda de cano serrado', 'shoot', 1, 2, 'short'], 1,
    { kind: 'normal' }),
  cultist: F('Fanático', 'cultist', 1, [2, 3, 3, 4], 1, 1, ['Faca ritual', 'fight', 1, 1, 'arm'], 0, { kind: 'normal' }),
  // big ones: more than one square
  brute: F('Fera Mutante', 'beast', 2, [8, 3, 1, 1], 3, 0, ['Chifres', 'fight', 1, 2, 'arm'], 3,
    { kind: 'big', note: 'Ocupa 2×2. Derruba quem atropela.' }),
  automaton: F('Autômato de Guerra', 'automaton', 2, [8, 2, 3, 1], 2, 3, ['Canhão de pregos', 'shoot', 2, 2, 'long'], 6,
    { kind: 'big', note: 'Ocupa 2×2. Blindado, lento para virar.' }),
  tree: F('Árvore Carnívora', 'killertree', 3, [10, 1, 1, 1], 4, 0, ['Galhos', 'fight', 2, 2, 'arm'], 5,
    { kind: 'big', still: true, note: 'Ocupa 3×3. Não anda: prende quem chega perto.' }),
};
export const FOE_KINDS = { swarm: 'Pequenos (bando)', normal: 'Do tamanho de gente', big: 'Grandes' };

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
export const natural = (s) => s.items?.find((i) => i.natural && i.kind === 'weapon');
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
