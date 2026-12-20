import { fittings } from './fittings.js';
import { workshop } from './workshop.js';
import { creature } from './beasts.js';
// Local front is +Z. Materials follow the Ark's zinc, primer and painted sheet palette.
export const iron = 0x46525a,
  zinc = 0x889694,
  soot = 0x28272a,
  timber = 0x845236,
  oak = 0xb58450,
  linen = 0xe0c897,
  moss = 0x808647,
  pine = 0x435f40,
  teal = 0x397674,
  rust = 0xad5031,
  brass = 0xe4a24e,
  ember = 0xffd06a,
  blood = 0x9d3021,
  glass = 0x243b43;
const sides = [-1, 1],
  half = Math.PI / 2;
export function seed(x, y, k = 0) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function tree(draw, variant, dead = false, small = false, env = null) {
  const r = (i) => seed(variant + 1, 331, i);
  const bark = dead ? 0x655247 : 0x5c4231;
  draw('cone', bark, 0, 0.81, 0, 0.32, 1.66, 0.31, 0, 0, r(7) * 0.23 - 0.12);
  if (!dead && variant === 1 && env !== 'esp_delta' && env !== 'arca') {
    for (let j = 0; j < 4; j++) {
      const width = 1.366 - 0.218 * j;
      if (!small) for (let k = 0; k < 5; k++) {
        const a = k*1.257 + j*2.4;
        draw('foliage', k%2 ? pine : 0x34533b, Math.sin(a)*width*.32,
          .94+j*.398, Math.cos(a)*width*.32, width*.56,.52,width*.66,.45,a);
      }
      draw(
        'cone',
        [0x314d39, 0x405e44, 0x567344, 0x748e4d][j],
        0.038 * j,
        1.123 + j * 0.398,
        0,
        width,
        1.167,
        width,
        0.02,
        j * 0.473,
        -0.057,
      );
    }
    return;
  }
  const willow = env === 'esp_delta' || env === 'pantano';
  const canopy = willow
    ? [0x345349, 0x4c7053, 0x63814b, 0x798f51, 0x557851]
    : env === 'mata_morta'
      ? [0x865b35, 0x8a603e, 0x999044, 0xb47636, 0x745637]
      : [pine, moss, 0x596f37, 0x9a983a, 0x677c3d];
  for (let i = 0; i < (small ? 3 : 6); i++) {
    const a = 2.4 * i + r(1) * 6,
      x = Math.sin(a),
      z = Math.cos(a),
      y = 0.73 + 0.163 * i;
    if (!small || dead) {
      draw('cone', bark, x * 0.15, 0.1, z * 0.15, 0.15, 0.47, 0.16, 1.11, a);
      draw('cone', bark, x * 0.19, y, z * 0.19, 0.135, 0.77, 0.13, 0.8, a);
    }
    if (dead && !small && i % 2 === 0) {
      draw('cone', bark, x * 0.327, y + 0.337, z * 0.327, 0.074, 0.441, 0.077, -0.16, a);
      draw('stone', oak, x * 0.451, y + 0.261, z * 0.451, 0.156, 0.061, 0.118, 0.241, a);
    }
    if (!dead) {
      if (!small && env === 'arca') {
        // Forked limbs and overlapping sprays replace solid polygon crowns.
        const h = y + .42;
        draw('cone', bark, x*.41,h-.1,z*.41,.079,.55,.084,.54,a);
        for(let j=0;j<3;j++){
          const side=(j-1)*.29, reach=.52+r(38+i+j)*.31;
          draw('foliage',[0x375837,0x597042,0x748641][j],
            x*reach+z*side,h+.24*j,z*reach-x*side,.91,.73,.96,.28,a+j,.36);
        }
        continue;
      }
      if (!small && willow)
        draw('cone', canopy[i % 5], x * 0.486, y - 0.057, z * 0.486, 0.194, 0.946, 0.183, 3.051, a);
      const size = 0.61 + r(i) * 0.45;
      if (!small) draw('foliage', canopy[(variant+i+2)%5], x*.49,y+.58,z*.49,
        size*1.23,size*1.12,size*1.21,.25,a,r(i+9));
      draw(
        small ? 'ball' : 'stone',
        canopy[(variant + i) % 5],
        x * 0.36,
        y + 0.44,
        z * 0.36,
        size,
        size * 0.74,
        size,
        0.12,
        a,
        0.33,
      );
    }
  }
  if (!dead) draw(small ? 'ball' : 'foliage', canopy[3], 0, 2.18, 0, 0.88, 0.94, 0.87, 0.35, r(2), 0);
}
export function vehicle(draw, type, c = rust, phase = 0) {
  if (type === 'raft') {
    for (let i = -2; i <= 2; i++) draw('box', i % 2 ? oak : timber, i * 0.122, 0.164, 0, 0.114, 0.061, 0.936);
    for (const i of sides) {
      draw('round', rust, i * 0.229, 0.082, 0, 0.15, 0.813, 0.15, half);
      draw('box', linen, 0, 0.202, i * 0.337, 0.64, 0.039, 0.037);
    }
    return;
  }
  if (/boat|canoe|ferry/.test(type)) {
    draw('stone', timber, 0, 0.1, 0, 0.64, 0.27, 1.18);
    for (const i of sides) {
      draw('box', oak, i * 0.24, 0.19, 0, 0.07, 0.17, 0.84, 0, 0, -i * 0.25);
      draw('box', timber, 0, 0.2, i * 0.22, 0.47, 0.045, 0.1);
    }
    if (type === 'motorboat') {
      draw('box', iron, 0, 0.25, -0.43, 0.2, 0.26, 0.16);
      draw('box', glass, 0, 0.334, 0.165, 0.41, 0.186, 0.035, 0.43);
      draw('box', linen, 0, 0.212, 0.274, 0.493, 0.073, 0.19);
    } else
      for (const i of sides) {
        draw('round', oak, i * 0.276, 0.239, 0.032, 0.024, 0.724, 0.025, half);
        draw('box', timber, i * 0.276, 0.233, -0.286, 0.096, 0.029, 0.175);
      }
    return;
  }
  const bike = /bike|moped|bicycle/.test(type),
    bus = type === 'bus';
  if (type === 'bicycle') {
    for (const i of sides) {
      draw('ring', soot, 0, 0.16, i * 0.315, 0.336, 0.336, 0.336, 0, half);
      for (let j = 0; j < 4; j++)
        draw('box', zinc, 0, 0.16, i * 0.315, 0.014, 0.261, 0.008, phase + j * 0.785);
      draw('box', c, 0, 0.238, i * 0.168, 0.043, 0.044, 0.374, i * 0.411);
    }
    draw('box', soot, 0, 0.409, -0.122, 0.132, 0.047, 0.18);
    draw('box', iron, 0, 0.343, 0.285, 0.03, 0.43, 0.031, -0.132);
    draw('box', iron, 0, 0.542, 0.257, 0.324, 0.032, 0.032);
    draw('box', c, 0, 0.32, 0, 0.042, 0.044, 0.56);
    draw('box', iron, 0, 0.313, -0.144, 0.034, 0.186, 0.036);
    return;
  }
  const w = bike ? 0.08 : 0.54;
  draw('box', c, 0, 0.19, 0, w, 0.17, 0.87);
  for (const i of sides) {
    for (const j of bike ? [0] : sides) {
      draw('round', soot, j * w * 0.49, 0.13, i * 0.31, 0.26, 0.11, 0.26, 0, 0, half);
      draw('round', zinc, j * w * 0.57, 0.13, i * 0.31, 0.15, 0.068, 0.15, 0, 0, half);
      draw('box', iron, j * w * 0.63, 0.13, i * 0.31, 0.028, 0.027, 0.12, phase);
      draw('glow', i > 0 ? ember : blood, j * w * 0.36, 0.21, i * 0.442, 0.085, 0.057, 0.024);
    }
  }
  if (bike) {
    draw('box', soot, 0, 0.35, -0.12, 0.14, 0.08, 0.28);
    draw('box', iron, 0, 0.35, 0.3, 0.04, 0.47, 0.04, -0.23);
    draw('box', iron, 0, 0.56, 0.25, 0.38, 0.045, 0.044);
    return;
  }
  const depth = bus ? 0.83 : 0.44,
    h = bus ? 0.34 : 0.17;
  draw('box', glass, 0, 0.26 + h / 2, -0.04, 0.47, h, depth);
  draw('box', c, 0, 0.28 + h, -0.04, 0.51, 0.055, depth + 0.04);
  for (let i = 0; i <= (bus ? 6 : 2); i++)
    draw('box', c, 0, 0.26 + h / 2, -0.04 + depth * (i / (bus ? 6 : 2) - 0.5), 0.49, h, 0.026);
  draw('box', iron, 0, 0.12, 0.455, 0.54, 0.06, 0.05);
  draw('box', soot, 0, 0.22, 0.441, 0.24, 0.062, 0.015);
  draw('box', linen, 0, 0.17, -0.44, 0.15, 0.05, 0.01);
  for (const i of sides) {
    draw('box', iron, i * 0.259, 0.264, 0, 0.042, 0.043, 0.752);
    draw('box', zinc, i * 0.272, 0.206, -0.075, 0.026, 0.027, 0.093);
    draw('box', c, i * 0.283, 0.337, 0.164, 0.091, 0.061, 0.054);
    draw('box', iron, i * 0.176, 0.159, 0.462, 0.038, 0.113, 0.044);
  }
  // Replacement doors, cut sheet steel wheel arches and a louvred bonnet.
  for (const side of sides) {
    for (let j=0;j<(bus?4:2);j++) {
      const z=bus ? -.31+.203*j : -.115+.214*j;
      draw('box', j===0 && side<0 ? 0x64716a : c,side*.273,.192,z,.013,.127,.189);
      draw('box', soot, side*.281,.234,z-.047,.013,.014,.052);
      draw('box', rust, side*.282,.139,z,.012,.014,.182);
    }
    for (const z of [-.31,.31]) {
      draw('box',iron,side*.279,.268,z,.07,.029,.217);
      draw('round',rust,side*.338,.13,z,.057,.014,.057,0,0,half);
    }
    if (bus) {
      draw('box', oak,side*.242,.437,-.18,.024,.052,.457,.36);
      draw('box', timber,side*.244,.443,-.18,.024,.034,.392,-.42);
      draw('box', linen,side*.278,.243,0,.012,.018,.831);
    }
  }
  if (!bus) for (let j=0;j<5;j++)
    draw('box',iron,0,.279,.24+j*.032,.21,.012,.015);
  // Salvaged roof rack, mismatched repairs, wipers and slatted grille.
  for (const side of sides) {
    draw('box', iron, side*.196,.33+h,-.04,.018,.041,depth*.86);
    draw('box', rust, side*.267,.189,side*.174,.019,.106,.17,side*.08);
    draw('box', soot, side*.114,.27+h*.32,depth*.5-.036,.162,.012,.014,0,0,.39);
    draw('box', blood, side*.202,.203,-.446,.068,.052,.025);
  }
  for (let i=-1;i<=1;i++) {
    draw('box', zinc, 0,.356+h,-.04+i*depth*.31,.43,.015,.022);
    draw('box', iron, 0,.218+i*.019,.452,.216,.007,.012);
  }
  if (bus) {
    draw('box', soot, 0,.65,-.18,.27,.055,.21);
    for(let i=-3;i<=3;i++) draw('box',zinc,0,.684,-.18+i*.027,.254,.014,.011);
  }
  if (type === 'steamcar') {
    draw('round', iron, 0, 0.363, -0.247, 0.251, 0.484, 0.251, 0, 0, half);
    for (const i of sides) draw('round', brass, i * 0.139, 0.363, -0.247, 0.262, 0.044, 0.262, 0, 0, half);
  }
  if (type === 'steamcar' || type === 'tractor') {
    draw('round', iron, 0.13, 0.45, 0.3, 0.075, 0.46, 0.075);
    draw('round', brass, 0.13, 0.68, 0.3, 0.113, 0.035, 0.113);
  }
}
export function actor(draw, id, c, step, breath, attack = 0) {
  const box = (...a) => draw('box', ...a),
    ball = (...a) => draw('ball', ...a);
  if (creature(draw, id, c, step, breath, attack)) return;
  if (/tree/.test(id)) {
    tree(draw, 2);
    for (const i of sides) {
      draw('glow', blood, i * 0.061, 0.832, 0.117, 0.045, 0.081, 0.034);
      draw('cone', timber, i * 0.348, 0.904, 0.21, 0.115, 0.773, 0.12, 0.19, 0, -i * 1.22);
    }
    return;
  }
  if (/^(loot|artifact|ruin|saureggs|cocoon)$/.test(id))
    return prop(draw, { loot: 'crate', artifact: 'radio', ruin: 'debris' }[id] || 'pod');
  if (/wasp|^zant$|rotant|spider/.test(id)) {
    const flying = /wasp/.test(id),
      h = flying ? 0.61 + breath : 0.29;
    ball(c, 0, h, -0.14, 0.42, 0.4, 0.6);
    if (flying) {
      for (const z of [-0.245, -0.095]) draw('round', brass, 0, h, z, 0.424, 0.058, 0.42, half);
      draw('cone', soot, 0, h, -0.46, 0.091, 0.222, 0.08, -half);
      if (id === 'waspqueen')
        for (let j = -1; j < 2; j++) draw('cone', brass, j * 0.082, h + 0.185, 0.165, 0.075, 0.168, 0.061);
    }
    ball(soot, 0, h, 0.18, 0.31, 0.29, 0.32);
    for (const i of sides) {
      ball(ember, i * 0.09, h + 0.04, 0.3, 0.074, 0.09, 0.07);
      for (let j = 0; j < (id === 'zspider' ? 4 : 3); j++)
        box(soot, i * 0.21, h - 0.1, 0.18 - j * 0.15, 0.038, 0.45, 0.04, 0, 0, i * 0.87);
      if (flying) ball(linen, i * 0.31, h + 0.12, 0, 0.54, 0.07, 0.29, 0, i * 0.44, i * (0.39 + breath * 9));
    }
    return;
  }
  if (/worm|leech|fish|rothotspot/.test(id)) {
    for (let i = 0; i < 8; i++)
      ball(
        i % 2 ? c : rust,
        Math.sin(i) * 0.1,
        0.19 + 0.42 * (i / 8) ** 3,
        i * 0.106 - 0.4,
        0.36,
        0.38,
        0.28,
      );
    ball(soot, 0.06, 0.48, 0.45, 0.22, 0.24, 0.12);
    return;
  }
  if (id === 'twinbrute') {
    ball(c, 0.235, 0.787, -0.053, 0.341, 0.426, 0.364);
    ball(0x99754f, 0.249, 0.983, 0, 0.264, 0.321, 0.272);
    for (const i of sides) ball(soot, 0.25 + i * 0.06, 1.023, 0.121, 0.046, 0.048, 0.045);
  }
  if (id === 'scrapking' || id === 'saurmatriarch') {
    for (let i = 0; i < 7; i++)
      draw('cone', brass, 0.149 * Math.sin(i * 0.9), 1.133, 0.149 * Math.cos(i * 0.9), 0.073, 0.251, 0.075);
  }
  if (/moldprophet|saurshaman|saurelder|seedmother/.test(id)) {
    draw('round', timber, 0.267, 0.621, 0.162, 0.062, 1.233, 0.061);
    ball(moss, 0.267, 1.264, 0.162, 0.232, 0.216, 0.239);
    for (let j = 0; j < 6; j++)
      ball(j % 2 ? rust : brass, 0.197 * Math.cos(j), 0.813, 0.197 * Math.sin(j), 0.141, 0.089, 0.129);
  }
  const robot = /mech$|automaton|eggdrone/.test(id),
    heavy = /boss|enforcer|guard|brute|king|chief/.test(id);
  const skin = robot ? zinc : /ghoul|morlock|rotant/.test(id) ? 0x9b9973 : 0xc38d66;
  const h = 0.63 + breath,
    accent = /medic/.test(id) ? linen : /stalker|pirate|cultist/.test(id) ? blood : brass;
  for (const i of sides) {
    box(iron, i * 0.097, 0.28, i * step * 0.115, 0.15, 0.39, 0.17, i * step);
    box(soot, i * 0.097, 0.095, 0.037 + i * step * 0.25, 0.174, 0.18, 0.245, i * step * 0.35);
    ball(heavy ? iron : c, i * 0.207, h + 0.098, 0, heavy ? 0.25 : 0.17, 0.19, 0.23);
    const swing = -i * step - (i === 1 ? attack : 0);
    box(c, i * 0.228, h - 0.045, -swing * 0.13, 0.14, 0.29, 0.163, swing);
    ball(skin, i * 0.236, h - 0.17, 0.04 - swing * 0.24, 0.136, 0.157, 0.15);
  }
  box(c, 0, h, 0, heavy ? 0.415 : 0.34, 0.404, 0.248);
  box(soot, 0, h - 0.154, 0, 0.382, 0.075, 0.267);
  box(brass, 0, h - 0.151, 0.141, 0.09, 0.055, 0.024);
  box(timber, 0, h, -0.161, 0.294, 0.325, 0.148);
  box(oak, 0, h + 0.09, -0.24, 0.31, 0.08, 0.051);
  box(accent, 0, h + 0.147, 0, 0.38, 0.098, 0.312);
  ball(skin, 0, h + 0.316, 0, 0.375, 0.385, 0.353);
  {
    ball(heavy ? iron : robot ? teal : timber, 0, h + 0.426, -0.033, 0.4, 0.215, 0.387);
    if (/gearhead|mechanic|medic|stalker|enforcer/.test(id)) {
      draw('round', accent, 0, h + 0.428, 0, 0.438, 0.073, 0.433);
      box(soot, 0, h + 0.305, 0.142, 0.333, 0.097, 0.063);
    }
  }
  for (const i of sides) ball(robot ? ember : soot, i * 0.079, h + 0.32, 0.168, 0.052, 0.054, 0.04);
  if (/enforcer|guard|stalker|pirate|boss|soldier|brute/.test(id)) {
    box(iron, 0.26, h - 0.028, 0.195 + attack * 0.18, 0.097, 0.13, 0.489, -attack * 0.32);
    box(soot, 0.26, h + 0.018, 0.499 + attack * 0.18, 0.05, 0.05, 0.19);
  } else if (/gearhead|mechanic/.test(id)) {
    box(zinc, 0.26, h, 0.152, 0.051, 0.451, 0.05);
    draw('ring', zinc, 0.26, h + 0.23, 0.154, 0.161, 0.161, 0.16);
  } else if (/scribe|archivist|chronicler|medic|trader|merchant/.test(id)) {
    box(linen, -0.257, h - 0.161, 0.134, 0.18, 0.241, 0.077);
    box(blood, -0.322, h - 0.161, 0.175, 0.038, 0.24, 0.012);
  }
}

