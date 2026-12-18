// Buildings standing up: an oblique "3/4" view over the grid.
//
// The server sends, for the floor a person looks at, the built columns above
// it (sector.volumes: blobs of cells with how many storeys rise over this
// floor, see volumes() in sectors.js). Each column is drawn as a block whose
// roof is lifted up the screen by its height and whose front (south) wall
// hangs down to the ground line: a house covers the squares just behind it.
// Floors below are never drawn.
//
// A character behind a roof leaves a faint silhouette without revealing
// the interior. Entering the building fades the roof away.
import { enclosed } from './exploration.js';
import { arkRoof } from './ark-art.js';

const P = 16; // art pixels per square (the ground art uses the same)

// squares a column of `n` storeys rises on screen: one storey a little over a
// square, tall towers squeezed hard so a 25-storey tower does not fill the screen
export function rise(n) {
  if (n <= 0) return 0;
  // past four storeys a tower only grows a little more, so its front stays a band
  return n <= 4 ? n * 1.1 : Math.min(6, 4.4 + (n - 4) * 0.08);
}

const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const ROOFS = ['#635848', '#576261', '#705348'];
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))));
  return `rgb(${c.join(',')})`;
};

// one building: its heights, its art (drawn once) and its outline
class Blob {
  constructor(b, env, buildings, open = true) {
    Object.assign(this, { id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, roof: b.roof || 0, door: b.door || null });
    this.full = [...b.hs].map((c) => c.charCodeAt(0) - 48);
    // open: only the outer walls stand up (the roof is left off), so the
    // building keeps its height but covers far less of the map
    const W = b.w, H = b.h, full = this.full;
    const edge = (x, y) => {
      const n = full[y * W + x];
      return [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        return nx < 0 || ny < 0 || nx >= W || ny >= H || full[ny * W + nx] < n;
      });
    };
    this.n = open ? full.map((n, k) => (n && edge(k % W, (k / W) | 0) ? n : 0)) : full;
    this.open = open;
    this.top = Math.max(0, ...this.n);
    this.lift = rise(this.top);
    this.up = Math.ceil(this.lift); // squares the art reaches above the footprint
    this.env = env;
    this.house = env === 'arca' ? (buildings || []).find((x) => x.id === b.id) : null;
    this.alpha = 1;
  }
  at(x, y) {
    x -= this.x; y -= this.y;
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.full[y * this.w + x];
  }
  // the drawn column at a square (open: the outer walls only)
  wall(x, y) {
    x -= this.x; y -= this.y;
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.n[y * this.w + x];
  }
  // what the person's character is doing next to it: 'in', 'behind' or null
  relation(cx, cy) {
    const x = Math.floor(cx), y = Math.floor(cy);
    if (this.at(x, y)) return 'in';
    if (x < this.x || x >= this.x + this.w || cy < this.y - this.up || cy >= this.y + this.h) return null;
    // a column south of the character whose drawn block reaches up over it
    for (let yy = y + 1; yy < this.y + this.h; yy++) {
      const n = this.wall(x, yy);
      if (n && yy + 1 - rise(n) - 1 < cy + 0.35) return 'behind';
    }
    return null;
  }
  // open buildings: thin outer walls (a third of a square) standing at the
  // very edge of the footprint, so the building is no wider than its plan
  openArt() {
    const T = 5; // wall thickness in art pixels (of 16)
    const W = this.w * P, H = (this.h + this.up) * P, oy = this.up;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const edge = document.createElement('canvas');
    edge.width = W; edge.height = H;
    const e = edge.getContext('2d');
    e.strokeStyle = '#f4e2b8';
    e.lineWidth = 2;
    const roofCol = ROOFS[this.roof % 3];
    const wall = shade(roofCol, -0.28), wallDark = shade(roofCol, -0.5), ledge = shade(roofCol, -0.62), cap = shade(roofCol, 0.1);
    const full = this.full, w = this.w, h = this.h;
    const lower = (x, y, n) => x < 0 || y < 0 || x >= w || y >= h || full[y * w + x] < n;
    // the strips of wall in each square: [x, y, width, depth] in art pixels
    const strips = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const n = this.n[y * w + x];
        if (!n) continue;
        const N = lower(x, y - 1, n), S = lower(x, y + 1, n), Wt = lower(x - 1, y, n), E = lower(x + 1, y, n);
        const px = x * P, py = y * P, list = [];
        if (N) list.push([px, py, P, T]);
        if (S) list.push([px, py + P - T, P, T]);
        if (Wt) list.push([px, py, T, P]);
        if (E) list.push([px + P - T, py, T, P]);
        // an inside corner: only the corner square
        if (!N && !Wt && lower(x - 1, y - 1, n)) list.push([px, py, T, T]);
        if (!N && !E && lower(x + 1, y - 1, n)) list.push([px + P - T, py, T, T]);
        if (!S && !Wt && lower(x - 1, y + 1, n)) list.push([px, py + P - T, T, T]);
        if (!S && !E && lower(x + 1, y + 1, n)) list.push([px + P - T, py + P - T, T, T]);
        for (const r of list) strips.push({ r, n, gx: this.x + x, gy: this.y + y });
      }
    // back to front: the strip whose foot is lower on the screen is drawn later
    strips.sort((a, b) => a.r[1] + a.r[3] - (b.r[1] + b.r[3]));
    for (const { r: [sx, sy, sw, sd], n, gx, gy } of strips) {
      const L = rise(n) * P, foot = sy + sd + oy * P, top = foot - L;
      c.fillStyle = wall;
      c.fillRect(sx, top, sw, L);
      const per = L / n, band = per >= 6 ? 1 : Math.ceil(6 / per);
      for (let k = 0; k < n; k += band) {
        const ly = foot - (k + 1) * per;
        c.fillStyle = ledge;
        c.fillRect(sx, Math.round(ly), sw, 1);
        if (sw >= P && per >= 5) {
          const q = hash(gx, gy, k);
          c.fillStyle = q < 0.12 ? '#d6a448' : q < 0.3 ? '#5a4a36' : '#191c1f';
          if (q < 0.85) c.fillRect(sx + 5, Math.round(ly + per * 0.3), 6, Math.max(2, Math.round(per * 0.45)));
        }
      }
      if (this.door && this.door.x === gx && this.door.y === gy && sw >= P) {
        c.fillStyle = '#120f0c';
        c.fillRect(sx + 3, foot - Math.min(per, P) * 0.9, P - 6, Math.min(per, P) * 0.9);
      }
      c.fillStyle = wallDark;
      c.fillRect(sx, foot - 2, sw, 2);
      // the top of the wall, lifted by the height
      c.fillStyle = cap;
      c.fillRect(sx, top - sd, sw, sd);
      c.fillStyle = 'rgba(0,0,0,.25)';
      c.fillRect(sx, top - 1, sw, 1);
      e.strokeRect(sx + 1, top - sd + 1, sw - 2, sd - 2);
    }
    this.canvas = cv;
    this.edge = edge;
    return cv;
  }
  art() {
    if (this.canvas) return this.canvas;
    if (this.open) return this.openArt();
    const W = this.w * P, H = (this.h + this.up) * P, oy = this.up;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const edge = document.createElement('canvas');
    edge.width = W; edge.height = H;
    const e = edge.getContext('2d');
    e.strokeStyle = '#f4e2b8';
    e.lineWidth = 2.5;
    const roofCol = ROOFS[this.roof % 3];
    const wall = shade(roofCol, -0.28), wallDark = shade(roofCol, -0.5), ledge = shade(roofCol, -0.62);
    const ark = !this.open && this.house && this.n.every((v) => v === this.top) && arkRoof(this.house);
    // north to south: a block further south hides the ones behind it
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const n = this.n[y * this.w + x];
        if (!n) continue;
        const L = rise(n), px = x * P, base = (y + 1 + oy) * P, top = base - L * P; // top of the south wall
        const gx = this.x + x, gy = this.y + y;
        // the south wall
        c.fillStyle = wall;
        c.fillRect(px, top, P, L * P);
        const per = (L * P) / n; // pixels a storey
        const band = per >= 6 ? 1 : Math.ceil(6 / per); // squeezed towers: a line every few storeys
        for (let s = 0; s < n; s += band) {
          const sy = base - (s + 1) * per;
          c.fillStyle = ledge;
          c.fillRect(px, Math.round(sy), P, 1);
          if (per >= 5) {
            // a window a square, some boarded, a few with a lamp behind
            const r = hash(gx, gy, s);
            const wh = Math.max(2, Math.round(per * 0.45)), wy = Math.round(sy + per * 0.3);
            c.fillStyle = r < 0.12 ? '#d6a448' : r < 0.3 ? '#5a4a36' : '#191c1f';
            if (r < 0.85) c.fillRect(px + 5, wy, 6, wh);
            if (r >= 0.3 && r < 0.36) { c.fillStyle = '#7a5d3c'; c.fillRect(px + 4, wy + 1, 8, 1); }
          }
        }
        // the door on the ground storey, where the house has one on this side
        if (this.door && this.door.x === gx && this.door.y === gy) {
          c.fillStyle = '#120f0c';
          c.fillRect(px + 3, base - Math.min(per, P) * 0.9, P - 6, Math.min(per, P) * 0.9);
        }
        // stains running down, grime at the foot
        if (hash(gx, gy, 9) < 0.35) { c.fillStyle = 'rgba(20,16,12,.25)'; c.fillRect(px + Math.floor(hash(gx, gy, 3) * 12), top, 2, L * P * 0.6); }
        c.fillStyle = wallDark;
        c.fillRect(px, base - 2, P, 2);
        // sides of the block where the neighbour is lower
        const west = x ? this.n[y * this.w + x - 1] : 0, east = x < this.w - 1 ? this.n[y * this.w + x + 1] : 0;
        if (west < n) { c.fillStyle = 'rgba(255,240,210,.10)'; c.fillRect(px, top, 1, L * P); }
        if (east < n) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px + P - 1, top, 1, L * P); }
        // the roof, lifted by the height
        const ry = top - P;
        if (!ark) {
          c.fillStyle = roofCol;
          c.fillRect(px, ry, P, P);
          const r = hash(gx, gy, 1);
          c.fillStyle = shade(roofCol, -0.12);
          if (r < 0.5) c.fillRect(px, ry + ((gy * 7) % 4) * 4, P, 1); // tar-paper courses
          if (r > 0.94) { c.fillStyle = '#3a3a36'; c.fillRect(px + 4, ry + 4, 7, 6); c.fillStyle = '#55554e'; c.fillRect(px + 4, ry + 4, 7, 2); } // a vent box
          else if (r > 0.9) { c.fillStyle = 'rgba(70,90,96,.55)'; c.fillRect(px + 3, ry + 7, 9, 4); } // a puddle
          else if (r > 0.86) { c.fillStyle = '#4b4136'; c.fillRect(px + 6, ry + 9, 3, 2); c.fillRect(px + 10, ry + 5, 2, 2); } // rubble
        }
        // parapet and outline where the roof meets a lower neighbour
        const north = y ? this.n[(y - 1) * this.w + x] : 0, south = y < this.h - 1 ? this.n[(y + 1) * this.w + x] : 0;
        c.fillStyle = shade(roofCol, 0.12);
        if (!ark) {
          if (north < n) c.fillRect(px, ry, P, 2);
          if (west < n) c.fillRect(px, ry, 2, P);
          if (east < n) c.fillRect(px + P - 2, ry, 2, P);
          if (south < n) { c.fillStyle = shade(roofCol, -0.35); c.fillRect(px, ry + P - 2, P, 2); }
        }
        e.beginPath();
        if (north < n) { e.moveTo(px, ry); e.lineTo(px + P, ry); }
        if (west < n) { e.moveTo(px, ry); e.lineTo(px, west ? base - rise(west) * P : base); }
        if (east < n) { e.moveTo(px + P, ry); e.lineTo(px + P, east ? base - rise(east) * P : base); }
        if (south < n) { e.moveTo(px, top); e.lineTo(px + P, top); }
        if (!south) { e.moveTo(px, base); e.lineTo(px + P, base); }
        e.stroke();
      }
    // the Arca's sheet roofs keep their own art, lifted like the rest
    if (ark) c.drawImage(ark, 0, (oy - this.lift) * P, W, this.h * P);
    if (!ark && this.top === 1 && this.n.every(v => v === 1)) {
      // Salvaged sheet metal, with overlapping panels, seams and a raised ridge.
      const start = Math.round((oy-this.lift)*P), ridge = Math.floor(this.h*P*.43);
      c.save();
      c.translate(0,start);
      c.beginPath(); c.rect(1,1,W-2,this.h*P-2); c.clip();
      const colors = ['#904c35','#455e60','#77644c'];
      const base = colors[this.roof%3];
      for (let y=0;y<this.h*P;y+=28) for (let x=0;x<W;x+=12) {
        const r = hash(this.x+x,this.y+y);
        c.fillStyle = shade(base,(r-.5)*.24);
        c.fillRect(x,y,12,28);
        c.fillStyle = '#211b1955';
        c.fillRect(x,y,1,28); c.fillRect(x,y,12,1);
        c.fillStyle = '#f6d5aa38';
        c.fillRect(x+1,y+1,1,27); c.fillRect(x+7,y+1,1,27);
        c.fillStyle = '#26191199'; c.fillRect(x+4,y+3,1,1);
        if (r<.2) { c.fillStyle='#45281d55'; c.fillRect(x+3,y+1,2,Math.ceil(r*75)); }
      }
      c.fillStyle='#150e1255'; c.fillRect(0,0,W,ridge);
      c.fillStyle='#231917'; c.fillRect(0,ridge,W,5);
      c.fillStyle=shade(base,.32); c.fillRect(0,ridge,W,2);
      c.fillStyle='#291e1b'; c.fillRect(0,this.h*P-4,W,4);
      c.fillStyle=shade(base,.2); c.fillRect(0,this.h*P-5,W,1);
      const vent = Math.floor(W*.72);
      c.fillStyle='#21191855'; c.fillRect(vent+4,ridge-16,14,15);
      c.fillStyle='#302723'; c.fillRect(vent,ridge-22,13,16);
      c.fillStyle='#857663'; c.fillRect(vent+1,ridge-21,11,13);
      c.fillStyle='#302723';
      for (let i=0;i<4;i++) c.fillRect(vent+2,ridge-19+i*3,9,2);
      c.restore();
    }
    this.canvas = cv;
    this.edge = edge;
    return cv;
  }
}

