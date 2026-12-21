import { screenStep } from './world3d/projection.js';
// Walking with the keyboard (arrows / WASD) or an on-screen joystick (touch).
// The token goes square by square in eight directions, gliding between squares,
// and keeps going while the key or stick is held. Each square is one step the
// server checks with the same rules as a drag (walls, taken squares, combat
// manoeuvres, sight, El Tigre); our own steps are drawn ahead of its answer.
import { intent, stickKeys, stride } from './exploration.js';
import { fits, effective, campGround, blockedBy } from '/shared/sector-rules.js';
import { VEHICLES, floats } from './vehicles-data.js';
import { canTraverse } from './saurian-height.js';

export const STEP_MS = 250; // per square on foot: four squares a second
export const VEH_STEP_MS = 95; // at the wheel: about ten squares a second
// how long one square takes for this token (and whoever rides along);
// boats set their own pace in vehicles-data.js (step)
export function stepMs(tok, tokens = []) {
  const v = tok?.veh ? tok : tok?.ride && tokens.find((t) => t.id === tok.ride);
  if (!v?.veh) return STEP_MS;
  return VEHICLES[v.veh.kind]?.step || VEH_STEP_MS;
}
const KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};


export class Walker {
  constructor(view) {
    this.view = view;
    this.held = []; // keys down, the newest last
    this.stick = null; // joystick direction
    this.pilot = null; // the token last grabbed; else our own
    this.cell = null; // our step not yet confirmed: { id, x, y, dir }
    this.inflight = 0;
    this.next = 0;
    this.stuck = false; // refused: wait for a fresh press
    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    this.pressed = new Map();
    addEventListener('blur', () => this.cancel());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.cancel(); });
    document.addEventListener('focusin', e => {
      if (e.target.closest?.('input, textarea, select, [contenteditable], dialog')) this.cancel();
    });
    this.stickUi();
  }

  get dir() {
    return (this.stick || this.held).at(-1) || null;
  }

  visible() {
    return !!this.view.c.offsetParent && this.view.c.clientWidth > 0;
  }

  // the token the keys move: the one last grabbed, else the player's own character.
  // At the wheel, the keys steer the vehicle.
  token() {
    const s = this.view.state;
    if (!s) return null;
    const mine = (t) => s.isGM || t.owner === s.me || t.handler === s.me;
    const t = s.tokens.find((t) => t.id === this.pilot && (mine(t) || t.veh)) || (!s.isGM && s.tokens.find((t) => t.owner === s.me)) || null;
    if (t?.veh) return s.isGM || s.tokens.find((x) => x.id === t.veh.driver)?.owner === s.me ? t : null;
    const car = t?.ride && s.tokens.find((v) => v.id === t.ride);
    return car ? (car.veh?.driver === t.id ? car : t) : t;
  }

  cancel() {
    this.pressed.clear();
    this.held = [];
    this.resetStick?.();
    this.stuck = false;
  }

  key(e, down) {
    const d = KEYS[e.code];
    if (!d) return;
    if (!down) {
      this.pressed.delete(e.code);
      this.held = [...new Set(this.pressed.values())];
      this.stuck = false;
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector('dialog[open]')) return;
    if (e.target?.closest?.('input, textarea, select, [contenteditable="true"], dialog') || !this.visible() || !this.token()) return;
    e.preventDefault();
    this.pressed.set(e.code, d);
    if (!this.held.includes(d)) {
      this.held.push(d);
      this.stuck = false;
    }
  }

  // our position while our steps are on their way to the server
  owns(id, t) {
    const c = this.cell;
    // riders go where our predicted vehicle goes
    return c && (c.id === id || (t?.ride && t.ride === c.id)) && (this.inflight > 0 || performance.now() < this.next) ? { x: c.x, y: c.y, dir: c.dir } : null;
  }

  // a drag takes over from the keys
  dropped(id) {
    if (this.cell?.id === id) this.cell = null;
    this.view.glides.delete(id);
  }

  // could the token stand on (x, y)? The server has the last word.
  free(t, x, y) {
    const s = this.view.state, { cols, rows } = s.map;
    if (x < 0 || y < 0 || x > cols - t.size || y > rows - t.size) return false;
    const sec = s.sector;
    if (sec && VEHICLES[t.veh?.kind]?.water) return floats(sec.tiles, cols, rows, x, y, t.size) && (s.isGM || !blockedBy(s.tokens, t, x, y));
    if (sec && !fits(effective(sec.tiles, cols, sec.walls, campGround(sec)), cols, rows, x, y, t.size)) return false;
    if (sec && !canTraverse(sec, t.x, t.y, x, y, t.size)) return false;
    return s.isGM || !blockedBy(s.tokens, t, x, y);
  }

  tick(now) {
    this.showStick();
    if (this.cell && !this.inflight && now >= this.next + 60) this.cell = null;
    const direction = this.dir;
    if (!direction || this.stuck || !this.view.state || now < this.next || this.inflight >= 2) return;
    const tok = this.token();
    if (!tok || !this.visible() || document.querySelector('dialog[open]')) return this.cancel();
    if (this.view.world?.tween || this.view.drag || this.view.pinch) return;
    const diagonal = !tok.veh && !tok.ride && !this.view.state.table?.fight;
    const raw = intent(this.held, this.stick, diagonal || !!this.view.world);
    const input = this.view.world ? screenStep(raw, this.view.world.turn, diagonal) : raw;
    const step = stride(input, (x,y) => this.free(tok,tok.x+x,tok.y+y));
    const d = step?.dir || input.dir;
    const turned = tok.dir !== d;
    tok.dir = d;
    this.view.dirty = true;
    // held by roots (or anything that blocks): the server would refuse every step
    if (!this.view.state.isGM && tok.effects?.some((e) => e.blocks)) {
      this.view.api.notice?.('Você está preso! Use "Soltar-se" (gasta uma ação).');
      this.stuck = true;
      return;
    }
    if (!step) {
      // bump: just face that way
      if (turned) this.send(tok, tok.x, tok.y, d);
      this.next = now + 120;
      return;
    }
    const nx = tok.x + step.dx, ny = tok.y + step.dy;
    const duration = stepMs(tok, this.view.state.tokens) * Math.hypot(step.dx,step.dy);
    // keep the beat: a step that follows another starts when that one ended,
    // not at the next frame, so a steady walk has no hitch between squares
    const at = this.cell && now - this.next < 50 ? this.next : now;
    this.view.glideFrom(tok.id, tok.x, tok.y, at, duration);
    // whoever rides along goes too (the camera and the light follow them)
    if (tok.veh)
      for (const r of this.view.state.tokens) if (r.ride === tok.id) {
        this.view.glideFrom(r.id, r.x, r.y, at);
        r.x = nx;
        r.y = ny;
      }
    tok.x = nx;
    tok.y = ny;
    this.cell = { id: tok.id, x: nx, y: ny, dir: d };
    this.next = at + duration;
    this.send(tok, nx, ny, d);
  }

  send(tok, x, y, dir) {
    this.inflight++;
    this.view.api.walk?.({ id: tok.id, x, y, dir, step: true }).then((res) => {
      this.inflight--;
      if (!res?.error && !res?.stop) return;
      // refused: back to where the server has it, and stop until a new press
      if (res.error && !this.stuck) this.view.api.notice?.(res.error, res.args);
      this.stuck = true;
      this.cell = null;
      const pos = this.view.serverPos.get(tok.id), now = this.view.state?.tokens.find((t) => t.id === tok.id);
      if (pos && now) Object.assign(now, pos);
      this.view.glides.delete(tok.id);
      this.view.dirty = true;
    });
  }

  // ---------- joystick for phones and tablets ----------
  stickUi() {
    const wrap = this.view.c.parentElement;
    if (!wrap) return;
    const base = document.createElement('div');
    base.className = 'stick';
    base.hidden = true;
    base.setAttribute('aria-hidden', 'true');
    base.innerHTML = '<div class="stick-knob"></div>';
    wrap.appendChild(base);
    this.stickEl = base;
    const knob = base.firstChild;
    let id = null;
    const aim = (e) => {
      const r = base.getBoundingClientRect();
      let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      const max = r.width * 0.32, len = Math.hypot(x, y);
      if (len > max) [x, y] = [(x / len) * max, (y / len) * max];
      knob.style.transform = `translate(${x}px, ${y}px)`;
      const keys = len < r.width * 0.12 ? null : stickKeys(x,y);
      if (keys?.join() !== this.stick?.join()) this.stuck = false;
      this.stick = keys;
      base.dataset.dir = keys?.at(-1) || '';
    };
    this.resetStick = () => {
      id = null;
      this.stick = null;
      knob.style.transform = '';
      base.dataset.dir = '';
      base.classList.remove('on');
    };
    const end = (e) => { if (e.pointerId === id) this.resetStick(); };
    base.addEventListener('lostpointercapture', end);
    base.addEventListener('pointerdown', (e) => {
      if (id !== null || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      id = e.pointerId;
      base.setPointerCapture(id);
      base.classList.add('on');
      aim(e);
    });
    base.addEventListener('pointermove', (e) => e.pointerId === id && aim(e));
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
    this.touch = matchMedia('(pointer: coarse)');
  }

  showStick() {
    if (!this.stickEl) return;
    const show = this.touch.matches && !!this.token();
    if (!show && this.stick) this.resetStick();
    if (this.stickEl.hidden === show) this.stickEl.hidden = !show;
  }
}
