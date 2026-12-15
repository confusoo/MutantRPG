import { reachable, blockedBy, effective, campGround, lineOfSight } from '/shared/sector-rules.js';
import { weapon } from './combat-stats.js';
import { budget, coverAt, gap, range, modifier, odds } from './tactics.js';

const out = (s) =>
  s?.status === 'Acabado' || (s?.attrs && Object.keys(s.attrs).some((k) => s.attrs[k] <= s.dmg[k]));
const button = (id, label, disabled = false, style = '') =>
  `<button data-order="${id}" class="${style}" ${disabled ? 'disabled' : ''}>${label}</button>`;

function attack(s, b, d, kind, clear) {
  const shot = kind === 'shoot',
    tool = b.holds ? null : weapon(s, kind);
  const attr = shot ? 'agi' : 'str',
    mod = modifier(b, kind, d);
  const base = s.attrs[attr] - s.dmg[attr],
    skill = s.skills[kind] + mod,
    gear = tool?.bonus || 0;
  const pct = Math.round(100 * odds(base, skill, gear));
  const why = !clear
    ? 'Bloqueado'
    : shot && (!tool || b.holds)
      ? 'Sem arma'
      : d > ['arm', 'near', 'short', 'long'].indexOf(tool?.range || 'arm')
        ? 'Distante'
        : shot && b.reload[tool.id]
          ? 'Preparar'
          : shot &&
              ((tool.ammo && !s.res.bullets) ||
                (tool.key === 'bow' && tool.doses === 0) ||
                (tool.key === 'flamer' && !s.res.booze))
            ? 'Sem carga'
            : '';
  const pool = why
    ? ''
    : '<small>' + base + ' ATR ' + (skill < 0 ? '−' : '') + Math.abs(skill) + ' PER ' + gear + ' EQ</small>';
  return button(kind, (shot ? 'Atirar' : 'Lutar') + ' · ' + (why || pct + '%') + pool, !!why, 'strike');
}

