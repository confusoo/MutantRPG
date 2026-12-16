// Pixel art for the people and things of the Compêndio da Zona I places that
// are not Saurians (those are painted by public/saurian-art.js): the scrap
// pirates, the Oracle and its keeper, the Ark's tamed gardeners and the mother
// tree, the Happy Family. Same Painter and palette as public/monster-art.js,
// 32 art pixels per square, outlined in the same near-black.
import { Painter, R, INK, addArt, isMonster } from './monster-art.js';

const SKIN = ['#3a2420', '#7a4a38', '#b0785a', '#d8a07a', '#f4c8a0'];
const PALE = ['#3a3438', '#7a7480', '#b8b4bc', '#e0dce4', '#ffffff'];
const GREEN = ['#142014', '#2e4a24', '#4a7034', '#76a048', '#b0d870'];
const DENIM = ['#141c2a', '#24365a', '#3a5a8a', '#5a82b0', '#8ab0d8'];
const RED = ['#2a0c0c', '#6a1a1a', '#a8302a', '#d85a40', '#ff9a70'];
const CREAM = ['#3a3428', '#7a7058', '#b8ac88', '#e0d6b4', '#fff6dc'];
const PINK = ['#3a1424', '#7a2a4a', '#b8507a', '#e07aa0', '#ffb0cc'];
const SEA = ['#0e1e24', '#1e4048', '#2e6a70', '#4a9a9a', '#80d0c8'];
const HAIR = { dark: ['#120c0a', '#2a1a14', '#4a2e20', '#6a4430', '#8a5a3a'], grey: ['#2a2a2e', '#5a5a60', '#8a8a90', '#b8b8c0', '#e0e0e8'], blond: ['#4a3410', '#8a6420', '#c09838', '#e8c060', '#fff0a0'], red: ['#3a1408', '#7a2a10', '#b8481a', '#e07030', '#ffa060'] };

// a person seen from the front, three-quarter lit: legs, body, arms, head
function person(p, o = {}) {
  const { skin = SKIN, top = CREAM, legs = DENIM, hair = HAIR.dark, wide = 0, short = 0, boots = R.bark } = o;
  const y0 = short; // a child stands lower
  p.shadow(16, 30, 9 + wide, 2);
  // legs and boots
  p.tube([[13, 20 + y0], [12.5, 25 + y0 * 0.5], [12, 28]], 2.2, 2, legs);
  p.tube([[19, 20 + y0], [19.5, 25 + y0 * 0.5], [20, 28]], 2.2, 2, legs);
  p.rect(10, 28, 5, 2, boots[1]); p.rect(18, 28, 5, 2, boots[1]);
  p.rect(10, 28, 4, 1, boots[3]); p.rect(18, 28, 4, 1, boots[3]);
  // the body
  p.blob(16, 16 + y0, 6.5 + wide, 6.2 - short * 0.2, top);
  if (o.apron) { p.rect(12, 14 + y0, 8, 9, o.apron[3]); p.rect(12, 14 + y0, 8, 1, o.apron[4]); p.rect(12, 22 + y0, 8, 1, o.apron[1]); }
  // arms
  const la = o.armL || [[9.5 - wide, 12 + y0], [8 - wide, 17 + y0], [8.5 - wide, 21 + y0]];
  const ra = o.armR || [[22.5 + wide, 12 + y0], [24 + wide, 17 + y0], [23.5 + wide, 21 + y0]];
  p.tube(la, 2, 1.7, top);
  p.tube(ra, 2, 1.7, top);
  p.blob(la[2][0], la[2][1] + 1, 1.6, 1.6, skin, { rim: false });
  p.blob(ra[2][0], ra[2][1] + 1, 1.6, 1.6, skin, { rim: false });
  // the head
  const hy = 6.5 + y0;
  p.blob(16, hy, 4.6, 5, skin);
  if (hair) { p.blob(16, hy - 2.6, 4.9, 2.8, hair, { rim: false }); p.rect(11, hy - 2, 2, 4, hair[1]); p.rect(20, hy - 2, 2, 4, hair[1]); }
  // eyes and a mouth
  const eye = o.eye || INK;
  p.rect(13.5, hy, 2, 1.4, eye); p.rect(17.5, hy, 2, 1.4, eye);
  if (o.smile) { p.dot(13, hy + 2.5, INK); p.rect(14, hy + 3, 4, 1, INK); p.dot(18, hy + 2.5, INK); p.rect(14, hy + 3.5, 4, 1, '#fff2cc'); }
  else p.rect(15, hy + 3, 3, 1, skin[1]);
  return hy;
}

