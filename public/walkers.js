// Walking sprites: every person, NPC and creature seen from four sides
// (down = facing the viewer, up = back turned, left, right), each with a
// standing pose and two steps. Built from the hand-pixelled front views in
// sprites.js, so a figure keeps its colours, hat and gear when it turns.
import { letters, ink, clothes } from './sprites.js';

export const DIRS = ['down', 'left', 'right', 'up'];
const N = 32;
const WIDE = ['chief', 'boss', 'enforcer', 'cannibal', 'helldriver'];
const HOOD = ['oracle', 'novice', 'scribe', 'stalker', 'doghandler', 'cultist', 'nomad', 'exile', 'ghoul'];
const PACK = ['gearhead', 'stalker', 'trader', 'nomad'];
const COAT = ['chronicler', 'boss', 'cultist', 'nomad'];
const BEASTS = { rat: 'vup', beast: 'rRo', companion: 'clh', zonedog: 'maf' };
const BUGS = ['rotant', 'wasps'];

const blank = () => Array.from({ length: N }, () => Array(N).fill(''));
const copy = (g) => g.map((r) => r.slice());
const mirror = (g) => g.map((r) => r.slice().reverse());
const flip = (g) => g.slice().reverse().map((r) => r.slice());

function pen(g) {
  const dot = (x, y, c) => {
    if (y >= 0 && y < N && x >= 0 && x < N) g[y][x] = c;
  };
  const rect = (x, y, w, h, c) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) dot(i, j, c);
  };
  const block = (x, y, w, h, c) => {
    rect(x + 1, y, w - 2, h, c);
    rect(x, y + 1, w, h - 2, c);
  };
  const line = (x, y, a, b, c, size = 1) => {
    const n = Math.max(Math.abs(a - x), Math.abs(b - y), 1);
    for (let i = 0; i <= n; i++) rect(Math.round(x + ((a - x) * i) / n), Math.round(y + ((b - y) * i) / n), size, size, c);
  };
  return { dot, rect, block, line };
}

// move the pixels of a box by (dx, dy); what they leave behind turns empty
function shift(g, x0, x1, y0, y1, dx, dy) {
  const moved = [];
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (g[y]?.[x]) moved.push([x + dx, y + dy, g[y][x]]);
      if (g[y]) g[y][x] = '';
    }
  for (const [x, y, c] of moved) if (y >= 0 && y < N && x >= 0 && x < N) g[y][x] = c;
  return g;
}

const isHuman = (id) => Object.hasOwn(clothes, id);
export const walks = (id) => isHuman(id) || Object.hasOwn(BEASTS, id) || BUGS.includes(id) || id === 'automaton' || id === 'killertree';

function skinOf(id) {
  return id === 'ghoul' ? 'a' : id === 'morlock' ? 'g' : ['boss', 'fixer', 'arkmutant'].includes(id) ? 't' : 'p';
}
// the first row where the face shows: everything above it is hat or hair
function faceTop(f, skin) {
  for (let y = 2; y < 13; y++) for (let x = 11; x < 23; x++) if (f[y][x] === skin) return y;
  return 6;
}
// back of the head: hoods, fur, helmets, masks and bald heads keep their colour
const HAIR = { dealer: ['o', 'r'], slave: ['p', 't'], cannibal: ['s', 'g'], helldriver: ['b', 'd'], automaton: ['b', 'g'] };
function hair(id) {
  const [shade, mid] = clothes[id];
  return HAIR[id] || (HOOD.includes(id) ? [shade, mid] : ['d', 'v']);
}

// ---------- people ----------
function humanBack(id) {
  const f = letters(id), g = copy(f);
  const [shade, mid, lit] = clothes[id];
  const w = WIDE.includes(id) ? 2 : 0;
  const [base, light] = hair(id);
  const top = faceTop(f, skinOf(id));
  for (let y = top; y <= 12; y++)
    for (let x = 8; x <= 24; x++) if (g[y][x]) g[y][x] = (x * 3 + y * 5) % 11 === 0 ? light : base;
  for (let y = 14; y <= 21; y++)
    for (let x = 10 - w; x <= 21 + w; x++) {
      if (!g[y][x]) continue;
      g[y][x] = x === 10 - w || x === 21 + w ? shade : x === 16 ? 'd' : x === 12 - w ? lit : mid;
    }
  for (let y = 21; y <= 23; y++) for (let x = 9; x <= 23; x++) if (g[y][x] === 'y') g[y][x] = 'c';
  const p = pen(g);
  if (PACK.includes(id)) {
    p.block(11, 13, 11, 10, 'c');
    p.block(12, 14, 9, 8, 'l');
    p.rect(12, 14, 9, 3, 't');
    p.rect(15, 17, 3, 2, 'y');
    p.rect(13, 20, 7, 1, 'c');
  }
  return mirror(g); // what was in the right hand is now on the left
}

