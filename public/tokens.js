import { spriteUrl } from './sprites.js';
export const ICONS = [
  { id: 'nara', name: 'Nara', group: 'people', color: '#427a72' },
  { id: 'ivo', name: 'Ivo', group: 'people', color: '#94713a' },
  { id: 'sira', name: 'Sira', group: 'people', color: '#723452' },
  { id: 'cobrador', name: 'Cobrador', group: 'threat', color: '#873824' },
  { id: 'vigia', name: 'Vigia', group: 'threat', color: '#446171' },
  { id: 'enforcer', name: 'Enforcer', group: 'role', color: '#7a3b1e' },
  { id: 'gearhead', name: 'Gearhead', group: 'role', color: '#4c5a3a' },
  { id: 'stalker', name: 'Stalker', group: 'role', color: '#3e5230' },
  { id: 'fixer', name: 'Fixer', group: 'role', color: '#6b5420' },
  { id: 'doghandler', name: 'Dog Handler', group: 'role', color: '#5a4030' },
  { id: 'chronicler', name: 'Chronicler', group: 'role', color: '#4a3a5a' },
  { id: 'boss', name: 'Boss', group: 'role', color: '#7a2a1e' },
  { id: 'slave', name: 'Slave', group: 'role', color: '#555048' },
  { id: 'companion', name: 'Cão do Adestrador', group: 'people', color: '#984329' },
  { id: 'ghoul', name: 'Zone ghoul', group: 'threat', color: '#6e1c1c' },
  { id: 'cultist', name: 'Cultist', group: 'threat', color: '#3a2448' },
  { id: 'helldriver', name: 'Helldriver', group: 'threat', color: '#8a3a12' },
  { id: 'morlock', name: 'Morlock', group: 'threat', color: '#3d4a4a' },
  { id: 'zonedog', name: 'Zone dog', group: 'threat', color: '#5a2418' },
  { id: 'rotant', name: 'Rot ants', group: 'threat', color: '#4a5a1a' },
  { id: 'rat', name: 'Zone rats', group: 'threat', color: '#4a3c34' },
  { id: 'killertree', name: 'Killer tree', group: 'threat', color: '#2e3a1a' },
  { id: 'automaton', name: 'Automaton', group: 'threat', color: '#3a4450' },
  { id: 'wasps', name: 'Zone wasps', group: 'threat', color: '#6a5a10' },
  { id: 'beast', name: 'Mutant beast', group: 'threat', color: '#5a3a22' },
  { id: 'cannibal', name: 'Cannibal', group: 'threat', color: '#5a1a1a' },
  { id: 'nomad', name: 'Nomad', group: 'threat', color: '#6a5030' },
  { id: 'exile', name: 'Exiled mutant', group: 'threat', color: '#4a4a2a' },
  { id: 'arkmutant', name: 'Ark mutant (NPC)', group: 'people', color: '#4a4036' },
  { id: 'trader', name: 'Water trader', group: 'people', color: '#2f4a5a' },
  { id: 'merchant', name: 'Mercante', group: 'people', color: '#427a72' },
  { id: 'medic', name: 'Médico', group: 'people', color: '#427a72' },
  { id: 'mechanic', name: 'Engenhoqueiro', group: 'people', color: '#427a72' },
  { id: 'chief', name: 'Chefão', group: 'people', color: '#427a72' },
  { id: 'archivist', name: 'Arquivista', group: 'people', color: '#427a72' },
  { id: 'scribe', name: 'Escriba', group: 'people', color: '#427a72' },
  { id: 'elder', name: 'Ancião', group: 'people', color: '#427a72' },
  { id: 'oracle', name: 'Oráculo', group: 'people', color: '#427a72' },
  { id: 'novice', name: 'Iniciado', group: 'people', color: '#427a72' },
  { id: 'dealer', name: 'El Tigre (blackjack)', group: 'people', color: '#b8231f' },
  { id: 'acidrain', name: 'Acid rain', group: 'phenomenon', color: '#3a4a1a' },
  { id: 'rothotspot', name: 'Rot hotspot', group: 'phenomenon', color: '#2a3a10' },
  { id: 'storm', name: 'Zone storm', group: 'phenomenon', color: '#2a3048' },
  { id: 'artifact', name: 'Artifact', group: 'marker', color: '#2a3a4a' },
  { id: 'loot', name: 'Grub & water', group: 'marker', color: '#3a4a2a' },
  { id: 'ruin', name: 'Ruin', group: 'marker', color: '#3a3530' },
];
export const ROLE_ICON = {
  Enforcer: 'enforcer',
  Gearhead: 'gearhead',
  Stalker: 'stalker',
  Fixer: 'fixer',
  'Dog Handler': 'doghandler',
  Chronicler: 'chronicler',
  Boss: 'boss',
  Slave: 'slave',
};

export const iconById = Object.assign(Object.create(null), Object.fromEntries(ICONS.map((i) => [i.id, i])));

export function iconSvg(id, size = 100) {
  const ic = iconById[id];
  if (!ic) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}"><image width="100" height="100" href="${spriteUrl(id)}" style="image-rendering:pixelated"/></svg>`;
}

// Cached Image objects for drawing on the map canvas.
const cache = new Map();
export function iconImage(id, onload) {
  if (cache.has(id)) return cache.get(id);
  const img = new Image();
  img.onload = onload;
  img.src = spriteUrl(id);
  cache.set(id, img);
  return img;
}
const photoCache = new Map();
export function photoImage(dataUrl, onload) {
  if (photoCache.has(dataUrl)) return photoCache.get(dataUrl);
  const img = new Image();
  img.onload = onload;
  img.src = dataUrl;
  photoCache.set(dataUrl, img);
  return img;
}
