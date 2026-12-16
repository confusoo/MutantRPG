// Drawing for the GM's scene tools: events on the map (roots, fire, clouds…),
// effect badges over tokens, the weather over the whole map, the whispers a
// player with "Ouvindo vozes" sees, and the jolt of a quake.
import { EVENTS } from './scene-data.js';

// a steady pseudo-random number per event and index, so roots don't jump around
function rnd(seed, i) {
  let h = 2166136261;
  for (const c of seed + ':' + i) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}
const ease = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

function roots(ctx, ev, g, now, grow) {
  const n = Math.max(3, Math.round(ev.w * ev.h * 2.4));
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const sx = (ev.x + rnd(ev.id, i) * ev.w) * g, sy = (ev.y + rnd(ev.id, i + 99) * ev.h) * g;
    const len = g * (0.5 + rnd(ev.id, i + 7) * 0.7) * grow;
    const a = rnd(ev.id, i + 3) * Math.PI * 2;
    const sway = Math.sin(now / 700 + i) * 0.12;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    const mx = sx + Math.cos(a + 0.8 + sway) * len * 0.6, my = sy + Math.sin(a + 0.8 + sway) * len * 0.6;
    const ex = sx + Math.cos(a + sway) * len, ey = sy + Math.sin(a + sway) * len;
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.strokeStyle = '#2b1d10';
    ctx.lineWidth = g * 0.13;
    ctx.stroke();
    ctx.strokeStyle = i % 3 ? '#5e4424' : '#6c8a2e';
    ctx.lineWidth = g * 0.07;
    ctx.stroke();
    // a thorn or a leaf at the tip
    if (grow > 0.8) {
      ctx.fillStyle = '#86b23a';
      ctx.beginPath();
      ctx.ellipse(ex, ey, g * 0.06, g * 0.11, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
function flames(ctx, x, y, s, now, seed, i) {
  for (let j = 0; j < 3; j++) {
    const fx = x + s * (0.25 + 0.25 * j + (rnd(seed, i * 3 + j) - 0.5) * 0.15);
    const h = s * (0.45 + 0.25 * Math.sin(now / (110 + j * 17) + i + j * 2));
    const w = s * 0.16;
    const base = y + s * 0.85;
    const grad = ctx.createLinearGradient(fx, base, fx, base - h);
    grad.addColorStop(0, 'rgba(255,214,90,0.95)');
    grad.addColorStop(0.45, 'rgba(255,122,42,0.85)');
    grad.addColorStop(1, 'rgba(160,30,10,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx - w, base);
    ctx.quadraticCurveTo(fx - w * 0.9, base - h * 0.6, fx, base - h);
    ctx.quadraticCurveTo(fx + w * 0.9, base - h * 0.6, fx + w, base);
    ctx.closePath();
    ctx.fill();
  }
}
function cloud(ctx, ev, g, now, rgb, k = 1) {
  const n = Math.max(4, ev.w * ev.h);
  for (let i = 0; i < n; i++) {
    const t = now / 3000 + rnd(ev.id, i) * 6;
    const cx = (ev.x + ev.w / 2 + Math.sin(t) * ev.w * 0.32 + (rnd(ev.id, i + 5) - 0.5) * ev.w * 0.5) * g;
    const cy = (ev.y + ev.h / 2 + Math.cos(t * 0.8) * ev.h * 0.3 + (rnd(ev.id, i + 9) - 0.5) * ev.h * 0.5) * g;
    const r = g * (0.7 + rnd(ev.id, i + 2) * 0.6);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, `rgba(${rgb},${0.38 * k})`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
}
function rubble(ctx, ev, g) {
  ctx.fillStyle = 'rgba(40,32,24,0.55)';
  ctx.fillRect(ev.x * g, ev.y * g, ev.w * g, ev.h * g);
  const n = ev.w * ev.h * 6;
  for (let i = 0; i < n; i++) {
    const cx = (ev.x + rnd(ev.id, i) * ev.w) * g, cy = (ev.y + rnd(ev.id, i + 50) * ev.h) * g;
    const r = g * (0.12 + rnd(ev.id, i + 20) * 0.2);
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + rnd(ev.id, i + k);
      const rr = r * (0.7 + rnd(ev.id, i * 7 + k) * 0.5);
      k ? ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = ['#8a7a68', '#6e6151', '#a39280', '#5a5044'][i % 4];
    ctx.fill();
    ctx.strokeStyle = '#2a231b';
    ctx.lineWidth = g * 0.02;
    ctx.stroke();
  }
}

export function drawEvents(ctx, g, events, now, isGM) {
  for (const ev of events) {
    const base = EVENTS[ev.kind];
    if (!base) continue;
    const grow = ease((Date.now() - (ev.at || 0)) / 1400);
    ctx.save();
    if (ev.hidden) ctx.globalAlpha = 0.45;
    const X = ev.x * g, Y = ev.y * g, W = ev.w * g, H = ev.h * g;
    if (ev.kind === 'raizes') {
      ctx.fillStyle = 'rgba(48,36,18,0.35)';
      ctx.fillRect(X, Y, W, H);
      roots(ctx, ev, g, now, grow);
    } else if (ev.kind === 'fogo') {
      const glow = ctx.createRadialGradient(X + W / 2, Y + H / 2, 0, X + W / 2, Y + H / 2, Math.max(W, H) * 0.8);
      glow.addColorStop(0, `rgba(255,140,40,${0.3 + 0.06 * Math.sin(now / 90)})`);
      glow.addColorStop(1, 'rgba(255,100,20,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(X - g, Y - g, W + 2 * g, H + 2 * g);
      ctx.fillStyle = 'rgba(30,14,6,0.4)';
      ctx.fillRect(X, Y, W, H);
      let i = 0;
      for (let y = ev.y; y < ev.y + ev.h; y++) for (let x = ev.x; x < ev.x + ev.w; x++) flames(ctx, x * g, y * g, g * grow, now, ev.id, i++);
    } else if (ev.kind === 'nuvem') cloud(ctx, ev, g, now, '150,180,40', grow);
    else if (ev.kind === 'gas') cloud(ctx, ev, g, now, '120,210,100', grow);
    else if (ev.kind === 'lama') {
      ctx.fillStyle = 'rgba(78,52,28,0.62)';
      ctx.fillRect(X, Y, W, H);
      ctx.strokeStyle = 'rgba(30,20,10,0.5)';
      ctx.lineWidth = g * 0.04;
      for (let i = 0; i < ev.w * ev.h; i++) {
        const k = ((now / 2600 + rnd(ev.id, i)) % 1);
        ctx.globalAlpha = (ev.hidden ? 0.45 : 1) * (1 - k);
        ctx.beginPath();
        ctx.ellipse((ev.x + rnd(ev.id, i + 1) * ev.w) * g, (ev.y + rnd(ev.id, i + 2) * ev.h) * g, g * 0.4 * k, g * 0.2 * k, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (ev.kind === 'escombros') rubble(ctx, ev, g);
    else if (ev.kind === 'sombra') {
      ctx.fillStyle = `rgba(4,4,10,${isGM ? 0.6 : 0.88})`;
      ctx.fillRect(X, Y, W, H);
    }
    if (isGM) {
      ctx.globalAlpha = 1;
      ctx.setLineDash(ev.hidden ? [g * 0.12, g * 0.08] : []);
      ctx.strokeStyle = ev.hidden ? '#e8dcc4' : base.color;
      ctx.lineWidth = g * 0.04;
      ctx.strokeRect(X + 1, Y + 1, W - 2, H - 2);
      ctx.setLineDash([]);
      if (ev.hidden) {
        ctx.font = `700 ${Math.round(g * 0.22)}px system-ui`;
        ctx.fillStyle = '#e8dcc4';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('🔒 armadilha', X + g * 0.08, Y + g * 0.06);
      }
    }
    ctx.restore();
  }
}

// effect badges over a token, plus roots or flames on the token itself
export function drawEffects(ctx, g, z, order, now) {
  for (const { t, p } of order) {
    if (!t.effects?.length) continue;
    const x = (p ? p.x : t.x) * g, y = (p ? p.y : t.y) * g, s = g * t.size;
    ctx.save();
    for (const e of t.effects) {
      if (e.key === 'preso') {
        ctx.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + Math.sin(now / 900 + i) * 0.1;
          ctx.beginPath();
          ctx.ellipse(x + s / 2, y + s * 0.82, s * 0.36, s * 0.12, 0, a, a + 1.2);
          ctx.strokeStyle = '#3a2814';
          ctx.lineWidth = s * 0.07;
          ctx.stroke();
          ctx.strokeStyle = '#6c8a2e';
          ctx.lineWidth = s * 0.035;
          ctx.stroke();
        }
      } else if (e.key === 'chamas') {
        ctx.globalAlpha = 0.85;
        flames(ctx, x + s * 0.15, y + s * 0.05, s * 0.7, now, t.id, 1);
        ctx.globalAlpha = 1;
      } else if (e.key === 'vozes') {
        ctx.strokeStyle = `rgba(180,138,216,${0.35 + 0.25 * Math.sin(now / 300)})`;
        ctx.lineWidth = s * 0.03;
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          ctx.arc(x + s / 2, y + s * 0.15, s * (0.18 + k * 0.1 + ((now / 1500) % 0.1)), Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }
      }
    }
    // the badges: a row of round chips over the head
    const r = Math.max(9 / z, g * 0.15);
    const n = t.effects.length;
    let bx = x + s / 2 - ((n - 1) * r * 2.1) / 2;
    const by = y - r * 0.6;
    ctx.font = `${Math.round(r * 1.25)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const e of t.effects) {
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(14,12,9,0.86)';
      ctx.fill();
      ctx.lineWidth = Math.max(1.5 / z, r * 0.16);
      ctx.strokeStyle = e.secret ? '#b48ad8' : e.color || '#c7b17a';
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillText(e.emoji, bx, by + r * 0.06);
      bx += r * 2.1;
    }
    ctx.restore();
  }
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
  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.c.width = this.c.clientWidth * dpr;
    this.c.height = this.c.clientHeight * dpr;
    this.dpr = dpr;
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
    const area = (this.c.clientWidth * this.c.clientHeight) / 250000;
    const per = { rain: 90, storm: 150, acid: 90, ash: 40, dust: 60, snow: 45 }[this.kind] || 0;
    return Math.round(per * area * [0, 0.45, 1, 1.8][this.power]);
  }
  spawn(fresh) {
    const W = this.c.clientWidth, H = this.c.clientHeight;
    const k = this.kind;
    const d = { x: Math.random() * (W + 200) - 100, y: fresh ? Math.random() * H : -20, life: 0 };
    if (k === 'rain' || k === 'storm' || k === 'acid') Object.assign(d, { v: 900 + Math.random() * 500, len: 14 + Math.random() * 14 });
    else if (k === 'snow' || k === 'ash') Object.assign(d, { v: 30 + Math.random() * 50, r: 1 + Math.random() * 2.4, ph: Math.random() * 6 });
    else if (k === 'dust') Object.assign(d, { x: fresh ? Math.random() * W : -40, y: Math.random() * H, v: 260 + Math.random() * 300, len: 20 + Math.random() * 50 });
    return d;
  }
  frame(now) {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    const { ctx } = this;
    const W = this.c.clientWidth, H = this.c.clientHeight;
    if (!this.dpr) this.resize();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (this.kind === 'none' || !W) return;
    const k = this.kind, still = this.reduced.matches;
    // a tint over the whole scene
    const tint = { rain: 'rgba(20,30,48,', storm: 'rgba(10,14,30,', acid: 'rgba(60,80,10,', ash: 'rgba(60,58,56,',
      dust: 'rgba(120,84,40,', snow: 'rgba(200,205,215,' }[k];
    ctx.fillStyle = tint + [0, 0.1, 0.18, 0.3][this.power] * (k === 'snow' ? 0.5 : 1) + ')';
    ctx.fillRect(0, 0, W, H);
    if (still) return;
    const want = this.count();
    while (this.drops.length < want) this.drops.push(this.spawn(this.drops.length < want / 2));
    if (this.drops.length > want) this.drops.length = want;
    const wind = k === 'storm' ? 0.35 : k === 'dust' ? 0 : 0.15;
    ctx.lineCap = 'round';
    if (k === 'rain' || k === 'storm' || k === 'acid') {
      ctx.strokeStyle = k === 'acid' ? 'rgba(190,230,80,0.55)' : 'rgba(190,210,235,0.45)';
      ctx.lineWidth = k === 'storm' ? 1.6 : 1.2;
      ctx.beginPath();
      for (const d of this.drops) {
        d.y += d.v * dt;
        d.x += d.v * wind * dt;
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * wind, d.y - d.len);
        if (d.y > H + 20) Object.assign(d, this.spawn(false));
      }
      ctx.stroke();
    } else if (k === 'snow' || k === 'ash') {
      ctx.fillStyle = k === 'snow' ? 'rgba(235,238,240,0.85)' : 'rgba(170,165,160,0.75)';
      for (const d of this.drops) {
        d.y += d.v * dt;
        d.x += Math.sin(now / 900 + d.ph) * 18 * dt + 10 * dt;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        if (d.y > H + 10) Object.assign(d, this.spawn(false));
      }
    } else if (k === 'dust') {
      ctx.strokeStyle = 'rgba(200,150,90,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const d of this.drops) {
        d.x += d.v * dt;
        d.y += Math.sin(now / 500 + d.x / 80) * 12 * dt;
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len, d.y + 2);
        if (d.x > W + 60) Object.assign(d, this.spawn(false));
      }
      ctx.stroke();
      // a moving haze
      const off = (now / 30) % W;
      const g = ctx.createLinearGradient(off - W, 0, off + W, 0);
      g.addColorStop(0, 'rgba(150,100,50,0)');
      g.addColorStop(0.5, `rgba(150,100,50,${0.12 * this.power})`);
      g.addColorStop(1, 'rgba(150,100,50,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    // lightning
    if (k === 'storm') {
      if (now > this.nextBolt) {
        if (this.nextBolt) {
          this.flash = 1;
          this.thunder();
        }
        this.nextBolt = now + 5000 + Math.random() * (14000 / this.power);
      }
      if (this.flash > 0) {
        ctx.fillStyle = `rgba(235,240,255,${this.flash * 0.55})`;
        ctx.fillRect(0, 0, W, H);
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
