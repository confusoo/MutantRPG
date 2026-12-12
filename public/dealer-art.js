// The Dealer, drawn pixel by pixel for this table (our own character, no
// borrowed sprites): a green Zone mutant with a third eye, a card-dealer's
// eyeshade, a red waistcoat with gold sleeve garters and a crooked grin.
// One letter = one pixel; '.' is see-through.

export const PALETTE = {
  k: '#1a1423', // outline
  g: '#6cc35a', G: '#3c8a4c', h: '#b4ec78', // mutant skin
  V: '#0f6b58', v: '#3fd3a6', // eyeshade band and see-through bill
  e: '#fff6e0', p: '#1a1423', // eyes
  y: '#ffbe3b', Y: '#c27a12', // gold
  t: '#f5ecd2', m: '#5b1a33', // teeth, mouth
  c: '#efe6d0', o: '#ff6a2a', // cigarette, ember
  w: '#f4ecd8', W: '#bdb39c', // shirt
  r: '#e63b3b', R: '#9c1f38', // waistcoat
  b: '#3b7fe0', B: '#1f4aa8', // bow tie
};

const BODY = [
  '................................',
  '................................',
  '...........kkkkkkkkkk...........',
  '.........kkhhhgggggggkk.........',
  '........khhggkkkkggggGGk........',
  '........khggkeypekgggGGk........',
  '........kgggkkkkkggggGGk........',
  '.......kVVVVVVVVVVVVVVVVk.......',
  '.....kvvvvvvvvvvvvvvvvvvvvk.....',
  '......kvvvvvvvvvvvvvvvvvvk......',
  '.....kgkgggggggggggggggkgk......',
  '.....kGkggeeggggggggeeggkGk.....',
  '......kkggpeggggggggpeggkk......',
  '........kggggggGGggggggk........',
  '........kggkttyttttkccccco......',
  '........kgggkmmmmmmkgggk........',
  '.........kgggkkkkkkgggk.........',
  '..........kkGggggggGkk..........',
  '...........kwwkggkwwk...........',
  '.......kkrrkbbBkkBbbkrrkk.......',
  '.....kkrrrrkwbbkkbbwkrrrrkk.....',
  '....krrrrrrRkwwwwwwkRrrrrrrk....',
  '...kyyyrrrRRkwwyywwkRRrrryyyk...',
  '...kwwwrrrRRkwwwwwwkRRrrrwwwk...',
  '..kwwwkrrrRRkwwwwwwkRRrrrkwwwk..',
  '..kwwwkrrrRRkwwyywwkRRrrrkwwwk..',
  '..kWwwkrrrRRkwwwwwwkRRrrrkwwWk..',
  '..kWwwkrrrRRkwwwwwwkRRrrrkwwWk..',
  '..kWwwkrrrRRkwwyywwkRRrrrkwwWk..',
  '..kWwwkrrrRRkwwwwwwkRRrrrkwwWk..',
  '..kWwwkrrrRRkwwwwwwkRRrrrkwwWk..',
  '..kWwwkrrrRRkwwwwwwkRRrrrkwwWk..',
];

// eyes shut, for blinking
const BLINK = BODY.map((row, y) =>
  y === 11 ? row.replace(/ee/g, 'gg') : y === 12 ? row.replace(/pe/g, 'kk') : row);
// a sly look to the side while he waits for you to decide
const GLANCE = BODY.map((row, y) => (y === 12 ? row.replace(/pe/g, 'ep') : row));

export const HAND = [
  '..kkkk..',
  '.kggggk.',
  'kgggggGk',
  'kgggggGk',
  'kgGgGgGk',
  '.kGGGGk.',
  '..kkkk..',
];

export const FRAMES = { idle: BODY, blink: BLINK, glance: GLANCE };

// paint a grid on a canvas at one canvas pixel per sprite pixel
export function paint(canvas, grid) {
  canvas.width = grid[0].length;
  canvas.height = grid.length;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  grid.forEach((row, y) => [...row].forEach((ch, x) => {
    if (PALETTE[ch]) { ctx.fillStyle = PALETTE[ch]; ctx.fillRect(x, y, 1, 1); }
  }));
}

// SVG rects for part of a grid (used by the map token)
export function svgRects(grid, { x0 = 0, y0 = 0, w = grid[0].length, h = grid.length } = {}) {
  let out = '';
  for (let y = y0; y < y0 + h; y++) {
    const row = grid[y] || '';
    for (let x = x0; x < x0 + w; x++) {
      const c = PALETTE[row[x]];
      if (!c) continue;
      let run = 1;
      while (x + run < x0 + w && row[x + run] === row[x]) run++;
      out += `<rect x="${x - x0}" y="${y - y0}" width="${run}" height="1" fill="${c}"/>`;
      x += run - 1;
    }
  }
  return out;
}

// the token: El Tigre's face (art supplied by the group, public/dealer/el-tigre.webp)
export const DEALER_TOKEN_SVG = `<image x="2" y="2" width="96" height="96" href="data:image/webp;base64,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"/>`;
