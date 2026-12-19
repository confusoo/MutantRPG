// Interactive objects on the map: tap (or click) a highlighted thing to examine
// it, use it or open its shop. Players must stand within REACH squares; the GM
// reaches everything. The server answers with what is seen or heard (see
// interact.js), so easter eggs and the notice board's rumours never travel to
// a player who is not standing there.
import { spotGap, REACH, spotTitle } from './spots.js';
import { SHOPS } from './shops.js';
import { bell, staticBurst, splash, playTune, stopTune, tunePlaying } from './chip.js';

const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  look: I('<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5 21 21"/>'),
  radio: I('<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M7 9 17 3"/><circle cx="8.5" cy="15" r="2.5"/><path d="M14 13h4M14 17h4"/>'),
  board: I('<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M7 17v4M17 17v4M7 8h6M7 11h9M7 14h4"/>'),
  well: I('<path d="M4 10h16l-2 11H6z"/><path d="M6 10V5h12v5M12 5V2M10 14q2 2 4 0"/>'),
  jukebox: I('<path d="M5 21V9a7 7 0 0 1 14 0v12z"/><circle cx="12" cy="10" r="3"/><path d="M8 16h8M8 19h8"/>'),
  grave: I('<path d="M6 21V9a6 6 0 0 1 12 0v12z"/><path d="M12 9v6M9.5 11.5h5M3 21h18"/>'),
  scope: I('<path d="m3 14 13-8 2 3.5-13 8z"/><path d="m16 6 3-2 2 3.5-3 2M9 15l-2 6M9 15l3 6"/>'),
  egg: I('<path d="M12 3c4 0 7 6 7 11a7 7 0 0 1-14 0c0-5 3-11 7-11z"/><path d="m9 12 2 2 4-4"/>'),
};
const VERB = { radio: 'Girar o dial', board: 'Ler outros recados', well: 'Beber de novo', jukebox: 'Outra música', scope: 'Olhar de novo', grave: 'Acender uma vela' };

