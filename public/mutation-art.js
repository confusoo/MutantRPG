// Small original emblems for the mutation cards on the draw reel. Each mutation
// gets a glyph and a colour band, so the reel reads like a case of rarities.
const G = {
  drop: '<path d="M32 10 C22 26 18 33 18 40 a14 14 0 0 0 28 0 C46 33 42 26 32 10Z"/><path d="M26 42 a6 6 0 0 0 6 6" fill="none"/>',
  wing: '<path d="M32 34 C20 10 6 14 10 26 C13 34 24 36 32 34Z"/><path d="M32 34 C44 10 58 14 54 26 C51 34 40 36 32 34Z"/><path d="M32 30 V52"/>',
  spores: '<circle cx="32" cy="30" r="9"/><circle cx="16" cy="18" r="4"/><circle cx="50" cy="16" r="3"/><circle cx="48" cy="46" r="5"/><circle cx="18" cy="48" r="3"/><circle cx="32" cy="54" r="2"/>',
  claw: '<path d="M14 50 C18 30 22 18 30 10 C26 24 26 36 28 50"/><path d="M26 52 C30 32 34 20 42 12 C38 26 38 38 40 52"/><path d="M38 54 C42 36 46 26 54 20 C50 32 50 42 52 54"/>',
  magnet: '<path d="M16 14 V34 a16 16 0 0 0 32 0 V14 H38 V34 a6 6 0 0 1 -12 0 V14Z"/><path d="M16 22 H26 M38 22 H48"/>',
  shell: '<path d="M32 8 L52 20 V44 L32 56 L12 44 V20Z"/><path d="M32 8 V56 M12 32 H52"/>',
  sun: '<circle cx="32" cy="32" r="10"/><path d="M32 8 V16 M32 48 V56 M8 32 H16 M48 32 H56 M15 15 L21 21 M43 43 L49 49 M15 49 L21 43 M43 21 L49 15"/>',
  fang: '<path d="M10 18 Q32 30 54 18 Q50 34 44 34 L40 50 L36 34 H28 L24 50 L20 34 Q14 34 10 18Z"/>',
  tentacle: '<path d="M20 56 C10 40 30 36 26 24 C22 14 34 6 42 14 C48 20 40 28 34 24"/><circle cx="44" cy="44" r="6"/><circle cx="44" cy="44" r="2"/>',
  mind: '<path d="M20 46 C8 40 10 20 24 16 C30 8 44 10 46 18 C58 22 56 40 46 44 L44 54 H24Z"/><path d="M30 22 C26 30 38 32 34 40"/>',
  leap: '<path d="M8 52 C18 10 46 10 56 52"/><path d="M50 44 L56 52 L46 52"/><circle cx="8" cy="52" r="3"/>',
  flame: '<path d="M32 6 C40 18 50 26 48 40 a16 16 0 0 1 -32 0 C16 30 22 26 24 18 C28 26 30 28 32 28 C34 20 32 14 32 6Z"/><path d="M32 52 a7 7 0 0 1 -7 -7 C25 40 30 38 32 32 C34 38 39 40 39 45 a7 7 0 0 1 -7 7Z"/>',
  leaf: '<path d="M12 52 C12 22 30 10 54 10 C54 34 42 52 12 52Z"/><path d="M12 52 L40 24 M26 38 H36 M32 32 V22"/>',
  arms: '<circle cx="32" cy="16" r="6"/><path d="M32 22 V44 M32 28 L12 16 M32 28 L52 16 M32 36 L12 44 M32 36 L52 44 M32 44 L24 58 M32 44 L40 58"/>',
  eye: '<path d="M6 32 C18 14 46 14 58 32 C46 50 18 50 6 32Z"/><circle cx="32" cy="32" r="8"/><circle cx="32" cy="32" r="2"/>',
  slit: '<path d="M6 32 C18 14 46 14 58 32 C46 50 18 50 6 32Z"/><path d="M32 20 C28 28 28 36 32 44 C36 36 36 28 32 20Z"/>',
  bolt: '<path d="M36 6 L14 36 H30 L26 58 L50 26 H34Z"/>',
  waves: '<circle cx="14" cy="32" r="4"/><path d="M24 22 a14 14 0 0 1 0 20 M32 14 a24 24 0 0 1 0 36 M40 6 a34 34 0 0 1 0 52"/>',
  strings: '<path d="M8 10 H56 M18 10 V30 M32 10 V22 M46 10 V30"/><circle cx="32" cy="30" r="6"/><path d="M32 36 V48 M18 30 L28 42 M46 30 L36 42 M32 48 L24 58 M32 48 L40 58"/>',
  spiral: '<path d="M32 32 a3 3 0 0 1 6 0 a8 8 0 0 1 -14 0 a13 13 0 0 1 24 0 a18 18 0 0 1 -32 0 a23 23 0 0 1 42 0"/>',
  rot: '<path d="M18 30 a14 14 0 0 1 28 0 V40 H40 V48 H24 V40 H18Z"/><circle cx="26" cy="30" r="4"/><circle cx="38" cy="30" r="4"/><path d="M8 54 C16 48 22 58 32 52 C42 46 48 56 56 50"/>',
};
// glyph, colour band
const ART = {
  Anfíbio: ['drop', '#4aa8d8'],
  'Asas de Inseto': ['wing', '#7fc8a9'],
  'Cuspe Ácido': ['drop', '#9dff5a'],
  Esporos: ['spores', '#b6c45a'],
  'Homem-Fera': ['claw', '#d8874a'],
  'Ímã Humano': ['magnet', '#c85050'],
  Insetóide: ['shell', '#8fa34a'],
  Luminescência: ['sun', '#f0d060'],
  Necrófago: ['fang', '#a05a5a'],
  'Papa-Podridão': ['rot', '#7a9a3a'],
  Parasita: ['tentacle', '#c25bb0'],
  Patocinese: ['mind', '#e07aa0'],
  'Pernas de Rã': ['leap', '#5ac85a'],
  Pirocinese: ['flame', '#ec7a2a'],
  'Planta Humana': ['leaf', '#5aa84a'],
  'Quatro Braços': ['arms', '#c8a050'],
  Rastreador: ['eye', '#c8b47a'],
  'Reflexos Extremos': ['bolt', '#f0e050'],
  Reptiliano: ['slit', '#6ab07a'],
  Sonar: ['waves', '#6a9ae0'],
  'Sopro de Fogo': ['flame', '#e84a2a'],
  Telepatia: ['mind', '#9a7ae0'],
  'Terror Mental': ['spiral', '#7a4ac8'],
  Titereiteiro: ['strings', '#b07ad8'],
  Velocista: ['bolt', '#e0a030'],
};

export const mutationColor = (name) => (ART[name] || ['', '#aeb969'])[1];

export function mutationGlyph(name, size = 64) {
  const [glyph, color] = ART[name] || ['spiral', '#aeb969'];
  return `<svg class="mut-glyph" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><g fill="${color}" fill-opacity=".22" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${G[glyph]}</g></svg>`;
}