export function initTactics({ mapView: view, send, e, toast, details }) {
  const wrap = view.c.parentElement,
    dock = document.createElement('section');
  dock.id = 'tactics';
  dock.dataset.noi18n = '';
  dock.hidden = true;
  wrap.append(dock);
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
    limit = 0;
  function render(S) {
    state = S;
    const f = S.table.fight,
      sec = S.sector,
      { cols, rows, revealed } = S.map;
    const key = f && [S.campaign.init.round, f.active, f.pending?.id].join('/');
    if (key !== turnKey) {
      target = null;
      moving = false;
      turnKey = key;
    }
    const find = (id) => S.tokens.find((t) => t.id === id && !t.hidden);
    actor = f && !f.pending && find(f.active);
    view.dirty = true;
    dock.hidden = !actor;
    wrap.classList.toggle('tactical', !!actor);
    choices = [];
    reach.clear();
    if (!actor) {
      target = null;
      moving = false;
      return;
    }
    const sheet = (t) => (t.owner ? S.sheets[t.owner] : S.table.npc[t.id]);
    const s = sheet(actor),
      b = f.turn[actor.id],
      mine = (S.isGM || actor.owner === S.me) && !!s?.attrs;
    const title = (t) => e(t.label || sheet(t)?.name || 'Mutante');
    const bar =
      `<header><strong>R${S.campaign.init.round} · ${title(actor)}</strong>` +
      (mine
        ? `<span>FOR ${Math.max(0, s.attrs.str - s.dmg.str)}/${s.attrs.str} · ${b.action && !out(s) ? '◆' : '◇'} Ação · ${b.moves} manobra${b.cover ? ' · ⛨ ' + b.cover : ''}${b.aim ? ' · Mira +' + b.aim : ''}</span>`
        : '') +
      button('focus', '◎ Focar') +
      button('more', 'Detalhes') +
      '</header>';
    if (!mine) {
      dock.innerHTML = bar;
      return;
    }
    const held = b.heldBy || b.holds,
      canAct = b.action && !out(s) && !s.prone && !b.heldBy;
    const terrain = sec ? effective(sec.tiles, cols, sec.walls, campGround(sec)) : '';
    const allowance = budget(b, out(s));
    normal = allowance.normal;
    const max = held || s.prone ? 0 : Math.min(allowance.max, sec?.moveLimit || 8);
    limit = max;
    if (!max) moving = false;
    if (moving) {
      reach = reachable(terrain, cols, rows, actor, max);
      for (const [k, n] of reach) {
        const [x, y] = k.split(',').map(Number);
        if (
          !n ||
          (!S.isGM && (S.map.dynamicLight || S.map.fog) && !revealed?.[k]) ||
          blockedBy(S.tokens, actor, x, y)
        )
          reach.delete(k);
      }
    }
    rating = sec ? coverAt(terrain, cols, actor) : 0;
    choices = canAct
      ? S.tokens
          .filter(
            (t) =>
              !t.hidden && t.id !== actor.id && f.turn[t.id] && (!held || t.id === held) && !out(sheet(t)),
          )
          .sort((a, b) => gap(actor, a) - gap(actor, b))
      : [];
    target = choices.find((t) => t.id === target?.id);
    const cost = !b.moves && b.action && !out(s);
    const locked = !!held || (!b.moves && !cost);
    const shot = weapon(s, 'shoot');
    const ready = shot && b.reload[shot.id];
    let hint = moving
      ? 'Escolha uma casa · azul usa movimento · âmbar gasta ação'
      : held
        ? 'Agarrão · resolva em Detalhes'
        : out(s)
          ? 'Acabado'
          : canAct
            ? 'Toque numa peça para comparar ataques'
            : 'Ação indisponível';
    if (!moving && f.last?.from === actor.id && find(f.last.to) && !b.action && !out(s)) {
      hint =
        title(find(f.last.to)) +
        ' · ' +
        (f.last.hit ? (f.last.damage ? '−' + f.last.damage + ' FOR' : 'Bloqueio') : 'Sem acerto');
    }
    if (target) {
      const n = gap(actor, target),
        d = range(n, f.scale);
      const clear = !sec || lineOfSight(terrain, cols, rows, actor.x, actor.y, target.x, target.y);
      const cover = f.turn[target.id].cover;
      hint =
        `<b>${title(target)} · ${n} ${n === 1 ? 'casa' : 'casas'} · ${['Braço', 'Perto', 'Curto', 'Longo'][d]}${cover ? ' · Cobertura ' + cover : ''}</b> ` +
        attack(s, b, d, 'fight', clear) +
        attack(s, b, d, 'shoot', clear) +
        '<small>≥ 1 sucesso antes da defesa, sem forçar</small>';
    }
    dock.innerHTML =
      bar +
      '<div class="tx-hint">' +
      hint +
      '</div><footer>' +
      button('move', moving ? 'Cancelar' : 'Mover ' + max, !max, moving ? 'active' : '') +
      button('target', target ? 'Trocar alvo' : 'Alvos ' + choices.length, !choices.length) +
      (s.prone
        ? button('stand', 'Levantar', locked)
        : ready
          ? button('ready', 'Preparar', locked)
          : button('aim', b.aim ? 'Mira +' + b.aim : 'Mirar', locked || !!b.aim || !shot)) +
      button('cover', rating ? 'Abrigo ' + rating : 'Abrigo', locked || (!rating && !!sec) || !!b.cover) +
      button('next', 'Passar', false, 'end') +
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
  function focus(t) {
    view.focusCell(t.x + (t.size - 1) / 2, t.y + (t.size - 1) / 2);
  }
  dock.onclick = (ev) => {
    const cmd = ev.target.closest('button')?.dataset.order;
    if (!cmd || !actor || busy) return;
    if (cmd === 'more' || (cmd === 'cover' && !rating)) return details();
    if (cmd === 'focus') return focus(actor);
    if (cmd === 'move') {
      moving = !moving;
      target = null;
      if (moving) focus(actor);
      return render(state);
    }
    if (cmd === 'target') {
      moving = false;
      target = choices[(choices.indexOf(target) + 1) % choices.length];
      focus(target);
      return render(state);
    }
    const z =
      cmd === 'next'
        ? { op: 'next' }
        : ['fight', 'shoot'].includes(cmd)
          ? { op: 'attack', kind: cmd, to: target.id }
          : { op: 'maneuver', kind: cmd, n: rating };
    const b = state.table.fight.turn[actor.id];
    if (z.op === 'maneuver' && !b.moves && !confirm('Usar sua ação para esta manobra?')) return;
    submit('mesa', { ...z, seq: state.table.seq });
  };
  view.tactics = {
    get moving() {
      return moving;
    },
    dragLimit(t) {
      return actor?.id === t.id ? limit : 0;
    },
    allowDrop(t, steps) {
      if (!state?.table?.fight || state.isGM) return true;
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
        moving = false;
        render(state);
        return true;
      }
      if (!moving || t) return false;
      const x = Math.floor(w.x / view.g),
        y = Math.floor(w.y / view.g),
        n = reach.get(x + ',' + y);
      if (!n) {
        toast('Escolha uma casa destacada.');
        return true;
      }
      if (n > normal && !confirm('Gastar a ação em movimento?')) return true;
      moving = false;
      render(state);
      submit('token:move', { id: actor.id, x, y, tactical: true });
      return true;
    },
    draw(ctx, g) {
      if (!actor) return;
      ctx.save();
      ctx.scale(g, g);
      if (moving)
        for (const [k, n] of reach) {
          const [x, y] = k.split(',').map(Number);
          ctx.fillStyle = n > normal ? '#ffb64f66' : '#48d7e766';
          ctx.fillRect(x + 0.04, y + 0.04, 0.92, 0.92);
        }
      const mark = (t, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 0.07;
        ctx.strokeRect(t.x - 0.04, t.y - 0.04, t.size + 0.08, t.size + 0.08);
      };
      mark(actor, '#70f0df');
      if (target) {
        mark(target, '#ff815e');
        ctx.setLineDash([0.14, 0.11]);
        ctx.lineWidth = 0.045;
        ctx.beginPath();
        ctx.moveTo(actor.x + actor.size / 2, actor.y + actor.size / 2);
        ctx.lineTo(target.x + target.size / 2, target.y + target.size / 2);
        ctx.stroke();
      }
      ctx.restore();
    },
  };
  return { render };
}
