import { faceCamera } from './world3d/projection.js';
import { debris, muzzleLight, atmosphere } from './battle-light.js';
// Animations on the map for what the server already decided: the attack that
// was just resolved (melee lunge and slash, or a shot flying across), and the
// mutation that was just activated (each power has its own look and sound).
// Powers that leave a state behind (flying, camouflage, glow) are drawn from
// state.table.aura every frame. Everything is drawn in "sprite pixels" (1/16 of
// a square) so effects match the pixel-art tokens.
import { sfx } from './sfx.js';
import { mutationColor } from './mutation-art.js';
import { saurianAttack } from './saurian-fx.js';

const PX = 1 / 16; // one sprite pixel, in squares
const ease = {
  out: (k) => 1 - (1 - k) ** 3,
  in: (k) => k * k * k,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
};
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const rnd = (a, b) => a + Math.random() * (b - a);
const FLY = 0.55; // squares above the ground while flying

// how each mutation looks when used: [style, colour override]
// styles are the drawing routines below; most powers share one with their own colour
const STYLE = {
  'Asas de Inseto': { Voar: 'takeoff', 'A Voo em conflito': 'takeoff', Zumbido: 'buzz' },
  'Pernas de Rã': { Saltar: 'jump', 'A Salto em conflito': 'jump', Fuga: 'dash' },
  Velocista: { 'A Corrida': 'dash', Fuga: 'dash' },
  'Reflexos Extremos': { '*': 'blur' },
  'Quatro Braços': { '*': 'arms' },
  Pirocinese: { '*': 'fire' },
  'Sopro de Fogo': { '*': 'breath' },
  'Cuspe Ácido': { '*': 'acid' },
  Esporos: { '*': 'spores' },
  'Homem-Fera': { Garras: 'claws', Rugido: 'roar', '*': 'roar' },
  'Ímã Humano': { '*': 'magnet' },
  Insetóide: { 'Curar dano': 'heal', '*': 'shell' },
  Luminescência: { '*': 'flash' },
  Necrófago: { '*': 'bite' },
  Anfíbio: { Mordida: 'bite', '*': 'bubbles' },
  'Papa-Podridão': { '*': 'rot' },
  Parasita: { '*': 'tendril' },
  Titereiteiro: { '*': 'strings' },
  Patocinese: { 'Curar dúvida': 'heal', '*': 'psychic' },
  Telepatia: { '*': 'psychic' },
  'Terror Mental': { '*': 'psychic' },
  'Planta Humana': { Espinhos: 'thorns', '*': 'leaves' },
  Rastreador: { '*': 'sniff' },
  Reptiliano: { Hipnose: 'spiral', '*': 'camo' },
  Sonar: { '*': 'sonar' },
};
const SOUND = {
  takeoff: 'wings', buzz: 'wings', jump: 'jump', dash: 'dash', blur: 'dash', arms: 'swing', fire: 'flame', breath: 'flame',
  acid: 'acid', spores: 'spores', claws: 'slash', roar: 'roar', magnet: 'magnet', shell: 'shimmer', heal: 'heal', flash: 'shimmer',
  bite: 'hit', bubbles: 'bubbles', rot: 'rot', tendril: 'psychic', strings: 'psychic', psychic: 'psychic', thorns: 'vines',
  leaves: 'vines', sniff: 'dash', spiral: 'psychic', camo: 'shimmer', sonar: 'sonar', land: 'landing', end: 'cast',
};

export class CombatFx {
  constructor(view) {
    this.view = view;
    this.items = []; // effects drawn above the tokens: { start, dur, draw(ctx, k, now) }
    this.moves = []; // token offsets: { id, start, dur, fn(k) -> { dx, dy, lift, alpha, tilt } }
    this.reduce = matchMedia('(prefers-reduced-motion: reduce)');
  }
  get busy() {
    return this.items.length > 0 || this.moves.length > 0 || this.hasAura;
  }
  get hasAura() {
    const a = this.view.state?.table?.aura;
    return !!a && Object.keys(a).length > 0;
  }
  tok(id) {
    const t = this.view.state?.tokens.find((x) => x.id === id);
    if (!t) return null;
    const p = this.view.glidePos(id) || t;
    const cx = p.x + t.size/2, cy = p.y + t.size/2;
    const flying = this.view.state.table?.aura?.[id] === 'fly';
    const pos = this.view.world?.covil
      ? this.view.tokenAnchor(t,(t.veh ? .32 : .64) + (flying ? FLY : 0),p)
      : {x:cx,y:cy};
    return { t, ...pos, cx, cy, s:t.size };
  }
  // where a square is on screen, from -1 (left) to 1 (right), to pan the sound
  pan(x,y) {
    const v = this.view;
    const sx = v.project(x,y,0).x;
    return (sx / Math.max(1, v.c.clientWidth)) * 2 - 1;
  }
  get pace() { return this.view.state?.table?.fight ? this.view.battleSpeed || 1 : 1; }
  later(fn,ms) { setTimeout(fn,ms/this.pace); }
  add(dur, draw, delay = 0) {
    this.items.push({ start: performance.now() + delay/this.pace, dur: dur/this.pace, draw });
    this.view.dirty = true;
  }
  move(id, dur, fn, delay = 0) {
    this.moves.push({ id, start: performance.now() + delay/this.pace, dur: dur/this.pace, fn });
    this.view.dirty = true;
  }

