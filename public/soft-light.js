// Soft edge for dynamic sight. The server sends which cells a player sees;
// drawn one pixel per cell they make a stair-stepped outline. This builds a
// finer darkness mask (`scale` pixels per cell), blurs it and then pulls the
// fade back inside the seen area, so the edge is a smooth ramp and no cell
// outside sight (behind a wall) ever gets lighter than before.
// Pure function, so it runs in node tests too.

// one pass of a running-sum box blur along rows (dx=1) or columns
function boxPass(src, dst, w, h, r, horizontal) {
  const n = horizontal ? w : h, lines = horizontal ? h : w;
  const step = horizontal ? 1 : w, lineStep = horizontal ? w : 1;
  const span = 2 * r + 1;
  for (let l = 0; l < lines; l++) {
    const base = l * lineStep;
    // outside the map counts as dark (255)
    let sum = 255 * r;
    for (let i = 0; i <= r; i++) sum += i < n ? src[base + i * step] : 255;
    for (let i = 0; i < n; i++) {
      dst[base + i * step] = sum / span;
      const add = i + r + 1, drop = i - r;
      sum += (add < n ? src[base + add * step] : 255) - (drop >= 0 ? src[base + drop * step] : 255);
    }
  }
}

// Only the box around the seen cells (plus a margin) is built, so a big map
// costs no more than a small one. Returns { x, y, cols, rows } (the box, in
// cells), the mask size w x h and alpha 0 (clear) .. 255 (dark) per pixel;
// null when nothing is seen. Everything outside the box is fully dark.
export function softSight(cols, rows, revealed, scale = 8, blur = 2) {
  const cells = [];
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (const key in revealed) {
    if (!revealed[key]) continue;
    const [cx, cy] = key.split(',').map(Number);
    if (!(cx >= 0 && cy >= 0 && cx < cols && cy < rows)) continue;
    cells.push(cx, cy);
    x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy);
  }
  if (!cells.length) return null;
  const m = 1;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m);
  x1 = Math.min(cols - 1, x1 + m); y1 = Math.min(rows - 1, y1 + m);
  const bc = x1 - x0 + 1, br = y1 - y0 + 1;
  const w = bc * scale, h = br * scale;
  const a = new Float32Array(w * h).fill(255);
  for (let i = 0; i < cells.length; i += 2) {
    const cx = cells[i] - x0, cy = cells[i + 1] - y0;
    for (let y = cy * scale; y < (cy + 1) * scale; y++) a.fill(0, y * w + cx * scale, y * w + (cx + 1) * scale);
  }
  const hidden = a.slice(); // 255 where the cell is not seen
  const b = new Float32Array(w * h);
  // two box passes each way ~ a tent blur, enough to round the corners
  boxPass(a, b, w, h, blur, true); boxPass(b, a, w, h, blur, false);
  boxPass(a, b, w, h, blur, true); boxPass(b, a, w, h, blur, false);
  const alpha = new Uint8ClampedArray(w * h);
  for (let i = 0; i < a.length; i++) {
    // the blurred edge sits at 50%: map 0..50% onto clear..dark with a smoothstep
    const t = Math.min(1, a[i] / 127.5);
    // the ramp alone leaves the inner corner of a shadow (a cell hidden behind
    // a tent, seen cells on two sides) a little lit; an unseen cell stays black
    alpha[i] = hidden[i] ? 255 : 255 * t * t * (3 - 2 * t);
  }
  return { x: x0, y: y0, cols: bc, rows: br, w, h, alpha };
}

// Guard bilinear samples along the visible side of every hidden boundary.
// Work from the original mask so the guard cannot spread on repeated reads.
export function guardedAlpha(s, scale = 8) {
  const { w, h, alpha } = s;
  const guarded = alpha.slice();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y*w+x;
      if (alpha[i] === 255) continue;
      const dx = x === 0 || x === w-1 ? 0 : x % scale === 0 ? -1 : x % scale === scale-1 ? 1 : 0;
      const dy = y === 0 || y === h-1 ? 0 : y % scale === 0 ? -1 : y % scale === scale-1 ? 1 : 0;
      if (!dx && !dy) continue;
      if (alpha[i+dx] === 255 || alpha[i+dy*w] === 255 || alpha[i+dx+dy*w] === 255)
        guarded[i] = 255;
    }
  }
  return guarded;
}
