import * as T from 'three';
import { seed } from './models.js';

const ink = 0x182b32, bark = 0x483639, heartwood = 0x976548, bone = 0xf1dfae;
const rush = [0x243b35, 0x43593b, 0x8e9149];
const sedge = [0x393e2d, 0x6a6e3c, 0xaba061];
const lotus = [0x5e4430, 0xac6439, 0xd8b05a];

// One folded leaf cluster per instance. Broad blades curl outwards, with a
// sharp crease in the middle to pick up the sun from any camera direction.
function rosette() {
  const vertices = [];
  const face = (a, b, c) => vertices.push(...a, ...b, ...c, ...c, ...b, ...a);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, x = Math.sin(a), z = Math.cos(a);
    const point = (r, y, w = 0) => [r * x - w * z, y, r * z + w * x];
    const reach = 0.53 - i * 0.049, h = 0.52 + i * 0.056;
    const root = point(0, 0), rib = point(reach * 0.51, h);
    const tip = point(reach, h * (0.62 + i * 0.104));
    for (const sign of [-1, 1]) {
      const side = point(reach * 0.53, h * 0.78, sign * (0.114 - i * 0.007));
      face(root, side, rib);
      face(rib, side, tip);
    }
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  mesh.computeVertexNormals();
  return mesh;
}

function twig(draw, color, a, b, width, taper = false) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz);
  draw(taper ? 'cone' : 'box', color, a[0] + dx / 2, a[1] + dy / 2, a[2] + dz / 2,
    width, length + width * 0.4, width, Math.atan2(dz, dy), 0, -Math.asin(dx / length));
}

// The tideline killed these mangroves. Leave one side splintered and hang
// pinches of living moss from the other. Roots arch back into the mud.
function snag(draw, r, low) {
  draw('shade', ink, 0, 0, 0, 1, 1, 0.81);
  for (let j = 0; j < (low ? 3 : 5); j++) {
    const a = j * 2.4, x = Math.sin(a), z = Math.cos(a);
    const knee = [x * 0.35, 0.27 + 0.11 * Math.sin(j * 7), z * 0.35];
    twig(draw, bark, [0, 0.62, 0], knee, 0.14);
    twig(draw, ink, knee, [x * 0.49, -0.07, z * 0.49], 0.17, true);
  }
  const fork = [-0.11, 0.89, 0.07], crook = [0.19, 1.49, 0];
  const elbow = [-0.58, 1.16, 0.18], knuckle = [0.56, 1.58, -0.31];
  twig(draw, bark, [0.06, 0.1, 0], fork, 0.31);
  twig(draw, bark, fork, crook, 0.22);
  twig(draw, bark, crook, [-0.04, 1.92 + r * 0.34, 0.03], 0.18);
  twig(draw, heartwood, [-0.07, 1.86 + r * 0.34, 0.07], [-0.2, 2.13 + r * 0.34, 0.12], 0.12, true);
  twig(draw, bark, fork, elbow, 0.15);
  twig(draw, bark, elbow, [-0.61, 1.89, 0.34], 0.13, true);
  twig(draw, bark, crook, knuckle, 0.13);
  twig(draw, bark, knuckle, [0.93, 1.82 + r * 0.2, -0.15], 0.11, true);
  draw('rosette', rush[1], -0.23, -0.04, -0.14, 0.93, 0.41, 0.78);
  if (low) return;
  twig(draw, ink, [-0.6, 1.44, 0.23], [-0.92, 1.7, 0.24], 0.075, true);
  twig(draw, ink, knuckle, [0.52, 1.99, -0.56], 0.09, true);
  twig(draw, heartwood, [0.2, 0.28, 0.07], [0.01, 0.86, 0.15], 0.044, true);
  const [x, y, z] = r < 0.48 ? elbow : knuckle;
  draw('stone', rush[0], x, y, z, 0.56, 0.22, 0.32);
  for (let j = 0; j < 4; j++) {
    const length = 0.19 + 0.59 * seed(j, 12, Math.floor(r * 77));
    draw('box', rush[j % 2], x + j * 0.083 - 0.14, y - length / 2, z + j * 0.03,
      0.061, length, 0.042, 0, j, -0.06);
  }
  if (r > 0.36) {
    // Rust-red shelves grow on the sheltered side of the trunk.
    for (let j = 0; j < 3; j++) {
      const w = 0.33 - j * 0.063;
      draw('stone', j === 1 ? 0xf7a634 : 0xcc5125, 0.03 - 0.05 * j, 0.65 + 0.13 * j, 0.22,
        w, 0.11, w, 0.15, j);
    }
  }
}

