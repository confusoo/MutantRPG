import { vitals } from './vitals.js';
import { protectionLayers } from './combat-stats.js';
// Desktop backpack window: one column per player with their picture, what they
// wear and hold, and a grid of item icons. Click an icon for a small card with
// the item's details and actions. Drag an icon onto a slot to equip it, or onto
// another player's column to hand it over.
import { RES, SLOTS, slotFits, load } from '/shared/items.js';
import { t, addPT, onLang } from './i18n.js';
import { itemIconSvg } from './item-icons.js';
import { avatarHtml } from './portraits.js';

addPT({
  Backpack: 'Mochila', 'Open backpack': 'Abrir mochila', "The group's backpacks": 'Mochilas do grupo',
  'Click an item for details. Drag it onto a slot to equip it, or onto a friend to hand it over.': 'Clique num item para ver detalhes. Arraste para um espaço para equipar, ou para um amigo para entregar.',
  'Protection {n}': 'Proteção {n}', Empty: 'Vazio', 'Drop here to equip': 'Solte aqui para equipar', 'Press I': 'Tecla I',
  'My backpack': 'Minha mochila', Show: 'Mostrar', Hide: 'Esconder', Bigger: 'Ampliar', Close: 'Fechar', 'Drag to move': 'Arraste para mover (duplo clique volta ao canto)', 'That player has no sheet yet.': 'Esse jogador ainda não tem ficha.', 'Backpack of {name}': 'Mochila de {name}', 'See inventory': 'Ver inventário', 'Click to see the inventory': 'Clique para ver o inventário',
  'Upload your picture': 'Enviar sua foto', 'Use the role drawing': 'Usar o retrato do papel', 'Use it on my token': 'Usar no meu token',
  'Your own picture': 'Sua foto', 'Drawing for the {role} role': 'Retrato do papel {role}', 'Picture saved.': 'Foto salva.',
  Artifact: 'Artefato', Weapon: 'Arma', Armor: 'Armadura', Consumable: 'Consumível', Vehicle: 'Veículo', Gadget: 'Engenhoca',
});

const SLOT_GLYPH = { head: '⛑', body: '🦺', main: '🗡', off: '🛡', tool: '🔧' };
const GRID_MIN = 24;

