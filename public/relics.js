// Optional campaign equipment. Only tier I is sold. Higher tiers are
// persistent replacements of the same inventory instance at the Ark.
export const tracks = [
  [
    'echo',
    'Eco',
    'shoot',
    'short',
    4,
    ['Centelha', 'Ressonância', 'Coro'],
    [
      [1, 1],
      [2, 1],
      [2, 2],
    ],
  ],
  [
    'rift',
    'Fenda',
    'fight',
    'arm',
    4,
    ['Fragmento', 'Pulso', 'Ruptura'],
    [
      [1, 2],
      [2, 2],
      [2, 3],
    ],
  ],
  ['dawn', 'Aurora', 'armor', '', 5, ['Manto', 'Casulo', 'Égide'], [[2], [3], [5]]],
  ['trace', 'Rastro', 'scout', '', 3, ['Lente', 'Visor', 'Espectro'], [[1], [2], [3]]],
];
const grades = ['I', 'II', 'III'];
const costs = [null, [2, 1], [4, 2]];
export const relics = tracks.flatMap(([key, line, skill, range, cost, titles, stats]) =>
  titles.map((title, tier) => {
    const armor = skill === 'armor',
      gear = skill === 'scout';
    const [value, dmg = 0] = stats[tier];
    const name = line + ' ' + grades[tier] + ' · ' + title;
    const statsText = armor
      ? 'Proteção ' + value
      : gear
        ? 'Observar +' + value
        : (skill === 'shoot' ? 'Atirar' : 'Lutar') +
          ' +' +
          value +
          ' · dano ' +
          dmg +
          (skill === 'shoot' ? ' · curto · 1 bala' : ' · braço');
    return {
      key: key + (tier + 1),
      line,
      tier,
      name,
      pt: name,
      src: 'gear',
      cost,
      n: 1,
      max: cost,
      kind: armor ? 'armor' : gear ? 'gear' : 'weapon',
      skill: armor ? '' : skill,
      range,
      dmg,
      weight: armor ? 2 : gear ? 0.5 : 1,
      bonus: armor ? 0 : value,
      prot: armor ? value : 0,
      ammo: skill === 'shoot',
      price: costs[tier],
      note: 'Campanha · ' + statsText,
      notePt: 'Campanha · ' + statsText,
    };
  }),
);
export function nextRelic(item) {
  const current = relics.find((r) => r.key === item.key && r.kind === item.kind);
  return current && relics.find((r) => r.line === current.line && r.tier === current.tier + 1);
}
