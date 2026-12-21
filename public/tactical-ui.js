import { faceCamera } from './world3d/projection.js';
import { VEHICLES, canGo, sail } from './vehicles-data.js';
import { canTraverse, tierAt, isCovil, heightAtCell } from './saurian-height.js';
import { loadout, recap, say } from './combat-panel.js';
import { battleView, weaponStrip } from './battle-view.js';
// The turn dock and map overlays for a conflict: where you can walk, which
// squares give cover, and the odds of each attack shown with the Mutant dice.
// All rules are checked again on the server; this file only forecasts.
import { vehicleTerrain, fits, reachable, blockedBy, effective, campGround, attackObstruction } from '/shared/sector-rules.js';
import { weapon } from './combat-stats.js';
import { attackRange, elevationNote, budget, coverAt, coverSides, gap, modifier, odds } from './tactics.js';

const BANDS = ['Braço', 'Perto', 'Curto', 'Longo'];
const out = (s) =>
  s?.status === 'Acabado' || (s?.attrs && Object.keys(s.attrs).some((k) => s.attrs[k] <= s.dmg[k]));

import { combatIcon as icon } from './field-art.js';
const compact = { guard:'Defesa', more:'Mais', ready:'Carga', mutate:'Mutar', stand:'Erguer', cover:'Abrigo' };
const button = (id, label, { off = false, style = '', key = id, hint = '', kbd = '' } = {}) =>
  `<button type="button" data-order="${id}" class="tx-btn ${style}" ${off ? 'disabled' : ''} ${
    hint ? `title="${hint}"` : ''
  }><span class="tx-ico">${icon(key)}</span><span class="tx-lbl" ${compact[id] ? 'data-short="'+compact[id]+'"' : ''}>${label}</span>${
    kbd ? `<kbd>${kbd}</kbd>` : ''
  }</button>`;
