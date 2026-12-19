import { silhouette } from './exploration.js';
import { drawArena, dressCamp } from './camp-life.js';
import { camp, dimensions, propWidth, propShown } from './camp.js';
export { propWidth };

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
                value = ((h >>> 8) & 31) - 15 + Math.min(1, d) * 29 + 6 * Math.sin(u / 13 + v / 5);
              data[p] = data[p] * (1 - f) + (146 + value) * f;
              data[p + 1] = data[p + 1] * (1 - f) + (102 + value * 0.85) * f;
              data[p + 2] = data[p + 2] * (1 - f) + (68 + value * 0.6) * f;
              continue;
            }
          }
          // Scatter tufts of neighbouring turf over the square tile seams.
          const dx = ((h >>> 4) & 15) - 8,
            dy = ((h >>> 9) & 15) - 8;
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
// The old camp (x < 128, y < 96) was drawn with burnt patches, rubble and
// broken concrete scattered everywhere, which read as dark noise beside the
// new districts. Draw that ground as plain grass and earth; paintCamp then
// draws the broken walls as scrap fences and the rubble as small heaps. Only
// the picture changes: the tiles (and so movement and cover) stay as they are.
const OLD = { cols: 128, rows: 96 };
const CALM = { s: ',', a: ',', r: ',', R: ',', h: ',', v: ',', '#': ',', o: ',', m: ',', p: ',' };
export function calmGround(ground, cols, rows) {
  for (let y = 0; y < Math.min(OLD.rows, rows); y++)
    for (let x = 0; x < Math.min(OLD.cols, cols); x++) {
      const i = y * cols + x, c = CALM[ground[i]];
      if (c) ground[i] = c;
    }
}
// corrugated sheets for the fences: [base, dark ridge, light ridge]
const SHEETS = [
  ['#7d8987', '#5d6866', '#a3aca6'],
  ['#9a5634', '#6e3424', '#c27a4a'],
  ['#4f7f78', '#355b57', '#77a59b'],
  ['#a8823f', '#7a5a2a', '#cfa75c'],
  ['#8a4a3c', '#5e2f27', '#b06a54'],
];
const FENCE = 'hv#';
// a stretch of scrap fence on a broken-wall cell, joined to its neighbours
function scrapFence(b, tile, x, y, h) {
  const X = x * 16, Y = y * 16, t = (u, v) => (FENCE + 'f').includes(tile(u, v) || '-');
  const we = t(x - 1, y) || t(x + 1, y), ns = t(x, y - 1) || t(x, y + 1);
  const s = SHEETS[h % 5], vine = tile(x, y) === 'v';
  if (we || !ns) {
    const top = Y - 5 - (h % 3), l = t(x - 1, y) ? X : X + 2, r = t(x + 1, y) ? X + 16 : X + 14;
    b.rect(l, Y + 12, r - l + 2, 4, '#1c141666');
    b.rect(l, top, r - l, Y + 14 - top, dark);
    b.rect(l + (t(x - 1, y) ? 0 : 1), top + 1, r - l - (t(x - 1, y) ? 0 : 1) - (t(x + 1, y) ? 0 : 1), Y + 12 - top, s[0]);
    for (let i = l + 2; i < r - 1; i += 3) {
      b.rect(i, top + 1, 1, Y + 12 - top, s[1]);
      b.rect(i - 1, top + 1, 1, Y + 12 - top, s[2]);
    }
    if (h % 4 === 0) b.rect(l + 3, top + 6, 6, 5, SHEETS[(h >>> 3) % 5][0]); // a patch
    if ((h >>> 2) % 3 === 0) b.rect(l + 1 + ((h >>> 5) % 10), top + 2, 1, 7, '#78321acc'); // rust run
    b.rect(l, top + 3, r - l, 1, '#3a2a20');
    if (!t(x + 1, y) || (x + y) % 2 === 0) {
      const px = t(x + 1, y) ? X + 14 : r - 2;
      b.rect(px, top - 3, 3, Y + 15 - top, dark);
      b.rect(px + 1, top - 2, 1, Y + 13 - top, wood);
    }
  } else {
    b.rect(X + 11, Y, 4, 16, '#1c141655');
    b.rect(X + 4, Y - 4, 9, 20, dark);
    b.rect(X + 5, Y - 3, 7, 18, s[0]);
    for (let j = Y - 1; j < Y + 15; j += 3) b.rect(X + 5, j, 7, 1, s[1]);
    b.rect(X + 5, Y - 3, 1, 18, s[2]);
  }
  if (vine)
    for (let i = 0; i < 5; i++) {
      const u = X + 1 + ((h >>> (i * 3)) % 14), v = Y - 3 + ((h >>> (i * 2 + 1)) % 10);
      b.rect(u, v, 2, 2, i % 2 ? '#4f7a3a' : '#3a5a2d');
      b.rect(u, v + 2, 1, 3, '#3a5a2d');
    }
}
// a small heap of the old world on a rubble cell: sheets, planks, a tyre
function heap(b, x, y, h) {
  const X = x * 16, Y = y * 16;
  if (h % 3) {
    for (let i = 0; i < 3; i++) {
      const u = X + 2 + ((h >>> (i * 4)) % 10), v = Y + 6 + ((h >>> (i * 3 + 2)) % 7);
      b.rect(u + 1, v + 1, 3, 2, '#1c141655');
      b.rect(u, v, 3, 2, i % 2 ? '#8a867b' : '#9a7a5c');
      b.rect(u, v, 1, 1, '#c8bea8');
    }
    return;
  }
  b.oval(X + 9, Y + 12, 8, 3, '#1c141666');
  b.rect(X + 2, Y + 6, 11, 6, dark);
  b.rect(X + 3, Y + 7, 9, 4, SHEETS[(h >>> 4) % 5][0]);
  for (let i = X + 4; i < X + 12; i += 3) b.rect(i, Y + 7, 1, 4, SHEETS[(h >>> 4) % 5][1]);
  b.line(X + 1, Y + 9, X + 13, Y + 4, dark, 2);
  b.line(X + 1, Y + 8, X + 13, Y + 3, '#9c6a40');
  if (h % 2) {
    b.oval(X + 12, Y + 11, 3, 2, dark);
    b.oval(X + 12, Y + 11, 1, 1, '#4a4038');
  }
}
// stones in the grass, without the square of dirt under them
function stones(b, x, y, h) {
  const X = x * 16, Y = y * 16;
  for (let i = 0; i < 3; i++) {
    const u = X + 3 + ((h >>> (i * 4)) % 9), v = Y + 4 + ((h >>> (i * 3 + 5)) % 8), w = 1 + ((h >>> (i + 9)) % 2);
    b.rect(u, v + 1, 2 * w + 1, w + 1, '#1c141655');
    b.rect(u - 1, v, 2 * w + 1, w + 1, i % 2 ? '#6e6658' : '#857a68');
    b.rect(u - 1, v, w + 1, 1, '#a89a82');
  }
}
// an old engine or pump block, its pipes running to the neighbours
function engine(b, tile, x, y, h) {
  const X = x * 16, Y = y * 16;
  b.oval(X + 9, Y + 14, 8, 3, '#1c141677');
  b.rect(X + 1, Y + 1, 14, 13, dark);
  b.rect(X + 2, Y + 2, 12, 11, h % 2 ? '#5d6866' : '#6e5a44');
  b.rect(X + 2, Y + 2, 12, 2, h % 2 ? '#8fa3a3' : '#9c7a54');
  b.oval(X + 8, Y + 8, 3, 3, dark);
  b.oval(X + 8, Y + 8, 2, 2, '#c9a03e');
  b.rect(X + 8, Y + 6, 1, 2, dark);
  b.rect(X + 3, Y + 11, 3, 1, '#a74a2e');
  b.rect(X + 11, Y - 3, 3, 5, dark);
  b.rect(X + 12, Y - 2, 1, 4, '#7a706a');
}
function pipeRun(b, tile, x, y) {
  const X = x * 16, Y = y * 16, t = (u, v) => 'pm'.includes(tile(u, v) || '-');
  const pipe = (px, py, w, hh) => {
    b.rect(px, py + 1, w, hh, '#1c141655');
    b.rect(px, py, w, hh, dark);
    b.rect(px + (w > hh ? 0 : 1), py + (w > hh ? 1 : 0), w - (w > hh ? 0 : 2), hh - (w > hh ? 2 : 0), '#8a5a3a');
    b.rect(px + (w > hh ? 0 : 1), py + (w > hh ? 1 : 0), w > hh ? w : 1, w > hh ? 1 : hh, '#c27a4a');
  };
  const we = t(x - 1, y) || t(x + 1, y), ns = t(x, y - 1) || t(x, y + 1);
  if (we || !ns) pipe(t(x - 1, y) ? X : X + 3, Y + 7, (t(x - 1, y) ? 3 : 0) + (t(x + 1, y) ? 13 : 10), 4);
  if (ns) pipe(X + 6, t(x, y - 1) ? Y : Y + 5, 4, (t(x, y - 1) ? 5 : 0) + (t(x, y + 1) ? 11 : 6));
  b.rect(X + 5, Y + 6, 6, 6, dark);
  b.rect(X + 6, Y + 7, 4, 4, '#60767c');
  b.rect(X + 7, Y + 8, 2, 2, '#c9a03e');
}
// a rot pool without the burnt square around it
function rotPool(b, x, y, h) {
  const X = x * 16 + 8, Y = y * 16 + 8;
  b.oval(X, Y + 1, 7, 4, '#2c2a1c88');
  b.oval(X, Y, 6, 3, '#4a5a20');
  b.oval(X - 1, Y - 1, 3, 1, '#86a232');
  b.rect(X + 2 - (h % 4), Y + 1, 1, 1, '#d2e070');
}
export function paintCamp(ctx, at, seeded, hash, tiles, cols, objects) {
  const b = brush(ctx, seeded(88));
  // Twilight cast and soft, worn edges on the footpaths.
  b.rect(0, 0, ctx.canvas.width, ctx.canvas.height, '#26162630');
  wornEarth(ctx, at, hash);
  const rows = Math.floor(tiles.length / cols),
    tile = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : tiles[y * cols + x]);
  for (let y = 0; y < ctx.canvas.height / 16; y++)
    for (let x = 0; x < ctx.canvas.width / 16; x++) {
      const ch = tiles[y * cols + x],
        r = seeded(hash(x, y)),
        u = x * 16 + 8,
        v = y * 16 + 8;
      if (ch === 'c' && !camp.some((p) => p.x === x && p.y === y)) {
        const wreck = (ctx,b) => {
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
        };
        if (objects) objects.push({...silhouette(x-1,y-1,3,3,y+13/16,
          c=>wreck(c,brush(c,r))),kind:'solid'});
        else wreck(ctx,b);
      } else if (!objects && (ch === 'T' || ch === 't')) {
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
      } else if (x < OLD.cols && y < OLD.rows && FENCE.includes(ch)) {
        scrapFence(b, tile, x, y, hash(x, y) >>> 0);
      } else if (x < OLD.cols && y < OLD.rows && ch === 'r') {
        if (objects) objects.push({...silhouette(x-.25,y-.25,1.5,1.5,y+.9,
          c=>heap(brush(c,r), x, y, hash(x,y) >>> 0)),kind:'low'});
        else heap(b, x, y, hash(x, y) >>> 0);
      } else if (x < OLD.cols && y < OLD.rows && ch === 'o' && !camp.some((p) => p.x === x && p.y === y)) {
        if (objects) objects.push({...silhouette(x-.25,y-.25,1.5,1.5,y+.9,
          c=>stones(brush(c,r), x, y, hash(x,y) >>> 0)),kind:'low'});
        else stones(b, x, y, hash(x, y) >>> 0);
      } else if (x < OLD.cols && y < OLD.rows && ch === 'm' && !camp.some((p) => p.x === x && p.y === y)) {
        if (objects) objects.push({...silhouette(x-.25,y-.25,1.5,1.5,y+.9,
          c=>engine(brush(c,r), tile, x, y, hash(x,y) >>> 0)),kind:'solid'});
        else engine(b, tile, x, y, hash(x, y) >>> 0);
      } else if (x < OLD.cols && y < OLD.rows && ch === 'p') {
        pipeRun(b, tile, x, y);
      } else if (x < OLD.cols && y < OLD.rows && ch === 'R') {
        rotPool(b, x, y, hash(x, y) >>> 0);
      } else if (ch === ';' && x >= 13 && x <= 24 && y >= 12 && y <= 20) {
        for (let j = 0; j < 2; j++) {
          const root = u + Math.floor(r()*3)-1, soil = v+j*7-3;
          b.oval(root+1,soil,6,3,'#201817a8');
          for (let i=-2; i<=2; i++) {
            const tip = soil-3-Math.floor(r()*5)+Math.abs(i);
            b.line(root,soil,root+i*3,tip,'#253622',2);
            b.line(root,soil-1,root+i*3,tip-1,i<0?'#889743':'#586932');
            b.rect(root+i*3-1,tip-2,2,1,'#b4b653');
          }
          if (r()<.32) b.rect(root-2,soil-4,2,2,'#de7435');
        }
      }
    }
  dressCamp(ctx, tiles, cols, brush, seeded, hash, objects);
  // Open repair bay by the workshop. Keep the centre clear for the car token.
  if (cols === 176) {
    ctx.save();
    ctx.translate(49*16,52*16);
    b.rect(0,0,64,52,'#261e1ac9');
    for (let i=0;i<8;i++) {
      b.rect(i*8,0,7,51,i%2 ? '#574f41' : '#50493f');
      b.rect(i*8+1,3,1,39,'#766853');
      b.line(i*8,45,i*8+5,50,gold,3);
    }
    for (const x of [3,57]) {
      b.rect(x,1,4,42,dark);
      b.rect(x+1,2,2,40,rust);
      for (let y=5;y<42;y+=9) b.rect(x+1,y,2,2,light);
    }
    b.rect(-2,-9,68,14,dark);
    for(let i=0;i<16;i++){
      b.rect(i*4,-8,4,10,i%5===0 ? rust : steel);
      b.rect(i*4,-8,1,10,'#b5b59c');
      b.rect(i*4+2,-7,1,9,'#453c35');
    }
    b.rect(17,-4,30,7,dark);
    b.rect(19,-3,26,3,gold);
    b.rect(22,-3,20,1,light);
    ctx.restore();
  }
  forGarlands(tiles, cols, (left,right) => garland(b,left,right));
}

