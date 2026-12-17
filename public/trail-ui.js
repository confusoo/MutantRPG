// The campaign panel (🧭): the Zone map for everyone; for the GM also the
// Éden trail, the places' clocks and endings, and the threats against the Ark.
// Server side: trail.js. Data comes on request (trail:get) and is refreshed
// when the server says something changed (trail:changed).
const ROT = ['Oásis', 'Fraca', 'Forte', 'Foco'];
const KNOWN = ['Oculto', 'Rumor', 'Explorado'];
const STATUS = { hidden: 'Escondido', heard: 'Ouviram falar', found: 'Com o grupo' };

export function initTrail({ $, esc, send, toast, getState, socket }) {
  $('#tools').insertAdjacentHTML('beforeend', '<button id="trail-open" class="tool" title="Campanha: mapa da Zona, trilha do Éden, relógios e ameaças">🧭</button>');
  $('#mapwrap').insertAdjacentHTML('beforeend', `
    <aside id="trail" class="trail-panel" data-noi18n hidden>
      <header><h2>🧭 Campanha</h2><nav class="trail-tabs"></nav><button type="button" data-tx="close" aria-label="Fechar">✕</button></header>
      <div class="trail-body"></div>
    </aside>`);
  const panel = $('#trail'), body = panel.querySelector('.trail-body'), tabs = panel.querySelector('.trail-tabs');
  let view = null, tab = 'map', sel = null;

  const load = () => send('trail:get', {}).then((r) => { view = r?.view || null; render(); });
  socket.on('trail:changed', () => { if (!panel.hidden) load(); });
  $('#trail-open').onclick = () => { panel.hidden = !panel.hidden; if (!panel.hidden) load(); };

  function mapHtml() {
    const gm = getState().isGM;
    let cells = '';
    for (let y = 0; y < view.rows; y++) for (let x = 0; x < view.cols; x++) {
      const k = `${x},${y}`, c = view.cells[k];
      const cls = ['tz'];
      let label = '';
      if (c) {
        if (c.env === 'arca') cls.push('ark');
        if (c.known === 2) cls.push('seen'); else if (c.known === 1) cls.push('rumor'); else cls.push('hid');
        if (c.env && c.env === view.here) cls.push('here');
        if (c.centre) cls.push('centre');
        if (gm && c.rot !== undefined) cls.push('rot' + c.rot);
        label = c.env === 'arca' ? '⌂' : c.centre && !c.env ? '✚' : c.known === 1 ? '?' : c.env ? '◆' : '';
      } else cls.push('empty');
      if (sel === k) cls.push('sel');
      cells += `<button class="${cls.join(' ')}" data-cell="${k}" title="${esc(c?.name || c?.centre || '')}">${label}</button>`;
    }
    const c = sel && view.cells[sel];
    let side = '<p class="trail-hint">Toque num setor.</p>';
    if (sel) {
      const [x, y] = sel.split(',').map(Number);
      const title = c?.name || (c?.centre ? `Centro de Comando ${c.centre}` : `Setor ${String.fromCharCode(65 + x)}${y + 1}`);
      side = `<h3>${esc(title)}</h3>`;
      if (c?.centre && c?.name) side += `<p class="trail-centre">📻 Centro de Comando ${esc(c.centre)}</p>`;
      if (gm) {
        const opts = ['<option value="">— vazio —</option>', ...view.places.map((p) => `<option value="${p.env}"${c?.env === p.env ? ' selected' : ''}>${esc(p.name)}</option>`)].join('');
        side += `
          <label>Lugar <select data-f="env">${opts}</select></label>
          <label>Podridão <select data-f="rot">${ROT.map((n, i) => `<option value="${i}"${(c?.rot ?? 1) === i ? ' selected' : ''}>${i} · ${n}</option>`).join('')}</select></label>
          <label>Jogadores veem <select data-f="known">${KNOWN.map((n, i) => `<option value="${i}"${(c?.known || 0) === i ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>Nota <input data-f="note" maxlength="80" value="${esc(c?.note || '')}"></label>
          ${c?.env ? `<button class="btn on" data-tx="go" data-env="${c.env}">Levar o grupo para lá</button>` : ''}`;
      } else if (c) {
        side += `<p>${c.known === 2 ? `Explorado · Podridão ${c.rot} (${ROT[c.rot] || ''})` : c.known === 1 ? 'Só um rumor: ninguém do grupo esteve lá.' : ''}</p>${c.note ? `<p>${esc(c.note)}</p>` : ''}`;
      }
    }
    if (c?.env && c.env !== view.here && !view.onRoad) side += `<div class="trail-go"><button class="btn on" data-jq="${c.env}">🛣 Viajar${gm ? ' (com custos)' : ''}</button><div class="trail-quote" data-quote="${c.env}"></div></div>`;
    return `<div class="trail-map"><div class="tz-grid" style="grid-template-columns:repeat(${view.cols},1fr)">${cells}</div>
      <div class="tz-side">${side}</div></div>
      <p class="trail-legend">⌂ Arca · ◆ explorado · ? rumor · ✚ centro de comando${gm ? ' · cor = Podridão' : ''}</p>`;
  }

  function edenHtml() {
    const opts = (cur) => ['<option value="">—</option>', ...view.places.map((p) => `<option value="${p.env}"${cur === p.env ? ' selected' : ''}>${esc(p.name)}</option>`)].join('');
    return `<p class="trail-hint">Pelo livro, três artefatos levam ao Éden; o Diário só conta a história. Defina onde cada um está e marque quando o grupo souber ou pegar.</p>` +
      Object.entries(view.trail).map(([id, a]) => `
      <section class="trail-box st-${a.status}">
        <h3>${esc(a.name)}</h3><p>${esc(a.does)}</p>
        <label>Onde <select data-a="${id}" data-f="where">${opts(a.where)}</select></label>
        <label>Quem tem <input data-a="${id}" data-f="holder" maxlength="80" value="${esc(a.holder || '')}"></label>
        <div class="trail-row">${Object.entries(STATUS).map(([s, n]) => `<button class="btn${a.status === s ? ' on' : ''}" data-a="${id}" data-status="${s}">${n}</button>`).join('')}</div>
      </section>`).join('');
  }

  function clocksHtml() {
    const rows = Object.entries(view.clockDefs).map(([env, d]) => {
      const k = view.clocks[env], name = view.places.find((p) => p.env === env)?.name || env;
      const ends = (view.outcomes[env] || []).map((o, i) => `<button class="btn${view.applied[`${env}:${i}`] ? ' on' : ''}" data-out="${env}" data-i="${i}" ${view.applied[`${env}:${i}`] ? 'disabled' : ''}>🏁 ${esc(o.label)}</button>`).join('');
      const state = !k ? '<span class="tc-off">parado</span>' : k.done ? '<b class="tc-done">aconteceu</b>' : `<b>${k.left}</b> de ${d.days} dias${k.paused ? ' (pausado)' : ''}`;
      return `<section class="trail-box"><h3>${esc(name)}</h3><p>⏳ ${esc(d.label)}: ${state}</p>
        <div class="trail-row">${!k ? `<button class="btn" data-clk="${env}" data-op="start">Iniciar</button>` : `<button class="btn" data-clk="${env}" data-op="minus">−1 dia</button><button class="btn" data-clk="${env}" data-op="plus">+1 dia</button><button class="btn" data-clk="${env}" data-op="pause">${k.paused ? 'Retomar' : 'Pausar'}</button><button class="btn" data-clk="${env}" data-op="stop">Parar</button>`}</div>
        ${ends ? `<div class="trail-ends">${ends}</div>` : ''}</section>`;
    }).join('');
    const extra = Object.keys(view.outcomes).filter((e) => !view.clockDefs[e]).map((env) => {
      const name = view.places.find((p) => p.env === env)?.name || env;
      return `<section class="trail-box"><h3>${esc(name)}</h3><div class="trail-ends">${view.outcomes[env].map((o, i) => `<button class="btn${view.applied[`${env}:${i}`] ? ' on' : ''}" data-out="${env}" data-i="${i}" ${view.applied[`${env}:${i}`] ? 'disabled' : ''}>🏁 ${esc(o.label)}</button>`).join('')}</div></section>`;
    }).join('');
    return `<p class="trail-hint">Os relógios começam na primeira visita e andam um passo a cada novo dia. Um final aplicado muda a Arca (DEV e população) e encerra o relógio.</p>${rows}${extra}`;
  }

  function threatsHtml() {
    const t = view.threats, cur = t.list.find((x) => x.id === t.current);
    return `<section class="trail-box"><h3>☠️ Ameaça da sessão</h3>
        ${cur ? `<p><b>${esc(cur.name)}</b>: ${esc(cur.text)}</p><p class="trail-hint">Piora: ${esc(cur.worse)}</p>` : '<p>Nenhuma. O livro sugere uma por sessão.</p>'}
        <div class="trail-row"><button class="btn on" data-th="draw">Sortear</button>${cur ? '<button class="btn" data-th="worse">Piorar</button><button class="btn" data-th="clear">Encerrar</button>' : ''}</div>
        <label>Escolher <select data-th="pick"><option value="">—</option>${t.list.map((x) => `<option value="${x.id}">${esc(x.name)}${t.used.includes(x.id) ? ' ✓' : ''}</option>`).join('')}</select></label>
      </section>
      <section class="trail-box"><h3>🎲 Eventos D66</h3><p class="trail-hint">Quando faltar ideia, role na tabela do lugar. O resultado vai para o registro.</p>
        <div class="trail-row"><button class="btn" data-ev="ark">Na Arca</button><button class="btn" data-ev="zone">Na Zona</button></div><p class="trail-ev"></p></section>`;
  }

  function render() {
    if (!view) { body.innerHTML = '<p class="trail-hint">Entre numa mesa.</p>'; return; }
    const gm = getState().isGM;
    const list = gm ? [['map', 'Mapa'], ['eden', 'Éden'], ['clocks', 'Relógios'], ['threats', 'Ameaças']] : [['map', 'Mapa da Zona']];
    if (!gm) tab = 'map';
    tabs.innerHTML = list.map(([k, n]) => `<button class="btn${tab === k ? ' on' : ''}" data-tab="${k}">${n}</button>`).join('');
    body.innerHTML = tab === 'eden' ? edenHtml() : tab === 'clocks' ? clocksHtml() : tab === 'threats' ? threatsHtml() : mapHtml();
  }

  // what the trip costs, before the group leaves
  function quoteTrip(env) {
    const box = panel.querySelector(`[data-quote="${env}"]`);
    send('journey:quote', { env }).then((r) => {
      if (!box) return;
      if (r?.error) { box.innerHTML = `<p class="trail-bad">${esc(r.error)}</p>`; return; }
      const q = r.quote, gm = getState().isGM;
      const rows = [
        ...q.vehicles.map((v) => `🚗 ${esc(v.pt)} (${v.riders.map(esc).join(', ')}): ${v.fuel ? `${v.fuel} combustível` : `${v.rations} comida por pessoa`}`),
        ...q.walkers.map((w) => `🥾 ${esc(w.name)} a pé${w.grub != null ? `: ${w.grub} comida + ${w.water} água` : ''}`),
      ];
      const mine = !gm && q.own && (q.own.grub || q.own.water) ? `<p><b>Seu custo:</b> ${q.own.grub} comida + ${q.own.water} água</p>` : '';
      box.innerHTML = `${mine}<p><b>${q.legs} trecho${q.legs > 1 ? 's' : ''}</b> até ${esc(q.toName)}. A pé custa 10 vezes mais.</p><ul>${rows.map((x) => `<li>${x}</li>`).join('')}</ul>
        ${q.problems.map((x) => `<p class="trail-bad">⚠ ${esc(x)}</p>`).join('')}
        <div class="trail-row">${q.ok ? (gm ? `<button class="btn on" data-jgo="${env}" data-rev="${esc(q.rev)}">Partir</button>` : `<button class="btn on" data-jpropose="${env}">Solicitar viagem</button>`) : ''}${gm && !q.ok && !q.invalid?.length ? `<button class="btn" data-jgo="${env}" data-free="1" data-rev="${esc(q.rev)}">Partir assim mesmo (sem cobrar)</button>` : ''}</div>`;
    });
  }

  // a key per departure click-through: a double click or a second GM tab cannot pay twice
  const keys = {};
  const tripKey = (env) => (keys[env] ||= `${env}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`);

  // requests waiting for the GM (and the requester's own, with a withdraw button)
  const card = document.createElement('div');
  card.id = 'trip-card';
  card.hidden = true;
  $('#mapwrap').appendChild(card);
  card.addEventListener('click', (e) => {
    const d = e.target.closest('button')?.dataset;
    if (d?.tapprove) act('journey:go', { id: d.tapprove, rev: d.rev }).then((r) => { if (r?.error) pollTrips(true); });
    else if (d?.treject) act('journey:reject', { id: d.treject });
    else if (d?.twithdraw) act('journey:withdraw', { id: d.twithdraw });
  });
  let tripSig = '', tripBusy = false;
  function pollTrips(force) {
    const st = getState(), list = st.campaign?.journeyProposals || [];
    const sig = list.map((x) => x.id).join();
    if (!list.length) { card.hidden = true; tripSig = ''; return; }
    if (!force && sig === tripSig && Date.now() - (pollTrips.at || 0) < 4000) return;
    if (tripBusy) return;
    tripBusy = true; tripSig = sig; pollTrips.at = Date.now();
    send('journey:pending', {}).then((r) => {
      tripBusy = false;
      const rows = (r?.proposals || []).filter((x) => st.isGM || x.mine);
      card.hidden = !rows.length;
      card.innerHTML = rows.map((x) => {
        const q = x.quote, gm = getState().isGM;
        const costs = q ? [...q.vehicles.map((v) => `🚗 ${esc(v.pt)}: ${v.fuel ? v.fuel + ' combustível' : v.rations + ' comida/pessoa'}`), ...q.walkers.map((w) => `🥾 ${esc(w.name)}${w.grub != null ? ` ${w.grub}🍖 ${w.water}💧` : ''}`)] : [];
        const party = (x.party || []).map((m) => `${esc(m.name)}${m.online ? '' : ' (offline)'}`).join(', ');
        return `<div class="trip-row"><b>🛣 ${esc(x.byName)}${x.byOnline === false ? ' (offline)' : ''} pede viagem para ${esc(x.toName)}</b>
          ${q ? `<small>${q.legs} trecho(s)${party ? ' · ' + party : ''}</small><ul>${costs.map((c) => `<li>${c}</li>`).join('')}</ul>${q.problems.map((m) => `<p class="trail-bad">⚠ ${esc(m)}</p>`).join('')}` : `<p class="trail-bad">${esc(x.error || '')}</p>`}
          ${x.changed && x.diff?.length ? `<p class="trail-bad">Mudou desde o pedido: ${x.diff.map(esc).join(' · ')}</p>` : ''}
          <div class="trail-row">${gm ? `<button class="btn on" data-tapprove="${x.id}" data-rev="${esc(q?.rev || '')}"${q?.ok ? '' : ' disabled'}>Aprovar</button><button class="btn" data-treject="${x.id}">Recusar</button>` : `<button class="btn" data-twithdraw="${x.id}">Retirar pedido</button>`}</div></div>`;
      }).join('');
    }).catch(() => { tripBusy = false; });
  }

  // on the road: how far, and who can cut the trip short
  const bar = document.createElement('div');
  bar.id = 'road-bar';
  bar.hidden = true;
  $('#mapwrap').appendChild(bar);
  bar.addEventListener('click', (e) => {
    const k = e.target.closest('button')?.dataset.road;
    if (k) send(k === 'arrive' ? 'journey:arrive' : 'journey:cancel', {}).then((r) => r?.error && toast(r.error));
  });
  function roadBar() {
    const st = getState(), j = st.sector?.journey;
    bar.hidden = !j;
    if (!j) return;
    const left = Math.max(0, j.cols - 3 - Math.min(...st.tokens.filter((t) => t.owner || t.veh?.driver).map((t) => t.x).concat([j.cols])));
    bar.innerHTML = `🛣 Estrada para <b>${esc(j.toName)}</b> · faltam ~${left} casas${st.isGM ? ' <button data-road="arrive">Chegar</button> <button data-road="cancel">Voltar</button>' : ''}`;
  }
  const act = (ev, data) => send(ev, data).then((r) => { if (r?.error) toast(r.error); return r; });
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.tx === 'close') panel.hidden = true;
    else if (d.tab) { tab = d.tab; render(); }
    else if (d.cell) { sel = sel === d.cell ? null : d.cell; render(); }
    else if (d.tx === 'go') act('atlas:open', { env: d.env, open: true }).then((r) => r?.ok && toast('O grupo chegou.'));
    else if (d.jq) quoteTrip(d.jq);
    else if (d.jgo) act('journey:go', { env: d.jgo, free: d.free === '1', rev: d.rev, tripKey: tripKey(d.jgo) }).then((r) => { if (r?.error) { if (r.changed) quoteTrip(d.jgo); } else panel.hidden = true; });

    else if (d.jpropose) act('journey:propose', { env: d.jpropose }).then((r) => { if (r?.error) toast(r.error); else { toast('Viagem solicitada ao Mestre.'); panel.hidden = true; } });
    else if (d.status) act('trail:artifact', { id: d.a, status: d.status });
    else if (d.clk) {
      const k = view.clocks[d.clk];
      if (d.op === 'minus' || d.op === 'plus') act('trail:clock', { env: d.clk, left: k.left + (d.op === 'plus' ? 1 : -1) });
      else act('trail:clock', { env: d.clk, op: d.op });
    } else if (d.out) { if (confirm(`Aplicar este final? ${b.textContent}`)) act('trail:outcome', { env: d.out, i: Number(d.i) }); }
    else if (d.th) act('trail:threat', { op: d.th === 'draw' ? 'draw' : d.th });
    else if (d.ev) act('trail:event', { where: d.ev }).then((r) => { if (r?.name) panel.querySelector('.trail-ev').textContent = `D66 = ${r.n} · ${r.name}: ${r.prompt}`; });
  });
  panel.addEventListener('change', (e) => {
    const el = e.target, d = el.dataset;
    if (d.th === 'pick' && el.value) act('trail:threat', { id: el.value });
    else if (d.a) act('trail:artifact', { id: d.a, [d.f]: el.value });
    else if (d.f && sel) {
      const [x, y] = sel.split(',').map(Number);
      act('trail:cell', { x, y, [d.f]: d.f === 'rot' || d.f === 'known' ? Number(el.value) : el.value });
    }
  });
  return { update: () => { roadBar(); pollTrips(); if (!panel.hidden && view && getState().isGM !== (view.trail !== undefined)) load(); } };
}
