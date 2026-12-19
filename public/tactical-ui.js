import { battleView, weaponStrip } from './battle-view.js';
// The turn dock and map overlays for a conflict: where you can walk, which
// squares give cover, and the odds of each attack shown with the Mutant dice.
// All rules are checked again on the server; this file only forecasts.
import { fits, reachable, blockedBy, effective, campGround, lineOfSight } from '/shared/sector-rules.js';
import { weapon } from './combat-stats.js';
import { budget, coverAt, coverSides, gap, range, modifier, odds } from './tactics.js';

const BANDS = ['Braço', 'Perto', 'Curto', 'Longo'];
const out = (s) =>
  s?.status === 'Acabado' || (s?.attrs && Object.keys(s.attrs).some((k) => s.attrs[k] <= s.dmg[k]));

// Small original line icons, drawn on a 24-unit grid in the current text colour.
const ICON = {
  move: 'M4 3h8v8l4 3 4 1 1 4H3l1-8zM4 7h8M9 10h3M10 13l3-1M3 16h17M5 19v2m4-2v2m4-2v2m4-2v2',
  guard: 'M3 11l9-8 9 8-2 9H5zM7 17v-6l5-4 5 4v6M10 16v-4h4v4',
  target: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 12h.01M12 6a6 6 0 1 0 .01 0',
  aim: 'M4 12h6M14 12h6M12 4v6M12 14v6M12 8a4 4 0 1 0 .01 0',
  ready: 'M4 20V8l3-5 3 5v12zM4 10h6M4 17h6M14 20V8l3-5 3 5v12zM14 10h6M14 17h6',
  stand: 'M12 5a2 2 0 1 0 .01 0M12 9v6M8 11h8M12 15l-3 5M12 15l3 5',
  cover: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',
  fight: 'M5 19L17 7l1-3-3 1L3 17M14 14l5 5M17 21l4-4M7 10L4 7',
  shoot: 'M3 10h14l2-2h2v5h-6l-2 2v4H9v-4l-2-2H3zM9 13h4',
  more: 'M4 6h16M4 12h16M4 18h10',
  next: 'M5 5l8 7-8 7zM15 5v14M19 5v14',
  focus: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 12h.01',
  cancel: 'M6 6l12 12M18 6L6 18',
  mutate: 'M12 12h.01M12 3a3 3 0 0 1 3 4l-3 5-3-5a3 3 0 0 1 3-4zM4 18a3 3 0 0 1 2-5l6-1-3 5a3 3 0 0 1-5 1zM20 18a3 3 0 0 1-5 1l-3-5 6 1a3 3 0 0 1 2 3z',
};
const icon = (k) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const button = (id, label, { off = false, style = '', key = id, hint = '', kbd = '' } = {}) =>
  `<button type="button" data-order="${id}" class="tx-btn ${style}" ${off ? 'disabled' : ''} ${
    hint ? `title="${hint}"` : ''
  }><span class="tx-ico">${icon(key)}</span><span class="tx-lbl">${label}</span>${
    kbd ? `<kbd>${kbd}</kbd>` : ''
  }</button>`;
// keys for the command row; arrows and WASD stay with walking
const KEYS = { 1: 'move', 2: 'target', 3: 'aim', 4: 'cover', 5: 'more', 6: 'next', 7: 'mutate', g: 'guard', m: 'mutate', q: 'fight', e: 'shoot', tab: 'target' };
const STEPS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

// A row of blank Mutant dice: yellow base, green skill (red when negative), black gear.
function pool(base, skill, gear) {
  const row = (n, kind) =>
    n > 0
      ? `<span class="tx-dice">${`<i class="tx-die ${kind}"></i>`.repeat(Math.min(n, 6))}${
          n > 6 ? '<b>+' + (n - 6) + '</b>' : ''
        }</span>`
      : '';
  return `<span class="tx-pool" title="${base} Atributo · ${skill} Perícia · ${gear} Equipamento">${row(
    base,
    'base',
  )}${row(Math.abs(skill), skill < 0 ? 'neg' : 'skill')}${row(gear, 'gear')}</span>`;
}

