// Drawing for the GM's scene tools: events on the map (roots, fire, clouds…),
// effect badges over tokens, the weather over the whole map, the whispers a
// player with "Ouvindo vozes" sees, and the jolt of a quake.
import { EVENTS } from './scene-data.js';
import { Painter, R, gridCanvas } from './monster-art.js';
import { iconCanvas } from './scene-icons.js';

// Everything here is drawn as pixel art at 32 art pixels per square, like the
// sprites: painted on small canvases and drawn without smoothing.
const PX = 32;
const FIRE = ['#3a0e08', '#b8231f', '#ff6a1a', '#ffb030', '#fff0a0'];

// a steady pseudo-random number per seed and index
function rnd(seed, i) {
  let h = 2166136261;
  for (const c of seed + ':' + i) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}
const ease = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

function flame(p, x, y, h, seed) {
  // a tongue of fire from (x, y) upwards, h art pixels tall
  p.blob(x, y - 3, 5, 4, FIRE, { light: [0, 0.7] });
  p.blob(x + (rnd(seed, 1) - 0.5) * 2, y - h * 0.45, 3.6, h * 0.28, FIRE, { light: [0, 0.7] });
  p.blob(x + (rnd(seed, 2) - 0.5) * 3, y - h * 0.8, 1.8, h * 0.16, FIRE, { light: [0, 0.6] });
}
function rootsArt(p, ev, grow, sway) {
  const W = ev.w * PX, H = ev.h * PX;
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2) if (rnd(ev.id, x * 977 + y) < 0.34) p.rect(x, y, 2, 2, '#2e1c1466');
  const n = Math.max(3, Math.round(ev.w * ev.h * 2.2));
  for (let i = 0; i < n; i++) {
    const sx = rnd(ev.id, i) * W, sy = rnd(ev.id, i + 99) * H;
    const a = rnd(ev.id, i + 3) * Math.PI * 2, len = PX * (0.5 + rnd(ev.id, i + 7) * 0.6) * grow;
    if (len < 3) continue;
    const bend = (i % 2 ? 1 : -1) * (0.7 + sway * 0.12);
    const mx = sx + Math.cos(a + bend) * len * 0.55, my = sy + Math.sin(a + bend) * len * 0.55;
    const ex = sx + Math.cos(a + sway * 0.1) * len, ey = sy + Math.sin(a + sway * 0.1) * len;
    p.tube([[sx, sy], [mx, my], [ex, ey]], 2.6, 0.9, i % 3 ? p.ramps.bark : p.ramps.rot);
    if (grow > 0.9) p.blob(ex, ey, 1.6, 2.2, p.ramps.rot, { rim: false });
  }
}
function cloudArt(p, ev, frame, light, dark) {
  const W = ev.w * PX, H = ev.h * PX;
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2) {
      const nx = (x - W / 2) / (W / 2), ny = (y - H / 2) / (H / 2);
      const edge = 1 - Math.min(1, nx * nx + ny * ny);
      if (edge <= 0) continue;
      const v = rnd(ev.id, ((x + frame * 2) >> 3) * 131 + (y >> 3)) * 0.6 + rnd(ev.id, ((x + frame) >> 2) * 71 + (y >> 2)) * 0.4;
      const k = v * 0.7 + edge * 0.6;
      if (k > 0.78) p.rect(x, y, 2, 2, light);
      else if (k > 0.55) p.rect(x, y, 2, 2, dark);
    }
}
function mudArt(p, ev, frame) {
  const W = ev.w * PX, H = ev.h * PX;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const r = rnd(ev.id, (x >> 2) * 313 + (y >> 2));
      p.dot(x, y, (x + y) % 2 && r < 0.4 ? '#3a2410dd' : r > 0.85 ? '#6a4a2add' : '#4e341cdd');
    }
  for (let i = 0; i < ev.w * ev.h; i++) {
    const cx = rnd(ev.id, i + 5) * W, cy = rnd(ev.id, i + 9) * H, r = ((frame + i * 3) % 6) * 1.5;
    if (r < 1) { p.rect(cx, cy, 2, 2, '#8a6a42'); continue; }
    for (let a = 0; a < 16; a++) p.dot(cx + Math.cos(a / 2.55) * r * 1.5, cy + Math.sin(a / 2.55) * r * 0.7, '#7a5a32');
  }
}
function rubbleArt(p, ev) {
  const W = ev.w * PX, H = ev.h * PX;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if ((x + y) % 4 === 0) p.rect(x, y, 2, 2, '#2a231b66');
  const n = ev.w * ev.h * 7;
  for (let i = 0; i < n; i++) {
    const x = rnd(ev.id, i) * W, y = rnd(ev.id, i + 50) * H, r = 2.5 + rnd(ev.id, i + 20) * 4;
    if (i % 7 === 3) p.tube([[x - 6, y + 2], [x + 6, y - 2]], 1.6, 1.6, p.ramps.bark);
    else if (i % 5 === 1) {
      p.rect(x - 4, y - 2, 8, 5, p.ramps.rust[0]);
      p.rect(x - 3, y - 1, 6, 3, p.ramps.rust[2]);
      p.rect(x - 3, y - 1, 6, 1, p.ramps.rust[3]);
    } else p.blob(x, y, r, r * 0.8, p.ramps.grey);
  }
}
function darkArt(p, ev) {
  const W = ev.w * PX, H = ev.h * PX;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
      if (edge > 3 || (x + y) % (edge > 1 ? 2 : 3) === 0) p.dot(x, y, '#04040af0');
    }
}
function fireArt(p, ev, frame) {
  const W = ev.w * PX, H = ev.h * PX;
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2) {
      const r = rnd(ev.id, (x >> 1) * 41 + (y >> 1));
      if (r < 0.3) p.rect(x, y, 2, 2, '#1a0c06aa');
      else if (r > 0.93) p.rect(x, y, 2, 2, (frame + x) % 3 ? '#ff6a1a' : '#ffb030');
    }
  let i = 0;
  for (let cy = 0; cy < ev.h; cy++)
    for (let cx = 0; cx < ev.w; cx++, i++)
      for (let j = 0; j < 3; j++) {
        const h = 14 + rnd(ev.id, i * 3 + j + frame * 17) * 12;
        flame(p, cx * PX + 6 + j * 10 + (rnd(ev.id, i + j) - 0.5) * 4, cy * PX + 28 - ((i + j) % 2) * 6, h, ev.id + frame + j);
      }
  // sparks
  for (let k = 0; k < ev.w * ev.h * 3; k++) {
    const x = rnd(ev.id, k + 300) * W, y = H - ((frame * 3 + k * 7) % H);
    p.dot(x, y, k % 2 ? '#ffd061' : '#ff8a3d');
  }
}