// Dead cypress knees and horizontal boughs break up the bare waterline.
// Leave gaps through the moss so the silhouette still reads when zoomed out.
function cypress(d, r, low) {
  const pitch = r*.42-.23;
  const fork = [pitch,1.81,0], top = [-.12,3.18,.11];
  twig(d,ink,[0,-.31,0],fork,.39);
  twig(d,bark,fork,top,.26);
  twig(d,heartwood,top,[.27,3.72,.13],.14,true);
  for (let i=0;i<6;i++) {
    const a=2.4*i, x=Math.sin(a), z=Math.cos(a);
    const knee=[x*.58,.56*seed(i,117,6)+.19,z*.58];
    twig(d,bark,[pitch*.33,1.08,0],knee,.17);
    twig(d,ink,knee,[x*.88,-.09,z*.88],.19,true);
    if (!low) twig(d,bark,[x,-.06,z],[x*.97,.32+r*.27,z*.92],.14,true);
  }
  for (let i=0;i<4;i++) {
    const x=Math.sin(2.4*i+.7), z=Math.cos(2.4*i+.7);
    const start=i<2?fork:top, y=1.98+i*.49;
    const a=[x*.89,y,z*.81], b=[x*1.5,y+.21,z*1.28];
    twig(d,bark,start,a,.17);
    twig(d,ink,a,b,.13,true);
    twig(d,bark,a,[x*.9,y+.54,z*1.12],.095,true);
    if (i===1 || (i===3 && r<.42)) continue;
    const angle=Math.atan2(x,z);
    d('stone',0x2d4135,x,y+.09,z,.59,.31,1.32,-.22,angle);
    if (!low) d('foliage',i===2?0x656832:0x455536,x,y+.14,z,1.03,.69,1.76,-.22,angle);
    for(let j=0;j<(low?4:9);j++) {
      const t=j/9+.48, len=.27+seed(i,j,Math.floor(r*124))*1.17;
      d('box',j%3 ? 0x43553b : 0x757340,x*t,y+.17*t-.08-len*.5,z*t*.9,
        .058,len,.09,0,angle,.035*j-.11);
    }
  }
}

function bloom(draw, x, y, z, w) {
  draw('rosette', lotus[0], x, y, z, w, w * 0.41, w);
  draw('rosette', lotus[1], x, y + w * 0.08, z, w * 0.72, w * 0.46, w * 0.72, 0, 1.1);
  draw('glow', lotus[2], x, y + w * 0.43, z, w * 0.21, w * 0.23, w * 0.2);
}

function reeds(draw, colors, r, low) {
  draw('tussock', colors[0], 0, -0.03, 0, 1.17, 0.74, 0.98);
  draw('tussock', colors[1], 0.11, -0.04, 0, 0.89, 0.9, 0.87, 0, 2);
  if (!low) draw('tussock', colors[2], -0.21, -0.03, 0.08, 0.72, 0.58, 0.62);
  if (r < 0.39) return;
  for (let i = 0; i < (low ? 1 : 3); i++) {
    const h = 0.64 + i * 0.081 + r * 0.19, x = (1 - i) * 0.235;
    twig(draw, colors[2], [x / 2, 0, 0], [x, h, x * 0.69], 0.032);
    draw('box', i === 1 ? 0xffb141 : 0xc3662d, x, h, x * 0.69, 0.086, 0.231, 0.086, 0, 0, -x * 0.48);
  }
}