// One attack: why it is unavailable, or its chance and the dice that would be rolled.
function forecast(s, b, d, kind, clear, guarding) {
  const shot = kind === 'shoot',
    tool = b.holds ? null : weapon(s, kind);
  const base = Math.max(0, s.attrs[shot ? 'agi' : 'str'] - s.dmg[shot ? 'agi' : 'str']),
    skill = (s.skills[kind] || 0) + modifier(b, kind, d) - (guarding ? 2 : 0),
    gear = tool?.bonus || 0;
  const why = !clear
    ? 'Sem linha de visão'
    : shot && (!tool || b.holds)
      ? 'Sem arma de tiro'
      : d > ['arm', 'near', 'short', 'long'].indexOf(tool?.range || 'arm')
        ? 'Fora de alcance'
        : shot && b.reload[tool.id]
          ? 'Arma descarregada'
          : shot &&
              ((tool.ammo && !s.res.bullets) ||
                (tool.key === 'bow' && tool.doses === 0) ||
                (tool.key === 'flamer' && !s.res.booze))
            ? 'Sem munição'
            : '';
  return { kind, why, pct: why ? 0 : Math.round(100 * odds(base, skill, gear)), base, skill, gear, tool };
}
function strike(f) {
  const name = f.kind === 'shoot' ? 'Atirar' : 'Lutar';
  const heat = f.pct >= 65 ? 'good' : f.pct >= 35 ? 'fair' : 'poor';
  return `<button type="button" data-order="${f.kind}" class="tx-strike ${f.why ? '' : heat}" title="Tecla ${
    f.kind === 'shoot' ? 'E' : 'Q'
  }" ${
    f.why ? 'disabled' : ''
  }>
    <span class="tx-strike-head">${icon(f.kind)}<span>${name}${
      f.tool ? '<small>' + f.tool.pt + '</small>' : ''
    }</span><b>${f.why ? '—' : f.pct + '%'}</b></span>
    ${f.why ? `<span class="tx-why">${f.why}</span>` : pool(f.base, f.skill, f.gear)}
  </button>`;
}
const pips = (n, on, cls) =>
  Array.from({ length: n }, (_, i) => `<i class="tx-pip ${cls} ${i < on ? 'on' : ''}"></i>`).join('');

