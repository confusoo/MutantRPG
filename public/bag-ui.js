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

  function open() { el.classList.remove('hidden'); render(); }
  function close() { el.classList.add('hidden'); closePop(); }
  $('#bag-close').onclick = close;
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'Escape' && !el.classList.contains('hidden')) { pop ? closePop() : close(); }
    if ((e.key === 'i' || e.key === 'I') && !e.ctrlKey && !e.metaKey && !e.altKey && S()) el.classList.contains('hidden') ? open() : close();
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
    const worn = sheet.items.filter((i) => i.slot);
    const prot = worn.filter((i) => i.kind === 'armor').reduce((n, i) => n + (i.prot || 0), 0);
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

  function render() {
    if (!S() || el.classList.contains('hidden')) return;
    const list = pcs();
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
    const cell = el.querySelector(`.cell[data-item="${id}"]`);
    const r = cell ? cell.getBoundingClientRect() : { right: innerWidth / 2, top: innerHeight / 3, left: innerWidth / 2 };
    const w = box.offsetWidth, h = box.offsetHeight;
    let x = r.right + 10;
    if (x + w > innerWidth - 8) x = r.left - w - 10;
    box.style.left = Math.max(8, x) + 'px';
    box.style.top = Math.max(8, Math.min(innerHeight - h - 8, r.top - 10)) + 'px';
  }
  function closePop() { pop = null; $('#bag-pop').classList.add('hidden'); $('#bag-pop').dataset.placed = ''; }

  el.addEventListener('click', (e) => {
    if (e.target.closest('#bag-pop')) return;
    const cell = e.target.closest('.cell[data-item]');
    if (cell) return pop?.id === cell.dataset.item ? closePop() : showPop(cell.dataset.owner, cell.dataset.item);
    if (!e.target.closest('#bag-pop')) closePop();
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
  el.addEventListener('dragstart', (e) => {
    const cell = e.target.closest('.cell[data-item]');
    if (!cell) return;
    drag = { owner: cell.dataset.owner, id: cell.dataset.item };
    e.dataTransfer.setData('text/plain', drag.id);
    e.dataTransfer.effectAllowed = 'move';
    closePop();
    const it = S().sheets[drag.owner].items.find((i) => i.id === drag.id);
    for (const s of el.querySelectorAll(`.slot[data-owner="${drag.owner}"]`)) s.classList.toggle('can', slotFits(it, s.dataset.slot));
  });
  el.addEventListener('dragend', () => { drag = null; for (const s of el.querySelectorAll('.can, .over')) s.classList.remove('can', 'over'); });
  const target = (e) => e.target.closest('.slot.can') || e.target.closest('.bag-col');
  el.addEventListener('dragover', (e) => {
    if (!drag) return;
    const tg = target(e);
    if (!tg) return;
    if (tg.classList.contains('bag-col') && tg.dataset.owner === drag.owner && !e.target.closest('.bag-grid')) return;
    e.preventDefault();
    for (const s of el.querySelectorAll('.over')) if (s !== tg) s.classList.remove('over');
    tg.classList.add('over');
  });
  el.addEventListener('drop', (e) => {
    if (!drag) return;
    e.preventDefault();
    const slot = e.target.closest('.slot.can');
    const col = e.target.closest('.bag-col');
    const it = S().sheets[drag.owner].items.find((i) => i.id === drag.id);
    if (slot && slot.dataset.owner === drag.owner) send('item:equip', { playerId: drag.owner, itemId: drag.id, slot: slot.dataset.slot });
    else if (col && col.dataset.owner !== drag.owner) send('item:give', { playerId: drag.owner, itemId: drag.id, to: col.dataset.owner });
    else if (col && it?.slot && e.target.closest('.bag-grid')) send('item:equip', { playerId: drag.owner, itemId: drag.id, slot: '' });
  });

  onLang(render);
  return { render, open, close };
}
