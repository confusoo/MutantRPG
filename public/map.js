import { drawBackground } from './background.js';
import { controls, upright, viewport } from './world3d/controls.js';
import { around, fitArea } from './world3d/projection.js';
import { canTraverse, footHeight, heightAtCell, tierAt, RISE, MAX_TIER, isCovil, covilLevel } from './saurian-height.js';
import { volumeCamera } from './volume.js';
import { prepareObjects, objectLayer } from './objects.js';
import { lens } from './lens.js';
import { forest } from './forest.js';
import { covers, cameraAxis, interiorAt, roomLight, shadeExterior } from './exploration.js';
import { drawRoofs } from './world-art.js';
import { Perspective } from './perspective.js';
import { animLayer } from './world-anim.js';
import { arcAmbient } from './compendium-anim.js';
import { arkAnim, arkSun } from './ark-anim.js';
// Shared battle map: grid, background image, tokens, fog of war and pings.
// Pan with drag, zoom with wheel or pinch. Tokens snap to grid cells.
// A Zone sector replaces the background image with a pixel-art tile map.
import { nightLayer, farLights, gridAlpha } from './night.js';
import { moodOf, drawMood } from './mood.js';
import { softSight, guardedAlpha } from './soft-light.js';
import { renderSector, itemIcon, wallLayer, liftTiles } from './tiles.js';
import { iconById, iconImage, photoImage } from './tokens.js';
import { walks, frameCanvas } from './walkers.js';
import { Walker, STEP_MS, stepMs } from './walk.js';
import { beam, handBeam } from './vehicles-data.js';
import { CombatFx } from './combat-fx.js';
import { isSaurian, saurianFrame, saurianSeed, saurianSig } from './saurian-art.js';
import { step as stepSound } from './sfx.js';
import { findCard, spotList, spotAt, cellBox, spotTitle } from './spots.js';
import { SHOPS } from './shops.js';
import { vehicleTerrain, sightObjects, lineOfSight, reachable, checkMove, effective, campGround, objectCells, BLOCK, blockedBy } from '/shared/sector-rules.js';

