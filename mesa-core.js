import { randomInt, randomBytes } from 'node:crypto';
import { names, injuries, dev, stunts } from './public/livro.js';
import { newRoll, pushRoll } from './dice.js';
import { RES } from './items.js';
export const id = () => randomBytes(7).toString('hex');
export const d6 = () => randomInt(1, 7);
export const fail = (ok, message = 'Ação indisponível.') => {
  if (!ok) throw new Error(message);
};
export function num(v, min = 0, max = 999) {
  const n = Number(v);
  fail(Number.isInteger(n) && n >= min && n <= max, 'Quantidade inválida.');
  return n;
}
export const text = (s, n = 90) =>
  String(s || '')
    .trim()
    .slice(0, n);
export const now = (s, k) => Math.max(0, s.attrs[k] - s.dmg[k]);
export const down = (s) => Object.keys(names).some((k) => !now(s, k));
export function hurt(s, k, n, critical = false) {
  fail(Object.hasOwn(names, k));
  const before = now(s, k);
  s.dmg[k] = Math.max(0, Math.min(s.attrs[k], s.dmg[k] + n));
  if (critical && before && k === 'str' && !now(s, k)) {
    const a = d6(),
      b = d6(),
      code = 10 * a + b,
      i = 6 * (a - 1) + b - 1;
    const days = [
      0, 0, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 2, 3, 3, 3, 3, 2, 3, 4, 4, 4, 3, 4, 2, 4, 4, 2, 1, 1, 1, 0, 0,
    ][i];
    const limit =
      code >= 65
        ? 'imediato'
        : code >= 61 && code <= 63
          ? d6() + ' min'
          : [52, 54, 64].includes(code)
            ? d6() + ' h'
            : [43, 44, 45, 46, 51].includes(code)
              ? d6() + ' dias'
              : '';
    const wound = { id: id(), code, name: injuries[i], limit, days: sum(days) };
    (s.wounds ??= []).push(wound);
    return ' • D66 ' + code + ' · ' + wound.name + (limit ? ' • letal ' + limit : '');
  }
  return '';
}
export const sum = (n) => Array.from({ length: n }, d6).reduce((a, b) => a + b, 0);
export function change(s, k, n) {
  fail(RES.includes(k) && Number.isInteger(n));
  const v = (s.res[k] || 0) + n;
  fail(v >= 0 && v <= 999, 'Recursos insuficientes ou limite atingido.');
  s.res[k] = v;
}
export function grow(a, g) {
  return Object.entries(g)
    .map(([k, v]) => {
      let n = Math.sign(v) * sum(Math.abs(v));
      a[k] = Math.min(99, Math.max(0, a[k] + n));
      return dev[k] + ' ' + (n > 0 ? '+' : '') + n;
    })
    .join(' · ');
}
export function getItem(s, key) {
  const i = s.items.find((x) => x.id === key);
  fail(i, 'Item indisponível.');
  return i;
}
export function take(s, key) {
  const i = getItem(s, key);
  s.items.splice(s.items.indexOf(i), 1);
  i.slot = '';
  return i;
}
export function give(s, i) {
  fail(s.items.length < 60, 'Inventário cheio.');
  s.items.push(i);
}
export function teachable(i, pid, a) {
  if (i.src !== 'artifact') return;
  i.known ??= [];
  i.understood = !i.dev[0] || a[i.dev[0]] >= i.dev[1] || i.known.includes(pid);
}
export function roll(s, attr, skill, tool, mod = 0) {
  fail(s && !down(s), 'Personagem acabado.');
  if (tool) fail(!tool.spent && tool.understood && (!tool.bonusMax || tool.bonus), 'Equipamento indisponível.');
  return {
    ...newRoll({ base: now(s, attr), skill: skill + mod, gear: tool?.bonus || 0 }),
    attr,
    mod,
    tool: tool?.id,
  };
}
export function push(s, r) {
  fail(!r.pushed);
  pushRoll(r);
  hurt(s, r.attr, r.trauma);
  s.mp = Math.min(10, s.mp + r.trauma);
  if (r.tool) {
    const i = getItem(s, r.tool);
    i.bonus = Math.max(0, i.bonus - r.gearDamage);
  }
}
export function consume(s, r) {
  if (!r.tool) return;
  const i = getItem(s, r.tool);
  if (i.oneUse) {
    i.bonus = 0;
    i.prot = 0;
    i.oneUse = false;
    i.spent = true;
  }
}
export function picks(options, list, max, repeat = []) {
  fail(
    Array.isArray(list) &&
      list.length <= max &&
      list.every((x, i) => options.includes(x) && (repeat.includes(x) || list.indexOf(x) === i)),
    'Escolha de façanhas inválida.',
  );
  return list;
}
export const describe = (list) => list.map((x) => stunts[x] || x).join(' · ');
export function rot(s) {
  const suit = s.items.find((i) => ['suit', 'hazmat'].includes(i.key) && i.slot && i.understood && i.prot);
  if (suit) {
    const v = Array.from({ length: suit.prot }, d6);
    suit.prot = Math.max(0, suit.prot - v.filter((n) => n === 1).length);
    if (v.includes(6)) return 'Traje bloqueou a Podridão';
  }
  s.rot = Math.min(99, s.rot + 1);
  const n = Array.from({ length: s.rot + s.rotPerm }, d6).filter((x) => x === 1).length;
  if (!s.mutations.includes('Papa-Podridão')) hurt(s, 'str', n);
  return '+1 Podridão • ' + n + ' resultado(s) de trauma';
}
export function fightActor(room, id) {
  const t = room.tokens[id];
  return t?.owner ? room.sheets[t.owner] : room.table.npc[id];
}
export function ensureTable(room) {
  const m = (room.table ??= { book: false });
  m.seq ??= 0;
  m.session ??= 1;
  m.day ??= 1;
  m.hour ??= 8;
  m.population ??= 200;
  for (const k of [
    'orders',
    'offers',
    'jobs',
    'npc',
    'lockers',
    'stock',
    'used',
    'requests',
    'notes',
    'paths',
    'approvals',
    'rewards',
    'buffs',
    'aura',
  ])
    m[k] ??= {};
  m.history ??= [];
  // El Tigre is on in every room, modo Livro included, until the GM turns him off.
  // Rooms saved while he defaulted to off in modo Livro get him back once.
  if (!m.tigerOn) Object.assign(m, { tiger: true, tigerOn: true });
  m.autoLoot ??= !m.book;
  m.customScrap ??= !m.book;
  for (const [pid, s] of Object.entries(room.sheets)) {
    s.wounds ??= [];
    if (m.book) s.mp = Math.min(s.mp, 10);
    for (const i of s.items)
      if (m.book && i.src === 'artifact') {
        if (!i.known) i.known = i.understood ? [pid] : [];
        teachable(i, pid, room.campaign.ark);
      }
  }
  return m;
}
export function day(s) {
  const hungry = !s.res.grub && !s.fed,
    thirsty = !s.res.water;
  if (!hungry && !s.fed) change(s, 'grub', -1);
  if (!thirsty) change(s, 'water', -1);
  if (hungry) {
    if (s.cond.starving && !now(s, 'str')) s.danger = 'Fome • verificar sobrevivência';
    hurt(s, 'str', 1);
  }
  if (thirsty) {
    if (s.cond.dehydrated && down(s)) s.danger = 'Sede • verificar sobrevivência';
    hurt(s, 'str', 1);
    hurt(s, 'agi', 1);
  }
  if (!s.slept) hurt(s, 'wit', 1);
  if (s.cond.hypothermic) {
    hurt(s, 'str', 1);
    hurt(s, 'wit', 1);
  }
  Object.assign(s.cond, { starving: hungry, dehydrated: thirsty, sleepless: !s.slept });
  s.slept = false;
  s.fed = false;
}
// called once per new day with the room (trail.js: the places' clocks)
export const dayHooks = [];
export function tick(r, hours) {
  const m = r.table;
  for (let n = 0; n < hours; n++) {
    m.hour++;
    let midnight = m.hour === 24;
    if (midnight) {
      m.hour = 0;
      m.day++;
      if (m.fatigue) m.fatigue--;
      for (const h of dayHooks) h(r);
    }
    for (const s of Object.values(r.sheets)) {
      if (midnight) {
        day(s);
        for (const w of s.wounds || []) if (w.days && !w.limit) w.days--;
      }
      if (!['ark', 'home'].includes(r.campaign.phase)) {
        const rate = r.campaign.sector.rot;
        if (rate === 2 || (rate === 1 && midnight)) rot(s);
      }
    }
  }
  return 'Dia ' + m.day + ' · ' + m.hour + 'h';
}