// the Compêndio da Zona I events: a fishing net, the tide coming in
function netArt(p, ev, frame) {
  const W = ev.w * PX, H = ev.h * PX, sway = frame % 2;
  for (let y = 2; y < H - 2; y++)
    for (let x = 2; x < W - 2; x++) {
      const a = (x + y + sway) % 7 === 0, b = (x - y + 70 + sway) % 7 === 0;
      if (a || b) p.dot(x, y, a && b ? '#5e4024' : '#c8b078');
    }
  for (let x = 2; x < W - 2; x += 9) { p.rect(x, 1, 3, 3, '#e8d8a0'); p.rect(x, H - 4, 3, 3, '#e8d8a0'); } // floats and sinkers
}
function tideArt(p, ev, frame) {
  const W = ev.w * PX, H = ev.h * PX;
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2) {
      const nx = (x - W / 2) / (W / 2), ny = (y - H / 2) / (H / 2);
      if (nx * nx + ny * ny > 1) continue;
      const wave = Math.sin((x + frame * 3) / 5 + Math.sin(y / 7) * 2) > 0.75;
      p.rect(x, y, 2, 2, wave ? '#b2ffffaa' : (x + y) % 4 ? '#267479aa' : '#41a0a0aa');
    }
}
function pollenArt(p, ev, frame) {
  cloudArt(p, ev, frame, '#f0e08a77', '#c8b04a55');
  const W = ev.w * PX, H = ev.h * PX;
  for (let k = 0; k < ev.w * ev.h * 6; k++) {
    const x = (rnd(ev.id, k) * W + frame * (k % 3)) % W, y = (rnd(ev.id, k + 99) * H + frame * 2) % H;
    p.dot(x, y, k % 2 ? '#fff0a0' : '#d8e060');
  }
}

