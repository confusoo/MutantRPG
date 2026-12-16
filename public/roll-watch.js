// Finds the rolls that are new in a state update (the roll log, a test in the
// Ações panel, an attack or a defence in a conflict) and throws them as 3D dice.
// A pushed roll throws again only the dice that changed.
import { showDice } from './dice3d.js';

const seen = new Map(); // roll key -> the dice last shown (to animate a push)
let primed = false;

function candidates(S) {
  const out = [];
  for (const e of S.log || []) {
    if (e.type === 'roll' || (!e.type && e.base)) out.push({ key: 'log' + e.id, roll: e, who: e.name, color: e.color, title: e.label || 'Rolagem' });
    else if (e.type === 'ones' || e.type === 'threat')
      out.push({
        key: 'log' + e.id,
        roll: { base: e.vals, skill: [], gear: [] },
        who: e.type === 'threat' ? 'Mestre' : e.name,
        color: e.color,
        title: e.type === 'threat' ? 'Rolagem de ameaça' : e.label || 'Contar os 1',
        score: e.type === 'threat' ? (e.ones ? 'AMEAÇA! ' + e.ones + ' × ☣' : 'SEM AMEAÇA') : e.ones ? e.ones + ' × ☣' : 'NENHUM ☣',
      });
  }
  const m = S.table || {};
  const name = (pid) => S.sheets?.[pid]?.name || S.players?.find((p) => p.id === pid)?.name || '';
  for (const [pid, j] of Object.entries(m.jobs || {}))
    if (j?.dice) out.push({ key: 'job' + j.id, roll: j.dice, who: name(pid), color: S.players?.find((p) => p.id === pid)?.color, title: j.label });
  const q = m.fight?.pending;
  if (q) {
    const label = (id) => S.tokens?.find((t) => t.id === id)?.label || m.npc?.[id]?.name || '';
    if (q.attack) out.push({ key: 'atk' + q.id, roll: q.attack, who: label(q.from), title: (q.kind === 'shoot' ? 'Tiro em ' : 'Ataque em ') + label(q.to) });
    if (q.defense) out.push({ key: 'def' + q.id, roll: q.defense, who: label(q.to), title: 'Defesa' });
  }
  return out;
}

const sig = (r) => [r.base, r.skill, r.gear].map((a) => (a || []).join('')).join('/') + (r.pushed ? 'p' : '');

export function watchRolls(S) {
  const list = candidates(S);
  if (!primed) {
    // a fresh page shows what is already on the table without throwing it
    for (const c of list) seen.set(c.key, c.roll);
    primed = true;
    return;
  }
  let show = null;
  for (const c of list) {
    const before = seen.get(c.key);
    if (!before || sig(before) !== sig(c.roll)) show = { ...c, prev: before ? structuredClone(before) : null };
    seen.set(c.key, structuredClone(c.roll));
  }
  if (seen.size > 400) for (const k of [...seen.keys()].slice(0, 200)) seen.delete(k);
  if (show) showDice(show.roll, { title: show.title, who: show.who, color: show.color, prev: show.prev, score: show.score });
}