function forGarlands(tiles,cols,paint) {
  const stalls = camp.filter((p) => p.kind === 'stall' && tiles[p.y * cols + p.x] === p.tile);
  for (const [a, bx] of [
    [56, 64],
    [64, 72],
    [60, 69],
  ]) {
    const left = stalls.find((p) => p.x === a),
      right = stalls.find((p) => p.x === bx);
    if (left && right) paint(left,right);
  }
}

// Cache at source resolution so signs and seams stay legible when zooming in.
// The projected size is in cells, using the same transform as the tokens.
export function campLayer(tiles, cols, seeded, hash, objects) {
  const arenaFloor = drawArena(brush, seeded);
  const props = [], masks = [];
  forGarlands(tiles,cols,(a,b) => {
    masks.push(silhouette(a.x,Math.min(a.y,b.y)-4,b.x-a.x+2,Math.abs(a.y-b.y)+7,Infinity,
      ctx => garland(brush(ctx,seeded(88)),a,b)));
  });
  for (const prop of camp) {
    const { x, y, tile, kind, variant } = prop;
    if (!propShown(prop, tiles, cols)) continue;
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
    if (objects && kind!=='line') {
      objects.push({sprite,left:x+.5-56*scale,top:y+13/16-68*scale,w:112*scale,h:80*scale,
        depth:y+13/16,kind:['tower','hulk','stack'].includes(kind)?'structure':kind==='bus'?'solid':'prop'});
      continue;
    }
    props.push({ sprite, left: x + 0.5 - 56 * scale, top: y + 13 / 16 - 68 * scale, scale });
    masks.push({...props.at(-1), w:112*scale, h:80*scale, depth:kind==='line'?Infinity:y+1});
  }
  const layer = (ctx, cell, view) => {
    arenaFloor(ctx, cell);
    for (const { sprite, left, top, scale } of props) {
      // off screen: skip (the camp has a few hundred of these)
      if (view && (left > view.right || top > view.bottom || left + sprite.width * scale < view.left || top + sprite.height * scale < view.top)) continue;
      ctx.drawImage(sprite, left * cell, top * cell, sprite.width * scale * cell, sprite.height * scale * cell);
    }
  };
  layer.masks = masks;
  return layer;
}
