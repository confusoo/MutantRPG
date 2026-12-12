// Role portraits for the sheet and the backpack window. The painted ones in
// public/portraits/ are used; the SVG busts below are the earlier drawn versions,
// kept as a light fallback. A player can upload their own picture instead.

const INK = '#1b1612';
const o = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;

// shared pieces
// no gradients: an SVG id breaks when the same picture shows twice on a page
const bg = (c1, c2) => `<rect width="120" height="150" fill="${c2}"/><ellipse cx="60" cy="58" rx="78" ry="82" fill="${c1}" opacity=".45"/>
  <ellipse cx="60" cy="56" rx="56" ry="60" fill="${c1}" opacity=".5"/><ellipse cx="60" cy="54" rx="34" ry="38" fill="${c1}" opacity=".45"/>
  <g opacity=".18" stroke="#000" stroke-width="1">${[20, 45, 70, 95, 120, 145].map((y) => `<path d="M0 ${y} Q60 ${y - 8} 120 ${y}" fill="none"/>`).join('')}</g>`;
const body = (cloth, skin) => `<path d="M14 150 Q16 112 44 104 L60 112 L76 104 Q104 112 106 150 Z" fill="${cloth}" ${o}/>
  <path d="M50 92 L50 106 Q60 114 70 106 L70 92 Z" fill="${skin}" ${o}/>`;
const head = (skin, w = 26, h = 31) => `<ellipse cx="60" cy="66" rx="${w}" ry="${h}" fill="${skin}" ${o}/>
  <ellipse cx="${60 - w}" cy="68" rx="5" ry="8" fill="${skin}" ${o}/><ellipse cx="${60 + w}" cy="68" rx="5" ry="8" fill="${skin}" ${o}/>
  <ellipse cx="60" cy="66" rx="${w - 1}" ry="${h - 1}" fill="${skin}"/>`;
const eyes = (y = 64, c = '#f4ecd8', pupil = INK, dx = 10) => `<ellipse cx="${60 - dx}" cy="${y}" rx="5" ry="4" fill="${c}" ${o}/><ellipse cx="${60 + dx}" cy="${y}" rx="5" ry="4" fill="${c}" ${o}/>
  <circle cx="${60 - dx}" cy="${y}" r="2" fill="${pupil}"/><circle cx="${60 + dx}" cy="${y}" r="2" fill="${pupil}"/>`;
