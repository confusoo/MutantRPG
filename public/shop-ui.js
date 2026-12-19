// The shop overlay: a counter with its keeper, shelves of goods, a cart and a
// receipt. It is only a new window on the existing economy: goods and prices
// come from livro.js goods(a) and the GM's published stock (table.stock);
// buying sends the same 'mesa' ops as the Ações → Feira list ('order',
// 'price', 'answer', 'reforge', 'clinic'), so the GM's flow does not change.
// Phones get a bottom sheet with big touch targets; desktops a centred panel.
import { goods, completed, resources, names } from './livro.js';
import { nextRelic, relics } from './relics.js';
import { RES, COMMISSIONS } from '/shared/items.js';
import { itemIconSvg } from './item-icons.js';
import { spriteUrl } from './sprites.js';
import { SHOPS, CATEGORIES, categoryOf, shopGoods } from './shops.js';
import { bell, coins, thud } from './chip.js';

// goods that have no drawing of their own borrow one
const ICON_ALIAS = { jacket: 'warmclothes', boots: 'shoes', suit: 'hazmat', pot: 'pan', blanket: 'mattress', hook: 'chain', hoe: 'wrench', lighter: 'charge' };
// living goods and services show a person or an animal
const SPRITE = { dog: 'companion', mount: 'beast', pig: 'rat', guide: 'stalker', poet: 'chronicler', medic: 'medic', mechanic: 'mechanic', guard: 'enforcer' };
const TAB_ICON = {
  tudo: '✦', comida: '🍲', ferramentas: '🔧', luz: '🔦', roupa: '🧥', bichos: '🐕', servicos: '🤝', reliquias: '◈', outros: '📦',
  commission: '⚙', reforge: '⚒', clinic: '✚', trade: '⇄', orders: '✉',
};