function humanSide(id, step) {
  const f = letters(id), g = blank(), p = pen(g);
  const [shade, mid, lit] = clothes[id];
  const skin = skinOf(id), [base, light] = hair(id);
  const w = WIDE.includes(id) ? 1 : 0;
  const top = faceTop(f, skin);
  const swing = step === 1 ? 2 : step === 2 ? -2 : 0;
  // backpack behind
  if (PACK.includes(id)) {
    p.block(5, 13, 8, 11, 'c');
    p.block(6, 14, 6, 9, 'l');
    p.rect(6, 14, 6, 3, 't');
    p.rect(8, 18, 2, 2, 'y');
  }
  // far arm, swinging the other way
  p.block(13 - swing, 14, 4, 8, shade);
  p.rect(13 - swing, 21, 3, 2, skin === 'p' ? 't' : skin);
  // legs: the far one darker; a step strides them apart
  const leg = (x, foot, c, hi) => {
    p.line(x + 1, 22, foot + 1, 27, c, 3);
    p.rect(foot, 28, 5, 2, 'v');
    p.rect(foot + 1, 28, 3, 1, hi);
  };
  const [far, near] = step === 0 ? [[14, 14], [16, 16]] : step === 1 ? [[14, 10], [16, 19]] : [[16, 19], [14, 10]];
  leg(far[0], far[1], 'd', 'g');
  leg(near[0], near[1], 'b', 'g');
  if (step) p.rect(near[1] + 1, 23, 2, 1, 'g');
  // body
  p.block(11 - w, 13, 11 + 2 * w, 10, shade);
  p.block(12 - w, 14, 8 + 2 * w, 7, mid);
  p.rect(19 + w, 15, 1, 5, lit);
  if (COAT.includes(id)) {
    p.block(11 - w, 18, 11 + 2 * w, 9, shade);
    for (let x = 12; x < 21; x += 4) p.line(x, 21, x - 1, 26, mid);
  }
  p.rect(11 - w, 21, 11 + 2 * w, 2, 'c');
  p.rect(18, 21, 2, 1, 'l');
  // head: the right half of the front view turned forward, hair behind
  for (let y = 0; y <= 14; y++)
    for (let x = 7; x <= 25; x++) {
      const v = f[y][x];
      if (!v) continue;
      if (x >= 16) g[y][x] = v;
      else if (y < top || y >= 13) g[y][x] = v;
      else g[y][x] = (x * 3 + y * 5) % 11 === 0 ? light : base;
    }
  if (g[9][22] === skin || g[10][22] === skin) p.rect(23, 9, 1, 2, skin);
  // near arm
  p.block(15 + swing, 14, 4, 8, shade);
  p.rect(16 + swing, 15, 2, 4, mid);
  p.rect(16 + swing, 15, 1, 1, lit);
  p.rect(15 + swing, 21, 4, 2, skin);
  return g;
}

// facing the viewer or walking away: lift one leg and the opposite arm
function humanStep(g, id, step) {
  if (!step) return g;
  const w = WIDE.includes(id) ? 2 : 0;
  const left = step === 1;
  const [lx0, lx1] = left ? [6, 15] : [16, 26];
  shift(g, lx0, lx1, 24, 31, 0, -2);
  const [ax0, ax1] = left ? [20 + w, 27 + w] : [4 - w, 12 - w];
  shift(g, ax0, ax1, 14, 24, 0, -1);
  return g;
}

// a smaller copy standing on the same ground line (rats are little)
function shrink(g, k) {
  const out = blank();
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const sx = Math.floor(16 + (x - 16) / k), sy = Math.floor(30 - (30 - y) / k);
      if (sy >= 0 && sy < N && sx >= 0 && sx < N) out[y][x] = g[sy][sx];
    }
  return out;
}

