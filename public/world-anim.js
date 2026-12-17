// What moves on an atlas map: flames (campfires 'F' and burn barrels), the
// glow of lamps and candles, bubbles in rot pools 'R' and in the Estação's
// pods, steam from vents, light glinting on water, exhaust from bikes, and
// the special zones' own life: the Outra Arca's searchlight sweeping the
// Zone, the scrap hawk circling the Estação's chimney, mist on the lake. Drawn every few frames over the cached terrain, under roofs and fog,
// only for what is in view. Nothing moves when the device asks for less
// motion: then this draws one still frame.
import { arcLayer } from './compendium-anim.js';
import { folkLayer } from './folk.js';

const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;

export function animLayer(sec, cols) {
  const fires = [], pools = [], glows = [], pods = [], steams = [], glints = [], exhausts = [], beams = [], hawks = [];
  if (!sec || sec.camp) return null; // the Ark's camp has its own night lights
  const tiles = sec.tiles || '';
  for (let i = 0; i < tiles.length; i++) {
    const ch = tiles[i];
    if (ch === 'F') fires.push({ x: i % cols + 0.5, y: Math.floor(i / cols) + 0.5, s: 1, p: hash(i % cols, i / cols | 0) });
    else if (ch === 'R') pools.push({ x: i % cols, y: Math.floor(i / cols), p: hash(i % cols, i / cols | 0) });
    else if ((ch === '~' || ch === 'w') && hash(i % cols, i / cols | 0) % 23 === 0) glints.push({ x: i % cols, y: Math.floor(i / cols), p: hash(i % cols, i / cols | 0), deep: ch === 'w' });
  }
  const ground = (sec.floors?.[sec.floor]?.level ?? 0) === 0;
  if (sec.env === 'esp_estacao' && ground) hawks.push({ x: 150.5, y: 50.5, r: 4.5, p: 0 });
  if (sec.env === 'esp_castelo' && ground) { hawks.push({ x: 110, y: 60, r: 7, p: 2, gull: true }); hawks.push({ x: 40, y: 90, r: 5, p: 5, gull: true }); }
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
    else if (d.type === 'vent') steams.push({ x: d.x + 0.5, y: d.y + 0.4, p });
    else if (d.type === 'bike') exhausts.push({ x: d.x + 0.15, y: d.y + 0.75, p });
    if (d.type === 'lamp' && d.look?.t === 'O holofote') beams.push({ x: d.x + 0.5, y: d.y + 0.4, p });
  }
  // the Compêndio da Zona I places: their big paintings and what moves there
  const arc = arcLayer(sec, cols);
  // the people who live there, walking their rounds (folk.js)
  const folk = folkLayer(sec);
  const count = fires.length + pools.length + glows.length + pods.length + steams.length + glints.length + exhausts.length + beams.length + hawks.length + (arc?.count || 0) + (folk?.count || 0);
  if (!count) return null;

  // returns how many things it drew, so the map knows whether to keep ticking
  const draw = (ctx, g, t, view) => {
    const seen = (x, y, m = 2) => x >= view.left - m && x <= view.right + m && y >= view.top - m && y <= view.bottom + m;
    let n = arc ? arc.draw(ctx, g, t, view) : 0;
    if (folk) n += folk.draw(ctx, g, t, view);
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
    // light on water: a short pixel line that flashes and fades
    for (const w of glints) {
      if (!seen(w.x, w.y, 0)) continue;
      const ph = (t * 0.00035 + w.p / 97) % 1;
      if (ph > 0.18) continue; n++;
      const u = g / 16, a = Math.sin(ph / 0.18 * Math.PI);
      const bx = w.x * g + (3 + w.p % 8) * u, by = w.y * g + (4 + w.p % 9) * u;
      ctx.fillStyle = `rgba(${w.deep ? '170,205,225' : '220,235,225'},${0.7 * a})`;
      ctx.fillRect(bx, by, (2 + Math.round(a * 3)) * u, u);
      if (a > 0.7) ctx.fillRect(bx + u, by - u, u, u);
    }
    // steam from vents: puffs that rise, widen and thin out
    for (const v of steams) {
      if (!seen(v.x, v.y, 3)) continue; n++;
      const u = g / 16;
      for (let b = 0; b < 4; b++) {
        const ph = (t * 0.0004 + b * 0.25 + v.p / 113) % 1;
        const s = 2 + Math.round(ph * 4), drift = Math.sin(ph * 3 + v.p) * 3 * u;
        ctx.fillStyle = `rgba(225,225,215,${0.45 * (1 - ph)})`;
        ctx.fillRect(v.x * g - s * u / 2 + drift, v.y * g - ph * 1.6 * g, s * u, s * u);
      }
    }
    // bikes ticking over: dark puffs out of the exhaust
    for (const e of exhausts) {
      if (!seen(e.x, e.y, 2)) continue; n++;
      const u = g / 16;
      for (let b = 0; b < 3; b++) {
        const ph = (t * 0.0009 + b / 3 + e.p / 89) % 1, s = 1 + Math.round(ph * 3);
        ctx.fillStyle = `rgba(60,56,52,${0.55 * (1 - ph)})`;
        ctx.fillRect(e.x * g - ph * 0.9 * g, e.y * g - ph * 0.5 * g, s * u, s * u);
      }
    }
    // the searchlight: a cone of light that sweeps the land outside the wall
    for (const b of beams) {
      n++;
      const ang = Math.PI + Math.sin(t * 0.00025 + b.p) * 1.0, len = 22, half = 0.12;
      const ox = b.x * g, oy = b.y * g;
      const gr = ctx.createRadialGradient(ox, oy, 0, ox, oy, len * g);
      gr.addColorStop(0, 'rgba(255,246,200,0.38)'); gr.addColorStop(0.7, 'rgba(255,246,200,0.14)'); gr.addColorStop(1, 'rgba(255,246,200,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(ang - half) * len * g, oy + Math.sin(ang - half) * len * g);
      ctx.lineTo(ox + Math.cos(ang + half) * len * g, oy + Math.sin(ang + half) * len * g);
      ctx.closePath(); ctx.fill();
      // the bright spot where it lands
      const sx = ox + Math.cos(ang) * len * 0.75 * g, sy = oy + Math.sin(ang) * len * 0.75 * g;
      const sp = ctx.createRadialGradient(sx, sy, 0, sx, sy, 2.2 * g);
      sp.addColorStop(0, 'rgba(255,250,215,0.3)'); sp.addColorStop(1, 'rgba(255,250,215,0)');
      ctx.fillStyle = sp; ctx.fillRect(sx - 2.2 * g, sy - 2.2 * g, 4.4 * g, 4.4 * g);
    }
    // birds: the scrap hawk over the chimney, gulls over the bay; a shadow below
    for (const h of hawks) {
      if (!seen(h.x, h.y, h.r + 2)) continue; n++;
      const u = g / 16, a = t * (h.gull ? 0.0006 : 0.00045) + h.p;
      const hx = h.x * g + Math.cos(a) * h.r * g, hy = h.y * g + Math.sin(a) * h.r * 0.6 * g;
      const flap = Math.sin(t * (h.gull ? 0.02 : 0.012) + h.p) > 0 ? -1 : 1, s = h.gull ? 1 : 2;
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(hx + 10 * u, hy + 22 * u, 5 * u * s, u * s);
      ctx.fillStyle = h.gull ? '#e8e4da' : '#3a3028';
      ctx.fillRect(hx - u * s, hy - u * s, 2 * u * s, 2 * u * s); // body
      ctx.fillRect(hx - 4 * u * s, hy + flap * u * s, 3 * u * s, u * s); // wings
      ctx.fillRect(hx + u * s, hy + flap * u * s, 3 * u * s, u * s);
      if (!h.gull) { ctx.fillStyle = '#8a5a2b'; ctx.fillRect(hx - u * s, hy - u * s, u * s, u * s); }
    }
    ctx.restore();
    return n;
  };
  return { count, draw };
}