const artCache = new Map();
function eventCanvas(ev, frame, grow) {
  const animated = ['fogo', 'nuvem', 'gas', 'lama', 'raizes', 'rede', 'vapor', 'polen', 'mare'].includes(ev.kind);
  const g = Math.round(grow * 4) / 4;
  const f = ev.kind === 'raizes' ? frame % 2 : animated ? frame % 8 : 0;
  const key = `${ev.id}:${ev.w}:${ev.h}:${f}:${g}`;
  if (artCache.has(key)) return artCache.get(key);
  const p = new Painter(ev.w * PX, ev.h * PX);
  p.ramps = R;
  if (ev.kind === 'raizes') rootsArt(p, ev, g, f ? 1 : -1);
  else if (ev.kind === 'fogo') fireArt(p, ev, f);
  else if (ev.kind === 'nuvem') cloudArt(p, ev, f, '#c8e07099', '#8fae4a77');
  else if (ev.kind === 'gas') cloudArt(p, ev, f, '#d8ffb088', '#71d6a066');
  else if (ev.kind === 'lama') mudArt(p, ev, f);
  else if (ev.kind === 'escombros') rubbleArt(p, ev);
  else if (ev.kind === 'sombra') darkArt(p, ev);
  else if (ev.kind === 'rede') netArt(p, ev, f);
  else if (ev.kind === 'vapor') cloudArt(p, ev, f, '#c0ff8a88', '#6ad04a66');
  else if (ev.kind === 'polen') pollenArt(p, ev, f);
  else if (ev.kind === 'mare') tideArt(p, ev, f);
  if (['raizes', 'escombros'].includes(ev.kind)) p.outline();
  const c = gridCanvas(p.g);
  if (artCache.size > 400) artCache.clear();
  artCache.set(key, c);
  return c;
}

// the Compêndio events make a sound once, when they appear
const EVENT_SOUND = { rede: 'net', mare: 'tide', polen: 'pollen', vapor: 'steam' }, heard = new Set();
export function drawEvents(ctx, g, events, now, isGM) {
  const frame = Math.floor(now / 140);
  for (const ev of events) {
    const base = EVENTS[ev.kind];
    if (!base) continue;
    if (EVENT_SOUND[ev.kind] && !heard.has(ev.id)) {
      heard.add(ev.id);
      if (Date.now() - (ev.at || 0) < 5000) import('./sfx.js').then((m) => m.sfx(EVENT_SOUND[ev.kind])).catch(() => {});
    }
    const grow = ease((Date.now() - (ev.at || 0)) / 1400);
    const X = ev.x * g, Y = ev.y * g, W = ev.w * g, H = ev.h * g;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (ev.hidden) ctx.globalAlpha = 0.45;
    ctx.drawImage(eventCanvas(ev, frame, grow), X, Y, W, H);
    if (isGM) {
      // a pixel frame: solid when everyone sees it, dotted when it is a hidden trap
      const u = g / PX;
      ctx.globalAlpha = 1;
      ctx.fillStyle = ev.hidden ? '#e8dcc4' : base.color;
      for (let i = 0; i < ev.w * PX; i += ev.hidden ? 4 : 1) {
        ctx.fillRect(X + i * u, Y, u, u);
        ctx.fillRect(X + i * u, Y + H - u, u, u);
      }
      for (let j = 0; j < ev.h * PX; j += ev.hidden ? 4 : 1) {
        ctx.fillRect(X, Y + j * u, u, u);
        ctx.fillRect(X + W - u, Y + j * u, u, u);
      }
      if (ev.hidden) ctx.drawImage(iconCanvas('lock'), X + 2 * u, Y + 2 * u, 12 * u, 12 * u);
    }
    ctx.restore();
  }
}

