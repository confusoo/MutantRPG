// Character sheet shape, shared by server (sanitizing) and client (rendering).
import { sanitizeItem, RES } from './items.js';
export const ATTRS = [
  ['str', 'Strength'],
  ['agi', 'Agility'],
  ['wit', 'Wits'],
  ['emp', 'Empathy'],
];

export const SKILLS = [
  ['endure', 'Endure', 'str'],
  ['force', 'Force', 'str'],
  ['fight', 'Fight', 'str'],
  ['sneak', 'Sneak', 'agi'],
  ['move', 'Move', 'agi'],
  ['shoot', 'Shoot', 'agi'],
  ['scout', 'Scout', 'wit'],
  ['comprehend', 'Comprehend', 'wit'],
  ['knowzone', 'Know the Zone', 'wit'],
  ['sense', 'Sense Emotion', 'emp'],
  ['manipulate', 'Manipulate', 'emp'],
  ['heal', 'Heal', 'emp'],
];

export const ROLES = ['Enforcer', 'Gearhead', 'Stalker', 'Fixer', 'Dog Handler', 'Chronicler', 'Boss', 'Slave', 'Other'];
export const CONDITIONS = [
  ['starving', 'Starving'],
  ['dehydrated', 'Dehydrated'],
  ['sleepless', 'Sleepless'],
  ['hypothermic', 'Hypothermic'],
];
const TEXTS = ['mutations', 'talents', 'gear', 'relationships', 'notes'];

export function blankSheet(name = '') {
  return {
    name,
    role: 'Other',
    dream: '',
    attrs: { str: 3, agi: 3, wit: 3, emp: 3 },
    dmg: { str: 0, agi: 0, wit: 0, emp: 0 },
    skills: Object.fromEntries(SKILLS.map(([k]) => [k, 0])),
    roleSkill: { name: '', attr: 'str', value: 0 },
    mp: 0,
    rot: 0,
    rotPerm: 0,
    xp: 0,
    cond: Object.fromEntries(CONDITIONS.map(([k]) => [k, false])),
    mutations: '',
    talents: '',
    gear: '',
    relationships: '',
    notes: '',
    items: [],
    res: { grub: 0, water: 0, bullets: 0, booze: 0 },
  };
}

const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.trunc(Number(v) || 0)));
const str = (v, max) => String(v ?? '').slice(0, max);

export function sanitizeSheet(input = {}) {
  const s = blankSheet();
  s.name = str(input.name, 40);
  s.role = ROLES.includes(input.role) ? input.role : 'Other';
  s.dream = str(input.dream, 200);
  for (const [k] of ATTRS) {
    s.attrs[k] = int(input.attrs?.[k], 0, 10);
    s.dmg[k] = int(input.dmg?.[k], 0, s.attrs[k]);
  }
  for (const [k] of SKILLS) s.skills[k] = int(input.skills?.[k], -5, 10);
  s.roleSkill = {
    name: str(input.roleSkill?.name, 30),
    attr: ATTRS.some(([k]) => k === input.roleSkill?.attr) ? input.roleSkill.attr : 'str',
    value: int(input.roleSkill?.value, -5, 10),
  };
  s.mp = int(input.mp, 0, 99);
  s.rot = int(input.rot, 0, 99);
  s.rotPerm = int(input.rotPerm, 0, 99);
  s.xp = int(input.xp, 0, 999);
  for (const [k] of CONDITIONS) s.cond[k] = !!input.cond?.[k];
  for (const k of TEXTS) s[k] = str(input[k], 4000);
  s.items = (Array.isArray(input.items) ? input.items : []).slice(0, 60).map((i, n) => sanitizeItem(i, 'i' + n));
  for (const k of RES) s.res[k] = int(input.res?.[k], 0, 999);
  return s;
}
