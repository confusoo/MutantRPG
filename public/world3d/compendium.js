import { seed, iron, soot, rust, timber, teal } from './models.js';

export function campaignModels(s, cols, at, occupied, visible) {
  const level = s.floors?.[s.floor]?.level || 0;
  const tile = (x, y) => s.tiles[y * cols + x];
  function reserve(x, z) {
    occupied.add(z * cols + x);
    return visible(x, z);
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