// ---------- four-legged ----------
function beastFront(id, step) {
  const [dark, fur, light] = BEASTS[id];
  const rat = id === 'rat', g = blank(), p = pen(g);
  const lift = (n) => (step === n ? 2 : 0);
  p.block(8, 13, 16, 11, dark);
  p.block(10, 14, 12, 8, fur);
  for (const [x, n] of [[10, 1], [18, 2]]) {
    p.rect(x, 21, 4, 8 - lift(n), fur);
    p.rect(x + 1, 21, 1, 6 - lift(n), light);
    p.rect(x - 1, 27 - lift(n), 6, 2, light);
  }
  if (id === 'beast' || id === 'zonedog') {
    for (const side of [-1,1]) {
      const x = side === -1 ? 7 : 22;
      p.block(x,11,4,10,dark);
      for (let j=0;j<3;j++) {
        p.line(x+1,13+j*3,x+1+side*4,9+j*3,'c',2);
        p.dot(x+1+side*4,9+j*3,'w');
        p.line(16+side,17+j*2,16+side*5,16+j*2,dark);
      }
    }
  }
  if (rat) {
    for (const x of [6, 19]) {
      p.block(x, 2, 7, 7, 'u');
      p.block(x + 1, 3, 5, 5, 'p');
    }
  } else {
    p.line(10, 7, 9, 1, dark, 3);
    p.line(21, 7, 22, 1, dark, 3);
    p.rect(10, 3, 1, 3, 'v');
    p.rect(21, 3, 1, 3, 'v');
  }
  p.block(9, 5, 14, 11, fur);
  p.block(10, 5, 12, 4, dark);
  p.rect(12, 9, 2, 2, 'k');
  p.rect(18, 9, 2, 2, 'k');
  p.dot(12, 9, id === 'companion' ? 'w' : 'R');
  p.dot(18, 9, id === 'companion' ? 'w' : 'R');
  p.block(12, 11, 8, 5, light);
  p.rect(14, 11, 4, 2, 'k');
  p.rect(15, 14, 2, 1, dark);
  if (!rat) p.rect(15, 15, 2, 1, 'w');
  if (id === 'companion') {
    p.rect(10, 16, 12, 2, 'R');
    p.rect(15, 17, 2, 2, 'y');
  }
  if (id === 'beast' || id === 'zonedog') {
    for (const side of [-1,1]) {
      p.line(16+side*3,7,16+side*6,3,'s',2);
      p.line(16+side*6,3,16+side*7,1,'w');
      p.line(16+side*2,10,16+side*5,9,'k',2);
      p.dot(16+side*4,10,'n');
      p.line(16+side*3,14,16+side*3,17,'w');
      p.line(16+side*3,15,16+side*2,14,'s');
    }
    p.rect(14,14,4,2,'k');
  }
  return g;
}

function beastBack(id, step) {
  const [dark, fur, light] = BEASTS[id];
  const rat = id === 'rat', g = blank(), p = pen(g);
  const lift = (n) => (step === n ? 2 : 0);
  // tail
  if (rat) p.line(16, 22, 21, 31, 'p', 2);
  else p.line(16, 20, id === 'companion' ? 19 : 16, 29, fur, 3);
  for (const [x, n] of [[9, 2], [19, 1]]) {
    p.rect(x, 20, 4, 9 - lift(n), dark);
    p.rect(x - 1, 27 - lift(n), 6, 2, light);
  }
  p.block(8, 9, 16, 15, dark);
  p.block(9, 10, 14, 12, fur);
  p.rect(15, 10, 2, 12, dark);
  if (id === 'beast' || id === 'zonedog') for (let y = 10; y < 21; y += 3) p.line(16, y, 16, y - 2, light, 2);
  if (rat) for (const x of [7, 19]) p.block(x, 1, 6, 6, 'u');
  else {
    p.line(10, 7, 9, 1, dark, 3);
    p.line(21, 7, 22, 1, dark, 3);
  }
  p.block(10, 2, 12, 9, fur);
  p.rect(12, 3, 8, 3, dark);
  if (id === 'companion') p.rect(10, 9, 12, 2, 'R');
  return g;
}

// the front view of a beast is its side, facing right
function beastSide(id, step) {
  const g = letters(id);
  if (step === 1) {
    shift(g, 0, 13, 24, 31, -2, -1);
    shift(g, 14, 25, 24, 31, 2, 0);
  } else if (step === 2) {
    shift(g, 0, 13, 24, 31, 2, 0);
    shift(g, 14, 25, 24, 31, -1, -1);
  }
  return g;
}