export class Perspective {
  constructor() {
    this.blobs = [];
    this.ref = null;
    this.on = localStorage.getItem('zt:perspective') !== 'off';
    this.open = true; // keep the tactical overview unobstructed
  }
  toggle(on = !this.on) {
    this.on = on;
    localStorage.setItem('zt:perspective', on ? 'on' : 'off');
  }
  set(sector, open = false) {
    const v = sector?.volumes;
    if (v === this.ref && sector?.env === this.env && this.open === open) return;
    this.open = open;
    this.ref = v;
    this.env = sector?.env;
    const old = new Map(this.blobs.map((b) => [b.id + ':' + b.x + ',' + b.y, b]));
    this.blobs = (v?.blobs || []).map((b) => {
      const prev = old.get(b.id + ':' + b.x + ',' + b.y);
      const house = sector.buildings?.find(h => h.id === b.id);
      // Roof only a known house, never the rectangle around several ruins.
      const closed = !open && house && enclosed(house) && house.w === b.w && house.h === b.h &&
        house.x === b.x && house.y === b.y && !v.base;
      const blob = new Blob({ ...b, door: house?.door }, sector.env, sector.buildings, !closed);
      if (prev) blob.alpha = prev.alpha;
      return blob;
    });
  }
  // is there something to draw (the old flat roofs are not drawn then)
  get active() { return this.on && this.blobs.length > 0; }
  foreground(out,x,y,size) {
    if (this.open) return;
    for (const b of this.blobs) {
      if (!b.alpha || x+size<=b.x || x>=b.x+b.w || y>=b.y+b.h || y+size<=b.y-b.up) continue;
      const rel = b.relation(x+size/2,y+size/2);
      if (rel==='behind' || (rel==='in' && !b.open))
        out.push({sprite:b.art(),left:b.x,top:b.y-b.up,w:b.w,h:b.h+b.up,alpha:rel==='behind' ? .76*b.alpha : b.alpha});
    }
  }
  // eyes: [{x, y}] centres of the characters that make buildings fade;
  // returns true while a fade is still running
  draw(ctx, g, { eyes, isGM, unit, view }) {
    if (!this.active) return false;
    // the GM sees through the houses when zoomed in, a town when zoomed out
    const gmAlpha = isGM ? 0.35 + 0.65 * Math.max(0, Math.min(1, (40 - unit) / 12)) : 1;
    let moving = false;
    for (const b of this.blobs) {
      if (view && (b.x > view.right + 1 || b.y - b.up > view.bottom + 1 || b.x + b.w < view.left - 1 || b.y + b.h < view.top - 1)) continue;
      let rel = null;
      for (const e of eyes) {
        const r = b.relation(e.x, e.y);
        if (r === 'in') { rel = 'in'; break; }
        if (r) rel = r;
      }
      const want = rel === 'in' ? 0 : gmAlpha;
      if (Math.abs(b.alpha - want) > 0.01) { b.alpha += (want - b.alpha) * 0.25; moving = true; }
      else b.alpha = want;
      const art = b.art(), x = b.x * g, y = (b.y - b.up) * g, w = b.w * g, h = (b.h + b.up) * g;
      const a0 = ctx.globalAlpha;
      if (b.alpha > 0.01) {
        // a soft shadow on the ground to the south-east, under the block
        if (b.alpha > 0.5) {
          ctx.globalAlpha = a0 * (b.alpha - 0.5) * 0.6;
          ctx.fillStyle = '#100c0a';
          ctx.fillRect(x + g * 0.3, (b.y + b.h) * g, w - g * 0.2, g * 0.35);
        }
        ctx.globalAlpha = a0 * b.alpha;
        ctx.drawImage(art, x, y, w, h);
      }
      if (!b.open && b.door && b.alpha > .05) {
        // A warm sill on the actual entrance, including side and rear doors.
        const {x:dx,y:dy} = b.door;
        ctx.fillStyle = '#271a12';
        ctx.fillRect((dx+.04)*g,(dy+.68)*g,.92*g,.25*g);
        ctx.fillStyle = '#f3bd68';
        ctx.fillRect((dx+.09)*g,(dy+.71)*g,.82*g,.09*g);
      }
      // the silhouette: the outline stays while the walls go see-through
      const outline = rel === 'in' ? (b.open ? 0.28 : 0) : 1 - b.alpha;
      if (outline > 0.05) {
        ctx.globalAlpha = a0 * Math.min(0.9, outline);
        ctx.drawImage(b.edge, x, y, w, h);
      }
      ctx.globalAlpha = a0;
    }
    return moving;
  }
}
