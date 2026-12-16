// Shared by the map preview and authoritative conflict resolution.
export function gap(a, b) {
  return Math.max(
    0,
    a.x - b.x - b.size + 1,
    b.x - a.x - a.size + 1,
    a.y - b.y - b.size + 1,
    b.y - a.y - a.size + 1,
  );
}
export function range(d, scale) {
  return d <= 1 ? 0 : d <= scale ? 1 : d <= Math.max(15, scale) ? 2 : 3;
}
export function modifier(turn, kind, band) {
  return turn.holds ? 2 : kind === 'shoot' ? [-3, 0, -1, -2][band] + (turn.aim || 0) : 0;
}
// drive: at the wheel every manoeuvre spent moving counts as two
export function budget(turn, down, drive = false) {
  const size = (turn.fast ? 4 : 2) * (drive ? 2 : 1),
    free = turn.stride || 0;
  const left = Math.max(0, 2 - (turn.strides || 0));
  return {
    size,
    free,
    normal: free + size * Math.min(left, turn.moves),
    max: free + size * Math.min(left, turn.moves + Number(turn.action && !down)),
  };
}
// Campaign convention: only solid scenery sharing an edge grants cover.
const ratings = {
  '#': 6,
  B: 6,
  n: 7,
  c: 5,
  h: 4,
  U: 4,
  W: 4,
  e: 3,
  g: 3,
  J: 3,
  Q: 3,
  S: 3,
  m: 4,
  K: 5,
  y: 3,
};
const rate = (tiles, cols, a, b) => (a >= 0 && a < cols && b >= 0 ? ratings[tiles[b * cols + a]] || 0 : 0);
export function coverAt(tiles, cols, tok) {
  return Math.max(0, ...coverSides(tiles, cols, tok).map((s) => s[2]));
}
// [dx, dy, rating] for each side of the token that touches solid scenery
export function coverSides(tiles, cols, { x, y, size = 1 }) {
  const best = [0, 0, 0, 0];
  for (let i = 0; i < size; i++) {
    best[0] = Math.max(best[0], rate(tiles, cols, x - 1, y + i));
    best[1] = Math.max(best[1], rate(tiles, cols, x + size, y + i));
    best[2] = Math.max(best[2], rate(tiles, cols, x + i, y - 1));
    best[3] = Math.max(best[3], rate(tiles, cols, x + i, y + size));
  }
  return [[-1, 0], [1, 0], [0, -1], [0, 1]].map((d, i) => [...d, best[i]]).filter((s) => s[2]);
}
// Probability of at least one net success, before push, defense or soak.
// Negative skill sixes cancel successes from attribute and gear.
export function odds(base, skill, gear) {
  const dice = (n) => Math.min(12, Math.max(0, n));
  const pos = dice(base) + dice(gear) + dice(skill),
    neg = dice(-skill);
  let p = [1];
  for (let i = 0; i < pos + neg; i++) {
    const next = Array(p.length + 1).fill(0);
    for (let j = 0; j < p.length; j++) {
      next[j] += (p[j] * (i < pos ? 5 : 1)) / 6;
      next[j + 1] += (p[j] * (i < pos ? 1 : 5)) / 6;
    }
    p = next;
  }
  return p.slice(neg + 1).reduce((a, b) => a + b, 0);
}
