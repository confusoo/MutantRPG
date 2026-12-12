// Original token icons for the Zone Table, drawn as simple SVG silhouettes.
// Roles for the players, plus common Zone threats and markers for the GM.
// All shapes are our own; nothing is traced from official art.

import { DEALER_TOKEN_SVG } from './dealer-art.js';

const B = '#e8dcc4'; // bone
const D = '#14110d'; // dark

function gearPath(cx, cy, r, teeth, depth) {
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a1 = (Math.PI * i) / teeth, rr = i % 2 ? r - depth : r;
    const a0 = a1 - Math.PI / teeth / 2.4, a2 = a1 + Math.PI / teeth / 2.4;
    pts.push([cx + rr * Math.cos(a0), cy + rr * Math.sin(a0)], [cx + rr * Math.cos(a2), cy + rr * Math.sin(a2)]);
  }
  return 'M' + pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L') + 'Z';
}
function trefoil(cx, cy) {
  let s = '';
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 - Math.PI / 2, x = cx + 22 * Math.cos(a), y = cy + 22 * Math.sin(a);
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15"/>`;
  }
  return s + `<circle cx="${cx}" cy="${cy}" r="9" fill="${D}"/><circle cx="${cx}" cy="${cy}" r="5"/>`;
}

export const ICONS = [
  // ---------------- player roles ----------------
  { id: 'enforcer', name: 'Enforcer', group: 'role', color: '#7a3b1e',
    svg: `<path d="M22 30 L30 16 L34 30 L42 14 L46 30 L54 13 L58 30 L66 15 L70 30 L78 18 L80 34 Z"/>
      <rect x="22" y="30" width="58" height="40" rx="10"/><path d="M22 52 Q10 54 14 66 Q20 74 30 68 Z"/>
      <rect x="32" y="68" width="38" height="20" rx="3"/>
      <path d="M34 42 h40 M34 52 h40" stroke="${D}" stroke-width="3" fill="none"/>` },
  { id: 'gearhead', name: 'Gearhead', group: 'role', color: '#4c5a3a',
    svg: `<path d="${gearPath(42, 42, 26, 9, 7)}"/><circle cx="42" cy="42" r="9" fill="${D}"/>
      <path d="M58 60 L84 86" stroke="${B}" stroke-width="10" stroke-linecap="round"/>
      <path d="M50 52 a12 12 0 1 0 14 -14 l-6 8 -8 -2 -2 -8 z" />` },
  { id: 'stalker', name: 'Stalker', group: 'role', color: '#3e5230',
    svg: `<path d="M50 8 C24 10 16 34 18 56 C20 76 30 90 50 92 C70 90 80 76 82 56 C84 34 76 10 50 8 Z"/>
      <path d="M30 40 C32 70 68 70 70 40 Z" fill="${D}"/>
      <circle cx="40" cy="48" r="9" fill="${B}"/><circle cx="60" cy="48" r="9" fill="${B}"/>
      <circle cx="40" cy="48" r="5" fill="#5c9a3a"/><circle cx="60" cy="48" r="5" fill="#5c9a3a"/>
      <rect x="46" y="46" width="8" height="4"/><path d="M36 64 h28" stroke="${B}" stroke-width="3"/>` },
  { id: 'fixer', name: 'Fixer', group: 'role', color: '#6b5420',
    svg: `<rect x="47" y="14" width="6" height="64"/><rect x="30" y="80" width="40" height="8" rx="2"/>
      <path d="M18 30 H82" stroke="${B}" stroke-width="5"/><circle cx="50" cy="16" r="6"/>
      <path d="M22 30 L12 56 H32 Z M78 30 L68 56 H88 Z" fill="none" stroke="${B}" stroke-width="2.5"/>
      <path d="M8 56 a14 8 0 0 0 28 0 Z M64 56 a14 8 0 0 0 28 0 Z"/>
      <rect x="16" y="44" width="5" height="12" rx="2"/><rect x="23" y="46" width="5" height="10" rx="2"/>` },
  { id: 'doghandler', name: 'Dog Handler', group: 'role', color: '#5a4030',
    svg: `<path d="M22 20 L34 44 L28 20 Z M78 20 L66 44 L72 20 Z"/>
      <path d="M26 30 C26 22 40 22 50 26 C60 22 74 22 74 30 L72 56 C70 64 62 70 62 70 L58 86 H42 L38 70 C38 70 30 64 28 56 Z"/>
      <ellipse cx="38" cy="46" rx="5" ry="4" fill="${D}"/><ellipse cx="62" cy="46" rx="5" ry="4" fill="${D}"/>
      <path d="M42 70 Q50 78 58 70 L56 62 H44 Z" fill="${D}"/><ellipse cx="50" cy="62" rx="7" ry="5" fill="${D}"/>` },
  { id: 'chronicler', name: 'Chronicler', group: 'role', color: '#4a3a5a',
    svg: `<path d="M10 30 Q30 24 48 32 V82 Q30 74 10 80 Z M90 30 Q70 24 52 32 V82 Q70 74 90 80 Z"/>
      <path d="M16 40 Q30 36 42 42 M16 50 Q30 46 42 52 M16 60 Q30 56 42 62 M58 42 Q70 36 84 40 M58 52 Q70 46 84 50" stroke="${D}" stroke-width="2.5" fill="none"/>
      <path d="M62 70 C70 40 84 20 94 8 C92 24 84 46 66 70 Z"/>` },
  { id: 'boss', name: 'Boss', group: 'role', color: '#7a2a1e',
    svg: `<path d="M14 72 L10 26 L30 46 L40 16 L50 40 L60 16 L70 46 L90 26 L86 72 Z"/>
      <rect x="14" y="72" width="72" height="12" rx="2"/>
      <circle cx="30" cy="78" r="3" fill="${D}"/><circle cx="50" cy="78" r="3" fill="${D}"/><circle cx="70" cy="78" r="3" fill="${D}"/>
      <path d="M40 16 l-4 -8 M60 16 l4 -8" stroke="${B}" stroke-width="3"/>` },
  { id: 'slave', name: 'Slave', group: 'role', color: '#555048',
    svg: `<rect x="10" y="30" width="34" height="22" rx="11" fill="none" stroke="${B}" stroke-width="7"/>
      <rect x="56" y="48" width="34" height="22" rx="11" fill="none" stroke="${B}" stroke-width="7"/>
      <path d="M44 44 L50 50 M50 40 L56 52" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <path d="M20 74 l6 -6 M30 80 l2 -8 M76 26 l-4 8 M84 32 l-6 4" stroke="${B}" stroke-width="3"/>` },

  // ---------------- Zone threats & people ----------------
  { id: 'ghoul', name: 'Zone ghoul', group: 'threat', color: '#6e1c1c',
    svg: `<path d="M50 6 C26 6 18 28 18 50 C18 76 32 94 50 94 C68 94 82 76 82 50 C82 28 74 6 50 6 Z"/>
      <path d="M30 40 L44 44 L30 50 Z M70 40 L56 44 L70 50 Z" fill="${D}"/>
      <path d="M34 70 H66" stroke="${D}" stroke-width="4"/>
      <path d="M38 64 V76 M44 64 V76 M50 64 V76 M56 64 V76 M62 64 V76" stroke="${D}" stroke-width="2.5"/>
      <path d="M50 10 V30 M40 14 L44 28 M60 14 L56 28" stroke="${D}" stroke-width="2"/>` },
  { id: 'cultist', name: 'Cultist', group: 'threat', color: '#3a2448',
    svg: `<path d="M50 4 L20 40 C14 60 14 80 18 96 H82 C86 80 86 60 80 40 Z"/>
      <path d="M50 26 C34 30 30 48 34 64 C40 72 60 72 66 64 C70 48 66 30 50 26 Z" fill="${D}"/>
      <path d="M36 48 Q50 36 64 48 Q50 60 36 48 Z" fill="#d9b72b"/><circle cx="50" cy="48" r="5" fill="${D}"/>` },
  { id: 'helldriver', name: 'Helldriver', group: 'threat', color: '#8a3a12',
    svg: `<path d="M38 22 L42 4 L46 22 L50 2 L54 22 L58 4 L62 22 Z"/>
      <path d="M20 52 C20 28 34 20 50 20 C66 20 80 28 80 52 V66 H20 Z"/>
      <rect x="22" y="42" width="56" height="16" rx="8" fill="${D}"/>
      <circle cx="36" cy="50" r="6" fill="#c4572a"/><circle cx="64" cy="50" r="6" fill="#c4572a"/>
      <path d="M28 66 L36 92 H64 L72 66 Z"/><path d="M40 74 h20 M40 82 h20" stroke="${D}" stroke-width="3"/>` },
  { id: 'morlock', name: 'Morlock', group: 'threat', color: '#3d4a4a',
    svg: `<path d="M50 8 C24 8 14 30 16 52 C18 78 34 94 50 94 C66 94 82 78 84 52 C86 30 76 8 50 8 Z"/>
      <ellipse cx="34" cy="48" rx="12" ry="14" fill="${D}"/><ellipse cx="66" cy="48" rx="12" ry="14" fill="${D}"/>
      <circle cx="36" cy="46" r="5" fill="#f2f0d0"/><circle cx="68" cy="46" r="5" fill="#f2f0d0"/>
      <path d="M40 76 Q50 70 60 76" stroke="${D}" stroke-width="3" fill="none"/><path d="M10 40 L18 46 M90 40 L82 46" stroke="${B}" stroke-width="4"/>` },
  { id: 'zonedog', name: 'Zone dog', group: 'threat', color: '#5a2418',
    svg: `<path d="M18 14 L34 40 L30 14 Z M82 14 L66 40 L70 14 Z"/>
      <path d="M24 28 C26 20 40 20 50 24 C60 20 74 20 76 28 L74 52 C72 62 64 70 64 70 L60 90 H40 L36 70 C36 70 28 62 26 52 Z"/>
      <path d="M32 42 L44 46 L34 50 Z M68 42 L56 46 L66 50 Z" fill="#c42222"/>
      <path d="M38 70 Q50 82 62 70 L58 60 H42 Z" fill="${D}"/>
      <path d="M42 66 l3 8 3 -8 M52 66 l3 8 3 -8" fill="${B}"/>` },
  { id: 'rotant', name: 'Rot ants', group: 'threat', color: '#4a5a1a',
    svg: `<ellipse cx="50" cy="22" rx="10" ry="9"/><ellipse cx="50" cy="44" rx="9" ry="12"/><ellipse cx="50" cy="74" rx="14" ry="18"/>
      <path d="M42 40 L18 30 M42 46 L16 50 M42 52 L20 70 M58 40 L82 30 M58 46 L84 50 M58 52 L80 70 M46 14 L36 2 M54 14 L64 2" stroke="${B}" stroke-width="4" stroke-linecap="round" fill="none"/>
      <circle cx="45" cy="20" r="2.5" fill="#c42222"/><circle cx="55" cy="20" r="2.5" fill="#c42222"/>` },
  { id: 'rat', name: 'Zone rats', group: 'threat', color: '#4a3c34',
    svg: `<path d="M12 62 C14 40 34 30 56 34 C70 36 82 44 88 56 L80 60 C76 70 64 74 48 74 C30 74 16 72 12 62 Z"/>
      <circle cx="54" cy="32" r="9"/><circle cx="76" cy="54" r="3" fill="#c42222"/>
      <path d="M12 62 C2 64 4 84 20 82 C30 80 34 86 40 92" stroke="${B}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M86 58 l8 -4 M86 60 l8 2" stroke="${B}" stroke-width="2"/><path d="M34 74 v10 M58 74 v10" stroke="${B}" stroke-width="5"/>` },
  { id: 'killertree', name: 'Killer tree', group: 'threat', color: '#2e3a1a',
    svg: `<path d="M44 96 L46 54 L28 36 L14 40 L26 30 L12 18 L30 24 L40 10 L42 28 L50 40 L58 28 L60 10 L70 24 L88 18 L74 30 L86 40 L72 36 L54 54 L56 96 Z"/>
      <path d="M44 66 Q50 62 56 66 M44 76 Q50 72 56 76" stroke="${D}" stroke-width="2.5" fill="none"/>
      <circle cx="45" cy="58" r="2.5" fill="#d9b72b"/><circle cx="55" cy="58" r="2.5" fill="#d9b72b"/>` },
  { id: 'automaton', name: 'Automaton', group: 'threat', color: '#3a4450',
    svg: `<rect x="20" y="24" width="60" height="52" rx="6"/><path d="M50 24 V10" stroke="${B}" stroke-width="4"/><circle cx="50" cy="8" r="5" fill="#c42222"/>
      <rect x="28" y="36" width="44" height="14" rx="3" fill="${D}"/><rect x="34" y="40" width="32" height="6" fill="#c42222"/>
      <path d="M32 62 h36 M32 68 h36" stroke="${D}" stroke-width="3"/><rect x="10" y="40" width="10" height="20" rx="2"/><rect x="80" y="40" width="10" height="20" rx="2"/>
      <rect x="36" y="76" width="28" height="14"/>` },
  { id: 'wasps', name: 'Zone wasps', group: 'threat', color: '#6a5a10',
    svg: `<ellipse cx="34" cy="38" rx="18" ry="10" transform="rotate(-25 34 38)" opacity=".7"/><ellipse cx="66" cy="38" rx="18" ry="10" transform="rotate(25 66 38)" opacity=".7"/>
      <circle cx="50" cy="30" r="9"/><ellipse cx="50" cy="66" rx="13" ry="24"/>
      <path d="M38 58 h24 M38 70 h24" stroke="${D}" stroke-width="5"/><path d="M50 90 L50 98" stroke="${B}" stroke-width="3"/>` },
  { id: 'beast', name: 'Mutant beast', group: 'threat', color: '#5a3a22',
    svg: `<path d="M24 34 C10 28 8 12 14 6 C18 20 28 22 36 26 Z M76 34 C90 28 92 12 86 6 C82 20 72 22 64 26 Z"/>
      <path d="M30 24 C40 18 60 18 70 24 L74 50 C72 64 62 72 60 90 H40 C38 72 28 64 26 50 Z"/>
      <path d="M34 42 L44 46 L36 50 Z M66 42 L56 46 L64 50 Z" fill="#d9b72b"/>
      <ellipse cx="50" cy="74" rx="9" ry="6" fill="${D}"/><circle cx="46" cy="74" r="2" fill="${B}"/><circle cx="54" cy="74" r="2" fill="${B}"/>` },
  { id: 'cannibal', name: 'Cannibal', group: 'threat', color: '#5a1a1a',
    svg: `<path d="M18 18 L82 82 M82 18 L18 82" stroke="${B}" stroke-width="10" stroke-linecap="round"/>
      <circle cx="16" cy="14" r="7"/><circle cx="12" cy="22" r="7"/><circle cx="84" cy="86" r="7"/><circle cx="88" cy="78" r="7"/>
      <circle cx="84" cy="14" r="7"/><circle cx="88" cy="22" r="7"/><circle cx="16" cy="86" r="7"/><circle cx="12" cy="78" r="7"/>
      <path d="M34 34 h32 v18 c0 14 -32 14 -32 0 Z" /><circle cx="43" cy="44" r="4" fill="${D}"/><circle cx="57" cy="44" r="4" fill="${D}"/>` },
  { id: 'nomad', name: 'Nomad', group: 'threat', color: '#6a5030',
    svg: `<path d="M50 6 C30 6 20 22 20 40 V60 C20 80 34 94 50 94 C66 94 80 80 80 60 V40 C80 22 70 6 50 6 Z"/>
      <path d="M20 54 C30 50 70 50 80 54 V70 C70 74 30 74 20 70 Z" fill="${D}" opacity=".85"/>
      <path d="M26 36 C36 30 64 30 74 36 V44 H26 Z" fill="${D}"/><circle cx="40" cy="40" r="3" fill="${B}"/><circle cx="60" cy="40" r="3" fill="${B}"/>
      <path d="M80 56 L94 70" stroke="${B}" stroke-width="5" stroke-linecap="round"/>` },
  { id: 'exile', name: 'Exiled mutant', group: 'threat', color: '#4a4a2a',
    svg: `<path d="M50 10 C34 10 26 22 26 36 C26 52 36 60 50 60 C64 60 74 52 74 36 C74 22 66 10 50 10 Z"/>
      <path d="M14 96 C14 72 30 62 50 62 C70 62 86 72 86 96 Z"/>
      <path d="M62 14 C72 4 86 8 88 20 C80 16 72 18 66 24 Z"/>
      <circle cx="40" cy="34" r="4" fill="${D}"/><circle cx="60" cy="34" r="6" fill="${D}"/><circle cx="60" cy="34" r="2" fill="#5c9a3a"/>` },
  { id: 'arkmutant', name: 'Ark mutant (NPC)', group: 'people', color: '#4a4036',
    svg: `<circle cx="50" cy="34" r="20"/><path d="M14 96 C14 70 30 58 50 58 C70 58 86 70 86 96 Z"/>
      <circle cx="43" cy="32" r="3" fill="${D}"/><circle cx="57" cy="32" r="3" fill="${D}"/><path d="M44 42 Q50 46 56 42" stroke="${D}" stroke-width="2.5" fill="none"/>` },
  { id: 'trader', name: 'Water trader', group: 'people', color: '#2f4a5a',
    svg: `<path d="M50 8 C44 22 32 36 32 52 C32 66 40 76 50 76 C60 76 68 66 68 52 C68 36 56 22 50 8 Z"/>
      <path d="M42 54 Q42 66 52 68" stroke="${D}" stroke-width="3" fill="none"/><rect x="28" y="80" width="44" height="10" rx="3"/>` },
  // El Tigre, the card-dealing NPC: stand next to him and he deals you a hand of blackjack
  { id: 'dealer', name: 'El Tigre (blackjack)', group: 'people', color: '#b8231f', svg: DEALER_TOKEN_SVG },

  // ---------------- phenomena & markers ----------------
  { id: 'acidrain', name: 'Acid rain', group: 'phenomenon', color: '#3a4a1a',
    svg: `<path d="M22 54 C8 54 8 34 22 34 C22 18 42 14 50 24 C58 12 80 16 80 34 C94 34 94 54 80 54 Z"/>
      <path d="M28 64 l-6 12 M44 64 l-6 12 M60 64 l-6 12 M76 64 l-6 12 M36 80 l-5 10 M52 80 l-5 10 M68 80 l-5 10" stroke="#9fd34a" stroke-width="4" stroke-linecap="round"/>` },
  { id: 'rothotspot', name: 'Rot hotspot', group: 'phenomenon', color: '#2a3a10', svg: trefoil(50, 52) },
  { id: 'storm', name: 'Zone storm', group: 'phenomenon', color: '#2a3048',
    svg: `<path d="M20 48 C6 48 6 28 20 28 C22 12 42 10 50 20 C58 8 80 12 80 28 C94 28 94 48 80 48 Z"/>
      <path d="M54 48 L40 72 H52 L44 96 L68 64 H56 L64 48 Z" fill="#d9b72b"/>` },
  { id: 'artifact', name: 'Artifact', group: 'marker', color: '#2a3a4a',
    svg: `<path d="M14 36 L50 20 L86 36 L50 52 Z"/><path d="M14 36 V70 L50 86 V52 Z" opacity=".8"/><path d="M86 36 V70 L50 86 V52 Z" opacity=".6"/>
      <path d="M50 52 V86" stroke="${D}" stroke-width="2"/><path d="M28 30 L64 46" stroke="${D}" stroke-width="3"/>` },
  { id: 'loot', name: 'Grub & water', group: 'marker', color: '#3a4a2a',
    svg: `<rect x="14" y="44" width="34" height="40" rx="4"/><rect x="18" y="38" width="26" height="8" rx="2"/>
      <path d="M68 14 C62 30 52 44 52 60 C52 74 60 84 68 84 C76 84 84 74 84 60 C84 44 74 30 68 14 Z"/>
      <path d="M20 58 h22 M20 68 h22" stroke="${D}" stroke-width="3"/>` },
  { id: 'ruin', name: 'Ruin', group: 'marker', color: '#3a3530',
    svg: `<path d="M10 90 V40 L24 30 V50 L34 44 V20 L50 12 V36 L60 30 V54 L74 46 V30 L90 40 V90 Z"/>
      <rect x="20" y="60" width="10" height="12" fill="${D}"/><rect x="44" y="50" width="10" height="12" fill="${D}"/><rect x="66" y="62" width="10" height="12" fill="${D}"/>
      <path d="M40 90 V76 H58 V90" fill="${D}"/>` },
];

export const ROLE_ICON = {
  Enforcer: 'enforcer', Gearhead: 'gearhead', Stalker: 'stalker', Fixer: 'fixer',
  'Dog Handler': 'doghandler', Chronicler: 'chronicler', Boss: 'boss', Slave: 'slave',
};

export const iconById = Object.fromEntries(ICONS.map((i) => [i.id, i]));

export function iconSvg(id, size = 100) {
  const ic = iconById[id];
  if (!ic) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}"><g fill="${B}">${ic.svg}</g></svg>`;
}

// Cached Image objects for drawing on the map canvas.
const cache = new Map();
export function iconImage(id, onload) {
  if (cache.has(id)) return cache.get(id);
  const img = new Image();
  img.onload = onload;
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(iconSvg(id, 200));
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
