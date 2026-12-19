// Field manual illustrations. Each plate uses an ink silhouette, metal facets,
// brass fittings and narrow ivory cuts that survive reduction to toolbar size.
const ink='#141718', steel='#879999', edge='#f2e7cb', brass='#efb050', leather='#a45532', dark='#415055';
const path=(d,fill='none',stroke=ink,width=1.6)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const cut=(d,color=edge,width=1.25)=>path(d,'none',color,width);
const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ink}" stroke-width="1.3"/>`;
const plate=(art,box='0 0 32 32')=>`<svg class="field-art" viewBox="${box}" aria-hidden="true"><g stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
const rim=dot(16,16,12,steel)+dot(16,16,9,ink)+cut('M6 12Q8 6 14 5');
const shield=path('M4 7L16 2L28 7L26 20L16 30L6 20Z',steel)+path('M16 5L25 9L23 19L16 26Z',dark)+cut('M7 17L6 8L15 5');
const cartridge=path('M5 26V9L8 3H10L13 9V26Z',brass)+path('M5 10L8 3H10L13 10Z',leather)+cut('M7 12V22')+cut('M5 23H13',ink);
const art={
  move:path('M5 3H17L16 14L21 19L29 21L30 27H2L3 18L6 13Z',leather)+path('M4 16L12 18L17 24H29V28H3Z',dark)+
    cut('M4 25H28M6 5H15M11 9H16M11 12H16M12 15L17 14M15 18L19 17')+cut('M6 28H9M13 28H15M20 28H23M27 28H29',brass,2),
  target:rim+dot(16,16,5,leather)+dot(16,16,2,brass)+cut('M16 2V11M16 21V30M2 16H11M21 16H30',edge,2),
  aim:path('M1 16Q16 -3 31 16Q16 35 1 16Z',edge)+dot(16,16,8,dark)+dot(16,16,4,brass)+cut('M16 2V12M16 20V30',brass,2)+dot(14,13,1.6,edge),
  ready:cartridge+'<g transform="translate(15 -1) rotate(12 9 15)">'+cartridge+'</g>',
  stand:path('M3 16L16 2L29 16H21V25H11V16Z',brass)+cut('M7 15L16 6L22 12M6 29H26',edge,2),
  cover:shield+path('M3 18H29V29H3Z',leather)+cut('M4 23H28M11 19V23M20 24V28',ink)+cut('M5 19H9M13 19H26'),
  guard:shield+path('M16 8L19 13L24 14L20 18L21 23L16 20L11 23L12 18L8 14L14 13Z',brass),
  shoot:path('M3 7H30V15H20L18 20H13L11 28H3L7 15H3Z',steel)+path('M8 15H15L10 27H4Z',leather)+cut('M5 9H28M7 21L11 22M6 24L10 25')+cut('M8 12H29M25 6V8',ink)+dot(19,11,2,brass),
  fight:path('M8 20L24 3L30 2L27 11L13 24Z',steel)+cut('M13 21L26 9L29 4',edge,2)+path('M2 27L10 18L15 22L6 31Z',leather)+cut('M6 16L18 26',brass,3)+cut('M5 26L9 29M8 23L12 26'),
  more:path('M6 6H28L26 30L4 28Z',brass)+path('M9 3L28 5L25 27L6 25Z',edge)+cut('M12 10L23 11M11 15L22 16M10 20L18 21',dark,2)+cut('M4 9H9M3 15H8M3 21H8',leather,3),
  next:path('M3 4L19 16L3 28L7 16Z',brass)+path('M15 4L30 16L15 28L20 16Z',edge)+cut('M6 8L15 15'),
  focus:cut('M3 12V4H11M21 4H29V12M3 20V28H11M21 28H29V20',edge,3)+dot(16,16,6,brass)+dot(16,16,3,dark),
  cancel:rim+cut('M11 11L21 21M21 11L11 21',brass,3),
  mutate:dot(16,16,14,dark)+cut('M10 5C9 15 24 16 22 27M22 5C24 16 8 15 10 27','#cfadef',3)+cut('M12 8H20M12 24H20M14 12H18M14 20H18',edge),
};
export const combatIcon = key=>plate(art[key] || art.more);

const stock=path('M4 14L39 12L43 20L26 21L6 31Z',leather)+cut('M7 16L30 14M10 22L25 18','#ecab71')+cut('M10 14L12 28M14 14L16 26',dark,2);
const grip=path('M36 17H48L41 34H30Z',leather)+cut('M35 27L41 29M37 24L42 26M38 21L43 23',brass);
const receiver=path('M32 10H67L69 19L60 23H34Z',dark)+path('M34 11H66V16H34Z',steel)+cut('M36 12H61')+cut('M39 14L41 10M43 14L45 10M52 14H61',ink)+dot(38,19,1.6,brass)+cut('M44 21Q54 34 56 21M49 21L48 25',steel,2);
const tube=path('M63 12H111V17H63Z',steel)+cut('M66 13H108')+path('M104 10H112V18H104Z',dark);
const wrap=path('M66 14H94L90 21H67Z',leather)+cut('M70 16L69 19M74 16L73 19M78 16L77 19M89 15L88 20',brass);
const scope=path('M43 12V7H59V12M35 3H61L73 1V9L61 7H35Z',dark)+cut('M37 4H63M71 3V7');
const hilt=path('M4 15H42V23H4Z',leather)+cut('M6 16H37')+cut('M10 16L8 22M16 16L14 22M22 16L20 22M28 16L26 22M34 16L32 22',brass,2);
const rifles=stock+receiver+tube;
const pistol=grip+receiver;
const arms={
  assault:rifles+grip+wrap+path('M57 21H69L75 32L64 35Z',steel)+cut('M61 23L66 33M65 23L70 32',dark)+path('M91 13L96 5H99V13Z',ink),
  huntingrifle:rifles+scope+path('M50 20H90L84 24H53Z',leather),
  shotgun:rifles+path('M65 17H103V21H65Z',steel)+wrap+cut('M105 11H111',brass,2),
  scraprifle:rifles+wrap+cut('M22 13L26 20M25 13L29 20M78 11L82 21M81 11L85 21',edge,2)+dot(48,18,3,leather),
  scrapcannon:stock+path('M25 6H110V26H25Z',dark)+path('M26 7H109V15H26Z',steel)+cut('M28 9H108')+cut('M39 6V26M45 6V26M98 6V26M105 6V26',leather,4)+dot(49,26,9,ink)+dot(49,26,5,brass),
  flamer:rifles+grip+path('M6 10Q6 1 16 3H29V26H6Z',leather)+cut('M12 4V25M25 4V25',brass,3)+cut('M13 26Q47 42 79 17',dark,3)+path('M112 20Q116 18 115 10Q124 17 116 21Z',brass),
  pistol:pistol+path('M66 10H80V17H66Z',steel)+cut('M75 10V7',brass,3),
  derringer:grip+path('M34 9H66V21H34Z',brass)+cut('M37 11H64M52 16H66',ink,2)+dot(42,16,4,steel),
  scrappistol:pistol+path('M60 9H84V18H60Z',steel)+cut('M65 9L68 18M69 9L72 18',leather,3),
  revolver:pistol+path('M58 10H87V15H58Z',steel)+path('M44 7H59V21H44Z',steel)+cut('M47 11H56M47 16H56',dark,2),
  flaregun:pistol+path('M51 5H79V20H51Z','#d76332')+cut('M54 8H77M73 6V19',brass,2),
  bow:cut('M5 27Q60 -16 115 27',leather,5)+cut('M5 27H115M58 6H67',edge,2)+cut('M24 24H98L90 20M98 24L90 28',brass,2),
  sling:hilt+cut('M38 19L59 4M38 19L59 33',leather,6)+cut('M59 4L106 18L59 33',brass,2)+dot(106,18,5,steel),
  crossbow:rifles+cut('M83 2L100 15L83 34',leather,5)+cut('M83 2L46 13L83 34M49 10H110',brass),
  grenade:dot(60,20,13,'#728052')+path('M55 8V3H69L78 22H74L66 8Z',steel)+cut('M49 16H71M49 23H71M56 9V31M64 9V31',ink,2)+dot(51,6,4,brass),
  bomb:dot(60,21,13,dark)+cut('M59 10Q60 1 75 5M52 15H68M52 21H68',brass,2)+dot(75,5,3,'#ff6e35'),
  scrapknife:hilt+path('M40 11L93 15L76 23H40Z',steel)+cut('M41 21H75L87 16')+cut('M40 8V27',brass,3),
  machete:hilt+path('M38 13L112 6Q112 27 93 26L38 22Z',steel)+cut('M40 20L94 24Q107 24 110 11',edge,2),
  katana:hilt+path('M38 14Q96 17 117 7Q109 22 38 22Z',steel)+cut('M38 20Q95 20 112 11')+cut('M38 8V28',brass,4),
  scrapspear:hilt+path('M35 16H86V21H35Z',leather)+path('M79 18L90 10L118 18L90 26Z',steel)+cut('M86 18H113'),
  scrapaxe:hilt+path('M36 15H109V22H36Z',leather)+path('M85 5H100L108 33Q91 37 75 29Z',steel)+cut('M78 27Q91 33 105 30',edge,2)+dot(92,18,3,brass),
  bat:hilt+path('M34 16L106 10Q120 18 106 26L34 22Z',leather)+cut('M38 17L106 12',brass,2),
  club:hilt+path('M32 16L68 9L110 6L105 27L70 25L33 22Z',leather)+cut('M44 16L96 10M75 20L100 17',brass),
  knuckles:path('M30 11L85 6L91 21L71 31L38 27Z',brass)+[40,53,66,79].map((x,i)=>dot(x,17-i,5,ink)).join(''),
  chain:Array.from({length:10},(_,i)=>dot(11+i*11,14+8*Math.sin(i/3),7,steel)+dot(11+i*11,14+8*Math.sin(i/3),3,dark)).join(''),
  chainsaw:path('M37 13H106Q124 21 106 29H37Z',steel)+cut('M45 21H105',dark,3)+path('M7 15V7H46V29H7V23H20V15Z',leather)+cut('M24 11H42M24 15H42M24 19H42',ink,2)+cut('M38 8V3H58V20',brass,3)
};
arms.spikedbat=arms.bat+cut('M72 20L70 5M81 17L85 33M92 16L97 3M103 20L107 32',edge,2);
export function weaponArt(key) {
  if (!Object.hasOwn(arms,key)) return '';
  const box = ['bomb','grenade'].includes(key)?'38 0 46 36':
    ['pistol','derringer','revolver','scrappistol','flaregun','knuckles'].includes(key)?'24 0 70 36':'0 0 120 36';
  return plate(arms[key],box);
}

// Relic upgrades add a resonator ring or a powered edge at each tier.
for (let tier=1;tier<=3;tier++) {
  const coil=Array.from({length:tier},(_,i)=>dot(58+i*12,15,6,dark)+dot(58+i*12,15,3,'#9bfff2')).join('');
  arms['echo'+tier]=pistol+tube+path('M87 10H107V20H87Z',steel)+coil+cut('M89 14H105','#a1fff1',2);
  arms['rift'+tier]=hilt+path('M39 10H72L79 14L115 6L99 23L41 25Z',dark)+
    cut('M44 21L72 19L80 21L107 12','#c9a1ff',2)+
    Array.from({length:tier},(_,i)=>dot(46+i*10,15,3,'#cb9bf9')).join('');
}
