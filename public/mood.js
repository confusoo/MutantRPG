// The look of a place: a colour grade laid over the painted ground (and the
// big painted scenery on it) before the tokens are drawn, and a slow mist for
// the wet places. The tiles stay the same everywhere; only the light over
// them changes. A place without a mood draws nothing.
//
//   gray   how much colour is taken out (0..1, a 'saturation' blend with grey)
//   tint   multiplied over everything: darker and greener for a swamp
//   shade  a last dark wash, rgba
//   mist   drifting pale-green banks of fog (surface floors only)
const MOODS = {
  // Ilha da Mãe-Casco: a drowned, rotting marsh around the Saurians' submarine
  cz_saurios: {
    0: { gray: 0.42, tint: '#7d8a6c', shade: 'rgba(12,20,14,0.22)', mist: 'rgba(170,190,160,' },
    below: { gray: 0.25, tint: '#9aa094', shade: 'rgba(8,12,10,0.18)' },
  },
};

export function moodOf(sec) {
  const m = sec && MOODS[sec.templateId || sec.env];
  if (!m) return null;
  const level = sec.floors?.[sec.floor]?.level ?? sec.level ?? 0;
  return m[level] || (level < 0 ? m.below : null) || null;
}

// banks of mist: fixed seeds, each drifts slowly east and breathes
const BANKS = Array.from({ length: 22 }, (_, i) => {
  const r = (k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  return { x: r(1), y: r(2), w: 5 + r(3) * 9, h: 2 + r(4) * 3, v: 0.08 + r(5) * 0.12, ph: r(6) * 6.28, a: 0.10 + r(7) * 0.10 };
});

// draw the grade over the view (world units: one cell = g). Returns true
// when it moves (mist), so the map keeps animating.
export function drawMood(ctx, mood, g, time, view, cols, rows, night = false) {
  if (!mood) return false;
  const x0 = Math.max(0, view.left) * g, y0 = Math.max(0, view.top) * g;
  const x1 = Math.min(cols, view.right) * g, y1 = Math.min(rows, view.bottom) * g;
  if (x1 <= x0 || y1 <= y0) return false;
  const w = x1 - x0, h = y1 - y0;
  ctx.save();
  if (mood.gray) {
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = `rgba(128,128,128,${mood.gray})`;
    ctx.fillRect(x0, y0, w, h);
  }
  // at night the moonlight already darkens and cools it: only the grey and the mist
  if (mood.tint && !night) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = mood.tint;
    ctx.fillRect(x0, y0, w, h);
  }
  ctx.globalCompositeOperation = 'source-over';
  if (mood.shade && !night) { ctx.fillStyle = mood.shade; ctx.fillRect(x0, y0, w, h); }
  if (mood.mist) {
    const t = time / 1000;
    for (const b of BANKS) {
      // the banks wrap around the map as they drift
      const span = cols + b.w * 2;
      const cx = (((b.x * span + t * b.v) % span) + span) % span - b.w;
      const cy = b.y * rows + Math.sin(t * 0.05 + b.ph) * 1.5;
      if (cx + b.w < view.left || cx - b.w > view.right || cy + b.h < view.top || cy - b.h > view.bottom) continue;
      const a = b.a * (0.75 + 0.25 * Math.sin(t * 0.21 + b.ph));
      ctx.save();
      ctx.translate(cx * g, cy * g);
      ctx.scale(b.w / b.h, 1);
      const r = b.h * g;
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      const k = night ? 0.6 : 1;
      grad.addColorStop(0, mood.mist + a * k + ')');
      grad.addColorStop(0.6, mood.mist + a * 0.45 * k + ')');
      grad.addColorStop(1, mood.mist + '0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-r, -r, 2 * r, 2 * r);
      ctx.restore();
    }
  }
  ctx.restore();
  return !!mood.mist && time > 0;
}