const ART = {
  // a scrap pirate: striped shirt, rag on the head, a harpoon of rebar
  scrappirate(p) {
    p.tube([[25, 4], [25, 30]], 1, 1, R.rust);
    p.rect(23, 2, 5, 3, R.metal[3]); p.dot(25, 1, R.metal[4]);
    const hy = person(p, { top: SEA, legs: R.bark, hair: HAIR.dark, armR: [[22.5, 12], [24.5, 15], [25, 18]] });
    for (let y = 12; y < 22; y += 3) p.rect(10, y, 13, 1, CREAM[4]);
    p.blob(16, hy - 3, 5.2, 2.6, RED, { rim: false });
    p.rect(20, hy - 3, 4, 2, RED[2]); p.rect(22, hy - 2, 2, 3, RED[1]);
    p.rect(13, hy, 3, 2, INK); p.rect(17.5, hy, 2, 1.4, INK); // an eye patch
    p.line(13, hy + 1, 12, hy - 1, INK);
  },
  // Capitã Marola: a long sea coat, a tricorn of tin, red lipstick, a flare pistol
  piratecaptain(p) {
    p.blob(16, 21, 8.5, 7, R.bark);
    const hy = person(p, { top: RED, legs: R.bark, hair: HAIR.red, wide: 1, armL: [[8.5, 12], [6, 15], [4, 14]] });
    p.rect(14, 13, 4, 9, CREAM[4]); p.rect(15, 13, 2, 9, CREAM[3]);
    for (const y of [14, 17, 20]) { p.dot(12, y, R.yellow[3]); p.dot(19, y, R.yellow[3]); }
    // the hat: a tricorn beaten out of a hubcap
    p.blob(16, hy - 4, 8, 2.4, R.metal);
    p.blob(16, hy - 6, 4.5, 2.5, R.metal);
    p.dot(16, hy - 7, '#df4935');
    p.rect(15, hy + 3, 3, 1, '#d8303a');
    // the flare pistol in her raised hand
    p.rect(1, 12, 5, 2, R.yellow[2]); p.rect(1, 12, 2, 4, R.yellow[1]); p.dot(0, 12, '#ff8a3d');
  },
  // the Oracle: thin, ageless, white-suited, cables from his neck and wrists
  silveroracle(p) {
    for (const [x0, x1] of [[10, 2], [22, 30], [13, 4], [19, 28]]) p.tube([[x0, 10], [(x0 + x1) / 2, 4], [x1, 0]], 1, 0.8, R.metal);
    const hy = person(p, { top: PALE, legs: PALE, skin: ['#3a3440', '#8a8494', '#c0bcc8', '#e4e0ec', '#ffffff'], hair: null, eye: '#71d6cf' });
    p.rect(13, hy - 5, 6, 1, R.metal[3]); // a band of steel across the scalp
    p.dot(12, hy - 4, '#71d6cf'); p.dot(20, hy - 4, '#71d6cf');
    for (const y of [12, 15, 18]) p.rect(15, y, 2, 1, '#71d6cf');
  },
  // the Egg's keeper: a floating ball of polished steel with one red eye
  eggdrone(p) {
    p.shadow(16, 30, 7, 1.5);
    p.blob(16, 14, 9, 9, SILVER());
    p.rect(9, 13, 14, 3, '#20262e');
    p.blob(16, 14.5, 2.6, 2.6, ['#3a0808', '#852e32', '#df4935', '#ff8a6a', '#ffd0c0']);
    p.tube([[8, 18], [4, 22], [5, 26]], 1.4, 1, R.metal);
    p.tube([[24, 18], [28, 22], [27, 26]], 1.4, 1, R.metal);
    p.rect(14, 4, 4, 2, R.metal[2]); p.dot(16, 3, '#71d6cf');
    for (let x = 10; x < 23; x += 3) p.dot(x, 20, '#71d6cf');
  },
  // Dona Celina: a straw hat, a flowered apron, green under the nails
  gardener(p) {
    const hy = person(p, { top: GREEN, legs: R.bark, hair: HAIR.grey, apron: CREAM, smile: true, eye: '#76a048' });
    for (const [x, y] of [[13, 16], [18, 18], [15, 20]]) { p.dot(x, y, '#e07aa0'); p.dot(x + 1, y, '#ffd061'); }
    p.blob(16, hy - 4, 9, 2.2, R.yellow);
    p.blob(16, hy - 5.5, 4.5, 2.2, R.yellow);
    p.rect(11, hy - 4, 10, 1, '#852e32');
    // a basket of fruit too red
    p.rect(22, 18, 6, 4, R.bark[3]); p.rect(22, 18, 6, 1, R.bark[4]);
    for (const x of [23, 25, 27]) p.blob(x, 17, 1.3, 1.3, ['#3a1430', '#7a2a60', '#c050a0', '#f080c8', '#ffd0f0'], { rim: false });
  },
  // a tamed one: an Ark mutant with roots growing out of the sleeves and a calm smile
  rootthrall(p) {
    const hy = person(p, { top: ['#2a2a24', '#4a4a3c', '#6a6a54', '#8a8a6c', '#aaa88a'], legs: R.bark, hair: HAIR.dark, smile: true, eye: '#97ee61' });
    for (const [x, y, dx] of [[8, 22, -3], [24, 22, 3], [12, 28, -2], [20, 28, 2]]) p.tube([[x, y], [x + dx, y + 3], [x + dx * 2, y + 2]], 1.1, 0.6, GREEN);
    p.line(14, hy + 1, 13, hy + 5, GREEN[3]); p.line(18, hy + 1, 19, hy + 5, GREEN[3]); // green tears
    for (const [x, y] of [[12, 13], [19, 15], [16, 18]]) p.blob(x, y, 1.4, 1.4, GREEN, { rim: false });
  },
  // Bento: a small Ark kid in a too-big jacket, worried
  arkkid(p) {
    const hy = person(p, { top: R.rust, legs: DENIM, hair: HAIR.blond, short: 4 });
    p.rect(13, hy - 3, 6, 1, HAIR.blond[4]);
    p.rect(14, hy + 3, 4, 1, INK); // a frown
  },
  // the Happy Family
  happydad(p) {
    const hy = person(p, { top: ['#1a2a1a', '#2e4a2e', '#4a7a4a', '#7aa87a', '#b0d8a0'], legs: DENIM, hair: HAIR.dark, smile: true, wide: 1, armR: [[23.5, 12], [26, 9], [27, 5]] });
    for (let x = 10; x < 23; x += 3) p.line(x, 11, x, 22, '#2e4a2e');
    p.line(10, 15, 22, 15, '#a8302a'); p.line(10, 19, 22, 19, '#a8302a'); // a checked shirt
    p.rect(12, hy - 5, 8, 2, CREAM[3]); p.rect(10, hy - 3, 12, 1, CREAM[2]); // a cap
    p.rect(13, hy + 1.5, 6, 1, HAIR.dark[2]); // a moustache
    // the shotgun on his shoulder
    p.line(27, 5, 29, 24, R.metal[1], 2); p.rect(27, 18, 3, 7, R.bark[3]);
  },
  happymom(p) {
    const hy = person(p, { top: PINK, legs: PINK, hair: HAIR.blond, apron: CREAM, smile: true, armL: [[9.5, 12], [7, 16], [9, 18]] });
    p.blob(16, hy - 4, 5.5, 3.2, HAIR.blond, { rim: false }); // a tall set hairdo
    p.blob(16, hy - 7, 3.5, 2.2, HAIR.blond, { rim: false });
    // a steaming cup of chicory coffee
    p.rect(7, 17, 4, 4, CREAM[4]); p.rect(7, 17, 4, 1, R.bark[1]);
    for (const y of [12, 14]) p.dot(8 + (y % 4) / 2, y, '#e0dce4');
  },
  happygran(p) {
    const hy = person(p, { top: ['#2a1a2a', '#4a2a4a', '#7a4a7a', '#a87aa8', '#d0b0d0'], legs: ['#2a1a2a', '#4a2a4a', '#7a4a7a', '#a87aa8', '#d0b0d0'], hair: HAIR.grey, smile: true, short: 2 });
    p.blob(16, hy - 4, 3, 2.4, HAIR.grey, { rim: false }); // a bun
    p.rect(12, hy - 0.5, 3, 2, '#9aa7b0'); p.rect(17, hy - 0.5, 3, 2, '#9aa7b0'); p.rect(15, hy, 2, 1, '#9aa7b0'); // glasses
    // knitting needles and a long red scarf
    p.line(6, 14, 11, 21, R.metal[3]); p.line(26, 14, 21, 21, R.metal[3]);
    p.rect(10, 20, 12, 3, RED[2]); p.rect(10, 22, 12, 1, RED[1]);
  },
  happygirl(p) {
    const hy = person(p, { top: R.yellow, legs: R.yellow, hair: HAIR.red, smile: true, short: 5 });
    p.rect(10, hy - 1, 2, 6, HAIR.red[2]); p.rect(20, hy - 1, 2, 6, HAIR.red[2]); // pigtails
    p.dot(10, hy + 5, '#df4935'); p.dot(21, hy + 5, '#df4935');
    // a doll with button eyes
    p.blob(25, 20, 2, 3, CREAM); p.dot(24, 19, INK); p.dot(26, 19, INK);
  },
  // Junior: a giant in overalls with a fence post for a mallet (2×2)
  happyson(p) {
    p.shadow(32, 60, 18, 3);
    p.tube([[25, 40], [24, 50], [24, 57]], 4.5, 4, DENIM);
    p.tube([[39, 40], [40, 50], [40, 57]], 4.5, 4, DENIM);
    p.rect(18, 56, 11, 4, R.bark[1]); p.rect(36, 56, 11, 4, R.bark[1]);
    p.blob(32, 30, 14, 13, DENIM);
    p.rect(24, 22, 16, 18, DENIM[2]); p.rect(26, 24, 12, 6, DENIM[3]);
    p.rect(23, 18, 3, 8, DENIM[1]); p.rect(38, 18, 3, 8, DENIM[1]);
    p.dot(24, 25, R.yellow[3]); p.dot(39, 25, R.yellow[3]);
    p.tube([[19, 22], [13, 32], [14, 40]], 4, 3.4, ['#3a2420', '#7a4a38', '#b0785a', '#d8a07a', '#f4c8a0']);
    p.tube([[45, 22], [51, 30], [54, 22]], 4, 3.4, ['#3a2420', '#7a4a38', '#b0785a', '#d8a07a', '#f4c8a0']);
    p.blob(32, 12, 8, 8, SKIN);
    p.blob(32, 7, 8, 4, HAIR.blond, { rim: false });
    p.rect(27, 12, 3, 2, INK); p.rect(34, 12, 3, 2, INK);
    p.rect(28, 17, 8, 1, INK); p.rect(29, 18, 6, 1, '#fff2cc');
    // the mallet: a fence post with a block of concrete
    p.tube([[54, 22], [56, 6]], 1.6, 1.6, R.bark);
    p.blob(56, 5, 6, 5, R.grey);
  },
  // the mother tree's heart: a living ball of wood that beats, roots everywhere (3×3)
  seedmother(p) {
    p.shadow(48, 90, 40, 5);
    for (let a = 0; a < 12; a++) {
      const ang = a / 12 * Math.PI * 2, r0 = 22, r1 = 44 + (a % 3) * 4;
      p.tube([[48 + Math.cos(ang) * r0, 54 + Math.sin(ang) * r0 * 0.7], [48 + Math.cos(ang + 0.3) * (r0 + r1) / 2, 54 + Math.sin(ang + 0.3) * (r0 + r1) / 2 * 0.7], [48 + Math.cos(ang) * r1, 56 + Math.sin(ang) * r1 * 0.75]], 4.5, 1.2, R.bark);
    }
    p.blob(48, 50, 26, 24, R.bark);
    p.strokes(48, 50, 24, 22, R.bark[1], 60, 6, 1.4, 4);
    // the heart beating in a split in the wood
    p.blob(48, 50, 10, 13, ['#2a0c18', '#6a1a30', '#a83050', '#e06080', '#ffb0c8']);
    p.line(48, 38, 48, 62, '#2a0c18');
    for (const [x, y] of [[30, 40], [64, 42], [40, 68], [58, 66]]) p.eye(x, y, 2, '#c8e070');
    // fruits and leaves on top
    for (const [dx, dy, r] of [[-14, -26, 12], [14, -24, 12], [0, -34, 11]]) p.blob(48 + dx, 50 + dy, r, r * 0.8, GREEN);
    for (const [x, y] of [[36, 22], [56, 20], [46, 14], [62, 30]]) p.blob(x, y, 2.6, 3, ['#3a1430', '#7a2a60', '#c050a0', '#f080c8', '#ffd0f0']);
    p.speckle(48, 50, 26, 24, ['#3d2a18', '#7f5a32'], 0.08, 7);
  },
  // a cocoon of root and sap hanging from the wall, a face inside
  cocoon(p) {
    p.tube([[16, 0], [16, 6]], 1.4, 1.4, R.bark);
    p.blob(16, 17, 8, 12, ['#1a160e', '#3d2a18', '#6a4a24', '#a07a48', '#d0b070']);
    p.strokes(16, 17, 7, 11, '#3d2a18', 24, 5, 1.2, 2);
    p.blob(16, 15, 3.6, 4, SKIN, { rim: false });
    p.rect(14, 15, 1, 1, INK); p.rect(17, 15, 1, 1, INK); p.rect(15, 17, 2, 1, '#7a4a38');
    p.drip(12, 26, 3, '#7a5a20', '#e0b050');
  },
};
function SILVER() { return ['#2a3038', '#6a7280', '#a0a8b4', '#d0d8e0', '#ffffff']; }

