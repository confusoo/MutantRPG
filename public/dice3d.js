// Mutant dice thrown across the screen: real 3D cubes (CSS transforms) whose
// faces are tiny pixel-art bitmaps drawn here, so they stay crisp at any size.
// Yellow base dice, green skill dice (red when the skill is negative), black
// gear dice. A 6 shows the radiation trefoil, a 1 on base and gear dice shows
// the biohazard mark. The cubes always land on the values the server rolled.
import { sfx, motionReduced } from './sfx.js';

const N = 16; // face bitmap size in pixels
const KIND = {
  base: { body: '#e8b92c', light: '#ffe27a', dark: '#9a7412', ink: '#1d1608', edge: '#3a2c07' },
  skill: { body: '#3e8f3c', light: '#78c768', dark: '#1f5520', ink: '#f2ecd6', edge: '#0e2a0f' },
  neg: { body: '#a3322a', light: '#df6a5a', dark: '#5f1712', ink: '#f6e8d8', edge: '#2c0805' },
  gear: { body: '#26231f', light: '#4c4740', dark: '#0f0e0c', ink: '#e8dcc4', edge: '#000000' },
};

// ---------- pixel art, rasterised from simple geometry ----------
function mask(fn) {
  const m = [];
  for (let y = 0; y < N; y++) {
    const row = [];
    for (let x = 0; x < N; x++) row.push(fn(x + 0.5 - N / 2, y + 0.5 - N / 2));
    m.push(row);
  }
  return m;
}
const ang = (x, y) => (Math.atan2(y, x) * 180) / Math.PI;
const near = (a, b, w) => Math.abs(((a - b + 540) % 360) - 180) <= w;
// radiation trefoil: a hub and three blades, 60 degrees wide, 120 apart
const TREFOIL = mask((x, y) => {
  const r = Math.hypot(x, y),
    a = ang(x, y);
  if (r <= 1.6) return true;
  return r >= 2.6 && r <= 6.6 && [-90, 30, 150].some((c) => near(a, c, 31));
});
// biohazard: three crescents round a ring, with the inner gaps cut out
const BIO = mask((x, y) => {
  const r = Math.hypot(x, y);
  const centres = [-90, 30, 150].map((d) => [Math.cos((d * Math.PI) / 180) * 2.6, Math.sin((d * Math.PI) / 180) * 2.6]);
  let on = false;
  for (const [cx, cy] of centres) {
    const d = Math.hypot(x - cx, y - cy);
    if (d <= 4.4 && d >= 2.1) on = true;
  }
  // the ring that ties them together
  if (r >= 3.1 && r <= 4.1) on = true;
  // cut the openings on the outer ends of each crescent and the hub
  for (const [cx, cy] of centres) {
    const ox = cx * 1.95,
      oy = cy * 1.95;
    if (Math.hypot(x - ox, y - oy) <= 2.2) on = false;
  }
  if (r <= 1.1) on = false;
  if (r > 7.2) on = false;
  return on;
});
const PIPS = {
  1: [[8, 8]],
  2: [[4, 4], [12, 12]],
  3: [[4, 4], [8, 8], [12, 12]],
  4: [[4, 4], [12, 4], [4, 12], [12, 12]],
  5: [[4, 4], [12, 4], [8, 8], [4, 12], [12, 12]],
};

const faces = new Map();
// a data URL for one face of one kind of die (cached)
export function faceUrl(kind, value) {
  const key = kind + value;
  if (faces.has(key)) return faces.get(key);
  const c = KIND[kind] || KIND.base;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d');
  const px = (x, y, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, 1, 1);
  };
  // body with a one-pixel bevel: light top-left, dark bottom-right, rounded corners
  g.fillStyle = c.body;
  g.fillRect(0, 0, N, N);
  for (let i = 1; i < N - 1; i++) {
    px(i, 1, c.light);
    px(1, i, c.light);
    px(i, N - 2, c.dark);
    px(N - 2, i, c.dark);
  }
  g.fillStyle = c.edge;
  g.fillRect(0, 0, N, 1);
  g.fillRect(0, N - 1, N, 1);
  g.fillRect(0, 0, 1, N);
  g.fillRect(N - 1, 0, 1, N);
  g.clearRect(0, 0, 1, 1);
  g.clearRect(N - 1, 0, 1, 1);
  g.clearRect(0, N - 1, 1, 1);
  g.clearRect(N - 1, N - 1, 1, 1);
  const art = value === 6 ? TREFOIL : value === 1 && kind !== 'skill' && kind !== 'neg' ? BIO : null;
  if (art) {
    const ink = value === 6 ? c.ink : kind === 'gear' ? '#d94a3a' : '#7a1a12';
    art.forEach((row, y) =>
      row.forEach((on, x) => {
        if (!on) return;
        px(x, y, ink);
      }),
    );
  } else {
    for (const [x, y] of PIPS[value] || []) {
      g.fillStyle = c.ink;
      g.fillRect(x - 1, y - 1, 2, 2);
      px(x - 1, y - 1, c.dark); // a pixel of shade makes the pip look sunk in
    }
  }
  const url = cv.toDataURL();
  faces.set(key, url);
  return url;
}

