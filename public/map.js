// Shared battle map: grid, background image, tokens, fog of war and pings.
// Pan with drag, zoom with wheel or pinch. Tokens snap to grid cells.
import { iconById, iconImage, photoImage } from './tokens.js';

export class MapView {
  constructor(canvas, api) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.api = api; // { moveToken, ping, paintFog, me, isGM }
    this.cam = { x: 40, y: 40, z: 1 };
    this.tool = 'move';
    this.state = null;
    this.bg = null;
    this.pings = [];
    this.pointers = new Map();
    this.drag = null;
    this.pinch = null;
    this.paint = null;
    this.dirty = true;
    this.fitted = false;

    new ResizeObserver(() => this.resize()).observe(canvas);
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', (e) => this.up(e));
    canvas.addEventListener('pointercancel', (e) => this.up(e));
    canvas.addEventListener('dblclick', (e) => {
      const w = this.toWorld(e);
      this.api.ping(w.x / this.g, w.y / this.g);
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = this.local(e);
      this.zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });
    const loop = () => {
      if (this.dirty || this.pings.length) this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  get g() { return this.state?.map.grid || 70; }

  setState(state) {
    this.state = state;
    if (!this.fitted && this.c.clientWidth) { this.fit(); this.fitted = true; }
    this.dirty = true;
  }

  setBg(dataUrl) {
    if (!dataUrl) { this.bg = null; this.dirty = true; return; }
    const img = new Image();
    img.onload = () => { this.bg = img; this.fit(); };
    img.src = dataUrl;
  }

  addPing(x, y, color) {
    this.pings.push({ x, y, color, t: performance.now() });
  }

  setTool(t) {
    this.tool = t;
    this.c.style.cursor = t === 'move' ? 'grab' : 'crosshair';
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.c.width = Math.round(this.c.clientWidth * dpr);
    this.c.height = Math.round(this.c.clientHeight * dpr);
    if (!this.fitted && this.state) { this.fit(); this.fitted = true; }
    this.dirty = true;
  }

  fit() {
    if (!this.state) return;
    const W = this.state.map.cols * this.g, H = this.state.map.rows * this.g;
    const cw = this.c.clientWidth, ch = this.c.clientHeight;
    if (!cw || !ch) return;
    const z = Math.min(cw / W, ch / H) * 0.95;
    this.cam = { z, x: (cw - W * z) / 2, y: (ch - H * z) / 2 };
    this.dirty = true;
  }

  zoomAt(sx, sy, f) {
    const z = Math.max(0.15, Math.min(4, this.cam.z * f));
    f = z / this.cam.z;
    this.cam.x = sx - (sx - this.cam.x) * f;
    this.cam.y = sy - (sy - this.cam.y) * f;
    this.cam.z = z;
    this.dirty = true;
  }

  local(e) {
    const r = this.c.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  toWorld(e) {
    const p = this.local(e);
    return { x: (p.x - this.cam.x) / this.cam.z, y: (p.y - this.cam.y) / this.cam.z };
  }

  tokenAt(w) {
    const toks = this.state?.tokens || [];
    for (let i = toks.length - 1; i >= 0; i--) {
      const t = toks[i], g = this.g;
      if (w.x >= t.x * g && w.x <= (t.x + t.size) * g && w.y >= t.y * g && w.y <= (t.y + t.size) * g) return t;
    }
    return null;
  }

  canMove(t) { return this.state.isGM || t.owner === this.state.me; }

  down(e) {
    if (!this.state) return;
    this.c.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, this.local(e));
    if (this.pointers.size === 2) {
      this.drag = null;
      this.paint = null;
      const [a, b] = [...this.pointers.values()];
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
      return;
    }
    const w = this.toWorld(e);
    if (this.tool === 'ping') {
      this.api.ping(w.x / this.g, w.y / this.g);
      return;
    }
    if ((this.tool === 'reveal' || this.tool === 'hide') && this.state.isGM) {
      this.paint = { reveal: this.tool === 'reveal', cells: new Map() };
      this.paintCell(w);
      return;
    }
    const t = this.tokenAt(w);
    if (t && this.canMove(t)) {
      this.drag = { type: 'token', t, ox: w.x - t.x * this.g, oy: w.y - t.y * this.g, wx: t.x * this.g, wy: t.y * this.g };
      this.c.style.cursor = 'grabbing';
    } else {
      const p = this.local(e);
      this.drag = { type: 'pan', sx: p.x, sy: p.y, cx: this.cam.x, cy: this.cam.y };
    }
  }

  move(e) {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, this.local(e));
    if (this.pinch && this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      this.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / this.pinch.d);
      this.pinch.d = d;
      return;
    }
    const w = this.toWorld(e);
    if (this.paint) return this.paintCell(w);
    if (!this.drag) return;
    if (this.drag.type === 'token') {
      this.drag.wx = w.x - this.drag.ox;
      this.drag.wy = w.y - this.drag.oy;
    } else {
      const p = this.local(e);
      this.cam.x = this.drag.cx + p.x - this.drag.sx;
      this.cam.y = this.drag.cy + p.y - this.drag.sy;
    }
    this.dirty = true;
  }

  up(e) {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch = null;
    if (this.paint) {
      const cells = [...this.paint.cells.values()];
      if (cells.length) this.api.paintFog(cells, this.paint.reveal);
      this.paint = null;
    }
    if (this.drag?.type === 'token') {
      const t = this.drag.t;
      const x = Math.round(this.drag.wx / this.g), y = Math.round(this.drag.wy / this.g);
      if (x !== t.x || y !== t.y) {
        t.x = Math.max(0, Math.min(this.state.map.cols - t.size, x));
        t.y = Math.max(0, Math.min(this.state.map.rows - t.size, y));
        this.api.moveToken(t.id, t.x, t.y);
      }
    }
    this.drag = null;
    this.c.style.cursor = this.tool === 'move' ? 'grab' : 'crosshair';
    this.dirty = true;
  }

  paintCell(w) {
    const x = Math.floor(w.x / this.g), y = Math.floor(w.y / this.g);
    const { cols, rows, revealed } = this.state.map;
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    const k = `${x},${y}`;
    if (this.paint.cells.has(k)) return;
    this.paint.cells.set(k, [x, y]);
    if (this.paint.reveal) revealed[k] = 1;
    else delete revealed[k];
    this.dirty = true;
  }

  draw() {
    this.dirty = false;
    const { ctx, c } = this;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d0b08';
    ctx.fillRect(0, 0, c.width, c.height);
    if (!this.state) return;
    const { map, tokens, isGM } = this.state;
    const g = this.g, W = map.cols * g, H = map.rows * g;
    ctx.setTransform(dpr * this.cam.z, 0, 0, dpr * this.cam.z, dpr * this.cam.x, dpr * this.cam.y);

    // ground
    if (this.bg) ctx.drawImage(this.bg, 0, 0);
    else {
      ctx.fillStyle = '#2a241b';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let x = 0; x < map.cols; x++)
        for (let y = 0; y < map.rows; y++) if ((x * 7 + y * 13) % 5 === 0) ctx.fillRect(x * g + 6, y * g + 9, g * 0.4, g * 0.25);
    }

    // grid
    ctx.strokeStyle = 'rgba(232,220,196,0.16)';
    ctx.lineWidth = 1 / this.cam.z;
    ctx.beginPath();
    for (let x = 0; x <= map.cols; x++) { ctx.moveTo(x * g, 0); ctx.lineTo(x * g, H); }
    for (let y = 0; y <= map.rows; y++) { ctx.moveTo(0, y * g); ctx.lineTo(W, y * g); }
    ctx.stroke();

    // fog
    if (map.fog) {
      ctx.fillStyle = isGM ? 'rgba(10,8,6,0.55)' : '#0d0b08';
      for (let y = 0; y < map.rows; y++) {
        let run = -1;
        for (let x = 0; x <= map.cols; x++) {
          const fogged = x < map.cols && !map.revealed[`${x},${y}`];
          if (fogged && run < 0) run = x;
          if (!fogged && run >= 0) { ctx.fillRect(run * g, y * g, (x - run) * g + 0.5, g + 0.5); run = -1; }
        }
      }
    }

    // tokens
    for (const t of tokens) {
      const dragging = this.drag?.type === 'token' && this.drag.t.id === t.id;
      const x = dragging ? this.drag.wx : t.x * g, y = dragging ? this.drag.wy : t.y * g;
      this.drawToken(t, x, y, g * t.size);
    }

    // pings
    const now = performance.now();
    this.pings = this.pings.filter((p) => now - p.t < 1800);
    for (const p of this.pings) {
      const k = (now - p.t) / 1800;
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 4 / this.cam.z;
      for (const off of [0, 0.3]) {
        const kk = (k + off) % 1;
        ctx.beginPath();
        ctx.arc(p.x * g, p.y * g, g * (0.2 + kk * 1.4), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  drawToken(t, x, y, s) {
    const { ctx } = this;
    const r = s / 2 - 4, cx = x + s / 2, cy = y + s / 2;
    const redraw = () => (this.dirty = true);
    ctx.save();
    if (t.hidden) ctx.globalAlpha = 0.5;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    const ic = t.icon && iconById[t.icon];
    if (ic || t.img) {
      const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r);
      g.addColorStop(0, ic ? ic.color : '#333');
      g.addColorStop(1, '#0d0b08');
      ctx.fillStyle = g;
    } else ctx.fillStyle = t.color;
    ctx.fill();
    ctx.shadowBlur = 0;
    if (t.img) {
      const im = photoImage(t.img, redraw);
      if (im.complete && im.naturalWidth) {
        ctx.save();
        ctx.clip();
        const k = Math.max((2 * r) / im.naturalWidth, (2 * r) / im.naturalHeight);
        ctx.drawImage(im, cx - (im.naturalWidth * k) / 2, cy - (im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
        ctx.restore();
      }
    } else if (ic) {
      const im = iconImage(t.icon, redraw);
      if (im.complete && im.naturalWidth) ctx.drawImage(im, cx - r * 0.72, cy - r * 0.72, r * 1.44, r * 1.44);
    } else {
      const initials = t.label.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      ctx.fillStyle = '#120f0b';
      ctx.font = `700 ${Math.round(r * 0.8)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(initials, cx, cy + 1);
    }
    // ring in the token's colour (players' own token gets a bright inner ring)
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(3, s * 0.05);
    ctx.strokeStyle = ic || t.img ? t.color : '#120f0b';
    if (t.hidden) ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (t.owner === this.state.me) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff4e0';
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.max(12, Math.round(s * 0.18))}px "Barlow Condensed", sans-serif`;
    const tw = ctx.measureText(t.label).width + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(cx - tw / 2, y + s - 6, tw, s * 0.22);
    ctx.fillStyle = '#e8dcc4';
    ctx.fillText(t.label, cx, y + s - 6 + s * 0.11);
    ctx.restore();
  }
}
