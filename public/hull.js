// the Saurians' submarine: its squares on the island and inside, shared with
// the painting in public/compendium-anim.js (keep the numbers in step)
export const SUB = { x0: 42, x1: 101, cy: 43 };
// half the hull's width at column x for a hull of half width h: a straight
// body, a round bow to the east, a tapered stern to the west (-1: no hull)
export function subHalf(x, h) {
  if (x < SUB.x0 || x > SUB.x1) return -1;
  if (x > 92) return Math.floor(h * Math.sqrt(Math.max(0, 1 - ((x - 92) / 9.6) ** 2)) + 0.35);
  if (x < 54) return Math.round(2 + ((h - 2) * (x - SUB.x0)) / 12);
  return h;
}