const brows = (y = 56, tilt = 2) => `<path d="M44 ${y + tilt} L56 ${y}" ${o} fill="none" stroke-width="3"/><path d="M64 ${y} L76 ${y + tilt}" ${o} fill="none" stroke-width="3"/>`;
const nose = `<path d="M60 66 L56 76 L61 77" fill="none" ${o} stroke-width="2"/>`;
const mouth = (d = 'M52 86 Q60 89 68 86') => `<path d="${d}" fill="none" ${o}/>`;
const scar = (x = 70, y = 56) => `<path d="M${x} ${y} L${x + 8} ${y + 20}" stroke="#7a2b22" stroke-width="2"/><path d="M${x + 1} ${y + 6} l5 -2 M${x + 3} ${y + 12} l5 -2" stroke="#7a2b22" stroke-width="1.5"/>`;
const sores = (pts, c = '#7c8f3a') => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".8"/>`).join('');

const P = {
  Enforcer: () => bg('#8d3a2a', '#2b1410', 'en') + body('#4b3a2c', '#b98a68')
    + `<path d="M18 128 Q20 104 42 102 L46 120 Z" fill="#8a8f93" ${o}/><path d="M24 112 l-6 -8 M32 106 l-3 -9 M40 103 l1 -9" ${o}/>`
    + `<path d="M48 108 L60 124 L72 108" fill="none" ${o}/><path d="M60 124 L60 150" ${o}/>`
    + head('#b98a68', 28, 30)
    + `<path d="M54 38 Q60 22 66 38 L66 46 L54 46 Z" fill="#b8321f" ${o}/>`
    + brows(57, 4) + eyes(65) + nose + mouth('M50 87 L70 85') + scar(68, 54)
    + `<path d="M40 82 Q60 104 80 82 L78 92 Q60 108 42 92 Z" fill="#3b2a20" opacity=".55"/>`,

  Gearhead: () => bg('#c98a2e', '#3a2410', 'ge') + body('#3f5a6b', '#d3a27c')
    + `<path d="M46 108 L46 150 M74 108 L74 150" ${o}/><rect x="52" y="122" width="16" height="12" fill="#2e4452" ${o}/>`
    + `<path d="M84 118 l14 -14 m-4 -4 a6 6 0 1 0 8 8 l-4 -4 Z" fill="#9aa3a8" ${o}/>`
    + head('#d3a27c')
    + `<path d="M34 54 Q60 30 86 54 Q80 40 60 36 Q40 40 34 54 Z" fill="#5a3b22" ${o}/>`
    + `<rect x="34" y="44" width="52" height="7" rx="3" fill="#3a3430" ${o}/>`
    + `<circle cx="48" cy="46" r="8" fill="#e0a43a" ${o}/><circle cx="72" cy="46" r="8" fill="#e0a43a" ${o}/><circle cx="48" cy="46" r="4" fill="#7fd0e0"/><circle cx="72" cy="46" r="4" fill="#7fd0e0"/>`
    + eyes(66) + nose + mouth('M52 85 Q60 90 69 84')
    + `<path d="M40 78 q6 4 10 0" stroke="#2b2420" stroke-width="3" opacity=".55" fill="none"/>`,

  Stalker: () => bg('#5e7a3e', '#17200f', 'st') + body('#556b3a', '#a7b27a')
    + `<path d="M30 150 L88 102" stroke="#5a3b22" stroke-width="5"/><path d="M30 150 L88 102" ${o} stroke-width="1" fill="none"/>`
    + `<path d="M26 104 Q24 52 60 30 Q96 52 94 104 Q78 92 60 96 Q42 92 26 104 Z" fill="#3e4f2a" ${o}/>`
    + `<ellipse cx="60" cy="68" rx="22" ry="27" fill="#a7b27a" ${o}/>`
    + `<path d="M38 72 Q60 66 82 72 L80 92 Q60 100 40 92 Z" fill="#8a7a5a" ${o}/><path d="M44 80 h32 M46 87 h28" stroke="#6b5c40" stroke-width="1.5"/>`
    + `<path d="M40 60 L80 60" stroke="#2a2418" stroke-width="10" opacity=".35"/>` + eyes(62, '#f4ecd8', '#3a7a2a', 9)
    + `<path d="M44 55 L56 57 M64 57 L76 55" ${o} stroke-width="3"/>`,

  Fixer: () => bg('#6b4a8a', '#1d1428', 'fx') + body('#5b2f3a', '#c49a7a')
    + `<path d="M44 104 L56 132 L60 118 L64 132 L76 104" fill="#e8dcc0" ${o}/><path d="M60 118 L60 150" stroke="#c8a23a" stroke-width="3"/>`
    + head('#c49a7a', 25, 30)
    + `<path d="M26 50 Q60 42 94 50 L86 54 Q60 48 34 54 Z" fill="#2c2620" ${o}/><path d="M38 50 Q40 22 60 22 Q80 22 82 50 Z" fill="#3a3028" ${o}/><path d="M40 44 h40" stroke="#a83a3a" stroke-width="4"/>`
    + brows(58, -1) + `<ellipse cx="50" cy="65" rx="5" ry="2.5" fill="#f4ecd8" ${o}/><ellipse cx="70" cy="65" rx="5" ry="2.5" fill="#f4ecd8" ${o}/><circle cx="51" cy="65" r="1.8" fill="${INK}"/><circle cx="71" cy="65" r="1.8" fill="${INK}"/>`
    + nose + mouth('M50 84 Q62 92 72 82') + `<rect x="61" y="86" width="4" height="3" fill="#e0b83a" ${o} stroke-width="1"/>`
    + `<path d="M48 90 q12 6 22 0" stroke="#3a2a22" stroke-width="2" fill="none" opacity=".5"/>`,

  'Dog Handler': () => bg('#7a5a3a', '#22180f', 'dh') + body('#6b4a2e', '#c9a07e')
    + `<path d="M20 120 Q30 100 46 104 Q60 112 74 104 Q90 100 100 120 Q86 112 74 116 Q60 122 46 116 Q34 112 20 120 Z" fill="#c8b8a0" ${o}/>`
    + `<path d="M78 150 Q80 132 96 128 Q114 128 118 150 Z" fill="#6b5a4a" ${o}/>`
    + `<path d="M88 104 L84 86 L98 98 Z M108 100 L116 84 L116 104 Z" fill="#4a3a2e" ${o}/>`
    + `<ellipse cx="102" cy="112" rx="15" ry="14" fill="#7a6656" ${o}/><ellipse cx="88" cy="120" rx="10" ry="7" fill="#9a8470" ${o}/>`
    + `<ellipse cx="80" cy="118" rx="3.5" ry="2.6" fill="${INK}"/><path d="M80 124 Q86 128 92 124" fill="none" ${o} stroke-width="1.6"/><path d="M84 126 l1 3 l2 -2.5" fill="#f4ecd8" stroke="${INK}" stroke-width="1"/>`
    + `<circle cx="98" cy="106" r="2.6" fill="#e0b83a" ${o} stroke-width="1"/><circle cx="98" cy="106" r="1" fill="${INK}"/><path d="M94 101 l8 1" ${o} stroke-width="1.8"/>`
    + `<path d="M92 128 Q104 134 114 126" stroke="#b8321f" stroke-width="4" fill="none"/><path d="M98 131 l2 5 M106 130 l2 5" stroke="#9aa3a8" stroke-width="2"/>`
    + head('#c9a07e')
    + `<path d="M34 58 Q34 34 60 32 Q86 34 86 58 Q80 44 60 44 Q40 44 34 58 Z" fill="#7a5230" ${o}/><path d="M36 60 Q32 76 36 86" stroke="#7a5230" stroke-width="5" fill="none"/>`
    + brows(57, 1) + eyes(65) + nose + mouth('M52 86 Q60 90 68 86')
    + `<path d="M74 70 l6 4 m-6 0 l6 -4" stroke="#7a2b22" stroke-width="1.5"/>`,

  Chronicler: () => bg('#3a6a7a', '#0f1d22', 'ch') + body('#7a6a4a', '#d8b896')
    + `<path d="M36 106 Q60 124 84 106 L86 118 Q60 134 34 118 Z" fill="#b8423a" ${o}/>`
    + `<rect x="20" y="118" width="26" height="30" rx="2" fill="#8a4a2a" ${o}/><path d="M24 124 h18 M24 130 h18 M24 136 h12" stroke="#e8dcc0" stroke-width="1.5"/>`
    + head('#d8b896', 25, 31)
    + `<path d="M35 56 Q36 30 60 30 Q84 30 85 56 Q78 42 66 40 Q56 48 40 48 Z" fill="#cfcfc4" ${o}/>`
    + `<path d="M86 40 L72 62" stroke="#e8dcc0" stroke-width="3"/><path d="M86 40 L72 62" ${o} stroke-width="1" fill="none"/>`
    + `<circle cx="50" cy="65" r="7.5" fill="#bfe0ea" fill-opacity=".35" ${o}/><circle cx="70" cy="65" r="7.5" fill="#bfe0ea" fill-opacity=".35" ${o}/><path d="M57.5 65 h5" ${o}/>`
    + `<circle cx="50" cy="65" r="2" fill="${INK}"/><circle cx="70" cy="65" r="2" fill="${INK}"/>` + brows(54, 0) + nose + mouth('M53 86 Q60 88 67 86'),

  Boss: () => bg('#b8902a', '#2a1c08', 'bo') + body('#6a2a2a', '#b88a6a')
    + `<path d="M12 150 Q10 110 40 100 Q50 96 52 106 Q46 124 50 150 Z M108 150 Q110 110 80 100 Q70 96 68 106 Q74 124 70 150 Z" fill="#8a7050" ${o}/>`
    + `<path d="M20 116 q4 -4 8 0 q4 -4 8 0 M84 116 q4 -4 8 0 q4 -4 8 0" stroke="#5a4a30" stroke-width="1.5" fill="none"/>`
    + `<circle cx="60" cy="124" r="6" fill="#e0c04a" ${o}/>`
    + head('#b88a6a', 28, 31)
    + `<path d="M36 44 L38 26 L46 36 L52 20 L60 34 L68 20 L74 36 L82 26 L84 44 Z" fill="#c8a23a" ${o}/><circle cx="60" cy="38" r="3" fill="#b8321f" ${o} stroke-width="1"/><path d="M40 44 h40" stroke="#8a6a1a" stroke-width="2"/>`
    + `<path d="M40 56 L80 68" stroke="${INK}" stroke-width="2"/><ellipse cx="49" cy="64" rx="7" ry="6" fill="${INK}"/>`
    + `<ellipse cx="70" cy="65" rx="5" ry="4" fill="#f4ecd8" ${o}/><circle cx="70" cy="65" r="2" fill="${INK}"/><path d="M63 57 L77 59" ${o} stroke-width="3"/>`
    + nose + `<path d="M44 82 Q60 104 76 82 Q72 96 60 98 Q48 96 44 82 Z" fill="#4a3020" ${o}/>` + mouth('M53 86 L67 86'),

  Slave: () => bg('#6b6a64', '#1c1b19', 'sl') + body('#8a7a62', '#b99474')
    + `<path d="M24 150 Q30 120 50 110 M96 150 Q90 120 70 110" stroke="#6a5a44" stroke-width="2" fill="none"/><path d="M30 130 l8 -2 M86 128 l6 4" stroke="#6a5a44" stroke-width="1.5"/>`
    + `<rect x="46" y="98" width="28" height="9" rx="3" fill="#7a7f84" ${o}/><circle cx="60" cy="112" r="4" fill="none" ${o}/><path d="M60 116 Q58 130 62 150" stroke="#7a7f84" stroke-width="3" fill="none"/>`
    + head('#b99474', 25, 30)
    + `<path d="M36 52 Q40 36 60 35 Q80 36 84 52" fill="none" stroke="#5a4636" stroke-width="2" stroke-dasharray="1 3"/>`
    + brows(57, -3) + eyes(65) + nose + mouth('M52 87 Q60 84 68 87') + sores([[44, 78, 2.5], [74, 50, 2], [77, 80, 1.6]])
    + `<path d="M45 74 l3 2" stroke="#6a4a3a" stroke-width="1.5"/>`,

  Other: () => bg('#4a6a5a', '#101a16', 'ot') + body('#4a4a3e', '#9fae8a')
    + `<path d="M34 104 Q60 118 86 104" stroke="#7a6a4a" stroke-width="6" fill="none"/>`
    + head('#9fae8a', 27, 31)
    + `<path d="M34 54 Q36 32 60 32 Q84 32 86 54 Q74 44 60 46 Q46 44 34 54 Z" fill="#3a4a30" ${o}/>`
    + `<path d="M40 70 Q60 60 80 70 L78 90 Q60 100 42 90 Z" fill="#5a5f52" ${o}/>`
    + `<circle cx="60" cy="88" r="7" fill="#3a3d36" ${o}/><circle cx="60" cy="88" r="3" fill="#20221e"/>`
    + `<circle cx="49" cy="68" r="7" fill="#d7e6a0" ${o}/><circle cx="71" cy="68" r="7" fill="#d7e6a0" ${o}/><circle cx="49" cy="68" r="3" fill="#6a7a3a"/><circle cx="71" cy="68" r="3" fill="#6a7a3a"/>`
    + `<ellipse cx="60" cy="50" rx="4" ry="3" fill="#f4ecd8" ${o} stroke-width="1.6"/><circle cx="60" cy="50" r="1.5" fill="#b8321f"/>`,
};

const cache = new Map();
export function portraitSvg(role) {
  const r = P[role] ? role : 'Other';
  if (!cache.has(r)) cache.set(r, `<svg class="portrait" viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${P[r]()}</svg>`);
  return cache.get(r);
}

// Painted portrait per role (art the group supplied), in public/portraits/.
const ART = { Enforcer: 'enforcer', Gearhead: 'gearhead', Stalker: 'stalker', Fixer: 'fixer', 'Dog Handler': 'dog-handler', Chronicler: 'chronicler', Boss: 'boss', Slave: 'slave', Other: 'other' };
export const portraitUrl = (role) => `/portraits/${ART[role] || 'other'}.webp`;

// The player's own picture, or the role's portrait.
export function avatarHtml(sheet, cls = 'avatar') {
  return `<img class="${cls}" src="${sheet?.avatar || portraitUrl(sheet?.role)}" alt="">`;
}

export const PORTRAIT_ROLES = Object.keys(P);
