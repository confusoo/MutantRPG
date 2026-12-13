// The find reveal: a radioactive waste barrel that rattles until tapped, then a
// horizontal reel of Zone finds that spins and slows down onto what you found.
import { ARTIFACTS, SCRAP } from '/shared/items.js';
import { itemIconSvg } from './item-icons.js';

export const BARREL_SVG = `<svg viewBox="0 0 160 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <ellipse cx="80" cy="182" rx="62" ry="7" fill="#000" opacity=".45"/>
  <g class="b-body">
    <path d="M26 40 Q22 110 26 170 Q80 184 134 170 Q138 110 134 40 Z" fill="#c9a227" stroke="#1b1612" stroke-width="4" stroke-linejoin="round"/>
    <path d="M30 44 Q27 110 30 166" stroke="#f0d060" stroke-width="5" fill="none" opacity=".55"/>
    <path d="M118 46 Q122 110 118 166" stroke="#7a5a10" stroke-width="7" fill="none" opacity=".5"/>
    <path d="M25 78 Q80 90 135 78 M24 132 Q80 144 136 132" stroke="#1b1612" stroke-width="4" fill="none"/>
    <path d="M25 74 Q80 86 135 74 M24 128 Q80 140 136 128" stroke="#e8c84a" stroke-width="2" fill="none" opacity=".7"/>
    <circle cx="80" cy="106" r="22" fill="#1b1612"/>
    <circle cx="80" cy="106" r="4.5" fill="#c9a227"/>
    <g fill="#c9a227"><path d="M80 106 L71 90 A18 18 0 0 1 89 90 Z"/><path d="M80 106 L98 106 A18 18 0 0 1 89 121.6 Z"/><path d="M80 106 L71 121.6 A18 18 0 0 1 62 106 Z"/></g>
    <circle cx="80" cy="106" r="7" fill="#1b1612"/><circle cx="80" cy="106" r="4" fill="#c9a227"/>
    <path d="M40 150 l8 4 m50 -2 l10 -6 m-70 -90 l6 6 m70 -4 l-6 8" stroke="#7a3a12" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    <circle cx="48" cy="60" r="5" fill="#8a4a18" opacity=".6"/><circle cx="112" cy="150" r="6" fill="#8a4a18" opacity=".55"/>
  </g>
  <g class="b-ooze" fill="#7fe04a" stroke="#1b1612" stroke-width="3">
    <path d="M30 42 Q34 60 38 46 Q42 70 48 46 Q56 56 60 44 L30 40 Z"/>
    <path d="M100 44 Q104 64 110 46 Q114 58 120 44 Z"/>
  </g>
  <g class="b-lid">
    <ellipse cx="80" cy="40" rx="55" ry="12" fill="#a8861c" stroke="#1b1612" stroke-width="4"/>
    <ellipse cx="80" cy="38" rx="44" ry="8" fill="#c9a227" stroke="#7a5a10" stroke-width="2"/>
    <rect x="96" y="30" width="12" height="7" rx="2" fill="#5a4410" stroke="#1b1612" stroke-width="2"/>
  </g>
  <g class="b-glow"><ellipse cx="80" cy="38" rx="44" ry="8" fill="#9dff5a"/></g>
</svg>`;

const CELL = 112; // px, cell width plus gap
const WIN = 50; // index of the cell the reel stops on
const COUNT = 58;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// a short click for every cell that passes the marker
let actx = null;
function tick(vol = 0.06) {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'square'; o.frequency.value = 1800 + Math.random() * 300;
    g.gain.setValueAtTime(vol, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.035);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.04);
  } catch { /* no sound */ }
}

// Fill the reel and spin it so it lands on `item`. Calls done() when it stops.
export function spinReel(reel, item, { src, label }, done) {
  const fillers = [...SCRAP.map((x) => ({ ...x, src: 'scrap' })), ...SCRAP.map((x) => ({ ...x, src: 'scrap' })), ...ARTIFACTS.map((x) => ({ ...x, src: 'artifact', understood: true }))];
  const cells = Array.from({ length: COUNT }, (_, i) => (i === WIN ? { ...item, src, win: true } : pick(fillers)));
  // a near miss just before the winner makes the stop more exciting
  cells[WIN + 1] = { ...pick(ARTIFACTS), src: 'artifact', understood: true };
  runReel(reel, cells.map((c) => `<div class="reel-cell ${c.src === 'artifact' ? 'r-art' : 'r-scrap'}${c.win ? ' win' : ''}">${itemIconSvg(c, 84)}<small>${c.win ? label : ''}</small></div>`), done);
}

// Spin any reel: `cellHtml(name, isWinner)` draws one cell. The winner is fixed
// before the spin (it comes from the server); the reel only shows it.
export function spinReelOf(reel, winner, fillers, cellHtml, done) {
  const others = fillers.filter((x) => x !== winner);
  const cells = Array.from({ length: COUNT }, (_, i) => (i === WIN ? winner : pick(others.length ? others : fillers)));
  runReel(reel, cells.map((c, i) => cellHtml(c, i === WIN)), done);
}

function runReel(reel, html, done) {
  const track = reel.querySelector('.reel-track');
  track.innerHTML = html.join('');
  track.style.transition = 'none';
  track.style.transform = 'translateX(0px)';
  reel.classList.remove('hidden', 'stopped');
  const cell = track.children[1] ? track.children[1].offsetLeft - track.children[0].offsetLeft : CELL;
  const center = reel.clientWidth / 2;
  const jitter = (Math.random() - 0.5) * (cell * 0.6);
  const target = -(WIN * cell + cell / 2 - center + jitter);
  void track.offsetWidth;
  const ms = 7100;
  track.style.transition = `transform ${ms}ms cubic-bezier(0.06, 0.72, 0.12, 1)`;
  track.style.transform = `translateX(${target}px)`;
  // clicks as cells pass the marker
  let last = 0, alive = true;
  const watch = () => {
    if (!alive) return;
    const x = new DOMMatrixReadOnly(getComputedStyle(track).transform).m41;
    const n = Math.floor((center - x) / cell);
    if (n !== last) { last = n; tick(); }
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
  setTimeout(() => {
    alive = false;
    reel.classList.add('stopped');
    tick(0.12);
    done();
  }, ms + 80);
}
