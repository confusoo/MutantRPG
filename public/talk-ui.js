// Talking to NPCs on the map. A speech bubble floats over the NPC's head, in the
// style of the old pixel-art chat hotels, with the replies you can pick right
// under it. Players start a talk by tapping an NPC their token stands next to;
// the GM taps an NPC to write its dialogue. The server keeps the script and
// moves the items; this file only draws and sends taps.
import { t, addPT, onLang, getLang } from './i18n.js';
import { saurianVoice } from './saurian-fx.js';
import { sfx } from './sfx.js';

// a sound as a talk opens: the Saurians' own voices, and a few of the Compêndio people
const VOICES = { eggdrone: 'beeps', silveroracle: 'hum', gardener: 'heartbeat', rootthrall: 'heartbeat', seedmother: 'heartbeat', happyson: 'bark', cocoon: 'heartbeat', ovos: 'creak' };
const voice = (icon) => (VOICES[icon] ? sfx(VOICES[icon]) : saurianVoice(icon));
import { GEAR, ARTIFACTS, SCRAP } from '/shared/items.js';

addPT({
  'Walk up next to {npc} to talk.': 'Chegue do lado de {npc} para conversar.',
  'Nobody to talk to there.': 'Não há ninguém para conversar aí.',
  'No time to talk in a fight.': 'Em combate não dá para conversar.',
  'Put your token on the map first.': 'Coloque seu token no mapa primeiro.',
  '{npc} has nothing to say.': '{npc} não tem nada a dizer.',
  'The talk is over.': 'A conversa acabou.', 'You walked away.': 'Você se afastou.',
  'Pick one of the answers.': 'Escolha uma das respostas.', 'Already done.': 'Isso já foi feito.',
  'You have no {item}.': 'Você não tem {item}.', 'Only NPC tokens talk.': 'Só tokens de NPC conversam.',
  'The GM edits NPCs: tap one to open its dialogue.': 'O Mestre edita NPCs: toque em um para abrir o diálogo.',
  '🗣 {name} traded {a} for {b} with {npc}.': '🗣 {name} trocou {a} por {b} com {npc}.',
  '🗣 {npc} gave {b} to {name}.': '🗣 {npc} deu {b} para {name}.',
  '🗣 {name} gave {a} to {npc}.': '🗣 {name} entregou {a} para {npc}.',
  'Dialogue: {npc}': 'Diálogo: {npc}', Dialogue: 'Diálogo', 'Line {n}': 'Fala {n}',
  'What the NPC says': 'O que o NPC diz', 'Player answer': 'Resposta do jogador',
  'Conflict': 'Conflito', 'Vanish': 'Sumir', 'Run away': 'Correr',
  'Then': 'Depois', 'End the talk': 'Encerra a conversa', 'Go to line {n}': 'Vai para a fala {n}',
  'Gives the player': 'Dá ao jogador', 'Asks the player for': 'Pede ao jogador', Nothing: 'Nada',
  'Once per player': 'Uma vez por jogador', '+ Answer': '+ Resposta', '+ Line': '+ Fala',
  'Remove line': 'Remover fala', 'Give gifts again': 'Liberar presentes de novo', 'Delete dialogue': 'Apagar diálogo',
  'Table panel': 'Painel da mesa', 'Delete this dialogue?': 'Apagar este diálogo?', 'Dialogue saved.': 'Diálogo salvo.',
  'Gifts can be given again.': 'Os presentes podem ser dados de novo.',
  'The first line opens the talk. An answer can give an item, ask for one, or both (a trade).':
    'A primeira fala abre a conversa. Uma resposta pode dar um item, pedir um, ou os dois (uma troca).',
  'you get {item}': 'você recebe {item}', 'you give {item}': 'você entrega {item}', 'already done': 'já feito',
  'Tap to talk': 'Toque para falar', 'talking with {name}': 'falando com {name}', Close: 'Fechar',
  Scrap: 'Sucata', Artifacts: 'Artefatos', Gear: 'Equip.',
});

const nm = (x) => (getLang() === 'pt' ? x.pt || x.name : x.name);
const STARTER = () => ({ lines: [{ id: 'l1', text: '', options: [{ id: 'o1', label: '', next: null, give: null, take: null, once: false }] }] });
const isNpc = (tk) => tk && !tk.veh && !tk.owner && !tk.handler;
const gap = (a, b) => Math.max(
  Math.max(0, a.x - (b.x + b.size - 1), b.x - (a.x + a.size - 1)),
  Math.max(0, a.y - (b.y + b.size - 1), b.y - (a.y + a.size - 1)),
);