export class MapView {
  constructor(canvas, api) {
    this.c = canvas;
    const depth = document.getElementById('depth');
    this.depth = localStorage.getItem('zt:depth') !== 'off';
    const sync = () => {
      depth.classList.toggle('on', this.depth);
      depth.setAttribute('aria-pressed', String(this.depth));
      this.dirty = true;
    };
    if (depth) {
      sync();
      depth.onclick = () => {
        this.depth = !this.depth;
        localStorage.setItem('zt:depth', this.depth ? 'on' : 'off');
        sync();
      };
    }
    this.ctx = canvas.getContext('2d');
    this.api = api; // { moveToken, ping, paintFog, paintTiles, itemClick, breakWall, notice }
    this.lens = lens(0,0,0);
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
    this.ground = null;
    this.layers = []; // cached scenery drawn at the same zoom as tokens
    this.groundKey = '';
    this.brush = '.';
    this.glides = new Map(); // token id -> { fx, fy, start, n }: a step shown as a short walk
    this.strides = new Map(); // token id -> steps taken, to alternate the feet
    this.serverPos = new Map();
    this.walker = new Walker(this);
    this.fx = new CombatFx(this);

    controls(this);
    new ResizeObserver(() => this.resize()).observe(canvas);
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', (e) => this.up(e));
    canvas.addEventListener('pointercancel', (e) => this.up(e));
    canvas.addEventListener('pointerleave', () => { this.treeFocus = null; this.dirty = true; this.tactics?.hover(null); this.hover = this.tileHover = null; });
    canvas.addEventListener('dblclick', (e) => {
      const w = this.toWorld(e);
      this.api.ping(w.x / this.g, w.y / this.g);
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = this.local(e);
      this.zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.lastLight = 0;
    let interval = 90, frameStart;
    const loop = (now) => {
      // Only throttle decorative flicker, never input, movement or state.
      if (frameStart !== undefined && (this.night || this.animSeen || this.state?.table?.fight) && !document.hidden) {
        const elapsed = now - frameStart;
        if (elapsed > 45) interval = Math.min(500, interval + 80);
        else if (elapsed < 25) interval = Math.max(90, interval - 10);
      }
      frameStart = undefined;
      const flicker = (this.night || this.animSeen || this.state?.table?.fight) && !this.reducedMotion.matches && now - this.lastLight >= interval && canvas.clientWidth;
      this.world?.tick(now);
      this.walker.tick(now);
      if (!this.tactics?.tick?.(now)) this.chaseCam(now);
      if (this.glides.size || this.fx.busy || this.vehicles?.busy) this.dirty = true;
      // the Saurians' idle loop: breathing, tail, blink, tongue
      if (this.state && !this.reducedMotion.matches && now - (this.saurAt || 0) > 100) {
        this.saurAt = now;
        const sig = saurianSig(this.state.tokens, now);
        if (sig !== this.saurSig) {
          this.saurSig = sig;
          if (sig) this.dirty = true;
        }
      }
      if (this.dirty || this.pings.length || flicker) {
        frameStart = now;
        const idle = this.night && !this.mood?.mist && !this.dirty && !this.pings.length;
        this.ctx.save();
        try { this.draw(idle && !this.world, now); }
        catch(error) { if (!this.world) throw error; this.flatFallback(error); }
        this.ctx.restore();
        this.lastLight = now;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  get g() { return this.state?.map.grid || 70; }

  setState(state) {
    const prevSector = this.state?.sector?.id;
    const light = !state.isGM && state.map.dynamicLight;
    const lightStarted = light && !this.state?.map.dynamicLight;
    const floorChange = !!state.sector && !!this.state?.sector &&
      this.state.sector.floors[this.state.sector.floor]?.level !== state.sector.floors[state.sector.floor]?.level;
    if (floorChange || prevSector !== state.sector?.id || this.state?.code !== state.code) this.departures = [];
    const prevState = this.state;
    if (floorChange || state.sector?.id !== prevState?.sector?.id) {
      this.walker.cancel();
      this.walker.cell = null;
      this.glides.clear();
      this.stairMotion = null;
      this.room = null;
      this.cam.z /= this.roomScale || 1;
      this.roomFade = 0;
      this.roomScale = 1;
    }
    const before = new Map((this.state?.tokens || []).map((t) => [t.id, t]));
    for (const t of state.tokens) {
      this.serverPos.set(t.id, { x: t.x, y: t.y });
      const own = this.walker.owns(t.id, t);
      if (own) Object.assign(t, own); // our own steps run ahead of the server
      const old = before.get(t.id);
      if (!own && old && (old.x !== t.x || old.y !== t.y) && Math.max(Math.abs(old.x - t.x), Math.abs(old.y - t.y)) <= 1 &&
          (!isCovil(state.sector) || (!floorChange && canTraverse(state.sector,old.x,old.y,t.x,t.y,t.size))))
        this.glideFrom(t.id, old.x, old.y, performance.now(),
          stepMs(t, state.tokens) * (!t.veh && !t.ride && !state.table?.fight ? Math.hypot(t.x-old.x,t.y-old.y) : 1));
      else if (!own && old && (old.x !== t.x || old.y !== t.y)) {
        this.glides.delete(t.id);
        const route = !floorChange && state.table?.fight && !this.reducedMotion.matches &&
          state.sector?.id === prevState?.sector?.id && this.tactics?.route?.(old,t);
        if (route?.length > 1) {
          this.glideFrom(t.id,old.x,old.y,performance.now(),route.length>3 ? 100 : 145);
          this.glides.get(t.id).route = route;
        }
      }
    }
    // my own floor changed under me (stairs, a door): fade the new place in
    const lvl = (st) => st?.sector ? `${st.sector.id}:${st.sector.floors?.[st.sector.floor]?.level ?? 0}` : '';
    if (prevState && !state.isGM && state.sector && prevState.sector?.id === state.sector.id && lvl(prevState) !== lvl(state)) {
      const sec = state.sector, actor = state.tokens.find(t => t.owner === state.me && !t.ride);
      const up = sec.floors[sec.floor].level > prevState.sector.floors[prevState.sector.floor].level;
      const start = performance.now();
      if (this.world && actor && !this.reducedMotion.matches) {
        const ladder = isCovil(sec) && sec.ladders?.find(d =>
          d.level === covilLevel(prevState.sector) && Math.max(Math.abs(d.x-actor.x),Math.abs(d.y-actor.y)) <= 1);
        if (ladder || ['L','H'].includes(sec.tiles[actor.y*state.map.cols+actor.x]))
          this.stairMotion = { start, up, id:actor.id, x:actor.x, y:actor.y, ladder };
      }
      this.scenery = { t:start, name:(up ? '↑ ' : '↓ ') + (sec.floors[sec.floor].name || sec.name) };
    }
    this.state = state;
    if (isCovil(prevState?.sector) !== isCovil(state.sector)) {
      this.selectMapMode?.();
      this.world?.alignCamera();
    }
    (this.perspective ||= new Perspective()).set(state.sector, state.isGM);
    this.fx.observe(prevState, state);
    const sec = state.sector;
    // props are compared by identity: a cached update reuses the same array,
    // and serializing thousands of props on every step cost more than drawing
    if (sec?.details !== this.detailsRef) {
      const text = JSON.stringify(sec?.details || []);
      if (text !== this.detailsText) { this.detailsText = text; this.detailsRev = (this.detailsRev || 0) + 1; }
      this.detailsRef = sec?.details;
    }
    const key = sec ? `${sec.id}:${state.map.cols}x${state.map.rows}:${sec.tiles}:${sec.below || ''}:${this.detailsRev}` : '';
    const level = sec?.floors?.[sec.floor]?.level ?? 0;
    const ownToken = !state.isGM && state.tokens.find(t => t.owner===state.me);
    const houses = !state.isGM && level===0 ? sec?.buildings : null;
    const litRoom = ownToken && interiorAt(houses,ownToken.x+.5,ownToken.y+.5);
    if (!sec || !state.map.arkNight) this.night = null;
    else {
      const walls = JSON.stringify(sec.walls || {});
      if (floorChange || !this.night || key !== this.groundKey || walls !== this.nightWalls || this.litRoom !== litRoom?.id) {
        this.litRoom = litRoom?.id;
        const { cols, rows } = state.map;
        const camp = campGround(sec);
        const terrain = effective(sec.tiles, cols, sec.walls, camp);
        const owners = sightObjects({ ...sec, cols, rows });
        this.night = nightLayer(sec.tiles, cols, rows,
          (x,y,u,v) => lineOfSight(terrain, cols, rows, x,y,u,v, owners),
          camp ? null : { details: sec.details, anim: sec.anim, level },
          source => {
            const house = interiorAt(houses,source.x,source.y);
            return !house || house===litRoom;
          });
        this.nightWalls = walls;
      }
    }
    if (key !== this.groundKey) {
      this.groundKey = key;
      this.treeMasks = [];
      this.treeFocus = null;
      this.spots = sec ? spotList(sec.details, { camp: sec.camp, tiles: sec.tiles, cols: state.map.cols }) : [];
      this.hover = this.tileHover = null;
      arcAmbient(sec); // the sounds of a Compêndio place, or silence
      this.mood = moodOf(sec);
      this.animSeen = 0;
      if(this.world)this.releaseFlatArt();
      else this.prepareFlatArt();
      // the walking rules (solid objects, kept-open gaps) cost a few hundred ms
      // on a slow phone: work them out while idle, not on the first step
      if (sec) {
        const cols = state.map.cols, warm = () => { if (this.state?.sector?.id === sec.id) effective(sec.tiles, cols, sec.walls, campGround(sec)); };
        if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 2000 }); else setTimeout(warm, 300);
      }
      if (this.fitted && (sec?.id !== prevSector || (this.world && state.isGM && lvl(prevState) !== lvl(state)))) this.openMap();
      if (!light || prevSector !== sec?.id) this.focusPending = !!sec && !state.isGM;
    }
    if ((floorChange || lightStarted) && !state.isGM) this.focusPending = true;
    if (!sec && prevState && ['cols','rows','grid'].some(k => state.map[k] !== prevState.map[k])) this.fit();
    if (!this.fitted && this.c.clientWidth) { this.openMap(); this.fitted = true; }
    const eye = !state.isGM && state.tokens.find(t => t.owner === state.me);
    const position = eye && [eye.id, eye.x, eye.y].join(':');
    if (this.focusPending && this.focusOwn()) this.focusPending = false;
    // the pool of light moved: the camera glides after it (see chaseCam)
    else if (eye && this.lastEye && position !== this.lastEye) this.chasing = true;
    this.lastEye = position;
    this.dirty = true;
  }

  releaseFlatArt() {
    this.anim=null;
    this.animSeen=0;
    this.ground=null;
    this.layers=[];
    this.sceneryMasks=[];
    this.trees=this.objects=this.walls3d=null;
    this.treeMasks=[];
  }

  prepareFlatArt() {
    const state=this.state;
    if(!state)return;
    const sec=state.sector;
    const objects = [];
    const groundDetails = sec && prepareObjects(sec,objects);
    if (sec) liftTiles(sec,state.map.cols,objects);
    this.anim = sec ? (sec.camp ? arkAnim(sec, state.map.cols, objects) : animLayer(sec, state.map.cols)) : null;
    this.layers = [];
    this.trees = sec && forest(sec, state.map.cols);
    const opts = { objects, layers: this.layers, camp: sec?.camp, tiles: sec?.tiles, cols: state.map.cols, rows: state.map.rows, below: sec?.below, details: groundDetails };
    this.ground = null;
    if (sec?.camp) {
      // the camp paints across the whole map at once: draw it whole, then cut it up
      const source = renderSector(opts), chunks = [];
      for (let y = 0; y < source.height; y += 512) for (let x = 0; x < source.width; x += 512) {
        const canvas = document.createElement('canvas'); canvas.width = Math.min(512, source.width - x); canvas.height = Math.min(512, source.height - y);
        canvas.getContext('2d').drawImage(source, x, y, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
        chunks.push({ canvas, x: x / 16, y: y / 16, w: canvas.width / 16, h: canvas.height / 16 });
      }
      this.ground = chunks;
    } else if (sec) {
      // other maps: 32×32-cell pieces drawn the first time they come into view,
      // so opening a large map or painting a tile never redraws all of it
      const chunks = [];
      for (let y = 0; y < opts.rows; y += 32) for (let x = 0; x < opts.cols; x += 32)
        chunks.push({ canvas: null, x, y, w: Math.min(32, opts.cols - x), h: Math.min(32, opts.rows - y) });
      for (const c of chunks) c.make = () => renderSector({ ...opts, layers: null, region: { x: c.x, y: c.y, w: c.w, h: c.h } });
      this.ground = chunks;
    }
    this.walls3d = wallLayer(sec,state.map.cols);
    this.objects = objectLayer(objects);
    this.sceneryMasks = [...this.layers.flatMap(layer => layer.masks || []), ...(this.anim?.masks || [])];
  }

  // show a token walking from (fx, fy) to where it is now
  glideFrom(id, fx, fy, now = performance.now(), duration) {
    const g = this.glides.get(id);
    // already walking: start the new step from where it is drawn now
    if (g) {
      const p = this.glidePos(id, now);
      if (p) [fx, fy] = [p.x, p.y];
    }
    const n = (this.strides.get(id) || 0) + 1;
    this.strides.set(id, n);
    const tk = this.state?.tokens.find((x) => x.id === id);
    // vehicles (and whoever rides in them) cover a square faster than feet
    const ms = (duration || stepMs(tk, this.state?.tokens)) / (this.state?.table?.fight ? this.battleSpeed || 1 : 1);
    this.glides.set(id, { fx, fy, start: now, n, ms });
    this.dirty = true;
    if (tk?.veh) this.vehicles?.moved(tk);
    // footsteps: loud for your own mutant, soft for the others; none while flying or riding
    if (tk && !tk.ride && !this.state.table?.aura?.[id] && walks(tk.icon)) stepSound(tk.owner !== this.state.me);
  }

  // where a gliding token is drawn (in cells), or null when it stands still
  glidePos(id, now = performance.now()) {
    const g = this.glides.get(id), t = this.state?.tokens.find((x) => x.id === id);
    if (!g || !t) return null;
    const ms = g.ms || STEP_MS;
    if (g.route) {
      const elapsed = Math.max(0,(now-g.start)/ms);
      const i = Math.floor(elapsed);
      if (i >= g.route.length-1) { this.glides.delete(id); return null; }
      const [x,y] = g.route[i], [a,b] = g.route[i+1], k = elapsed-i;
      if (i && g.step !== i) { g.step=i; stepSound(t.owner!==this.state.me); }
      return {x:x+(a-x)*k,y:y+(b-y)*k,k,n:g.n+i,dx:a-x,dy:b-y};
    }
    const k = Math.min(1, (now - g.start) / ms);
    if (k >= 1 && now - g.start > ms + 90) {
      this.glides.delete(id);
      return null;
    }
    return { x: g.fx + (t.x - g.fx) * k, y: g.fy + (t.y - g.fy) * k, k, n: g.n, dx: t.x - g.fx, dy: t.y - g.fy };
  }

  // Follow the moving sprite every frame, leaving manual panning available at rest.
  chaseCam(now) {
    const dt = Math.min(64, now - (this.lastChase || now));
    this.lastChase = now;
    const s = this.state;
    if (!s || this.pinch || this.drag || !this.c.clientWidth) return;
    const walking = this.walker.cell && this.walker.token();
    const explore = s.sector && !s.isGM && !s.table?.fight && !this.tactics?.moving;
    const player = !s.isGM && s.tokens.find(x => x.owner === s.me);
    const vehicle = player?.ride && s.tokens.find(t => t.id === player.ride);
    const t = walking || vehicle || player;
    const p = t && (this.glidePos(t.id, now) || t);
    const level = s.sector?.floors?.[s.sector.floor]?.level ?? 0;
    const eye = player && (this.glidePos(player.id,now) || player);
    const room = explore && (this.world||this.perspective?.active) && level === 0 && player && !player.ride &&
      interiorAt(s.sector.buildings, eye.x+player.size/2, eye.y+player.size/2);
    const prev = this.roomFade || 0;
    const fade = this.reducedMotion.matches ? 1 : dt/270;
    this.roomFade = room ? Math.min(1,prev+fade) : Math.max(0,prev-fade);
    if (!this.stairMotion && room && this.room?.id !== room.id && room.name && !this.reducedMotion.matches)
      this.scenery = { t:now, name:room.name, room:true };
    if (room) this.room = room;
    else if (!this.roomFade) this.room = null;
    if (prev !== this.roomFade) {
      // Relative scaling preserves wheel/pinch zoom through a doorway.
      const scale = 1 + (this.reducedMotion.matches ? 0 : .14*this.roomFade);
      const ratio = scale/(this.roomScale || 1);
      const ax = this.c.clientWidth*.5, ay = this.c.clientHeight*.5;
      this.cam.x = ax + (this.cam.x-ax)*ratio;
      this.cam.y = ay + (this.cam.y-ay)*ratio;
      this.cam.z *= ratio;
      this.roomScale = scale;
      this.dirty = true;
      if (explore) this.chasing = true;
    }
    if (!t || !(walking || this.chasing || this.glides.has(t.id))) return;
    const unit = this.cam.z * this.g, w = this.c.clientWidth, h = this.c.clientHeight;
    const pos = this.raised(p.x+t.size/2,p.y+t.size/2,footHeight(s.sector,p,t.size));
    const cx = pos.x*unit, cy = pos.y*unit;
    const {x,y} = around(this, cx + this.cam.x, cy + this.cam.y);
    let dx, dy;
    if (!s.isGM) {
      // The token already interpolates each step. A second easing pass adds drift.
      const tx = cameraAxis(cx,w), ty = cameraAxis(cy,h);
      if (tx !== this.cam.x || ty !== this.cam.y) this.dirty = true;
      this.cam.x = tx;
      this.cam.y = ty;
      this.chasing = false;
      return;
    } else {
      // no light to centre: only keep the walker inside the middle of the screen
      const [x0, x1, y0, y1] = [w * 0.3, w * 0.7, h * 0.3, h * 0.62];
      dx = x < x0 ? x0 - x : x > x1 ? x1 - x : 0;
      dy = y < y0 ? y0 - y : y > y1 ? y1 - y : 0;
    }
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
      if (!walking && !this.glides.size) this.chasing = false;
      return;
    }
    const k = this.reducedMotion.matches ? 1 : 1 - Math.exp(-dt / 120);
    const offset = this.world?.axes.inverse(dx,dy) || {x:dx,y:dy};
    this.cam.x += offset.x * k;
    this.cam.y += offset.y * k;
    this.dirty = true;
  }

  // players on a big sector map: start zoomed in on their own token
  focusOwn() {
    const t = this.state?.tokens.find((x) => x.owner === this.state.me);
    const cw = this.c.clientWidth, ch = this.c.clientHeight;
    if (!t || !cw || !ch) return false;
    const span = this.state.map.dynamicLight ? Math.min(22,Math.max(9,(this.state.map.lightRadius || 5)*2+2)) : 11;
    const z = Math.max(0.2, Math.min(1.2, Math.min(cw, ch) / (span * this.g)));
    const u = this.g*z;
    const pos = this.raised(t.x+t.size/2,t.y+t.size/2);
    this.cam = { z, x: cameraAxis(pos.x*u,cw), y: cameraAxis(pos.y*u,ch) };
    this.dirty = true;
    return true;
  }

  setBg(dataUrl) {
    this.bgSource = dataUrl;
    if (!dataUrl) { this.bg = null; this.dirty = true; return; }
    const img = new Image();
    img.onload = () => { if (dataUrl !== this.bgSource) return; this.bg = img; this.fit(); };
    img.src = dataUrl;
  }

  // The server removes the NPC immediately. Keep a visual copy with no hitbox.
  departures = [];
  depart({ id, action }) {
    const t = this.state?.tokens.find(t => t.id === id);
    if (!t) return;
    const { cols, rows } = this.state.map;
    const exits = [
      ['left', -t.size - 1 - t.x, 0], ['right', cols + 1 - t.x, 0],
      ['up', 0, -t.size - 1 - t.y], ['down', 0, rows + 1 - t.y],
    ];
    const distance = ([, x, y]) => Math.hypot(x, y);
    const exit = exits.sort((a, b) => distance(a) - distance(b))[0];
    const [dir, dx, dy] = exit;
    const run = action === 'run';
    const duration = run ? Math.max(550, distance(exit) * 105) : 1500;
    this.departures.push({ t: run ? { ...t, dir } : t, run, dx, dy, duration, start: performance.now() });
    this.dirty = true;
  }

  drawDepartures(now) {
    if (!this.departures.length) return;
    const { ctx, g } = this;
    this.departures = this.departures.filter(({ t, run, dx, dy, duration, start }) => {
      const elapsed = now - start, k = elapsed / duration;
      if (k >= 1) return false;
      const s = t.size * g;
      ctx.save();
      if (run) {
        const step = elapsed / 85;
        const hop = Math.abs(Math.sin(step * Math.PI)) * s * 0.1;
        this.drawToken(t, (t.x + dx * k) * g, (t.y + dy * k) * g - hop, s, 1 + Math.floor(step) % 2);
      } else {
        const x = t.x * g, y = t.y * g;
        ctx.globalAlpha = Math.min(1, Math.max(0, 2 - k * 4));
        this.drawToken(t, x, y, s);
        ctx.globalAlpha = Math.sin(Math.PI * k);
        for (let i = 0; i < 16; i++) {
          const angle = i * 2.4 + k * 2;
          const cx = x + s * (0.5 + Math.cos(angle) * (0.15 + k * 0.6));
          const cy = y + s * (0.95 - k + Math.sin(angle) * 0.35);
          const radius = s * (0.32 + k * 0.4);
          const mist = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
          mist.addColorStop(0, i % 2 ? '#dfecffcf' : '#9970dcaa');
          mist.addColorStop(1, '#7760ac00');
          ctx.fillStyle = mist;
          ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
        }
      }
      ctx.restore();
      return true;
    });
    this.dirty = this.departures.length > 0 || this.dirty;
  }

  addPing(x, y, color) {
    this.pings.push({ x, y, color, t: performance.now() });
  }

  setTool(t) {
    this.tool = t;
    this.dirty = true; // the 🧱 tool shows what blocks walking
    this.c.style.cursor = t === 'move' ? 'grab' : 'crosshair';
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.c.width = Math.round(this.c.clientWidth * dpr);
    this.c.height = Math.round(this.c.clientHeight * dpr);
    if (!this.fitted && this.state) { this.openMap(); this.fitted = true; }
    if (this.focusPending && this.focusOwn()) this.focusPending = false;
    this.tactics?.resize?.();
    this.dirty = true;
  }

  openMap() {
    if (!this.world?.covil || !this.state.isGM) return this.fit();
    // Open at the landmark. The frame button still shows the whole floor.
    const level = covilLevel(this.state.sector);
    const [x,y,span] = level === -2 ? [66,43,21] : level === -1 ? [71,43,23] : [70,46,36];
    const w = this.c.clientWidth, h = this.c.clientHeight;
    if (!w || !h) return;
    const u = Math.max(12, Math.min(w/span,h/(span*.58)));
    const p = this.raised(x+.5,y+.5,level ? 1.65 : 2.8);
    this.cam = {z:u/this.g,x:w/2-p.x*u,y:h/2-p.y*u};
    this.dirty = true;
  }

  fit() {
    if (!this.state) return;
    const area = this.world ? fitArea(this.state) : { x: 0, y: 0, w: this.state.map.cols, h: this.state.map.rows };
    const W = area.w * this.g, H = area.h * this.g;
    const cw = this.c.clientWidth, ch = this.c.clientHeight;
    if (!cw || !ch) return;
    const bounds=this.world?.axes.extent(W,H);
    const z = Math.min(cw / (bounds?.w || W), ch / (bounds?.h || H)) * 0.95;
    this.cam = { z, x: (cw - W * z) / 2 - area.x * this.g * z, y: (ch - H * z) / 2 - area.y * this.g * z };
    this.dirty = true;
  }

  zoomAt(sx, sy, f) {
    ({x:sx,y:sy}=around(this,sx,sy,true));
    const z = Math.max(this.world ? .01 : 0.15, Math.min(4, this.cam.z * f));
    f = z / this.cam.z;
    const anchor = this.lens.project(sx,sy);
    const next = lens(this.c.clientWidth,this.c.clientHeight,this.depth && this.ground ? z*this.g : 0);
    const p = next.inverse(anchor.x,anchor.y);
    this.cam.x = p.x - (sx - this.cam.x) * f;
    this.cam.y = p.y - (sy - this.cam.y) * f;
    this.cam.z = z;
    this.dirty = true;
  }

  local(e) {
    const r = this.c.parentElement.getBoundingClientRect();
    return this.lens.inverse(e.clientX-r.left, e.clientY-r.top);
  }
  toWorld(e) {
    const raw = this.local(e), p=around(this,raw.x,raw.y,true);
    const x = (p.x-this.cam.x)/this.cam.z, y = (p.y-this.cam.y)/this.cam.z;
    if (this.world?.covil) {
      // Intersect the ray with the highest matching horizontal surface first.
      // Keep the original cursor position for the miniature hit boxes.
      const {axes} = this.world, {sector,map,isGM} = this.state;
      const step = axes.inverse(0,RISE*axes.lift);
      for (let h=MAX_TIER;h>=0;h--) {
        const a=x/this.g+step.x*h, b=y/this.g+step.y*h;
        if (tierAt(sector,a,b)!==h) continue;
        if (!isGM && (map.fog || map.dynamicLight) && map.revealed?.[Math.floor(a)+','+Math.floor(b)] !== 1) continue;
        return {x:a*this.g,y:b*this.g,screen:raw};
      }
      return {x,y,screen:raw};
    }
    return {x,y};
  }

  underRoof(x,y) {
    const { sector, isGM, tokens, me } = this.state;
    if (isGM || !sector || sector.floors?.[sector.floor]?.level) return false;
    const house = interiorAt(sector.buildings,x,y);
    if (!house) return false;
    return !tokens.some(t => {
      if (t.owner!==me) return false;
      const at = this.glidePos(t.id) || t;
      return interiorAt(sector.buildings,at.x+t.size/2,at.y+t.size/2)===house;
    });
  }

  tokenAt(w) {
    const toks = this.state?.tokens || [], g = this.g;
    // riders are inside their vehicle: tapping there picks the vehicle
    if (this.underRoof(w.x/g,w.y/g)) return null;
    const under = toks.filter((t) => (!this.world||this.world.shown?.has(t.id)) && !t.ride && w.x >= t.x * g && w.x <= (t.x + t.size) * g && w.y >= t.y * g && w.y <= (t.y + t.size) * g);
    // if a stack sits here, grab the token you can move rather than the one drawn on top
    for (let i = under.length - 1; i >= 0; i--) if (this.canMove(under[i])) return under[i];
    if (under.length) return under.at(-1);
    if (this.world) return this.world.pick(w) || null;
    // Raised heads extend above their squares. Give the actual footprint
    // priority when a second token stands behind the miniature.
    if (this.volume && this.tool==='move') {
      for (const t of toks) {
        if (t.ride || t.img || this.underRoof(t.x,t.y)) continue;
        const x=(w.x/g-t.x)/t.size, y=(w.y/g-t.y)/t.size;
        if (x>.23 && x<.77 && y>-.6*this.lens.d && y<0) return t;
      }
    }
    return null;
  }

  // the interactive spot at a world point, if the viewer can see it
  spotHit(w) {
    const x = w.x / this.g, y = w.y / this.g;
    if(this.world&&!this.state.isGM&&(this.state.map.dynamicLight||this.state.map.fog)&&
      this.state.map.revealed?.[Math.floor(x)+','+Math.floor(y)]!==1)return null;
    const item = this.state.sector?.items.find(i => i.x === Math.floor(x) && i.y === Math.floor(y));
    const raised=this.world?.pick(w,true);
    const s = raised || (!this.world && spotAt(this.spots || [], x, y)) || (item && findCard(item));
    return s && this.spotSeen(s) ? s : null;
  }
  spotSeen(s) {
    if(this.world && s.footprint) s = s.footprint;
    const { map, isGM } = this.state;
    if (this.underRoof(s.x,s.y)) return false;
    if (isGM || !(map.fog || map.dynamicLight)) return true;
    const b = cellBox(s);
    for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (map.revealed?.[x + ',' + y]) return true;
    return false;
  }
  // desktop: the object under the mouse glows and the cursor becomes a hand
  hoverAt(e) {
    if (this.tool === 'scene') {
      const w = this.toWorld(e), x = Math.floor(w.x / this.g), y = Math.floor(w.y / this.g);
      if (this.sceneHover?.x !== x || this.sceneHover?.y !== y) { this.sceneHover = { x, y }; this.dirty = true; }
      return;
    }
    if (!this.state || this.tool !== 'move' || this.state.table?.fight) {
      if (this.hover) { this.hover = null; this.dirty = true; }
      return;
    }
    const w = this.toWorld(e);
    if (isCovil(this.state.sector)) {
      const x = Math.floor(w.x/this.g), y = Math.floor(w.y/this.g);
      if (this.tileHover?.x !== x || this.tileHover?.y !== y) {
        this.tileHover = {x,y};
        this.dirty = true;
      }
    }
    const spot = this.tokenAt(w) ? null : this.spotHit(w);
    if (spot?.id === this.hover?.id) return;
    this.hover = spot;
    this.c.style.cursor = spot ? 'pointer' : 'grab';
    this.dirty = true;
  }
  // outline and name tag of the hovered (or just tapped) object
  drawSpotMark(ctx, g) {
    const now = performance.now();
    if (this.flash && now - this.flash.start > 700) this.flash = null;
    const marks = [];
    if (this.hover) marks.push([this.hover, 1, true]);
    if (this.flash && this.flash.spot.id !== this.hover?.id) marks.push([this.flash.spot, 1 - (now - this.flash.start) / 700, false]);
    if (!marks.length) return;
    const z = this.cam.z;
    ctx.save();
    for (const [s, k, label] of marks) {
      if (this.underRoof(s.x,s.y)) continue;
      const rect = this.world && s.footprint || s;
      const point = this.raised(rect.x,rect.y,heightAtCell(this.state.sector,rect.x+rect.w/2,rect.y+rect.h/2));
      const pad = 0.12 * g, x = point.x * g - pad, y = point.y * g - pad, w = rect.w * g + pad * 2, h = rect.h * g + pad * 2;
      const pulse = label ? 1 : 1 - k;
      ctx.globalAlpha = k;
      ctx.fillStyle = `rgba(255,196,96,${0.07 + 0.05 * pulse})`;
      ctx.fillRect(x, y, w, h);
      // corner brackets, like a scavenger's eye picking something out
      const c = Math.min(w, h) * 0.28, lw = Math.max(1.5, 2.2 / z);
      ctx.lineWidth = lw * 2.2;
      ctx.strokeStyle = 'rgba(20,12,6,.55)';
      const corners = () => {
        ctx.beginPath();
        ctx.moveTo(x, y + c); ctx.lineTo(x, y); ctx.lineTo(x + c, y);
        ctx.moveTo(x + w - c, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + c);
        ctx.moveTo(x + w, y + h - c); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - c, y + h);
        ctx.moveTo(x + c, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - c);
        ctx.stroke();
      };
      corners();
      ctx.lineWidth = lw;
      ctx.strokeStyle = `rgba(255,${200 + 30 * pulse},110,.95)`;
      corners();
      if (!label) continue;
      // the name tag floats above, at a constant size on screen
      const text = this.state.sector?.spotTitles?.[s.id] || spotTitle(s, SHOPS), sub = s.shop ? 'loja' : s.act && s.act !== 'egg' ? 'usar' : 'examinar';
      upright(ctx,x+w/2,y,()=>{
        ctx.scale(1 / z, 1 / z);
        ctx.font = '700 14px "Barlow Condensed", system-ui, sans-serif';
        const tw = ctx.measureText(text).width;
        ctx.font = '600 11px "Barlow Condensed", system-ui, sans-serif';
        const sw = ctx.measureText(sub.toUpperCase()).width;
        const bw = tw + sw + 30, bh = 24, bx = -bw / 2, by = -bh - 8;
        ctx.fillStyle = 'rgba(22,17,12,.92)';
        ctx.strokeStyle = 'rgba(255,196,96,.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 5) : ctx.rect(bx, by, bw, bh);
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-5, by + bh); ctx.lineTo(0, by + bh + 6); ctx.lineTo(5, by + bh); ctx.closePath();
        ctx.fillStyle = 'rgba(255,196,96,.9)'; ctx.fill();
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffd890';
        ctx.font = '700 14px "Barlow Condensed", system-ui, sans-serif';
        ctx.fillText(text, bx + 10, by + bh / 2 + 1);
        ctx.fillStyle = s.shop ? '#7fe0cf' : '#c9b48f';
        ctx.font = '600 11px "Barlow Condensed", system-ui, sans-serif';
        ctx.fillText(sub.toUpperCase(), bx + 18 + tw, by + bh / 2 + 1);
      });
    }
    ctx.restore();
    if (this.flash) this.dirty = true; // the tap ripple fades over a few frames
  }

  canMove(t) {
    if (t.veh) {
      // the driver may drag their vehicle outside a conflict (keys work always)
      const d = this.state.tokens.find((x) => x.id === t.veh.driver);
      return this.state.isGM || (!this.state.table?.fight && d?.owner === this.state.me);
    }
    return this.state.isGM || t.owner === this.state.me || t.handler === this.state.me;
  }

  down(e) {
    this.inspectStart = null;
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
    // the GM picks where an enemy, an event or an effect goes
    if (this.tool === 'scene' && this.state.isGM) {
      const x = Math.floor(w.x / this.g), y = Math.floor(w.y / this.g);
      if (x >= 0 && y >= 0 && x < this.state.map.cols && y < this.state.map.rows) this.api.scenePick?.(x, y, this.tokenAt(w));
      return;
    }
    if (this.tool === 'item' && this.state.isGM && this.state.sector) {
      const x = Math.floor(w.x / this.g), y = Math.floor(w.y / this.g);
      if (x >= 0 && y >= 0 && x < this.state.map.cols && y < this.state.map.rows)
        this.api.itemClick?.(x, y, this.state.sector.items.find((it) => it.x === x && it.y === y));
      return;
    }
    if (this.tool === 'door' && this.state.isGM && this.state.sector) {
      const x = Math.floor(w.x / this.g), y = Math.floor(w.y / this.g);
      if (x >= 0 && y >= 0 && x < this.state.map.cols && y < this.state.map.rows) this.api.doorClick?.(x, y);
      return;
    }
    if (this.tool === 'break' && this.state.isGM && this.state.sector) {
      const x = Math.floor(w.x / this.g), y = Math.floor(w.y / this.g);
      if (x >= 0 && y >= 0 && x < this.state.map.cols && y < this.state.map.rows) this.api.breakWall?.(x, y);
      return;
    }
    if (this.tool === 'wall' && this.state.isGM && this.state.sector) {
      // the first cell decides: a wall becomes passable, anything else becomes a wall
      const sec = this.state.sector, x = Math.floor(w.x / this.g), y = Math.floor(w.y / this.g);
      const tiles = effective(sec.tiles, this.state.map.cols, sec.walls, campGround(sec));
      const mode = BLOCK.has(tiles[y * this.state.map.cols + x]) ? 'p' : 'b';
      this.paint = { wall: mode, cells: new Map() };
      this.paintCell(w);
      return;
    }
    if (this.tool === 'paint' && this.state.isGM && this.state.sector) {
      this.paint = { tile: this.brush, cells: new Map() };
      this.paintCell(w);
      return;
    }
    if ((this.tool === 'reveal' || this.tool === 'hide') && this.state.isGM) {
      this.paint = { reveal: this.tool === 'reveal', cells: new Map() };
      this.paintCell(w);
      return;
    }
    const t = this.tokenAt(w);
    // an interactive object under the finger (tokens stand in front of it)
    const spot = !t && this.tool === 'move' && !this.state.table?.fight ? this.spotHit(w) : null;
    if (t || spot || this.tactics?.moving) this.inspectStart = { t, spot, w, x: e.clientX, y: e.clientY };
    if (t && this.canMove(t)) this.walker.pilot = t.id;
    if (t && this.canMove(t)) {
      this.drag = { type: 'token', t, ox: w.x - t.x * this.g, oy: w.y - t.y * this.g, wx: t.x * this.g, wy: t.y * this.g, reach: this.reachOf(t) };
      this.c.style.cursor = 'grabbing';
    } else {
      const p = this.local(e);
      this.chasing = false;
      this.drag = { type: 'pan', sx: p.x, sy: p.y, cx: this.cam.x, cy: this.cam.y };
    }
  }

  move(e) {
    if (this.tactics?.moving && e.pointerType === 'mouse') this.tactics.hover(this.toWorld(e));
    if (e.pointerType === 'mouse' && !this.pointers.size) {
      this.hoverAt(e);
      this.treeFocus = this.local(e);
      if (this.trees && this.lens.d) this.dirty = true;
    }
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
      const dx = w.x - this.drag.ox - this.drag.wx;
      const dy = w.y - this.drag.oy - this.drag.wy;
      if (this.world && (dx || dy)) {
        this.drag.distance = (this.drag.distance || 0) + Math.hypot(dx, dy) / this.g;
        this.drag.heading = Math.atan2(dx, dy);
      }
      this.drag.wx = w.x - this.drag.ox;
      this.drag.wy = w.y - this.drag.oy;
    } else {
      const p = this.local(e);
      const dx=p.x-this.drag.sx,dy=p.y-this.drag.sy;
      const delta=this.world?.axes.inverse(dx,dy) || {x:dx,y:dy};
      this.cam.x=this.drag.cx+delta.x;
      this.cam.y=this.drag.cy+delta.y;
    }
    this.dirty = true;
  }

