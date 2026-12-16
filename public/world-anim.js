// What moves on an atlas map: flames (campfires 'F' and burn barrels), the
// glow of lamps and candles, bubbles in rot pools 'R' and in the Estação's
// pods. Drawn every few frames over the cached terrain, under roofs and fog,
// only for what is in view. Nothing moves when the device asks for less
// motion: then this draws one still frame.
import { arcLayer } from './compendium-anim.js';

const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;

export function animLayer(sec, cols) {
  const fires = [], pools = [], glows = [], pods = [];
  if (!sec || sec.camp) return null; // the Ark's camp has its own night lights
  const tiles = sec.tiles || '';
  for (let i = 0; i < tiles.length; i++) {
    const ch = tiles[i];
    if (ch === 'F') fires.push({ x: i % cols + 0.5, y: Math.floor(i / cols) + 0.5, s: 1, p: hash(i % cols, i / cols | 0) });
    else if (ch === 'R') pools.push({ x: i % cols, y: Math.floor(i / cols), p: hash(i % cols, i / cols | 0) });
  }
  for (const d of sec.details || []) {
    const p = hash(d.x, d.y), v = d.v || 0;
    if (d.type === 'firebarrel') fires.push({ x: d.x + 0.5, y: d.y + 0.38, s: 0.75, p });
    else if (d.type === 'candle') glows.push({ x: d.x + 0.5, y: d.y + 0.25, r: 1.6, col: '243,190,100', flick: 0.35, p });
    else if (d.type === 'lamp' && v % 3 !== 2) glows.push({ x: d.x + 0.5, y: d.y + 0.25, r: 2.4, col: '243,217,140', flick: 0.08, p });
    else if (d.type === 'altar') glows.push({ x: d.x + 1, y: d.y + 0.3, r: 2.2, col: '243,190,100', flick: 0.3, p });
    else if (d.type === 'pod' && v < 7) pods.push({ x: d.x + 1, y: d.y + 1, p });
    // atlas dressing (Worker C): machines of the old world that still hum
    else if (d.type === 'vending' && v < 8) glows.push({ x: d.x + 0.5, y: d.y + 0.45, r: 1.8, col: '143,224,255', flick: 0.6, p });
    else if (d.type === 'jukebox') glows.push({ x: d.x + 0.5, y: d.y + 0.35, r: 2, col: '243,170,90', flick: 0.4, p });
  }
  // the Compêndio da Zona I places: their big paintings and what moves there
  const arc = arcLayer(sec, cols);
  const count = fires.length + pools.length + glows.length + pods.length + (arc?.count || 0);
  if (!count) return null;

  // returns how many things it drew, so the map knows whether to keep ticking
  const draw = (ctx, g, t, view) => {
    const seen = (x, y, m = 2) => x >= view.left - m && x <= view.right + m && y >= view.top - m && y <= view.bottom + m;
    let n = arc ? arc.draw(ctx, g, t, view) : 0;
    ctx.save();
    for (const q of glows) {
      if (!seen(q.x, q.y)) continue; n++;
      const k = 1 - q.flick * (0.5 + 0.5 * Math.sin(t * 0.011 + q.p) * Math.sin(t * 0.0037 + q.p * 2));
      const gr = ctx.createRadialGradient(q.x * g, q.y * g, 0, q.x * g, q.y * g, q.r * g);
      gr.addColorStop(0, `rgba(${q.col},${0.34 * k})`); gr.addColorStop(1, `rgba(${q.col},0)`);
      ctx.fillStyle = gr; ctx.fillRect((q.x - q.r) * g, (q.y - q.r) * g, q.r * 2 * g, q.r * 2 * g);
    }
    for (const f of fires) {
      if (!seen(f.x, f.y)) continue; n++;
      const u = g / 16 * f.s; // one art pixel
      const gr = ctx.createRadialGradient(f.x * g, f.y * g, 0, f.x * g, f.y * g, 2.2 * g * f.s);
      const k = 0.85 + 0.15 * Math.sin(t * 0.017 + f.p);
      gr.addColorStop(0, `rgba(240,150,60,${0.32 * k})`); gr.addColorStop(1, 'rgba(240,150,60,0)');
      ctx.fillStyle = gr; ctx.fillRect((f.x - 2.2 * f.s) * g, (f.y - 2.2 * f.s) * g, 4.4 * g * f.s, 4.4 * g * f.s);
      // three tongues of flame, square pixels, each its own height
      for (let i = -1; i <= 1; i++) {
        const h = 3 + Math.round(2.5 * (1 + Math.sin(t * 0.021 + f.p + i * 2.1)) * (i ? 0.6 : 1));
        const bx = f.x * g + (i * 2 - 1) * u, by = f.y * g + u;
        ctx.fillStyle = '#c4572a'; ctx.fillRect(bx, by - h * u, 2 * u, h * u);
        ctx.fillStyle = '#e08a2c'; ctx.fillRect(bx, by - (h - 1) * u, 2 * u, (h - 2) * u);
        ctx.fillStyle = '#f2c14e'; ctx.fillRect(bx + (i < 0 ? u : 0), by - (h - 2) * u, u, Math.max(1, h - 3) * u);
      }
      // a spark now and then
      const sp = (t * 0.002 + f.p / 97) % 1;
      if (sp < 0.6) { ctx.fillStyle = `rgba(242,193,78,${1 - sp / 0.6})`; ctx.fillRect(f.x * g + Math.sin(f.p + t * 0.004) * 2 * u, f.y * g - (6 + sp * 10) * u, u, u); }
    }
    for (const r of pools) {
      if (!seen(r.x, r.y)) continue; n++;
      const u = g / 16;
      for (let b = 0; b < 2; b++) {
        const ph = ((t * 0.0006 + r.p / 331 + b * 0.5) % 1);
        if (ph > 0.7) continue; // between bubbles
        const bx = r.x * g + (5 + ((r.p * (b + 3)) % 6)) * u, by = r.y * g + (6 + ((r.p * (b + 7)) % 5)) * u;
        const s = ph < 0.55 ? 1 + Math.floor(ph * 4) : 3; // grows, then pops
        ctx.fillStyle = ph < 0.55 ? 'rgba(210,224,112,0.85)' : `rgba(210,224,112,${(0.7 - ph) * 4})`;
        if (ph < 0.55) ctx.fillRect(bx, by, s * u, s * u);
        else { ctx.fillRect(bx - u, by, u, u); ctx.fillRect(bx + 3 * u, by, u, u); ctx.fillRect(bx + u, by - 2 * u, u, u); }
      }
    }
    for (const q of pods) {
      if (!seen(q.x, q.y)) continue; n++;
      const u = g / 16;
      for (let b = 0; b < 4; b++) {
        const ph = (t * 0.0005 + b * 0.25 + q.p / 211) % 1;
        const bx = q.x * g + (Math.sin(b * 2.3 + q.p) * 5 - 0.5) * u, by = q.y * g + (7 - ph * 14) * u;
        ctx.fillStyle = `rgba(200,240,225,${0.75 * (1 - ph)})`; ctx.fillRect(bx, by, u, u);
      }
    }
    ctx.restore();
    return n;
  };
  return { count, draw };
}
