import { combatStats } from './combat-stats.js';
import { names } from './livro.js';

export function vitals(state, owner) {
  const s = state.sheets[owner];
  if (!s) return '';
  const v = combatStats(s, state.tokens, state.table?.fight, owner);
  const bars = Object.entries(names)
    .map(([k, label]) => {
      const n = v.current[k],
        max = s.attrs[k];
      return `<div class="vital ${!n ? 'empty' : n < max ? 'hurt' : ''}" data-attr-key="${k}">
      <span>${label}</span> <b>${n}/${max}</b>
      <i><i style="width:${max ? (100 * n) / max : 0}%"></i></i></div>`;
    })
    .join('');
  const turn = v.turn;
  const status = [
    v.down && 'Acabado',
    s.prone && 'Caído',
    (turn?.heldBy || s.grabbed) && 'Agarrado',
    v.reload && 'Preparar',
    turn?.aim && 'Mira +' + turn.aim,
    turn?.cover && 'Cobertura ' + turn.cover,
  ].filter(Boolean);
  return `<div class="vitals" data-noi18n>
    <div class="vitals-bars">${bars}</div>
    <div class="vitals-line" title="Dados antes de modificadores de distância e circunstância">
      <span>Lutar <b>${v.fight}D</b></span><span>Atirar <b>${v.shoot === null ? '—' : v.shoot + 'D'}</b></span>
      <span>Proteção <b>${v.protection}</b></span><span>Balas <b>${s.res.bullets}</b></span><span>PM <b>${s.mp}</b></span>
    </div>
    ${
      turn || status.length
        ? `<div class="vitals-line vitals-turn" role="status">
      ${
        turn
          ? `<b>${v.active ? 'Sua vez' : 'Aguarde'}</b>
      <span>Ação <b>${Number(!!turn.action && !v.down)}</b></span>
      <span>Manobra <b>${turn.moves}</b></span>`
          : ''
      }
      ${status.map((x) => `<strong>${x}</strong>`).join('')}
    </div>`
        : ''
    }
  </div>`;
}
