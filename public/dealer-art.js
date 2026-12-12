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

// the token: his head and bow tie, framed for a round map token
export const DEALER_TOKEN_SVG = `<svg x="10" y="8" width="80" height="80" viewBox="2 2 28 20" shape-rendering="crispEdges">${svgRects(BODY, { x0: 0, y0: 0, w: 32, h: 22 })}</svg>`;
