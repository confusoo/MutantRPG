import { SUB, subHalf } from '../hull.js';
import { seed, iron, zinc, soot, brass, rust, timber, teal } from './models.js';

// The sail, entry ramps and the main deck are playable. Form the hull around
// their actual tile boundaries so the surface stays at the same grid elevation.
export function campaignModels(s, cols, at, occupied, visible) {
  const level = s.floors?.[s.floor]?.level || 0;
  const id = s.templateId || s.env;
  const tile = (x, y) => s.tiles[y * cols + x];
  function reserve(x, z) {
    occupied.add(z * cols + x);
    return visible(x, z);
  }
  if (id === 'cz_saurios' && level === 0) {
    for (let x = SUB.x0 - 2; x <= SUB.x1; x++) {
      const radius = subHalf(x, 5);
      const stern = x < 44;
      for (let z = SUB.cy - 6; z <= SUB.cy + 6; z++) {
        if (tile(x, z) !== 'U' || !reserve(x, z)) continue;
        const sail = x >= 66 && x <= 75 && z >= 41 && z <= 45;
        const side = Math.sign(z - SUB.cy);
        const draw = at(x + 0.5, z + 0.5);
        if (stern) {
          draw('round', iron, 0, 0.62, 0, 0.55, 1, 0.55, 0, 0, Math.PI / 2);
          continue;
        }
        const height = sail ? 2.45 : Math.min(1.38, 0.54 + radius * 0.17);
        const color = [0x3e474e, 0x535e66, 0x42494e, 0x454e57][x % 4];
        draw('box', color, 0, height * 0.4, 0, 1.005, height * 0.8, 1);
        draw('box', sail ? iron : zinc, 0, height * 0.84, 0, 1, 0.35, 1.06, side * 0.26);
        if (x % 4 === 0) draw('box', soot, -0.42, height * 0.52, 0, 0.089, height, 1.09);
        if (sail && side) {
          draw('round', zinc, 0, 1.41, 0.51 * side, 0.61, 0.09, 0.61, Math.PI / 2);
          draw('round', soot, 0, 1.41, 0.56 * side, 0.443, 0.042, 0.443, Math.PI / 2);
        } else if (x % 3 === 0) draw('box', rust, 0, 0.43, side * 0.51, 0.51, 0.31, 0.067);
        if (side && x < 48) draw('box', iron, 0, 0.23, side, 1, 0.237, 3.54);
      }
    }
    if (visible(40, 43)) {
      const d = at(40.54, 43.5);
      d('round', brass, 0, 0.77, 0, 0.75, 0.66, 0.75, 0, 0, Math.PI / 2);
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5;
        d('ball', 0xb68146, 0, 0.77 + Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0.34, 2.1, 0.62, a, 0.28);
      }
    }
    if (visible(68, 41)) {
      const d = at(68.51, 41.51);
      d('round', zinc, 0, 3.32, 0, 0.304, 2.69, 0.304);
      d('box', iron, 0, 4.59, 0.333, 0.453, 0.38, 0.96);
      d('glow', 0xff6541, 0, 4.59, 0.84, 0.231, 0.172, 0.12);
    }
  }
  for (const a of s.anim || []) {
    if ((a.level || 0) !== level) continue;
    if (a.kind === 'eggshine') {
      // An elliptical silver shell divided into strakes. Doors follow the
      // five-cell entrance chamber and narrow to the passage in the south.
      const cx = a.x + 8,
        cz = a.y + 11.5;
      for (let y = a.y; y < a.y + 23; y++)
        for (let x = a.x; x < a.x + 17; x++) {
          if (tile(x, y) === '#') reserve(x, y);
        }
      for (let j = 0; j < 13; j++) {
        const angle = ((j + 0.5) * Math.PI) / 26;
        const r = Math.cos(angle),
          alt = 10 * Math.sin(angle);
        for (let i = 0; i < 64; i++) {
          const u = (i * Math.PI) / 32,
            dx = Math.sin(u),
            dz = Math.cos(u);
          if (dz > 0.87 && Math.abs(dx) < 0.38 && j <= 3) continue;
          const x = cx + dx * 8.15 * r,
            z = cz + dz * 11.11 * r;
          if (!visible(x, z)) continue;
          const d = at(x, z, 1, 1, 1, Math.atan2(dx * 1.35, dz));
          const width = Math.hypot(dz * 8.15, dx * 11.11) * r * 0.103;
          d('box', i % 9 === 0 ? 0x8e9ba8 : j % 2 ? 0xa9bbc9 : 0xbecdd4, 0, alt, 0, width, 1.39, 0.161, -angle);
          if (j === 5 && i % 4 === 0) {
            d('round', soot, 0, alt, 0.113, 0.624, 0.185, 0.624, Math.PI / 2 - angle);
            d('glow', 0x69eddd, 0, alt + 0.081, 0.219, 0.235, 0.168, 0.187);
          }
        }
      }
      for (const side of [-1, 1])
        if (visible(cx + side * 2.9, cz + 8)) {
          const d = at(cx + side * 2.9, cz + 8);
          d('box', iron, 0, 2.21, 0, 0.164, 4.47, 4.55);
          d('glow', 0x86fff9, -side * 0.12, 2.2, 2.16, 0.11, 4.41, 0.19);
        }
    }
    if (!visible(a.x, a.y)) continue;
    const d = at(a.x + 0.5, a.y + 0.5);
    if (a.kind === 'heart' && level === 0) {
      d('cone', timber, 0, 3.94, 0, 2.38, 8.15, 2.16);
      for (let j = 0; j < 16; j++) {
        const angle = j * 2.4,
          x = Math.sin(angle),
          z = Math.cos(angle);
        const r = 1.44 + seed(j, 1) * 2.12,
          h = 5 + seed(j, 3) * 3.49;
        d('cone', j % 3 ? timber : 0x49332b, x * 2, 0.151, z * 2, 0.76, 5.4, 0.74, 1.59, angle);
        d('cone', timber, x * r * 0.54, h - 1.3, z * r * 0.54, 0.92, r + 1.66, 0.84, 0.82, angle);
        d('ball', [0x52632d, 0x3f582b, 0x304124, 0x687a39][j % 4], x * r, h, z * r, 4.12, 3.41, 4.03, 0, angle);
        d('glow', 0xec70b1, x * (r + 1), h - 1.6, z * (r + 1), 0.43, 0.59, 0.42);
      }
    } else if (a.kind === 'heart' || a.kind === 'reactor') {
      d('round', iron, 0, 0.52, 0, 1.4, 1.03, 1.4);
      d('ball', a.kind === 'heart' ? 0xd4598c : 0x83a941, 0, 1.21, 0, 1.16, 1.55, 1.16);
      d('glow', a.kind === 'heart' ? 0xe35598 : 0xacfa58, 0, 1.26, 0.55, 0.49, 0.331, 0.174);
    } else if (a.kind === 'beacon') {
      d('round', rust, 0, 1.63, 0, 0.69, 3.26, 0.69);
      d('round', iron, 0, 3.16, 0, 1.34, 0.172, 1.34);
      d('glow', 0xffdb87, 0, 3.68, 0, 0.78, 0.821, 0.78);
      d('cone', teal, 0, 4.28, 0, 1.25, 0.49, 1.25);
    } else if (a.kind === 'nest') {
      for (let i = 0; i < 6; i++)
        d('ball', 0xc7b786, 0.61 * Math.sin(i), 0.31, 0.61 * Math.cos(i), 0.51, 0.77, 0.48);
    }
  }
}
