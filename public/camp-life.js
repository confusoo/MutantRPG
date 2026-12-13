import { arena, camp } from './camp.js';

const ink = '#281e21',
  beam = '#623b29',
  pine = '#b57a45',
  edge = '#f3b866',
  red = '#a83525',
  iron = '#53616a',
  lamp = '#fff2a1';

// The audience sits on salvaged sleepers. Leave aisles through the tiers
// and a wide approach from the market. The platform is centred on the Chief.
export function drawArena(brush, seeded) {
  const canvas = document.createElement('canvas');
  canvas.width = 576;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  c.translate(288, 272);
  const { rect, line, oval, r } = brush(c, seeded(733));
  const plank = (x, y, w, h) => {
    rect(x, y + 3, w, h, ink);
    rect(x, y, w, h, beam);
    rect(x + 1, y + 1, w - 2, h - 3, r() < 0.5 ? '#996038' : pine);
    rect(x + 1, y + 1, w - 2, 1, '#d99b59');
    rect(x + 2, y + 3, 2, 2, ink);
    rect(x + w - 4, y + 3, 2, 2, ink);
    rect(x + 5, y + h - 4, w * r() * 0.45, 1, beam);
  };
  function sun(x, y, radius, color) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        dx = Math.cos(a),
        dy = Math.sin(a);
      line(
        x + dx * radius * 0.68,
        y + dy * radius * 0.68,
        x + dx * radius,
        y + dy * radius,
        color,
        Math.ceil(radius / 10),
      );
    }
    oval(x, y, Math.round(radius * 0.55), Math.round(radius * 0.55), color);
    oval(x, y, Math.round(radius * 0.29), Math.round(radius * 0.29), red);
  }
  // Dirt floor, scuffed outline, and worn painted emblem.
  for (let j = -188; j <= 188; j++) {
    const w = Math.round(259 * Math.sqrt(1 - (j / 188) ** 2));
    rect(-w - r() * 6, j, 2 * w + r() * 12, 1, '#675037');
    rect(-w + 4, j, 2 * w - 8, 1, '#957044');
  }
  oval(0, 0, 208, 148, '#765031');
  oval(0, 0, 202, 144, '#ba8754');
  oval(0, 0, 163, 111, '#805332');
  oval(0, 0, 158, 107, '#e1b478');
  oval(0, 0, 155, 104, '#b67b47');
  for (let i = 0; i < 4; i++) {
    const w = 83 - i * 5;
    oval(0, 5, w, 63 - i * 4, ['#945632', '#d79b5b', '#9c5634', '#aa633c'][i]);
  }
  sun(0, 5, 45, '#e5b775');
  for (let i = 0; i < 4500; i++) {
    const a = r() * Math.PI * 2,
      d = Math.sqrt(r());
    rect(
      d * 251 * Math.cos(a),
      d * 180 * Math.sin(a),
      1 + r() * 6,
      1 + r() * 2,
      r() < 0.45 ? '#49211a30' : '#f6c18436',
    );
  }
  for (const side of [-1, 1]) {
    // Bench segments follow the ellipse in staggered tiers.
    for (const tier of [0, 1, 2]) {
      const radius = 192 + tier * 23;
      for (let i = -6; i <= 7; i++) {
        if (i === 0 || i === 1) continue;
        const a = i * 0.175;
        c.save();
        c.translate(side * radius * Math.cos(a), radius * 0.73 * Math.sin(a));
        c.rotate(Math.atan2(0.73 * Math.cos(a), -side * Math.sin(a)));
        plank(-14, -7, 29, 14);
        c.restore();
      }
    }
    for (const i of [-5, -3, 3, 5, 7]) {
      const x = side * 244 * Math.cos(i * 0.175),
        y = 178 * Math.sin(i * 0.175);
      rect(x - 3, y - 40, 6, 46, ink);
      rect(x - 2, y - 39, 2, 42, pine);
      rect(x - 7, y - 42, 14, 12, ink);
      rect(x - 5, y - 40, 10, 7, edge);
      rect(x - 3, y - 39, 6, 5, lamp);
      for (let j = 20; j > 0; j -= 4) oval(x, y - 37, j, j, '#ffb43016');
    }
  }
  // Salvaged timber stage, steps and pennants.
  rect(-112, -172, 224, 91, ink);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) plank(-112 + i * 56, -174 + j * 10, 56, 10);
  for (let i = 0; i < 3; i++) plank(-35 - i * 3, -93 + i * 9, 70 + i * 6, 10);
  for (const side of [-1, 1]) {
    for (const p of [48, 96]) {
      const x = side * p;
      rect(x - 3, -239, 6, 99, ink);
      rect(x - 2, -238, 2, 93, pine);
      rect(x - 13, -225, 27, 51, ink);
      rect(x - 12, -224, 25, 48, red);
      rect(x - 10, -223, 2, 47, edge);
      rect(x + 9, -223, 2, 47, edge);
      for (let j = 0; j < 12; j++) rect(x - 12 + j, -176 + j, 25 - 2 * j, 1, red);
      sun(x, -202, 9, edge);
    }
    const x = side * 86;
    rect(x - 13, -143, 27, 43, ink);
    rect(x - 11, -141, 23, 38, iron);
    for (const y of [-132, -113]) {
      oval(x, y, 9, 9, ink);
      oval(x, y, 6, 6, '#414049');
      oval(x, y, 3, 3, '#15141c');
    }
    line(side * 96, -234, side * 46, -234, ink, 3);
    for (let i = 0; i < 4; i++) {
      const u = side * (50 + 14 * i);
      rect(u - 5, -240, 11, 11, ink);
      rect(u - 3, -238, 7, 7, lamp);
    }
  }
  rect(-36, -209, 72, 48, ink);
  rect(-34, -207, 68, 43, red);
  sun(0, -186, 18, edge);
  // Lectern and microphone leave the speaker's head visible.
  rect(-13, -108, 26, 17, beam);
  plank(-17, -114, 34, 8);
  line(9, -114, 14, -127, ink, 2);
  rect(10, -129, 6, 4, iron);
  return (target, cell) =>
    target.drawImage(canvas, (arena.x + 0.5 - 9) * cell, (arena.y + 0.5 - 8.5) * cell, 18 * cell, 16 * cell);
}