  up(e) {
    const tap = this.inspectStart;
    this.inspectStart = null;
    if (tap && e.type === 'pointerup' && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 6) {
      this.drag = null;
      if (!this.tactics?.tap(tap.t, tap.w)) {
        if (tap.t) this.api.inspect?.(tap.t);
        else if (tap.spot) {
          this.flash = { spot: tap.spot, start: performance.now() };
          this.api.spot?.(tap.spot, { x: tap.x, y: tap.y });
        }
      }
    }
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch = null;
    if (this.paint) {
      const cells = [...this.paint.cells.values()];
      if (cells.length && this.paint.wall) this.api.markWalls?.(cells, this.paint.wall);
      else if (cells.length && this.paint.tile) this.api.paintTiles?.(cells, this.paint.tile);
      else if (cells.length) this.api.paintFog(cells, this.paint.reveal);
      this.paint = null;
    }
    if (this.drag?.type === 'token') {
      const t = this.drag.t;
      const x = Math.round(this.drag.wx / this.g), y = Math.round(this.drag.wy / this.g);
      const nx = Math.max(0, Math.min(this.state.map.cols - t.size, x));
      const ny = Math.max(0, Math.min(this.state.map.rows - t.size, y));
      const reach = this.drag.reach;
      if (nx === t.x && ny === t.y) { /* dropped where it was */ }
      else if (!this.state.isGM && blockedBy(this.state.tokens || [], t, nx, ny)) {
        this.api.notice?.('That square is taken.'); // the server would refuse it too
      } else if (this.state.table?.fight && this.tactics && !this.tactics.allowDrop(t,
          reach ? reach.get(nx+','+ny) : Math.max(Math.abs(nx-t.x),Math.abs(ny-t.y)))) {
        // A cancelled or over-budget drop stays at its original cell.
      } else if (reach && !reach.has(`${nx},${ny}`)) {
        // the server would refuse it too: snap back and say why
        const n = this.state.sector.moveLimit ?? 4;
        const { cols, rows } = this.state.map;
        const why = checkMove(effective(this.state.sector.tiles, cols, this.state.sector.walls, campGround(this.state.sector)), cols, rows, t, nx, ny, n, this.state.sector);
        this.api.notice?.(why.error || 'There is no way through: walls block every path.', { n });
      } else {
        t.x = nx;
        t.y = ny;
        this.walker.dropped(t.id);
        this.api.moveToken(t.id, t.x, t.y);
      }
    }
    this.drag = null;
    this.c.style.cursor = this.tool === 'move' ? (this.hover ? 'pointer' : 'grab') : 'crosshair';
    this.dirty = true;
  }

