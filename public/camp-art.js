import { drawArena, dressCamp } from './camp-life.js';
import { camp } from './camp.js';

// One human token occupies one grid cell. Source widths exclude cast shadows.
// Keep canvas shelters slightly smaller than stalls, and both well below a bus.
const dimensions = {
  tent: [56, 1.95],
  stall: [54, 2.25],
  car: [36, 2.35],
  bus: [68, 5.7],
  tower: [32, 2.1],
  boat: [52, 3.2],
  fire: [22, 0.9],
  line: [46, 2.8],
  sign: [19, 0.8],
  hulk: [90, 12],
  stack: [50, 5.2],
};
export function propWidth({ kind, size }) {
  const variation = kind === 'tent' || kind === 'stall' ? 0.5 : 0.75;
  return dimensions[kind][1] * (1 + (size - 1) * variation);
}

const dark = '#241d20',
  wood = '#71412c',
  rust = '#a74a2e',
  gold = '#f4bb57',
  light = '#ffe0a2',
  steel = '#60767c';
const cloth = [
  ['#e5ad60', '#b7793e', '#83452c'],
  ['#dc7443', '#a2422e', '#692f29'],
  ['#6cabb0', '#43737c', '#2b4959'],
  ['#adb16d', '#747b43', '#494b33'],
  ['#c5a789', '#96765c', '#62463e'],
  ['#e7d8ac', '#beac88', '#917a64'],
];
function brush(ctx, r) {
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const line = (x, y, u, v, c, n = 1) => {
    const d = Math.max(1, Math.abs(u - x), Math.abs(v - y));
    for (let i = 0; i <= d; i++) rect(x + ((u - x) * i) / d, y + ((v - y) * i) / d, n, n, c);
  };
  const oval = (x, y, w, h, c) => {
    for (let j = -h; j <= h; j++) {
      const a = Math.round(w * Math.sqrt(1 - (j / h) ** 2));
      rect(x - a, y + j, 2 * a + 1, 1, c);
    }
  };
  return { rect, line, oval, r };
}
function shelter({ rect, line, oval, r }, v) {
  const [hi, mid, lo] = cloth[v];
  oval(5, 0, 26, 4, '#22161588');
  // Stakes, guy lines and the dark canvas entrance
  for (const d of [-1, 1]) {
    line(0, -29, 26 * d, 0, '#deb778');
    rect(26 * d, -3, 2, 6, dark);
  }
  for (let i = 0; i < 30; i++) {
    const w = Math.ceil(i * 0.68);
    rect(-w - 1, i - 29, 2 * w + 3, 1, dark);
    rect(-w, i - 29, w, 1, hi);
    rect(0, i - 29, w, 1, mid);
    if (i > 7) rect(-i * 0.26, i - 29, i * 0.55, 1, dark);
  }
  // Sloping side flap, edge stitching and a mismatched repair patch.
  for (let i = 0; i < 27; i++) {
    const x = Math.ceil(i * 0.7);
    rect(x + 1, i - 31, 10, 1, dark);
    rect(x + 1, i - 31, 9, 1, lo);
    rect(x + 3, i - 31, 1, 1, mid);
  }
  line(0, -31, 10, -32, dark, 2);
  line(10, -32, 29, -6, dark, 2);
  line(29, -6, 20, 1, dark, 2);
  line(-1, -30, -20, -1, lo);
  line(1, -23, 10, -1, hi);
  rect(-2, -34, 3, 6, wood);
  rect(-17, -9, 6, 5, lo);
  rect(-16, -9, 4, 4, v % 2 ? steel : rust);
  for (let i = 0; i < 5; i++) rect(-17 + 2 * i, -5, 1, 1, light);
  rect(-3, -8, 3, 6, wood);
  rect(-3, -9, 3, 3, gold);
  rect(-2, -9, 1, 2, light);
  if (v === 5) {
    rect(-10, -19, 4, 12, rust);
    rect(-14, -15, 12, 4, rust);
  } else if (r() < 0.6) {
    line(9, -31, 9, -42, dark);
    rect(10, -42, 9, 4, rust);
    rect(14, -41, 6, 2, gold);
  }
  // Crates and rain barrels
  rect(18, -7, 9, 9, dark);
  rect(19, -6, 7, 6, wood);
  line(19, -6, 25, -1, '#bd8751');
  line(25, -6, 19, -1, '#bd8751');
}
function stall({ rect, line, oval, r }, v) {
  const [main, shade] = [
    ['#e65436', '#9f372a'],
    ['#57a493', '#286068'],
    ['#efaa33', '#bc6426'],
    ['#689ac0', '#395071'],
  ][v];
  oval(4, 0, 29, 4, '#20151ab0');
  rect(-23, -24, 46, 21, dark);
  for (const x of [-23, 21]) {
    rect(x, -26, 3, 28, wood);
    rect(x, -26, 1, 28, light);
  }
  // Sloped striped awning and scalloped valance
  for (let j = 0; j < 13; j++) {
    const w = 3 + j / 6;
    rect(-5 * w - 2, j - 35, 10 * w + 4, 1, dark);
    for (let i = -5; i < 5; i++)
      rect(i * w, j - 35, Math.round((i + 1) * w) - Math.round(i * w), 1, i % 2 ? main : '#ffe4af');
  }
  for (let i = -5; i < 5; i++) {
    const x = i * 5;
    rect(x, -23, 5, 5, dark);
    rect(x, -23, 5, 3, i % 2 ? shade : '#c89b68');
    rect(x + 1, -20, 3, 1, i % 2 ? shade : '#c89b68');
  }
  rect(-25, -11, 50, 12, dark);
  rect(-24, -10, 48, 9, wood);
  for (let i = -23; i < 24; i += 3) rect(i, -9, 2, 8, '#a26539');
  for (let i = 0; i < 4; i++) {
    const x = -23 + i * 12;
    rect(x, -12, 11, 5, '#4d3023');
    rect(x, -8, 11, 1, '#e5aa63');
    for (let j = 0; j < 8; j++) {
      const u = x + 1 + (j % 4) * 2 + (j > 3 ? 1 : 0),
        y = -11 - Math.floor(j / 4) * 2;
      rect(u, y, 2, 2, ['#ed6033', '#abcf4e', '#ffbc39', '#af625f'][(i + v) % 4]);
      rect(u, y, 1, 1, r() < 0.5 ? light : '#7c8b45');
    }
  }
  for (const x of [-17, 14]) {
    line(x, -19, x, -16, wood);
    rect(x - 2, -17, 5, 3, gold);
    rect(x - 1, -17, 3, 2, light);
  }
  const word = ['TROCAS', 'PASTEL', 'CALDO', 'FRUTAS'][v];
  const letters = {
    T: '72222',
    R: '65755',
    O: '75557',
    C: '74447',
    A: '25755',
    S: '74717',
    P: '75744',
    E: '74647',
    L: '44447',
    D: '65556',
    F: '74644',
    U: '55557',
  };
  const left = -word.length * 2;
  rect(left - 2, -8, word.length * 4 + 3, 9, dark);
  rect(left - 1, -7, word.length * 4 + 1, 7, light);
  [...word].forEach((letter, i) =>
    [...letters[letter]].forEach((row, j) => {
      for (let k = 0; k < 3; k++) if (row & (4 >> k)) rect(left + 4 * i + k, j - 6, 1, 1, '#622627');
    }),
  );
}
function wreck({ rect, line, oval, r }, v) {
  oval(4, 0, 34, 5, '#24161299');
  for (const x of [-21, 18]) {
    oval(x, 0, 6, 5, dark);
    oval(x, 0, 3, 2, steel);
  }
  rect(-34, -23, 68, 22, dark);
  rect(-32, -26, 63, 4, dark);
  rect(-32, -22, 64, 19, v ? rust : '#c28639');
  rect(-31, -25, 60, 3, '#b1a68b');
  rect(-32, -11, 64, 2, '#ead3a0');
  for (let i = -30; i < 30; i += 9) {
    rect(i, -21, 8, 9, dark);
    rect(i + 1, -20, 6, 5, '#34434a');
    line(i + 1, -20, i + 4, -17, steel);
    if (r() < 0.5) line(i, -14, i + 7, -19, wood, 2);
  }
  rect(11, -21, 8, 19, dark);
  rect(12, -10, 5, 7, wood);
  for (let i = 0; i < 42; i++) rect(r() * 60 - 30, -r() * 6 - 8, 2, 2, r() < 0.6 ? '#803423' : wood);
  for (let i = 0; i < 13; i++) rect(-30 + r() * 40, -26 - r() * 3, 5, 3, r() < 0.5 ? '#596637' : '#7f8640');
  rect(-33, -8, 4, 3, gold);
}
function tower({ line, rect, oval }, v) {
  oval(7, 1, 18, 4, '#281b1a88');
  for (const d of [-1, 1]) {
    line(7 * d, -30, 12 * d, 0, dark, 3);
    line(7 * d, -30, 12 * d, 0, '#9b6541');
    for (const y of [-27, -15]) line(9 * d, y, -9 * d, y + 12, wood, 2);
  }
  if (v) {
    rect(-13, -49, 27, 22, dark);
    rect(-12, -47, 24, 18, '#456677');
    rect(-9, -47, 5, 18, '#709398');
    for (const y of [-47, -40, -32]) rect(-13, y, 26, 2, wood);
    oval(0, -49, 13, 3, '#8da6a0');
    line(11, -36, 16, -36, steel, 3);
    line(16, -36, 16, -9, steel, 3);
  } else {
    rect(-13, -42, 27, 15, dark);
    rect(-12, -41, 25, 11, wood);
    for (let i = -11; i < 11; i += 5) rect(i, -40, 4, 5, i < 0 ? gold : dark);
    for (let j = 0; j < 6; j++) rect(-11 - j, -48 + j, 24 + j * 2, 1, j % 2 ? rust : '#dc7e42');
    line(4, -49, 4, -64, dark, 2);
    rect(6, -63, 12, 6, rust);
    rect(6, -63, 7, 2, light);
  }
}
function ruins({ rect, line, oval, r }, kind) {
  if (kind === 'hulk') {
    // Rusted freighter stranded broadside in the shallows.
    oval(1, 1, 47, 5, '#12202299');
    for (let j = 0; j < 20; j++) {
      const x = -45 + Math.floor(j * 0.7);
      rect(x, j - 19, 45 - x - j * 0.35, 1, j < 2 ? dark : j < 5 ? '#b18c64' : j < 14 ? '#6a392a' : '#392629');
    }
    for (let i = 0; i < 60; i++)
      rect(r() * 66 - 29, -18 + r() * 12, r() * 3 + 1, r() * 4 + 1, r() < 0.5 ? '#9b4927' : '#53312a');
    for (let i = -34; i < 37; i += 7) rect(i, -13, 4, 3, dark);
    for (let j = 0; j < 3; j++) {
      rect(3 + j * 3, -26 - j * 7, 33 - j * 6, 7, j === 1 ? '#8f603c' : '#b29166');
      for (let i = 5 + j * 3; i < 33 - j * 3; i += 5) rect(i, -25 - j * 7, 4, 4, dark);
    }
    rect(24, -55, 8, 15, dark);
    rect(24, -51, 8, 5, rust);
    line(-24, -20, -32, -53, wood, 3);
    line(-28, -41, -4, -27, dark);
    line(-36, -47, -21, -48, wood, 2);
    line(10, -36, 8, -57, dark, 2);
    line(-31, -53, 8, -57, dark);
    for (let j = 0; j < 19; j++) rect(-46 + r() * 90, r() * 7 - 2, 3 + r() * 8, 1, '#698889');
  } else {
    // Broken cooling stacks on the rim of the settlement.
    for (const [x, y] of [
      [11, -6],
      [-10, 1],
    ]) {
      oval(x + 6, y, 18, 3, '#211d1faa');
      for (let j = 0; j < 39; j++) {
        const w = 9 + Math.round((j - 16) ** 2 / 88);
        rect(x - w, y - 39 + j, w * 2, 1, dark);
        rect(x - w + 1, y - 39 + j, w * 2 - 3, 1, j > 29 ? '#554740' : j > 5 && j < 11 ? '#95482b' : '#8c7c69');
        rect(x - w + 2, y - 39 + j, 4, 1, j > 5 && j < 11 ? '#ba6238' : '#b49c7a');
        rect(x + w - 6, y - 39 + j, 5, 1, '#251f2280');
      }
      oval(x, y - 39, 12, 3, '#a89076');
      oval(x, y - 39, 10, 2, dark);
      line(x - 4, y - 39, x + 2, y - 26, dark);
      line(x + 2, y - 26, x, y - 22, dark);
      for (let i = -10; i < 11; i += 5) rect(x + i, y - 7, 3, 7, dark);
      for (let i = 0; i < 22; i++) rect(x + r() * 26 - 13, y - r() * 4, 5, 3, r() < 0.6 ? '#5e5346' : wood);
    }
  }
}
function details(b, kind) {
  const { line, rect, oval, r } = b;
  if (kind === 'line') {
    for (const d of [-1, 1]) rect(22 * d, -14, 2, 15, wood);
    for (let i = -22; i <= 22; i++) rect(i, -9 - (i * i) / 100, 1, 1, dark);
    for (let i = -17; i < 18; i += 7) {
      rect(i, -9 - (i * i) / 100, 5, 7, cloth[Math.floor(r() * 6)][0]);
      rect(i + 1, -10 - (i * i) / 100, 1, 2, wood);
    }
  } else if (kind === 'boat') {
    for (let i = 0; i < 11; i++) rect(i - 26, i - 11, 52 - 2 * i, 1, i % 3 ? wood : rust);
    line(0, -11, 0, -41, dark, 2);
    for (let i = 0; i < 24; i++) rect(2, i - 39, Math.floor(i * 0.7), 1, i % 8 === 0 ? rust : '#c9ae76');
  } else if (kind === 'sign') {
    rect(-1, -15, 3, 16, wood);
    rect(-9, -16, 19, 10, dark);
    rect(-8, -15, 17, 8, '#d09548');
    line(-6, -12, 5, -12, wood, 2);
    line(3, -14, 6, -11, wood);
    line(3, -8, 6, -11, wood);
  } else {
    for (let i = 10; i > 0; i--) oval(0, -3, i * 2, i, '#ff91220c');
    for (let i = 0; i < 11; i++)
      oval(Math.round(9 * Math.cos(i * 0.58)), Math.round(4 * Math.sin(i * 0.58)), 2, 1, i % 2 ? dark : '#82705a');
    for (let i = -5; i <= 5; i++) {
      const h = 4 + Math.floor(r() * 8) - Math.abs(i);
      rect(i, -h, 1, h, '#fa5623');
      rect(i, -h * 0.6, 1, h * 0.6, '#ffbc32');
    }
    rect(-1, -5, 3, 5, '#fff797');
    for (let i = 0; i < 9; i++) rect(r() * 8 - 4, -12 - r() * 12, 1, 1, gold);
  }
}
// Interpolate the trail mask in tile space, then roughen its banks in pixel space.
function wornEarth(ctx, at, hash) {
  const width = ctx.canvas.width,
    height = ctx.canvas.height;
  const frame = ctx.getImageData(0, 0, width, height),
    data = frame.data;
  const path = (x, y) => Number(at(x, y) === '.');
  for (let y = 0; y < height / 16; y++)
    for (let x = 0; x < width / 16; x++) {
      if (!'.,;sa"tTr%oj'.includes(at(x, y))) continue;
      const near = [];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) near.push(path(x + i, y + j));
      const trail = near.includes(1);
      for (let j = 0; j < 16; j++)
        for (let i = 0; i < 16; i++) {
          const u = x * 16 + i,
            v = y * 16 + j,
            h = hash(u, v),
            p = (u + v * width) * 4;
          if (trail) {
            const a = ((i + 8) % 16) / 16,
              b = ((j + 8) % 16) / 16,
              k = (i >= 8 ? 1 : 0) + (j >= 8 ? 3 : 0);
            const d =
              (near[k] * (1 - a) + near[k + 1] * a) * (1 - b) +
              (near[k + 3] * (1 - a) + near[k + 4] * a) * b +
              0.09 * Math.sin(u / 3 + v / 5) +
              0.07 * Math.sin(u / 6 - v / 2) +
              ((h % 100) - 50) / 400;
            if (d > 0.15) {
              const f = Math.min(1, (d - 0.15) * 3),
                value = ((h >> 8) & 31) - 15 + Math.min(1, d) * 29 + 6 * Math.sin(u / 13 + v / 5);
              data[p] = data[p] * (1 - f) + (146 + value) * f;
              data[p + 1] = data[p + 1] * (1 - f) + (102 + value * 0.85) * f;
              data[p + 2] = data[p + 2] * (1 - f) + (68 + value * 0.6) * f;
              continue;
            }
          }
          // Scatter tufts of neighbouring turf over the square tile seams.
          const dx = ((h >> 4) & 15) - 8,
            dy = ((h >> 9) & 15) - 8;
          if (
            !'.,;sa'.includes(at(x, y)) ||
            !'.,;sa'.includes(at(Math.floor((u + dx) / 16), Math.floor((v + dy) / 16)))
          )
            continue;
          const q = p + 4 * (dx + dy * width);
          if (q >= 0 && q < data.length) for (let l = 0; l < 3; l++) data[p + l] = data[q + l];
        }
    }
  ctx.putImageData(frame, 0, 0);
}
// Tie the pennants to the actual roof positions, even if a stall is repainted.
function garland(b, left, right) {
  const roof = (stall) => (stall.y + 13 / 16 - (32 * propWidth(stall)) / dimensions.stall[0]) * 16;
  const start = roof(left),
    end = roof(right);
  const width = (right.x - left.x) * 16;
  for (let i = 0; i <= width; i++) {
    const t = i / width,
      x = left.x * 16 + 8 + i;
    const h = start + (end - start) * t + 10 * Math.sin(Math.PI * t);
    b.rect(x, h, 1, 1, dark);
    if (i % 12 === 4)
      for (let j = 0; j < 5; j++)
        b.rect(x + j / 2, h + 1 + j, 5 - j, 1, [gold, '#df5536', '#68c5b7', light][Math.floor(i / 12) % 4]);
  }
}
export function paintCamp(ctx, at, seeded, hash, tiles, cols) {
  const b = brush(ctx, seeded(88));
  // Twilight cast and soft, worn edges on the footpaths.
  b.rect(0, 0, ctx.canvas.width, ctx.canvas.height, '#26162630');
  wornEarth(ctx, at, hash);
  for (let y = 0; y < ctx.canvas.height / 16; y++)
    for (let x = 0; x < ctx.canvas.width / 16; x++) {
      const ch = tiles[y * cols + x],
        r = seeded(hash(x, y)),
        u = x * 16 + 8,
        v = y * 16 + 8;
      if (ch === 'c' && !camp.some((p) => p.x === x && p.y === y)) {
        // The Zone's car icon fits a single tile. Give wrecks a full silhouette here.
        ctx.save();
        ctx.translate(u, v + 5);
        const scale = (propWidth({ kind: 'car', size: 1 }) * 16) / 36;
        ctx.scale(scale, scale);
        const body = r() < 0.5 ? '#884426' : '#596254';
        b.oval(1, 0, 18, 3, '#20171599');
        b.rect(-18, -8, 36, 8, dark);
        b.rect(-17, -7, 34, 5, body);
        b.rect(-11, -13, 20, 6, dark);
        b.rect(-10, -14, 18, 2, body);
        for (const i of [-9, 1]) b.rect(i, -12, 7, 4, '#40505a');
        for (const i of [-11, 10]) {
          b.oval(i, -1, 4, 4, dark);
          b.oval(i, -1, 2, 2, wood);
        }
        b.rect(14, -7, 3, 2, '#d0a864');
        b.line(-5, -5, 2, -4, rust);
        ctx.restore();
      } else if (ch === 'T' || ch === 't') {
        b.oval(u + 4, v + 5, 9, 4, '#221b1d66');
        b.line(u, v + 5, u - 2, v - 10, dark, 3);
        b.line(u, v, u + 7, v - 9, wood, 2);
        b.line(u - 1, v - 4, u - 8, v - 10, wood, 2);
        if (ch === 'T')
          for (const [dx, dy] of [
            [5, -8],
            [-6, -10],
            [0, -16],
          ]) {
            b.oval(u + dx, v + dy, 8, 7, '#343c2c');
            b.oval(u + dx - 2, v + dy - 2, 7, 5, '#576035');
            b.oval(u + dx - 4, v + dy - 4, 4, 3, '#8a883f');
          }
      } else if (ch === ';' && x >= 13 && x <= 24 && y >= 12 && y <= 20) {
        for (let j = 0; j < 2; j++) {
          b.oval(u, v + j * 7 - 5, 6, 4, '#344021');
          b.oval(u - 2, v + j * 7 - 6, 4, 3, '#91a544');
        }
      }
    }
  dressCamp(ctx, tiles, cols, brush, seeded, hash);
  const stalls = camp.filter((p) => p.kind === 'stall' && tiles[p.y * cols + p.x] === p.tile);
  for (const [a, bx] of [
    [56, 64],
    [64, 72],
    [60, 69],
  ]) {
    const left = stalls.find((p) => p.x === a),
      right = stalls.find((p) => p.x === bx);
    if (left && right) garland(b, left, right);
  }
}

