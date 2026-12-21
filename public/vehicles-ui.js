import { upright } from './volume.js';
// Vehicles in the browser: drawing them on the map (pixel art, turning
// wheels, exhaust, dust, wake, damage smoke and fire, headlights at night),
// their sounds (engine hum that revs while moving, crank, horn, crashes) and
// the dock: get in, start the engine, refuel, run someone down, get out; the
// GM's controls to bring a vehicle in, damage, repair and refuel it.
// The rules are checked on the server (vehicles.js); this file only shows them.
import { VEHICLES, rideOf, canGo, wear, isVehicleItem, beam, besideVehicle } from './vehicles-data.js';
import { vehicleCanvas, seatsFor, vehicleIcon, SIZE } from './vehicle-art.js';
import { sfx, engineVoice, motionReduced } from './sfx.js';
import { gap, attackRange } from './tactics.js';

const ICONS = new Map();
const iconUrl = (kind) => {
  if (!ICONS.has(kind)) ICONS.set(kind, vehicleIcon(kind).toDataURL());
  return ICONS.get(kind);
};
// where things come out of each vehicle, in art pixels of the side view (facing right)
const PIPE = { car: [2, 44], steamcar: [51, 3], moped: [3, 21], motorboat: [3, 44] };
const HOOD = { car: [54, 30], steamcar: [48, 28], moped: [22, 16], motorboat: [40, 34] };