export function initBag({ $, esc, send, toast, getState, items }) {
  const S = () => getState();
  const el = $('#bag');
  let pop = null; // { owner, id }
  const pcs = () => S().players.filter((p) => !p.isGM && S().sheets[p.id]);
  const canEdit = (owner) => S().isGM || owner === S().me;
  const L = (x) => items.nm(x);

  let solo = null; // opened from the map panel: one backpack (a player id), big and centred
  function open(who = null) {
    solo = who && S()?.sheets?.[who] ? who : null;
    el.classList.toggle('solo', !!solo);
    const name = solo && solo !== S().me ? S().players.find((p) => p.id === solo)?.name : '';
    $('#bag-title').textContent = !solo ? t("The group's backpacks") : name ? t('Backpack of {name}', { name }) : t('My backpack');
    el.classList.remove('hidden');
    render();
  }
  function close() { el.classList.add('hidden'); closePop(); }
  $('#bag-close').onclick = close;
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  $('#bag-pop').addEventListener('pointerdown', (e) => e.stopPropagation());
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'Escape' && !el.classList.contains('hidden')) { pop ? closePop() : close(); }
    if ((e.key === 'i' || e.key === 'I') && !e.ctrlKey && !e.metaKey && !e.altKey && S()) {
      // players get their own character window; the GM keeps the group's backpacks
      if (!S().isGM && S().sheets[S().me]) return document.dispatchEvent(new CustomEvent('cm:open', { detail: { tab: 'inv' } }));
      el.classList.contains('hidden') ? open() : close();
    }
  });

  function slotHtml(owner, sheet, slot) {
    const it = sheet.items.find((i) => i.slot === slot);
    const ed = canEdit(owner);
    return `<div class="slot slot-${slot}${it ? ' full' : ''}" data-slot="${slot}" data-owner="${owner}" title="${esc(t(items.SLOT_NAME[slot]))}">
      ${it ? `<button class="cell" data-item="${it.id}" data-owner="${owner}" ${ed ? 'draggable="true"' : ''}>${itemIconSvg(it, 40)}</button>` : `<span class="ghost-glyph">${SLOT_GLYPH[slot]}</span>`}
      <small>${esc(t(items.SLOT_NAME[slot]))}</small></div>`;
  }

  function column(p) {
    const sheet = S().sheets[p.id];
    const { used, max } = load(sheet);
    const ed = canEdit(p.id);
    const prot = protectionLayers(sheet).reduce((n, i) => n + (i.prot || 0), 0);
    const weapon = sheet.items.find((i) => i.slot === 'main');
    const loose = sheet.items.filter((i) => !i.slot);
    const cells = loose.map((i) => {
      const broken = i.bonusMax > 0 && i.bonus === 0;
      const badge = i.doses !== null && i.doses !== undefined ? `<i class="badge">${i.doses}</i>` : i.upgrades ? `<i class="badge star">★${i.upgrades}</i>` : '';
      return `<button class="cell${broken ? ' broken' : ''}${i.understood ? '' : ' mystery'}${i.src === 'artifact' ? ' art' : ''}" data-item="${i.id}" data-owner="${p.id}" ${ed ? 'draggable="true"' : ''} title="${esc(L(i))}">${itemIconSvg(i, 40)}${badge}</button>`;
    });
    while (cells.length < Math.max(GRID_MIN, Math.ceil((loose.length + 1) / 6) * 6)) cells.push('<span class="cell empty"></span>');
    return `<section class="bag-col${p.id === S().me ? ' me' : ''}" data-owner="${p.id}">
      <header><span class="bag-av">${avatarHtml(sheet, 'av-sm')}</span><div><b>${esc(sheet.name || p.name)}</b><small>${esc(t(sheet.role))}${p.id === S().me ? ' · ' + t('(you)') : ''}</small></div></header>
      <div class="doll">
        <div class="doll-side">${slotHtml(p.id, sheet, 'head')}${slotHtml(p.id, sheet, 'body')}</div>
        <div class="doll-pic">${avatarHtml(sheet, 'av-lg')}</div>
        <div class="doll-side">${slotHtml(p.id, sheet, 'tool')}${slotHtml(p.id, sheet, 'off')}</div>
      </div>
      <div class="doll-bottom">${slotHtml(p.id, sheet, 'main')}
        <div class="doll-stats"><span title="${esc(t('Protection'))}">🛡 <b>${prot}</b></span><span title="${esc(t('Damage'))}">⚔ <b>${weapon?.dmg || 0}</b></span>
        ${RES.map((k) => `<span title="${esc(t(k[0].toUpperCase() + k.slice(1)))}" class="r-ic">${itemIconSvg({ key: k, kind: 'scrap', understood: true }, 20)}<b>${sheet.res[k] || 0}</b></span>`).join('')}</div></div>
      <div class="bag-grid" data-owner="${p.id}">${cells.join('')}</div>
      <footer class="${used > max ? 'bad' : ''}"><span>${esc(t('Load {used}/{max}', { used, max }))}</span><span class="bar"><i style="width:${Math.min(100, max ? (used / max) * 100 : 100)}%"></i></span></footer>
    </section>`;
  }

  // ---------- always-on inventory on the map (desktop) ----------
  // Players see their own; the GM picks a player (player list or top-bar chip) to see theirs.
  const hud = $('#hud');
  let hudMin = localStorage.getItem('zt:hudMin') === '1';
  let hudWho = null; // GM only: whose inventory is open
  const hudOwner = () => (S()?.isGM ? hudWho : S()?.me);
  function renderHud() {
    const me = hudOwner();
    const sheet = me && S()?.sheets?.[me];
    if (!sheet) { hud.classList.add('hidden'); return; }
    const wasHidden = hud.classList.contains('hidden');
    hud.classList.remove('hidden');
    hud.classList.toggle('gm-view', !!S().isGM);
    hud.dataset.owner = me;
    hud.classList.toggle('min', hudMin);
    const { used, max } = load(sheet);
    const loose = sheet.items.filter((i) => !i.slot);
    const cells = loose.map((i) => {
      const broken = i.bonusMax > 0 && i.bonus === 0;
      const badge = i.doses !== null && i.doses !== undefined ? `<i class="badge">${i.doses}</i>` : '';
      return `<button class="cell${broken ? ' broken' : ''}${i.understood ? '' : ' mystery'}${i.src === 'artifact' ? ' art' : ''}" data-item="${i.id}" data-owner="${me}" draggable="true" title="${esc(L(i))}">${itemIconSvg(i, 40)}${badge}</button>`;
    });
    while (cells.length < Math.max(24, Math.ceil(loose.length / 8) * 8)) cells.push('<span class="cell empty"></span>');
    const prot = protectionLayers(sheet).reduce((n, i) => n + (i.prot || 0), 0);
    const weapon = sheet.items.find((i) => i.slot === 'main');
    const owner = S().players.find((p) => p.id === me);
    hud.innerHTML = `<header class="hud-grip" title="${esc(t('Drag to move'))}"><span class="grip">⠿</span><b>${esc(sheet.name || owner?.name || '')}</b>
        ${S().isGM && owner && owner.name !== sheet.name ? `<small class="hud-who">${esc(owner.name)}</small>` : ''}
        <span class="hud-load ${used > max ? 'bad' : ''}">${esc(t('Load {used}/{max}', { used, max }))}</span>
        <button class="hud-btn" data-hud="min" title="${esc(t(hudMin ? 'Show' : 'Hide'))}">${hudMin ? '▴' : '▾'}</button>
        <button class="hud-btn" data-hud="big" title="${esc(t('Bigger'))}">⤢</button>
        ${S().isGM ? `<button class="hud-btn" data-hud="x" title="${esc(t('Close'))}">✕</button>` : ''}</header>
      ${vitals(S(), me)}
      ${hudMin ? '' : `<div class="hud-body"><div class="hud-doll" data-owner="${me}">
        <div class="doll-side">${slotHtml(me, sheet, 'head')}${slotHtml(me, sheet, 'body')}${slotHtml(me, sheet, 'main')}</div>
        <div class="doll-pic">${avatarHtml(sheet, 'av-lg')}<div class="hud-stats"><span title="${esc(t('Protection'))}">🛡 <b>${prot}</b></span><span title="${esc(t('Damage'))}">⚔ <b>${weapon?.dmg || 0}</b></span></div></div>
        <div class="doll-side">${slotHtml(me, sheet, 'tool')}${slotHtml(me, sheet, 'off')}
          <div class="hud-res">${RES.map((k) => `<span title="${esc(t(k[0].toUpperCase() + k.slice(1)))}">${itemIconSvg({ key: k, kind: 'scrap', understood: true }, 18)}<b>${sheet.res[k] || 0}</b></span>`).join('')}</div></div>
      </div>
      <div class="hud-right"><div class="bag-grid hud-grid" data-owner="${me}">${cells.join('')}</div>
      <div class="hud-bar"><i style="width:${Math.min(100, max ? (used / max) * 100 : 100)}%"></i></div></div></div>`}`;
    placeHud(wasHidden);
  }

  // where the panel sits: saved per browser, kept inside the window
  const POS_KEY = 'zt:hudPos';
  function placeHud(fresh) {
    let pos = null;
    try { pos = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); } catch { pos = null; }
    if (!pos) {
      if (moving) return;
      const mw = $('#mapwrap')?.getBoundingClientRect();
      const left = (mw?.left || 0) + 64;
      hud.style.left = left + 'px';
      hud.style.top = Math.max(8, (mw ? mw.bottom : innerHeight) - hud.offsetHeight - 12) + 'px';
      return clampHud();
    }
    hud.style.left = pos.x + 'px';
    hud.style.top = pos.y + 'px';
    clampHud();
  }
  function clampHud() {
    const w = hud.offsetWidth, h = hud.offsetHeight;
    const x = Math.max(0, Math.min(innerWidth - w, parseFloat(hud.style.left) || 0));
    // keep the header on screen even when the panel is taller than the window
    const y = Math.max(0, Math.min(innerHeight - Math.min(h, innerHeight), parseFloat(hud.style.top) || 0));
    hud.style.left = x + 'px';
    hud.style.top = y + 'px';
  }
  const fitHud = () => { if (!hud.classList.contains('hidden') && !moving) placeHud(); };
  addEventListener('resize', fitHud);
  new ResizeObserver(fitHud).observe(hud);
  let moving = null;
  hud.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.target.closest('.hud-grip') || e.target.closest('button')) return;
    const r = hud.getBoundingClientRect();
    moving = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
    hud.setPointerCapture(e.pointerId);
    hud.classList.add('moving');
    e.preventDefault();
  });
  hud.addEventListener('pointermove', (e) => {
    if (!moving || e.pointerId !== moving.id) return;
    hud.style.left = e.clientX - moving.dx + 'px';
    hud.style.top = e.clientY - moving.dy + 'px';
    clampHud();
    if (pop) closePop();
  });
  const endMove = (e) => {
    if (!moving || e.pointerId !== moving.id) return;
    moving = null;
    hud.classList.remove('moving');
    localStorage.setItem(POS_KEY, JSON.stringify({ x: parseFloat(hud.style.left), y: parseFloat(hud.style.top) }));
  };
  hud.addEventListener('pointerup', endMove);
  hud.addEventListener('pointercancel', endMove);
  hud.addEventListener('dblclick', (e) => {
    // double-click the header puts the panel back in its corner
    if (!e.target.closest('.hud-grip') || e.target.closest('button')) return;
    localStorage.removeItem(POS_KEY);
    placeHud(true);
  });

  // GM: open (or close, on a second click) a player's inventory
  function showFor(pid) {
    if (!S()?.isGM) return;
    if (!S().sheets[pid]) return toast(t('That player has no sheet yet.'));
    hudWho = hudWho === pid && !hud.classList.contains('hidden') ? null : pid;
    if (hudWho && hudMin) { hudMin = false; localStorage.setItem('zt:hudMin', '0'); }
    closePop();
    renderHud();
  }

  hud.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hud]');
    if (b?.dataset.hud === 'min') { hudMin = !hudMin; localStorage.setItem('zt:hudMin', hudMin ? '1' : '0'); closePop(); return renderHud(); }
    if (b?.dataset.hud === 'big') return document.dispatchEvent(new CustomEvent('cm:open', { detail: { tab: 'inv', who: hudOwner() } }));
    if (b?.dataset.hud === 'x') { hudWho = null; closePop(); return renderHud(); }
    const cell = e.target.closest('.cell[data-item]');
    if (cell) return pop?.id === cell.dataset.item ? closePop() : showPop(cell.dataset.owner, cell.dataset.item);
  });

  function render() {
    renderHud();
    if (!S() || el.classList.contains('hidden')) return;
    const list = solo ? pcs().filter((p) => p.id === solo) : pcs();
    // own column first, like the image the group asked for
    list.sort((a, b) => (b.id === S().me) - (a.id === S().me));
    $('#bag-cols').innerHTML = list.length ? list.map(column).join('') : `<p class="muted">${t('Players need a sheet first.')}</p>`;
    if (pop) showPop(pop.owner, pop.id, true);
  }

  // ---------- item card ----------
  function showPop(owner, id, keep) {
    const sheet = S().sheets[owner];
    const it = sheet?.items.find((i) => i.id === id);
    if (!it) return closePop();
    pop = { owner, id };
    const box = $('#bag-pop');
    const acts = items.actionsFor(it, owner);
    const tz = items.teaser(it), nt = items.note(it);
    box.innerHTML = `<div class="pop-head"><span class="pop-ic">${itemIconSvg(it, 64)}</span><div><b>${esc(L(it))}</b>
        <small>${esc(t(it.src === 'artifact' ? 'Artifact' : it.kind === 'scrap' ? 'Scrap' : it.kind[0].toUpperCase() + it.kind.slice(1)))}${it.slot ? ' · ' + esc(t(items.SLOT_NAME[it.slot])) : ''}</small></div>
        <button class="btn ghost pop-x" data-pop="close">✕</button></div>
      ${!it.understood && tz ? `<p class="teaser">“${esc(tz)}”</p>` : ''}
      ${it.understood ? `<div class="chips">${items.chips(it)}</div>` : ''}
      ${it.understood && nt ? `<p class="muted">${esc(nt)}</p>` : ''}
      ${acts.length ? `<div class="it-act">${acts.join('')}${canEdit(owner) ? `<button class="btn ghost" data-act="drop">✕ ${t('Drop')}</button>` : ''}</div>` : ''}`;
    box.classList.remove('hidden');
    if (keep && box.dataset.placed === id) return;
    box.dataset.placed = id;
    const cell = (el.classList.contains('hidden') ? hud : el).querySelector(`.cell[data-item="${id}"]`);
    const w = box.offsetWidth, h = box.offsetHeight;
    let r = cell ? cell.getBoundingClientRect() : { right: innerWidth / 2, top: innerHeight / 3, left: innerWidth / 2 };
    // from the map panel, open beside the panel so it stays in view
    if (cell && hud.contains(cell)) { const hr = hud.getBoundingClientRect(); r = { right: hr.right, left: hr.left, top: Math.min(r.top, innerHeight - h - 8) }; }
    let x = r.right + 10;
    if (x + w > innerWidth - 8) x = r.left - w - 10;
    box.style.left = Math.max(8, x) + 'px';
    box.style.top = Math.max(8, Math.min(innerHeight - h - 8, r.top - 10)) + 'px';
  }
  function closePop() { pop = null; $('#bag-pop').classList.add('hidden'); $('#bag-pop').dataset.placed = ''; }

  el.addEventListener('click', (e) => {
    const cell = e.target.closest('.cell[data-item]');
    if (cell) return pop?.id === cell.dataset.item ? closePop() : showPop(cell.dataset.owner, cell.dataset.item);
    closePop();
  });
  document.addEventListener('pointerdown', (e) => {
    if (pop && !e.target.closest('#bag-pop, .cell[data-item]')) closePop();
  });
  $('#bag-pop').addEventListener('click', (e) => {
    if (e.target.closest('[data-pop="close"]')) return closePop();
    const btn = e.target.closest('[data-act]');
    if (!btn || btn.tagName === 'SELECT' || !pop) return;
    const { owner, id } = pop;
    if (['roll', 'comprehend', 'repair', 'upgrade'].includes(btn.dataset.act)) close(); // the dice tray is behind the window
    items.doAction(btn.dataset.act, owner, id);
  });
  $('#bag-pop').addEventListener('change', (e) => {
    const act = e.target.dataset.act;
    if (!pop || !e.target.value || !['give', 'equip'].includes(act)) return;
    items.doAction(act, pop.owner, pop.id, e.target.value);
    if (act === 'give') closePop();
  });

  // ---------- drag and drop ----------
  let drag = null;
  for (const root of [el, hud]) {
  root.addEventListener('dragstart', (e) => {
    const cell = e.target.closest('.cell[data-item]');
    if (!cell) return;
    drag = { owner: cell.dataset.owner, id: cell.dataset.item };
    e.dataTransfer.setData('text/plain', drag.id);
    e.dataTransfer.effectAllowed = 'move';
    closePop();
    const it = S().sheets[drag.owner].items.find((i) => i.id === drag.id);
    for (const s of root.querySelectorAll(`.slot[data-owner="${drag.owner}"]`)) s.classList.toggle('can', slotFits(it, s.dataset.slot));
  });
  root.addEventListener('dragend', () => { drag = null; for (const s of root.querySelectorAll('.can, .over')) s.classList.remove('can', 'over'); });
  const target = (e) => e.target.closest('.slot.can') || e.target.closest('.bag-col, .hud');
  root.addEventListener('dragover', (e) => {
    if (!drag) return;
    const tg = target(e);
    if (!tg) return;
    if (!tg.classList.contains('slot') && tg.dataset.owner === drag.owner && !e.target.closest('.bag-grid')) return;
    e.preventDefault();
    for (const s of root.querySelectorAll('.over')) if (s !== tg) s.classList.remove('over');
    tg.classList.add('over');
  });
  root.addEventListener('drop', (e) => {
    if (!drag) return;
    e.preventDefault();
    const slot = e.target.closest('.slot.can');
    const col = e.target.closest('.bag-col, .hud');
    const it = S().sheets[drag.owner].items.find((i) => i.id === drag.id);
    if (slot && slot.dataset.owner === drag.owner) send('item:equip', { playerId: drag.owner, itemId: drag.id, slot: slot.dataset.slot });
    else if (col && col.dataset.owner !== drag.owner) send('item:give', { playerId: drag.owner, itemId: drag.id, to: col.dataset.owner });
    else if (col && it?.slot && e.target.closest('.bag-grid')) send('item:equip', { playerId: drag.owner, itemId: drag.id, slot: '' });
  });
  }

  onLang(render);
  return { render, open, close, showFor };
}