// ---------- insects ----------
function bugTop(id, step) {
  const g = blank(), p = pen(g);
  const wasp = id === 'wasps';
  const k = step === 1 ? 1 : step === 2 ? -1 : 0;
  [[11, 4, 9], [14, 3, 16], [16, 5, 23]].forEach(([s, ex, ey], i) => {
    const kk = i % 2 ? -k : k;
    p.line(14, s, ex, ey + kk, 'v', 2);
    p.line(17, s, 30 - ex, ey - kk, 'v', 2);
  });
  if (wasp)
    for (const x of [2, 19]) {
      p.block(x, 7 + k, 11, 7, 's');
      p.block(x + 1, 8 + k, 9, 5, 'i');
    }
  p.block(10, 1, 12, 12, 'r');
  p.block(11, 2, 10, 8, wasp ? 'y' : 'R');
  if (wasp) for (let y = 3; y < 11; y += 3) p.rect(11, y, 10, 1, 'k');
  p.block(13, 12, 6, 6, 'r');
  p.block(11, 17, 10, 9, 'm');
  p.rect(12, 20, 2, 2, 'n');
  p.rect(18, 20, 2, 2, 'n');
  p.line(13, 25, 11, 29, 's');
  p.line(18, 25, 20, 29, 's');
  p.line(13, 18, 9, 14 + k, 'a');
  p.line(18, 18, 22, 14 - k, 'a');
  return g;
}

function bugSide(id, step) {
  const g = letters(id);
  if (step) shift(g, 0, 31, 23, 31, step === 1 ? 1 : -1, 0);
  return g;
}

// ---------- machines and trees ----------
function automaton(dir, step) {
  const g = letters('automaton'), p = pen(g);
  if (dir === 'up') p.rect(9, 11, 14, 3, 'b');
  if (dir === 'left' || dir === 'right') {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x < 7 || x > 25) && g[y][x]) g[y][x] = '';
    p.rect(9, 11, 8, 3, 'b');
    p.block(13, 13, 6, 11, 'l');
    p.rect(14, 14, 4, 4, 'y');
    p.rect(13, 21, 6, 3, 'b');
  }
  if (step) shift(g, step === 1 ? 4 : 18, step === 1 ? 13 : 28, 24, 31, 0, -2);
  return dir === 'left' ? mirror(g) : g;
}

function tree(step) {
  const g = letters('killertree');
  if (step) shift(g, 0, 31, 24, 31, step === 1 ? 1 : -1, 0);
  return g;
}

// One frame as ink letters. step: 0 standing, 1 and 2 the two steps.
export function frameLetters(id, dir = 'down', step = 0) {
  if (isHuman(id)) {
    if (dir === 'left') return mirror(humanSide(id, step));
    if (dir === 'right') return humanSide(id, step);
    return humanStep(dir === 'up' ? humanBack(id) : letters(id), id, step);
  }
  if (Object.hasOwn(BEASTS, id)) {
    const k = id === 'rat' ? 0.7 : 1;
    if (dir === 'down') return shrink(beastFront(id, step), k);
    if (dir === 'up') return shrink(beastBack(id, step), k);
    const g = beastSide(id, step);
    return dir === 'left' ? mirror(g) : g;
  }
  if (BUGS.includes(id)) {
    if (dir === 'down') return bugTop(id, step);
    if (dir === 'up') return flip(bugTop(id, step));
    const g = bugSide(id, step);
    return dir === 'left' ? mirror(g) : g;
  }
  if (id === 'automaton') return automaton(dir, step);
  if (id === 'killertree') return tree(step);
  return letters(id);
}

const frames = Object.create(null);
export function framePixels(id, dir = 'down', step = 0) {
  const key = `${id}:${dir}:${step}`;
  return (frames[key] ||= ink(frameLetters(id, dir, step)));
}

// Cached canvases for the map (browser only)
const canvases = new Map();
export function frameCanvas(id, dir = 'down', step = 0) {
  const key = `${id}:${dir}:${step}`;
  if (!canvases.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const ctx = c.getContext('2d');
    framePixels(id, dir, step).forEach((row, y) =>
      row.forEach((v, x) => {
        if (v) {
          ctx.fillStyle = v;
          ctx.fillRect(x, y, 1, 1);
        }
      }),
    );
    canvases.set(key, c);
  }
  return canvases.get(key);
}
