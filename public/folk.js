// People who live in a place and go about their day on the map: they walk
// their rounds between a few squares, stop, turn, walk back. Only scenery:
// they are not tokens, nobody can click or fight them. Drawn by animLayer
// (world-anim.js) under the fog, so they show only where the party can see.
//
// FOLK['<env>:<level>'] = [{ id: sprite, path: [[i, j], ...], loop, kid, speed }]
// in squares local to the place's origin (FOLK_AT), so a plan drawn in
// scripts/world/tower.mjs and its residents use the same numbers.
import { frameCanvas } from './walkers.js';

const FOLK_AT = { esp_outra_arca: [84, 46] };

// the Torre do Presidente (scripts/world/tower.mjs): corridors are i/j 9-10
// and 21-22, the lift in the middle
const RING = [[9, 9], [22, 9], [22, 22], [9, 22]];
export const FOLK = {
  'esp_outra_arca:0': [
    { id: 'merchant', path: [[23, 14], [30, 14], [30, 17], [23, 17]], loop: true },
    { id: 'arkmutant', path: [[3, 16], [9, 16], [9, 10], [21, 10], [21, 15], [26, 15]] },
    { id: 'arkmutant', path: [[12, 2], [19, 2]], speed: 1.1 },
    { id: 'medic', path: [[25, 25], [25, 29], [28, 29]] },
    { id: 'novice', kid: true, path: [[12, 28], [19, 28]], speed: 2.6 },
    { id: 'novice', kid: true, path: [[3, 14], [7, 14], [7, 17], [3, 17]], loop: true, speed: 2.4 },
    { id: 'slave', path: [[9, 30], [9, 21], [21, 21], [21, 30]], speed: 1 },
    { id: 'enforcer', path: [[6, 28]] },
    { id: 'arkmutant', path: [[2, 2], [2, 6], [7, 6]] },
  ],
  'esp_outra_arca:1': [
    { id: 'arkmutant', path: RING, loop: true },
    { id: 'novice', kid: true, path: RING.slice().reverse(), loop: true, speed: 2.8 },
    { id: 'novice', kid: true, path: [[10, 21], [10, 10], [21, 10]], speed: 2.4 },
    { id: 'arkmutant', path: [[2, 13], [6, 13]], speed: 1.1 },
    { id: 'novice', kid: true, path: [[25, 26], [29, 26], [29, 29], [25, 29]], loop: true, speed: 2 },
    { id: 'arkmutant', path: [[25, 14], [25, 17]] },
    { id: 'elder', path: [[2, 2]] },
    { id: 'slave', path: [[26, 2], [26, 10], [21, 10]], speed: 0.9 },
  ],
  'esp_outra_arca:2': [
    { id: 'arkmutant', path: RING, loop: true, speed: 1.3 },
    { id: 'stalker', path: [[15, 5], [15, 9], [21, 9], [21, 3], [27, 3]] },
    { id: 'elder', path: [[2, 5], [6, 5]], speed: 0.7 },
    { id: 'novice', kid: true, path: [[10, 22], [21, 22]], speed: 2.6 },
    { id: 'arkmutant', path: [[2, 13], [6, 13]], speed: 1.1 },
    { id: 'novice', kid: true, path: [[3, 25], [6, 25]], speed: 1.5 },
  ],
  'esp_outra_arca:3': [
    { id: 'enforcer', path: RING, loop: true, speed: 1.2 },
    { id: 'stalker', path: [[13, 3], [18, 3]] },
    { id: 'stalker', path: [[29, 16]] },
    { id: 'novice', kid: true, path: [[13, 28]] },
    { id: 'archivist', path: [[2, 3], [6, 3]], speed: 0.8 },
    { id: 'elder', path: [[3, 14], [3, 18]], speed: 0.6 },
  ],
  'esp_outra_arca:4': [
    { id: 'enforcer', path: [[6, 26]] },
    { id: 'enforcer', path: [[20, 20], [30, 20], [30, 30], [20, 30]], loop: true, speed: 1.1 },
    { id: 'slave', path: [[3, 15], [17, 15]], speed: 0.9 },
  ],
};

const DIR = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
const LOOK = ['down', 'left', 'down', 'right'];

// where one of them is at time t (ms): position in squares, facing, step
export function pose(f, t) {
  const pts = f.path;
  if (pts.length < 2) return { x: pts[0][0], y: pts[0][1], dir: LOOK[Math.floor(t / 3500 + f.p) % 4], step: 0 };
  const route = f.loop ? [...pts, pts[0]] : [...pts, ...pts.slice(0, -1).reverse()];
  const speed = (f.speed || 1.4) / 1000, rest = f.kid ? 500 : 1400;
  let total = 0;
  const legs = [];
  for (let k = 1; k < route.length; k++) {
    const [ax, ay] = route[k - 1], [bx, by] = route[k];
    const len = Math.abs(bx - ax) + Math.abs(by - ay);
    legs.push({ ax, ay, bx, by, len, dur: len / speed });
    total += rest + len / speed;
  }
  let u = (t + f.p * 7919) % total;
  for (const g of legs) {
    const dir = DIR(g.bx - g.ax, g.by - g.ay);
    if (u < rest) return { x: g.ax, y: g.ay, dir, step: 0 };
    u -= rest;
    if (u < g.dur) {
      // walk one axis, then the other, like on the grid
      const d = u * speed, hx = Math.abs(g.bx - g.ax);
      const x = d < hx ? g.ax + Math.sign(g.bx - g.ax) * d : g.bx;
      const y = d < hx ? g.ay : g.ay + Math.sign(g.by - g.ay) * (d - hx);
      return { x, y, distance: d, dir: d < hx ? DIR(g.bx - g.ax, 0) : DIR(0, g.by - g.ay), step: 1 + (Math.floor(d * 2.5) % 2) };
    }
    u -= g.dur;
  }
  const last = route.at(-1);
  return { x: last[0], y: last[1], dir: 'down', step: 0 };
}

export function folkRoute(sec) {
  const level = sec?.floors?.[sec.floor]?.level ?? 0;
  const list = FOLK[`${sec?.env}:${level}`], at = FOLK_AT[sec?.env];
  if (!list || !at) return [];
  return list.map((f, n) => ({ ...f, p: n * 1.7 + level, path: f.path.map(([i, j]) => [i + at[0], j + at[1]]) }));
}
export function folkLayer(sec) {
  const folk=folkRoute(sec);
  if(!folk.length)return null;
  const draw = (ctx, g, t, view) => {
    let n = 0;
    for (const f of folk) {
      const { x, y, dir, step } = pose(f, t);
      if (x < view.left - 2 || x > view.right + 2 || y < view.top - 2 || y > view.bottom + 2) continue;
      n++;
      const s = f.kid ? 0.68 : 0.92, cx = (x + 0.5) * g, foot = (y + 0.95) * g;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(cx, foot - g * 0.04, g * 0.26 * s, g * 0.09 * s, 0, 0, Math.PI * 2); ctx.fill();
      const art=frameCanvas(f.id,dir,step), size=g*s;
      if(view.volume) view.volume(ctx,art,cx-size/2,foot-size,size,size,foot,'actor');
      else ctx.drawImage(art,cx-size/2,foot-size,size,size);
    }
    return n;
  };
  return { count: folk.length, draw };
}