// keys for the command row; arrows and WASD stay with walking
const KEYS = { 1: 'move', 2: 'target', 3: 'aim', 4: 'cover', 5: 'more', 6: 'next', 7: 'mutate', 8: 'weapon', g: 'guard', m: 'mutate', q: 'fight', e: 'shoot', tab: 'target' };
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
function forecast(s, b, aim, kind, blocked, guarding) {
  const shot = kind === 'shoot',
    tool = b.holds ? null : weapon(s, kind, b);
  const base = Math.max(0, s.attrs[shot ? 'agi' : 'str'] - s.dmg[shot ? 'agi' : 'str']),
    skill = (s.skills[kind] || 0) + modifier(b, kind, aim.d) + aim.bonus - (guarding ? 2 : 0),
    gear = tool?.bonus || 0;
  const why = blocked
    ? 'Sem linha de visão'
    : !shot && aim.steep
      ? 'Desnível acima de 1'
    : shot && (!tool || b.holds)
      ? 'Sem arma de tiro'
      : aim.d > ['arm', 'near', 'short', 'long'].indexOf(tool?.range || 'arm')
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
function strike(f, shifted) {
  const name = f.kind === 'shoot' ? say('Atirar','Fire') : f.tool ? say('Lutar','Melee') : say('Punho','Fist');
  const heat = f.pct >= 65 ? 'good' : f.pct >= 35 ? 'fair' : 'poor';
  return `<button type="button" data-order="${f.kind}" class="tx-strike ${f.why ? '' : heat}" title="Tecla ${shifted ? 'Shift+' : ''}${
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
  const wrap = view.c.closest('#mapwrap') || view.c.parentElement,
    dock = document.createElement('section');
  dock.id = 'tactics';
  dock.dataset.noi18n = '';
  dock.hidden = true;
  wrap.append(dock);
  const battle = battleView(view,dock,e);
  function explain(ev) {
    const btn=ev.target.closest('button[data-order]');
    const tip=dock.querySelector('.tx-tip');
    if (!tip || !btn) return;
    const cmd=btn.dataset.order;
    const b=state.table.fight.turn[actor.id];
    const cost=b.moves ? say('1 manobra','1 maneuver') : say('1 ação','1 action');
    const info={
      move:say('Escolha uma casa para ver rota e custo','Select a tile to see path and cost'),
      target:say('Compare alcance, dados e dano','Compare range, dice and damage'),
      fight:say('Lutar · 1 ação','Melee · 1 action'),
      shoot:say('Atirar · 1 ação','Shoot · 1 action'),
      ready:say('Preparar equipamento','Ready equipment')+' · '+cost,
      stand:say('Ficar de pé','Stand up')+' · '+cost,
      aim:btn.title+' · '+cost, cover:btn.title+' · '+cost,
      more:say('Itens, manobras e dados','Items, maneuvers and dice'),
      next:say('Encerrar turno e perder ações restantes','End turn and lose unused actions')
    };
    tip.textContent=(btn.disabled?say('Indisponível · ','Unavailable · '):'')+(btn.querySelector('.tx-why')?.textContent || info[cmd] || btn.title || btn.textContent);
  }
  for(const event of ['pointerover','focusin','pointerdown']) dock.addEventListener(event,explain);
  let state,
    actor,
    body,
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
    walkingTiles = '',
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
  function path(cell, fullMap = full, origin = body, tiles = isCovil(state.sector) ? walkingTiles : terrain) {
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
          ((isCovil(state.sector) && VEHICLES[origin.veh?.kind]?.water) ||
            ((a === x || b === y || (open(a, y) && open(x, b))) &&
              canTraverse(state.sector, a, b, x, y, origin.size))))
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
    return actor.owner && a && (x < a.left || y < a.top || x + body.size > a.right || y + body.size > a.bottom);
  }
  function destinationCover(cell) {
    const [x, y] = cell.split(',').map(Number);
    const value = coverAt(terrain, state.map.cols, { x, y, size: actor.size });
    const cover = value ? 'Abrigo ' + value + ' disponível' : 'Exposto';
    if (!isCovil(state.sector)) return cover;
    const offset = Math.floor(body.size / 2);
    const tier = (a,b) => tierAt(state.sector, a + offset, b + offset);
    const delta = tier(x,y) - tier(body.x,body.y);
    return delta ? (delta > 0 ? '↑' : '↓') + Math.abs(delta) + ' · ' + cover : cover;
  }
  function costOf(n, cell) {
    if (escapes(...cell.split(',').map(Number))) return { text: 'Tentar fugir', act: true, flee: true };
    const b = state.table.fight.turn[actor.id],
      { size, free } = budget(b, false, !!body.veh);
    const m = Math.max(0, Math.ceil((n - free) / size));
    if (n > normal) return { text: b.moves ? 'Manobra + ação' : '1 ação', act: true };
    return { text: m ? m + (m > 1 ? ' manobras' : ' manobra') : 'Sem custo', act: false };
  }
  const sheetOf = (t) => (t.owner ? state.sheets[t.owner] : state.table.npc[t.id]);
  const title = (t) => e(t.label || sheetOf(t)?.name || 'Mutante');
  // Use the same origin, terrain trace and height bonus when comparing a
  // prospective move as when choosing a target for an immediate attack.
  function chancesFrom(from, t, turn) {
    const { sector, map, table: { fight } } = state;
    const aim = attackRange(sector, from, t, fight.scale);
    const blocked = attackObstruction(sector, terrain, map.cols, map.rows, from, t);
    const both = ['fight', 'shoot'].map(kind =>
      forecast(sheetOf(actor), turn, aim, kind, blocked, fight.turn[t.id].guarding));
    return { ...aim, blocked, both, best: Math.max(...both.map(x => x.pct)) };
  }

  let quick = {}, choosing=false, remote, expiry, previousPosition, publishTimer;
  function publish() {
    clearTimeout(publishTimer);
    if (!actor || actor.owner !== state.me) return;
    const data = {actor:actor.id, seq:state.table.seq, fight:state.table.fight.id,
      cell:moving ? pick || (reach.has(hover) ? hover : null) : null,
      target:!moving && !choosing ? target?.id : null,
      command:choosing ? 'weapon' : moving ? 'move' : null};
    publishTimer=setTimeout(()=>view.shareCombat?.(data),65);
  }
  function invalid(cell) {
    const [x,y]=cell.split(',').map(Number), {cols,rows,fog,dynamicLight,revealed}=state.map;
    if (!state.isGM && (fog || dynamicLight) && !revealed?.[cell]) return say('Sem visibilidade','Not visible');
    if (!fits(terrain,cols,rows,x,y,actor.size)) return say('Terreno bloqueado','Blocked terrain');
    if (blockedBy(state.tokens,body,x,y)) return say('Casa ocupada','Occupied');
    if (isCovil(state.sector) && !full.has(cell) && Math.max(Math.abs(x-body.x),Math.abs(y-body.y)) === 1 &&
        !canTraverse(state.sector,body.x,body.y,x,y,body.size))
      return say('Desnível · use a escada','Ledge · use the steps');
    if (escapes(x,y) && !state.table.fight.turn[actor.id].action) return say('Fuga exige uma ação','Escape needs an action');
    return say('Fora do alcance','Out of reach');
  }
  function duel(S, q, find) {
    const react = q.step === 'react', guard = q.step === 'guard';
    const from = find(q.from), to = find(q.to);
    const unit = react || guard ? to : from;
    const name = t => t ? title(t) : 'Oponente';
    const reaction = to?.owner === S.me ? button('reaction', 'Mutação', { style: 'mut', key: 'mutate' }) : '';
    const pair = '<header><b>' + name(from) + ' → ' + name(to) + '</b>' +
      (q.altitude ? '<small>' + e(q.altitude) + '</small>' : '') + reaction + '</header>';
    if (!S.isGM && unit?.owner !== S.me) return pair + '<div class="tx-hint">Aguardando ' + name(unit) + '…</div>';
    let hint, actions;
    if (react) {
      hint = S.table.fight.turn[q.to].action ? 'Defender usa uma ação. Você mantém a manobra.' : 'Defender usa a ação da próxima rodada.';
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
    const changed = key !== turnKey;
    if (changed) {
      choosing=false;
      remote=null;
      previousPosition=null;
      target = null;
      moving = false;
      hover = pick = null;
      turnKey = key;
    }
    const find = (id) => S.tokens.find((t) => t.id === id && !t.hidden);
    actor = f && !f.pending && find(f.active);
    battle.update(S,actor || find(f?.active),sheetOf,[S.campaign.init.round,f?.active].join("/"));
    if (changed && f?.pending) {
      const a=find(f.pending.from), t=find(f.pending.to);
      if (a || t) queueMicrotask(()=>{ if (state.table.fight?.pending?.id===f.pending.id) battle.follow(a||t,t||a); });
    }
    if (actor) {
      const pos=actor.x+','+actor.y;
      if (previousPosition && previousPosition!==pos) {
        remote=null;
        if (actor.owner!==S.me) battle.follow(actor);
      }
      previousPosition=pos;
    }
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
    if (f?.pending) dock.innerHTML = duel(S, f.pending, find)+recap(S,e);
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
      button('focus', mine ? 'Focar' : say('Seguir','Follow'), { style: 'ghost', hint: 'Centralizar no personagem' }) +
      '</header>';
    if (remote?.seq !== S.table.seq) remote=null;
    if (!mine && (!remote || !s?.attrs)) {
      moving=false;
      hover=pick=target=null;
      dock.innerHTML=plate+recap(S,e);
      return;
    }
    if (!mine) {
      moving=!!remote.cell || remote.command==='move';
      pick=remote.cell;
      hover=null;
      target=find(remote.target);
    }
    const held = b.heldBy || b.holds,
      canAct = b.action && !out(s) && !s.prone && !b.heldBy;
    terrain = sec ? effective(sec.tiles, cols, sec.walls, campGround(sec)) : '';
    body = find(actor.ride) || actor;
    const passenger = actor.ride && (body.veh?.driver !== actor.id || !canGo(body));
    const allowance = budget(b, out(s), !!body.veh);
    normal = allowance.normal;
    const max = held || s.prone || passenger ? 0 : Math.min(allowance.max, body.veh ? 12 : sec?.moveLimit || 8);
    limit = max;
    if (!max) moving = false;
    if (max) {
      walkingTiles = body.veh ? terrain : vehicleTerrain(terrain, cols, S.tokens, body);
      full = sec && VEHICLES[body.veh?.kind]?.water
        ? sail(sec.tiles,cols,rows,body,max)
        : reachable(walkingTiles, cols, rows, body, max, sec);
      reach = new Map(full);
      for (const [k, n] of reach) {
        const [x, y] = k.split(',').map(Number);
        if (
          !n || (escapes(x, y) && (!b.action || out(s))) ||
          (!S.isGM && (S.map.dynamicLight || S.map.fog) && !revealed?.[k]) ||
          blockedBy(S.tokens, body, x, y)
        )
          reach.delete(k);
      }
      if (!moving || (pick && !reach.has(pick))) pick = null;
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
    for (const t of choices) chances.set(t.id, chancesFrom(actor, t, b));
    target = choices.find((t) => t.id === target?.id) || (!moving && choices.length === 1 ? choices[0] : null);
    if (view.world?.covil && changed && mine && target) {
      // The single eligible target is selected without a click. Frame both
      // ends of the shot once the expanded attack panel has its final size.
      queueMicrotask(() => { if (state === S && actor && target) battle.follow(actor,target); });
    }
    if (!mine) {
      const label = moving ? (pick ? reach.get(pick)+' · '+costOf(reach.get(pick),pick).text : say('Planejando movimento','Planning movement')) :
        remote.command==='weapon' ? say('Escolhendo arma','Choosing weapon') : remote.target && target ? '→ '+title(target) : '';
      if (!remote.target) target=null;
      dock.innerHTML=plate+'<div class="tx-hint">'+label+'</div>'+recap(S,e);
      return;
    }
    if (choosing) {
      dock.innerHTML=plate+loadout(s,b,e)+'<footer>'+button('cancel','Cancelar',{kbd:'Esc'})+'</footer>';
      return;
    }
    const cost = !b.moves && b.action && !out(s);
    const locked = !!held || (!b.moves && !cost);
    const shot = weapon(s, 'shoot', b);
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
      const elevation = o.bonus ? `<strong class="tx-height ${o.bonus > 0 ? 'high' : 'low'}">${elevationNote(o)}</strong>` : '';
      const sight = !o.blocked ? 'Visada livre' : isCovil(sec) ? o.blocked : 'Visada bloqueada';
      card =
        `<div class="tx-target"><span class="tx-target-name">${title(target)}<small>${n} ${
          n === 1 ? 'casa' : 'casas'
        } · ${BANDS[o.d]}${f.turn[target.id].guarding ? ' · Defesa −2' : ''}${cover ? ' · abrigo ' + cover : ''}</small></span>` +
        o.both.map(f => strike(f, view.world?.covil)).join('') +
        '</div>' +
        '<div class="tx-readout">'+elevation+'Sucesso antes da defesa · '+sight+
        (shot ? ' · Tiro '+(modifier(b,'shoot',o.d)>=0?'+':'')+modifier(b,'shoot',o.d)+' dados (distância e mira)' : '')+'</div>';
    }
    dock.innerHTML =
      plate + weaponStrip(s,b,shot || weapon(s,'fight',b),e) +
      (card || `<div class="tx-hint">${hint}</div>`) +
      (moving ? '' : '<div class="tx-tip" aria-live="polite">'+say('Selecione um comando para ver o custo','Select a command to see its cost')+'</div>') +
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
      (f.id ? button('weapon',say('Arma','Weapon'),{key:'fight',kbd:'8',off:!!held || out(s),hint:say('Trocar arma · 1 ação · sem ataque','Switch weapon · 1 action · no attack')}) : '') +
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
      '</footer>'+recap(S,e);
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
    const cost=costOf(reach.get(pick),pick);
    if (cost.act && !cost.flee && !confirm(say('Gastar a ação em movimento?','Spend your action on movement?'))) return;
    moving = false;
    pick = null;
    render(state);
    submit('token:move', { id: actor.id, x, y, tactical: true, seq:state.table.seq, origin:[actor.x,actor.y] });
  }
  addEventListener('keydown', (ev) => {
    if (dock.hidden || !actor || busy || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('#game.mv-open, dialog[open]'))
      return;
    const k = ev.key.toLowerCase();
    // Keep Q/E safe for rotating the island even when a target is selected.
    if (view.world?.covil && (k === 'q' || k === 'e') && (!ev.shiftKey || ev.repeat)) return;
    if (choosing && k==='escape') { choosing=false; render(state); publish(); return; }
    if (actor.owner!==state.me && !state.isGM) return;
    if (moving && k === 'escape') {
      ev.preventDefault();
      moving = false;
      pick = null;
      publish();
      return render(state);
    }
    if (k === 'escape' && target) {
      target = null;
      battle.restore(); publish();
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
  dock.addEventListener('click',()=>queueMicrotask(publish));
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
    if (cmd === 'focus') return battle.resume(actor,target || actor);
    if (cmd==='weapon' || cmd==='cancel') {
      choosing=cmd==='weapon';
      return render(state);
    }
    if (cmd==='swap') {
      const item=sheetOf(actor).items.find(i=>i.id===ev.target.closest('button').dataset.item);
      if (!item || !confirm(say('Trocar por ','Switch to ')+(item.pt||item.name)+say(' por 1 ação?',' for 1 action?'))) return;
      choosing=false;
      render(state);
      return submit('mesa',{op:'maneuver',kind:'equip',slot:item.slot || 'main',item:item.id,seq:state.table.seq});
    }
    if (cmd === 'mutate')
      return document.dispatchEvent(
        new CustomEvent('cm:open', { detail: { tab: 'mut', who: actor.owner, target: target ? target.owner || target.id : null } }),
      );
    if (cmd === 'move') {
      moving = !moving;
      const frameWith = matchMedia("(max-height:500px)").matches && target ? target : actor;
      target = null;
      hover = pick = null;
      if (moving) {
        banner.classList.remove('show');
        queueMicrotask(() => { if (moving && actor) focus(frameWith); });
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
    if (['shoot','fight'].includes(cmd) && actor.owner && target.owner &&
        !confirm(say('Atacar outro jogador?','Attack a fellow player?'))) return;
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
  // Keep the square coordinates for all legality checks. Only the drawing
  // coordinates are lifted, so the same path works at all four camera angles.
  function tile(x, y, size = 1) {
    if (!view.world?.covil) return { x, y };
    return view.raised(x,y,heightAtCell(state.sector,x+size/2,y+size/2));
  }
  function aimLine(ctx, a, b) {
    const centre = t => view.world?.covil
      ? view.tokenAnchor(t,.64,t.id && view.glidePos(t.id) || t)
      : { x:t.x+t.size/2, y:t.y+t.size/2 };
    const start = centre(a), end = centre(b);
    ctx.moveTo(start.x,start.y);
    ctx.lineTo(end.x,end.y);
  }
  function overhead(ctx, unit, t, text, fill) {
    const at = view.world?.covil ? view.tokenAnchor(t,1.28,view.glidePos(t.id) || t)
      : {x:t.x+t.size/2, y:t.y};
    badge(ctx,unit,at.x,at.y,text,fill,-24);
  }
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
    const at = tile(x,y,size);
    for (const [dx, dy, n] of coverSides(terrain, state.map.cols, { x, y, size })) {
      shield(ctx, at.x + size / 2 + dx * (size / 2 - 0.08), at.y + size / 2 + dy * (size / 2 - 0.08), 0.15, n >= 5);
    }
  }
  function badge(ctx, z, x, y, text, fill, offset = 0) {
    ctx.save();
    if (view.world?.covil) faceCamera(ctx,x,y);
    else ctx.translate(x, y);
    ctx.scale(1 / z, 1 / z);
    ctx.translate(0,offset);
    ctx.font = "700 17px 'Field Barlow', sans-serif";
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = '#0c0d10ee';
    ctx.strokeStyle = fill;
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
    ctx.fillStyle = '#fff6e2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, -1.5);
    ctx.restore();
  }
  const heat = (pct) => (pct >= 65 ? '#7fbf4a' : pct >= 35 ? '#d9b72b' : '#c4572a');

  view.tactics = {
    observe(data) {
      const f=state?.table.fight;
      if (!actor || !f || actor.owner===state.me || data.fight!==f.id ||
          data.seq!==state.table.seq || actor.id!==data.actor || data.x!==actor.x || data.y!==actor.y) return;
      if (state.isGM) {
        const unit=state.tokens.find(t=>t.id===data.target);
        if (unit) battle.follow(actor,unit);
        if (data.cell) {
          const [x,y]=data.cell.split(',').map(Number);
          battle.follow(actor,{x,y,size:actor.size});
        }
        return;
      }
      remote=data;
      render(state);
      if (target) battle.follow(actor,target);
      else if (!pick) battle.follow(actor);
      if (pick) {
        const [x,y]=pick.split(',').map(Number);
        battle.follow(actor,{x,y,size:actor.size});
      }
      clearTimeout(expiry);
      expiry=setTimeout(()=>{if(remote===data){ remote=null; render(state); }},8000);
    },
    resize() { if (actor && !dock.hidden) battle.follow(actor,target || actor); },
    tick(now) {
      if (moving && reach.has(pick || hover) && !view.reducedMotion?.matches) view.dirty = true;
      return battle.tick(now);
    },
    route(from,to) {
      if (!actor || actor.id!==from.id || from.hidden || to.hidden || from.ride || from.veh) return;
      const {cols, rows} = state.map;
      const tiles = state.sector ? effective(state.sector.tiles,cols,state.sector.walls,campGround(state.sector)) : '';
      const floor=vehicleTerrain(tiles,cols,state.tokens,from);
      return path(to.x+','+to.y, reachable(floor,cols,rows,from,8,state.sector), from, floor);
    },
    get targetId() {
      return !moving && target?.id;
    },
    get moving() {
      return moving && (state.isGM || actor?.owner===state.me);
    },
    hover(w) {
      const cell = moving && w ? Math.floor(w.x / view.g) + ',' + Math.floor(w.y / view.g) : null;
      if (cell !== hover) {
        hover = cell; publish();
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
      if (!actor || (!state.isGM && actor.owner!==state.me)) return false;
      queueMicrotask(publish);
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
        toast(invalid(cell));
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
      if (area && view.world?.covil) {
        const {left,top,right,bottom}=area;
        ctx.save();
        ctx.scale(g,g);
        ctx.strokeStyle='#ffae40';
        ctx.lineWidth=.08;
        ctx.beginPath();
        function edge(x,y,dx,dy) {
          const at=tile(x,y);
          const cx=at.x+(1+dx)/2, cy=at.y+(1+dy)/2;
          ctx.moveTo(cx-dy/2,cy+dx/2);
          ctx.lineTo(cx+dy/2,cy-dx/2);
        }
        for (let x=left;x<right;x++) {
          edge(x,top,0,-1);
          edge(x,bottom-1,0,1);
        }
        for (let y=top;y<bottom;y++) {
          edge(left,y,-1,0);
          edge(right-1,y,1,0);
        }
        ctx.stroke();
        ctx.restore();
      } else if (area) {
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
      if (!moving && !choosing && reach.size) {
        ctx.fillStyle='#fff3c512';
        for (const [cell,n] of reach) {
          if (n>normal) continue;
          const [x,y]=cell.split(',').map(Number);
          const at = tile(x,y);
          if (!escapes(x,y)) ctx.fillRect(at.x,at.y,1,1);
        }
      }
      if (moving) {
        for (const [k, n] of reach) {
          const [x, y] = k.split(',').map(Number);
          const flee = escapes(x, y);
          const far = n > normal || flee;
          ctx.fillStyle = flee ? '#ff653733' : far ? '#ffb53724' : '#fff7dc20';
          const at = tile(x,y);
          ctx.fillRect(at.x, at.y, 1, 1);
          // Draw the perimeter of each cost band once, leaving terrain visible.
          ctx.strokeStyle = flee ? '#ff8559' : far ? '#ffa535' : '#fff1cc';
          ctx.setLineDash(far ? [0.18,0.07] : []);
          ctx.lineWidth = 0.055;
          ctx.beginPath();
          for (const [dx, dy] of [[1,0], [0,1], [-1,0], [0,-1]]) {
            const adjacent = reach.get((x + dx) + ',' + (y + dy));
            const ledge = view.world?.covil && tierAt(state.sector,x,y)!==tierAt(state.sector,x+dx,y+dy);
            if (!ledge && adjacent && (flee || (!escapes(x + dx, y + dy) && (far || adjacent <= normal)))) continue;
            const a = at.x + (1 + dx) / 2, b = at.y + (1 + dy) / 2;
            ctx.moveTo(a - dy / 2, b + dx / 2);
            ctx.lineTo(a + dy / 2, b - dx / 2);
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
        if (state.sector)
          for (const k of reach.keys()) {
            const [x, y] = k.split(',').map(Number);
            sides(ctx, x, y, body.size);
          }
        if (hover && !reach.has(hover) && !pick) {
          const [x,y] = hover.split(',').map(Number);
          ctx.strokeStyle='#ee6550';
          ctx.lineWidth=.06;
          const at = tile(x,y);
          ctx.strokeRect(at.x+.08,at.y+.08,.84,.84);
        }
        const end = pick || hover;
        const n = end && reach.get(end);
        if (n) {
          const far = n > normal,
            color = costOf(n, end).flee ? '#ff8559' : far ? '#ffa535' : '#fff1cc',
            o = body.size / 2;
          const steps = path(end).map(([x,y])=>tile(x,y,body.size));
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.09;
          ctx.setLineDash([0.22,0.10]);
          if (!view.reducedMotion?.matches) ctx.lineDashOffset = -performance.now()/480;
          ctx.strokeStyle = '#91dbeb';
          ctx.beginPath();
          steps.forEach(({x, y}, i) => (i ? ctx.lineTo(x + o, y + o) : ctx.moveTo(x + o, y + o)));
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineDashOffset = 0;
          ctx.fillStyle = color;
          for (const {x, y} of steps.slice(1, -1)) {
            ctx.beginPath();
            ctx.arc(x + o, y + o, 0.09, 0, Math.PI * 2);
            ctx.fill();
          }
          const {x,y} = steps.at(-1);
          ctx.strokeStyle = color;
          ctx.lineWidth = pick ? 0.1 : 0.06;
          ctx.strokeRect(x + 0.05, y + 0.05, body.size - 0.1, body.size - 0.1);
          ctx.beginPath();
          ctx.ellipse(x + o, y + actor.size * 0.86, actor.size * 0.34, actor.size * 0.13, 0, 0, Math.PI * 2);
          ctx.fillStyle = color + '88';
          ctx.fill();
          ctx.save();
          ctx.globalAlpha = .48;
          if (!view.world?.covil && view.drawToken && !body.veh) {
            ctx.scale(1/g,1/g);
            view.drawToken({...actor,x,y,label:''},x*g,y*g,actor.size*g);
          } else {
            if (view.world?.covil) {
              faceCamera(ctx,x+o,y+o);
              ctx.translate(-o,-body.size);
            } else ctx.translate(x,y);
            ctx.scale(body.size,body.size);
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
        if (view.world?.covil) {
          const at = view.tokenAnchor(t,0,view.glidePos(t.id) || t);
          ctx.arc(at.x,at.y,t.size*.48,0,Math.PI*2);
        } else ctx.ellipse(t.x + t.size / 2, t.y + t.size * 0.86, t.size * 0.48, t.size * 0.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      };
      ring(actor, '#d9b72b');
      if (target) {
        // crosshair brackets around the chosen enemy
        const z = target.size, {x,y} = tile(target.x,target.y,z),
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
        ctx.strokeStyle = chances.get(target.id)?.blocked ? '#a82222' : '#e8dcc4';
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        aimLine(ctx,actor,target);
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
      if (end && !n) {
        const [x,y]=end.split(',').map(Number);
        const at = tile(x,y);
        badge(ctx,z*g,at.x+.5,at.y+.5,'× '+invalid(end),'#ff8559');
      }
      if (n) {
        const [x, y] = end.split(',').map(Number),
          c = costOf(n, end);
        const at = tile(x,y,body.size);
        badge(ctx, z*g, at.x + body.size / 2, at.y + body.size * (view.world?.covil ? .5 : 1), n + ' · ' + c.text.toUpperCase(),
          c.flee ? '#ff8559' : c.act ? '#ffa535' : '#fff1cc', view.world?.covil ? 22 + .36*body.size*z*g : 20);
        const fight = state.table.fight, turn = fight.turn[actor.id];
        if (!c.act && turn.action) {
          if (!previews.has(end)) {
            const from = { ...actor, x, y };
            const after = { ...turn, aim: 0, cover: 0 };
            previews.set(end, choices.map(t => ({ t, ...chancesFrom(from, t, after) })));
          }
          for (const { t, best } of previews.get(end)) {
            if (!best) continue;
            ctx.save();
            ctx.strokeStyle='#fffae7ad';
            ctx.lineWidth=1.4/(z*g);
            ctx.beginPath();
            aimLine(ctx,{x,y,size:actor.size},t);
            ctx.stroke();
            ctx.restore();
            overhead(ctx,z*g,t,best+'%','#fff2d6');
          }
        }
      }
      if (moving) return ctx.restore();
      for (const t of choices) {
        const o = chances.get(t.id);
        if (!o) continue;
        const text = o.best ? o.best + '%' : '—';
        const sel = target?.id === t.id;
        overhead(ctx, z * g, t, text, sel ? heat(o.best) : '#e8dcc4');
      }
      const where = hover && moving ? null : actor;
      if (where && state.table.fight.turn[actor.id].cover)
        overhead(ctx, z * g, actor, '⛨ ' + state.table.fight.turn[actor.id].cover, '#d9b72b');
      ctx.restore();
    },
  };
  return { render };
}