export function initTactics({ mapView: view, send, e, toast, details }) {
  const wrap = view.c.parentElement,
    dock = document.createElement('section');
  dock.id = 'tactics';
  dock.dataset.noi18n = '';
  dock.hidden = true;
  wrap.append(dock);
  const battle = battleView(view,dock,e);
  let state,
    actor,
    target,
    choices = [],
    moving = false,
    reach = new Map(),
    normal = 0,
    rating = 0,
    busy = false,
    turnKey,
    limit = 0,
    terrain = '',
    hover = null,
    pick = null,
    full = new Map(),
    seen = null,
    turn = null,
    chances = new Map();
  const previews = new Map();
  const banner = document.createElement('div');
  banner.id = 'tx-banner';
  banner.dataset.noi18n = '';
  wrap.append(banner);
  // a short stencilled announcement whenever the turn passes to someone else
  function announce(text, mine) {
    banner.innerHTML = `<span>${text}</span>`;
    banner.className = mine ? 'mine' : '';
    void banner.offsetWidth;
    banner.classList.add('show');
  }
  // the squares walked to reach a cell, from the actor outwards
  function path(cell, fullMap = full, origin = actor, tiles = terrain) {
    const out = [];
    let [x, y] = cell.split(',').map(Number),
      n = fullMap.get(cell);
    if (n === undefined) return out;
    out.push([x, y]);
    while (n > 0) {
      const { cols, rows } = state.map;
      const open = (a, b) => fits(tiles, cols, rows, a, b, origin.size);
      const next = STEPS.map(([dx, dy]) => [x + dx, y + dy])
        .filter(([a, b]) => fullMap.get(a + ',' + b) === n - 1 &&
          (a === x || b === y || (open(a, y) && open(x, b))))
        .sort(([a, b], [c, d]) => Math.hypot(a - origin.x, b - origin.y) - Math.hypot(c - origin.x, d - origin.y))[0];
      if (!next) break;
      [x, y] = next;
      n--;
      out.push([x, y]);
    }
    return out.reverse();
  }
  function escapes(x, y) {
    const a = state.table.fight.area;
    return actor.owner && a && (x < a.left || y < a.top || x + actor.size > a.right || y + actor.size > a.bottom);
  }
  function destinationCover(cell) {
    const [x, y] = cell.split(',').map(Number);
    const value = coverAt(terrain, state.map.cols, { x, y, size: actor.size });
    return value ? 'Abrigo ' + value + ' disponível' : 'Exposto';
  }
  function costOf(n, cell) {
    if (escapes(...cell.split(',').map(Number))) return { text: 'Tentar fugir', act: true, flee: true };
    const b = state.table.fight.turn[actor.id],
      { size, free } = budget(b, false);
    const m = Math.max(0, Math.ceil((n - free) / size));
    if (n > normal) return { text: b.moves ? 'Manobra + ação' : '1 ação', act: true };
    return { text: m ? m + (m > 1 ? ' manobras' : ' manobra') : 'Sem custo', act: false };
  }
  const sheetOf = (t) => (t.owner ? state.sheets[t.owner] : state.table.npc[t.id]);
  const title = (t) => e(t.label || sheetOf(t)?.name || 'Mutante');

  let quick = {};
  function duel(S, q, find) {
    const react = q.step === 'react', guard = q.step === 'guard';
    const from = find(q.from), to = find(q.to);
    const unit = react || guard ? to : from;
    const name = t => t ? title(t) : 'Oponente';
    const reaction = to?.owner === S.me ? button('reaction', 'Mutação', { style: 'mut', key: 'mutate' }) : '';
    const pair = '<header><b>' + name(from) + ' → ' + name(to) + '</b>' + reaction + '</header>';
    if (!S.isGM && unit?.owner !== S.me) return pair + '<div class="tx-hint">Aguardando ' + name(unit) + '…</div>';
    let hint, actions;
    if (react) {
      hint = 'Defender usa uma ação. Você mantém a manobra.';
      quick.block = { op: 'respond', defend: true };
      quick.allow = { op: 'respond', defend: false };
      actions = button('block', 'Defender', { key: 'cover', style: 'on wide' }) +
        button('allow', 'Não defender', { key: 'next', style: 'wide' });
    } else {
      const roll = guard ? q.defense : q.attack;
      const blocks = (q.dChoices || []).filter(x => x === 'cancel').length;
      const n = guard ? roll.successes : Math.max(0, roll.successes - 1 - blocks);
      hint = 'Ataque • ' + q.attack.successes + ' sucesso(s)' +
        (guard ? ' · Defesa • ' + roll.successes : ' · Bloqueios • ' + blocks);
      quick.apply = { op: 'resolve', list: Array(n).fill(guard ? 'cancel' : 'damage') };
      quick.push = { op: 'press' };
      const label = guard ? 'Bloquear ×' + n : roll.successes > blocks ? 'Dano ' + (roll.damage + n) + ' antes da proteção' : 'Sem acerto';
      actions = button('apply', label, { key: guard ? 'cover' : 'fight', style: 'on wide' }) +
        (roll.pushed ? '' : button('push', 'Forçar', { key: 'ready' }));
    }
    return pair + '<div class="tx-hint">' + hint + '</div><footer>' + actions +
      button('more', 'Detalhes', { style: 'ghost' }) + '</footer>';
  }

  function render(S) {
    quick = {};
    previews.clear();
    state = S;
    const f = S.table.fight,
      sec = S.sector,
      { cols, rows, revealed } = S.map;
    if (!f) seen = null;
    if (f?.last && f.last.id !== seen) {
      if (seen !== null || turn) battle.impact(f.last);
      seen = f.last.id;
    }
    const key = f && [S.campaign.init.round, f.active, f.pending?.id].join('/');
    if (key !== turnKey) {
      target = null;
      moving = false;
      hover = pick = null;
      turnKey = key;
    }
    const find = (id) => S.tokens.find((t) => t.id === id && !t.hidden);
    actor = f && !f.pending && find(f.active);
    battle.update(S,actor,sheetOf,[S.campaign.init.round,f?.active].join("/"));
    view.dirty = true;
    const who = f && [S.campaign.init.round, f.active].join('/');
    if (actor && who !== turn) {
      const me = actor.owner === S.me;
      announce(
        me ? 'Sua vez' : actor.owner ? 'Vez de ' + title(actor) : S.isGM ? title(actor) + ' age' : 'A Zona age',
        me,
      );
    }
    // a pending attack or defence is still the same turn: no new banner when it resolves
    turn = actor ? who : f ? turn : null;
    dock.hidden = !actor && !f?.pending;
    wrap.classList.toggle('tactical', !dock.hidden);
    if (f?.pending) dock.innerHTML = duel(S, f.pending, find);
    choices = [];
    reach.clear();
    chances = new Map();
    if (!actor) {
      target = null;
      moving = false;
      hover = pick = null;
      return;
    }
    const s = sheetOf(actor),
      b = f.turn[actor.id],
      mine = (S.isGM || actor.owner === S.me) && !!s?.attrs;
    const str = s?.attrs ? Math.max(0, s.attrs.str - s.dmg.str) : 0;
    const plate =
      `<header><span class="tx-name"><small>Rodada ${S.campaign.init.round}</small>${title(actor)}</span>` +
      (mine
        ? `<span class="tx-stats">` +
          `<span class="tx-ap" title="Ação"><em>Ação</em>${pips(1, b.action && !out(s) ? 1 : 0, 'act')}</span>` +
          `<span class="tx-ap" title="Manobras"><em>Manobra</em>${pips(Math.max(1, b.moves), b.moves, 'man')}</span>` +
          `<span class="tx-ap" title="Força"><em>Força</em>${pips(s.attrs.str, str, 'hp')}</span>` +
          (b.cover ? `<span class="tx-tag cover">${icon('cover')}${b.cover}</span>` : '') +
          (b.aim ? `<span class="tx-tag aim">${icon('aim')}+${b.aim}</span>` : '') +
          `</span>`
        : `<span class="tx-wait">${actor.owner ? 'Vez de outro mutante' : 'A Zona age…'}</span>`) +
      button('focus', 'Focar', { style: 'ghost', hint: 'Centralizar no personagem' }) +
      '</header>';
    if (!mine) {
      moving = false;
      hover = pick = null;
      dock.innerHTML = plate;
      return;
    }
    const held = b.heldBy || b.holds,
      canAct = b.action && !out(s) && !s.prone && !b.heldBy;
    terrain = sec ? effective(sec.tiles, cols, sec.walls, campGround(sec)) : '';
    const allowance = budget(b, out(s));
    normal = allowance.normal;
    const max = held || s.prone ? 0 : Math.min(allowance.max, sec?.moveLimit || 8);
    limit = max;
    if (!max) moving = false;
    if (moving) {
      full = reachable(terrain, cols, rows, actor, max);
      reach = new Map(full);
      for (const [k, n] of reach) {
        const [x, y] = k.split(',').map(Number);
        if (
          !n || (escapes(x, y) && (!b.action || out(s))) ||
          (!S.isGM && (S.map.dynamicLight || S.map.fog) && !revealed?.[k]) ||
          blockedBy(S.tokens, actor, x, y)
        )
          reach.delete(k);
      }
      if (pick && !reach.has(pick)) pick = null;
    } else pick = null;
    rating = sec ? coverAt(terrain, cols, actor) : 0;
    choices = canAct
      ? S.tokens
          .filter(
            (t) =>
              !t.hidden && t.id !== actor.id && f.turn[t.id] && (!held || t.id === held) && !out(sheetOf(t)),
          )
          .sort((a, b) => gap(actor, a) - gap(actor, b))
      : [];
    // the best chance against every possible target, shown over their heads
    for (const t of choices) {
      const d = range(gap(actor, t), f.scale);
      const clear = !sec || lineOfSight(terrain, cols, rows, actor.x, actor.y, t.x, t.y);
      const both = ['fight', 'shoot'].map(kind => forecast(s, b, d, kind, clear, f.turn[t.id].guarding));
      chances.set(t.id, { d, clear, both, best: Math.max(...both.map((x) => x.pct)) });
    }
    target = choices.find((t) => t.id === target?.id) || (!moving && choices.length === 1 ? choices[0] : null);
    const cost = !b.moves && b.action && !out(s);
    const locked = !!held || (!b.moves && !cost);
    const shot = weapon(s, 'shoot');
    const ready = shot && b.reload[shot.id];
    const picked = pick && costOf(reach.get(pick), pick);
    let hint = moving
      ? picked
        ? `<b>${reach.get(pick)} ${reach.get(pick) > 1 ? 'casas' : 'casa'} · ${picked.text}</b> ${picked.flee ? 'Teste de fuga · usa a ação' :
          [picked.act || !b.action || out(s) ? 'Sem ataque' : 'Ação disponível',
            b.aim && 'Perde a mira', b.cover && 'Sai do abrigo',
            sec && destinationCover(pick)].filter(Boolean).join(' · ')}`
        : `Escolha uma casa. <span class="tx-key man"></span>movimento <span class="tx-key act"></span>usa ação <span class="tx-key shield"></span>abrigo ${f.area && actor.owner ? '<span class="tx-key flee"></span>fuga' : ''}`
      : held
        ? 'Agarrão em andamento. Resolva em Detalhes.'
        : out(s)
          ? 'Fora de combate.'
          : canAct && choices.length
            ? 'Toque num inimigo para ver a chance de acerto.'
            : canAct
              ? 'Nenhum alvo à vista.'
              : 'Ação gasta. Mova-se ou passe o turno.';
    if (!moving && !target && f.last?.from === actor.id && find(f.last.to) && !b.action && !out(s))
      hint =
        title(find(f.last.to)) +
        ': ' +
        (f.last.hit ? (f.last.damage ? '−' + f.last.damage + ' Força' : 'bloqueou') : 'errou');
    let card = '';
    if (target) {
      const n = gap(actor, target),
        o = chances.get(target.id);
      const cover = f.turn[target.id].cover;
      card =
        `<div class="tx-target"><span class="tx-target-name">${title(target)}<small>${n} ${
          n === 1 ? 'casa' : 'casas'
        } · ${BANDS[o.d]}${f.turn[target.id].guarding ? ' · Defesa −2' : ''}${cover ? ' · abrigo ' + cover : ''}</small></span>` +
        o.both.map(strike).join('') +
        '</div>' +
        '<div class="tx-readout">Sucesso antes da defesa · '+(o.clear ? 'Visada livre' : 'Visada bloqueada')+
        (shot ? ' · Tiro '+(modifier(b,'shoot',o.d)>=0?'+':'')+modifier(b,'shoot',o.d)+' dados (distância e mira)' : '')+'</div>';
    }
    dock.innerHTML =
      plate + weaponStrip(s,b,shot,e) +
      (card || `<div class="tx-hint">${hint}</div>`) +
      '<footer>' +
      (moving
        ? button('move', 'Cancelar', { style: 'ghost', key: 'cancel', kbd: 'Esc' }) +
          button('go', picked ? (picked.flee ? picked.text : 'Ir · ' + picked.text) : 'Escolha a casa', {
            off: !picked,
            style: picked?.act ? 'end wide' : 'on wide',
            key: 'move',
            kbd: 'Enter',
          })
        : button('move', 'Mover', {
        off: !max,
        hint: max ? 'Até ' + max + ' casas' : 'Sem movimento',
        kbd: '1',
      }) +
      button('target', choices.length > 1 && target ? 'Próximo' : 'Alvo', {
        off: !choices.length,
        hint: choices.length + ' alvo(s)',
        kbd: '2',
      }) +
      (s.prone
        ? button('stand', 'Levantar', { off: locked, kbd: '3' })
        : ready
          ? button('ready', 'Recarregar', { off: locked, key: 'ready', kbd: '3' })
          : button('aim', b.aim ? 'Mira +' + b.aim : 'Mirar', { off: locked || !!b.aim || !shot, hint: 'Mirar · +'+(b.cover?2:1)+' dado(s) no disparo', kbd: '3' })) +
      button('guard', 'Defender', { key: 'guard', style: 'guard', off: !b.action || !!held || out(s),
        hint: 'Encerrar turno • −2 dados nos ataques até sua próxima vez', kbd: 'G' }) +
      button('cover', rating ? 'Abrigo ' + rating : 'Abrigo', {
        off: locked || (!rating && !!sec) || !!b.cover,
        hint: rating ? 'Abrigar-se atrás do obstáculo' : 'Fique colado a um obstáculo',
        kbd: '4',
      }) +
      (actor.owner && String(s.mutations || '').trim()
        ? button('mutate', 'Mutação', { style: 'mut', hint: 'Ativar uma mutação', kbd: '7' })
        : '') +
      button('more', 'Detalhes', { style: 'ghost', kbd: '5' }) +
      button('next', 'Passar', { style: 'end', hint: 'Encerrar o turno', kbd: '6' })) +
      '</footer>';
  }
  async function submit(event, data) {
    if (busy) return;
    busy = true;
    try {
      await send(event, data);
    } finally {
      busy = false;
    }
  }
  function go() {
    if (!pick || !reach.get(pick)) return;
    const [x, y] = pick.split(',').map(Number);
    moving = false;
    pick = null;
    render(state);
    submit('token:move', { id: actor.id, x, y, tactical: true });
  }
  addEventListener('keydown', (ev) => {
    if (dock.hidden || !actor || busy || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('#game.mv-open, dialog[open]'))
      return;
    const k = ev.key.toLowerCase();
    if (moving && k === 'escape') {
      ev.preventDefault();
      moving = false;
      pick = null;
      return render(state);
    }
    if (k === 'escape' && target) {
      target = null;
      battle.restore();
      return render(state);
    }
    if (moving && k === 'enter') {
      ev.preventDefault();
      return go();
    }
    const cmd = KEYS[k];
    const el = cmd && !moving && dock.querySelector(`[data-order="${cmd}"]:not(:disabled)`);
    if (!el) return;
    ev.preventDefault();
    el.click();
  });
  function focus(t) {
    battle.frame(actor,t);
  }
  dock.onclick = (ev) => {
    const cmd = ev.target.closest('button')?.dataset.order;
    if (!cmd || busy) return;
    if (cmd === 'more') return details();
    if (cmd === 'reaction')
      return document.dispatchEvent(new CustomEvent('cm:open', { detail: { tab: 'mut', who: state.me, target: state.me } }));
    if (quick[cmd]) return submit('mesa', { ...quick[cmd], id: state.table.fight.pending.id, seq: state.table.seq });
    if (!actor) return;
    if (cmd === 'guard') return submit('mesa', { op: 'guard', seq: state.table.seq });
    if (cmd === 'cover' && !rating && state.sector) return details();
    if (cmd === 'focus') return focus(actor);
    if (cmd === 'mutate')
      return document.dispatchEvent(
        new CustomEvent('cm:open', { detail: { tab: 'mut', who: actor.owner, target: target ? target.owner || target.id : null } }),
      );
    if (cmd === 'move') {
      moving = !moving;
      target = null;
      hover = pick = null;
      if (moving) {
        banner.classList.remove('show');
        focus(actor);
      }
      return render(state);
    }
    if (cmd === 'go') return go();
    if (cmd === 'target') {
      moving = false;
      target = choices[(choices.indexOf(target) + 1) % choices.length];
      focus(target);
      return render(state);
    }
    const b = state.table.fight.turn[actor.id];
    if (['fight', 'shoot'].includes(cmd) && !target) return;
    if (cmd === 'next' && b.action && !out(sheetOf(actor)) && !confirm('Passar o turno sem usar a ação?')) return;
    const z =
      cmd === 'next'
        ? { op: 'next' }
        : ['fight', 'shoot'].includes(cmd)
          ? { op: 'attack', kind: cmd, to: target.id }
          : { op: 'maneuver', kind: cmd, n: rating || undefined };
    if (z.op === 'maneuver' && !b.moves && !confirm('Usar sua ação para esta manobra?')) return;
    submit('mesa', { ...z, seq: state.table.seq });
  };

  // ---- drawing on the map, in world units (one square = 1) ----
  function shield(ctx, x, y, r, solid) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.8, y - r * 0.6);
    ctx.lineTo(x + r * 0.8, y + r * 0.05);
    ctx.quadraticCurveTo(x + r * 0.7, y + r * 0.75, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.7, y + r * 0.75, x - r * 0.8, y + r * 0.05);
    ctx.lineTo(x - r * 0.8, y - r * 0.6);
    ctx.closePath();
    ctx.fillStyle = solid ? '#d9b72b' : '#1e1913e6';
    ctx.strokeStyle = solid ? '#2b2205' : '#d9b72b';
    ctx.lineWidth = r * 0.22;
    ctx.fill();
    ctx.stroke();
  }
  // shields on the sides of a square that touch solid scenery (full = rating 5+)
  function sides(ctx, x, y, size) {
    for (const [dx, dy, n] of coverSides(terrain, state.map.cols, { x, y, size })) {
      shield(ctx, x + size / 2 + dx * (size / 2 - 0.08), y + size / 2 + dy * (size / 2 - 0.08), 0.15, n >= 5);
    }
  }
  function badge(ctx, z, x, y, text, fill, ink = '#14110d') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 / z, 1 / z);
    ctx.font = "15px 'Special Elite', monospace";
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#14110d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -11);
    ctx.lineTo(w / 2, -11);
    ctx.lineTo(w / 2, 7);
    ctx.lineTo(5, 7);
    ctx.lineTo(0, 13);
    ctx.lineTo(-5, 7);
    ctx.lineTo(-w / 2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, -1.5);
    ctx.restore();
  }
  const heat = (pct) => (pct >= 65 ? '#7fbf4a' : pct >= 35 ? '#d9b72b' : '#c4572a');

  view.tactics = {
    tick(now) {
      if (moving && reach.has(pick || hover) && !view.reducedMotion?.matches) view.dirty = true;
      return battle.tick(now);
    },
    route(from,to) {
      if (!actor || actor.id!==from.id || from.hidden || to.hidden || from.ride || from.veh) return;
      const {cols, rows} = state.map;
      const tiles = state.sector ? effective(state.sector.tiles,cols,state.sector.walls,campGround(state.sector)) : '';
      return path(to.x+','+to.y, reachable(tiles,cols,rows,from,8), from, tiles);
    },
    get moving() {
      return moving;
    },
    hover(w) {
      const cell = moving && w ? Math.floor(w.x / view.g) + ',' + Math.floor(w.y / view.g) : null;
      if (cell !== hover) {
        hover = cell;
        view.dirty = true;
      }
    },
    dragLimit(t) {
      if (state?.table?.fight?.fled?.includes(t.id)) return state.sector?.moveLimit ?? 4;
      return actor?.id === t.id ? limit : 0;
    },
    allowDrop(t, steps) {
      if (!state?.table?.fight || state.isGM || state.table.fight.fled?.includes(t.id)) return true;
      if (actor?.id !== t.id || !steps || steps > limit) {
        toast('Movimento indisponível neste turno.');
        return false;
      }
      return steps <= normal || confirm('Gastar a ação em movimento?');
    },
    tap(t, w) {
      if (!actor) return false;
      if (t && choices.some((o) => o.id === t.id)) {
        target = t;
        focus(t);
        moving = false;
        render(state);
        return true;
      }
      if (!moving || (t && t.id !== actor.id)) return false;
      const cell = Math.floor(w.x / view.g) + ',' + Math.floor(w.y / view.g);
      if (!reach.get(cell)) {
        toast('Escolha uma casa destacada.');
        return true;
      }
      // first touch shows the path and its cost, the second one walks
      if (pick === cell) go();
      else {
        pick = cell;
        render(state);
      }
      return true;
    },
    // under the tokens: walking range, cover and the line of fire
    draw(ctx, g) {
      const area = state?.table?.fight?.area;
      if (area) {
        const { left, top, right, bottom } = area;
        ctx.save();
        ctx.scale(g, g);
        ctx.fillStyle = '#ffae4010';
        ctx.strokeStyle = '#ffae40';
        ctx.lineWidth = 0.08;
        ctx.fillRect(left, top, right - left, bottom - top);
        ctx.strokeRect(left, top, right - left, bottom - top);
        ctx.strokeStyle = '#ffae4040';
        ctx.lineWidth = 0.025;
        ctx.beginPath();
        if (!moving) for (let x = left + 1; x < right; x++) {
          ctx.moveTo(x, top);
          ctx.lineTo(x, bottom);
        }
        if (!moving) for (let y = top + 1; y < bottom; y++) {
          ctx.moveTo(left, y);
          ctx.lineTo(right, y);
        }
        ctx.stroke();
        ctx.restore();
      }
      if (!actor) return;
      ctx.save();
      ctx.scale(g, g);
      if (moving) {
        for (const [k, n] of reach) {
          const [x, y] = k.split(',').map(Number);
          const flee = escapes(x, y);
          const far = n > normal || flee;
          ctx.fillStyle = flee ? '#ff653733' : far ? '#ffb53724' : '#fff7dc20';
          ctx.fillRect(x, y, 1, 1);
          // Draw the perimeter of each cost band once, leaving terrain visible.
          ctx.strokeStyle = flee ? '#ff8559' : far ? '#ffa535' : '#fff1cc';
          ctx.lineWidth = 0.055;
          ctx.beginPath();
          for (const [dx, dy] of [[1,0], [0,1], [-1,0], [0,-1]]) {
            const adjacent = reach.get((x + dx) + ',' + (y + dy));
            if (adjacent && (flee || (!escapes(x + dx, y + dy) && (far || adjacent <= normal)))) continue;
            const a = x + (1 + dx) / 2, b = y + (1 + dy) / 2;
            ctx.moveTo(a - dy / 2, b + dx / 2);
            ctx.lineTo(a + dy / 2, b - dx / 2);
          }
          ctx.stroke();
        }
        if (state.sector)
          for (const k of reach.keys()) {
            const [x, y] = k.split(',').map(Number);
            sides(ctx, x, y, actor.size);
          }
        if (hover && !reach.has(hover) && !pick) {
          const [x,y] = hover.split(',').map(Number);
          ctx.strokeStyle='#ee6550';
          ctx.lineWidth=.06;
          ctx.strokeRect(x+.08,y+.08,.84,.84);
        }
        const end = pick || hover;
        const n = end && reach.get(end);
        if (n) {
          const far = n > normal,
            color = costOf(n, end).flee ? '#ff8559' : far ? '#ffa535' : '#fff1cc',
            o = actor.size / 2;
          const steps = path(end);
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.09;
          ctx.setLineDash([0.22,0.10]);
          if (!view.reducedMotion?.matches) ctx.lineDashOffset = -performance.now()/480;
          ctx.strokeStyle = '#91dbeb';
          ctx.beginPath();
          steps.forEach(([x, y], i) => (i ? ctx.lineTo(x + o, y + o) : ctx.moveTo(x + o, y + o)));
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineDashOffset = 0;
          ctx.fillStyle = color;
          for (const [x, y] of steps.slice(1, -1)) {
            ctx.beginPath();
            ctx.arc(x + o, y + o, 0.09, 0, Math.PI * 2);
            ctx.fill();
          }
          const [x, y] = end.split(',').map(Number);
          ctx.strokeStyle = color;
          ctx.lineWidth = pick ? 0.1 : 0.06;
          ctx.strokeRect(x + 0.05, y + 0.05, actor.size - 0.1, actor.size - 0.1);
          ctx.beginPath();
          ctx.ellipse(x + o, y + actor.size * 0.86, actor.size * 0.34, actor.size * 0.13, 0, 0, Math.PI * 2);
          ctx.fillStyle = color + '88';
          ctx.fill();
          ctx.save();
          ctx.globalAlpha = .48;
          if (view.drawToken) {
            ctx.scale(1/g,1/g);
            view.drawToken({...actor,x,y,label:''},x*g,y*g,actor.size*g);
          } else {
          ctx.translate(x,y);
          ctx.scale(actor.size,actor.size);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(.5,.28,.13,0,Math.PI*2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(.22,.8);
          ctx.quadraticCurveTo(.25,.12,.78,.8);
          ctx.fill();
          }
          ctx.restore();
        }
      }
      if (state.sector && !moving) sides(ctx, actor.x, actor.y, actor.size);
      const ring = (t, color, w = 0.08) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.ellipse(t.x + t.size / 2, t.y + t.size * 0.86, t.size * 0.48, t.size * 0.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      };
      ring(actor, '#d9b72b');
      if (target) {
        // crosshair brackets around the chosen enemy
        const { x, y, size: z } = target,
          k = 0.28 * z,
          p = 0.06;
        ctx.strokeStyle = '#ff6a3d';
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        for (const [cx, cy, sx, sy] of [
          [x - p, y - p, 1, 1],
          [x + z + p, y - p, -1, 1],
          [x - p, y + z + p, 1, -1],
          [x + z + p, y + z + p, -1, -1],
        ]) {
          ctx.moveTo(cx, cy + sy * k);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx + sx * k, cy);
        }
        ctx.stroke();
        ring(target, '#c4572a', 0.1);
        ctx.setLineDash([0.16, 0.12]);
        ctx.strokeStyle = chances.get(target.id)?.clear === false ? '#a82222' : '#e8dcc4';
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        ctx.moveTo(actor.x + actor.size / 2, actor.y + actor.size / 2);
        ctx.lineTo(target.x + target.size / 2, target.y + target.size / 2);
        ctx.stroke();
      }
      ctx.restore();
    },
    // above the tokens: the chance to hit every enemy
    drawOver(ctx, g, z) {
      battle.health(ctx,g,z);
      if (!actor) return;
      ctx.save();
      ctx.scale(g, g);
      const end = moving && (pick || hover),
        n = end && reach.get(end);
      if (n) {
        const [x, y] = end.split(',').map(Number),
          c = costOf(n, end);
        badge(ctx, z * g, x + actor.size / 2, y - 0.12, n + ' · ' + c.text.toUpperCase(),
          c.flee ? '#ff8559' : c.act ? '#ffa535' : '#fff1cc');
        const fight = state.table.fight, turn = fight.turn[actor.id];
        if (!c.act && turn.action) {
          if (!previews.has(end)) {
            const from = { ...actor, x, y };
            const { cols, rows } = state.map;
            const after = { ...turn, aim: 0, cover: 0 };
            previews.set(end, choices.map(t => {
              const d = range(gap(from, t), fight.scale);
              const clear = !state.sector || lineOfSight(terrain, cols, rows, x, y, t.x, t.y);
              const best = Math.max(...['fight', 'shoot'].map(kind =>
                forecast(sheetOf(actor), after, d, kind, clear, fight.turn[t.id].guarding).pct));
              return { t, best };
            }));
          }
          for (const { t, best } of previews.get(end)) {
            if (!best) continue;
            ctx.save();
            ctx.strokeStyle='#fffae7ad';
            ctx.lineWidth=1.4/(z*g);
            ctx.beginPath();
            ctx.moveTo(x+actor.size/2,y+actor.size/2);
            ctx.lineTo(t.x+t.size/2,t.y+t.size/2);
            ctx.stroke();
            ctx.restore();
            badge(ctx,z*g,t.x+t.size/2,t.y-.22,best+'%','#fff2d6');
          }
        }
      }
      if (moving) return ctx.restore();
      for (const t of choices) {
        const o = chances.get(t.id);
        if (!o) continue;
        const text = o.best ? o.best + '%' : '—';
        const sel = target?.id === t.id;
        badge(ctx, z * g, t.x + t.size / 2, t.y - 0.18, text, sel ? heat(o.best) : '#e8dcc4');
      }
      const where = hover && moving ? null : actor;
      if (where && state.table.fight.turn[actor.id].cover)
        badge(ctx, z * g, actor.x + actor.size / 2, actor.y - 0.18, '⛨ ' + state.table.fight.turn[actor.id].cover, '#d9b72b');
      ctx.restore();
    },
  };
  return { render };
}