export function initShop({ $, esc: e, send, toast, getState }) {
  const root = document.createElement('div');
  root.className = 'shop-ov';
  root.dataset.noi18n = '';
  root.hidden = true;
  document.body.appendChild(root);

  let shopId = null, tab = 'tudo', cart = {}, buying = false, receipt = null, greet = '', bubble = '', expand = null, cartOpen = false;
  let lastFocus = null;
  let seen = null; // { id, stock } the stock last published while at this counter
  const S = () => getState();
  const coin = (n, cls = '') => `<span class="sh-coin ${cls}"><i></i>${n}</span>`;
  const icon = (g, size = 52) => {
    if (SPRITE[g.key]) return `<img class="sh-sprite" src="${spriteUrl(SPRITE[g.key])}" width="${size}" height="${size}" alt="">`;
    return itemIconSvg({ key: ICON_ALIAS[g.key] || g.key, src: g.src || 'gear', kind: g.kind || 'gear' }, size);
  };

  // ---------- state helpers ----------
  const ctx = () => {
    const st = S();
    const m = st.table, me = st.me, gm = st.isGM, s = st.sheets[me];
    const a = st.campaign.ark, home = ['ark', 'home'].includes(st.campaign.phase);
    const visiting = gm || (!!m.merchant && (m.shop || 'feira') === shopId);
    // the server drops the stock once the player walks off; keep showing the
    // prices last seen at this counter (read-only, the buttons are closed)
    if (visiting) seen = { id: shopId, stock: m.stock || {} };
    const stock = visiting ? m.stock : seen?.id === shopId ? seen.stock : m.stock;
    return { st, m, me, gm, s, a, home, visiting, stock, shop: SHOPS[shopId] };
  };
  function offer(g, c) {
    const st = c.stock?.[g.key];
    const service = String(g.note || '').startsWith('serviço');
    const price = st?.price || g.cost;
    let lock = '';
    if (g.requires && !completed(c.a, g.requires)) lock = 'Requer ' + g.requires;
    else if (g.key === 'flashlight' && c.s && !c.s.items.some((i) => i.key === 'battery')) lock = 'Precisa de bateria';
    const soldOut = !!st && st.left === 0;
    const direct = !!st && !service && !soldOut;
    return { st, service, price, lock, soldOut, direct, max: direct ? Math.min(25, st.left) : 25 };
  }
  const cartLines = (c) =>
    Object.entries(cart)
      .map(([key, lots]) => {
        const g = goods(c.a).find((x) => x.key === key);
        return g && { g, lots, o: offer(g, c) };
      })
      .filter((x) => x && x.o.direct && !x.o.lock);
  const total = (c) => cartLines(c).reduce((n, x) => n + x.o.price * x.lots, 0);

  // ---------- painting ----------
  function why(c) {
    if (c.gm) return '';
    if (!c.st.table.book) return 'A mesa não está no modo Livro.';
    if (c.m.fight) return 'Em combate ninguém vende nada.';
    if (!c.home) return 'O comércio só funciona na Arca.';
    if (!c.visiting) return 'Você se afastou do balcão. Chegue perto para comprar.';
    return '';
  }
  function tabs(c, list) {
    const cats = CATEGORIES.filter(([k]) => list.some((g) => categoryOf(g.key) === k));
    const extra = [...(c.shop.extras || [])];
    if (c.gm && Object.keys(c.m.orders || {}).length) extra.unshift('orders');
    const all = [['tudo', 'Tudo'], ...cats.map(([k, n]) => [k, n]), ...extra.map((k) => [k, { commission: 'Fabricar', reforge: 'Bancada', clinic: 'Tratamento', trade: 'Escambo', orders: 'Propostas' }[k]])];
    if (list.some((g) => categoryOf(g.key) === 'outros')) all.splice(all.length - extra.length, 0, ['outros', 'Outros']);
    if (!all.some(([k]) => k === tab)) tab = 'tudo';
    return `<nav class="sh-tabs" role="tablist">${all
      .map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-tab="${k}"><span>${TAB_ICON[k] || '•'}</span>${e(n)}</button>`)
      .join('')}</nav>`;
  }
  function card(g, c, closed) {
    const o = offer(g, c), inCart = cart[g.key] || 0;
    const range = o.st ? (o.st.left === 0 ? 'Esgotado' : o.st.left + (o.st.left === 1 ? ' lote' : ' lotes')) : 'Sob encomenda';
    const effect = g.line ? g.note.replace('Campanha · ', '') : g.note || (g.skill && '+' + g.bonus + ' em testes') || '';
    const cls = ['sh-card', o.lock && 'locked', o.soldOut && 'soldout', inCart && 'incart', g.line && 'relic'].filter(Boolean).join(' ');
    let act = '';
    if (c.gm) {
      act = `<form class="sh-gm" data-price="${e(g.key)}">
        <label>Balas<input name="price" type="number" min="1" max="999" value="${o.st?.price || g.cost}"></label>
        <label>Lotes<input name="left" type="number" min="0" max="999" value="${o.st?.left ?? 3}"></label>
        <label class="wide">Vendedor<input name="vendor" maxlength="35" value="${e(o.st?.vendor || c.shop.keeper.name)}"></label>
        <button type="submit" class="sh-btn">${o.st ? 'Atualizar' : 'Publicar'}</button></form>`;
    } else if (o.lock) act = `<div class="sh-lock">🔒 ${e(o.lock)}</div>`;
    else if (o.soldOut) act = `<div class="sh-lock">Esgotado</div>`;
    else if (o.direct)
      act = inCart
        ? `<div class="sh-step" data-key="${e(g.key)}"><button type="button" data-step="-1" aria-label="Menos">−</button><b>${inCart}</b><button type="button" data-step="1" aria-label="Mais" ${inCart >= o.max ? 'disabled' : ''}>+</button></div>`
        : `<button type="button" class="sh-btn hot" data-add="${e(g.key)}" ${closed ? 'disabled' : ''}>Pôr no carrinho</button>`;
    else
      act = `<button type="button" class="sh-btn ghost" data-expand="${e(g.key)}" ${closed || c.m.orders?.[c.me] ? 'disabled' : ''}>${o.service ? 'Contratar…' : 'Encomendar…'}</button>`;
    const propose =
      expand === g.key && !c.gm && !o.direct && !o.lock && !o.soldOut
        ? `<form class="sh-propose" data-order="${e(g.key)}">
            <p>${o.service ? 'Serviços são combinados com o Mestre.' : 'Sem estoque publicado: o Mestre decide a proposta.'}</p>
            <div class="sh-row"><label>Lotes<input name="lots" type="number" min="1" max="${o.max}" value="1"></label>
            <label class="wide">Condição ou favor<input name="note" maxlength="120" placeholder="opcional"></label></div>
            <button type="submit" class="sh-btn hot">Propor ao Mestre · ${coin(o.price)}</button></form>`
        : '';
    return `<article class="${cls}" data-card="${e(g.key)}">
      <div class="sh-art">${icon(g)}${g.n > 1 ? `<span class="sh-lot">×${g.n}</span>` : ''}${g.line ? `<span class="sh-tier">I</span>` : ''}</div>
      <div class="sh-info"><h3>${e(g.name)}</h3><p>${e(effect)}</p>
        <div class="sh-tags"><span class="${o.st ? (o.soldOut ? 'out' : 'ok') : 'ask'}">${e(range)}</span>${o.st?.vendor && o.st.vendor !== c.shop.keeper.name ? `<span>${e(o.st.vendor)}</span>` : ''}</div></div>
      <div class="sh-price">${coin(o.price)}${!o.st && g.max > g.cost ? `<small>até ${g.max}</small>` : ''}</div>
      <div class="sh-act">${act}</div>${propose}</article>`;
  }
  function shelves(c, list, closed) {
    const shown = tab === 'tudo' ? list : list.filter((g) => categoryOf(g.key) === tab);
    if (!shown.length) return `<p class="sh-empty">Prateleira vazia.</p>`;
    return `<div class="sh-grid">${shown.map((g) => card(g, c, closed)).join('')}</div>`;
  }
  function reforge(c, crafting = false) {
    if (crafting && c.gm) return `<p class="sh-empty">O Engenhoqueiro fabrica equipamentos para os jogadores por sucata e balas.</p>`;
    if (c.gm) return `<p class="sh-empty">Os jogadores evoluem suas relíquias aqui, com sucata e balas.</p>`;
    const owned = (c.s?.items || []).filter((i) => i.src === 'gear' && relics.some((r) => r.key === i.key));
    const parts = (c.s?.items || []).filter((i) => i.kind === 'scrap' && !i.slot && !i.spent);
    const anvil = `<svg viewBox="0 0 48 32" aria-hidden="true"><path fill="#4a4f55" d="M4 6h30c6 0 10 2 12 6H34v4h-6v6h6v4H12v-4h6v-6h-6v-4C7 12 4 9 4 6z"/><path fill="#6c737a" d="M6 6h28c5 0 8 2 10 4H32v2H12C8 11 6 9 6 6z"/><path fill="#ff8643" d="M38 2h2v3h-2zM42 4h2v2h-2zM34 0h2v2h-2z"/></svg>`;
    const bench = `<button type="button" class="sh-btn" data-open-bench>Abrir a bancada de criação</button>`;
    if (!crafting && !owned.length)
      return `<div class="sh-anvil">${anvil}<p>Nenhuma relíquia da Zona na mochila.<br>Compre uma no balcão (nível I) e volte com sucata para evoluir.</p>${bench}</div>`;
    return `<div class="sh-bench">${(crafting ? COMMISSIONS : owned)
      .map((i) => {
        const next = crafting ? i : nextRelic(i);
        if (!next) return `<article class="sh-card relic max"><div class="sh-art">${icon(i)}<span class="sh-tier">III</span></div><div class="sh-info"><h3>${e(i.pt)}</h3><p>Nível máximo.</p></div></article>`;
        const [need, cost] = next.price;
        const short = parts.length < need || (c.s.res.bullets || 0) < cost;
        return `<form class="sh-card relic up" data-reforge="${e(crafting ? i.key : i.id)}" data-op="${crafting ? 'commission' : 'reforge'}" data-need="${need}">
          <div class="sh-art">${icon(crafting ? i.item : i)}</div>
          <div class="sh-info"><h3>${crafting ? e(i.pt) : `${e(i.pt)} → ${e(next.pt)}`}</h3><p>${crafting ? (i.item.prot ? 'Proteção ' + i.item.prot : 'Bônus +' + i.item.bonus + ' · Dano ' + i.item.dmg) : e(next.note)}</p>
            <div class="sh-tags"><span class="ask">${need} sucatas</span><span class="ask">${cost} bala(s)</span></div></div>
          <div class="sh-scrap">${parts.map((x) => `<label class="sh-chip"><input type="checkbox" name="scrap" value="${e(x.id)}">${itemIconSvg(x, 26)}<span>${e(x.understood === false ? 'Sucata estranha' : x.pt || x.name)}</span></label>`).join('') || '<small>Sem sucata solta na mochila.</small>'}</div>
          <div class="sh-act"><button type="submit" class="sh-btn hot" ${short || why(c) ? 'disabled' : ''}>${crafting ? 'Fabricar' : 'Evoluir'} · ${need} sucatas + ${coin(cost)}</button></div></form>`;
      })
      .join('')}<p class="sh-fine">Escolha exatamente as sucatas que vão para a forja. ${crafting ? 'A peça vai direto para a mochila.' : 'O desgaste da peça continua.'}</p>${crafting ? '' : bench}</div>`;
  }
  function clinic(c) {
    const st = c.st;
    const doc = st.tokens.find((t) => t.resident && t.icon === 'medic');
    if (c.gm) return `<p class="sh-empty">Os jogadores pedem tratamento ao Médico por aqui. ${doc ? '' : 'Não há Médico no mapa.'}</p>`;
    if (!doc) return `<p class="sh-empty">O Médico não está por aqui agora.</p>`;
    const s = c.s;
    if (!s) return '';
    const bars = Object.entries(names)
      .map(([k, n]) => {
        const max = s.attrs?.[k] || 0, hurt = Math.min(max, s.dmg?.[k] || 0);
        return `<div class="sh-vital"><span>${n}</span><i style="--v:${max ? (max - hurt) / max : 0}"></i><b>${max - hurt}/${max}</b></div>`;
      })
      .join('');
    const down = Object.keys(names).some((k) => (s.dmg?.[k] || 0) >= (s.attrs?.[k] || 0) && s.attrs?.[k]);
    const opts = [];
    if (down && !s.doctorTried) opts.push(`<button type="button" class="sh-btn hot" data-clinic="">Pedir para me reerguer</button>`);
    for (const w of s.wounds || [])
      if (!w.doctor && w.limit !== 'imediato' && (w.days || w.limit))
        opts.push(`<button type="button" class="sh-btn hot" data-clinic="${e(w.id)}">Tratar ${e(w.name)}</button>`);
    return `<div class="sh-clinic"><div class="sh-vitals">${bars}</div>
      ${opts.length ? `<div class="sh-opts">${opts.join('')}</div>` : `<p class="sh-empty">Nada que o Médico possa tratar agora. Descanse e coma bem.</p>`}
      <p class="sh-fine">O Médico rola Empatia + Curar. Uma tentativa de reerguer por queda; cada ferimento grave, uma vez.</p></div>`;
  }
  function trade() {
    return `<div class="sh-tradebox"><p>Escambo entre mutantes: ofereça itens e recursos a outro jogador. A troca só acontece quando ele aceita.</p>
      <button type="button" class="sh-btn hot" data-open-trade>Abrir escambo</button></div>`;
  }
  function orders(c) {
    const list = Object.entries(c.m.orders || {});
    if (!list.length) return `<p class="sh-empty">Nenhuma proposta aguardando.</p>`;
    return `<div class="sh-orders">${list
      .map(([who, o]) => {
        const g = goods(c.a).find((x) => x.key === o.key);
        return `<article class="sh-card"><div class="sh-art">${g ? icon(g, 44) : ''}</div><div class="sh-info"><h3>${e(c.st.sheets[who]?.name || 'Jogador')} quer ${o.n} × ${e(g?.name || o.key)}</h3>
          <p>${o.price} bala(s) · ${e(o.vendor)}${o.note ? ' · “' + e(o.note) + '”' : ''}</p></div>
          <div class="sh-act sh-two"><button type="button" class="sh-btn" data-answer="${e(who)}" data-id="${e(o.id)}">Recusar</button><button type="button" class="sh-btn hot" data-answer="${e(who)}" data-id="${e(o.id)}" data-accept="1">Aceitar</button></div></article>`;
      })
      .join('')}</div>`;
  }
  function cartBar(c, closed) {
    if (c.gm) return `<footer class="sh-foot gm"><span>Modo Mestre · publique preço e lotes. Sem estoque, os jogadores fazem propostas.</span></footer>`;
    const lines = cartLines(c), sum = total(c), wallet = c.s?.res?.bullets || 0;
    const count = lines.reduce((n, x) => n + x.lots, 0);
    const short = sum > wallet;
    return `<footer class="sh-foot ${cartOpen && lines.length ? 'open' : ''}">
      ${lines.length ? `<ul class="sh-cartlist">${lines.map((x) => `<li>${icon(x.g, 28)}<span>${x.lots} × ${e(x.g.name)}${x.g.n > 1 ? ` <small>(${x.g.n * x.lots} un.)</small>` : ''}</span>${coin(x.o.price * x.lots)}<button type="button" data-drop="${e(x.g.key)}" aria-label="Tirar">✕</button></li>`).join('')}</ul>` : ''}
      <div class="sh-total">
        <button type="button" class="sh-bag" data-cart ${lines.length ? '' : 'disabled'} aria-label="Ver carrinho"><span class="sh-bagicon">🛒</span><b>${count}</b></button>
        <div class="sh-sum"><small>Total</small>${coin(sum, short ? 'neg' : '')}<small class="${short ? 'neg' : ''}">${short ? 'faltam ' + (sum - wallet) + ' bala(s)' : 'sobram ' + (wallet - sum)}</small></div>
        <button type="button" class="sh-buy" data-buy ${!lines.length || short || closed || buying ? 'disabled' : ''}>${buying ? 'Pagando…' : 'Comprar'}</button>
      </div></footer>`;
  }
  function receiptHtml() {
    if (!receipt) return '';
    const ok = receipt.lines.filter((x) => x.ok);
    return `<div class="sh-receipt" role="alertdialog" aria-label="Recibo">
      <div class="sh-paper">
        <h3>${e(SHOPS[shopId].name)}</h3><small>RECIBO · DIA ${receipt.day}</small>
        <ul>${receipt.lines.map((x) => `<li class="${x.ok ? '' : 'fail'}"><span>${x.lots} × ${e(x.name)}</span><b>${x.ok ? x.price : '—'}</b>${x.ok ? '' : `<em>${e(x.error || 'falhou')}</em>`}</li>`).join('')}</ul>
        <div class="sh-paid"><span>Total pago</span><b>${coin(ok.reduce((n, x) => n + x.price, 0))}</b></div>
        ${ok.length ? '<div class="sh-stamp">PAGO</div>' : '<div class="sh-stamp fail">RECUSADO</div>'}
        <button type="button" class="sh-btn hot" data-receipt>Continuar</button>
      </div></div>`;
  }
  const fieldKey = (el) => {
    const box = el.closest('[data-card],[data-reforge],[data-order]');
    return [box?.dataset.card || box?.dataset.reforge || box?.dataset.order || '', el.name, el.type === 'checkbox' ? el.value : ''].join('|');
  };
  let stamp = '';
  function paint() {
    if (root.hidden || !shopId) return;
    const c = ctx();
    if (!c.st.table) return;
    const all = goods(c.a);
    const list = shopGoods(shopId, all);
    const closed = !!why(c);
    const body = root.querySelector('.sh-body');
    const scroll = body?.scrollTop || 0;
    const focus = document.activeElement?.tagName === 'INPUT' ? null : document.activeElement?.closest?.('[data-card]')?.dataset.card;
    // typed values and ticked scrap survive a repaint
    const kept = new Map([...root.querySelectorAll('input')].map((el) => [fieldKey(el), { value: el.value, checked: el.checked, focus: el === document.activeElement }]));
    const wallet = c.s
      ? `<div class="sh-wallet">${RES.map((k) => `<span class="${k === 'bullets' ? 'main' : ''}" title="${e(resources[k])}">${itemIconSvg({ key: k, kind: 'gear' }, k === 'bullets' ? 26 : 20)}<b>${c.s.res?.[k] || 0}</b><small>${e(resources[k])}</small></span>`).join('')}</div>`
      : '';
    const banner = why(c);
    const pending = !c.gm && c.m.orders?.[c.me];
    const pg = pending && all.find((g) => g.key === pending.key);
    const services = !c.gm && c.s?.services?.length ? `<div class="sh-note">Serviços contratados: ${c.s.services.map(e).join(' · ')}</div>` : '';
    const main =
      tab === 'commission' ? reforge(c, true) : tab === 'reforge' ? reforge(c) : tab === 'clinic' ? clinic(c) : tab === 'trade' ? trade() : tab === 'orders' ? orders(c) : shelves(c, list, closed);
    root.innerHTML = `<div class="sh-scrim" data-close></div>
      <section class="shop" style="--accent:${c.shop.accent}" aria-label="${e(c.shop.name)}">
        <header class="sh-head">
          <div class="sh-keeper"><div class="sh-lamp"></div><img src="${spriteUrl(c.shop.keeper.icon)}" alt="${e(c.shop.keeper.name)}" width="96" height="96"></div>
          <div class="sh-title">
            <div class="sh-sign">${e(c.shop.sign)}</div>
            <h2>${e(c.shop.name)}</h2>
            <p class="sh-who">${e(c.shop.keeper.name)} · ${e(c.shop.keeper.title)}</p>
            <p class="sh-say">“${e(bubble || greet)}”</p>
          </div>
          <button type="button" class="sh-x" data-close aria-label="Fechar">✕</button>
        </header>
        ${wallet}
        ${banner ? `<div class="sh-banner">${e(banner)}</div>` : ''}
        ${pending ? `<div class="sh-note">✉ Sua proposta (${pending.n} × ${e(pg?.name || pending.key)}, ${pending.price} bala(s)) aguarda o Mestre.</div>` : ''}
        ${services}
        ${tabs(c, list)}
        <div class="sh-body">${main}</div>
        ${tab === 'commission' || tab === 'reforge' || tab === 'clinic' || tab === 'trade' || tab === 'orders' ? '' : cartBar(c, closed)}
        ${receiptHtml()}
      </section>`;
    for (const el of root.querySelectorAll('input')) {
      const k = fieldKey(el);
      if (!kept.has(k)) continue;
      const v = kept.get(k);
      if (el.type === 'checkbox') el.checked = v.checked;
      else el.value = v.value;
      if (v.focus) el.focus({ preventScroll: true });
    }
    const nb = root.querySelector('.sh-body');
    if (nb) nb.scrollTop = scroll;
    if (focus) root.querySelector(`[data-card="${CSS.escape(focus)}"] button:not([disabled])`)?.focus({ preventScroll: true });
    root.querySelector('.sh-tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // ---------- actions ----------
  const waitSeq = (seq) =>
    new Promise((resolve) => {
      const t0 = performance.now();
      const tick = () => ((S().table?.seq ?? 0) > seq || performance.now() - t0 > 2500 ? resolve() : setTimeout(tick, 40));
      tick();
    });
  async function checkout() {
    const c = ctx();
    const lines = cartLines(c);
    if (!lines.length || buying) return;
    buying = true;
    paint();
    const done = [];
    let rumour = '';
    for (const x of lines) {
      const seq = S().table.seq;
      const res = await send('mesa', { op: 'order', key: x.g.key, lots: x.lots, cost: x.o.price * x.lots, seq });
      done.push({ name: x.g.name, lots: x.lots, price: x.o.price * x.lots, ok: !!res?.ok, error: res?.error });
      if (res?.ok) {
        delete cart[x.g.key];
        if (res.rumour) rumour = res.rumour;
        await waitSeq(seq);
      }
    }
    buying = false;
    cartOpen = false;
    receipt = { lines: done, day: S().table.day };
    if (done.some((x) => x.ok)) {
      coins(done.filter((x) => x.ok).length + 2);
      bubble = rumour ? 'Ouvi dizer que… ' + rumour : SHOPS[shopId].bye;
    } else thud();
    paint();
  }
  async function mesa(z, btn) {
    if (btn) btn.disabled = true;
    const res = await send('mesa', { ...z, seq: S().table.seq });
    if (btn) btn.disabled = false;
    if (res?.ok) toast(res.msg);
    return res;
  }

  root.addEventListener('click', async (ev) => {
    const el = ev.target.closest('button, [data-close]');
    if (!el || el.disabled) return;
    const d = el.dataset;
    if ('close' in d) return close();
    if (d.tab) { tab = d.tab; expand = null; paint(); root.querySelector('.sh-body').scrollTop = 0; return; }
    if (d.add) {
      cart[d.add] = 1;
      coins(1);
      paint();
      return;
    }
    if (d.step) {
      const key = el.closest('[data-key]').dataset.key;
      const c = ctx(), g = goods(c.a).find((x) => x.key === key), o = g && offer(g, c);
      const n = (cart[key] || 0) + Number(d.step);
      if (n <= 0) delete cart[key];
      else cart[key] = Math.min(o?.max || 25, n);
      paint();
      return;
    }
    if (d.drop) { delete cart[d.drop]; paint(); return; }
    if ('cart' in d) { cartOpen = !cartOpen; paint(); return; }
    if ('buy' in d) return checkout();
    if ('receipt' in d) { receipt = null; paint(); return; }
    if (d.expand) { expand = expand === d.expand ? null : d.expand; paint(); root.querySelector(`[data-order] input`)?.focus(); return; }
    if ('openBench' in d) {
      close();
      document.dispatchEvent(new CustomEvent('mesa:open', { detail: 'bench' }));
      return;
    }
    if ('openTrade' in d) {
      close();
      document.dispatchEvent(new CustomEvent('mesa:open', { detail: 'trade' }));
      return;
    }
    if (d.answer) {
      await mesa({ op: 'answer', who: d.answer, id: d.id, accept: !!d.accept }, el);
      return;
    }
    if ('clinic' in d) {
      const doc = S().tokens.find((t) => t.resident && t.icon === 'medic');
      if (!doc) return;
      const res = await mesa({ op: 'clinic', id: doc.id, ...(d.clinic ? { wound: d.clinic } : {}) }, el);
      if (res?.ok) { bubble = res.msg.split(' · ').slice(1).join(' · ') || 'Pronto. Próximo!'; paint(); }
    }
  });
  root.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target, btn = f.querySelector('button[type=submit]');
    const val = (k) => f.querySelector(`[name="${k}"]`)?.value;
    if (f.dataset.price) {
      await mesa({ op: 'price', key: f.dataset.price, price: Number(val('price')), left: Number(val('left')), vendor: val('vendor') }, btn);
      return;
    }
    if (f.dataset.order) {
      const c = ctx(), g = goods(c.a).find((x) => x.key === f.dataset.order), o = offer(g, c);
      const lots = Math.max(1, Math.min(o.max, Number(val('lots')) || 1));
      const res = await mesa({ op: 'order', key: g.key, lots, cost: o.price * lots, note: val('note') || '' }, btn);
      if (res?.ok) { expand = null; bubble = 'Vou ver o que dá pra fazer. Fala com o Mestre.'; bell(); paint(); }
      return;
    }
    if (f.dataset.reforge) {
      const scrap = [...f.querySelectorAll('[name=scrap]:checked')].map((x) => x.value);
      const need = Number(f.dataset.need);
      if (scrap.length !== need) return toast('Escolha exatamente ' + need + ' sucatas.');
      if (!confirm('Levar a peça para a forja? As sucatas serão consumidas.')) return;
      const res = await mesa({ op: f.dataset.op, key: f.dataset.reforge, item: f.dataset.reforge, scrap }, btn);
      if (res?.ok) { coins(4); bubble = 'Olha só isso. Quase não explodiu.'; paint(); }
    }
  });
  root.addEventListener('input', (ev) => {
    // the proposal button shows the total as lots change
    const f = ev.target.closest('[data-order]');
    if (!f || ev.target.name !== 'lots') return;
    const c = ctx(), g = goods(c.a).find((x) => x.key === f.dataset.order), o = offer(g, c);
    f.querySelector('button[type=submit]').innerHTML = 'Propor ao Mestre · ' + coin(o.price * Math.max(1, Number(ev.target.value) || 1));
  });
  document.addEventListener('keydown', (ev) => {
    if (root.hidden) return;
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      if (receipt) { receipt = null; paint(); } else close();
    }
  }, true);

  // ---------- open / close ----------
  function open(id) {
    if (!SHOPS[id]) return;
    if (shopId !== id) { cart = {}; tab = 'tudo'; }
    shopId = id;
    receipt = null;
    expand = null;
    bubble = '';
    const lines = SHOPS[id].greet;
    greet = lines[Math.floor(Math.random() * lines.length)];
    lastFocus = document.activeElement;
    root.hidden = false;
    document.body.classList.add('shop-open');
    bell();
    paint();
    root.querySelector('.sh-x')?.focus({ preventScroll: true });
  }
  function close() {
    if (root.hidden) return;
    root.hidden = true;
    document.body.classList.remove('shop-open');
    const st = S();
    const v = st?.table?.merchant;
    if (st && !st.isGM && v) send(st.tokens.some((t) => t.id === v) ? 'merchant:close' : 'spot:leave', {});
    lastFocus?.focus?.({ preventScroll: true });
  }
  // repaint only when something the counter shows has changed
  function render() {
    const st = S();
    if (root.hidden || !st?.table) return;
    const s = st.sheets[st.me];
    const sig = JSON.stringify([st.table.stock, st.table.orders, st.table.merchant, st.table.shop, st.table.book, !!st.table.fight,
      st.campaign.phase, st.campaign.ark?.projects, s?.res, s?.items?.map((i) => [i.id, i.key, i.spent, i.slot]), s?.services, s?.wounds, s?.dmg, s?.doctorTried,
      st.tokens.filter((t) => t.resident && t.icon === 'medic').map((t) => t.id)]);
    if (sig === stamp) return;
    stamp = sig;
    paint();
  }
  return { open, close, render, isOpen: () => !root.hidden, current: () => shopId };
}