const stacks = {
  barrels: ['barrel', 2, 0, 0.53],
  crates: ['crate', 2, 0, 0.51],
  cots: ['bed', 2, 0, 0.5],
  engines: ['engine', 2, 0, 0.496],
  tires: ['tire', 3, 1, 0.88, 0.226],
  nets: ['net', 2, 2, 0.61],
};
export function prop(draw, id, v = 0) {
  const box = (...a) => draw('box', ...a),
    drum = (...a) => draw('round', ...a),
    stone = (...a) => draw('stone', ...a);
  const c = [teal, rust, moss, oak, iron][v % 5] || rust;
  const group = stacks[id];
  if (group) {
    const [unit, count, axis, scale, spacing = scale] = group;
    for (let i = 0; i < count; i++) {
      const offset = axis === 1 ? i * spacing : (i - (count - 1) / 2) * scale;
      prop(
        (shape, color, x, y, z, w, h, d, ...rot) => {
          const pos = [x * scale, y * scale, z * scale];
          pos[axis] += offset;
          draw(shape, color, ...pos, w * scale, h * scale, d * scale, ...rot);
        },
        unit,
        v + i,
      );
    }
    return;
  }
  if (fittings(draw, id, c) || workshop(draw, id, v, c)) return;
  const posts = (width, depth, h, r = 0.067) => {
    for (const i of sides) for (const j of sides) box(timber, i * width, h / 2, j * depth, r, h, r);
  };
  const bars = (n, y, z, w, h, d, color) => {
    for (let i = 0; i < n; i++) box(color, (i - (n - 1) / 2) * w, y, z, w * 0.94, h, d);
  };
  if (/^(car|bus|truck|tractor|boat|bike|bicycle|ferry|forklift|cart|trolley)$/.test(id)) {
    vehicle(draw, id, c);
    if (id === 'forklift')
      for (const i of sides) {
        box(iron, i * 0.18, 0.4, 0.45, 0.05, 0.79, 0.05);
        box(zinc, i * 0.18, 0.064, 0.56, 0.05, 0.047, 0.31);
      }
    return;
  }
  switch (id) {
    case 'bigtree':
      return tree(draw, v);
    case 'animals':
    case 'chickens':
    case 'mannequin':
    case 'statue':
    case 'teddy':
    case 'gnome':
      return actor(draw, id, id === 'statue' ? zinc : c, 0, 0);
    case 'fire':
    case 'firepit':
    case 'firebarrel':
    case 'ashpit':
      drum(iron, 0, 0.115, 0, 0.71, 0.23, 0.71);
      if (id !== 'ashpit')
        for (let i = 0; i < 5; i++)
          draw(
            'cone',
            i % 2 ? ember : rust,
            Math.sin(i * 3) * 0.14,
            0.36,
            Math.cos(i * 3) * 0.14,
            0.216,
            0.32 + 0.083 * i,
            0.215,
            0,
            0,
            0.23 * i - 0.43,
          );
      return;
    case 'tower':
    case 'watertower':
    case 'scaffold':
    case 'crane':
      posts(0.32, 0.32, 1.42, 0.07);
      for (const i of sides) box(iron, 0, 0.67, i * 0.32, 0.056, 1.43, 0.05, 0, 0, i * 0.455);
      box(oak, 0, 1.42, 0, 0.96, 0.095, 0.96);
      if (id === 'watertower') {
        drum(rust, 0, 1.81, 0, 0.85, 0.77, 0.85);
        for (const y of [1.52, 2.1]) drum(zinc, 0, y, 0, 0.88, 0.059, 0.88);
      } else if (id === 'crane') {
        box(brass, 0, 1.72, 0, 1.67, 0.11, 0.15, 0, 0, 0.26);
        box(soot, 0.77, 1.48, 0, 0.019, 0.88, 0.019);
        draw('ring', iron, 0.77, 1, 0, 0.19, 0.19, 0.19);
        box(iron, -0.52, 1.47, 0, 0.366, 0.36, 0.48);
      } else for (const i of sides) box(rust, 0, 1.6, i * 0.44, 0.96, 0.27, 0.046);
      return;
    case 'coop':
    case 'shack':
    case 'hut':
    case 'stall':
    case 'tent':
    case 'fieldtent':
    case 'bar':
    case 'arkbig':
    case 'arklow':
      if (id === 'tent') {
        for (const side of sides) {
          box(v%2 ? 0x77734d : 0x976e45, side*.263,.48,0,.039,1.08,.96,0,0,side*.514);
          box(timber,0,.48,side*.47,.041,.96,.043);
          box(iron,side*.51,.074,.49,.032,.15,.035);
          for (let j=-2;j<=2;j++)
            box(linen,side*.283,.49,j*.217,.015,1.065,.017,0,0,side*.514);
          box(oak,side*.324,.31,.464,.084,.68,.071,0,0,side*.51);
        }
        box(timber,0,.96,0,.061,.05,1.08);
        box(soot,0,.025,0,1,.05,.92);
        box(moss,.31,.446,-.15,.048,.29,.34,0,0,.514);
        return;
      }
      posts(0.405, 0.35, 0.79);
      if (/hut|shack|arkbig/.test(id)) {
        // Stove flue, flashing, strapped rain barrel and mismatched siding.
        box(iron,-.29,.911,-.21,.235,.034,.247,-.314);
        drum(soot,-.29,1.087,-.21,.073,.397,.073);
        drum(rust,-.29,1.25,-.21,.091,.073,.091);
        drum(zinc,-.29,1.3,-.21,.13,.024,.13);
        drum(teal,.345,.157,.469,.201,.314,.201);
        for (const h of [.043,.236,.318]) drum(iron,.345,h,.469,.216,.019,.216);
        for (const side of sides) {
          for (let k=0;k<4;k++)
            box([zinc,iron,rust,timber][(k+v)%4],side*.452,.367,k*.185-.28,.026,.713,.173);
          box(oak,side*.467,.414,0,.025,.052,.883,.674*side);
          box(zinc,side*.321,.422,.389,.15,.185,.021);
          for (let k=-1;k<=1;k++) box(soot,side*.321,.422+k*.052,.404,.132,.029,.014);
        }
        box(timber,0,.725,.462,.538,.036,.241,.15);
        draw('glow',ember,-.168,.614,.424,.058,.094,.058);
      }
      if (/hut|shack|arkbig/.test(id)) for (const side of sides)
        for (let j=-8;j<=8;j++) box(j%5 ? zinc : rust,j*.062,.87,side*.265,.024,.036,.59,side*.314);
      for (const i of sides) {
        box(c, 0, 0.84, i * 0.265, 1.073, 0.046, 0.591, i * 0.314);
        for (let j = 0; j < 6; j++)
          box(j % 2 ? linen : oak, (j - 2.5) * 0.177, 0.76, i * 0.516, 0.17, 0.118, 0.049);
        if (!/stall|bar|arklow/.test(id)) box(timber, i * 0.42, 0.36, 0, 0.045, 0.72, 0.76);
      }
      bars(8, 0.382, -0.37, 0.11, 0.764, 0.06, timber);
      if (/stall|bar|arklow/.test(id)) {
        box(woodColor(v), 0, 0.166, 0.345, 0.9, 0.329, 0.189);
        for (let j = 0; j < 6; j++)
          drum(j % 2 ? brass : teal, (j - 2.5) * 0.123, 0.382, 0.347, 0.08, 0.102, 0.08);
      } else for (const i of sides) box(oak, i * 0.33, 0.34, 0.35, 0.23, 0.67, 0.05);
      return;
    case 'hatch':
      drum(iron, 0, 0.045, 0, 0.98, 0.09, 0.98);
      drum(soot, 0, 0.091, 0, 0.78, 0.012, 0.78);
      draw('ring', zinc, 0, 0.104, 0, 0.96, 0.96, 0.27, half);
      for (let i = 0; i < 8; i++)
        drum(
          brass,
          Math.sin((i * half) / 2) * 0.433,
          0.151,
          Math.cos((i * half) / 2) * 0.433,
          0.043,
          0.034,
          0.043,
        );
      drum(rust, 0, 0.489, -0.36, 0.806, 0.067, 0.806, half - 0.18);
      draw('ring', oak, 0, 0.489, -0.29, 0.46, 0.46, 0.19, -0.18);
      for (const side of sides) {
        box(zinc, side * 0.215, 0.135, -0.396, 0.116, 0.124, 0.094);
        box(brass, side * 0.259, 0.132, 0.052, 0.04, 0.057, 0.41);
      }
      return;
    case 'ladder':
      box(soot, 0, 0.029, 0, 0.826, 0.058, 0.826);
      for (const side of sides) {
        box(zinc, side * 0.321, 0.77, -0.12, 0.063, 1.52, 0.071, -0.16);
        box(rust, side * 0.321, 0.094, -0.011, 0.127, 0.153, 0.122);
        box(brass, side * 0.321, 1.45, -0.231, 0.075, 0.16, 0.086, -0.16);
      }
      for (let j = 0; j < 7; j++) {
        const h = 0.177 + j * 0.183;
        box(j === 6 ? brass : timber, 0, h, -0.16 * h, 0.648, 0.047, 0.096);
      }
      return;
    case 'line':
    case 'rope':
    case 'chain':
    case 'wire':
    case 'nets':
    case 'net':
    case 'cage':
    case 'swing':
      for (const i of sides) box(iron, i * 0.39, 0.48, 0, 0.044, 0.96, 0.044);
      for (let j = 0; j < 2; j++) box(timber, 0, 0.92 - j * 0.43, 0, 0.83, 0.046, 0.063);
      if (id === 'cage' || id === 'net' || id === 'nets') bars(8, 0.458, 0, 0.095, 0.89, 0.032, iron);
      return;
    case 'arkspot':
    case 'sign':
    case 'poster':
    case 'plaque':
    case 'photo':
    case 'days':
    case 'board':
    case 'billboard':
    case 'banner':
    case 'flag':
    case 'window':
    case 'mailbox':
    case 'clock':
      box(timber, -0.16, 0.5, 0, 0.07, 1, 0.08);
      box(id === 'window' ? glass : c, 0, 0.8, 0, 0.94, 0.499, 0.08);
      if (id === 'clock') drum(linen, 0, 0.8, 0.053, 0.4, 0.036, 0.4, half);
      else
        for (let j = 0; j < 3; j++) box(linen, -0.05, 0.94 - 0.11 * j, 0.051, 0.71 - 0.16 * j, 0.034, 0.014);
      return;
    case 'barrel':
    case 'barrels':
    case 'bucket':
    case 'tank':
    case 'hydrant':
    case 'kiln':
    case 'smokestack':
    case 'stump':
      drum(id === 'stump' ? timber : id === 'hydrant' ? blood : c, 0, 0.398, 0, 0.69, 0.79, 0.69);
      for (const y of [0.123, 0.679]) drum(iron, 0, y, 0, 0.716, 0.042, 0.716);
      drum(id === 'stump' ? oak : soot, 0, 0.796, 0, 0.58, 0.019, 0.58);
      if (id === 'smokestack') drum(rust, 0, 1, 0, 0.46, 1.76, 0.46);
      return;
    case 'tires':
    case 'tire':
    case 'valve':
    case 'gauge':
    case 'vent':
    case 'fan':
      draw('ring', id.startsWith('tire') ? soot : rust, 0, 0.14, 0, 0.91, 0.91, 0.91, half);
      if (!id.startsWith('tire'))
        for (let i = 0; i < 3; i++) box(zinc, 0, 0.14, 0, 0.78, 0.08, 0.097, 0, i * 1.047);
      return;
    case 'pipe':
    case 'intake':
    case 'feed':
    case 'manifold':
    case 'crossing':
      drum(rust, 0, 0.173, 0, 0.285, 1, 0.285, 0, 0, half);
      for (const i of sides) drum(iron, i * 0.356, 0.173, 0, 0.345, 0.076, 0.345, 0, 0, half);
      return;
    case 'grass':
    case 'fern':
    case 'flower':
    case 'planter':
    case 'reeds':
    case 'roots':
    case 'vine':
    case 'mushroom':
      if (id === 'planter') drum(timber, 0, 0.128, 0, 0.61, 0.255, 0.61);
      for (let j = 0; j < 5; j++) {
        const x = Math.sin(j * 7) * 0.239,
          z = Math.cos(j * 7) * 0.212,
          y = 0.27 + seed(j, v) * 0.34;
        draw('cone', id === 'mushroom' ? linen : j % 2 ? pine : moss, x, y / 2, z, 0.111, y, 0.109, 0, 0, x);
        if (/flower|mushroom/.test(id)) stone(j % 2 ? rust : brass, x, y, z, 0.22, 0.151, 0.22);
      }
      return;
    case 'stone':
    case 'sack':
    case 'hay':
    case 'junk':
    case 'debris':
    case 'scrap':
    case 'rubble':
    case 'stack':
    case 'hulk':
    case 'woodpile':
    case 'glass':
    case 'bone':
    case 'skull':
    case 'skeleton':
      for (let j = 0; j < 5; j++)
        stone(
          /bone|skull|skeleton/.test(id) ? linen : /sack|hay/.test(id) ? oak : j % 2 ? iron : zinc,
          Math.sin(j * 5) * 0.24,
          0.099 + j * 0.043,
          Math.cos(j * 5) * 0.24,
          0.49,
          0.286,
          0.367,
          0,
          j,
          0.36,
        );
      return;
    case 'books':
    case 'journal':
    case 'paper':
    case 'rug':
    case 'tape':
    case 'crack':
      box(c, 0, 0.032, 0, 0.84, 0.06, 0.667);
      for (const i of sides) box(linen, i * 0.29, 0.064, 0, 0.055, 0.012, 0.67);
      return;
    case 'bottle':
    case 'bowl':
    case 'plate':
    case 'cup':
    case 'pan':
    case 'kettle':
    case 'candle':
    case 'candles':
    case 'pod':
    case 'capsule':
    case 'bell':
    case 'helmet':
      drum(id === 'bottle' ? teal : c, 0, 0.146, 0, 0.435, 0.291, 0.435);
      if (/bottle|kettle|candle/.test(id)) drum(brass, 0, 0.35, 0, 0.159, 0.265, 0.159);
      if (/pod|capsule|helmet/.test(id)) draw('ball', zinc, 0, 0.37, 0, 0.563, 0.61, 0.563);
      return;
    case 'oil':
    case 'puddle':
    case 'rotpool':
      drum(id === 'rotpool' ? moss : glass, 0, 0.015, 0, 0.95, 0.03, 0.69);
      return;
    case 'bed':
    case 'bedroll':
    case 'cots':
    case 'sofa':
    case 'table':
    case 'chair':
    case 'throne':
    case 'bench':
    case 'counter':
    case 'altar':
    case 'workbench':
      posts(0.36, 0.34, 0.37);
      box(oak, 0, 0.373, 0, 0.896, 0.093, 0.82);
      if (/bed|cot|sofa/.test(id)) {
        box(c, 0, 0.492, 0, 0.89, 0.171, 0.8);
        box(linen, 0, 0.592, -0.24, 0.71, 0.113, 0.248);
      }
      if (/sofa|chair|throne|bench/.test(id)) bars(5, 0.64, -0.361, 0.175, 0.589, 0.079, timber);
      return;
    case 'crate':
    case 'crates':
    case 'containers':
    case 'toolbox':
    case 'barrier':
      box(oak, 0, 0.359, 0, 0.87, 0.71, 0.84);
      for (const i of sides) {
        box(timber, i * 0.306, 0.365, 0, 0.079, 0.736, 0.86);
        box(iron, 0, 0.358, i * 0.43, 0.842, 0.068, 0.035, 0, 0, 0.619);
      }
      return;
    case 'arch':
    case 'bellpost':
    case 'cross':
    case 'memorial':
    case 'scarecrow':
    case 'totem':
    case 'signal':
    case 'lamp':
    case 'antenna':
    case 'satellite':
    case 'scope':
    case 'wrench':
      box(iron, 0, 0.661, 0, 0.084, 1.315, 0.084);
      box(timber, 0, 1.019, 0, 0.818, 0.089, 0.092);
      if (/lamp|signal|bellpost/.test(id)) draw('glow', ember, 0.326, 0.909, 0, 0.177, 0.211, 0.174);
      if (id === 'satellite') drum(zinc, 0, 1.34, 0, 0.812, 0.126, 0.812, 0.72);
      return;
    case 'planewreck':
      draw('cone', zinc, 0, 0.242, 0, 0.315, 1.06, 0.311, -half);
      box(iron, 0, 0.226, 0.036, 0.98, 0.061, 0.29);
      box(rust, 0, 0.361, -0.395, 0.065, 0.336, 0.17, 0.3);
      return;
    case 'toilet':
    case 'bath':
    case 'sink':
    case 'catcher':
      drum(linen, 0, 0.264, 0, 0.824, 0.528, 0.72);
      drum(glass, 0, 0.534, 0, 0.655, 0.025, 0.56);
      box(zinc, 0, 0.548, -0.33, 0.092, 0.351, 0.084);
      return;
    case 'cabinet':
    case 'locker':
    case 'archive':
    case 'stove':
    case 'fridge':
    case 'conveyor':
    case 'rack':
    case 'press':
    case 'piano':
    case 'phonebooth':
    case 'vending':
    case 'jukebox':
    case 'fuelpump':
    case 'terminal':
    case 'arcade':
    case 'console':
    case 'battery':
    case 'radio':
    case 'pump':
    case 'generator':
    case 'engine':
    case 'engines':
    case 'relay':
      return machine(draw, id, c);
    default:
      return false;
  }
}
function woodColor(v) {
  return v % 2 ? timber : oak;
}
function machine(draw, id, c) {
  const tall = /locker|cabinet|fridge|vending|arcade|phonebooth|jukebox|archive|fuelpump/.test(id);
  const h = tall ? 1.32 : 0.67,
    box = (...a) => draw('box', ...a);
  box(iron, 0, h / 2, 0, 0.82, h, 0.618);
  box(c, 0, h * 0.54, 0.319, 0.73, h * 0.85, 0.043);
  box(zinc, 0, h, 0, 0.89, 0.07, 0.676);
  if (/locker|cabinet|fridge|archive/.test(id)) {
    box(soot, 0, h * 0.54, 0.349, 0.017, h * 0.85, 0.015);
    box(linen, 0.077, h * 0.55, 0.36, 0.041, 0.19, 0.042);
  } else {
    box(glass, 0, h * 0.74, 0.353, 0.579, h * 0.27, 0.039);
    for (let i = 0; i < 3; i++)
      draw('glow', i ? brass : teal, (i - 1) * 0.142, h * 0.486, 0.36, 0.075, 0.05, 0.027);
    for (let i = 0; i < 4; i++) box(soot, 0, h * (0.158 + i * 0.06), 0.35, 0.548, 0.02, 0.025);
  }
  for (const i of sides) box(soot, i * 0.306, h * 0.5, -0.33, 0.071, h, 0.085);
  if (/engine|generator|pump/.test(id)) draw('round', rust, 0.302, h, 0, 0.118, 0.488, 0.118);
}