// the cube face shown to the viewer for each value, and the turn that brings it forward
const FACE = { 1: 'f', 2: 'bo', 3: 'r', 4: 'l', 5: 't', 6: 'ba' };
const SHOW = { 1: [0, 0], 2: [90, 0], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 6: [0, 180] };
// the other faces get the remaining values, opposite faces summing to 7
const LAYOUT = { f: 1, ba: 6, bo: 2, t: 5, r: 3, l: 4 };

let stage = null,
  timer = null,
  current = null;
function ensureStage() {
  if (stage) return stage;
  stage = document.createElement('div');
  stage.id = 'dice-stage';
  stage.setAttribute('aria-live', 'polite');
  stage.dataset.noi18n = '';
  stage.innerHTML = '<div class="d3-head"></div><div class="d3-table"></div><div class="d3-score"></div>';
  document.body.append(stage);
  // a click (or tap) anywhere on the tray hurries it away
  stage.addEventListener('click', () => hide(true));
  return stage;
}
function hide(now) {
  clearTimeout(timer);
  if (!stage) return;
  stage.classList.remove('show');
  if (now) stage.classList.add('gone');
  current = null;
}

function cube(kind, value, size) {
  const el = document.createElement('div');
  el.className = 'd3';
  el.style.setProperty('--s', size + 'px');
  el.innerHTML =
    '<div class="d3-shadow"></div><div class="d3-fly"><div class="d3-tilt"><div class="d3-cube">' +
    Object.entries(LAYOUT)
      .map(([f, v]) => `<i class="d3-face ${f}" style="background-image:url(${faceUrl(kind, v)})"></i>`)
      .join('') +
    '</div></div></div>';
  el.dataset.kind = kind;
  el.dataset.v = value;
  return el;
}

const spinTo = (v, turns) => {
  const [x, y] = SHOW[v];
  return `rotateX(${x + 360 * turns[0]}deg) rotateY(${y + 360 * turns[1]}deg) rotateZ(${360 * turns[2]}deg)`;
};