// stand-ins for the Saurians until their own art is there (saurian-art.js
// registers the real ones and replaces these): a green lizard on two legs, with a tail
const SAUR = ['#10200e', '#244a20', '#3e7034', '#68a048', '#a8d878'];
function standIn(size = 1, tint = SAUR) {
  return (p) => {
    const k = size;
    p.tube([[20 * k, 24 * k], [27 * k, 27 * k], [30 * k, 22 * k]], 2.6 * k, 0.8 * k, tint);
    p.tube([[13 * k, 20 * k], [12 * k, 28 * k]], 2 * k, 1.8 * k, tint);
    p.tube([[19 * k, 20 * k], [20 * k, 28 * k]], 2 * k, 1.8 * k, tint);
    p.blob(16 * k, 16 * k, 6 * k, 7 * k, tint);
    p.blob(16 * k, 7 * k, 4.5 * k, 4 * k, tint);
    p.blob(13 * k, 9 * k, 3 * k, 2 * k, tint);
    p.rect(13 * k, 6 * k, 2 * k, 2 * k, '#ffd061');
    p.rect(17 * k, 6 * k, 2 * k, 2 * k, '#ffd061');
  };
}
const STAND_INS = { saurscout: 1, saurguard: 1, saurelder: 1, saurshaman: 1, saurkid: 1, saurhatch: 1, saurbrute: 2, saurmatriarch: 3 };
const stand = {};
for (const [id, size] of Object.entries(STAND_INS)) if (!isMonster(id)) stand[id] = standIn(size);
if (!isMonster('saureggs')) stand.saureggs = (p) => { for (const [x, y] of [[11, 20], [20, 20], [16, 15]]) p.blob(x, y, 5, 6, ['#3a3428', '#8a8068', '#c8bc98', '#e8dcb8', '#fff6dc']); for (let a = 0; a < 10; a++) p.blob(16 + Math.cos(a * 0.63) * 12, 22 + Math.sin(a * 0.63) * 6, 2, 1.6, R.grey); };
const SIZES = Object.fromEntries(Object.entries(STAND_INS).filter(([id]) => stand[id] && STAND_INS[id] > 1));
addArt({ ...stand, ...ART }, { ...SIZES, happyson: 2, seedmother: 3 }, ['seedmother']);