// small pixel overlays on a token, by effect
const overCache = new Map();
function tokenOverlay(key, size, frame) {
  const k = `${key}:${size}:${frame}`;
  if (overCache.has(k)) return overCache.get(k);
  const n = size * PX, p = new Painter(n, n);
  p.ramps = R;
  if (key === 'preso') {
    // roots wrapped around the feet
    for (let i = 0; i < 5; i++) {
      const x0 = n * (0.12 + i * 0.19), lift = n * (0.18 + (i % 2) * 0.08) + (frame && i % 2 ? 1 : 0);
      p.tube([[x0, n - 2], [x0 + (i % 2 ? 4 : -4), n - lift * 0.6], [x0 + (i % 2 ? -2 : 2), n - lift]], 2.2, 0.9, i % 2 ? R.bark : R.rot);
    }
    p.outline();
  } else if (key === 'chamas') {
    for (let j = 0; j < 3; j++) flame(p, n * (0.3 + j * 0.2), n * 0.75 - (j % 2) * 4, n * (0.35 + rnd(key, j + frame * 3) * 0.2), key + j + frame);
  } else if (key === 'vozes') {
    // purple sound waves at the head
    for (let r = 0; r < 3; r++) {
      const rr = 4 + r * 3 + (frame % 2);
      for (let a = -0.9; a <= 0.9; a += 0.12) {
        p.dot(n / 2 - 9 - Math.cos(a) * rr, n * 0.18 + Math.sin(a) * rr, '#b48ad8');
        p.dot(n / 2 + 9 + Math.cos(a) * rr, n * 0.18 + Math.sin(a) * rr, '#b48ad8');
      }
    }
  } else if (key === 'veneno' || key === 'podre') {
    for (let i = 0; i < 6; i++) {
      const y = n - ((frame * 3 + i * 9) % n);
      p.rect(n * (0.2 + rnd(key, i) * 0.6), y, 2, 2, key === 'veneno' ? '#97ee61' : '#c8e070');
    }
  } else if (key === 'sangrando') {
    for (let i = 0; i < 3; i++) p.rect(n * (0.35 + i * 0.15), n * 0.5 + ((frame + i * 2) % 6) * 2, 2, 3, '#d24a4a');
  }
  const c = gridCanvas(p.g);
  if (overCache.size > 300) overCache.clear();
  overCache.set(k, c);
  return c;
}

// effect badges over a token, plus roots or flames on the token itself
export function drawEffects(ctx, g, z, order, now) {
  const frame = Math.floor(now / 160) % 4;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (const { t, p } of order) {
    if (!t.effects?.length) continue;
    const x = (p ? p.x : t.x) * g, y = (p ? p.y : t.y) * g, s = g * t.size;
    for (const e of t.effects)
      if (['preso', 'chamas', 'vozes', 'veneno', 'podre', 'sangrando'].includes(e.key))
        ctx.drawImage(tokenOverlay(e.key, t.size, e.key === 'preso' ? frame % 2 : frame), x, y, s, s);
    // the badges: pixel icons on a dark plate, in a row over the head
    const b = Math.max(18 / z, g * 0.3), gap = b * 1.08;
    let bx = x + s / 2 - ((t.effects.length - 1) * gap) / 2 - b / 2;
    const by = y - b * 0.85;
    for (const e of t.effects) {
      const u = b / 14;
      ctx.fillStyle = '#16151c';
      ctx.fillRect(bx, by, b, b);
      ctx.fillStyle = e.secret ? '#b48ad8' : e.color || '#c7b17a';
      ctx.fillRect(bx + u, by + u, b - 2 * u, b - 2 * u);
      ctx.fillStyle = '#1e1a14';
      ctx.fillRect(bx + 2 * u, by + 2 * u, b - 4 * u, b - 4 * u);
      ctx.drawImage(iconCanvas(e.key), bx + u, by + u, 12 * u, 12 * u);
      bx += gap;
    }
  }
  ctx.restore();
}