// Throw one roll. prev (optional) is the same roll before a push: only the dice
// that changed are thrown again.
export function showDice(roll, { title = '', who = '', color = '', prev = null, quiet = false, score: label = '' } = {}) {
  const st = ensureStage();
  clearTimeout(timer);
  const sets = [
    ['base', roll.base || []],
    [roll.negative ? 'neg' : 'skill', roll.skill || []],
    ['gear', roll.gear || []],
  ];
  const count = sets.reduce((n, [, v]) => n + v.length, 0);
  if (!count) return;
  const small = innerWidth < 640;
  const size = Math.round((small ? 34 : 46) * (count > 12 ? 0.82 : 1));
  const table = st.querySelector('.d3-table');
  table.innerHTML = '';
  st.querySelector('.d3-head').innerHTML = `${who ? `<b style="--c:${color || '#d9b72b'}">${who}</b>` : ''}<span>${title}</span>`;
  const score = st.querySelector('.d3-score');
  score.className = 'd3-score';
  score.textContent = '';
  st.classList.remove('gone');
  st.classList.add('show');
  const reduce = motionReduced();
  const was = prev
    ? { base: prev.base || [], skill: prev.skill || [], gear: prev.gear || [], neg: prev.skill || [] }
    : null;
  let i = 0,
    thrown = 0,
    landAt = 0;
  for (const [kind, vals] of sets) {
    if (!vals.length) continue;
    const group = document.createElement('div');
    group.className = 'd3-group ' + kind;
    table.append(group);
    vals.forEach((v, n) => {
      const el = cube(kind, v, size);
      group.append(el);
      const kept = was && was[kind]?.[n] === v && (v === 6 || (v === 1 && kind !== 'skill' && kind !== 'neg'));
      const delay = reduce || kept ? 0 : i * 55 + Math.random() * 60;
      const dur = reduce || kept ? 0 : 820 + Math.random() * 380;
      landAt = Math.max(landAt, delay + dur);
      const cubeEl = el.querySelector('.d3-cube');
      const end = spinTo(v, [0, 0, 0]);
      cubeEl.style.transform = end;
      if (!(reduce || kept)) {
        thrown++;
        const turns = [2 + ((Math.random() * 2) | 0), 1 + ((Math.random() * 2) | 0), (Math.random() * 2) | 0];
        const start = spinTo(((Math.random() * 6) | 0) + 1, turns.map((t, k) => (k === 2 ? t : -t)));
        cubeEl.animate([{ transform: start }, { transform: end }], {
          duration: dur,
          delay,
          easing: 'cubic-bezier(.2,.75,.25,1)',
          fill: 'backwards',
        });
        // thrown in from below, bouncing twice before settling
        const fx = (Math.random() - 0.5) * 120,
          fy = 180 + Math.random() * 80;
        el.querySelector('.d3-fly').animate(
          [
            { transform: `translate3d(${fx}px, ${fy}px, 0) scale(1.25)`, opacity: 0 },
            { transform: `translate3d(${fx * 0.4}px, -46px, 0) scale(1.12)`, opacity: 1, offset: 0.38 },
            { transform: 'translate3d(0, 0, 0) scale(1)', offset: 0.62 },
            { transform: 'translate3d(0, -14px, 0) scale(1.03)', offset: 0.78 },
            { transform: 'translate3d(0, 0, 0) scale(1)', offset: 0.9 },
            { transform: 'translate3d(0, -3px, 0)', offset: 0.95 },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          { duration: dur, delay, easing: 'ease-out', fill: 'backwards' },
        );
        el.querySelector('.d3-shadow').animate(
          [
            { transform: 'scale(.3)', opacity: 0 },
            { transform: 'scale(.6)', opacity: 0.35, offset: 0.38 },
            { transform: 'scale(1)', opacity: 0.6, offset: 0.62 },
            { transform: 'scale(.85)', opacity: 0.45, offset: 0.78 },
            { transform: 'scale(1)', opacity: 0.6 },
          ],
          { duration: dur, delay, fill: 'backwards' },
        );
      }
      // light the faces that count once that die has landed
      setTimeout(() => {
        if (v === 6) el.classList.add('six');
        else if (v === 1 && kind !== 'skill' && kind !== 'neg') el.classList.add('one');
        else el.classList.add('rest');
      }, delay + dur);
      i++;
    });
  }
  const id = {};
  current = id;
  if (!quiet && thrown) {
    sfx('rattle', thrown, Math.min(landAt, 1100));
    setTimeout(() => current === id && sfx('land', Math.min(thrown, 5)), Math.max(0, landAt - 120));
  }
  const sixes = sets.reduce((n, [, v]) => n + v.filter((x) => x === 6).length, 0);
  const ones = sets.reduce((n, [k, v]) => n + (k === 'skill' || k === 'neg' ? 0 : v.filter((x) => x === 1).length), 0);
  const successes = roll.successes ?? sixes;
  setTimeout(() => {
    if (current !== id) return;
    score.textContent = label || (successes > 0 ? (successes === 1 ? '1 SUCESSO' : successes + ' SUCESSOS') : 'NENHUM SUCESSO');
    score.className = 'd3-score in ' + ((label ? !ones : successes > 0) ? 'good' : 'bad');
    if (!quiet) {
      if (sixes) sfx('six');
      if (ones) setTimeout(() => sfx('bio'), 120);
      setTimeout(() => sfx(successes > 0 ? 'success' : 'fail'), 200);
    }
  }, landAt + 80);
  timer = setTimeout(() => current === id && hide(), landAt + (small ? 2000 : 2400));
  return landAt;
}
export const hideDice = hide;