// Cache at source resolution so signs and seams stay legible when zooming in.
// The projected size is in cells, using the same transform as the tokens.
export function campLayer(tiles, cols, seeded, hash) {
  const arenaFloor = drawArena(brush, seeded);
  const props = [];
  for (const prop of camp) {
    const { x, y, tile, kind, variant } = prop;
    if (tiles[y * cols + x] !== tile || (x === 62 && y === 37)) continue;
    const sprite = document.createElement('canvas');
    sprite.width = 112;
    sprite.height = 80;
    const ctx = sprite.getContext('2d');
    ctx.translate(56, 68);
    const p = brush(ctx, seeded(hash(x, y)));
    const draw = { tent: shelter, stall, bus: wreck, tower }[kind];
    if (draw) draw(p, variant);
    else if (kind === 'hulk' || kind === 'stack') ruins(p, kind);
    else details(p, kind);
    const scale = propWidth(prop) / dimensions[kind][0];
    props.push({ sprite, left: x + 0.5 - 56 * scale, top: y + 13 / 16 - 68 * scale, scale });
  }
  return (ctx, cell) => {
    arenaFloor(ctx, cell);
    for (const { sprite, left, top, scale } of props) {
      ctx.drawImage(sprite, left * cell, top * cell, sprite.width * scale * cell, sprite.height * scale * cell);
    }
  };
}
