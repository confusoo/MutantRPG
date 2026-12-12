// Dice pool logic for the Zone table.
// Base dice come from an attribute, skill dice from a skill (negative skill
// means dice that cancel successes), gear dice from equipment.
// A 6 is a success. A roll can be pushed once: every die that is not a 6 is
// rerolled, except 1s on base dice and gear dice, which stay. After a push,
// 1s on base dice harm the attribute (and give mutation points) and 1s on
// gear dice lower the gear bonus.
import { randomInt } from 'node:crypto';

const d6 = () => randomInt(1, 7);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.trunc(Number(n) || 0)));
const count = (arr, v) => arr.filter((x) => x === v).length;

export function tally(r) {
  const skillSixes = count(r.skill, 6);
  const raw = count(r.base, 6) + count(r.gear, 6) + (r.negative ? -skillSixes : skillSixes);
  r.successes = Math.max(0, raw);
  r.trauma = r.pushed ? count(r.base, 1) : 0;
  r.gearDamage = r.pushed ? count(r.gear, 1) : 0;
  return r;
}

export function newRoll({ base, skill, gear }, rng = d6) {
  base = clamp(base, 0, 12);
  skill = clamp(skill, -12, 12);
  gear = clamp(gear, 0, 12);
  const many = (n) => Array.from({ length: n }, rng);
  return tally({
    base: many(base),
    skill: many(Math.abs(skill)),
    negative: skill < 0,
    gear: many(gear),
    pushed: false,
  });
}

export function pushRoll(r, rng = d6) {
  if (r.pushed) return r;
  const re = (arr, keepOnes) => arr.map((v) => (v === 6 || (keepOnes && v === 1) ? v : rng()));
  r.base = re(r.base, true);
  r.skill = re(r.skill, false);
  r.gear = re(r.gear, true);
  r.pushed = true;
  return tally(r);
}
