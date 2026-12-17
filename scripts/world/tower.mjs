// The Torre do Presidente (A Outra Arca): every storey is drawn on the same
// plan, as the concrete of an Old Age office tower that people now live in.
// Two corridors cross each way, so the floor is cut in nine blocks:
//
//   NW | N | NE      corners 8x8, sides 10 wide, the core 10x10 in the middle
//   ---+---+---      with the lift shaft. Stairs climb round the corners:
//   W  | C | E       ground NW -> 1 NE -> 2 SE -> 3 SW -> 4 (the roof), and
//   ---+---+---      the cellar stairs go down from the ground floor's SW.
//   SW | S | SE
//
// Coordinates here are local to the tower (0..31); tower(m) turns them into
// map squares. Residents partitioned the big offices with planks ('W').
export const TX = 84, TY = 46, SIZE = 32;

export const BLOCKS = {
  NW: [1, 1, 8, 8], N: [11, 1, 10, 8], NE: [23, 1, 8, 8],
  W: [1, 11, 8, 10], C: [11, 11, 10, 10], E: [23, 11, 8, 10],
  SW: [1, 23, 8, 8], S: [11, 23, 10, 8], SE: [23, 23, 8, 8],
};
const WINDOWS = [3, 6, 9, 10, 14, 17, 21, 22, 25, 28];

// draws one storey: o.hall (corridor floor), o.floors { block: tile }, o.open
// (blocks with no walls of their own), o.doors [[block, side, at, width]],
// o.gates [[side, at, width]] (openings in the outer wall)
export function tower(m, o = {}) {
  const hall = o.hall || 'x';
  const X = (i) => TX + i, Y = (j) => TY + j;
  const put = (i, j, c) => m.put(X(i), Y(j), c);
  const get = (i, j) => m.get(X(i), Y(j));
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++)
    put(i, j, i === 0 || j === 0 || i === SIZE - 1 || j === SIZE - 1 ? '#' : hall);
  for (const [name, [bx, by, bw, bh]] of Object.entries(BLOCKS)) {
    const fl = o.floors?.[name] || 'N', open = o.open?.includes(name);
    for (let j = by; j < by + bh; j++) for (let i = bx; i < bx + bw; i++) {
      const wall = !open && ((i === bx && bx > 1) || (i === bx + bw - 1 && bx + bw - 1 < SIZE - 2) || (j === by && by > 1) || (j === by + bh - 1 && by + bh - 1 < SIZE - 2));
      put(i, j, wall ? '#' : fl);
    }
  }
  // doors: [block, side, offset along that side, width]
  for (const [name, side, at, w = 2] of o.doors || []) {
    const [bx, by, bw, bh] = BLOCKS[name];
    for (let k = 0; k < w; k++) {
      if (side === 'n') put(bx + at + k, by, hall);
      if (side === 's') put(bx + at + k, by + bh - 1, hall);
      if (side === 'w') put(bx, by + at + k, hall);
      if (side === 'e') put(bx + bw - 1, by + at + k, hall);
    }
  }
  for (const [side, at, w = 2] of o.gates || []) for (let k = 0; k < w; k++) {
    if (side === 'w') put(0, at + k, hall);
    if (side === 'e') put(SIZE - 1, at + k, hall);
  }
  // windows all round, where the outer wall is still standing
  for (const a of WINDOWS) for (const [i, j] of [[a, 0], [a, SIZE - 1], [0, a], [SIZE - 1, a]]) {
    if (get(i, j) !== '#') continue;
    const inside = get(i === 0 ? 1 : i === SIZE - 1 ? SIZE - 2 : i, j === 0 ? 1 : j === SIZE - 1 ? SIZE - 2 : j);
    if (inside === '#' || inside === 'W') continue;
    put(i, j, 'Q');
    m.prop('window', X(i), Y(j), 1, 1, (i + j) % 10);
  }
  // the lift shaft in the core, a hole with the cables in it
  for (const [i, j] of [[15, 15], [16, 15], [15, 16], [16, 16]]) put(i, j, 'O');

  // drawing in local squares
  const wall = (i0, j0, i1, j1, ch = 'W', gaps = []) => {
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!gaps.some(([gi, gj]) => gi === i && gj === j)) put(i, j, ch);
  };
  const paint = (i0, j0, i1, j1, ch) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) put(i, j, ch); };
  const P = (type, i, j, v) => m.prop(type, X(i), Y(j), undefined, undefined, v);
  const look = (type, i, j, t, d, act, v) => m.spot(type, X(i), Y(j), { look: { t, d }, act, v });
  const label = (i, j, text) => m.label(X(i), Y(j), text);
  // the same thing along a row or a column, every `step` squares
  const row = (type, i0, i1, j, step = 1, v) => { for (let i = i0; i <= i1; i += step) P(type, i, j, v); };
  const col = (type, i, j0, j1, step = 1, v) => { for (let j = j0; j <= j1; j += step) P(type, i, j, v); };
  return { X, Y, put, get, wall, paint, P, look, label, row, col };
}

// a flat for one family: a bed per grown-up, mats for the children, a table,
// a stove, their photo on the wall. (i, j) is the inside top-left corner,
// door the square just inside its door, kept clear with its neighbours.
export function flat(t, i, j, w, h, { beds = 2, mats = 2, v = 0, door } = {}) {
  const used = new Set();
  const ok = (x, y) => x >= i && x < i + w && y >= j && y < j + h && !used.has(x + ',' + y) && !(door && Math.abs(x - door[0]) <= 1 && Math.abs(y - door[1]) <= 1);
  const put = (type, cands, n = 1) => {
    for (const [x, y] of cands) {
      if (n <= 0) break;
      if (!ok(x, y)) continue;
      t.P(type, x, y, v + n);
      used.add(x + ',' + y);
      n--;
    }
  };
  const top = [], bottom = [];
  for (let k = 0; k < w; k++) { top.push([i + k, j]); bottom.push([i + w - 1 - k, j + h - 1]); }
  const mid = j + Math.floor((h - 1) / 2);
  put('bed', top.filter((_, k) => k % 2 === 0).concat(top), beds);
  put('bedroll', bottom.filter((_, k) => k % 2 === 0).concat(bottom), mats);
  if (h >= 4) {
    put('table', [[i + w - 1, mid], [i + w - 1, mid + 1]]);
    put('chair', [[i + w - 2, mid], [i + w - 2, mid + 1]]);
    put(['stove', 'cabinet', 'stove', 'cabinet'][v % 4], [[i, mid], [i, mid + 1]]);
  }
  put(['rug', 'teddy', 'lamp', 'rug'][v % 4], [[i + Math.floor(w / 2), mid + 1], [i + Math.floor(w / 2), mid]]);
  put(['cup', 'plate', 'kettle', 'pan'][v % 4], [[i + 1, mid + 1], [i + 1, mid - 1]]);
  t.P(['photo', 'poster', 'clock', 'photo'][v % 4], i + Math.floor(w / 2), j - 1, v); // hangs on the wall
}