function caps(draw, r) {
  draw('rosette', rush[0], 0, -0.02, 0, 0.98, 0.47, 0.91);
  for (const [x, z, h] of [[-0.18, 0, 0.93], [0.18, 0.17, 0.53], [0.22, -0.24, 0.32]]) {
    const w = h * 0.73;
    draw('cone', 0xacc49c, x, h * 0.42, z, h * 0.24, h * 0.84, h * 0.23);
    draw('glow', 0x86f7b3, x, h * 0.79, z, w * 0.69, 0.075, w * 0.67);
    draw('stone', r > 0.5 ? 0x18928c : 0x536cab, x, h * 0.94, z, w, h * 0.42, w, -0.17, x);
    draw('stone', 0xb5eed2, x - w * 0.08, h * 1.096, z + 0.05, w * 0.33, h * 0.12, w * 0.3);
  }
}

// Saurian trail signs at the ford and the path forks. The split red cloth
// consistently points along the trail, even when the camera rotates.
const signs = new Map([
  ['4,45', 0.12], ['13,44', 0], ['31,44', -0.6], ['41,56', -0.44],
  ['58,32', Math.PI / 2], ['68,65', 0], ['91,59', 0.64], ['101,32', 1.12],
]);
function trailSign(draw) {
  draw('rosette', rush[0], 0, 0, 0, 0.88, 0.37, 0.92);
  draw('box', bark, 0, 0.76, 0, 0.12, 1.59, 0.125);
  draw('box', bone, 0, 1.51, 0, 0.66, 0.071, 0.094);
  for (const side of [-1, 1]) {
    draw('cone', bone, side * 0.31, 1.64, 0, 0.12, 0.37, 0.12, 0, 0, -side * 0.55);
    draw('box', 0xd9a95e, 0, 1.49 + side * 0.04, 0, 0.17, 0.045, 0.17, 0, 0, side * 0.23);
  }
  draw('stone', bone, 0, 1.57, 0.09, 0.29, 0.35, 0.27);
  for (const x of [-0.068, 0.068]) draw('box', ink, x, 1.58, 0.18, 0.073, 0.065, 0.06);
  draw('box', 0xb53626, 0, 1.22, 0, 0.18, 0.19, 0.18);
  draw('box', 0xff6631, 0.22, 1.22, 0, 0.51, 0.16, 0.05, 0, 0, -0.18);
  draw('box', 0xbe2c26, 0.57, 1.17, 0, 0.33, 0.1, 0.05, 0, 0, 0.2);
}

function shingle(draw, r, exposed, low) {
  // Keep the ford and the rocky path to the beacon low enough to walk on.
  const h = exposed ? 0.09 + r * 0.12 : 0.21 + r * 0.37;
  draw('stone', 0x393745, 0, 0, 0, 0.91, h * 1.61, 0.78);
  draw('stone', r > 0.48 ? 0x82756b : 0x606369, 0, h * 0.49, 0, 0.85, h, 0.72, 0.1, 0.16);
  if (low) return;
  draw('stone', 0x494754, -0.32, 0.02, 0.25, 0.41, h, 0.31);
  draw('stone', 0xa49173, 0.36, 0.04, 0.27, 0.23, h * 0.71, 0.24);
  if (!exposed || r > 0.82) {
    draw('stone', 0x809143, -0.1, h * 0.84, -0.04, 0.54, h * 0.34, 0.48, 0.12, 0.2);
    draw('tussock', rush[1], 0.24, 0, -0.26, 0.5, 0.5, 0.43);
  }
}