// ---------- weather: its own canvas over the map, in screen space ----------
export class Weather {
  constructor(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.kind = 'none';
    this.power = 2;
    this.drops = [];
    this.flash = 0;
    this.nextBolt = 0;
    this.sound = null;
    this.muted = localStorage.getItem('zt-weather-mute') === '1';
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    new ResizeObserver(() => this.resize()).observe(canvas);
    const loop = (now) => {
      this.frame(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  // the weather is painted at a third of the screen's resolution and scaled up
  // without smoothing, so rain and flakes are chunky pixels like the map
  resize() {
    this.px = 3;
    this.c.width = Math.max(1, Math.ceil(this.c.clientWidth / this.px));
    this.c.height = Math.max(1, Math.ceil(this.c.clientHeight / this.px));
    this.drops = [];
  }
  set(w) {
    const kind = w?.kind || 'none', power = w?.power || 2;
    if (kind === this.kind && power === this.power) return;
    this.kind = kind;
    this.power = power;
    this.drops = [];
    this.c.classList.toggle('on', kind !== 'none');
    this.updateSound();
  }
  count() {
    const area = (this.c.width * this.c.height) / 28000;
    const per = { rain: 90, storm: 150, acid: 90, ash: 40, dust: 60, snow: 45 }[this.kind] || 0;
    return Math.round(per * area * [0, 0.45, 1, 1.8][this.power]);
  }
  spawn(fresh) {
    const W = this.c.width, H = this.c.height, k = this.kind;
    const d = { x: Math.random() * (W + 60) - 30, y: fresh ? Math.random() * H : -8 };
    if (k === 'rain' || k === 'storm' || k === 'acid') Object.assign(d, { v: 300 + Math.random() * 160, len: 3 + Math.floor(Math.random() * 4) });
    else if (k === 'snow' || k === 'ash') Object.assign(d, { v: 10 + Math.random() * 16, r: Math.random() < 0.25 ? 2 : 1, ph: Math.random() * 6 });
    else if (k === 'dust') Object.assign(d, { x: fresh ? Math.random() * W : -20, y: Math.random() * H, v: 90 + Math.random() * 100, len: 6 + Math.floor(Math.random() * 14) });
    return d;
  }
  frame(now) {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    const { ctx } = this;
    if (!this.px) this.resize();
    const W = this.c.width, H = this.c.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (this.kind === 'none' || W < 2) return;
    const k = this.kind, still = this.reduced.matches;
    const tint = { rain: 'rgba(20,30,48,', storm: 'rgba(10,14,30,', acid: 'rgba(60,80,10,', ash: 'rgba(60,58,56,',
      dust: 'rgba(120,84,40,', snow: 'rgba(200,205,215,' }[k];
    ctx.fillStyle = tint + [0, 0.1, 0.18, 0.3][this.power] * (k === 'snow' ? 0.5 : 1) + ')';
    ctx.fillRect(0, 0, W, H);
    if (still) return;
    const want = this.count();
    while (this.drops.length < want) this.drops.push(this.spawn(this.drops.length < want / 2));
    if (this.drops.length > want) this.drops.length = want;
    const wind = k === 'storm' ? 0.5 : 0.25;
    if (k === 'rain' || k === 'storm' || k === 'acid') {
      ctx.fillStyle = k === 'acid' ? '#c8e070b0' : '#bcd2ec90';
      for (const d of this.drops) {
        d.y += d.v * dt;
        d.x += d.v * wind * dt;
        const x = Math.round(d.x), y = Math.round(d.y);
        for (let i = 0; i < d.len; i++) ctx.fillRect(x - Math.round(i * wind), y - i, 1, 1);
        if (d.y > H + 8) Object.assign(d, this.spawn(false));
      }
      // splashes on the ground
      ctx.fillStyle = k === 'acid' ? '#c8e07070' : '#dfe8f060';
      for (let i = 0; i < want / 6; i++) {
        const x = Math.floor(Math.random() * W), y = Math.floor(Math.random() * H);
        ctx.fillRect(x - 1, y, 1, 1);
        ctx.fillRect(x + 1, y, 1, 1);
      }
    } else if (k === 'snow' || k === 'ash') {
      ctx.fillStyle = k === 'snow' ? '#eef0f2e0' : '#aaa5a0d0';
      for (const d of this.drops) {
        d.y += d.v * dt;
        d.x += Math.sin(now / 900 + d.ph) * 6 * dt + 3 * dt;
        ctx.fillRect(Math.round(d.x), Math.round(d.y), d.r, d.r);
        if (d.y > H + 4) Object.assign(d, this.spawn(false));
      }
    } else if (k === 'dust') {
      ctx.fillStyle = '#c8965a60';
      for (const d of this.drops) {
        d.x += d.v * dt;
        d.y += Math.sin(now / 500 + d.x / 30) * 4 * dt;
        ctx.fillRect(Math.round(d.x - d.len), Math.round(d.y), d.len, 1);
        if (d.x > W + 30) Object.assign(d, this.spawn(false));
      }
      // bands of haze rolling across, in steps
      const off = Math.floor((now / 60) % (W * 2)) - W;
      ctx.fillStyle = `rgba(150,100,50,${0.08 * this.power})`;
      for (let b = 0; b < 4; b++) ctx.fillRect(off + b * (W / 3), 0, W / 5, H);
    }
    if (k === 'storm') {
      if (now > this.nextBolt) {
        if (this.nextBolt) {
          this.flash = 1;
          this.bolt = { x: Math.floor(W * (0.15 + Math.random() * 0.7)), seed: Math.random() };
          this.thunder();
        }
        this.nextBolt = now + 5000 + Math.random() * (14000 / this.power);
      }
      if (this.flash > 0) {
        ctx.fillStyle = `rgba(235,240,255,${this.flash * 0.5})`;
        ctx.fillRect(0, 0, W, H);
        // a jagged pixel bolt
        if (this.flash > 0.6 && this.bolt) {
          ctx.fillStyle = '#fffbe0';
          let x = this.bolt.x, s = this.bolt.seed * 1000;
          for (let y = 0; y < H * 0.6; y++) {
            s = (s * 9301 + 49297) % 233280;
            if (y % 4 === 0) x += Math.round((s / 233280 - 0.5) * 6);
            ctx.fillRect(x, y, 2, 1);
          }
        }
        this.flash = Math.max(0, this.flash - dt * (this.flash > 0.5 ? 2.5 : 1.4));
      }
    }
  }
  // ----- sound: a soft noise for rain, a rumble for thunder -----
  audio() {
    if (this.ac) return this.ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ac = new AC();
    const len = this.ac.sampleRate * 2;
    this.noise = this.ac.createBuffer(1, len, this.ac.sampleRate);
    const data = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      // brown-ish noise
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    return this.ac;
  }
  updateSound() {
    const wet = ['rain', 'storm', 'acid', 'dust'].includes(this.kind) && !this.muted;
    if (!wet) {
      if (this.sound) {
        this.sound.gain.gain.setTargetAtTime(0, this.ac.currentTime, 0.4);
        const s = this.sound;
        setTimeout(() => s.src.stop(), 1500);
        this.sound = null;
      }
      return;
    }
    const ac = this.audio();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    if (!this.sound) {
      const src = ac.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      const gain = ac.createGain();
      gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start();
      this.sound = { src, filter, gain };
    }
    this.sound.filter.frequency.value = this.kind === 'dust' ? 500 : 1400;
    this.sound.filter.Q.value = 0.5;
    this.sound.gain.gain.setTargetAtTime(0.05 * this.power, ac.currentTime, 0.6);
  }
  thunder() {
    if (this.muted || !this.ac) return;
    const ac = this.ac, src = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain();
    src.buffer = this.noise;
    filter.type = 'lowpass';
    filter.frequency.value = 160;
    const t = ac.currentTime + 0.4 + Math.random() * 0.8;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.9, t + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t);
    src.stop(t + 2.8);
  }
  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('zt-weather-mute', this.muted ? '1' : '0');
    this.updateSound();
    return this.muted;
  }
  // browsers start sound only after a tap: try again on the next one
  wake() {
    if (this.ac?.state === 'suspended') this.ac.resume().catch(() => {});
    else if (!this.ac && this.kind !== 'none') this.updateSound();
  }
}

// ---------- the voices only one player hears ----------
export class Voices {
  constructor(layer) {
    this.layer = layer;
    this.lines = null;
    this.timer = null;
  }
  set(lines) {
    const key = lines ? lines.join('|') : '';
    if (key === (this.lines ? this.lines.join('|') : '')) return;
    this.lines = lines;
    clearTimeout(this.timer);
    this.layer.classList.toggle('on', !!lines);
    if (lines) this.whisper();
    else this.layer.querySelectorAll('.whisper').forEach((n) => n.remove());
  }
  whisper() {
    if (!this.lines) return;
    const el = document.createElement('div');
    el.className = 'whisper';
    el.textContent = this.lines[Math.floor(Math.random() * this.lines.length)];
    const side = Math.random();
    el.style.left = (side < 0.5 ? 4 + Math.random() * 30 : 55 + Math.random() * 30) + '%';
    el.style.top = 8 + Math.random() * 78 + '%';
    el.style.setProperty('--tilt', (Math.random() * 14 - 7).toFixed(1) + 'deg');
    this.layer.append(el);
    setTimeout(() => el.remove(), 5200);
    this.timer = setTimeout(() => this.whisper(), 2600 + Math.random() * 3800);
  }
}

export function shake(wrap, kind) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && kind === 'quake') kind = 'flash';
  wrap.classList.remove('fx-quake', 'fx-flash', 'fx-boom');
  void wrap.offsetWidth;
  wrap.classList.add('fx-' + kind);
  setTimeout(() => wrap.classList.remove('fx-' + kind), 1600);
}