// the token picker's entries for these (the Saurians' own come with their art)
export const ARC_ICONS = [
  { id: 'scrappirate', name: 'Pirata da Sucata', group: 'threat', color: '#2e6a70' },
  { id: 'piratecaptain', name: 'Capitã Marola', group: 'boss', color: '#a8302a' },
  { id: 'silveroracle', name: 'O Oráculo', group: 'people', color: '#8a8494' },
  { id: 'eggdrone', name: 'Zelador do Ovo', group: 'monster', color: '#6a7280' },
  { id: 'gardener', name: 'Dona Celina', group: 'people', color: '#4a7034' },
  { id: 'rootthrall', name: 'Manso', group: 'threat', color: '#4a7034' },
  { id: 'arkkid', name: 'Criança da Arca', group: 'people', color: '#b5643e' },
  { id: 'seedmother', name: 'Coração da Semente', group: 'boss', color: '#6a1a30' },
  { id: 'happydad', name: 'Seu Osvaldo Feliz', group: 'threat', color: '#4a7a4a' },
  { id: 'happymom', name: 'Dona Dalva Feliz', group: 'threat', color: '#b8507a' },
  { id: 'happygran', name: 'Vovó Zuleica', group: 'boss', color: '#7a4a7a' },
  { id: 'happygirl', name: 'Cleidinha', group: 'people', color: '#e0a828' },
  { id: 'happyson', name: 'Junior', group: 'monster', color: '#3a5a8a' },
  { id: 'cocoon', name: 'Casulo', group: 'marker', color: '#6a4a24' },
];