export function covilMarsh(s, cols, at, occupied, visible, low, shapes) {
  shapes.rosette ??= rosette();
  const props = new Set();
  for (const { x, y, w = 1, h = 1 } of s.details || [])
    for (let dx = 0; dx < w; dx++)
      for (let dy = 0; dy < h; dy++) props.add(x + dx + (y + dy) * cols);

  for (let i = 0; i < s.tiles.length; i++) {
    const tile = s.tiles[i];
    if (!';"%~.tjuow'.includes(tile) || occupied.has(i) || props.has(i)) continue;
    const x = i % cols, y = Math.floor(i / cols), key = x + ',' + y;
    if (!visible(x, y) || s.walls?.[key] === 'b') continue;
    occupied.add(i);
    if (signs.has(key)) {
      trailSign(at(x + 0.18, y + 0.24, 1, 1, 1, signs.get(key)));
      continue;
    }
    // Contiguous patches of salt grass and blooming shallows. All variation
    // is keyed to the tile, so newly revealed cells don't reshuffle the bed.
    const r = seed(x, y, 117), q = seed(x, y, 118);
    const patch = Math.sin(x * 0.6 + y * 0.42) + Math.cos(x * 0.21 - y * 0.83);
    const colors = patch > 0.53 ? sedge : rush;
    const h = 0.7 + q * 0.47, angle = r * 6.28;
    const a = x + 0.18 + 0.64 * seed(x, y, 119), b = y + 0.18 + 0.64 * seed(x, y, 120);
    if (tile === 'w') {
      // Only the drowned perimeter. The centre of the channel stays open.
      if (r > .095 || ![1,-1,cols,-cols].some(k=>s.tiles[i+k]==='~')) continue;
      if (q>.56) cypress(at(a,b,h,h,h,angle),q,low);
      else snag(at(a,b,h,h,h,angle),q,low);
    } else if (tile === 't') {
      if (q>.44) cypress(at(a,b,h,h+.2,h,angle),q,low);
      else snag(at(a, b, h, h + 0.31, h, angle), q, low);
    } else if (tile === 'j') {
      reeds(at(a, b, h, h, h, angle), colors, r, low);
    } else if (tile === 'u') {
      caps(at(a, b, 1, 1, 1, angle), q);
    } else if (tile === 'o') {
      shingle(at(x + 0.5, y + 0.5, 1, 1, 1, angle), q, x < 35 || (x > 92 && y < 36), low);
    } else if (tile === '~') {
      if (patch+r < (low ? 1.94 : 1.31)) {
        if (q>.96 && patch<-.32) reeds(at(a,b,h,1.36*h,h,angle),sedge,r,low);
        continue;
      }
      const draw = at(a, b, h, h, h, angle);
      draw('stone', 0x44583e, 0, 0.025, 0, 0.53, 0.068, 0.49);
      draw('stone', 0x727c42, -0.21, 0.034, 0.23, 0.31, 0.059, 0.26);
      if (q > 0.93) bloom(draw, 0, 0.05, 0, 0.43);
    } else if (tile === '"') {
      const draw = at(a, b, h, h, h, angle);
      draw('rosette', colors[0], 0, -0.02, 0, 1.5, 0.37, 1.34);
      draw('rosette', colors[1], 0, 0, 0, 1.12, 0.65, 1.24, 0, 1.8);
      draw('rosette', colors[2], 0.04, 0.06, 0, 0.72, 0.74, 0.73, 0, 0.6);
      if (r > 0.94) bloom(draw, 0.04, 0.45, 0, 0.5);
    } else if (tile === ';' && r + patch * 0.21 > (low ? 0.67 : 0.44)) {
      const draw = at(a, b, h, h, h, angle);
      draw('tussock', colors[1], 0, -0.02, 0, 0.87, 0.25 + 0.26 * r, 0.83);
      if (!low) draw('tussock', colors[2], -0.13, -0.03, 0.14, 0.58, 0.38, 0.69, 0, 2.7);
      if (patch > 1.5 && q > 0.8) bloom(draw, 0, 0.18, 0, 0.34);
    } else if (tile === '%' && r > 0.93) {
      const draw = at(a, b, h, h, h, angle);
      draw('shade', ink, 0, 0, 0, 1.1, 1, 0.38);
      twig(draw, bark, [-0.41, 0.06, 0], [0.38, 0.12, 0], 0.13);
      twig(draw, heartwood, [-0.13, 0.09, 0], [0.19, 0.22, -0.23], 0.081, true);
      draw('rosette', rush[1], -0.21, -0.02, 0.11, 0.51, 0.31, 0.55);
    } else if (!low && r < 0.13) {
      const draw = at(a, b, 1, 1, 1, angle);
      draw('stone', 0x674f44, -0.09, 0.018, 0, 0.19, 0.112, 0.15);
      draw('stone', 0xb19870, 0.084, 0.015, 0.1, 0.13, 0.084, 0.13);
    }
  }
}