  // where a player's token may go this move on a sector map (null = anywhere)
  reachOf(t) {
    const sec = this.state.sector;
    if (!sec || this.state.isGM || t.veh) return null;
    const { cols, rows } = this.state.map;
    const limit = this.state.table?.fight && this.tactics ? this.tactics.dragLimit(t) : (sec.moveLimit ?? 4);
    if (!limit && this.state.table?.fight) return new Map();
    const terrain = effective(sec.tiles, cols, sec.walls, campGround(sec));
    return reachable(vehicleTerrain(terrain, cols, this.state.tokens, t), cols, rows, t, limit, sec);
  }

  paintCell(w) {
    const x = Math.floor(w.x / this.g), y = Math.floor(w.y / this.g);
    const { cols, rows, revealed } = this.state.map;
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    const k = `${x},${y}`;
    if (this.paint.cells.has(k)) return;
    this.paint.cells.set(k, [x, y]);
    if (this.paint.tile || this.paint.wall) { this.dirty = true; return; }
    if (this.paint.reveal) revealed[k] = 1;
    else delete revealed[k];
    this.dirty = true;
  }

  // Overlay coordinates are in the unrotated grid. Project the height vector
  // back into that grid so the HUD follows the same camera as the 3D mesh.
  raised(x, y, lift) {
    if (!this.world?.covil) return {x,y};
    const axes = this.world.axes;
    const delta = axes.inverse(0,-axes.lift*(lift ?? heightAtCell(this.state.sector,x,y)));
    return {x:x+delta.x,y:y+delta.y};
  }
  // A point on a moving figure, expressed in unrotated overlay units.
  tokenAnchor(t, height = 0, pos = t) {
    const {size} = t;
    return this.raised(pos.x+size/2, pos.y+size/2,
      footHeight(this.state.sector,pos,size) + height*size*(t.scale || 1));
  }
  project(x,y,lift) {
    ({x,y}=this.raised(x,y,lift));
    const u=this.g*this.cam.z;
    const point=around(this,this.cam.x+x*u,this.cam.y+y*u);
    return this.lens.project(point.x,point.y);
  }
  cellToScreen(x, y) {
    const r=this.c.parentElement.getBoundingClientRect(), point=this.project(x+.5,y+.5);
    return {x:r.left+point.x,y:r.top+point.y};
  }
  focusCell(x,y) {
    this.cam.z = Math.max(this.cam.z,0.65);
    const p = this.raised(x+.5,y+.5);
    this.cam.x = this.c.clientWidth/2-p.x*this.g*this.cam.z;
    this.cam.y = this.c.clientHeight/2-p.y*this.g*this.cam.z;
    this.chasing=false;this.dirty=true;
  }
  draw(idle = false, clock = performance.now()) {
    this.dirty = false;
    const { ctx, c } = this;
    const dpr = window.devicePixelRatio || 1;
    const unit = this.cam.z * this.g;
    const optics = lens(c.clientWidth,c.clientHeight,this.depth && this.ground ? unit : 0);
    if (this.lens.css !== optics.css) c.style.transform = optics.css;
    this.lens = optics;
    const left = -this.cam.x/unit, top = -this.cam.y/unit;
    const view = this.world ? viewport(this) : { left, top, right: left+c.clientWidth/unit, bottom: top+c.clientHeight/unit };
    this.projectionView = view;
    view.volume = this.volume = volumeCamera(view,this.g,optics.d);
    if (idle) {
      ctx.resetTransform();
      this.night.clipIdle(ctx, dpr*unit, view);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.night && this.state?.map.dynamicLight && !this.state.isGM ? '#080b14' : '#0d0b08';
    ctx.fillRect(0, 0, c.width, c.height);
    if (!this.state) return;
    const { map, tokens, isGM } = this.state;
    const g = this.g,
      W = map.cols * g,
      H = map.rows * g;
    ctx.setTransform(dpr * this.cam.z, 0, 0, dpr * this.cam.z, dpr * this.cam.x, dpr * this.cam.y);

    if (this.world) {
      this.world.render(clock);
      ctx.resetTransform();
      ctx.clearRect(0,0,c.width,c.height);
      const {a,b,c:k,d}=this.world.axes;
      ctx.scale(dpr,dpr);
      ctx.translate(c.clientWidth/2,c.clientHeight/2);
      ctx.transform(a,b,k,d,0,0);
      ctx.translate(this.cam.x-c.clientWidth/2,this.cam.y-c.clientHeight/2);
      ctx.scale(this.cam.z,this.cam.z);
    } else {
      // ground
      if (this.ground) {
        ctx.imageSmoothingEnabled = false;
        const { right, bottom } = view;
        // a few new pieces per frame at most; the rest follow on the next frames
        let budget = 6;
        for (const chunk of this.ground) if (chunk.x + chunk.w >= left && chunk.x <= right && chunk.y + chunk.h >= top && chunk.y <= bottom) {
          if (!chunk.canvas && budget-- > 0) chunk.canvas = chunk.make();
          if (chunk.canvas) ctx.drawImage(chunk.canvas, chunk.x * g, chunk.y * g, chunk.w * g, chunk.h * g);
          else this.dirty = true;
        }
        for (const draw of this.layers) draw(ctx, g, view);
        this.walls3d?.(ctx,g,view,optics.d);
        this.objects.begin();
        const treeTime = this.reducedMotion.matches ? 0 : clock;
        const focus = this.treeFocus && {
          x:left+this.treeFocus.x/unit, y:top+this.treeFocus.y/unit
        };
        this.treeMasks = this.trees?.(ctx,g,view,unit,optics.d,treeTime,focus,this.objects) || [];
        this.objects(ctx,g,view);
        this.animSeen = this.anim?.draw(ctx, g, treeTime, view) || 0;
        if (this.treeMasks.length) this.animSeen = 1;
        // buildings standing up (perspective.js); the old flat roofs when it is off
        if (this.perspective?.active) {
          const eyes = tokens.filter((t) => isGM ? t.owner : t.owner === this.state.me).map((t) => {
            const at = this.glidePos(t.id,clock) || t;
            return { x: at.x + t.size / 2, y: at.y + t.size / 2 };
          });
          if (this.perspective.draw(ctx, g, { eyes, isGM, unit: g * this.cam.z, view })) this.dirty = true;
        } else drawRoofs(ctx,this.state.sector?.buildings,g,tokens.filter(t=>t.owner===this.state.me),isGM,g*this.cam.z,view);
        // the place's own light: a swamp is dark, grey-green and misty (mood.js)
        ctx.imageSmoothingEnabled = true;
        if (this.mood && drawMood(ctx, this.mood, g, this.reducedMotion.matches ? 0 : performance.now(), view, map.cols, map.rows, !!this.night)) this.animSeen = this.animSeen || 1;
      } else if (this.bg) drawBackground(ctx, this.bg, map.placement, W, H);
      else {
        ctx.fillStyle = '#2a241b';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        for (let x = 0; x < map.cols; x++)
          for (let y = 0; y < map.rows; y++) if ((x * 7 + y * 13) % 5 === 0) ctx.fillRect(x * g + 6, y * g + 9, g * 0.4, g * 0.25);
      }

      if (optics.d && !this.night && !this.roomFade) {
        ctx.save();
        if (this.state.sector?.env === 'arca' && unit>22 && c.clientHeight) {
          arkSun(ctx,g,view,this.reducedMotion.matches ? 0 : clock);
          this.animSeen = 1;
        }
        const haze = ctx.createLinearGradient(0,top*g,0,view.bottom*g);
        haze.addColorStop(0,'#a1c9be50');
        haze.addColorStop(.42,'#e5ad5609');
        haze.addColorStop(.72,'#38241a00');
        haze.addColorStop(1,'#110e1c4d');
        ctx.globalAlpha = optics.d;
        ctx.fillStyle = haze;
        ctx.fillRect(left*g,top*g,c.clientWidth/this.cam.z,c.clientHeight/this.cam.z);
        ctx.restore();
      }
      if (this.night) this.night(ctx, g, this.reducedMotion.matches ? 0 : performance.now(), view);
    }
    let room = this.room;
    if (this.roomFade && this.world?.covil) {
      const lift = heightAtCell(this.state.sector,room.x+room.w/2,room.y+room.h/2);
      room = {...room,...this.raised(room.x,room.y,lift)};
    }
    if (this.roomFade) roomLight(ctx, room, g, this.roomFade);

    // tiles being painted (preview until the server confirms)
    if (this.paint?.tile) {
      ctx.fillStyle = 'rgba(242,193,78,0.35)';
      for (const [a,b] of this.paint.cells.values()) {
        const {x,y} = this.raised(a,b);
        ctx.fillRect(x*g,y*g,g,g);
      }
    }

    // the GM's wall marks: red cross = counts as a wall, green ring = walkable
    if (isGM && this.state.sector) {
      // with the 🧱 tool, show which objects block walking (the marks below override them)
      if (this.tool === 'wall') {
        const sec = this.state.sector, cols = map.cols;
        ctx.fillStyle = 'rgba(232,150,60,0.22)';
        ctx.strokeStyle = 'rgba(232,150,60,0.7)';
        ctx.lineWidth = Math.max(1, 1.5 / this.cam.z);
        for (const i of objectCells(sec.tiles, cols, campGround(sec))) {
          const {x,y} = this.raised(i % cols, (i / cols) | 0);
          ctx.fillRect(x * g, y * g, g, g);
          ctx.strokeRect(x * g + 2, y * g + 2, g - 4, g - 4);
        }
      }
      const marks = { ...(this.state.sector.walls || {}) };
      if (this.paint?.wall) for (const k of this.paint.cells.keys()) marks[k] = this.paint.wall;
      ctx.lineWidth = Math.max(2, 3 / this.cam.z);
      for (const [k, m] of Object.entries(marks)) {
        const {x,y} = this.raised(...k.split(',').map(Number));
        if (m === 'b') {
          ctx.fillStyle = 'rgba(217,83,79,0.28)';
          ctx.fillRect(x * g, y * g, g, g);
          ctx.strokeStyle = 'rgba(217,83,79,0.9)';
          ctx.beginPath();
          ctx.moveTo(x * g + g * 0.2, y * g + g * 0.2);
          ctx.lineTo(x * g + g * 0.8, y * g + g * 0.8);
          ctx.moveTo(x * g + g * 0.8, y * g + g * 0.2);
          ctx.lineTo(x * g + g * 0.2, y * g + g * 0.8);
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(120,200,110,0.9)';
          ctx.strokeRect(x * g + 4, y * g + 4, g - 8, g - 8);
        }
      }
    }

    if (!this.state.sector && map.arkNight) {
      ctx.fillStyle = 'rgba(5,12,35,.54)';
      ctx.fillRect(0,0,W,H);
    }
    // grid
    const editing = isGM && ['wall','paint','item','break','hide','reveal'].includes(this.tool);
    if (this.state.sector ? !this.world : map.showGrid !== false) {
      const showGrid = !this.ground || isGM || this.drag?.type === "token" || this.state.table?.fight || this.tactics?.moving;
      const alpha = gridAlpha(editing, this.drag?.type === 'token', this.state.table?.fight?.active);
      ctx.strokeStyle = !showGrid ? 'transparent' : this.night ? `rgba(232,220,196,${alpha})` : this.ground ? 'rgba(232,220,196,0.08)' : 'rgba(232,220,196,0.16)';
      ctx.lineWidth = 1 / this.cam.z;
      ctx.beginPath();
      for (let x = 0; x <= map.cols; x++) {
        ctx.moveTo(x * g, 0);
        ctx.lineTo(x * g, H);
      }
      for (let y = 0; y <= map.rows; y++) {
        ctx.moveTo(0, y * g);
        ctx.lineTo(W, y * g);
      }
      ctx.stroke();
    }

    // fog
    const light = map.dynamicLight && !isGM;
    // the dark beyond sight: warm black by day, a deep night blue at the Ark's night
    const dark = this.night ? '8,11,20' : '13,11,8';
    // The soft radial fade follows movement, but obstacle edges stay
    // anchored to the authoritative cells even during predicted steps.
    const eyes = light ? tokens.filter(t => t.owner === this.state.me) : [];
    const eye = eyes.length === 1 ? eyes[0] : null;
    const eyeAt = eye && (this.glidePos(eye.id,clock) || eye);
    let mask;
    // The Covil's vision texture applies fog at the actual surface height.
    if (!this.world?.covil && (light || map.fog || map.preview)) {
      ctx.save();
      // fog: one pixel per cell, scaled up smoothly so the edge of what is seen fades out.
      // dynamic sight: a finer, blurred mask so the lit area has a soft, round rim.
      ctx.imageSmoothingEnabled = true;
      if (!light) {
        if (map.preview && !map.fog) ctx.globalAlpha = .64;
        ctx.drawImage(this.fogImage(map, isGM), 0, 0, W, H);
      } else {
        // the open camp has no one-cell corridors to lose, so it gets a wider blur:
        // the shadows behind tents and trees come out round instead of boxy
        const m = mask = this.sightImage(map, dark, this.state.sector?.camp ? 3 : 2);
        ctx.fillStyle = `rgb(${dark})`;
        if (!m) ctx.fillRect(0, 0, W, H);
        else {
          const bx = m.x * g, by = m.y * g, bw = m.cols * g, bh = m.rows * g;
          // solid dark around the box, the soft mask inside it
          ctx.fillRect(0, 0, W, by);
          ctx.fillRect(0, by + bh, W, H - by - bh);
          ctx.fillRect(0, by, bx, bh);
          ctx.fillRect(bx + bw, by, W - bx - bw, bh);
          ctx.drawImage(m.canvas, bx, by, bw, bh);
        }
      }
      ctx.restore();
    }

    if (light) {
      let centre;
      if (eye) {
        centre = { ...this.raised(eyeAt.x+eye.size/2,eyeAt.y+eye.size/2,footHeight(this.state.sector,eyeAt,eye.size)), radius: map.lightRadius || 5 };
        const x=centre.x*g, y=centre.y*g;
        // fully dark a little inside the outermost seen cells, so the rim is a circle, not their stair steps
        const radius=Math.max(eye.size/2+.5,(map.lightRadius||5)-.1)*g;
        const shade=ctx.createRadialGradient(x,y,radius*.35,x,y,radius);
        shade.addColorStop(0,`rgba(${dark},0)`);
        shade.addColorStop(.4,`rgba(${dark},.1)`);
        shade.addColorStop(.7,`rgba(${dark},.38)`);
        shade.addColorStop(.9,`rgba(${dark},.78)`);
        shade.addColorStop(1,`rgba(${dark},1)`);
        // riding with the headlights on: the shade opens along the beam
        const car = eye.ride && tokens.find(t => t.id === eye.ride);
        const b = car && beam(car, map.lightRadius || 5);
        // a flashlight in hand opens a cone the way the mutant faces
        const hand = !b && handBeam(eye, this.state.sheets?.[this.state.me], map.lightRadius || 5);
        if (b) this.beamShade(ctx, shade, b, car, dark, g, W, H);
        else if (hand) this.beamShade(ctx, shade, hand, eye, dark, g, W, H);
        else {
          ctx.fillStyle=shade;
          ctx.fillRect(0,0,W,H);
        }
      }
      if (this.night) {
        ctx.save();
        ctx.scale(g,g);
        if (mask) ctx.clip(mask.outside, 'evenodd');
        farLights(ctx, this.night.lights, 1, this.reducedMotion.matches ? 0 : performance.now(),
          view, map.revealed, centre);
        ctx.restore();
      }
    }

    this.tactics?.draw(ctx, g);
    // the GM's scene: roots, fire, rubble… under the tokens
    this.scene?.under?.(ctx, g, view);

    // where a dragged token can go this move
    if (this.drag?.type === 'token' && this.drag.reach) {
      ctx.fillStyle = 'rgba(242,193,78,0.16)';
      for (const k of this.drag.reach.keys()) {
        if (light && !map.revealed[k]) continue;
        const {x,y} = this.raised(...k.split(',').map(Number));
        ctx.fillRect(x * g + 2, y * g + 2, g - 4, g - 4);
      }
      const t = this.drag.t;
      const x = Math.round(this.drag.wx / g),
        y = Math.round(this.drag.wy / g);
      if (!this.drag.reach.has(`${x},${y}`)) {
        ctx.strokeStyle = '#d9534f';
        ctx.lineWidth = 3 / this.cam.z;
        const p = this.raised(x,y);
        ctx.strokeRect(p.x * g + 2, p.y * g + 2, g * t.size - 4, g * t.size - 4);
      }
    }

    // hidden finds: players see what they found, the GM sees everything
    const hint = this.state.table?.path?.hint;
    if (hint && this.state.sector) {
      ctx.beginPath();
      const dest = this.raised(hint[0]+.5,hint[1]+.5);
      ctx.arc(dest.x*g,dest.y*g, g * 0.68, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffca58';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (this.state.sector) this.drawItems(this.state.sector.items, g, isGM, view);
    if (this.state.sector?.doors?.length || this.doorPending) this.drawDoors(ctx, g, isGM);

    const duel = this.state.table?.fight?.pending;
    const from = duel && tokens.find((t) => t.id === duel.from);
    const to = duel && tokens.find((t) => t.id === duel.to);
    if (from && to) {
      ctx.save();
      ctx.strokeStyle = '#ffcb5c';
      ctx.lineWidth = 3 / this.cam.z;
      ctx.setLineDash([g * 0.1, g * 0.05]);
      ctx.beginPath();
      const a = this.raised(from.x+from.size/2,from.y+from.size/2);
      const b = this.raised(to.x+to.size/2,to.y+to.size/2);
      ctx.moveTo(a.x*g,a.y*g);
      ctx.lineTo(b.x*g,b.y*g);
      ctx.stroke();
      ctx.restore();
    }

    // tokens
    // lower on the screen = in front
    const order = tokens.map((t) => ({ t, p: this.glidePos(t.id, clock) })).sort((a, b) => (a.p?.y ?? a.t.y) + a.t.size - ((b.p?.y ?? b.t.y) + b.t.size));
    const masks = (this.sceneryMasks || []).concat(this.treeMasks || [],this.objects?.masks || []);
    this.fx.drawUnder(ctx, g, clock);
    for (const { t, p } of order) {
      if (t.owner !== this.state.me && this.underRoof((p?.x??t.x)+t.size/2,(p?.y??t.y)+t.size/2)) continue;
      if (t.ride && this.vehicles) continue; // drawn inside the vehicle
      const dragging = this.drag?.type === 'token' && this.drag.t.id === t.id;
      const o = dragging ? null : this.fx.offset(t.id, clock);
      const x = dragging ? this.drag.wx : ((p ? p.x : t.x) + (o?.dx || 0)) * g,
        y = dragging ? this.drag.wy : ((p ? p.y : t.y) + (o?.dy || 0)) * g;
      if (!t.veh && (x/g+2*t.size<view.left || x/g-t.size>view.right ||
          y/g+2*t.size<view.top || y/g-2*t.size>view.bottom)) continue;
      // two steps, each half a stride on one foot, then standing
      const foot = p && p.k < 0.6 ? (p.n % 2 ? 1 : 2) : 0;
      if (this.world) this.world.badge(ctx,t,x,y,dragging ? undefined : footHeight(this.state.sector,p||t,t.size));
      else if (t.veh && this.vehicles) this.vehicles.draw(ctx, t, x, y, g, p, clock);
      else {
        const front = dragging || o?.wings ? [] : masks.filter(m => covers(m,x/g,y/g,t.size));
        if (!dragging && !o?.wings && this.perspective?.active)
          this.perspective.foreground(front,x/g,y/g,t.size);
        if (front.length) this.drawBehind(t,x,y,g,foot,o,front);
        else this.drawToken(t,x,y,g*t.size,foot,o);
      }
    }
    if (!this.world) this.drawDepartures(clock);
    this.vehicles?.over(ctx, g);
    this.tactics?.drawOver?.(ctx, g, this.cam.z);
    this.fx.drawOver(ctx, g, this.cam.z, clock);
    this.scene?.over?.(ctx, g, this.cam.z, order);
    if (this.roomFade) shadeExterior(ctx, room, g, this.roomFade, view);
    if (isCovil(this.state.sector)) this.drawCovilGuide(ctx,g);
    this.drawSpotMark(ctx, g);

    const now = performance.now();
    // pings
    this.pings = this.pings.filter((p) => now - p.t < 1800);
    for (const p of this.pings) {
      if (light && !map.revealed[Math.floor(p.x)+','+Math.floor(p.y)]) continue;
      const k = (now - p.t) / 1800;
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 4 / this.cam.z;
      for (const off of [0, 0.3]) {
        const kk = (k + off) % 1;
        ctx.beginPath();
        const mark = this.raised(p.x,p.y);
        ctx.arc(mark.x * g, mark.y * g, g * (0.2 + kk * 1.4), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // this player just went through a door or up/down stairs: the new place
    // fades in from black with its name
    if (this.scenery) {
      const k = (now - this.scenery.t) / (this.scenery.room ? 1100 : 1400);
      if (k >= 1) this.scenery = null;
      else {
        this.dirty = true;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const w = c.clientWidth, h = c.clientHeight;
        ctx.fillStyle = `rgba(5,6,5,${Math.max(0, 1 - k * (this.stairMotion ? 6 : 1.8))})`;
        if (!this.scenery.room) ctx.fillRect(0, 0, w, h);
        const a = k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1;
        ctx.globalAlpha = Math.max(0, a);
        ctx.font = '600 26px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(14,12,9,0.75)';
        const tw = ctx.measureText(this.scenery.name).width + 36;
        ctx.fillRect(w / 2 - tw / 2, h * 0.22 - 22, tw, 44);
        ctx.fillStyle = '#f2c14e';
        ctx.fillText(this.scenery.name, w / 2, h * 0.22);
        ctx.globalAlpha = 1;
      }
    }
  }

  // Keep the way back legible at the low camera angle. Only annotate
  // discovered passages, and expand the sign when the party approaches.
  drawCovilGuide(ctx,g) {
    const { sector:s, map, isGM, tokens, me, table } = this.state;
    const z=this.cam.z, u=z*g, level=covilLevel(s);
    if (u<14 || this.tool!=='move' || this.drag || table?.fight) return;
    const player = !isGM && tokens.find(t=>t.owner===me);
    const hover = !this.hover && this.tileHover;
    const seen = (x,y) => isGM || !(map.fog || map.dynamicLight) || map.revealed?.[x+','+y]===1;
    const label = (x,y,text,dy) => {
      const pt = this.raised(x+.5,y+.5);
      upright(ctx,pt.x*g,pt.y*g,()=>{
        ctx.scale(1/z,1/z);
        ctx.font='700 12px "Barlow Condensed", sans-serif';
        ctx.textBaseline='middle';
        ctx.textAlign='center';
        const w=Math.ceil(ctx.measureText(text).width)+12;
        ctx.fillStyle='#101818ec';
        ctx.fillRect(-w/2,dy-10,w,20);
        ctx.fillStyle='#d5a255';
        ctx.fillRect(-w/2,dy+9,w,1);
        ctx.fillStyle='#ffe1a0';
        ctx.fillText(text,0,dy);
      });
    };
    let marked=false;
    for(const d of [...s.ladders || [],...s.doors || []]) {
      if (!seen(d.x,d.y) || this.underRoof(d.x,d.y)) continue;
      const over = hover && hover.x===d.x && hover.y===d.y;
      marked ||= over;
      const near = player && Math.hypot(player.x-d.x,player.y-d.y)<3.6;
      const arrow = d.level>level ? '▲' : d.level<level ? '▼' : '▶';
      const text = over || near ? arrow+' '+(d.to || d.name) : arrow;
      label(d.x,d.y,text,.38*u+14);
    }
    if (!hover || marked || u<24 || !seen(hover.x,hover.y)) return;
    const {x,y}=hover;
    if (x<0 || y<0 || x>=map.cols || y>=map.rows || this.underRoof(x,y) || s.tiles[y*map.cols+x]==='X') return;
    const at=this.raised(x,y);
    ctx.save();
    ctx.strokeStyle='#e2ce8cb0';
    ctx.lineWidth=1.5/z;
    ctx.strokeRect((at.x+.04)*g,(at.y+.04)*g,g*.92,g*.92);
    ctx.restore();
    const h=tierAt(s,x,y);
    const delta=player ? h-tierAt(s,player.x,player.y) : 0;
    label(x,y,'ALT. '+h+(delta ? (delta>0?'  ↑':'  ↓')+Math.abs(delta) : ''),.38*u+14);
  }

  // passages (doors, hatches, breaches) that lead to another floor or room:
  // a dark doorway with a warm rim and an arrow; the GM also sees where to
  drawDoors(ctx, g, isGM) {
    const sec = this.state.sector, here = sec.floors?.[sec.floor]?.level ?? 0;
    const t = this.reducedMotion.matches ? 0 : performance.now();
    ctx.save();
    for (const d of sec.doors || []) {
      if (this.underRoof(d.x,d.y)) continue;
      const pt = this.raised(d.x,d.y);
      const x = pt.x * g, y = pt.y * g, pulse = 0.55 + 0.25 * Math.sin(t / 420 + d.x);
      ctx.fillStyle = `rgba(242,193,78,${0.16 * pulse})`;
      ctx.fillRect(x + 1, y + 1, g - 2, g - 2);
      ctx.strokeStyle = `rgba(242,193,78,${0.85 * pulse + 0.1})`;
      ctx.lineWidth = Math.max(1.5, 2 / this.cam.z);
      ctx.strokeRect(x + g * 0.18, y + g * 0.12, g * 0.64, g * 0.8);
      ctx.fillStyle = 'rgba(10,9,7,0.85)';
      ctx.fillRect(x + g * 0.26, y + g * 0.2, g * 0.48, g * 0.68);
      // ▲ up, ▼ down, ▶ same floor
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      const cx = x + g / 2, cy = y + g * 0.54, r = g * 0.16;
      if (d.level > here) { ctx.moveTo(cx - r, cy + r * 0.6); ctx.lineTo(cx + r, cy + r * 0.6); ctx.lineTo(cx, cy - r * 0.8); }
      else if (d.level < here) { ctx.moveTo(cx - r, cy - r * 0.6); ctx.lineTo(cx + r, cy - r * 0.6); ctx.lineTo(cx, cy + r * 0.8); }
      else { ctx.moveTo(cx - r * 0.6, cy - r); ctx.lineTo(cx - r * 0.6, cy + r); ctx.lineTo(cx + r * 0.8, cy); }
      ctx.fill();
      if (isGM && !this.world?.covil) {
        const fs = Math.max(g * 0.26, 11 / this.cam.z), text = '🚪 ' + (d.name ? d.name + ' → ' : '→ ') + d.to;
        ctx.font = `600 ${fs}px "Barlow Condensed", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const w = ctx.measureText(text).width + fs * 0.5;
        ctx.fillStyle = 'rgba(20,17,13,0.82)';
        if(this.world&&this.g*this.cam.z<10)continue;
        upright(ctx,cx,y+g+2,()=>{
          ctx.fillRect(-w/2,0,w,fs*1.3);
          ctx.fillStyle='#f2c14e';
          ctx.fillText(text,0,fs*.65);
        });
      }
    }
    // the GM is linking a passage: the first end, on its floor
    const p = this.doorPending;
    if (isGM && p && p.level === here) {
      ctx.setLineDash([5 / this.cam.z, 4 / this.cam.z]);
      ctx.strokeStyle = '#7fd36b';
      ctx.lineWidth = 3 / this.cam.z;
      const mark = this.raised(p.x,p.y);
      ctx.strokeRect(mark.x * g + 2, mark.y * g + 2, g - 4, g - 4);
    }
    ctx.restore();
    if (sec.doors?.length && t) this.animSeen = this.animSeen || 1;
  }

  // dynamic sight as a soft mask, rebuilt only when what the player sees changes
  // The radial shade around the eye, with a cone cut out of it ahead of the
  // car. Drawn at 8 px a square on a small canvas around the car, so the rest
  // of the map only gets a flat dark fill.
  beamShade(ctx, shade, b, car, dark, g, W, H) {
    const at = this.glidePos(car.id) || car;
    const pos = this.tokenAnchor(car,0,at);
    const hx = pos.x * g, hy = pos.y * g;
    const half = (b.len + 2) * g, k = 8 / g;
    const n = Math.ceil(half * 2 * k);
    const c = this.beamCanvas ||= document.createElement('canvas');
    if (c.width !== n) c.width = c.height = n;
    const o = c.getContext('2d');
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.globalCompositeOperation = 'source-over';
    o.globalAlpha = 1;
    o.clearRect(0, 0, n, n);
    // world coordinates on the small canvas; a gradient made on ctx paints here too
    o.setTransform(k, 0, 0, k, -(hx - half) * k, -(hy - half) * k);
    o.fillStyle = shade;
    o.fillRect(hx - half, hy - half, half * 2, half * 2);
    o.globalCompositeOperation = 'destination-out';
    const L = b.len * g;
    const cut = o.createRadialGradient(hx, hy, 0, hx, hy, L);
    cut.addColorStop(0, 'rgba(0,0,0,1)');
    cut.addColorStop(0.6, 'rgba(0,0,0,1)');
    cut.addColorStop(0.85, 'rgba(0,0,0,.55)');
    cut.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = cut;
    // a full cone, then wider faint ones: a soft edge without canvas filters
    for (const [w, a] of [[0, 1], [0.08, 0.4], [0.16, 0.4], [0.24, 0.35]]) {
      o.globalAlpha = a;
      o.beginPath();
      o.moveTo(hx, hy);
      o.arc(hx, hy, L, b.ang - b.half - w, b.ang + b.half + w);
      o.closePath();
      o.fill();
    }
    const bx = hx - half, by = hy - half, bw = half * 2;
    ctx.save();
    ctx.fillStyle = `rgb(${dark})`;
    ctx.fillRect(0, 0, W, Math.max(0, by));
    ctx.fillRect(0, by + bw, W, Math.max(0, H - by - bw));
    ctx.fillRect(0, by, Math.max(0, bx), bw);
    ctx.fillRect(bx + bw, by, Math.max(0, W - bx - bw), bw);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(c, bx, by, bw, bw);
    ctx.restore();
  }

  sightImage(map, dark = '13,11,8', blur = 2) {
    const { cols, rows, revealed } = map;
    // drawn every frame while walking: skip the signature when the sight is the same object
    const look = dark + '/' + blur;
    if (this.sightFor === revealed && this.sightLook === look && this.sightSig) return this.sight;
    this.sightFor = revealed;
    this.sightLook = look;
    const sig = look + ':' + cols + 'x' + rows + ':' + Object.keys(revealed).filter((k) => revealed[k]).sort().join(';');
    if (this.sightSig === sig) return this.sight;
    this.sightSig = sig;
    const s = softSight(cols, rows, revealed, 8, blur);
    if (!s) return (this.sight = null);
    const f = this.sight?.canvas || document.createElement('canvas');
    if (f.width !== s.w || f.height !== s.h) { f.width = s.w; f.height = s.h; }
    const fc = f.getContext('2d');
    const img = fc.createImageData(s.w, s.h), rgb = dark.split(',').map(Number);
    const pixels = guardedAlpha(s);
    for (let i = 0, j = 0; i < pixels.length; i++, j += 4) {
      img.data[j] = rgb[0]; img.data[j + 1] = rgb[1]; img.data[j + 2] = rgb[2]; img.data[j + 3] = pixels[i];
    }
    fc.putImageData(img, 0, 0);
    const outside = new Path2D();
    outside.rect(0,0,cols,rows);
    for (const key of Object.keys(revealed)) {
      if (!revealed[key]) continue;
      const [x,y] = key.split(',').map(Number);
      outside.rect(x,y,1,1);
    }
    return (this.sight = { outside, canvas: f, x: s.x, y: s.y, cols: s.cols, rows: s.rows });
  }

  // fog as a tiny canvas: unseen cells dark, barely seen (0.5) cells half dark
  fogImage(map, isGM) {
    const { cols, rows, revealed } = map;
    let f = this.fogCanvas;
    // only rebuilt when the sight changes (or the GM paints fog), not every frame
    const key = Object.keys(revealed).length + ':' + isGM;
    if (f && f.width === cols && f.height === rows && this.fogFor === revealed && this.fogKey === key) return f;
    this.fogFor = revealed;
    this.fogKey = key;
    if (!f || f.width !== cols || f.height !== rows) {
      f = this.fogCanvas = document.createElement('canvas');
      f.width = cols;
      f.height = rows;
    }
    const fc = f.getContext('2d');
    const img = fc.createImageData(cols, rows);
    const [none, dim] = isGM ? [175, 80] : [255, 170];
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const cell = x + ',' + y;
        const v = map.preview ? map.preview[cell] || (map.fog && revealed[cell] ? .5 : 0) : revealed[cell];
        const i = (y * cols + x) * 4;
        img.data[i] = 13; img.data[i + 1] = 11; img.data[i + 2] = 8;
        img.data[i + 3] = !v ? none : v < 1 ? dim : 0;
      }
    fc.putImageData(img, 0, 0);
    return f;
  }

  drawItems(items, g, isGM, view) {
    const { ctx } = this;
    ctx.imageSmoothingEnabled = false;
    const s = g * 0.62, o = (g - s) / 2;
    for (const it of items) {
      if (it.x<view.left-2 || it.x>view.right+1 || it.y<view.top-2 || it.y>view.bottom+2) continue;
      if (this.underRoof(it.x,it.y)) continue;
      const pos = this.raised(it.x,it.y);
      const x = pos.x * g, y = pos.y * g;
      ctx.globalAlpha = it.found ? 1 : 0.55;
      if (it.found) {
        const glow = ctx.createRadialGradient(x+g/2,y+g/2,0,x+g/2,y+g/2,g*.68);
        glow.addColorStop(0,'#ffb937aa');
        glow.addColorStop(1,'#ffa02700');
        ctx.fillStyle = glow;
        ctx.fillRect(x-g*.2,y-g*.2,g*1.4,g*1.4);
        ctx.fillStyle = '#1b1017bc';
        ctx.beginPath();
        ctx.ellipse(x+g*.53,y+g*.78,g*.29,g*.08,0,0,Math.PI*2);
        ctx.fill();
      }
      if (this.volume) this.volume(ctx,itemIcon(it.kind),x+o,y+o,s,s,y+o+s,'item');
      else if (!this.world) ctx.drawImage(itemIcon(it.kind), x + o, y + o, s, s);
      if (isGM && !it.found) {
        ctx.strokeStyle = '#f2c14e';
        ctx.lineWidth = 2 / this.cam.z;
        ctx.setLineDash([5 / this.cam.z, 4 / this.cam.z]);
        ctx.strokeRect(x + 3, y + 3, g - 6, g - 6);
        ctx.setLineDash([]);
      }
    }
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
    // Only labels permitted for this seat arrive from the server.
    if (this.state.sector.labels?.length) {
      const fs = Math.max(g * 0.32, 13 / this.cam.z); // stays readable when zoomed out
      ctx.font = `600 ${fs}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (const l of this.state.sector.labels) {
        if (this.underRoof(l.x,l.y)) continue;
        if (this.state.sector.env === 'arca' && g * this.cam.z < 7 && !l.secret) continue;
        const w = ctx.measureText(l.text).width + fs * 0.6;
        const x = l.x * g, y = l.y * g + g / 2;
        if(this.world&&!this.world.labelFits(x/g,y/g,w*this.cam.z,fs*this.cam.z*1.4))continue;
        const at = this.raised(x/g,y/g);
        upright(ctx,at.x*g,at.y*g,()=>{
          ctx.fillStyle = 'rgba(20,17,13,0.82)';
          ctx.fillRect(0, -fs * 0.7, w, fs * 1.4);
          ctx.fillStyle = '#f2c14e';
          ctx.fillText(l.text, fs * 0.3, 0);
        });
      }
    }
    const gate = this.state.sector.departure?.gate;
    if (gate) {
      const {x,y,w,h,south} = gate;
      ctx.save();
      ctx.translate((x+w/2)*g,(y+h/2)*g);
      if (south) ctx.rotate(-Math.PI/2);
      const span = (south?w:h)*g;
      ctx.fillStyle = '#21190cb0';
      ctx.fillRect(-g/2,-span/2,g,span);
      ctx.strokeStyle = '#ffcb64';
      ctx.lineWidth = Math.max(2/this.cam.z,g*.07);
      for (let i=.5;i<span/g;i++) {
        const cy = i*g-span/2;
        ctx.beginPath();
        ctx.moveTo(.16*g,cy-.21*g);
        ctx.lineTo(-.1*g,cy);
        ctx.lineTo(.16*g,cy+.21*g);
        ctx.stroke();
      }
      ctx.fillStyle='#ffcb64';
      ctx.font='bold '+Math.max(.26*g,10/this.cam.z)+'px sans-serif';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.rotate(-Math.PI/2);
      ctx.fillText('SAÍDA',0,.33*g,span*.9);
      ctx.restore();
    }
    if (isGM && this.state.sector.start) {
      const { x, y } = this.raised(this.state.sector.start.x,this.state.sector.start.y);
      ctx.strokeStyle = 'rgba(92,154,58,0.9)';
      ctx.lineWidth = 3 / this.cam.z;
      ctx.strokeRect(x * g + 2, (y - 1) * g + 2, g * 2 - 4, g * 3 - 4);
    }
  }

  // just the sprite of a token (used for afterimages of fast mutations)
  drawSprite(t, x, y, s) {
    const { ctx } = this;
    ctx.imageSmoothingEnabled = false;
    if (!t.img && walks(t.icon)) ctx.drawImage(frameCanvas(t.icon, t.dir || 'down', 0), x, y - s * 0.05, s, s);
    else if (!t.img && iconById[t.icon]) {
      const im = iconImage(t.icon, () => (this.dirty = true));
      if (im.complete && im.naturalWidth) ctx.drawImage(im, x, y - s * 0.05, s, s);
    }
  }
  // insect wings beating behind a flying mutant
  drawWings(cx, cy, s, beat) {
    const { ctx } = this;
    // two pairs of dragonfly wings, beating fast; the front pair a beat behind
    const now = performance.now();
    const speed = beat > 1 ? 18 : 30;
    ctx.save();
    ctx.lineWidth = Math.max(1.5, s * 0.022);
    for (const [pair, dy, len, lag] of [[0, -0.2, 0.44, 0], [1, -0.04, 0.34, 1.3]]) {
      const flap = 0.25 + 0.75 * Math.abs(Math.sin(now / speed + lag));
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(cx + side * s * 0.08, cy + dy * s);
        ctx.rotate(side * (pair ? 0.35 : -0.25));
        ctx.scale(side, flap);
        ctx.beginPath();
        ctx.ellipse(s * len * 0.55, 0, s * len * 0.55, s * 0.11, 0, 0, Math.PI * 2);
        ctx.fillStyle = pair ? 'rgba(170,230,210,0.45)' : 'rgba(215,250,238,0.6)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(30,60,52,0.9)';
        ctx.stroke();
        // a vein down the middle
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(s * len * 0.95, 0);
        ctx.strokeStyle = 'rgba(30,60,52,0.55)';
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  // Cut scenery out of this token only. The pixels underneath already have
  // fog, night lighting and the right animation frame applied to them.
  drawBehind(t,x,y,g,foot,o,front) {
    const ctx = this.ctx, {a,e,f} = ctx.getTransform(), s = g*t.size;
    const left = Math.floor((x-2*s)*a+e), top = Math.floor((y-s)*a+f);
    const canvas = this.tokenBuffer ||= document.createElement('canvas');
    const width = Math.ceil(5*s*a)+2, height = Math.ceil(3*s*a)+2;
    if (canvas.width < width) canvas.width = width;
    if (canvas.height < height) canvas.height = height;
    const c = canvas.getContext('2d');
    c.clearRect(0,0,width,height);
    c.save();
    c.setTransform(a,0,0,a,e-left,f-top);
    this.drawToken(t,x,y,s,foot,o,c);
    c.globalCompositeOperation = 'destination-out';
    c.imageSmoothingEnabled = false;
    // Combine overlapping crowns before fading the character. A dense
    // forest should not make a token vanish through repeated alpha cuts.
    if (front.some(m => m.foliage)) {
      const leaves = this.foliageBuffer ||= document.createElement('canvas');
      if (leaves.width < width) leaves.width = width;
      if (leaves.height < height) leaves.height = height;
      const layer = leaves.getContext('2d');
      layer.clearRect(0,0,width,height);
      layer.save();
      layer.setTransform(a,0,0,a,e-left,f-top);
      layer.imageSmoothingEnabled = false;
      for (const m of front) if (m.foliage) m.paint(layer,g);
      layer.restore();
      c.save();
      c.resetTransform();
      c.globalAlpha = .64;
      c.drawImage(leaves,0,0);
      c.restore();
    }
    for (const m of front) {
      if (m.foliage) continue;
      c.globalAlpha = m.alpha ?? (m.depth===Infinity ? 1 : .8);
      if (m.paint) m.paint(c,g,m.time || 0);
      else c.drawImage(m.sprite,m.left*g,m.top*g,m.w*g,m.h*g);
    }
    c.restore();
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(canvas,0,0,width,height,left,top,width,height);
    ctx.restore();
  }

  drawToken(t, x, y, s, foot = 0, o = null, ctx = this.ctx) {
    // small creatures (a pack of rats) stand inside their square, feet on its floor
    if (t.scale) {
      x += (s * (1 - t.scale)) / 2;
      y += s * (1 - t.scale) * 0.8;
      s *= t.scale;
    }
    const r = s / 2 - 4, cx = x + s / 2, cy = y + s / 2;
    const redraw = () => (this.dirty = true);
    ctx.save();
    if (t.hidden) ctx.globalAlpha = 0.5;
    if (o?.alpha !== undefined && o.alpha !== 1) ctx.globalAlpha *= o.alpha;
    const defeated = !t.owner && this.state.table?.npc?.[t.id]?.defeated;
    const lift = defeated ? 0 : (o?.lift || 0) * s;
    const layDown = () => {
      ctx.save();
      ctx.translate(cx, y + s * 0.68);
      ctx.scale(0.9, 0.62);
      ctx.rotate(Math.PI / 2);
      ctx.translate(-cx, -cy);
      ctx.globalAlpha *= 0.78;
    };
    if (!t.img && iconById[t.icon]) {
      const im = iconImage(t.icon, redraw);
      const active = this.state.table?.fight?.active === t.id;
      const mine = t.owner === this.state.me || t.handler === this.state.me;
      // the shadow stays on the ground and shrinks while the token is in the air
      const shrink = 1 - Math.min(0.45, lift / s * 0.6);
      ctx.beginPath();
      ctx.ellipse(cx, y + s * 0.85, s * 0.39 * shrink, s * 0.11 * shrink, 0, 0, Math.PI * 2);
      ctx.fillStyle = lift ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.72)';
      ctx.fill();
      if (t.hidden) ctx.setLineDash([6, 4]);
      if (active || mine) {
        ctx.lineWidth = Math.max(5, s * 0.085);
        ctx.strokeStyle = active ? '#ffca58' : '#fff4e0';
        ctx.stroke();
      }
      ctx.strokeStyle = t.color;
      ctx.lineWidth = Math.max(2, s * 0.035);
      ctx.stroke();
      ctx.imageSmoothingEnabled = false;
      if (defeated) {
        layDown();
        foot = 0;
      }
      if (!defeated) ctx.save();
      if (!defeated && o?.wings) this.drawWings(cx, cy - lift, s, o.wings);
      if (!defeated && o?.tilt) {
        ctx.translate(cx, y + s * 0.85);
        ctx.rotate(o.tilt * Math.PI);
        ctx.translate(-cx, -(y + s * 0.85));
      }
      if (o?.flash) ctx.filter = 'brightness(1.6) sepia(1) saturate(6) hue-rotate(-40deg)';
      const saur = !defeated && isSaurian(t.icon) && !this.reducedMotion.matches ? saurianFrame(t.icon, saurianSeed(t.id), performance.now()) : null;
      const art = walks(t.icon) ? frameCanvas(t.icon, t.dir || 'down', lift ? 1 + (Math.floor(performance.now()/120)%2) : foot)
        : saur || (im.complete && im.naturalWidth ? im : null);
      if (art) {
        const top = y - s*.05 - lift;
        if (!defeated && this.volume) this.volume(ctx,art,x,top,s,s,y+s*.87-lift,'actor');
        else ctx.drawImage(art,x,top,s,s);
      }
      if (!defeated) ctx.restore();
    } else {
      if (defeated) layDown();
      else if (this.volume) {
        // Uploaded portraits stay on an enamel counter with a brass bevel.
        for (let i=4;i>0;i--) {
          ctx.fillStyle = i===4 ? '#151317' : i===1 ? '#c6924e' : '#65432c';
          ctx.beginPath();
          ctx.arc(cx,cy+i*s*.027*this.lens.d,r,0,Math.PI*2);
          ctx.fill();
        }
      }
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (t.img) {
        const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r);
        g.addColorStop(0, '#333');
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
      } else {
        const initials = t.label.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
        ctx.fillStyle = '#120f0b';
        ctx.font = `700 ${Math.round(r * 0.8)}px "Barlow Condensed", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(initials, cx, cy + 1);
      }
      if (this.state.table?.fight?.active === t.id) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffca58';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      // ring in the token's colour (players' own token gets a bright inner ring)
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(3, s * 0.05);
      ctx.strokeStyle = t.img ? t.color : '#120f0b';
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
    }
    if (defeated) ctx.restore();
    if (!t.label && !defeated) { ctx.restore(); return; }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // one of a pack shows just its number
    const label = defeated ? 'Derrotado' : t.scale && /\d+$/.test(t.label) ? t.label.match(/\d+$/)[0] : t.label;
    // big monsters keep a name tag the size of a person's
    ctx.font = `600 ${Math.max(12, Math.round(Math.min(s, this.g * 1.2) * 0.18))}px "Barlow Condensed", sans-serif`;
    const tw = ctx.measureText(label).width + 8;
    const th = Math.max(Math.min(s, this.g * 1.2) * 0.22, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(cx - tw / 2, y + s - 6, tw, th);
    ctx.fillStyle = defeated ? '#ff9878' : '#e8dcc4';
    ctx.fillText(label, cx, y + s - 6 + th / 2);
    ctx.restore();
  }
}
