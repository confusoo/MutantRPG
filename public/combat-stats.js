// Shared by resolution and the live panel so worn equipment follows the same rules.
const shields = ['shield', 'signshield'];
export function protectionLayers(s) {
  return [
    s.items.find((i) => i.slot && shields.includes(i.key) && i.understood),
    s.items.find(
      (i) =>
        i.slot === 'body' &&
        i.kind === 'armor' &&
        !shields.includes(i.key) &&
        i.understood &&
        i.key !== 'suit' &&
        i.key !== 'hazmat',
    ),
  ].filter(Boolean);
}
export function usableWeapon(i) {
  return ['fight','shoot'].includes(i.skill) && i.understood && !i.spent && (!i.bonusMax || i.bonus);
}
export function initialWeapon(s) {
  return ['main','off'].map(slot => s.items.find(i => i.slot === slot && usableWeapon(i))).find(Boolean)?.id ?? null;
}
export function weapon(s, kind, turn) {
  return s.items.find(
    (i) =>
      ['main', 'off'].includes(i.slot) && i.skill === kind && usableWeapon(i) && (turn?.selected === undefined || turn.selected === i.id),
  );
}
export function combatStats(s, tokens, fight, owner) {
  const token = tokens.find((t) => t.owner === owner && fight?.turn[t.id]);
  const turn = token && fight.turn[token.id];
  const current = Object.fromEntries(Object.entries(s.attrs).map(([k, n]) => [k, Math.max(0, n - s.dmg[k])]));
  const melee = weapon(s, 'fight', turn),
    ranged = weapon(s, 'shoot', turn);
  return {
    current,
    turn,
    active: !!turn && fight.active === token.id,
    down: Object.values(current).includes(0),
    protection: protectionLayers(s).reduce((n, i) => n + (i.prot || 0), 0),
    fight: current.str + s.skills.fight + (turn?.holds ? 0 : melee?.bonus || 0),
    shoot: ranged ? current.agi + s.skills.shoot + (ranged.bonus || 0) + (turn?.aim || 0) : null,
    reload: !!ranged && !!turn?.reload?.[ranged.id],
  };
}