  // compare two states and start what is new
  observe(prev, next) {
    if (!prev || this.reduce.matches) return;
    const fight = next.table?.fight || next.table?.outcome;
    const last = fight?.last, entry = fight?.recap?.at(-1);
    if (prev.table?.fight && entry && !prev.table.fight.recap?.some(row => row.id === entry.id)) {
      const strike = last?.id === entry.id;
      if (strike) this.attack(last,next);
      entry.changes.forEach(({to,loss,attr},i) => {
        if (strike && to === last.to && ['str','veh'].includes(attr)) return;
        const unit = this.tok(to);
        if (!unit || unit.t.hidden) return;
        const label = (loss > 0 ? '−' : '+') + Math.abs(loss) + ' ' + attr.toUpperCase();
        this.add(1300,(ctx,k,now,z)=>this.floatText(ctx,unit,label,loss>0?'#ff8a6a':'#acc55b',k,z),300+i*260);
      });
    }
    const fx = next.table?.fx;
    if (fx && fx.id !== prev.table?.fx?.id) this.power(fx);
  }

  // ---------- the token offset used by the map when drawing ----------
  offset(id, now) {
    let dx = 0,
      dy = 0,
      lift = 0,
      alpha = 1,
      tilt = 0,
      wings = 0;
    const aura = this.view.state?.table?.aura?.[id];
    if (aura === 'fly') {
      lift = FLY + Math.sin(now / 260 + id.length) * 0.05;
      wings = 1;
    }
    if (aura === 'camo') alpha = this.view.state.isGM || this.view.state.tokens.find((t) => t.id === id)?.owner === this.view.state.me ? 0.45 : 0.22;
    for (const m of this.moves) {
      if (m.id !== id || now < m.start) continue;
      const o = m.fn(clamp01((now - m.start) / m.dur));
      dx += o.dx || 0;
      dy += o.dy || 0;
      if (o.lift !== undefined) lift = o.lift;
      if (o.alpha !== undefined) alpha *= o.alpha;
      tilt += o.tilt || 0;
      if (o.wings) wings = o.wings;
    }
    return dx || dy || lift || alpha !== 1 || tilt || wings ? { dx, dy, lift, alpha, tilt, wings, glow: aura === 'glow' } : aura === 'glow' ? { dx, dy, lift, alpha, tilt, wings, glow: true } : null;
  }