export function initInteract({ $, esc: e, send, toast, getState, mapView, shop }) {
  const wrap = $('#mapwrap');
  const card = document.createElement('aside');
  card.className = 'ix-card';
  card.dataset.noi18n = '';
  card.hidden = true;
  card.setAttribute('role', 'dialog');
  wrap.appendChild(card);
  const hintEl = document.createElement('div');
  hintEl.className = 'ix-hint';
  hintEl.hidden = true;
  wrap.appendChild(hintEl);
  let current = null; // { spot, res, sector }
  let typing = 0, candle = false;

  const phone = () => wrap.clientWidth < 620;
  // where a spot is on screen, relative to the map box
  function screenOf(spot) {
    const { cam, g, c } = mapView;
    const r = c.getBoundingClientRect(), w = wrap.getBoundingClientRect();
    const centre=mapView.project(spot.x+spot.w/2,spot.y+spot.h/2);
    const span=mapView.world?.axes.extent(spot.w,spot.h)||spot;
    const h=span.h*g*cam.z/2, cy=centre.y+r.top-w.top;
    return {x:centre.x+r.left-w.left,top:cy-h,bottom:cy+h,width:span.w*g*cam.z};
  }
  function hint(spot, text) {
    const p = screenOf(spot);
    hintEl.textContent = text;
    hintEl.hidden = false;
    const W = wrap.clientWidth, H = wrap.clientHeight, wr = wrap.getBoundingClientRect();
    let x = p.x, y = p.top - 6;
    // off screen, or under the tool column / map title: show it bottom-centre, above the joystick
    const tools = wrap.querySelector('.tools')?.getBoundingClientRect();
    const underTools = tools && tools.width && x - 80 < tools.right - wr.left && y - 34 < tools.bottom - wr.top;
    if (x < 70 || x > W - 70 || y < 80 || y > H - 20 || underTools) {
      x = W / 2;
      y = H - (phone() ? 150 : 40);
    }
    hintEl.style.left = x + 'px';
    hintEl.style.top = y + 'px';
    hintEl.classList.remove('go');
    void hintEl.offsetWidth;
    hintEl.classList.add('go');
    clearTimeout(hint.t);
    hint.t = setTimeout(() => (hintEl.hidden = true), 1800);
  }
  const gapOf = (S, spot) => Math.min(...S.tokens.filter((t) => t.owner === S.me).map((t) => spotGap(t, spot)));

  async function use(spot) {
    const S = getState();
    if (!S) return;
    if (!S.isGM) {
      if (!S.tokens.some((t) => t.owner === S.me)) return toast('Coloque seu token no mapa primeiro.');
      if (gapOf(S, spot) > REACH) return hint(spot, 'Chegue mais perto');
    }
    const res = await send('spot:use', { id: spot.id });
    if (!res?.ok) return;
    if (res.shop) {
      closeCard();
      shop.open(res.shop);
      return;
    }
    show(spot, res);
  }

  // ---------- the card ----------
  function body(res) {
    const act = res.act;
    if (act === 'radio')
      return `<div class="ix-radio"><div class="ix-dial"><span>FM</span><b>${e(res.freq)}</b><i class="ix-needle" style="--f:${(Number(res.freq) - 88) / 20}"></i></div>
        <div class="ix-wave">${'<i></i>'.repeat(14)}</div><p class="ix-type" data-type="${e(res.text)}"></p></div>`;
    if (act === 'board')
      return `<div class="ix-board">${res.notes.map((n, i) => `<p class="ix-paper" style="--r:${[-2.2, 1.6, -0.8][i % 3]}deg">${e(n)}</p>`).join('')}</div>` +
        (res.all
          ? `<details class="ix-gm"><summary>Editar boatos (Mestre)</summary><textarea rows="7" name="rumours">${e(res.all.join('\n'))}</textarea>
              <div class="ix-row"><button type="button" class="ix-btn" data-rumours="reset">Restaurar padrão</button><button type="button" class="ix-btn hot" data-rumours="save">Salvar boatos</button></div>
              <small>Um boato por linha. O mural mostra três ao acaso; o Bar da Brasa conta um a quem paga uma birita.</small></details>`
          : '');
    if (act === 'well') return `<div class="ix-well"><div class="ix-ripple"><i></i><i></i><i></i></div><p>${e(res.text)}</p></div>`;
    if (act === 'jukebox')
      return `<div class="ix-juke"><div class="ix-eq ${tunePlaying() ? 'on' : ''}">${'<i></i>'.repeat(9)}</div><p>♪ <b>${e(res.title)}</b></p>
        <button type="button" class="ix-btn" data-stop>Parar</button></div>`;
    if (act === 'grave')
      return `<div class="ix-grave"><ul>${res.names.map((n) => `<li>${e(n)}</li>`).join('')}<li class="ix-more">…</li></ul><p>${e(res.text)}</p>
        <div class="ix-candle ${candle ? 'lit' : ''}"><i></i></div></div>`;
    if (act === 'scope') return `<div class="ix-scope"><div class="ix-lens"><p>${e(res.text)}</p></div></div>`;
    if (act === 'egg')
      return `<div class="ix-egg"><p>${e(res.text)}</p>${res.first ? '<div class="ix-found">✦ Descoberta anotada no diário</div>' : ''}</div>`;
    return '';
  }
  function show(spot, res) {
    const S = getState();
    current = { spot, res, sector: S.sector?.id, floor: S.sector?.floor };
    const kind = res.act || 'look';
    const title = res.look?.t || spotTitle(spot, SHOPS);
    const desc = res.look?.d;
    const again = VERB[res.act];
    const editor = S.isGM ? `<details class="ix-gm"><summary>Editar texto e diálogo</summary>
      <label>Título<input name="title" maxlength="80" value="${e(title)}"></label>
      <label>Descrição<textarea name="description" rows="4" maxlength="1200">${e(kind === 'egg' ? res.text : desc || '')}</textarea></label>
      <label>Diálogo opcional · uma fala por linha<textarea name="dialogue" rows="3" maxlength="1200">${e(res.dialogue || '')}</textarea></label>
      <div class="ix-row"><button type="button" class="ix-btn" data-edit="reset">Restaurar original</button>
      <button type="button" class="ix-btn hot" data-edit="save">Salvar</button></div></details>` : '';
    const dialogue = (res.dialogue || '').split('\n').filter(line => line.trim());
    card.className = 'ix-card ix-k-' + kind + (phone() ? ' sheet' : '');
    card.innerHTML = `<header><span class="ix-ico">${ICONS[kind] || ICONS.look}</span><h3>${e(title)}</h3><button type="button" class="ix-x" data-x aria-label="Fechar">✕</button></header>
      ${desc ? `<p class="ix-desc">${e(desc)}</p>` : ''}${body(res)}
      ${dialogue.length ? `<div class="ix-dialogue">${dialogue.map((line,i) => `<p ${i ? 'hidden' : ''}>${e(line)}</p>`).join('')}${dialogue.length > 1 ? '<button type="button" class="ix-btn" data-next>Continuar →</button>' : ''}</div>` : ''}
      ${editor}
      ${again ? `<footer><button type="button" class="ix-btn hot" data-again>${e(again)}</button></footer>` : ''}`;
    card.querySelectorAll('details').forEach(el => el.addEventListener('toggle', place));
    card.hidden = false;
    place();
    // a little life: sounds and the typed radio voice
    if (res.act === 'radio') {
      staticBurst();
      typeOut();
    }
    if (res.act === 'well') splash();
    if (res.act === 'jukebox') {
      playTune(res.tune);
      card.querySelector('.ix-eq')?.classList.add('on');
      clearTimeout(show.t);
      show.t = setTimeout(() => card.querySelector('.ix-eq')?.classList.remove('on'), 9000);
    }
    if (res.act === 'egg' && res.first) bell();
    card.querySelector('[data-again], [data-x]')?.focus({ preventScroll: true });
  }
  function typeOut() {
    const p = card.querySelector('.ix-type');
    if (!p) return;
    const text = p.dataset.type;
    let i = 0;
    cancelAnimationFrame(typing);
    const step = () => {
      i += 2;
      p.textContent = text.slice(0, i);
      if (i < text.length) typing = requestAnimationFrame(step);
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) p.textContent = text;
    else step();
  }
  function place() {
    if (!current || card.hidden) return;
    if (phone()) {
      card.style.left = card.style.top = '';
      return;
    }
    const p = screenOf(current.spot);
    const w = card.offsetWidth, h = card.offsetHeight, W = wrap.clientWidth, H = wrap.clientHeight;
    const { cam, g, c } = mapView;
    const cr = c.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    const unit=g*cam.z;
    const pad = 10;
    // things the card must not hide: the spot itself, the player's own tokens and the floating sheet
    const avoid = [{ l: p.x - p.width / 2, t: p.top, r: p.x + p.width / 2, b: p.bottom }];
    const S = getState();
    for (const t of S?.tokens || []) {
      if (S.isGM ? !t.owner : t.owner !== S.me) continue;
      const sz = (t.size || 1) * unit;
      const pos=mapView.project(t.x+t.size/2,t.y+t.size/2);
      const l=pos.x-sz/2+cr.left-wr.left,tp=pos.y-sz/2+cr.top-wr.top;
      if (l > W || tp > H || l + sz < 0 || tp + sz < 0) continue;
      avoid.push({ l: l - 6, t: tp - 6, r: l + sz + 6, b: tp + sz + 6 });
    }
    for (const el of wrap.querySelectorAll('#hud:not(.hidden), .tools')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height) avoid.push({ l: r.left - wr.left, t: r.top - wr.top, r: r.right - wr.left, b: r.bottom - wr.top });
    }
    const clampX = (x) => Math.max(pad, Math.min(W - w - pad, x));
    const clampY = (y) => Math.max(pad, Math.min(H - h - pad, y));
    const midY = (p.top + p.bottom) / 2;
    const tries = [
      [p.x - w / 2, p.top - h - 18], // above
      [p.x + p.width / 2 + 18, midY - h / 2], // right
      [p.x - p.width / 2 - w - 18, midY - h / 2], // left
      [p.x - w / 2, p.bottom + 18], // below
      [pad, pad], [W - w - pad, pad], [W - w - pad, H - h - pad], [pad, H - h - pad], // corners
    ];
    const cost = (x, y) => {
      let s = 0;
      for (const a of avoid) s += Math.max(0, Math.min(x + w, a.r) - Math.max(x, a.l)) * Math.max(0, Math.min(y + h, a.b) - Math.max(y, a.t));
      return s;
    };
    let best = null;
    tries.forEach(([x0, y0], i) => {
      const x = clampX(x0), y = clampY(y0);
      // prefer the early (closer) spots; the clamp shift counts as a small penalty
      const s = cost(x, y) * 4 + Math.abs(x - x0) + Math.abs(y - y0) + i * 30;
      if (!best || s < best.s) best = { s, x, y };
    });
    card.style.left = best.x + 'px';
    card.style.top = best.y + 'px';
  }
  function closeCard() {
    if (card.hidden) return;
    card.hidden = true;
    cancelAnimationFrame(typing);
    if (current?.res.act === 'jukebox') stopTune();
    current = null;
  }

  card.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if ('x' in b.dataset) return closeCard();
    if ('next' in b.dataset) {
      const line = card.querySelector('.ix-dialogue p:not([hidden])');
      line.hidden = true;
      line.nextElementSibling.hidden = false;
      if (line.nextElementSibling.nextElementSibling === b) b.hidden = true;
      place();
      return;
    }
    if (b.dataset.edit && current) {
      const ref = current, sector = getState().sector;
      const reset = b.dataset.edit === 'reset';
      if (reset && !confirm('Restaurar o texto original deste objeto?')) return;
      b.disabled = true;
      const result = await send('spot:edit', {
        id: ref.spot.id, sector: ref.sector, level: sector.floors[ref.floor]?.level ?? 0, reset,
        title: card.querySelector('[name=title]').value,
        description: card.querySelector('[name=description]').value,
        dialogue: card.querySelector('[name=dialogue]').value,
      });
      b.disabled = false;
      if (result?.ok && current === ref) await use(ref.spot);
      return;
    }
    if ('stop' in b.dataset) {
      stopTune();
      card.querySelector('.ix-eq')?.classList.remove('on');
      return;
    }
    if ('again' in b.dataset && current) {
      if (current.res.act === 'grave') {
        candle = !candle;
        card.querySelector('.ix-candle')?.classList.toggle('lit', candle);
        b.textContent = candle ? 'Apagar a vela' : 'Acender uma vela';
        return;
      }
      b.disabled = true;
      const res = await send('spot:use', { id: current.spot.id });
      b.disabled = false;
      if (res?.ok) show(current.spot, res);
      else closeCard();
      return;
    }
    if (b.dataset.rumours) {
      const list = b.dataset.rumours === 'reset' ? [] : card.querySelector('textarea').value.split('\n');
      const res = await send('rumours:set', { list });
      if (res?.ok) {
        toast('Boatos salvos.');
        card.querySelector('textarea').value = res.list.join('\n');
      }
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !card.hidden && !shop.isOpen()) closeCard();
  });
  // tapping elsewhere on the map puts the card away
  mapView.c.addEventListener('pointerdown', () => closeCard());
  addEventListener('resize', place);

  mapView.api.spot = (spot) => use(spot);

  function update() {
    const S = getState();
    if (!current || !S) return;
    // a new map or floor, or walking away, ends the look
    if (S.sector?.id !== current.sector || S.sector?.floor !== current.floor) return closeCard();
    if (!S.isGM && S.tokens.some((t) => t.owner === S.me) && gapOf(S, current.spot) > REACH + 1) closeCard();
  }
  return { update, use, close: closeCard };
}
