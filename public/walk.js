// Walking with the keyboard (arrows / WASD) or an on-screen joystick (touch).
// The token goes square by square in four directions, gliding between squares,
// and keeps going while the key or stick is held. Each square is one step the
// server checks with the same rules as a drag (walls, taken squares, combat
// manoeuvres, sight, El Tigre); our own steps are drawn ahead of its answer.
import { fits, effective, blockedBy } from '/shared/sector-rules.js';

export const STEP_MS = 170; // per square: about six squares a second
const KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};
const MOVE = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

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
    addEventListener('blur', () => (this.held = []));
    this.stickUi();
  }

  get dir() {
    return this.stick || this.held[this.held.length - 1] || null;
  }

  visible() {
    return !!this.view.c.offsetParent && this.view.c.clientWidth > 0;
  }

  // the token the keys move: the one last grabbed, else the player's own character
  token() {
    const s = this.view.state;
    if (!s) return null;
    const mine = (t) => s.isGM || t.owner === s.me || t.handler === s.me;
    return s.tokens.find((t) => t.id === this.pilot && mine(t)) || (!s.isGM && s.tokens.find((t) => t.owner === s.me)) || null;
  }

  key(e, down) {
    const d = KEYS[e.code];
    if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!down) {
      this.held = this.held.filter((x) => x !== d);
      return;
    }
    if (e.target?.closest?.('input, textarea, select, [contenteditable="true"], dialog') || !this.visible() || !this.token()) return;
    e.preventDefault();
    if (!this.held.includes(d)) {
      this.held.push(d);
      this.stuck = false;
    }
  }

  // our position while our steps are on their way to the server
  owns(id) {
    const c = this.cell;
    return c && c.id === id && (this.inflight > 0 || performance.now() < this.next) ? { x: c.x, y: c.y, dir: c.dir } : null;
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
    if (sec && !fits(effective(sec.tiles, cols, sec.walls), cols, rows, x, y, t.size)) return false;
    return s.isGM || !blockedBy(s.tokens, t, x, y);
  }

  tick(now) {
    this.showStick();
    const t = this.cell && this.token();
    if (t && t.id === this.cell.id) this.follow(t, now);
    if (this.cell && !this.inflight && now >= this.next + 60) this.cell = null;
    const d = this.dir;
    if (!d || this.stuck || !this.view.state || now < this.next || this.inflight >= 2) return;
    const tok = this.token();
    if (!tok) return;
    const turned = tok.dir !== d;
    tok.dir = d;
    this.view.dirty = true;
    const [dx, dy] = MOVE[d];
    const nx = tok.x + dx, ny = tok.y + dy;
    if (!this.free(tok, nx, ny)) {
      // bump: just face that way
      if (turned) this.send(tok, tok.x, tok.y, d);
      this.next = now + 120;
      return;
    }
    this.view.glideFrom(tok.id, tok.x, tok.y);
    tok.x = nx;
    tok.y = ny;
    this.cell = { id: tok.id, x: nx, y: ny, dir: d };
    this.next = now + STEP_MS;
    this.send(tok, nx, ny, d);
  }

  send(tok, x, y, dir) {
    this.inflight++;
    this.view.api.walk?.({ id: tok.id, x, y, dir, step: true }).then((res) => {
      this.inflight--;
      if (!res?.error) return;
      // refused: back to where the server has it, and stop until a new press
      if (!this.stuck) this.view.api.notice?.(res.error, res.args);
      this.stuck = true;
      this.cell = null;
      const pos = this.view.serverPos.get(tok.id), now = this.view.state?.tokens.find((t) => t.id === tok.id);
      if (pos && now) Object.assign(now, pos);
      this.view.glides.delete(tok.id);
      this.view.dirty = true;
    });
  }

  // keep the walker on screen, scrolling smoothly as it nears an edge
  follow(t, now) {
    const v = this.view, p = v.glidePos(t.id, now) || t;
    const u = v.cam.z * v.g, w = v.c.clientWidth, h = v.c.clientHeight;
    const x = (p.x + t.size / 2) * u + v.cam.x, y = (p.y + t.size / 2) * u + v.cam.y;
    const [x0, x1, y0, y1] = [w * 0.28, w * 0.72, h * 0.28, h * 0.62];
    const dx = x < x0 ? x0 - x : x > x1 ? x1 - x : 0;
    const dy = y < y0 ? y0 - y : y > y1 ? y1 - y : 0;
    if (dx || dy) {
      v.cam.x += dx * 0.25;
      v.cam.y += dy * 0.25;
      v.dirty = true;
    }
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
      const d = len < r.width * 0.12 ? null : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
      if (d !== this.stick) this.stuck = false;
      this.stick = d;
      base.dataset.dir = d || '';
    };
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      this.stick = null;
      knob.style.transform = '';
      base.dataset.dir = '';
      base.classList.remove('on');
    };
    base.addEventListener('pointerdown', (e) => {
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
    if (this.stickEl.hidden === show) this.stickEl.hidden = !show;
  }
}
