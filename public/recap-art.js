// Banner for the return to the Ark, built from the hand-made pixel-art layers
// (public/art/retorno): sky, ruins, the Ark, lantern glow, smoke, and the party
// walking in with a 4-frame cycle. Layers are composited once; each frame only
// adds the flickering lights, drifting smoke and the walkers.
// With reduced motion it shows the finished banner, party already at the gate.
const W = 1920, H = 640, BASE = '/art/retorno/';
const FRAME = 64, SCALE = 2, FEET = 600;
const CAST = ['batedor', 'brutamontes', 'mecanica', 'condutor'];
const files = ['camadas/01-ceu', 'camadas/02-ruinas', 'camadas/03-arca', 'camadas/04-luzes', 'camadas/05-grupo', 'camadas/06-fumaca', ...CAST.map((n) => 'sprites/' + n)];
let cache = null;

function load() {
  return (cache ||= Promise.all(files.map((f) => new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok([f, im]);
    im.onerror = () => ok([f, null]);
    im.src = `${BASE}${f}.png`;
  }))).then((list) => Object.fromEntries(list)));
}

export function drawReturn(canvas, { walkers = 3, reduce = false } = {}) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  let dead = false, raf = 0, timer = 0;
  const stop = () => { dead = true; cancelAnimationFrame(raf); clearTimeout(timer); };
  load().then((img) => {
    if (dead) return;
    if (!img['camadas/03-arca']) { // art missing: keep the canvas dark instead of failing
      g.fillStyle = '#1c1426'; g.fillRect(0, 0, W, H);
      return;
    }
    const base = document.createElement('canvas');
    base.width = W; base.height = H;
    const b = base.getContext('2d');
    for (const f of ['01-ceu', '02-ruinas', '03-arca']) b.drawImage(img['camadas/' + f], 0, 0, W, H);
    const n = Math.max(1, Math.min(6, walkers));
    const party = Array.from({ length: n }, (_, i) => ({
      sheet: img['sprites/' + CAST[i % CAST.length]],
      to: 760 + i * (n > 4 ? 90 : 120) + (CAST[i % CAST.length] === 'condutor' ? 0 : 20),
      x: -140 - i * 150,
      dy: (i % 2) * 8 - 4,
    }));
    let last = 0;
    const frame = (t) => {
      const dt = Math.min(100, t - (last || t));
      last = t;
      g.globalCompositeOperation = 'source-over';
      g.drawImage(base, 0, 0);
      // lanterns and torches breathe; one of them stutters now and then
      const flick = 0.72 + 0.18 * Math.sin(t / 380) + (Math.sin(t / 97) > 0.93 ? -0.25 : 0);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.max(0.2, flick);
      g.drawImage(img['camadas/04-luzes'], 0, 0, W, H);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      // smoke climbs and sways, then fades in again
      const k = (t / 5200) % 1;
      g.globalAlpha = Math.sin(Math.PI * k) * 0.9;
      g.drawImage(img['camadas/06-fumaca'], Math.round(Math.sin(t / 900) * 5), Math.round(-k * 26), W, H);
      g.globalAlpha = 1;
      // the party
      for (const p of party) {
        const walking = p.x < p.to;
        if (walking) p.x = Math.min(p.to, p.x + dt * 0.16);
        const step = walking ? Math.floor(t / 130) % 4 : 0;
        const bob = walking && step % 2 ? 2 : 0;
        g.drawImage(p.sheet, step * FRAME, 0, FRAME, FRAME, Math.round(p.x), FEET - 61 * SCALE + p.dy - bob, FRAME * SCALE, FRAME * SCALE);
      }
    };
    if (reduce) {
      g.drawImage(base, 0, 0);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.8; g.drawImage(img['camadas/04-luzes'], 0, 0, W, H);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.drawImage(img['camadas/05-grupo'], 0, 0, W, H);
      return;
    }
    const loop = (t) => { if (dead) return; frame(t); timer = setTimeout(() => (raf = requestAnimationFrame(loop)), 40); };
    raf = requestAnimationFrame(loop);
  });
  return stop;
}