  // ---------- attacks ----------
  attack(last, S) {
    // running someone down: the vehicle the driver sits in is what lunges
    const ram = last.kind === 'ram';
    const from = (ram && this.tok(last.from)?.t.ride) || last.from;
    const A = this.tok(from),
      D = this.tok(last.to);
    if (!A || !D || A.t.hidden || D.t.hidden) return;
    // Movement and facing stay on the ground plane. The projectile, debris
    // and hit text use the elevated screen positions from tok().
    const vx = D.cx - A.cx,
      vy = D.cy - A.cy,
      dist = Math.hypot(vx, vy) || 1,
      ux = vx / dist,
      uy = vy / dist;
    const sheet = A.t.owner ? S.sheets?.[A.t.owner] : S.table?.npc?.[A.t.id];
    const tool = sheet?.items?.find((i) => i.id === last.attack?.tool);
    const ranged = last.kind === 'shoot';
    this.view.world?.rigs.play(from,ranged?'shoot':'swing',(ranged?340:620)/this.pace,Math.atan2(ux,uy));
    const hit = last.hit,
      dmg = last.damage || 0;
    const panA = this.pan(A.x,A.y),
      panD = this.pan(D.x,D.y);
    // Saurians hiss, thrust, whip their tails, roar (saurian-fx.js)
    saurianAttack(this, last, A, D, ux, uy);
    if (!ranged) {
      // wind up, lunge, slash, come back
      this.move(from, 620, (k) => {
        const p = k < 0.22 ? -0.14 * ease.out(k / 0.22) : k < 0.42 ? -0.14 + 0.62 * ease.in((k - 0.22) / 0.2) : 0.48 * (1 - ease.inOut((k - 0.42) / 0.58));
        return { dx: ux * p, dy: uy * p };
      });
      if (ram) this.later(() => sfx('backfire', panA), 60);
      else this.later(() => sfx('swing', panA), 120);
      if (ram && last.hit) this.later(() => sfx('crash', panD), 260);
      if (!ram) this.add(260, (ctx, k) => this.slash(ctx, D, ux, uy, k, tool?.key), 230);
      this.impact(last, D, ux, uy, hit, dmg, 280, panD);
    } else {
      const kindShot = tool?.key === 'bow' || tool?.key === 'crossbow' ? 'arrow' : tool?.key === 'flamer' ? 'flame' : 'bullet';
      const travel = kindShot === 'flame' ? 420 : Math.min(420, 90 + dist * 28);
      // recoil
      this.move(last.from, 220, (k) => {
        const kick = kindShot === 'bullet' ? .16 : .06;
        const p = -kick * (k < .18 ? ease.out(k/.18) : (1-k)**2/.82**2);
        return { dx: ux * p, dy: uy * p };
      });
      sfx(kindShot === 'arrow' ? 'arrow' : kindShot === 'flame' ? 'flame' : 'shot', panA);
      if (kindShot !== 'arrow') this.add(120, (ctx, k) => this.muzzle(ctx, A, ux, uy, k));
      // a miss flies past the target, slightly off line
      const off = hit ? 0 : (Math.random() < 0.5 ? -1 : 1) * 0.6;
      const contact = {x:D.x-uy*off,y:D.y+ux*off};
      this.add(travel, (ctx,k)=>this.projectile(ctx,A,contact.x,contact.y,ux,uy,k,kindShot));
      if (!hit && kindShot !== 'flame') {
        // Continue through the miss along the same bearing as the incoming shot.
        const dx = contact.x-A.x-ux*.4, dy = contact.y-A.y-uy*.4;
        const extra = 2.2/Math.max(.5,Math.hypot(dx,dy));
        this.add(Math.min(240,travel*extra),(ctx,k)=>{
          ctx.save();
          ctx.globalAlpha=1-k;
          this.projectile(ctx,A,contact.x+dx*extra*k,contact.y+dy*extra*k,ux,uy,1,kindShot);
          ctx.restore();
        },travel);
      }
      this.impact(last, D, ux, uy, hit, dmg, travel, panD, off);
    }
  }
  impact(last, D, ux, uy, hit, dmg, at, pan, off = .56) {
    const reaction = hit ? (dmg ? 'hit' : 'block') : 'dodge';
    this.view?.world?.rigs.play(last.to, reaction, (hit ? 420 : 380) / this.pace,
      undefined, Math.max(0, at - (hit ? 0 : 95)) / this.pace);
    const kind = !hit ? 'dust' : dmg ? 'wound' : 'metal';
    const contact = hit ? D : {...D,x:D.x-uy*off,y:D.y+ux*off};
    this.add(510,(ctx,k)=>debris(ctx,contact,ux,uy,k,kind),at);
    if (hit) {
      this.later(() => sfx(dmg ? 'hit' : 'block', pan, Math.min(1.5, 0.7 + dmg * 0.25)), at);
      // knocked back and shaking, with a red flash
      this.move(last.to, 420, (k) => {
        const p = (dmg ? Math.min(.38,.16+.06*dmg) : .08) * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k);
        const shake = Math.sin(k * 60) * 0.05 * (1 - k);
        return { dx: ux * p + shake, dy: uy * p, flash: k < 0.35 };
      }, at);
      this.add(360, (ctx, k) => this.sparks(ctx, D, ux, uy, k, dmg ? '#ff5a3c' : '#e8dcc4'), at);
    } else {
      this.later(() => sfx('miss', pan), at);
      // dodges to the side
      this.move(last.to, 380, (k) => {
        const p = -Math.sign(off) * .32 * Math.sin(Math.PI * Math.sqrt(k));
        return { dx: -uy * p, dy: ux * p };
      }, Math.max(0,at - 95));
    }
    const text = hit ? (dmg ? '−' + dmg + (D.t.veh ? ' VEÍCULO' : ' FORÇA') : 'BLOQUEOU') : 'ERROU';
    this.add(1300, (ctx, k, now, z) => this.floatText(ctx, D, text, hit ? (dmg ? '#ff8a6a' : '#e8dcc4') : '#bcf3c9', k, z), at);
    const s = this.view.state;
    const sheet = D.t.owner ? s.sheets?.[D.t.owner] : s.table?.npc?.[D.t.id];
    const out = sheet?.attrs ? Object.keys(sheet.attrs).some((k) => sheet.attrs[k] > 0 && sheet.attrs[k] <= sheet.dmg[k]) : sheet?.status === 'Acabado';
    if (hit && dmg && out) {
      this.later(() => sfx('down'), at + 250);
      this.move(last.to, 700, (k) => ({ tilt: ease.out(k) * 0.35, alpha: 1 - 0.3 * k }), at + 200);
    }
  }

  // ---------- drawing helpers (world units: squares) ----------
  square(ctx, x, y, size, color) {
    ctx.fillStyle = color;
    const p = size * PX;
    ctx.fillRect(Math.round(x / PX) * PX - p / 2, Math.round(y / PX) * PX - p / 2, p, p);
  }
  slash(ctx, D, ux, uy, k, key) {
    // a crescent of pixel blocks sweeping across the target
    const a0 = Math.atan2(uy, ux) - 1.4,
      sweep = 2.8 * ease.out(k);
    const r = 0.55 * D.s;
    const col = key === 'club' || key === 'scrapclub' ? '#f2e7cc' : '#fff6d0';
    for (let i = 0; i < 14; i++) {
      const a = a0 + (sweep * i) / 13;
      const fade = i / 13;
      ctx.globalAlpha = (1 - k) * (0.35 + 0.65 * fade);
      this.square(ctx, D.x + Math.cos(a) * r, D.y + Math.sin(a) * r, 2.2, col);
      this.square(ctx, D.x + Math.cos(a) * (r - 0.09), D.y + Math.sin(a) * (r - 0.09), 1.4, '#ffcb5c');
    }
    ctx.globalAlpha = 1;
  }
  muzzle(ctx, A, ux, uy, k) {
    muzzleLight(ctx,A,ux,uy,k);
    const x = A.x + ux * 0.55 * A.s,
      y = A.y + uy * 0.55 * A.s;
    ctx.globalAlpha = 1 - k;
    for (let i = 0; i < 7; i++) this.square(ctx, x + ux * i * PX * 1.5 + rnd(-1, 1) * PX * 2, y + uy * i * PX * 1.5 + rnd(-1, 1) * PX * 2, 2, i < 3 ? '#fff6d0' : '#ffb347');
    ctx.globalAlpha = 1;
  }
  projectile(ctx, A, ex, ey, ux, uy, k, kind) {
    const sx = A.x + ux * 0.4,
      sy = A.y + uy * 0.4;
    const kk = kind === 'flame' ? ease.out(k) : k;
    const x = sx + (ex - sx) * kk,
      y = sy + (ey - sy) * kk;
    if (kind === 'flame') {
      for (let i = 0; i < 10; i++) {
        const t = Math.max(0, kk - i * 0.05);
        ctx.globalAlpha = (1 - i / 10) * (1 - k * 0.5);
        this.square(ctx, sx + (ex - sx) * t + rnd(-1, 1) * 0.08, sy + (ey - sy) * t + rnd(-1, 1) * 0.08, 3 - i * 0.2, i < 3 ? '#fff0a0' : i < 6 ? '#ff9a3c' : '#c4372a');
      }
    } else if (kind === 'arrow') {
      ctx.globalAlpha = 1;
      for (let i = 0; i < 6; i++) this.square(ctx, x - ux * i * PX * 1.2, y - uy * i * PX * 1.2, 1.3, i ? '#8a6a3a' : '#d8d0c0');
      this.square(ctx, x - ux * 6 * PX * 1.2, y - uy * 6 * PX * 1.2, 2, '#e8dcc4');
    } else {
      // a bright tracer with a fading tail
      for (let i = 0; i < 8; i++) {
        ctx.globalAlpha = 1 - i / 8;
        this.square(ctx, x - ux * i * PX * 1.6, y - uy * i * PX * 1.6, i ? 1.2 : 2, i < 2 ? '#fff6d0' : '#ffcb5c');
      }
    }
    ctx.globalAlpha = 1;
  }
  sparks(ctx, D, ux, uy, k, color) {
    const seed = 9;
    for (let i = 0; i < 12; i++) {
      const a = Math.atan2(uy, ux) + ((i * 2.399 + seed) % 2.6) - 1.3;
      const r = 0.1 + ease.out(k) * (0.35 + (i % 4) * 0.08);
      ctx.globalAlpha = 1 - k;
      this.square(ctx, D.x + Math.cos(a) * r, D.y + Math.sin(a) * r - k * 0.1, i % 3 ? 1.5 : 2.2, i % 2 ? color : '#fff6d0');
    }
    ctx.globalAlpha = 1;
  }
  floatText(ctx, D, text, color, k, z) {
    const g = this.view.g;
    ctx.save();
    const lift = this.view.state?.table?.aura?.[D.t.id] === 'fly' ? FLY * D.s : 0;
    if (this.view.world?.covil) {
      faceCamera(ctx,D.x,D.y);
      ctx.translate(0,-.8*D.s-ease.out(k)*.6);
    } else ctx.translate(D.x, D.y - 0.6 * D.s - lift - ease.out(k) * 0.6);
    ctx.scale(1 / (z * g), 1 / (z * g));
    const pop = k < 0.12 ? 1 + (1 - k / 0.12) * 0.8 : 1;
    ctx.scale(pop, pop);
    ctx.font = "700 15px 'Silkscreen', monospace";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = Math.min(1, (1 - k) * 3);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#120f0b';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  ring(ctx, x, y, r, color, k, width = 1.5) {
    const n = Math.max(12, Math.round(r * 40));
    ctx.globalAlpha = 1 - k;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.square(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75, width, color);
    }
    ctx.globalAlpha = 1;
  }
  burst(ctx, x, y, k, color, n = 16, reach = 0.7, up = 0) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.399;
      const r = ease.out(k) * reach * (0.5 + ((i * 7) % 10) / 20);
      ctx.globalAlpha = 1 - k;
      this.square(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75 - up * k, i % 3 ? 1.4 : 2.2, i % 4 ? color : '#fff6d0');
    }
    ctx.globalAlpha = 1;
  }

  // ---------- mutations ----------
  power(fx) {
    const A = this.tok(fx.token);
    if (!A) return;
    const T = (fx.to && fx.to !== fx.token && this.tok(fx.to)) || null;
    const style = fx.effect === 'Pousar' ? 'land' : fx.effect === 'Encerrar' ? 'end' : STYLE[fx.key]?.[fx.effect] || STYLE[fx.key]?.['*'] || 'generic';
    const color = mutationColor(fx.key) || '#aeb969';
    sfx(SOUND[style] || 'cast', this.pan(A.x,A.y));
    if (style !== 'land' && style !== 'end') {
      // the mutation's name flashes over the mutant in its colour
      this.add(1400, (ctx, k, now, z) => this.floatText(ctx, A, fx.key.toUpperCase(), color, k, z));
      this.add(500, (ctx, k) => this.ring(ctx, A.x, A.y + 0.3 * A.s, 0.2 + k * 0.6 * A.s, color, k));
    }
    if (fx.mis) {
      this.later(() => sfx('mishap'), 500);
      this.move(fx.token, 600, (k) => ({ dx: Math.sin(k * 80) * 0.04 * (1 - k), alpha: k < 0.5 && Math.floor(k * 20) % 2 ? 0.4 : 1 }), 400);
    }
    const tgt = T || A;
    const vx = tgt.x - A.x,
      vy = tgt.y - A.y,
      d = Math.hypot(vx, vy) || 1,
      ux = vx / d,
      uy = vy / d;
    const go = {
      takeoff: () => {
        // wings beat faster and the mutant rises off the ground
        this.move(fx.token, 900, (k) => ({ lift: FLY * ease.back(k), wings: 1 + (1 - k) }));
        this.add(600, (ctx, k) => this.ring(ctx, A.x, A.y + 0.4 * A.s, 0.25 + k * 0.6, '#cbb98a', k, 2));
        this.add(600, (ctx, k) => this.burst(ctx, A.x, A.y + 0.4 * A.s, k, '#a89a72', 12, 0.6));
      },
      land: () => {
        this.move(fx.token, 450, (k) => ({ lift: FLY * (1 - ease.in(k)) }));
        this.later(() => sfx('landing'), 380);
        this.add(500, (ctx, k) => this.ring(ctx, A.x, A.y + 0.4 * A.s, 0.2 + k * 0.6, '#cbb98a', k, 2), 380);
      },
      end: () => this.move(fx.token, 400, (k) => ({ alpha: 0.4 + 0.6 * k })),
      buzz: () => {
        for (let i = 0; i < 3; i++) this.add(700, (ctx, k) => this.ring(ctx, A.x, A.y, 0.3 + k * 1.6, '#7fc8a9', k), i * 160);
      },
      jump: () => {
        this.move(fx.token, 700, (k) => ({ lift: Math.sin(Math.PI * k) * 1.1, dx: 0 }));
        this.later(() => sfx('landing'), 650);
        this.add(500, (ctx, k) => this.ring(ctx, A.x, A.y + 0.4 * A.s, 0.2 + k * 0.7, '#5ac85a', k, 2), 650);
      },
      dash: () => {
        // afterimages trailing behind and speed lines
        this.move(fx.token, 500, (k) => ({ dx: Math.sin(Math.PI * k) * 0.25 * -ux, dy: Math.sin(Math.PI * k) * 0.25 * -uy }));
        this.add(600, (ctx, k) => {
          for (let i = 0; i < 9; i++) {
            const y = A.y - 0.4 + i * 0.1;
            const len = 0.3 + ((i * 5) % 7) * 0.08;
            ctx.globalAlpha = (1 - k) * 0.8;
            for (let j = 0; j < len / PX; j += 2) this.square(ctx, A.x - 0.5 - k * 0.6 - j * PX, y, 1, '#f2e7cc');
          }
          ctx.globalAlpha = 1;
        });
        this.ghosts(fx.token, A, 0.3, color);
      },
      blur: () => this.ghosts(fx.token, A, 0.22, color, 4),
      arms: () => {
        this.ghosts(fx.token, A, 0.18, color, 2, true);
        this.add(500, (ctx, k) => this.slash(ctx, A, 1, 0, k));
        this.add(500, (ctx, k) => this.slash(ctx, A, -1, 0, k), 120);
      },
      fire: () => {
        this.add(1000, (ctx, k) => this.flames(ctx, tgt.x, tgt.y + 0.2, k, 1));
      },
      breath: () => {
        this.add(800, (ctx, k) => {
          for (let i = 0; i < 26; i++) {
            const t = clamp01(k * 1.4 - i * 0.03);
            if (!t) continue;
            const spread = (((i * 7) % 9) - 4) * 0.05 * t * 3;
            ctx.globalAlpha = (1 - t) * (1 - k * 0.3);
            this.square(ctx, A.x + vx * t * (T ? 1 : 0) + ux * 1.5 * t * (T ? 0 : 1) - uy * spread, A.y + vy * t * (T ? 1 : 0) + uy * 1.5 * t * (T ? 0 : 1) + ux * spread, 3 - t * 1.5, t < 0.3 ? '#fff0a0' : t < 0.6 ? '#ff9a3c' : '#c4372a');
          }
          ctx.globalAlpha = 1;
        });
        if (T) this.add(800, (ctx, k) => this.flames(ctx, T.x, T.y + 0.2, k, 0.7), 350);
      },
      acid: () => {
        const dur = 450;
        this.add(dur, (ctx, k) => {
          const x = A.x + vx * k,
            y = A.y + vy * k - Math.sin(Math.PI * k) * 0.8;
          this.square(ctx, x, y, 3, '#9dff5a');
          this.square(ctx, x - ux * PX * 2, y - uy * PX * 2, 2, '#5fae2a');
        });
        this.add(900, (ctx, k) => {
          this.burst(ctx, tgt.x, tgt.y + 0.2, k, '#9dff5a', 14, 0.5);
          ctx.globalAlpha = (1 - k) * 0.6;
          for (let i = 0; i < 6; i++) this.square(ctx, tgt.x + (i - 3) * 0.07, tgt.y - 0.2 - k * (0.3 + (i % 3) * 0.1), 1.5, '#d8ffb0');
          ctx.globalAlpha = 1;
        }, dur);
      },
      spores: () => {
        this.add(1600, (ctx, k) => {
          for (let i = 0; i < 26; i++) {
            const a = i * 2.399 + k * 1.5;
            const r = ease.out(k) * (0.4 + ((i * 13) % 10) / 10);
            ctx.globalAlpha = (1 - k) * 0.8;
            this.square(ctx, tgt.x + Math.cos(a) * r, tgt.y + Math.sin(a) * r * 0.7 - k * 0.3, i % 3 ? 2 : 3, i % 2 ? '#b6c45a' : '#e2e8a0');
          }
          ctx.globalAlpha = 1;
        });
      },
      claws: () => {
        this.move(fx.token, 400, (k) => ({ dx: ux * 0.3 * Math.sin(Math.PI * k), dy: uy * 0.3 * Math.sin(Math.PI * k) }));
        for (let j = 0; j < 3; j++)
          this.add(260, (ctx, k) => {
            for (let i = 0; i < 9; i++) {
              ctx.globalAlpha = 1 - k;
              this.square(ctx, tgt.x - 0.3 + j * 0.2 + i * 0.05 * ease.out(k) * 1.5, tgt.y - 0.35 + i * 0.08 * ease.out(k) * 1.5, 1.6, '#ffd0a0');
            }
            ctx.globalAlpha = 1;
          }, 120 + j * 60);
      },
      roar: () => {
        this.move(fx.token, 600, (k) => ({ dx: Math.sin(k * 70) * 0.03 * (1 - k) }));
        for (let i = 0; i < 3; i++) this.add(700, (ctx, k) => this.ring(ctx, A.x, A.y, 0.4 + k * 2.2, '#d8874a', k, 2.2), i * 150);
      },
      magnet: () => {
        for (let i = 0; i < 4; i++) this.add(800, (ctx, k) => this.ring(ctx, A.x, A.y, 0.25 + k * 1.2, i % 2 ? '#5a8ad8' : '#c85050', k), i * 140);
        if (T) this.add(800, (ctx, k) => this.beam(ctx, A, T, k, '#c85050', 0.06), 200);
      },
      shell: () => {
        this.add(900, (ctx, k) => {
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + k;
            ctx.globalAlpha = Math.sin(Math.PI * k);
            for (let j = 0; j < 5; j++) {
              const b = a + (j / 5) * (Math.PI / 3);
              this.square(ctx, A.x + Math.cos(b) * 0.55, A.y + Math.sin(b) * 0.5, 2, '#b4d06a');
            }
          }
          ctx.globalAlpha = 1;
        });
      },
      heal: () => {
        this.add(1200, (ctx, k) => {
          for (let i = 0; i < 10; i++) {
            const x = tgt.x + (((i * 7) % 10) / 10 - 0.5) * 0.8,
              y = tgt.y + 0.3 - ((k * 1.2 + i * 0.1) % 1) * 0.9;
            ctx.globalAlpha = (1 - k) * 0.9;
            this.square(ctx, x, y, 1.4, '#b6f07a');
            this.square(ctx, x + PX * 1.4, y, 1.4, '#b6f07a');
            this.square(ctx, x - PX * 1.4, y, 1.4, '#b6f07a');
            this.square(ctx, x, y + PX * 1.4, 1.4, '#b6f07a');
            this.square(ctx, x, y - PX * 1.4, 1.4, '#b6f07a');
          }
          ctx.globalAlpha = 1;
        });
      },
      flash: () => {
        this.add(700, (ctx, k) => {
          const r = 0.4 + ease.out(k) * 2.2;
          const g = ctx.createRadialGradient(A.x, A.y, 0, A.x, A.y, r);
          g.addColorStop(0, `rgba(255,244,190,${0.85 * (1 - k)})`);
          g.addColorStop(1, 'rgba(255,244,190,0)');
          ctx.fillStyle = g;
          ctx.fillRect(A.x - r, A.y - r, r * 2, r * 2);
          this.burst(ctx, A.x, A.y, k, '#f0d060', 20, 1.2);
        });
      },
      bite: () => {
        this.add(450, (ctx, k) => {
          const open = 0.25 * (1 - ease.in(k));
          for (let i = 0; i < 5; i++) {
            ctx.globalAlpha = 1 - k * 0.6;
            this.square(ctx, tgt.x - 0.2 + i * 0.1, tgt.y - open - 0.05, 2, '#fff6d0');
            this.square(ctx, tgt.x - 0.2 + i * 0.1, tgt.y + open + 0.05, 2, '#fff6d0');
          }
          ctx.globalAlpha = 1;
        });
        this.add(400, (ctx, k) => this.sparks(ctx, tgt, ux, uy, k, '#a05a5a'), 380);
      },
      bubbles: () => {
        this.add(1200, (ctx, k) => {
          for (let i = 0; i < 12; i++) {
            const y = A.y + 0.3 - ((k * 1.3 + i * 0.08) % 1) * 1;
            ctx.globalAlpha = 1 - k;
            this.ring(ctx, A.x + Math.sin(i * 3 + k * 6) * 0.3, y, 0.04 + (i % 3) * 0.02, '#8ad0f0', k, 1);
          }
          ctx.globalAlpha = 1;
        });
      },
      rot: () => {
        this.add(1300, (ctx, k) => {
          for (let i = 0; i < 18; i++) {
            const a = i * 2.399 - k * 4;
            const r = (1 - ease.inOut(k)) * (0.5 + (i % 5) * 0.15);
            ctx.globalAlpha = Math.sin(Math.PI * k);
            this.square(ctx, A.x + Math.cos(a) * r, A.y + Math.sin(a) * r * 0.7, 2, i % 2 ? '#7a9a3a' : '#c4d070');
          }
          ctx.globalAlpha = 1;
        });
      },
      tendril: () => {
        if (T) this.add(1100, (ctx, k) => this.beam(ctx, A, T, k, '#c25bb0', 0.12, true));
        else this.add(900, (ctx, k) => this.burst(ctx, A.x, A.y, k, '#c25bb0', 14, 0.6));
      },
      strings: () => {
        if (T)
          this.add(1300, (ctx, k) => {
            for (let i = -1; i <= 1; i++) this.beam(ctx, { x: T.x + i * 0.2, y: T.y - 1.4 }, { x: T.x + i * 0.2, y: T.y - 0.2 }, k, '#e8dcc4', 0.02);
          });
        this.add(1100, (ctx, k) => this.beam(ctx, A, tgt, k, '#c9a0e8', 0.03));
      },
      psychic: () => {
        for (let i = 0; i < 4; i++)
          this.add(900, (ctx, k) => {
            const x = A.x + (tgt.x - A.x) * ease.out(k),
              y = A.y + (tgt.y - A.y) * ease.out(k);
            this.ring(ctx, x, y, 0.2 + Math.sin(Math.PI * k) * 0.35, color, k);
          }, i * 140);
      },
      spiral: () => {
        this.add(1300, (ctx, k) => {
          for (let i = 0; i < 40; i++) {
            const a = i * 0.45 + k * 8;
            const r = i * 0.016;
            ctx.globalAlpha = (1 - k) * (i / 40);
            this.square(ctx, tgt.x + Math.cos(a) * r, tgt.y - 0.2 + Math.sin(a) * r, 1.5, i % 2 ? '#a8e050' : '#e8dcc4');
          }
          ctx.globalAlpha = 1;
        });
      },
      camo: () => this.move(fx.token, 700, (k) => ({ alpha: 1 - 0.6 * ease.out(k) })),
      thorns: () => {
        this.add(800, (ctx, k) => {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            const r = 0.3 + ease.back(Math.min(1, k * 2)) * 0.35;
            ctx.globalAlpha = 1 - clamp01((k - 0.6) / 0.4);
            for (let j = 0; j < 3; j++) this.square(ctx, A.x + Math.cos(a) * (r - j * 0.07), A.y + Math.sin(a) * (r - j * 0.07) * 0.8, 2 - j * 0.4, j ? '#3f6a2a' : '#9ad06a');
          }
          ctx.globalAlpha = 1;
        });
      },
      leaves: () => {
        this.add(1300, (ctx, k) => {
          for (let i = 0; i < 14; i++) {
            const a = i * 2.399 + k * 5;
            const r = 0.2 + ease.out(k) * 0.7;
            ctx.globalAlpha = 1 - k;
            this.square(ctx, A.x + Math.cos(a) * r, A.y + Math.sin(a) * r * 0.7 - k * 0.4, 2, i % 2 ? '#6ab04a' : '#a8d870');
          }
          ctx.globalAlpha = 1;
        });
      },
      sniff: () => {
        for (let i = 0; i < 6; i++)
          this.add(900, (ctx, k) => {
            ctx.globalAlpha = Math.sin(Math.PI * k);
            const x = A.x + Math.cos(i * 1.1) * (0.8 + i * 0.25),
              y = A.y + Math.sin(i * 1.1) * (0.6 + i * 0.2);
            this.square(ctx, x, y, 2, '#d8b46a');
            this.square(ctx, x + PX * 3, y + PX * 2, 1.4, '#d8b46a');
            ctx.globalAlpha = 1;
          }, i * 110);
      },
      sonar: () => {
        for (let i = 0; i < 4; i++) this.add(900, (ctx, k) => this.ring(ctx, A.x, A.y, 0.3 + k * 2.6, '#9ad8e8', k), i * 220);
      },
      generic: () => this.add(900, (ctx, k) => this.burst(ctx, tgt.x, tgt.y, k, color, 18, 0.8, 0.3)),
    };
    (go[style] || go.generic)();
  }
  flames(ctx, x, y, k, size) {
    for (let i = 0; i < 22; i++) {
      const life = (k * 2.2 + i * 0.13) % 1;
      const px = x + (((i * 7) % 11) / 11 - 0.5) * 0.7 * size + Math.sin(life * 9 + i) * 0.04;
      const py = y - life * 0.9 * size;
      ctx.globalAlpha = (1 - life) * (1 - clamp01((k - 0.7) / 0.3));
      this.square(ctx, px, py, 3 - life * 2, life < 0.3 ? '#fff0a0' : life < 0.6 ? '#ff9a3c' : '#c4372a');
    }
    ctx.globalAlpha = 1;
  }
  beam(ctx, A, B, k, color, wave = 0.08, grow = false) {
    const n = 30,
      reach = grow ? ease.out(Math.min(1, k * 2)) : 1;
    ctx.globalAlpha = 1 - clamp01((k - 0.7) / 0.3);
    const dx = B.x - A.x,
      dy = B.y - A.y,
      d = Math.hypot(dx, dy) || 1;
    for (let i = 0; i <= n * reach; i++) {
      const t = i / n;
      const w = Math.sin(t * 14 + k * 20) * wave;
      this.square(ctx, A.x + dx * t - (dy / d) * w, A.y + dy * t + (dx / d) * w, 1.6, color);
    }
    ctx.globalAlpha = 1;
  }
  // translucent copies of the token drawn beside it for a moment
  ghosts(id, A, gap, color, n = 3, sides = false) {
    this.add(500, (ctx, k) => {
      const v = this.view;
      const t = A.t;
      for (let i = 1; i <= n; i++) {
        const off = sides ? (i % 2 ? -1 : 1) * gap * Math.ceil(i / 2) : -gap * i;
        ctx.globalAlpha = (1 - k) * (0.5 - i * 0.08);
        v.drawSprite?.(t, (A.x - t.size / 2 + off) * v.g, (A.y - t.size / 2) * v.g, v.g * t.size);
      }
      ctx.globalAlpha = 1;
    });
  }

  // auras drawn under the token (ground shadow while flying, a glow)
  drawUnder(ctx, g, now) {
    atmosphere(ctx,this.view,now);
    const aura = this.view.state?.table?.aura;
    if (!aura) return;
    ctx.save();
    for (const [id, kind] of Object.entries(aura)) {
      const A = this.tok(id);
      if (!A) continue;
      if (kind === 'glow') {
        const r = 1.6 + Math.sin(now / 300) * 0.08;
        const gr = ctx.createRadialGradient(A.x * g, A.y * g, 0, A.x * g, A.y * g, r * g);
        gr.addColorStop(0, 'rgba(255,236,150,0.45)');
        gr.addColorStop(1, 'rgba(255,236,150,0)');
        ctx.fillStyle = gr;
        ctx.fillRect((A.x - r) * g, (A.y - r) * g, 2 * r * g, 2 * r * g);
      }
    }
    ctx.restore();
  }
  // effects above the tokens, then forget finished ones
  drawOver(ctx, g, z, now) {
    this.moves = this.moves.filter((m) => now < m.start + m.dur);
    if (!this.items.length) return;
    ctx.save();
    ctx.scale(g, g);
    ctx.imageSmoothingEnabled = false;
    this.items = this.items.filter((it) => {
      if (now < it.start) return true;
      const k = (now - it.start) / it.dur;
      if (k >= 1) return false;
      try {
        it.draw(ctx, k, now, z);
      } catch {
        return false;
      }
      return true;
    });
    ctx.restore();
  }
}