export function initVehicles({ $, esc, send, toast, getState, mapView: view, viewCenterCell }) {
  const wrap = view.c.parentElement;
  const dock = document.createElement('section');
  dock.id = 'veh-dock';
  dock.hidden = true;
  wrap.append(dock);
  let picked = null; // the vehicle the GM (or a player) tapped
  let gmOpen = false;
  let lastFx = null;
  const parts = []; // particles in map squares: { x, y, vx, vy, life, age, size, color, kind }
  const voices = new Map(); // vehicle id -> engine sound
  const rev = new Map(); // vehicle id -> how hard it is working (0..1)
  const lastEmit = new Map();
  const S = () => getState();
  view.api.dropVehicle = (kind,x,y) => mesa({ act:'spawn', kind, x, y });

  const mesa = (z) => send('mesa', { op: 'vehicle', seq: S().table.seq, ...z });

  // ---------- particles ----------
  function puff(x, y, o = {}) {
    if (motionReduced() && !o.always) return;
    if (parts.length > 400) parts.shift();
    parts.push({
      x, y,
      vx: o.vx ?? (Math.random() - 0.5) * 0.3,
      vy: o.vy ?? -0.25 - Math.random() * 0.25,
      life: o.life ?? 900 + Math.random() * 500,
      age: 0,
      size: o.size ?? 0.09 + Math.random() * 0.06,
      grow: o.grow ?? 0.12,
      color: o.color ?? '#8a8478',
      kind: o.kind || 'smoke',
    });
  }
  function burst(x, y, n, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (o.speed || 1.2) * (0.4 + Math.random());
      puff(x, y, { ...o, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0) });
    }
  }
  // a point of the art (side view coords) in map squares, for the way it faces
  function artPoint(t, x, y, ax, ay) {
    const n = 32 * t.size, d = t.dir || 'right';
    if (d === 'left') ax = n - ax;
    if (d === 'down' || d === 'up') {
      // front/back views: the pipe sits low in the middle, the hood up top
      ax = n / 2 + (ax > n / 2 ? -n * 0.18 : n * 0.18);
      ay = d === 'down' ? Math.min(ay, n * 0.45) : Math.max(ay, n * 0.7);
    }
    return [x + ax / 32, y + ay / 32];
  }

  // ---------- drawing on the map ----------
  function drawVehicle(ctx, t, x, y, g, glide, now) {
    const v = t.veh, kind = v.kind, d = VEHICLES[kind] || VEHICLES.car;
    const s = g * t.size, px = s / (32 * t.size);
    const dir = t.dir || 'right';
    const moving = !!glide && glide.k < 1;
    const going = canGo(t) && (!d.motor || v.engine);
    const frame = moving ? Math.floor(now / 80) % 2 : 0;
    const w = wear(t);
    let dy = 0;
    if (d.water) dy = Math.round(Math.sin(now / 420 + t.x) * 1.2) * px;
    else if (v.engine && v.bonus > 0) dy = (Math.floor(now / 70) % 2) * px; // the idle shake
    const cx = x / g, cy = y / g;
    // water around a boat: a ring of ripples and, moving, a wake
    if (d.water) {
      ctx.save();
      ctx.strokeStyle = 'rgba(210,240,250,0.45)';
      ctx.lineWidth = Math.max(1, px);
      const r = (now / 900) % 1;
      ctx.globalAlpha = 1 - r;
      ctx.beginPath();
      ctx.ellipse(x + s / 2, y + s * 0.78, s * (0.42 + r * 0.2), s * (0.12 + r * 0.06), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // headlights in the dark: a warm cone ahead
    const S0 = S();
    const dark = S0.map.dynamicLight || S0.map.arkNight;
    const b = dark && beam(t, S0.map.lightRadius || 5);
    if (b) {
      const [hx, hy] = [x + s / 2, y + s / 2];
      const ang = b.ang;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const len = g * b.len;
      const grad = ctx.createRadialGradient(hx, hy, s * 0.3, hx, hy, len);
      grad.addColorStop(0, 'rgba(255,226,150,0.32)');
      grad.addColorStop(0.5, 'rgba(255,226,150,0.16)');
      grad.addColorStop(1, 'rgba(255,226,150,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.arc(hx, hy, len, ang - b.half, ang + b.half);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // the sprite (mirrored for left)
    const art = vehicleCanvas(kind, dir, frame, { spikes: v.dmg > 0, plated: v.protMax > d.armor, wear: w });
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (t.hidden) ctx.globalAlpha = 0.5;
    if (w >= 3) {
      // broken down: sagging to one side
      ctx.translate(x + s / 2, y + s * 0.85);
      ctx.rotate(dir === 'left' ? 0.05 : -0.05);
      ctx.translate(-(x + s / 2), -(y + s * 0.85));
    }
    if (view.volume) {
      view.volume(ctx,art,x,y+dy,s,s,y+dy+s*.85,'vehicle',dir==='left');
    } else if (dir === 'left') {
      ctx.translate(x + s, y + dy);
      ctx.scale(-1, 1);
      ctx.drawImage(art, 0, 0, s, s);
    } else ctx.drawImage(art, x, y + dy, s, s);
    ctx.restore();
    // who rides: a head in each seat, wearing the player's colour
    const seats = seatsFor(kind, dir), riders = v.riders || [];
    ctx.save();
    if (view.volume && riders.length) {
      const foot = y+dy+s*.85;
      const { shear, scale } = upright(view.projectionView,g,view.lens.d,x+s/2,foot,'vehicle');
      ctx.translate(0,foot);
      ctx.transform(1,0,-shear,scale,0,0);
      ctx.translate(0,-foot);
    }
    riders.forEach((rid, i) => {
      const seat = seats[i];
      const r = S0.tokens.find((o) => o.id === rid);
      if (!seat || !r) return;
      let [ax, ay] = seat;
      if (dir === 'left') ax = 32 * t.size - ax;
      const hx = x + ax * px, hy = y + ay * px + dy;
      ctx.fillStyle = '#16151c';
      ctx.fillRect(hx - 3 * px, hy - 3 * px, 6 * px, 6 * px);
      ctx.fillStyle = '#c89a78';
      ctx.fillRect(hx - 2 * px, hy - 2 * px, 4 * px, 4 * px);
      ctx.fillStyle = r.color || '#d9b72b';
      ctx.fillRect(hx - 2 * px, hy - 3 * px, 4 * px, 2 * px);
      if (rid === v.driver) {
        ctx.fillStyle = '#ffca58';
        ctx.fillRect(hx - px, hy - 5 * px, 2 * px, px);
      }
      if (r.owner === S0.me) {
        ctx.strokeStyle = '#fff4e0';
        ctx.lineWidth = Math.max(1, px * 0.8);
        ctx.strokeRect(hx - 3.5 * px, hy - 3.5 * px, 7 * px, 7 * px);
      }
    });
    ctx.restore();
    // the active fighter's vehicle gets the gold ring
    const f = S0.table?.fight;
    if (f && riders.includes(f.active)) {
      ctx.save();
      ctx.strokeStyle = '#ffca58';
      ctx.lineWidth = Math.max(2, s * 0.03);
      ctx.beginPath();
      ctx.ellipse(x + s / 2, y + s * 0.84, s * 0.46, s * 0.12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (picked === t.id) {
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#ffca58';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
      ctx.restore();
    }
    // name tag
    ctx.font = `600 ${Math.max(12, Math.round(Math.min(s, g * 1.2) * 0.18))}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = t.label + (w >= 3 ? ' ✖' : '');
    const tw = ctx.measureText(label).width + 8, th = Math.max(Math.min(s, g * 1.2) * 0.22, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(x + s / 2 - tw / 2, y + s - 6, tw, th);
    ctx.fillStyle = w >= 3 ? '#ff8a6a' : '#e8dcc4';
    ctx.fillText(label, x + s / 2, y + s - 6 + th / 2);

    // ---- what comes out of it ----
    const key = t.id, last = lastEmit.get(key) || 0;
    const every = moving ? 70 : v.engine ? 260 : 600;
    if (now - last > every) {
      lastEmit.set(key, now);
      const [ex, ey] = artPoint(t, cx, cy, ...(PIPE[kind] || [0, 0]));
      if (v.engine && v.bonus > 0 && d.motor) {
        if (kind === 'steamcar') puff(ex, ey, { color: '#e8e4dc', size: 0.16, grow: 0.3, vy: -0.6, life: 1400 });
        else puff(ex, ey, { color: '#9a958a', vx: (dir === 'left' ? 0.4 : dir === 'right' ? -0.4 : 0), vy: dir === 'up' ? 0.3 : -0.2 });
      }
      if (moving && !d.water) {
        // dust off the wheels
        for (const k of [0.25, 0.75]) puff(cx + t.size * k, cy + t.size * 0.92, { color: '#a89272', vx: (Math.random() - 0.5) * 0.4, vy: -0.15, size: 0.07, grow: 0.18, life: 600 });
      }
      if (moving && d.water) {
        const [bx, by] = [cx + t.size / 2 + (dir === 'right' ? -0.5 : dir === 'left' ? 0.5 : 0) * t.size, cy + t.size * (dir === 'up' ? 0.95 : 0.8)];
        for (let i = 0; i < 3; i++) puff(bx, by, { color: '#e8f8ff', kind: 'spray', vx: (Math.random() - 0.5) * 0.8, vy: -0.4 - Math.random() * 0.3, size: 0.05, grow: 0, life: 450 });
      }
      if (w >= 2) {
        const [hx, hy] = artPoint(t, cx, cy, ...(HOOD[kind] || [16, 16]));
        puff(hx, hy, { color: w >= 3 ? '#2a2622' : '#4a4640', size: 0.12, grow: 0.25, vy: -0.45, life: 1500 });
        if (w >= 3) puff(hx, hy + 0.05, { color: '#ff9a30', kind: 'fire', size: 0.06, grow: -0.05, vy: -0.5, life: 380 });
      }
    }
    if (going && d.motor && moving) rev.set(key, 1);
  }

  function drawParts(ctx, g, dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.age >= p.life) {
        parts.splice(i, 1);
        continue;
      }
      const k = p.age / p.life;
      p.x += (p.vx * dt) / 1000;
      p.y += (p.vy * dt) / 1000;
      if (p.kind === 'spark' || p.kind === 'spray') p.vy += (2.2 * dt) / 1000;
      const size = Math.max(0.02, p.size + p.grow * k) * g;
      ctx.globalAlpha = p.kind === 'fire' ? 1 - k : (1 - k) * 0.75;
      ctx.fillStyle = p.kind === 'fire' && k > 0.4 ? '#ffd061' : p.color;
      // square pixels, like the rest of the art
      ctx.fillRect(Math.round(p.x * g - size / 2), Math.round(p.y * g - size / 2), Math.ceil(size), Math.ceil(size));
    }
    ctx.globalAlpha = 1;
  }

  // ---------- sound: one engine per running vehicle near the camera ----------
  let lastSound = 0;
  function engines(now) {
    if (now - lastSound < 120) return;
    lastSound = now;
    const S0 = S();
    if (!S0) return;
    const w = view.c.clientWidth || 1, h = view.c.clientHeight || 1;
    const running = S0.tokens.filter((t) => t.veh && t.veh.engine && t.veh.bonus > 0 && VEHICLES[t.veh.kind]?.motor);
    const keep = new Set();
    running
      .map((t) => {
        const {x:sx,y:sy}=view.project(t.x+t.size/2,t.y+t.size/2);
        const dist = Math.hypot(sx - w / 2, sy - h / 2) / Math.max(w, h);
        return { t, sx, near: Math.max(0, 1 - dist * 1.4) };
      })
      .filter((x) => x.near > 0.05)
      .sort((a, b) => b.near - a.near)
      .slice(0, 3)
      .forEach(({ t, sx, near }) => {
        keep.add(t.id);
        let voice = voices.get(t.id);
        if (!voice) {
          voice = engineVoice(t.veh.kind);
          if (!voice) return;
          voices.set(t.id, voice);
        }
        const r = rev.get(t.id) || 0;
        rev.set(t.id, r * 0.8);
        voice.set(r, near, (sx / w) * 2 - 1);
      });
    for (const [id, voice] of voices)
      if (!keep.has(id)) {
        voice.stop();
        voices.delete(id);
      }
  }

  // ---------- one-off effects every screen plays ----------
  function play(e) {
    const t = S().tokens.find((x) => x.id === e.veh);
    const x = (t?.x ?? e.x) + (e.size || 1) / 2, y = (t?.y ?? e.y) + (e.size || 1) / 2;
    const pan = (view.project(x,y).x / Math.max(1, view.c.clientWidth)) * 2 - 1;
    const kind = t?.veh?.kind;
    switch (e.kind) {
      case 'start':
        sfx('crank');
        setTimeout(() => sfx('backfire', pan), 560);
        setTimeout(() => burst(x - 0.3, y + 0.3, 10, { color: '#5a554c', speed: 0.6, size: 0.12, grow: 0.3, life: 1000, always: true }), 560);
        view.fx.move(e.veh, 700, (k) => ({ dx: Math.sin(k * 70) * 0.025 * (1 - k) }), 520);
        break;
      case 'stop':
        sfx('engineOff');
        break;
      case 'horn':
        sfx('horn', pan, kind);
        view.fx.add(900, (ctx, k, _n, z) => {
          ctx.save();
          ctx.strokeStyle = '#ffe9a0';
          ctx.lineWidth = 3 / z;
          for (const off of [0, 0.33]) {
            const kk = (k + off) % 1;
            ctx.globalAlpha = 1 - kk;
            ctx.beginPath();
            ctx.arc(x * view.g, y * view.g, view.g * (0.6 + kk * 1.6), 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        });
        break;
      case 'crash':
        if (!e.hit) break;
        setTimeout(() => {
          sfx('crash', pan);
          const to = S().tokens.find((o) => o.id === e.to);
          const tx = to ? to.x + to.size / 2 : x, ty = to ? to.y + to.size / 2 : y;
          burst((x + tx) / 2, (y + ty) / 2, 22, { color: '#ffd061', kind: 'spark', speed: 2.4, size: 0.05, grow: 0, life: 520, up: 0.6, always: true });
          burst((x + tx) / 2, (y + ty) / 2, 8, { color: '#6a655a', speed: 0.5, size: 0.14, grow: 0.3, life: 1100, always: true });
          if (to) view.fx.move(to.id, 500, (k) => ({ dx: Math.sin(k * 60) * 0.06 * (1 - k), flash: k < 0.3 }));
        }, 250);
        break;
      case 'dent':
        sfx('clank', pan);
        burst(x, y, 10, { color: '#ffd061', kind: 'spark', speed: 1.8, size: 0.05, grow: 0, life: 420, up: 0.5, always: true });
        view.fx.move(e.veh, 360, (k) => ({ dx: Math.sin(k * 50) * 0.04 * (1 - k), flash: k < 0.3 }));
        break;
      case 'break':
        sfx('clank', pan);
        setTimeout(() => sfx('breakdown'), 150);
        burst(x, y, 16, { color: '#2a2622', speed: 0.7, size: 0.18, grow: 0.4, life: 1800, always: true });
        burst(x, y, 12, { color: '#ffd061', kind: 'spark', speed: 2, size: 0.05, grow: 0, life: 500, up: 0.6, always: true });
        break;
      case 'board':
      case 'leave':
        sfx('door');
        break;
      case 'refuel':
        sfx('glug');
        for (let i = 0; i < 6; i++) setTimeout(() => puff(x, y - 0.3, { color: '#c89a3a', kind: 'spark', vy: -0.6, vx: (Math.random() - 0.5) * 0.3, size: 0.06, grow: 0, life: 500, always: true }), i * 90);
        break;
      case 'arrive':
        if (VEHICLES[kind]?.water) sfx('splash', pan);
        else sfx('door');
        burst(x, y + 0.3, 14, { color: VEHICLES[kind]?.water ? '#e8f8ff' : '#a89272', speed: 0.9, size: 0.1, grow: 0.25, life: 800, always: true });
        break;
    }
    view.dirty = true;
  }

  // ---------- hooks into the map ----------
  let lastFrame = performance.now();
  view.vehicles = {
    draw: drawVehicle,
    // particles over everything on the ground, under the labels of the next frame
    over(ctx, g) {
      const now = performance.now(), dt = Math.min(64, now - lastFrame);
      lastFrame = now;
      drawParts(ctx, g, dt);
      engines(now);
    },
    get busy() {
      const S0 = S();
      return parts.length > 0 || !!S0?.tokens.some((t) => t.veh && (t.veh.engine || t.veh.bonus <= 0 || VEHICLES[t.veh.kind]?.water));
    },
    moved(t) {
      rev.set(t.id, 1);
      if (t.veh?.kind === 'bicycle') sfx('pedal');
      if (VEHICLES[t.veh?.kind]?.water && Math.random() < 0.3) sfx('splash', 0);
    },
  };

  // ---------- the dock ----------
  const me = () => S().tokens.find((t) => t.owner === S().me);
  const pips = (n, max, cls) => Array.from({ length: max }, (_, i) => `<i class="vd-pip ${cls} ${i < n ? 'on' : ''}"></i>`).join('');
  const btn = (act, label, extra = '', cls = '') => `<button type="button" class="vd-btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;

  function card(v, mine) {
    const s = v.veh, d = VEHICLES[s.kind];
    const state = s.bonus <= 0 ? '<b class="vd-bad">QUEBRADO</b>' : s.dead ? '<b class="vd-bad">MOTOR MORTO</b>' : d.motor ? (s.engine ? '<b class="vd-on">MOTOR LIGADO</b>' : '<b>MOTOR DESLIGADO</b>') : '<b class="vd-on">PRONTO</b>';
    return `<div class="vd-head">
        <img class="vd-icon" src="${iconUrl(s.kind)}" alt="" />
        <div class="vd-name"><span>${esc(v.label)}</span>${state}</div>
        <button type="button" class="vd-x" data-act="close" title="Fechar">×</button>
      </div>
      <div class="vd-stats">
        <span title="Bônus de Equipamento">EQUIP ${pips(s.bonus, Math.max(s.bonusMax, s.bonus), 'gear')}</span>
        ${s.protMax ? `<span title="Armadura">ARM <b>${s.prot}</b></span>` : ''}
        <span title="Dano até perder um passo do Bônus (Resiliência ${s.res})">DANO ${pips(s.hits, s.res, 'hit')}</span>
        ${d.motor ? `<span title="Combustível (doses; ${d.fuel} por setor)">TANQUE ${pips(Math.ceil(s.fuel), d.tank, 'fuel')}</span>` : ''}
        <span title="Lugares">LUG <b>${s.riders.length}/${s.seats}</b></span>
        ${s.dmg ? `<span title="Espinhos e lâminas">ATROP <b>${1 + s.dmg}</b></span>` : ''}
      </div>`;
  }

  function render() {
    const S0 = S();
    if (!S0) return;
    // effects first, so they play even when the dock stays hidden
    const fxNow = S0.table?.vfx;
    if (fxNow && lastFx !== null && fxNow.id !== lastFx) play(fxNow);
    lastFx = fxNow?.id || '';
    const toks = S0.tokens;
    const my = me();
    const ride = my && rideOf(toks, my);
    if (picked && !toks.some((t) => t.id === picked)) picked = null;
    const near = my && !ride ? toks.filter((v) => v.veh && besideVehicle(S0.sector, my, v)) : [];
    const v = ride || toks.find((t) => t.id === picked && t.veh) || near[0] || null;
    const sheet = S0.sheets?.[S0.me];
    const parkable = !S0.isGM && sheet
      ? (sheet.items || []).filter((i) => isVehicleItem(i) && i.understood && !i.spent && !toks.some((t) => t.veh?.item === i.id))
      : [];
    const f = S0.table?.fight;
    let html = '';
    if (v) {
      const s = v.veh, d = VEHICLES[s.kind];
      const inside = ride && ride.id === v.id;
      const driving = inside && s.driver === my.id;
      html += card(v);
      const row = [];
      if (s.keyRequired && !s.engine) row.push('<span class="vd-hint">Chave com Prego na garagem. O motorista entra primeiro.</span>');
      if ((driving || S0.isGM) && d.motor && s.kind !== 'steamcar')
        row.push(btn('lights',s.lights === false ? 'Ligar faróis' : 'Apagar faróis','title="Os faróis acendem com o motor ligado"'));
      if (inside) {
        if (driving && d.motor) row.push(btn('engine', s.engine ? '⏻ Desligar' : '⏻ Ligar motor', '', s.engine ? '' : 'hot'));
        if (!s.driver) row.push(btn('wheel', '☸ Assumir volante', '', 'hot'));
        if (driving) row.push(btn('horn', s.kind === 'bicycle' || !d.motor ? '🔔 Sino' : '📯 Buzina'));
        if (driving && canGo(v)) row.push(btn('flee', '💨 Fugir', 'title="Escapar do perigo: Mover com o Bônus do veículo"'));
        if (d.motor) row.push(btn('refuel', '⛽ Birita', `title="Abastecer com 1 birita (você tem ${sheet?.res?.booze || 0})"`));
        row.push(btn('leave', '⇲ Descer'));
      } else if (near.includes(v)) {
        row.push(btn('board', s.riders.length ? '⇱ Embarcar' : '⇱ Embarcar e dirigir', s.riders.length >= s.seats ? 'disabled' : '', 'hot'));
        if (d.motor) row.push(btn('refuel', '⛽ Birita'));
        if (s.owner === S0.me) row.push(btn('stow', '🎒 Guardar'));
      }
      if (driving && !canGo(v) && s.bonus > 0 && !s.dead && d.motor && !s.engine)
        row.push('<span class="vd-hint">Ligue o motor para andar (setas / WASD / joystick).</span>');
      if (driving && canGo(v) && !f) row.push('<span class="vd-hint">Dirija com as setas, WASD ou o joystick.</span>');
      if (s.dead && s.owner) row.push('<span class="vd-hint">Engenhoqueiro: Bancada → Reparar para o motor pegar.</span>');
      html += `<div class="vd-row">${row.join('')}</div>`;
      // in a conflict, at the wheel, on your turn: who you can hit
      if (driving && f && f.active === my.id && !f.pending && f.turn?.[my.id]?.action) {
        const targets = toks.filter((o) =>
          o.id !== v.id && !o.ride && !o.hidden && gap(v, o) <= 1 &&
          (o.veh || f.turn?.[o.id]) && !attackRange(S0.sector, v, o, f.scale).steep);
        html += `<div class="vd-row vd-targets"><span class="vd-hint">${targets.length ? (canGo(v) ? 'Atropelar (Agilidade + Mover + ' + s.bonus + ' do veículo):' : 'Ligue o motor para atropelar.') : 'Encoste em alguém para atropelar. Cada manobra anda o dobro.'}</span>${
          canGo(v) ? targets.map((o) => btn('ram', (o.veh ? '💥 Bater em ' : '🚗 ') + esc(o.label), `data-to="${o.id}" ${o.veh && o.veh.res > s.res ? 'disabled title="Resiliência maior que a sua"' : ''}`, 'hot')).join('') : ''
        }</div>`;
      }
      if (S0.isGM) {
        html += `<div class="vd-row vd-gm">
          ${btn('damage', '−1 dano', 'data-n="1"')}${btn('damage', '−3 dano', 'data-n="3"')}
          ${btn('fix', '🔧 Consertar')}
          ${d.motor ? btn('fuel', '⛽ +1', 'data-n="1"') + btn('fuel', '⛽ −1', 'data-n="-1"') : ''}
          ${!driving && d.motor ? btn('engine', s.engine ? '⏻ Desligar motor' : '⏻ Ligar motor') : ''}
          ${!driving ? btn('horn',d.motor ? '📯 Buzina' : '🔔 Sino') : ''}
          ${btn('pilot','Assumir controle','title="Dirigir com as setas ou WASD sem trocar os passageiros"')}
          ${btn('remove', '🗑 Tirar do mapa')}
        </div>`;
      }
    } else if (parkable.length) {
      html += `<div class="vd-row vd-park"><span class="vd-hint">Seus veículos:</span>${parkable
        .map((i) => `<button type="button" class="vd-btn" data-act="park" data-item="${i.id}"><img class="vd-mini" src="${iconUrl(i.key)}" alt="" /> Estacionar ${esc(i.pt || i.name)}</button>`)
        .join('')}</div>`;
    }
    if (S0.isGM) {
      html += gmOpen
        ? `<div class="vd-row vd-spawn"><span class="vd-hint">Trazer veículo para o centro da tela:</span>${Object.entries(VEHICLES)
            .map(([k, d]) => `<button type="button" class="vd-btn" draggable="true" data-map-drag data-act="spawn" data-kind="${k}" title="${esc(d.note)}"><img class="vd-mini" src="${iconUrl(k)}" alt="" /> ${esc(d.pt)}</button>`)
            .join('')}${btn('gm', 'Fechar')}</div>`
        : `<div class="vd-row">${btn('gm', '🚗 Veículos')}</div>`;
    }
    dock.hidden = !html;
    // above the conflict dock when both show
    const tx = document.getElementById('tactics');
    dock.style.bottom = tx && !tx.hidden ? tx.offsetHeight + 18 + 'px' : '';
    dock.classList.toggle('gm-only', !v && !parkable.length);
    if (dock.dataset.html !== html) {
      dock.dataset.html = html;
      dock.innerHTML = html;
    }
  }

  dock.onclick = async (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    const S0 = S();
    const my = me();
    const v = (my && rideOf(S0.tokens, my)) || S0.tokens.find((t) => t.id === picked) || S0.tokens.find((t) => t.veh && my && besideVehicle(S0.sector, my, t));
    if (act === 'close') {
      picked = null;
      return render();
    }
    if (act === 'gm') {
      gmOpen = !gmOpen;
      return render();
    }
    if (act === 'spawn') {
      const c = viewCenterCell();
      const r = await mesa({ act: 'spawn', kind: b.dataset.kind, x: c.x, y: c.y });
      if (r?.ok) gmOpen = false;
      return render();
    }
    if (act === 'park') return mesa({ act: 'park', item: b.dataset.item });
    if (!v) return;
    if (act === 'pilot' && S0.isGM) {
      view.walker.pilot = v.id;
      return toast('Controle de '+v.label+' · use WASD ou as setas.');
    }
    if (act === 'flee') return send('mesa', { op: 'check', kind: 'flee', seq: S0.table.seq });
    if (act === 'ram') return send('mesa', { op: 'attack', kind: 'ram', to: b.dataset.to, seq: S0.table.seq });
    if (act === 'damage') return mesa({ act: 'damage', id: v.id, n: Number(b.dataset.n) });
    if (act === 'fix') return mesa({ act: 'set', id: v.id, fix: true });
    if (act === 'fuel') return mesa({ act: 'set', id: v.id, fuel: Math.max(0, v.veh.fuel + Number(b.dataset.n)) });
    if (act === 'remove') {
      if (!confirm('Tirar ' + v.label + ' do mapa?')) return;
      picked = null;
      return send('token:remove', { id: v.id });
    }
    const z = { act, id: v.id };
    if (S0.isGM && !my && ['board', 'leave', 'wheel', 'refuel'].includes(act)) return toast('Escolha a peça de um jogador.');
    return mesa(z);
  };

  // tapping a vehicle on the map shows its dock
  const inspect = view.api.inspect;
  view.api.inspect = (tk) => {
    if (tk?.veh) {
      picked = tk.id;
      sfx('tab');
      return render();
    }
    inspect?.(tk);
  };
  return { render };
}