export function initTalk({ $, esc, send, toast, getState, mapView }) {
  const wrap = $('#mapwrap');
  const layer = document.createElement('div');
  layer.className = 'talk-layer';
  wrap.appendChild(layer);
  let reply = null; // { token, text, until }: what I just said, shown over my head for a moment
  let raf = 0;
  let sig = '';

  // ---------- bubbles ----------
  function bubbles() {
    const S = getState();
    if (!S) return [];
    const out = [];
    const tok = (id) => S.tokens.find((x) => x.id === id);
    const mine = S.talk?.mine;
    // the line goes over the NPC's head, the replies under its feet
    if (mine && tok(mine.npc)) out.push({ kind: 'mine', tok: tok(mine.npc), talk: mine }, { kind: 'opts', tok: tok(mine.npc), talk: mine });
    for (const id of S.talk?.busy || []) if (tok(id) && id !== mine?.npc) out.push({ kind: 'busy', tok: tok(id) });
    const byNpc = new Map();
    for (const a of S.talk?.all || []) if (tok(a.npc)) (byNpc.get(a.npc) || byNpc.set(a.npc, []).get(a.npc)).push(a);
    for (const [id, list] of byNpc) out.push({ kind: 'gm', tok: tok(id), list });
    if (reply && reply.until > Date.now() && tok(reply.token)) out.push({ kind: 'reply', tok: tok(reply.token), text: reply.text });
    // a hint over NPCs I stand next to and could talk to
    if (!S.isGM && !mine && !S.bj) {
      const me = S.tokens.filter((x) => x.owner === S.me);
      for (const n of S.tokens)
        if (isNpc(n) && (n.talks || n.icon === 'dealer') && !S.talk?.busy.includes(n.id) && me.some((m) => gap(m, n) <= 1))
          out.push({ kind: 'hint', tok: n });
    }
    return out;
  }

  function html(b) {
    if (b.kind === 'hint') return `<div class="tk-hint">💬 ${t('Tap to talk')}</div>`;
    if (b.kind === 'busy') return `<div class="tk-bubble tk-small"><span class="tk-dots"><i></i><i></i><i></i></span></div>`;
    if (b.kind === 'reply') return `<div class="tk-bubble tk-me">${esc(b.text)}</div>`;
    if (b.kind === 'gm')
      return `<div class="tk-bubble tk-gm">${b.list.map((a) => `<div><b>${esc(b.tok.label)}</b> <small>${esc(t('talking with {name}', { name: a.player }))}</small><br>${esc(a.text)}</div>`).join('')}</div>`;
    const m = b.talk;
    if (b.kind === 'mine')
      return `<div class="tk-bubble tk-npc"><button class="tk-x" data-talk-close title="${esc(t('Close'))}">✕</button><b class="tk-name">${esc(m.name)}:</b> ${esc(m.text)}
      ${m.note ? `<div class="tk-note">${esc(t(m.note, m.noteArgs || {}))}</div>` : ''}</div>`;
    return `<div class="tk-opts">${m.options.map((o) => {
      const bits = [o.take && `↔ ${t('you give {item}', { item: o.take })}`, o.give && `🎁 ${t('you get {item}', { item: o.give })}`, o.used && t('already done')].filter(Boolean);
      return `<button class="tk-opt" data-opt="${esc(o.id)}" data-used="${o.used ? 1 : 0}" ${o.used ? 'disabled' : ''}>${esc(o.label)}${bits.length ? `<small>${esc(bits.join(' · '))}</small>` : ''}</button>`;
    }).join('')}</div>`;
  }

  function render() {
    const list = bubbles();
    const key = JSON.stringify(list.map((b) => [b.kind, b.tok.id, b.talk || b.list || b.text || '']) ) + getLang();
    if (key !== sig) {
      sig = key;
      layer.innerHTML = list.map((b, i) => `<div class="tk-at tk-k-${b.kind}" data-i="${i}" data-tok="${b.tok.id}">${html(b)}</div>`).join('');
    }
    if (list.length && !raf) raf = requestAnimationFrame(place);
  }

  // follow the tokens as the camera moves or they walk
  function place() {
    raf = 0;
    const S = getState();
    const els = layer.children;
    if (!S || !els.length) return;
    const z = mapView.cam.z, g = mapView.g, W = wrap.clientWidth;
    for (const el of els) {
      const tk = S.tokens.find((x) => x.id === el.dataset.tok);
      if (!tk) continue;
      const p = mapView.glidePos(tk.id) || tk;
      const opts = el.classList.contains("tk-k-opts");
      const {x:cx,y:cy}=mapView.project(p.x+tk.size/2,p.y+(mapView.world ? tk.size/2 : opts ? tk.size : 0));
      const top=cy+(mapView.world ? tk.size*g*z*(opts ? .5 : -.83) : 0);
      const w = el.offsetWidth;
      const left = Math.max(4, Math.min(W - w - 4, cx - w / 2));
      const y = opts ? top + 8 : top - el.offsetHeight - 10;
      el.style.transform = `translate(${Math.round(left)}px, ${Math.round(y)}px)`;
      el.style.setProperty('--tail', `${Math.round(Math.max(12, Math.min(w - 12, cx - left)))}px`);
    }
    if (reply && reply.until <= Date.now()) { reply = null; render(); }
    raf = requestAnimationFrame(place);
  }

  layer.addEventListener('pointerdown', (e) => e.stopPropagation());
  layer.addEventListener('click', async (e) => {
    if (e.target.closest('[data-talk-close]')) return send('talk:close', {});
    const b = e.target.closest('[data-opt]');
    if (!b || b.disabled) return;
    const S = getState();
    const o = S.talk?.mine?.options.find((x) => x.id === b.dataset.opt);
    layer.querySelectorAll('.tk-opt').forEach((x) => (x.disabled = true));
    const res = await send('talk:choose', { option: b.dataset.opt });
    const me = S.tokens.find((x) => x.owner === S.me);
    if (!res?.error && o && me) { reply = { token: me.id, text: o.label, until: Date.now() + 3500 }; render(); }
    else layer.querySelectorAll('.tk-opt').forEach((x) => (x.disabled = x.dataset.used === '1'));
  });

  // ---------- taps on the map ----------
  // returns true when the tap was a talk (or the GM's editor)
  function tap(tk, fallback) {
    const S = getState();
    if (!isNpc(tk)) return false;
    if (S.isGM) {
      if (tk.icon === 'dealer' || (S.table?.book && S.table?.fight)) return false;
      edit(tk.id, fallback);
      return true;
    }
    if (tk.icon === 'dealer' || tk.talks) {
      send('talk:open', { id: tk.id });
      voice(tk.icon);
      return true;
    }
    return false;
  }

  // ---------- the GM's dialogue editor ----------
  const ed = document.createElement('div');
  ed.className = 'talk-ed hidden';
  document.body.appendChild(ed);
  let model = null, editing = null, panel = null;
  const options = (cur) => {
    const group = (label, src, list) => `<optgroup label="${esc(t(label))}">${list
      .map((x) => `<option value="${src}:${esc(x.key)}" ${cur === `${src}:${x.key}` ? 'selected' : ''}>${esc(nm(x))}</option>`).join('')}</optgroup>`;
    return `<option value="">${t('Nothing')}</option>${group('Scrap', 'scrap', SCRAP)}${group('Gear', 'gear', GEAR)}${group('Artifacts', 'artifact', ARTIFACTS)}`;
  };
  const ref = (r) => (r ? `${r.src}:${r.key}` : '');

  function paint() {
    const tk = getState().tokens.find((x) => x.id === editing);
    if (!tk) return close();
    const lines = model.lines;
    ed.innerHTML = `<form class="talk-ed-box">
      <h3>💬 ${esc(t('Dialogue: {npc}', { npc: tk.label }))}</h3>
      <p class="muted">${t('The first line opens the talk. An answer can give an item, ask for one, or both (a trade).')}</p>
      <div class="talk-ed-lines">${lines.map((l, i) => `
        <fieldset class="talk-ed-line" data-line="${i}">
          <legend>${t('Line {n}', { n: i + 1 })}${lines.length > 1 ? ` <button type="button" class="btn tiny" data-act="del-line">${t('Remove line')}</button>` : ''}</legend>
          <textarea data-f="text" rows="2" maxlength="280" placeholder="${esc(t('What the NPC says'))}">${esc(l.text)}</textarea>
          ${l.options.map((o, j) => `
            <div class="talk-ed-opt" data-opt="${j}">
              <div class="talk-ed-row"><input data-f="label" maxlength="80" placeholder="${esc(t('Player answer'))}" value="${esc(o.label)}">
                <button type="button" class="btn tiny" data-act="del-opt" title="✕">✕</button></div>
              <div class="talk-ed-grid">
                <label>${t('Then')}<select data-f="next"><option value="">${t('End the talk')}</option>${[['fight','Conflict'], ['vanish','Vanish'], ['run','Run away']].map(([key, label]) => `<option value="@${key}" ${o.action === key ? 'selected' : ''}>${t(label)}</option>`).join('')}${lines.map((x, k) => `<option value="${esc(x.id)}" ${o.next === x.id ? 'selected' : ''}>${t('Go to line {n}', { n: k + 1 })}</option>`).join('')}</select></label>
                <label>${t('Gives the player')}<select data-f="give">${options(ref(o.give))}</select></label>
                <label>${t('Asks the player for')}<select data-f="take">${options(ref(o.take))}</select></label>
                <label class="talk-ed-check"><input type="checkbox" data-f="once" ${o.once ? 'checked' : ''}> ${t('Once per player')}</label>
              </div>
            </div>`).join('')}
          ${l.options.length < 6 ? `<button type="button" class="btn tiny" data-act="add-opt">${t('+ Answer')}</button>` : ''}
        </fieldset>`).join('')}</div>
      ${lines.length < 24 ? `<button type="button" class="btn" data-act="add-line">${t('+ Line')}</button>` : ''}
      <div class="talk-ed-foot">
        <button type="button" class="btn" data-act="reset">${t('Give gifts again')}</button>
        <button type="button" class="btn" data-act="clear">${t('Delete dialogue')}</button>
        ${panel ? `<button type="button" class="btn" data-act="panel">${t('Table panel')}</button>` : ''}
        <span style="flex:1"></span>
        <button type="button" class="btn" data-act="cancel">${t('Cancel')}</button>
        <button class="btn primary">${t('Save')}</button>
      </div></form>`;
  }

  const newId = (p, list) => { let n = list.length + 1; while (list.some((x) => x.id === p + n)) n++; return p + n; };
  ed.addEventListener('input', (e) => {
    const f = e.target.dataset.f;
    const li = e.target.closest('[data-line]'), oi = e.target.closest('[data-opt]');
    if (!f || !li) return;
    const line = model.lines[li.dataset.line];
    if (f === 'text') return (line.text = e.target.value);
    const o = line.options[oi.dataset.opt];
    if (f === 'label') o.label = e.target.value;
    if (f === 'next') {
      const value = e.target.value;
      o.action = value.startsWith('@') ? value.slice(1) : null;
      o.next = o.action ? null : value || null;
    }
    if (f === 'once') o.once = e.target.checked;
    if (f === 'give' || f === 'take') {
      const [src, key] = e.target.value.split(':');
      o[f] = e.target.value ? { src, key } : null;
      // a free gift starts as once per player; a trade as repeatable
      o.once = !!o.give && !o.take;
      paint();
    }
  });
  ed.addEventListener('click', async (e) => {
    if (e.target === ed) return close();
    const act = e.target.dataset.act;
    if (!act) return;
    const li = e.target.closest('[data-line]'), oi = e.target.closest('[data-opt]');
    const line = li && model.lines[li.dataset.line];
    if (act === 'add-line') { model.lines.push({ id: newId('l', model.lines), text: '', options: [] }); paint(); ed.querySelector('.talk-ed-line:last-child textarea')?.focus(); }
    if (act === 'del-line') {
      model.lines.splice(li.dataset.line, 1);
      for (const l of model.lines) for (const o of l.options) if (o.next === line.id) o.next = null;
      paint();
    }
    if (act === 'add-opt') { line.options.push({ id: newId('o', model.lines.flatMap((l) => l.options)), label: '', next: null, give: null, take: null, once: false }); paint(); }
    if (act === 'del-opt') { line.options.splice(oi.dataset.opt, 1); paint(); }
    if (act === 'cancel') close();
    if (act === 'panel') { const p = panel, tk = getState().tokens.find((x) => x.id === editing); close(); p?.(tk); }
    if (act === 'reset' && !(await send('talk:set', { id: editing, reset: true }))?.error) toast('Gifts can be given again.');
    if (act === 'clear' && confirm(t('Delete this dialogue?'))) {
      if (!(await send('talk:set', { id: editing, talk: null }))?.error) { toast('Dialogue saved.'); close(); }
    }
  });
  ed.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await send('talk:set', { id: editing, talk: model });
    if (!res?.error) { toast('Dialogue saved.'); close(); }
  });
  function edit(id, fallback) {
    const tk = getState().tokens.find((x) => x.id === id);
    if (!tk) return;
    editing = id;
    panel = getState().table?.book ? fallback : null;
    model = structuredClone(tk.talk || STARTER());
    paint();
    ed.classList.remove('hidden');
  }
  function close() { ed.classList.add('hidden'); editing = null; }

  onLang(() => { sig = ''; render(); if (editing) paint(); });
  return { update: render, tap, edit };
}
