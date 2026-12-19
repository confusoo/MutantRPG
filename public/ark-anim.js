// What moves in the Arca's new districts, drawn over the cached ground every
// few frames and only for what is in view: smoke from stovepipes and stacks,
// the bulbs of the market's strings of lights, washing swaying on its lines,
// glints on the river, a fishing float bobbing by the jetties, the flames of
// the fire pits. With reduced motion it draws one still frame (t = 0). From
// far away (a cell under 7 screen pixels) none of it shows, so nothing is
// drawn and the map stops ticking.
import { camp, propShown } from './camp.js';
import { SCENE, LINES, sceneOn, pieceShown } from './ark-scene.js';
import { chimneyOf, bulbs, clothes, arkMasks } from './ark-art.js';

const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;

export function arkAnim(sec, cols, objects) {
  const tiles = sec?.tiles || '';
  const rows = Math.floor(tiles.length / cols);
  if (!sec?.camp || !sceneOn(cols, rows)) return null;
  const smoke = [], fires = [], lights = [], cloth = [], glints = [], floats = [];
  for (const prop of camp) {
    if (prop.kind !== 'fire' || !propShown(prop,tiles,cols)) continue;
    const {x,y} = prop;
    fires.push({x:x+.5,y:y+.64,p:hash(x,y)});
    smoke.push({x:x+.5,y:y+.22,p:hash(x,y),s:.74});
  }
  for (const p of SCENE) {
    if (!pieceShown(p, tiles, cols)) continue;
    const [k, x, y, w] = p, c = chimneyOf(p);
    if (c) smoke.push({ x: c[0], y: c[1] - 0.05, p: hash(x, y), s: 1 });
    if (k === 'smokestack') smoke.push({ x: x + 0.53, y: y - 2.6, p: hash(x, y), s: 1.3 });
    if (k === 'kiln') smoke.push({ x: x + 1.5, y: y + 0.1, p: hash(x, y), s: 0.8 });
    if (k === 'firepit') fires.push({ x: x + 0.5, y: y + 0.66, p: hash(x, y) });
    if (k === 'bar') smoke.push({ x: x + w - 0.9, y: y - 1.3, p: hash(x, y), s: 1 });
  }
  for (const [k, x1, y1, x2, y2] of LINES) {
    if (k === 'lights') for (const [x, y] of bulbs(x1, y1, x2, y2)) lights.push({ x, y, p: hash(Math.round(x * 16), Math.round(y * 16)) });
    else cloth.push(...clothes(x1, y1, x2, y2));
  }
  // a glint on one deep-water cell in seven, the old river included
  for (let i = 0; i < tiles.length; i++) if (tiles[i] === 'w' && hash(i % cols, (i / cols) | 0) % 7 === 0) glints.push({ x: i % cols, y: (i / cols) | 0, p: hash(i % cols, (i / cols) | 0) });
  for (const [x, y] of [[120.3, 103.4], [120.6, 106.2], [124.5, 99.5]]) floats.push({ x, y, p: hash(Math.round(x), Math.round(y)) });
  const count = smoke.length + fires.length + lights.length + cloth.length + glints.length + floats.length;

  const washing = cloth.map(c => ({
    left:c.x-.5,top:c.y-.1,w:1,h:.8,depth:Infinity,
    paint(ctx,g,t) {
      const u=g/16;
      const box = (x,y,w,h,color) => {ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
      const sway = Math.sin(t * 0.0021 + c.p) * 1.4 + Math.sin(t * 0.0053 + c.p * 2) * 0.6;
      const x = c.x * g - (c.w / 2) * u, y = c.y * g;
      ctx.fillStyle = '#241d20'; ctx.fillRect(x - u, y, (c.w + 2) * u, u);
      for (let j = 0; j < c.h; j++) {
        const dx = Math.round((sway * j) / c.h);
        box(x + dx * u, y + j * u, c.w * u, u, j === c.h - 1 ? 'rgba(36,29,32,0.85)' : c.c);
      }
      box(x + Math.round(sway / 2) * u, y + u, u, (c.h - 2) * u, 'rgba(255,255,255,0.18)');
      box(x + u, y - u, u, 2 * u, '#cfc3a2');
    }
  }));
  const draw = (ctx, g, t, view) => {
    const scale = Math.abs(ctx.getTransform?.().a || 1);
    if (g * scale < 7) return 0;
    const seen = (x, y, m = 2) => x >= view.left - m && x <= view.right + m && y >= view.top - m && y <= view.bottom + m;
    const u = g / 16; // one art pixel
    const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    let n = 0;
    ctx.save();
    // glints drift along the current and fade in and out
    for (const q of glints) {
      if (!seen(q.x, q.y, 1)) continue;
      const ph = (t * 0.00035 + q.p / 97) % 1;
      if (ph > 0.6) continue;
      n++;
      const a = Math.sin((ph / 0.6) * Math.PI) * 0.55;
      box((q.x + 0.2 + ph * 0.5) * g, (q.y + 0.3 + (q.p % 5) / 10) * g, 3 * u, u, `rgba(190,215,210,${a})`);
      if (q.p % 3 === 0) box((q.x + 0.55 + ph * 0.4) * g, (q.y + 0.62) * g, 2 * u, u, `rgba(150,180,180,${a * 0.7})`);
    }
    // the float bobs, rings spread now and then
    for (const f of floats) {
      if (!seen(f.x, f.y)) continue; n++;
      const bob = Math.round(Math.sin(t * 0.004 + f.p) * 1.2);
      const ring = (t * 0.0006 + f.p / 50) % 1;
      if (ring < 0.7) { ctx.strokeStyle = `rgba(200,220,215,${0.5 * (1 - ring / 0.7)})`; ctx.lineWidth = u; ctx.beginPath(); ctx.ellipse(f.x * g, f.y * g + 2 * u, (2 + ring * 7) * u, (1 + ring * 3) * u, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(230,225,200,0.6)'; ctx.lineWidth = u * 0.6; ctx.beginPath(); ctx.moveTo(f.x * g, (f.y + bob / 16) * g); ctx.lineTo((f.x - 0.9) * g, (f.y - 1.1) * g); ctx.stroke();
      box(f.x * g - u, f.y * g + (bob - 2) * u, 3 * u, 2 * u, '#e04a2a');
      box(f.x * g - u, f.y * g + bob * u, 3 * u, u, '#f0ead8');
    }
    for (const m of washing) {
      if (!seen(m.left,m.top)) continue;
      n++;
      m.paint(ctx,g,t);
      m.time=t;
    }
    // smoke: square puffs rising, drifting east, thinning
    for (const s of smoke) {
      if (!seen(s.x, s.y - 1, 3)) continue; n++;
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.00032 + s.p / 97 + i / 4) % 1;
        const r = (1.5 + ph * 3.5) * s.s, a = 0.42 * (1 - ph) * (ph < 0.1 ? ph / 0.1 : 1);
        const x = (s.x + ph * 0.8 + Math.sin(t * 0.001 + s.p + i) * 0.08) * g, y = (s.y - ph * 1.7 * s.s) * g;
        box(x - r * u, y - r * u, 2 * r * u, 2 * r * u, `rgba(150,140,132,${a})`);
        box(x - r * u * 0.5, y - r * u, r * u, r * u * 0.6, `rgba(205,196,184,${a * 0.6})`);
      }
    }
    // fire pits
    for (const f of fires) {
      if (!seen(f.x, f.y)) continue; n++;
      const gr = ctx.createRadialGradient(f.x * g, f.y * g, 0, f.x * g, f.y * g, 1.8 * g);
      gr.addColorStop(0, `rgba(240,150,60,${0.26 + 0.05 * Math.sin(t * 0.017 + f.p)})`); gr.addColorStop(1, 'rgba(240,150,60,0)');
      ctx.fillStyle = gr; ctx.fillRect((f.x - 1.8) * g, (f.y - 1.8) * g, 3.6 * g, 3.6 * g);
      // Sparks lift in the plume, then drift downwind as they cool.
      for (let i=0;i<7;i++) {
        const age = (t*(.00048+i*.000023)+i*.371+f.p/71)%1;
        const x = f.x + age*(.42+.18*Math.sin(t*.002+i)) + (i%3-1)*.08;
        const y = f.y - .18 - 1.35*Math.sqrt(age);
        box(x*g,y*g,.65*u,u,`rgba(255,${Math.round(230-age*126)},57,${1-age})`);
      }
      for (let i = -1; i <= 1; i++) {
        const h = 3 + Math.round(2.5 * (1 + Math.sin(t * 0.021 + f.p + i * 2.1)) * (i ? 0.6 : 1));
        const bx = f.x * g + (i * 2 - 1) * u, by = f.y * g;
        box(bx, by - h * u, 2 * u, h * u, '#c4572a'); box(bx, by - (h - 1) * u, 2 * u, (h - 2) * u, '#e08a2c'); box(bx + (i < 0 ? u : 0), by - (h - 2) * u, u, Math.max(1, h - 3) * u, '#f2c14e');
      }
    }
    // bulbs: a warm halo that breathes, one in a while flickers
    for (const l of lights) {
      if (!seen(l.x, l.y, 1)) continue; n++;
      const k = 0.75 + 0.25 * Math.sin(t * 0.003 + l.p) * (l.p % 9 === 0 ? Math.sin(t * 0.05) : 1);
      box(l.x * g - 2 * u, l.y * g - 2 * u, 6 * u, 6 * u, `rgba(255,190,90,${0.16 * k})`);
      box(l.x * g, l.y * g, 2 * u, 2 * u, `rgba(255,${200 + Math.round(40 * k)},140,${0.9 * k})`);
    }
    ctx.restore();
    return n;
  };
  return { count, draw, masks:[...arkMasks(tiles,cols,objects),...washing] };
}

// Shafts of sun through the camp's scrapwork. Keep the bands fixed in
// world space, with motes drifting through at different heights.
export function arkSun(ctx,g,view,time) {
  const {left,right,top,bottom}=view;
  ctx.save();
  ctx.scale(g,g);
  ctx.transform(1,0,.48,1,0,0);
  ctx.globalCompositeOperation='screen';
  for(let i=Math.floor((left-.48*bottom)/12); i<=(right-.48*top)/12; i++) {
    const x=i*12+Math.sin(i*139)*2+Math.sin(time*.00022+i)*.3;
    const light=ctx.createLinearGradient(x,0,x+5,0);
    for(const [offset,a] of [[0,0],[.18,.11],[.31,.04],[.37,.08],[.48,.02],[.64,.065],[1,0]])
      light.addColorStop(offset,`rgba(255,199,98,${a})`);
    ctx.fillStyle=light;
    ctx.fillRect(x,top,5,bottom-top);
    for(let j=0;j<20;j++) {
      const phase=(time*.00015+j*.381+i%5+5)%1;
      const y=top+((j*7.37+top*-1+2000-phase*2)%(bottom-top));
      const size=.018+(j%4)*.009;
      ctx.fillStyle=`rgba(255,221,128,${.72*Math.sin(Math.PI*phase)})`;
      ctx.fillRect(x+1+Math.sin(j*39+phase*2)+phase,y,size,size);
    }
  }
  ctx.restore();
}
