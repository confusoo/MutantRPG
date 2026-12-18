// The GM's "Cena" panel (enemies, effects, map events, weather) and what the
// players see of it: their own effects, the voices, the weather and quakes.
import { FOES, FOE_KINDS, EFFECTS, EVENTS, WEATHER, FOE_FIELDS, foeRow, DEFAULT_VOICES } from './scene-data.js';
import { drawEvents, drawEffects, Weather, Voices, shake } from './scene-fx.js';
import { iconSvg } from './tokens.js';
import { iconImg } from './scene-icons.js';

import { saurianEnter } from './saurian-fx.js';

export function initScene({ $, esc, send, toast, getState, mapView, viewCenterCell, setTool, socket }) {
  const wrap = $('#mapwrap');
  wrap.insertAdjacentHTML(
    'beforeend',
    `<canvas id="weather" aria-hidden="true"></canvas>
     <div id="voices" aria-hidden="true"></div>
     <div id="scene-bar" data-noi18n></div>
     <div id="scene-pick" data-noi18n hidden></div>
     <aside id="scene" data-noi18n hidden>
       <header><h2>🎭 Cena do Mestre</h2><button type="button" data-x="close" aria-label="Fechar">✕</button></header>
       <nav></nav><div class="sc-body"></div>
     </aside>`,
  );
  $('#tools').insertAdjacentHTML('beforeend', '<button id="scene-open" class="tool gm-only" title="Cena: inimigos, efeitos, eventos e clima">🎭</button>');
  const panel = $('#scene'), body = panel.querySelector('.sc-body'), nav = panel.querySelector('nav');
  const bar = $('#scene-bar'), pickNote = $('#scene-pick');
  const weather = new Weather($('#weather'));
  const voices = new Voices($('#voices'));
  socket.on('scene:shake', ({ kind }) => shake(wrap, kind));
  document.addEventListener('pointerdown', () => weather.wake(), { passive: true });

  let S = null;
  let tab = 'foes';
  let preset = 'rats';
  let evKind = 'raizes';
  let evSize = null; // [w, h] chosen by the GM, or the event's own size
  const sel = new Set(); // tokens picked in the panel (enemies or anyone, for effects)
  let pick = null; // what a click on the map does now
  let opts = { count: '', name: '', hidden: false, trap: false, power: 2, voices: '' };

  // ----- drawing on the map -----
  mapView.scene = {
    under(ctx, g) {
      const st = getState();
      if (st?.scene?.events?.length) drawEvents(ctx, g, st.scene.events, performance.now(), st.isGM);
      const h = mapView.sceneHover;
      if (pick && h && mapView.tool === 'scene' && pick.kind !== 'target') {
        const [w, hh] = pick.kind === 'foe' ? [FOES[preset].size, FOES[preset].size] : size();
        ctx.save();
        ctx.setLineDash([g * 0.12, g * 0.08]);
        ctx.strokeStyle = pick.kind === 'foe' ? '#ff7a5a' : EVENTS[evKind].color;
        ctx.fillStyle = 'rgba(255,202,88,0.12)';
        ctx.lineWidth = g * 0.05;
        ctx.fillRect(h.x * g, h.y * g, w * g, hh * g);
        ctx.strokeRect(h.x * g, h.y * g, w * g, hh * g);
        ctx.restore();
      }
    },
    over(ctx, g, z, order) {
      drawEffects(ctx, g, z, order, performance.now());
      const st = getState();
      if (!st?.isGM || !sel.size) return;
      // a ring around what the GM has picked in the panel
      ctx.save();
      ctx.strokeStyle = '#ffca58';
      ctx.lineWidth = 2.5 / z;
      ctx.setLineDash([6 / z, 4 / z]);
      for (const { t, p } of order) {
        if (!sel.has(t.id)) continue;
        const x = (p ? p.x : t.x) * g, y = (p ? p.y : t.y) * g, s = g * t.size;
        ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
      }
      ctx.restore();
    },
  };
  // fire flickers and roots sway: a few frames a second while something is on
  setInterval(() => {
    const st = getState();
    if (document.hidden || !st) return;
    if (st.scene?.events?.length || st.tokens.some((t) => t.effects?.length)) mapView.dirty = true;
  }, 110);

  const size = () => evSize || [EVENTS[evKind].size, EVENTS[evKind].size];
  mapView.api.scenePick = (x, y, tok) => {
    if (!pick) return;
    if (pick.kind === 'foe') {
      spawn(x, y);
      stopPick();
    } else if (pick.kind === 'event') {
      const [w, h] = size();
      send('scene:event', { kind: evKind, x, y, w, h, hidden: opts.trap }).then((r) => r?.caught?.length && toast(`${EVENTS[evKind].label}: ${r.caught.join(', ')}`));
    } else if (pick.kind === 'target' && tok) {
      sel.has(tok.id) ? sel.delete(tok.id) : sel.add(tok.id);
      mapView.dirty = true;
      render();
    }
  };
  function startPick(kind) {
    pick = { kind };
    setTool('scene');
    // the panel steps aside so the whole map can be tapped
    panel.classList.add('picking');
    pickNote.hidden = false;
    pickNote.innerHTML = `${{ foe: 'Toque no mapa onde o inimigo aparece', event: 'Toque no mapa para colocar o evento (vários seguidos)', target: 'Toque nos tokens para escolher alvos' }[kind]} <button type="button" data-x="stop">Parar</button>`;
    render();
  }
  function stopPick() {
    pick = null;
    pickNote.hidden = true;
    panel.classList.remove('picking');
    mapView.sceneHover = null;
    if (mapView.tool === 'scene') setTool('move');
    render();
  }
  pickNote.addEventListener('click', (e) => e.target.closest('[data-x=stop]') && stopPick());
  document.addEventListener('keydown', (e) => e.key === 'Escape' && pick && stopPick());
  // another map tool was chosen: leave the pick mode
  $('#tools').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tool]');
    if (b && pick) {
      pick = null;
      pickNote.hidden = true;
      panel.classList.remove('picking');
      render();
    }
  });

  mapView.api.dropScene = (data, x, y) => {
    if (data.preset) {
      if (preset !== data.preset) opts.count = '';
      preset = data.preset;
      spawn(x,y);
    } else {
      const [w,h] = evKind === data.ev ? size() : [EVENTS[data.ev].size, EVENTS[data.ev].size];
      send('scene:event', { kind:data.ev, x, y, w, h, hidden:opts.trap });
    }
  };
  function spawn(x, y) {
    const n = Number(opts.count) || FOES[preset].count;
    send('scene:spawn', { preset, count: n, x, y, name: opts.name, hidden: opts.hidden }).then((r) => {
      if (r?.ok) {
        toast(r.msg);
        sel.clear();
        r.ids.forEach((id) => sel.add(id));
        render();
        // Saurians come in with a puff of sand and a hiss (only seen by the GM who spawned them)
        setTimeout(() => r.ids.forEach((id) => saurianEnter(mapView, id)), 250);
      }
    });
  }

  // ----- the panel -----
  $('#scene-open').onclick = () => {
    panel.hidden = !panel.hidden;
    if (panel.hidden) stopPick();
    render();
  };
  const tabs = { foes: '👹 Inimigos', fx: '✨ Efeitos', events: '🌿 Eventos', weather: '🌧 Clima' };
  const btn = (label, data, cls = '') => `<button type="button" class="${cls}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(String(v))}"`).join(' ')}>${label}</button>`;
  const foesHere = () => {
    const st = getState();
    return st.tokens.filter((t) => st.table?.npc?.[t.id]);
  };

  function foesTab() {
    const st = getState();
    const p = FOES[preset];
    const cards = Object.entries(FOE_KINDS)
      .map(([kind, title]) =>
        `<h4>${title}</h4><div class="sc-grid">` +
        Object.entries(FOES)
          .filter(([, f]) => f.kind === kind)
          .map(([k, f]) =>
            `<button type="button" class="sc-card ${k === preset ? 'on' : ''}" draggable="true" data-map-drag data-preset="${k}">${iconSvg(f.icon, f.size > 2 ? 58 : f.size > 1 ? 50 : f.scale < 1 ? 32 : 40)}<b>${esc(f.label)}</b><small>${f.kind === 'boss' ? `chefe · ${f.size}×${f.size}` : f.size > 1 ? `${f.size}×${f.size} casas` : f.count > 1 ? `bando de ${f.count}` : '1 casa'}</small></button>`,
          )
          .join('') +
        '</div>',
      )
      .join('');
    const stats = `<p class="sc-stats"><b>${esc(p.label)}</b> · For ${p.attrs.str} · Agi ${p.attrs.agi}${p.kind === 'big' || p.kind === 'swarm' || p.attrs.wit + p.attrs.emp <= 2 ? '' : ` · Ast ${p.attrs.wit} · Emp ${p.attrs.emp}`} · Luta ${p.fight}${p.shoot ? ` · Tiro ${p.shoot}` : ''} · ${esc(p.weapon[0])} (dano ${p.weapon[3]})${p.weapon2 ? ` · ${esc(p.weapon2[0])} (dano ${p.weapon2[3]})` : ''} · Blindagem ${p.armor}${p.page ? ` · <small>livro p. ${p.page}</small>` : ''}${p.mutations ? `<br>Mutações: <b>${p.mutations.map(esc).join(' · ')}</b> · ${p.mp} Pontos de Mutação` : ''}${p.note ? `<br><i>${esc(p.note)}</i>` : ''}</p>`;
    const place =
      `<div class="sc-row"><label>Quantos<input type="number" min="1" max="20" data-opt="count" value="${esc(opts.count)}" placeholder="${p.count}"></label>` +
      `<label class="grow">Nome<input data-opt="name" maxlength="20" value="${esc(opts.name)}" placeholder="${esc(p.label)}"></label></div>` +
      `<label class="sc-check"><input type="checkbox" data-opt="hidden" ${opts.hidden ? 'checked' : ''}> Escondido (só você vê até revelar)</label>` +
      `<div class="sc-row">${btn(pick?.kind === 'foe' ? '📍 Toque no mapa…' : '📍 Colocar no mapa', { x: 'pick-foe' }, 'hot grow')}${btn('No centro da tela', { x: 'center-foe' })}</div>`;
    return `<section class="sc-box"><h3>Novo inimigo</h3>${cards}${stats}${place}</section>` + roster(st);
  }

  function roster(st) {
    const list = foesHere();
    if (!list.length) return `<section class="sc-box"><h3>Inimigos neste mapa</h3><p class="muted">Nenhum ainda. Escolha um modelo acima e coloque no mapa.</p></section>`;
    for (const id of [...sel]) if (!st.tokens.some((t) => t.id === id)) sel.delete(id);
    const groups = new Map();
    for (const t of list) {
      const g = st.table.npc[t.id].group || t.label;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(t);
    }
    const picked = list.filter((t) => sel.has(t.id));
    const head = `<tr><th></th><th>Nome</th>${FOE_FIELDS.map(([, l]) => `<th>${l}</th>`).join('')}<th>Vida</th></tr>`;
    const rows = [...groups.entries()]
      .map(([g, ts]) => {
        const all = ts.every((t) => sel.has(t.id));
        const grpRow = ts.length > 1
          ? `<tr class="sc-grp"><td><input type="checkbox" data-grp="${esc(g)}" ${all ? 'checked' : ''}></td><td colspan="${FOE_FIELDS.length + 2}">${esc(g)} <small>(${ts.length})</small></td></tr>`
          : '';
        return grpRow + ts.map((t) => {
          const s = st.table.npc[t.id], r = foeRow(s);
          const life = r.str - r.hurt.str;
          return `<tr class="${sel.has(t.id) ? 'on' : ''} ${t.hidden ? 'hid' : ''}" data-row="${t.id}">
            <td><input type="checkbox" data-sel="${t.id}" ${sel.has(t.id) ? 'checked' : ''}></td>
            <td class="nm"><button type="button" class="sc-link" data-focus="${t.id}" title="Mostrar no mapa">${t.hidden ? '👁‍🗨 ' : ''}${esc(t.label)}</button>${(t.effects || []).map((e) => iconImg(e.key, 16)).join('')}</td>
            ${FOE_FIELDS.map(([k]) => `<td><input type="number" inputmode="numeric" data-f="${k}" data-id="${t.id}" value="${r[k]}" min="0" max="20"></td>`).join('')}
            <td><span class="sc-life ${life <= 0 ? 'down' : r.hurt.str ? 'hurt' : ''}" title="Força atual">${Math.max(0, life)}/${r.str}</span></td>
          </tr>`;
        }).join('');
      })
      .join('');
    const n = picked.length;
    const quick = n
      ? `<div class="sc-bulk"><b>${n} selecionado(s)</b> — editar um número numa linha marcada muda todos os marcados.
          <div class="sc-row wrap">
            ${btn('💪 Mais forte', { bulk: 'stronger' })}${btn('🥀 Mais fraco', { bulk: 'weaker' })}
            ${btn('🩸 Ferir 1', { bulk: 'hurt' })}${btn('✚ Curar', { bulk: 'heal' })}
            ${btn('👁 Mostrar', { bulk: 'show' })}${btn('🙈 Esconder', { bulk: 'hide' })}
            ${btn('✨ Efeito…', { bulk: 'fx' })}${btn('🗑 Remover', { bulk: 'remove' }, 'danger')}
          </div>
          <div class="sc-row wrap"><label>Ajuste<select data-adj>${FOE_FIELDS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>${btn('−1', { adj: -1 })}${btn('+1', { adj: 1 })}<label>Definir<input type="number" data-setv min="0" max="20" style="width:64px"></label>${btn('OK', { setv: 1 })}</div>
        </div>`
      : '<p class="muted">Marque inimigos (ou um grupo inteiro) para editar todos de uma vez.</p>';
    return `<section class="sc-box"><h3>Inimigos neste mapa (${list.length})</h3>
      <div class="sc-row">${btn('Marcar todos', { x: 'all' })}${btn('Nenhum', { x: 'none' })}</div>
      ${quick}
      <div class="sc-table"><table>${head}${rows}</table></div>
      <p class="muted">For Agi Ast Emp = máximos · Luta/Tiro = perícias · Dano/Arma = ataque natural · Blind = blindagem.</p></section>`;
  }

  function fxTab() {
    const st = getState();
    const people = st.tokens.filter((t) => t.owner || t.handler);
    const others = st.tokens.filter((t) => !t.owner && !t.handler);
    const chip = (t) => `<button type="button" class="sc-chip ${sel.has(t.id) ? 'on' : ''}" data-sel="${t.id}">${esc(t.label)} ${(t.effects || []).map((e) => iconImg(e.key, 16)).join('')}</button>`;
    const targets = `<h4>Personagens</h4><div class="sc-chips">${people.map(chip).join('') || '<span class="muted">Ninguém no mapa.</span>'}</div>` +
      (others.length ? `<h4>Outros tokens</h4><div class="sc-chips">${others.map(chip).join('')}</div>` : '');
    const effects = Object.entries(EFFECTS)
      .map(([k, e]) => `<button type="button" class="sc-fx" data-fx="${k}" title="${esc(e.text)}" style="--c:${e.color}">${iconImg(k, 24)}${esc(e.label)}${e.secret ? ' <small>(secreto)</small>' : ''}</button>`)
      .join('');
    const active = st.tokens.filter((t) => t.effects?.length);
    return `<section class="sc-box"><h3>Em quem?</h3>${targets}
        <div class="sc-row">${btn(pick?.kind === 'target' ? '📍 Tocando tokens…' : '📍 Escolher no mapa', { x: 'pick-target' })}${btn('Limpar escolha', { x: 'none' })}</div></section>
      <section class="sc-box"><h3>Aplicar efeito ${sel.size ? `<small>em ${sel.size}</small>` : ''}</h3>
        <div class="sc-grid fx">${effects}</div>
        <label>O que as vozes dizem (uma frase por linha; vazio = frases prontas)<textarea data-opt="voices" rows="3" placeholder="${esc(DEFAULT_VOICES.slice(0, 3).join('\n'))}">${esc(opts.voices)}</textarea></label>
        <p class="muted">🔒 = só o próprio jogador vê. Preso: o jogador não anda até gastar uma ação para se soltar.</p>
        <details><summary>Efeito inventado</summary>
          <div class="sc-row"><label class="grow">Nome<input data-c="label" maxlength="24" placeholder="Ex.: Marcado pelo culto"></label></div>
          <label>O que faz<input data-c="text" maxlength="160"></label>
          <label class="sc-check"><input type="checkbox" data-c="secret"> Só o jogador vê</label>
          ${btn('Aplicar', { x: 'custom' }, 'hot')}
        </details></section>
      <section class="sc-box"><h3>Efeitos ativos</h3>${active.length ? active.map((t) => `<div class="sc-active"><b>${esc(t.label)}</b>${t.effects.map((e) => `<button type="button" class="sc-chip" data-unfx="${e.key}" data-id="${t.id}" title="${esc(e.text)}">${iconImg(e.key, 16)} ${esc(e.label)} ✕</button>`).join('')}</div>`).join('') : '<p class="muted">Nenhum.</p>'}</section>`;
  }

  function eventsTab() {
    const st = getState();
    const [w, h] = size();
    const kinds = Object.entries(EVENTS)
      .map(([k, e]) => `<button type="button" class="sc-fx ${k === evKind ? 'on' : ''}" draggable="true" data-map-drag data-ev="${k}" title="${esc(e.text)}" style="--c:${e.color}">${iconImg(k, 24)}${esc(e.label)}</button>`)
      .join('');
    const list = st.scene?.events || [];
    return `<section class="sc-box"><h3>Colocar no mapa</h3><div class="sc-grid fx">${kinds}</div>
        <p class="sc-stats">${esc(EVENTS[evKind].text)}${EVENTS[evKind].effect ? ` → <b>${iconImg(EVENTS[evKind].effect, 16)} ${EFFECTS[EVENTS[evKind].effect].label}</b>` : ''}</p>
        <div class="sc-row"><label>Largura<input type="number" min="1" max="12" data-evw value="${w}"></label><label>Altura<input type="number" min="1" max="12" data-evh value="${h}"></label></div>
        <label class="sc-check"><input type="checkbox" data-opt="trap" ${opts.trap ? 'checked' : ''}> Armadilha escondida (aparece quando alguém pisa)</label>
        ${btn(pick?.kind === 'event' ? '📍 Toque no mapa… (Parar)' : '📍 Colocar no mapa', { x: pick?.kind === 'event' ? 'stop' : 'pick-event' }, 'hot')}
      </section>
      <section class="sc-box"><h3>Na hora, para todos</h3><div class="sc-row wrap">${btn('🌋 Tremor', { shake: 'quake' })}${btn('⚡ Clarão', { shake: 'flash' })}${btn('💥 Explosão', { shake: 'boom' })}</div></section>
      <section class="sc-box"><h3>Eventos neste mapa (${list.length})</h3>${list
        .map((ev) => `<div class="sc-active"><b>${iconImg(ev.kind, 16)} ${esc(ev.label)}</b> <small>(${ev.x},${ev.y}) ${ev.w}×${ev.h}${ev.hidden ? ' · escondido' : ''}</small>
          ${btn('📍', { goev: ev.id })}${btn(ev.hidden ? '👁 Revelar' : '🙈 Esconder', { revev: ev.id })}${btn('✕', { delev: ev.id }, 'danger')}</div>`)
        .join('') || '<p class="muted">Nenhum.</p>'}
        ${list.length ? btn('Remover todos', { delev: 'all' }, 'danger') : ''}</section>`;
  }

  function weatherTab() {
    const st = getState();
    const cur = st.scene?.weather || { kind: 'none', power: 2 };
    return `<section class="sc-box"><h3>Clima para todos</h3><div class="sc-grid fx">${Object.entries(WEATHER)
      .map(([k, w]) => `<button type="button" class="sc-fx ${k === cur.kind ? 'on' : ''}" data-wx="${k}">${iconImg(k, 24)}${esc(w.label)}</button>`)
      .join('')}</div>
      <h4>Intensidade</h4><div class="sc-row">${['Fraca', 'Média', 'Forte'].map((l, i) => btn(l, { pw: i + 1 }, cur.power === i + 1 ? 'hot' : '')).join('')}</div>
      <p class="muted">Todos veem o clima sobre o mapa. Chuva e tempestade têm som (cada um pode silenciar no 🔊).</p></section>`;
  }

  function render() {
    const st = getState();
    S = st;
    if (!st) return;
    renderPlayer(st);
    $('#scene-open').hidden = !st.isGM;
    if (!st.isGM) {
      panel.hidden = true;
      return;
    }
    if (panel.hidden) return;
    // don't throw away what the GM is typing
    const focus = document.activeElement;
    if (focus && panel.contains(focus) && /INPUT|TEXTAREA|SELECT/.test(focus.tagName) && focus.type !== 'checkbox') {
      render.pending = true;
      return;
    }
    nav.innerHTML = Object.entries(tabs).map(([k, l]) => `<button type="button" class="${k === tab ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('');
    const top = body.scrollTop;
    body.innerHTML = { foes: foesTab, fx: fxTab, events: eventsTab, weather: weatherTab }[tab]();
    body.scrollTop = top;
  }
  panel.addEventListener('focusout', () => setTimeout(() => {
    if (render.pending && !panel.contains(document.activeElement)) {
      render.pending = false;
      render();
    }
  }));

  // ----- panel input -----
  const edit = (payload) => send('scene:foes', payload);
  const picked = () => foesHere().filter((t) => sel.has(t.id)).map((t) => t.id);
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button, input[type=checkbox]');
    if (!b) return;
    const d = b.dataset;
    if (d.x === 'close') { panel.hidden = true; stopPick(); return; }
    if (d.tab) { tab = d.tab; if (pick) stopPick(); render(); return; }
    if (d.preset) { preset = d.preset; opts.count = ''; render(); return; }
    if (d.x === 'pick-foe') return startPick('foe');
    if (d.x === 'center-foe') { const c = viewCenterCell(); return spawn(c.x, c.y); }
    if (d.x === 'pick-event') return startPick('event');
    if (d.x === 'pick-target') return pick?.kind === 'target' ? stopPick() : startPick('target');
    if (d.x === 'stop') return stopPick();
    if (d.x === 'all') { foesHere().forEach((t) => sel.add(t.id)); mapView.dirty = true; return render(); }
    if (d.x === 'none') { sel.clear(); mapView.dirty = true; return render(); }
    if (d.sel !== undefined) {
      sel.has(d.sel) ? sel.delete(d.sel) : sel.add(d.sel);
      mapView.dirty = true;
      return render();
    }
    if (d.grp !== undefined) {
      const st = getState();
      const ts = foesHere().filter((t) => (st.table.npc[t.id].group || t.label) === d.grp);
      const all = ts.every((t) => sel.has(t.id));
      ts.forEach((t) => (all ? sel.delete(t.id) : sel.add(t.id)));
      mapView.dirty = true;
      return render();
    }
    if (d.focus) {
      const t = getState().tokens.find((x) => x.id === d.focus);
      if (t) mapView.focusCell(t.x, t.y);
      return;
    }
    if (d.bulk) {
      const ids = picked();
      if (!ids.length) return;
      if (d.bulk === 'stronger') return edit({ ids, add: { str: 1, fight: 1 } });
      if (d.bulk === 'weaker') return edit({ ids, add: { str: -1, fight: -1 } });
      if (d.bulk === 'hurt') return edit({ ids, hurt: { str: 1 } });
      if (d.bulk === 'heal') return edit({ ids, heal: true });
      if (d.bulk === 'show') return edit({ ids, hidden: false });
      if (d.bulk === 'hide') return edit({ ids, hidden: true });
      if (d.bulk === 'fx') { tab = 'fx'; return render(); }
      if (d.bulk === 'remove') {
        if (!confirm(`Remover ${ids.length} inimigo(s) do mapa?`)) return;
        return edit({ ids, remove: true }).then(() => { ids.forEach((id) => sel.delete(id)); render(); });
      }
    }
    if (d.adj) {
      const ids = picked(), f = body.querySelector('[data-adj]').value;
      if (ids.length) edit({ ids, add: { [f]: Number(d.adj) } });
      return;
    }
    if (d.setv) {
      const ids = picked(), f = body.querySelector('[data-adj]').value, v = body.querySelector('[data-setv]').value;
      if (ids.length && v !== '') edit({ ids, set: { [f]: Number(v) } });
      return;
    }
    if (d.fx) {
      if (!sel.size) return toast('Escolha em quem: toque nos nomes ou nos tokens.');
      const extra = d.fx === 'vozes' ? { voices: opts.voices } : {};
      return send('scene:effect', { ids: [...sel], key: d.fx, ...extra }).then((r) => !r?.error && toast(`${EFFECTS[d.fx].label} • ${sel.size} alvo(s)`));
    }
    if (d.x === 'custom') {
      if (!sel.size) return toast('Escolha em quem: toque nos nomes ou nos tokens.');
      const v = (k) => body.querySelector(`[data-c=${k}]`);
      return send('scene:effect', { ids: [...sel], key: 'custom', label: v('label').value, text: v('text').value, secret: v('secret').checked });
    }
    if (d.unfx) return send('scene:effect', { ids: [d.id], remove: d.unfx });
    if (d.ev) { evKind = d.ev; evSize = null; return render(); }
    if (d.goev) { const ev = getState().scene.events.find((x) => x.id === d.goev); if (ev) mapView.focusCell(ev.x, ev.y); return; }
    if (d.revev) return send('scene:event', { reveal: d.revev });
    if (d.delev) {
      if (d.delev === 'all' && !confirm('Remover todos os eventos deste mapa?')) return;
      return send('scene:event', { remove: d.delev });
    }
    if (d.shake) return send('scene:shake', { kind: d.shake });
    if (d.wx) return send('scene:weather', { kind: d.wx, power: getState().scene?.weather?.power || 2 });
    if (d.pw) return send('scene:weather', { kind: getState().scene?.weather?.kind || 'rain', power: Number(d.pw) });
  });
  panel.addEventListener('change', (e) => {
    const el = e.target, d = el.dataset;
    if (d.opt) {
      opts[d.opt] = el.type === 'checkbox' ? el.checked : el.value;
      return;
    }
    if (d.evw !== undefined || d.evh !== undefined) {
      const [w, h] = size();
      evSize = d.evw !== undefined ? [Number(el.value) || 1, h] : [w, Number(el.value) || 1];
      return;
    }
    if (d.f && d.id) {
      // a number typed in a marked row goes to every marked enemy
      const ids = sel.has(d.id) && sel.size > 1 ? picked() : [d.id];
      edit({ ids, set: { [d.f]: Number(el.value) } }).then((r) => r?.ok && ids.length > 1 && toast(`Aplicado a ${ids.length} inimigos`));
    }
  });
  panel.addEventListener('input', (e) => {
    if (e.target.dataset.opt === 'voices') opts.voices = e.target.value;
    if (e.target.dataset.opt === 'name') opts.name = e.target.value;
    if (e.target.dataset.opt === 'count') opts.count = e.target.value;
  });

  // ----- what every player sees -----
  function renderPlayer(st) {
    weather.set(st.scene?.weather);
    const mine = st.tokens.filter((t) => t.owner === st.me || t.handler === st.me);
    const heard = mine.flatMap((t) => t.effects || []).find((e) => e.key === 'vozes');
    voices.set(st.isGM ? null : heard?.voices || null);
    const w = st.scene?.weather;
    const chips = [];
    if (w && w.kind !== 'none')
      chips.push(`<span class="sc-pill">${iconImg(w.kind, 20)} ${esc(WEATHER[w.kind]?.label || '')}<button type="button" data-mute title="Som do clima">${weather.muted ? '🔇' : '🔊'}</button></span>`);
    for (const t of mine)
      for (const e of t.effects || [])
        chips.push(`<span class="sc-pill fx" style="--c:${e.color}" title="${esc(e.text)}">${iconImg(e.key, 20)} <b>${esc(e.label)}</b>${mine.length > 1 ? ` <small>${esc(t.label)}</small>` : ''}<em>${esc(e.text)}</em>${e.blocks ? `<button type="button" data-free="${t.id}">Soltar-se (1 ação)</button>` : ''}</span>`);
    bar.innerHTML = chips.join('');
    bar.hidden = !chips.length;
  }
  bar.addEventListener('click', (e) => {
    if (e.target.closest('[data-mute]')) {
      weather.toggleMute();
      renderPlayer(getState());
    }
    const f = e.target.closest('[data-free]');
    if (f) send('scene:free', { id: f.dataset.free });
  });

  return { render };
}
