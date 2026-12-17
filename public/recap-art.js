// Pixel-art banner for the return to the Ark: dusk sky, the wall and gate with a
// flickering lantern, and the party walking in with dust at their heels.
// Drawn at 160x48 and scaled with crisp pixels. Returns a stop() function.
const W = 160, H = 48, GROUND = 38;
const SKY = ['#1c1426', '#2b1b33', '#47263a', '#6e3440', '#a14f43', '#d0794a', '#f0a65a'];
const CLOTH = ['#e5ad60', '#6cabb0', '#adb16d', '#dc7443', '#c5a789', '#9b7fb8'];
export function drawReturn(canvas, { walkers = 3, reduce = false } = {}) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const stars = Array.from({ length: 22 }, (_, i) => [(i * 37 + 11) % W, (i * 13) % 14, i % 3]);
  const party = Array.from({ length: Math.max(1, Math.min(6, walkers)) }, (_, i) => ({ x: reduce ? 60 + i * 9 : -8 - i * 11, to: 64 + i * 10, c: CLOTH[i % CLOTH.length], s: 0.8 + (i % 3) * 0.08 }));
  const dust = [];
  let t = 0, raf = 0;
  function frame() {
    t++;
    for (let i = 0; i < SKY.length; i++) px(0, i * 6, W, 6, SKY[i]);
    for (let y = 2; y < 40; y += 2) for (let x = (y / 2) % 2; x < W; x += 2) if (y % 6 === 0 && y < 36) px(x * 1, y, 1, 1, SKY[Math.min(SKY.length - 1, Math.floor(y / 6) + 1)]);
    for (const [x, y, k] of stars) if ((t >> 3) % 5 !== k) px(x, y, 1, 1, '#f6e7b8');
    px(128, 8, 9, 9, '#f6dca0'); px(131, 8, 9, 9, SKY[1]);
    // far ruins
    for (const [x, w, h] of [[4, 8, 12], [14, 6, 18], [24, 10, 9], [96, 7, 14], [105, 9, 8]]) px(x, GROUND - h, w, h, '#2a1d2c');
    // the Ark wall, tower and gate
    px(60, GROUND - 22, 100, 22, '#3a2a26');
    for (let x = 60; x < W; x += 6) px(x, GROUND - 25, 4, 3, '#3a2a26');
    for (let y = GROUND - 20; y < GROUND; y += 4) for (let x = 60 + ((y / 4) % 2) * 3; x < W; x += 6) px(x, y, 5, 1, '#2a1d1b');
    px(104, GROUND - 34, 18, 34, '#46332c'); px(102, GROUND - 36, 22, 3, '#5a4036');
    px(108, GROUND - 28, 3, 5, '#f0b050'); px(116, GROUND - 28, 3, 5, '#f0b050');
    px(100, GROUND - 14, 26, 14, '#1d1418'); px(103, GROUND - 17, 20, 3, '#1d1418');
    const flick = (t >> 2) % 7 === 0 ? 0 : 1;
    for (const lx of [99, 126]) { px(lx, GROUND - 22, 2, 8, '#6a4a2a'); px(lx - 1, GROUND - 25, 4, 3, flick ? '#ffd27a' : '#e9a24a'); if (flick) { g.globalAlpha = 0.18; px(lx - 5, GROUND - 30, 12, 12, '#ffb347'); g.globalAlpha = 1; } }
    px(0, GROUND, W, H - GROUND, '#3b2b25');
    for (let x = 0; x < W; x += 3) px(x, GROUND + ((x * 7) % 5), 2, 1, '#4d3a2f');
    px(0, GROUND, W, 1, '#6a4c38');
    // lantern light pooled on the road
    g.globalAlpha = 0.16 + 0.04 * flick; px(92, GROUND, 44, 6, '#ffcf80'); g.globalAlpha = 1;
    // the party
    for (const p of party) {
      const walking = !reduce && p.x < p.to;
      if (walking) p.x += p.s;
      const step = walking ? Math.floor(p.x / 3) % 2 : 0, y = GROUND + 2 + (party.indexOf(p) % 2) * 3, bob = reduce ? 0 : step;
      px(p.x + 1, y - 11 - bob, 4, 4, '#e8c49a'); px(p.x, y - 8 - bob, 6, 6, p.c); px(p.x, y - 3 - bob, 2, 3 + (step ? 0 : 1), '#2a1d1b'); px(p.x + 4, y - 3 - bob, 2, 3 + (step ? 1 : 0), '#2a1d1b');
      px(p.x - 2, y - 8 - bob, 3, 5, '#5a4036');
      if (walking && step && Math.random() < 0.5) dust.push({ x: p.x, y: y, a: 1, v: -Math.random() * 0.2 });
    }
    for (const d of dust) { d.a -= 0.04; d.y -= 0.12; d.x -= 0.2; g.globalAlpha = Math.max(0, d.a) * 0.6; px(d.x, d.y, 2, 1, '#c9a98a'); }
    g.globalAlpha = 1;
    while (dust.length && dust[0].a <= 0) dust.shift();
    if (!reduce) raf = requestAnimationFrame(() => setTimeout(frame, 60));
  }
  frame();
  return () => cancelAnimationFrame(raf);
}
