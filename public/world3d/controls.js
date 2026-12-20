import { t } from '../i18n.js';
import { around } from './projection.js';

export function controls(view) {
  const mode = document.querySelector('#mode3d'),
    flat = document.querySelector('#persp');
  if (!mode) return;
  const quality = document.querySelector('#quality3d');
  quality.value = localStorage.getItem('zone3d.quality') || 'auto';
  const cutaway = document.querySelector('#cutaway3d');
  cutaway.onclick = () => {
    view.cutaway = !view.cutaway;
    cutaway.classList.toggle('on', view.cutaway);
    cutaway.setAttribute('aria-pressed', String(view.cutaway));
    view.dirty = true;
  };
  const buttons = [...document.querySelectorAll('[data-turn]')];
  function update() {
    mode.classList.toggle('on', !!view.world);
    mode.setAttribute('aria-pressed', String(!!view.world));
    for (const b of buttons) b.style.display = view.world ? '' : 'none';
    cutaway.style.display = view.world ? '' : 'none';
    quality.parentElement.style.display = view.world ? '' : 'none';
    flat.style.display = view.world ? 'none' : '';
    document.querySelector('#depth').style.display = flat.style.display;
    view.dirty = true;
  }
  function stop() {
    view.world?.dispose();
    view.world = null;
    if (!view.ground) view.prepareFlatArt();
    localStorage.setItem('zone3d', 'off');
    update();
  }
  view.flatFallback = (error) => {
    console.error('3D', error);
    stop();
    view.api.notice?.(t('3D unavailable. Switched to 2D.'));
  };
  async function toggle() {
    if (view.world) return stop();
    mode.disabled = true;
    try {
      const { World } = await import('./world.js');
      view.world = new World(view);
      view.releaseFlatArt();
      localStorage.setItem('zone3d', 'on');
      if (view.state) {
        const full =
          Math.min(view.c.clientWidth / view.state.map.cols, view.c.clientHeight / view.state.map.rows) *
          0.95;
        if (Math.abs(view.cam.z * view.g - full) < 0.01) view.fit();
      }
      update();
    } catch (error) {
      view.flatFallback(error);
    } finally {
      mode.disabled = false;
    }
  }
  quality.onchange = () => {
    localStorage.setItem('zone3d.quality', quality.value);
    if (!view.world) return;
    const World = view.world.constructor;
    view.world.dispose();
    view.world = null;
    try {
      view.world = new World(view);
      update();
    } catch (error) {
      view.flatFallback(error);
    }
  };
  mode.onclick = toggle;
  const turn = (n) => {
    if (!view.drag && !view.paint && !view.pinch) view.world?.rotate(n);
  };
  for (const b of buttons) b.onclick = () => turn(Number(b.dataset.turn));
  addEventListener('keydown', (e) => {
    if (
      !view.world ||
      !view.c.clientWidth ||
      e.repeat ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.target.closest?.('input,textarea,select,dialog,[contenteditable]') ||
      document.querySelector('dialog[open]')
    )
      return;
    if (e.code === 'KeyQ' || e.code === 'KeyE') turn(e.code === 'KeyQ' ? -1 : 1);
  });
  update();
  if (localStorage.getItem('zone3d') === 'on') toggle();
}
export function upright(ctx, x, y, draw) {
  const m = ctx.getTransform(),
    z = Math.hypot(m.a, m.c);
  ctx.save();
  ctx.setTransform(z, 0, 0, z, m.e + x * m.a + y * m.c, m.f + x * m.b + y * m.d);
  draw();
  ctx.restore();
}
export function viewport(view) {
  const w = view.c.clientWidth,
    h = view.c.clientHeight;
  const points = [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ].map(([x, y]) => around(view, x, y, true));
  const unit = view.g * view.cam.z;
  const xs = points.map((p) => (p.x - view.cam.x) / unit),
    ys = points.map((p) => (p.y - view.cam.y) / unit);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}
