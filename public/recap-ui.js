// 🏠 The return to the Ark: a ledger the table reads together, then decides.
// Server side: recap.js. Opens by itself when the group gets home (recap:new);
// the button reopens the last few returns. Reading never changes anything.
import { drawReturn } from './recap-art.js';
const A = '/art/retorno/';
const ic = (n) => `<img class="rc-ic" src="${A}icones/${n}.png" alt="">`;
const RES = { grub: [ic('racao'), 'Comida'], water: [ic('cantil'), 'Água'], bullets: [ic('municao'), 'Balas'], booze: ['🍺', 'Birita'] };
const STAMP = { project: 'aprovado', storage: 'guardado', debt: 'quitado' };
const XPQ = ['Participou?', 'Trabalhou em um projeto?', 'Explorou um setor novo?', 'Arriscou algo pelo parceiro?', 'Protegeu um PNJ com algum sacrifício?', 'Arriscou algo contra um rival?', 'Sacrificou algo pelo seu sonho?'];

export function initRecap({ $, esc, send, toast, getState, socket }) {
  $('#tools').insertAdjacentHTML('beforeend', '<button id="recap-open" class="tool" title="Retorno à Arca: o que a viagem trouxe e custou">🏠</button>');
  $('#mapwrap').insertAdjacentHTML('beforeend', '<aside id="recap" class="recap-panel" data-noi18n hidden></aside>');
  const panel = $('#recap'), btn = $('#recap-open');
  panel.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) { panel.hidden = true; stop?.(); }
  });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let list = [], idx = 0, stop = null, drafts = {}, shown = null;

  const load = (open) => send('recap:get', {}).then((r) => {
    list = r?.recaps || [];
    if (open) idx = 0;
    if (!panel.hidden) render();
    btn.classList.toggle('pulse', !!open && panel.hidden && list.length > 0);
  });
  socket.on('recap:changed', () => load(false));
  socket.on('recap:new', () => { load(true).then(() => { if (list.length) { panel.hidden = false; render(); btn.classList.remove('pulse'); } }); });
  btn.onclick = () => { panel.hidden = !panel.hidden; btn.classList.remove('pulse'); if (!panel.hidden) load(true); else stop?.(); };

  const chips = (o) => Object.entries(o || {}).map(([k, v]) => `<span class="rc-chip">${RES[k]?.[0] || ''} <b>${v}</b> ${RES[k]?.[1] || k}</span>`).join('') || '<span class="rc-dim">Nada gasto.</span>';
  const act = (ev, data, ok) => send(ev, data).then((r) => { if (r?.error) toast(r.error); else if (ok) toast(ok); });

  function itemHtml(r, it, gm) {
    const d = it.decision;
    if (d) return `<div class="rc-item done"><b>${ic('artefato')}${esc(it.name)}</b> <span class="rc-dim">(${esc(it.holder)})</span><p>${esc(d.label)}</p><img class="rc-stamp" src="${A}selos/${STAMP[d.kind] || 'aprovado'}.png" alt="${STAMP[d.kind] || 'aprovado'}"></div>`;
    if (!gm) return `<div class="rc-item"><b>${ic('artefato')}${esc(it.name)}</b><p class="rc-dim">Aguardando a assembleia decidir.</p></div>`;
    const opts = r.projects.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
    return `<div class="rc-item" data-item="${esc(it.id)}"><b>${ic('artefato')}${esc(it.name)}</b> <span class="rc-dim">(${esc(it.holder)})</span>
      <div class="rc-row"><button class="btn" data-d="storage">📦 Depósito</button></div>
      <div class="rc-row"><select data-f="project">${opts || '<option value="">Sem projeto em andamento</option>'}</select><button class="btn" data-d="project" ${opts ? '' : 'disabled'}>🛠 Reservar ao projeto</button></div>
      <div class="rc-row"><input data-f="creditor" maxlength="60" placeholder="Credor"><button class="btn" data-d="debt">🤝 Pagar dívida</button></div></div>`;
  }

  function journalHtml(r, gm, me) {
    const mine = r.journal[me];
    let h = '';
    for (const [pid, j] of Object.entries(r.journal)) {
      if (!gm && pid !== me) continue;
      const name = r.who[pid] || '';
      h += `<div><p class="rc-q">${gm ? `<b>${esc(name)}</b> · ` : ''}${esc(j.q)}</p>`;
      if (j.a !== null) h += `<p class="rc-a">${esc(j.a)}</p>`;
      else if (pid === me) h += `<textarea data-ans maxlength="280" placeholder="Uma ou duas frases.">${esc(drafts[r.id] || '')}</textarea><button class="btn" data-save>📓 Escrever no diário</button>`;
      else h += '<p class="rc-dim">Ainda não respondeu.</p>';
      if (gm) {
        const hints = r.hints[pid] || [];
        h += r.xp[pid] !== undefined ? `<p class="rc-good">✔ ${r.xp[pid]} XP entregue</p>` : `<div class="rc-xp" data-xp="${pid}"><span class="rc-dim">Sugestão: ${hints.map((q) => esc(q)).join(' · ')}</span><select>${XPQ.map((_, n) => `<option value="${n}"${n === hints.length ? ' selected' : ''}>${n} XP</option>`).join('')}</select><button class="btn" data-award>Dar XP</button></div>`;
      }
      h += '</div>';
    }
    return h || (mine ? '' : '<p class="rc-dim">Sem pergunta para você neste retorno.</p>');
  }

  function render() {
    stop?.(); stop = null;
    const S = getState(), gm = S.isGM, me = S.me;
    if (!list.length) { panel.innerHTML = `<div class="rc-banner"><canvas></canvas><h2>${ic('arca')}<span>Retorno<small>Nenhuma viagem terminou ainda.</small></span></h2><button class="rc-x" data-close>✕</button></div>`; stop = drawReturn(panel.querySelector('canvas'), { walkers: 3, reduce }); return; }
    const r = list[Math.min(idx, list.length - 1)];
    const walkers = Object.keys(r.who).length;
    const place = r.places.map((p) => p.name).join(', ') || 'a estrada';
    const nav = list.length > 1 ? `<div class="rc-nav">${list.map((x, i) => `<button class="${i === idx ? 'on' : ''}" data-n="${i}">#${x.n}</button>`).join('')}</div>` : '';
    let i = 0;
    const fresh = shown !== r.id;
    shown = r.id;
    const card = (cls, title, inner) => `<section class="rc-card ${cls}${fresh ? '' : ' still'}" style="--i:${i++}"><h3>${title}</h3>${inner}</section>`;
    const injuries = r.injuries.map((x) => `<li><b>${esc(x.name)}</b> ${[...x.wounds.map((w) => `🩹 ${esc(w)}`), x.rot ? `☣ +${x.rot} Podridão` : '', !x.wounds.length && !x.rot && x.hurt ? 'machucou-se' : ''].filter(Boolean).join(' · ')}</li>`).join('');
    const danger = [r.danger.threat ? `<li>☠️ <b>${esc(r.danger.threat.name)}</b> ${esc(r.danger.threat.text)}</li>` : '', ...r.danger.clocks.map((c) => `<li>⏳ ${esc(c.name)}: ${esc(c.label)} <span class="rc-dim">(${c.left} dias)</span></li>`)].join('');
    const body = [
      card('', ic('artefato') + ' Descobertas', r.discoveries.length ? `<ul>${r.discoveries.map((d) => `<li>${esc(d.text)}</li>`).join('')}</ul>` : '<p class="rc-dim">Nada de novo no mapa.</p>'),
      card('', ic('racao') + ' O que a viagem gastou', `<div class="rc-chips">${chips(r.spent)}</div>${r.mine && (Object.keys(r.mine.spent).length) ? `<p class="rc-dim">Você: ${Object.entries(r.mine.spent).map(([k, v]) => `${RES[k]?.[0] || k}${v}`).join(' ')}</p>` : ''}`),
      card('', ic('curativo') + ' Feridas', injuries ? `<ul>${injuries}</ul>` : '<p class="rc-good">Todos voltaram inteiros.</p>'),
      card('', ic('promessa') + ' Promessas', `${r.promises.length ? `<ul>${r.promises.map((p) => `<li>“${esc(p.text)}” <span class="rc-dim">— ${esc(p.by)}</span></li>`).join('')}</ul>` : '<p class="rc-dim">Ninguém prometeu nada.</p>'}<div class="rc-row" style="display:flex;gap:6px;margin-top:4px"><input data-promise maxlength="100" placeholder="Registrar promessa"><button class="btn" data-addp>＋</button></div>`),
      card('', ic('perigo') + ' Perigo em aberto', danger ? `<ul>${danger}</ul>` : '<p class="rc-dim">Nada ameaça a Arca agora.</p>'),
      r.items.length ? card('wide', '🗳 Assembleia: o que fazer com o que veio', r.items.map((it) => itemHtml(r, it, gm)).join('') + (gm ? '<p class="rc-dim">Só move o objeto. Qualquer bônus continua pelas regras de projeto e de artefato.</p>' : '')) : '',
      card('wide', ic('diario') + ' Diário', journalHtml(r, gm, me)),
      r.revealed ? card('wide', '👁 No portão da Arca', `<p>${esc(r.revealed)}</p>`) : '',
      gm ? card('wide private', '🔒 Só o Mestre', `${r.gm.hidden.length ? `<p>Ainda não descoberto:</p><ul>${r.gm.hidden.map((c) => `<li>${c.done ? '💥' : '⏳'} ${esc(c.name)}: ${esc(c.label)} ${c.done ? '(já aconteceu)' : `(${c.left} dias)`}</li>`).join('')}</ul>` : ''}${r.gm.worse ? `<p class="rc-bad">Se piorar: ${esc(r.gm.worse)}</p>` : ''}
        <label class="rc-dim">Notas</label><textarea data-note maxlength="400">${esc(r.gm.note)}</textarea>
        <label class="rc-dim">Consequência física da próxima sessão</label><input data-cons maxlength="160" value="${esc(r.gm.consequence)}" ${r.gm.revealed ? 'disabled' : ''} style="width:100%">
        <div class="rc-row" style="display:flex;gap:6px;margin-top:6px"><button class="btn" data-savegm>Salvar</button><button class="btn" data-reveal ${r.gm.revealed ? 'disabled' : ''}>${r.gm.revealed ? '✔ Mostrada' : '👁 Mostrar no portão'}</button></div>`) : '',
    ].join('');
    panel.innerHTML = `<div class="rc-banner"><canvas></canvas>${nav}<h2>${ic('arca')}<span>Retorno #${r.n}<small>${esc(place)} · dia ${r.dayFrom}${r.dayTo !== r.dayFrom ? '–' + r.dayTo : ''} · sessão ${r.session}</small></span></h2><button class="rc-x" data-close aria-label="Fechar">✕</button></div><div class="rc-body">${body}</div>`;
    stop = drawReturn(panel.querySelector('canvas'), { walkers, reduce });
    wire(r);
  }

  function wire(r) {
    const q = (s) => panel.querySelector(s);
    panel.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { idx = +b.dataset.n; render(); }));
    const ta = q('[data-ans]');
    if (ta) ta.oninput = () => (drafts[r.id] = ta.value);
    const save = q('[data-save]');
    if (save) save.onclick = () => act('recap:answer', { id: r.id, text: ta.value }, 'Anotado no diário.').then(() => delete drafts[r.id]);
    q('[data-addp]').onclick = () => { const i = q('[data-promise]'); act('recap:promise', { id: r.id, text: i.value }); i.value = ''; };
    panel.querySelectorAll('[data-item] [data-d]').forEach((b) => (b.onclick = () => {
      const box = b.closest('[data-item]'), kind = b.dataset.d;
      if (kind === 'debt' && !box.querySelector('[data-f=creditor]').value.trim()) return toast('Diga a quem se deve.');
      act('recap:decide', { id: r.id, item: box.dataset.item, kind, approved: true, project: box.querySelector('[data-f=project]')?.value, creditor: box.querySelector('[data-f=creditor]')?.value }, 'Assembleia decidiu.');
    }));
    panel.querySelectorAll('[data-xp]').forEach((row) => (row.querySelector('[data-award]').onclick = () => act('recap:xp', { id: r.id, who: row.dataset.xp, n: +row.querySelector('select').value }, 'XP entregue.')));
    const sg = q('[data-savegm]');
    if (sg) {
      sg.onclick = () => act('recap:note', { id: r.id, note: q('[data-note]').value, consequence: q('[data-cons]').value }, 'Salvo.');
      q('[data-reveal]').onclick = () => act('recap:note', { id: r.id, consequence: q('[data-cons]').value }).then(() => act('recap:reveal', { id: r.id }, 'Mostrada no portão.'));
    }
  }
  load(false);
}