// Small, non-blocking signs of daily life. Each patch is drawn once with the ground.
function courtyard({ rect, oval, line, r }, kind) {
  oval(1, 1, 13, 4, '#291e1c66');
  const barrel = (x, y, color) => {
    rect(x - 4, y - 10, 9, 11, ink);
    rect(x - 3, y - 9, 7, 9, color);
    for (const j of [-7, -2]) rect(x - 4, y + j, 9, 1, ink);
    oval(x, y - 10, 4, 2, iron);
    oval(x, y - 10, 3, 1, '#78a8a8');
  };
  const box = (x, y) => {
    rect(x, y - 7, 10, 8, ink);
    rect(x + 1, y - 6, 8, 6, pine);
    line(x + 1, y - 6, x + 8, y - 1, beam);
    line(x + 8, y - 6, x + 1, y - 1, beam);
  };
  if (kind === 0) {
    barrel(-5, 0, '#317a82');
    barrel(4, 2, red);
    rect(9, -3, 4, 6, edge);
  }
  if (kind === 1) {
    box(-11, 0);
    box(0, 0);
    box(-5, -8);
    rect(-7, 1, 13, 2, beam);
  }
  if (kind === 2) {
    for (const x of [-7, 6]) {
      oval(x, 0, 6, 3, ink);
      oval(x, -2, 5, 2, beam);
      for (let i = 0; i < 6; i++) line(x, -3, x + r() * 10 - 5, -4 - r() * 6, i % 2 ? '#9aaa54' : '#54703b', 2);
      rect(x - 2, -6, 3, 2, '#f08d37');
    }
  }
  if (kind === 3) {
    // Cooking tripod, suspended pot and embers.
    for (const d of [-1, 1]) line(0, -16, 10 * d, 1, beam, 2);
    line(0, -15, 0, -9, ink);
    oval(0, 0, 6, 2, red);
    rect(-3, -2, 7, 3, edge);
    oval(0, -6, 5, 3, ink);
    rect(-5, -9, 11, 2, iron);
    for (let j = 0; j < 4; j++) rect(j * 2, -12 - j * 3, 3, 3, '#dfcead99');
  }
  if (kind === 4) {
    rect(-11, -9, 22, 10, beam);
    rect(-10, -8, 20, 7, pine);
    rect(-7, -8, 10, 6, '#ebd69b');
    rect(-5, -6, 6, 1, red);
    rect(5, -11, 3, 6, '#364c39');
    rect(-10, 2, 20, 3, beam);
  }
  if (kind === 5) {
    // Parked bicycle
    for (const x of [-7, 7]) {
      oval(x, -2, 5, 5, ink);
      oval(x, -2, 3, 3, '#978265');
      line(x, -2, x + 3, -10, iron, 2);
    }
    line(-7, -2, 7, -2, red);
    line(-5, -9, 7, -2, red);
    line(-5, -9, 9, -9, red);
    rect(-7, -11, 6, 2, ink);
    line(10, -10, 8, -14, ink, 2);
    rect(5, -14, 5, 2, ink);
  }
  if (kind === 6) {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5 - j; i++) {
        const x = -10 + i * 4 + j * 2;
        rect(x, -3 - j * 3, 5, 4, beam);
        rect(x + 1, -2 - j * 3, 3, 2, edge);
      }
    rect(-7, -11, 2, 12, ink);
    rect(5, -11, 2, 12, ink);
  }
  if (kind === 7) {
    // Patchwork sleeping mats and a rolled blanket.
    rect(-10, -7, 21, 10, ink);
    rect(-9, -6, 19, 8, r() < 0.5 ? red : '#2e7770');
    for (const x of [-7, -5, 4, 6]) rect(x, -6, 1, 8, edge);
    rect(-10, -9, 5, 11, '#ccbb8b');
    rect(-9, -8, 2, 10, '#968064');
  }
  if (kind === 9) {
    // Wash tub and a splash of blue on the ground.
    oval(3, 1, 9, 3, '#485e5d');
    oval(-3, -2, 7, 5, beam);
    oval(-3, -5, 7, 4, iron);
    oval(-3, -5, 6, 3, '#71a9ac');
    rect(-6, -6, 5, 1, lamp);
    rect(0, -6, 3, 7, '#e0c498');
    rect(4, -2, 4, 3, red);
  }
  if (kind === 10) {
    // Herbs drying on a makeshift rack.
    for (const x of [-10, 9]) rect(x, -12, 2, 14, beam);
    rect(-11, -13, 23, 2, pine);
    for (const x of [-8, -3, 2, 7]) {
      rect(x, -11, 1, 4, ink);
      rect(x - 1, -9, 3, 6, r() < 0.5 ? '#94a955' : '#d66936');
      rect(x, -8, 1, 5, edge);
    }
  }
  if (kind === 11) {
    // Small lantern beside a salvaged wheel.
    oval(-6, 0, 6, 3, ink);
    oval(-6, -1, 3, 1, iron);
    rect(2, -13, 2, 14, beam);
    rect(3, -13, 6, 1, pine);
    for (let j = 10; j > 0; j -= 2) oval(7, -8, j, j, '#ffb43016');
    rect(4, -12, 6, 8, ink);
    rect(5, -11, 4, 5, edge);
    rect(6, -10, 2, 3, lamp);
  }
  if (kind === 8) {
    rect(-2, -20, 4, 21, beam);
    rect(-11, -19, 23, 13, ink);
    rect(-10, -18, 21, 11, pine);
    for (const x of [-8, -2, 4]) {
      rect(x, -17 + r() * 2, 5, 7, '#e7d09a');
      rect(x + 1, -14, 3, 1, red);
    }
  }
}
export function dressCamp(ctx, tiles, cols, brush, seeded, hash) {
  const occupied = new Set();
  const reserve = (x, y, w, h) => {
    for (let j = y - h; j <= y + h; j++) for (let i = x - w; i <= x + w; i++) occupied.add(j * cols + i);
  };
  for (const p of camp) reserve(p.x, p.y, p.kind === 'bus' ? 4 : 1, 1);
  reserve(arena.x, arena.y, 9, 7);
  reserve(43, 19, 1, 1);
  const details = [];
  const options = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 6, 11, 2, 10];
  for (const tent of camp.filter((p) => p.kind === 'tent' || p.kind === 'fire')) {
    if (tiles[tent.y * cols + tent.x] !== tent.tile) continue;
    const rand = seeded(hash(tent.x, tent.y));
    for (let n = 0; n < 4; n++) {
      for (let i = 0; i < 18; i++) {
        const a = rand() * Math.PI * 2,
          d = 2.2 + rand() * (n < 2 ? 1.5 : 4.2);
        const x = tent.x + Math.round(d * Math.cos(a)),
          y = tent.y + Math.round(d * Math.sin(a)),
          k = y * cols + x;
        if (occupied.has(k) || ![k - 1, k, k + 1].every((j) => ',;sa'.includes(tiles[j]))) continue;
        reserve(x, y, 2, 1);
        const kind = options[Math.floor(rand() * options.length)];
        const duplicate = details.some(
          (p) => p.kind === kind && Math.hypot(p.x - x, p.y - y) < (kind === 8 || kind === 5 ? 16 : 6),
        );
        details.push({ x, y, kind: duplicate ? (n % 2 ? 2 : 6) : kind });
        break;
      }
    }
  }
  for (const { x, y, kind } of details) {
    ctx.save();
    ctx.translate(x * 16 + 8, y * 16 + 10);
    const scale = kind === 8 ? 0.72 : kind === 5 ? 0.86 : kind === 11 ? 1 : 0.73 + (hash(x, y) % 22) / 100;
    ctx.scale(scale, scale);
    courtyard(brush(ctx, seeded(hash(x, y))), kind);
    ctx.restore();
  }
}
