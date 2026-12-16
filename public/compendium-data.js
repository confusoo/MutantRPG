// Enemies and map events of the Compêndio da Zona I places (Ilha da Mãe-Casco,
// O Ovo de Prata, A Horta Velha, Fazenda Feliz). Same shape as FOES and EVENTS
// in scene-data.js, which spreads these in. Numbers and notes are this table's
// own. The Saurians' art comes from the Saurian art work (saurian-art.js).
const F = (label, icon, size, [str, agi, wit, emp], fight, shoot, weapon, armor, extra = {}) => ({
  label, icon, size, attrs: { str, agi, wit, emp }, fight, shoot, weapon, armor, scale: 1, count: 1, arc: true, ...extra,
});
export const ARC_FOES = {
  // Covil dos Sáurios
  saurscout: F('Batedor Sáurio', 'saurscout', 1, [3, 5, 2, 2], 2, 1, ['Lança de vergalhão', 'fight', 1, 2, 'near'], 1,
    { kind: 'normal', count: 3, note: 'Nada como peixe: na água, +2 em Mover. Ataca em grupo e recua.' }),
  saurguard: F('Guarda Sáurio', 'saurguard', 1, [5, 3, 2, 2], 3, 0, ['Lança e cauda', 'fight', 1, 2, 'arm'], 3,
    { kind: 'normal', count: 2, weapon2: ['Chicote de cauda', 'fight', 0, 1, 'arm'], note: 'Armadura de chapa do casco. Cauda derruba (fica Atordoado).' }),
  saurhatch: F('Ninhada Sáuria', 'saurhatch', 1, [1, 4, 1, 1], 1, 0, ['Mordidinhas', 'fight', 0, 1, 'arm'], 0,
    { kind: 'swarm', scale: 0.55, count: 6, note: 'Filhotes. Ferir um faz a Matriarca rugir.' }),
  saurbrute: F('Couraçado Sáurio', 'saurbrute', 2, [8, 2, 1, 1], 3, 0, ['Mandíbula', 'fight', 0, 3, 'arm'], 5,
    { kind: 'big', note: '2×2. Guarda a escada da Mãe-Casco. Não larga quem morde (Preso).' }),
  saurmatriarch: F('Matriarca Tssarah', 'saurmatriarch', 3, [9, 4, 4, 5], 4, 0, ['Garras e presas', 'fight', 1, 3, 'arm'], 4,
    { kind: 'boss', mp: 6, weapon2: ['Golpe de cauda', 'fight', 0, 2, 'near'],
      mutations: ['Rugido da Ninhada: todos os sáurios Perto ganham +1 dado no próximo ataque', 'Escamas de Casco: ignora o 1º ponto de dano de cada golpe', 'Mergulho: some na água e reaparece Perto'],
      note: '3×3. Mãe de metade da ilha. Luta até a morte perto dos ovos; longe deles, aceita trégua.' }),
  scrappirate: F('Pirata da Sucata', 'scrappirate', 1, [3, 4, 2, 2], 2, 2, ['Arpão de sucata', 'shoot', 1, 2, 'short'], 1,
    { kind: 'normal', count: 4, weapon2: ['Facão', 'fight', 1, 2, 'arm'], note: 'Corajosos em bando, covardes sozinhos: se metade cair, o resto foge para as jangadas.' }),
  piratecaptain: F('Capitã Marola', 'piratecaptain', 1, [4, 5, 4, 4], 3, 3, ['Pistola de sinalizador', 'shoot', 1, 2, 'short'], 2,
    { kind: 'boss', skills: { manipulate: 3 }, weapon2: ['Sabre de calota', 'fight', 1, 2, 'arm'],
      mutations: ['Pulmões de Peixe', 'Ninguém a pega de surpresa no mar'],
      note: 'Capitã dos Piratas da Sucata. Negocia antes de lutar e foge de barco quando perde.' }),
  // O Ovo de Prata
  eggdrone: F('Zelador do Ovo', 'eggdrone', 1, [6, 6, 1, 1], 0, 3, ['Feixe de corte', 'shoot', 1, 2, 'near'], 6,
    { kind: 'normal', note: 'Robô flutuante do Ovo. Cobra dívidas. Não sai do Ovo; desliga se o Oráculo morrer.' }),
  // A Horta Velha
  rootthrall: F('Manso', 'rootthrall', 1, [4, 2, 1, 1], 2, 0, ['Abraço de raiz', 'fight', 0, 1, 'arm'], 1,
    { kind: 'normal', count: 3, note: 'Gente da Arca tomada pela Semente. Não sente dor. Curado se a Semente morrer.' }),
  seedmother: F('Coração da Semente', 'seedmother', 3, [10, 1, 5, 6], 3, 0, ['Raízes', 'fight', 1, 2, 'near'], 6,
    { kind: 'boss', still: true, mp: 8, skills: { manipulate: 4 },
      mutations: ['Pólen do Sono: todos Perto rolam Força ou ficam Atordoados', 'Sussurros: fala na cabeça de quem comeu os frutos', 'Brotos: chama 2 Mansos por rodada'],
      note: '3×3. Não anda. Fogo causa dano dobrado.' }),
  // Fazenda Feliz
  happydad: F('Seu Osvaldo', 'happydad', 1, [5, 4, 3, 4], 3, 2, ['Espingarda de caça', 'shoot', 2, 2, 'short'], 1,
    { kind: 'normal', note: 'Sorri até o último golpe.' }),
  happymom: F('Dona Dalva', 'happymom', 1, [3, 4, 4, 5], 2, 0, ['Cutelo de cozinha', 'fight', 1, 2, 'arm'], 0,
    { kind: 'normal', skills: { manipulate: 3 }, note: 'O café dela faz dormir (role Força).' }),
  happygran: F('Vovó Zuleica', 'happygran', 1, [2, 2, 5, 3], 1, 0, ['Agulha de tricô', 'fight', 0, 1, 'arm'], 0,
    { kind: 'boss', mp: 5, mutations: ['Canção do Jantar: quem ouvir rola Empatia ou fica Apavorado', 'Insetóide'], note: 'Ninguém espera dela. Canta, e a família ataca junta.' }),
  happyson: F('Junior', 'happyson', 2, [9, 3, 1, 1], 4, 0, ['Marreta de cerca', 'fight', 2, 3, 'arm'], 2,
    { kind: 'big', note: '2×2. Grandalhão. Solta os cães no primeiro turno.' }),
  farmdogs: F('Cães da Fazenda', 'zdog', 1, [4, 6, 1, 1], 2, 0, ['Mordida', 'fight', 0, 2, 'arm'], 0,
    { kind: 'swarm', scale: 0.8, count: 6, note: 'Sem pelos, de coleira com nome. Mover 3.' }),
};

// Events the GM drops on the map in these places (scene-fx draws them).
export const ARC_EVENTS = {
  rede: { label: 'Rede de pesca', emoji: '🕸', effect: 'preso', size: 2, color: '#8a7a50', text: 'Uma rede cai: quem está embaixo fica Preso.' },
  vapor: { label: 'Vapor do reator', emoji: '♨', effect: 'podre', size: 2, color: '#9cdc4a', text: 'Vapor verde: quem entra é exposto à Podridão.' },
  polen: { label: 'Nuvem de pólen', emoji: '✿', effect: 'tonto', size: 3, color: '#d8d070', text: 'Pólen doce e pesado: quem respira fica Atordoado.' },
  mare: { label: 'Maré subindo', emoji: '🌊', effect: 'lento', size: 3, color: '#41a0a0', text: 'A água sobe até a cintura: anda metade.' },
};
