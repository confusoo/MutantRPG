import { seed, timber, iron, zinc, glass, oak, soot, rust, brass, pine, moss } from './models.js';

// Face origin sits just inside the wall. Positive local Z always points out.
export function facade(draw, env, x, y, dx, dz, lower, levels, door, low) {
  const box = (...args) => draw('box', ...args);
  const r = seed(x + dx, y + dz, 17);
  const ruined = env?.startsWith('ruinas_');
  const industrial = env === 'fabricas' || env === 'esp_helldrivers';
  if (!lower) {
    if (door) {
      box(timber, 0, 0.048, 0.161, 0.857, 0.086, 0.346);
      for (const i of [-1, 1]) {
        box(iron, i * 0.406, 1.204, 0.19, 0.041, 0.37, 0.045, -0.84);
        box(zinc, i * 0.414, 0.112, 0.077, 0.116, 0.216, 0.122);
      }
      draw('glow', 0xffbe61, 0.351, 1.15, 0.119, 0.082, 0.134, 0.061);
    } else {
      box(industrial ? iron : timber, 0, 0.115, 0.074, 1, 0.202, 0.089);
      if (r < 0.18 && !low) {
        for (let i = 0; i < 4; i++) box(iron, 0, 0.532 + i * 0.081, 0.081, 0.423, 0.047, 0.05, 0.33);
      } else if (ruined && r > 0.59) {
        for (const i of [-1, 1])
          box(i > 0 ? oak : timber, 0, 0.867, 0.141 + i * 0.021, 0.871, 0.124, 0.038, 0, 0, i * 0.374);
      } else if (!low && r > 0.84) {
        draw('round', zinc, -0.347, 0.78, 0.139, 0.068, 1.536, 0.069);
        for (const h of [0.31, 1.26]) draw('round', iron, -0.347, h, 0.139, 0.101, 0.058, 0.103);
      }
    }
  }
  for (let f = Math.max(1, lower); f < Math.min(levels, 6); f++) {
    const h = 1.56 + (f - 1) * 1.31;
    const age = seed(x + dx, y + dz, f);
    box(iron, 0, h, 0.067, 1, 0.098, 0.142);
    if (ruined && age < 0.21) {
      box(soot, 0, h + 0.624, 0.068, 0.66, 0.733, 0.03);
      box(rust, 0.037, h + 0.526, 0.103, 0.779, 0.106, 0.071, 0, 0, 0.417);
      continue;
    }
    const width = industrial ? 0.823 : 0.592;
    box(glass, 0, h + 0.674, 0.069, width, 0.612, 0.045);
    box(zinc, 0, h + 0.352, 0.106, width + 0.107, 0.071, 0.168);
    if (low) continue;
    box(iron, 0, h + 0.674, 0.106, 0.038, 0.637, 0.032);
    box(iron, 0, h + 0.736, 0.106, width, 0.037, 0.036);
    if (age > 0.81) {
      box(rust, 0, h + 0.971, 0.21, width + 0.104, 0.051, 0.372, 0.239);
      for (const i of [-1, 1]) box(iron, i * width * 0.46, h + 0.848, 0.176, 0.041, 0.292, 0.04, -0.714);
    }
  }
}

export function verge(draw, t, r, env) {
  const wet = t === 'j' || env === 'pantano' || env === 'esp_delta';
  if (wet && t === 'j') {
    for (let i = -1; i <= 1; i++) {
      const h = 0.376 + r * 0.327 + i * 0.07;
      draw('cone', pine, i * 0.128, h / 2, i * 0.12, 0.063, h, 0.057, 0, 0, -i * 0.209);
      draw('round', timber, i * 0.183, h, i * 0.12, 0.046, 0.138, 0.047, 0, 0, -i * 0.209);
    }
  } else if (t === '"' || t === ';' || t === ',') {
    for (let i = -1; i <= 1; i++)
      draw(
        'cone',
        t === ',' ? oak : i ? pine : moss,
        i * 0.066,
        0.097,
        i * 0.047,
        0.076,
        0.241 + r * 0.056,
        0.054,
        0.143 * i,
        0,
        -i * 0.539,
      );
    if (r > 0.974) draw('stone', wet ? 0xc3788a : brass, 0, 0.247, 0, 0.092, 0.072, 0.089);
  } else if (t === 'r' || t === 'a') {
    draw('box', rust, 0, 0.054, 0, 0.274, 0.087, 0.123, 0, r, 0.176);
    draw('stone', iron, 0.132, 0.066, -0.124, 0.253, 0.173, 0.206);
  } else {
    draw('stone', env === 'deserto' ? 0xc5884c : oak, r - 0.67, 0.03, 0, 0.186, 0.113, 0.134);
  }
}
