// Height rules on the Ilha da Mãe-Casco, resolved by the server's own conflict
// code on the real map: the higher attacker gains dice, the lower one loses
// them, ridges and bulkheads stop shots, blows need a gap of one tier at most.
// Everywhere else in the atlas the dice pools stay as they were.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dispatch } from '../mesa.js';
import { ensureTable } from '../mesa-core.js';
import { blankSheet } from '../sheet.js';
import { sanitizeItem } from '../items.js';
import { loadAtlasSector, layer } from '../sectors.js';
import { fits, effective } from '../sector-rules.js';
import { tierAt } from '../public/saurian-height.js';
import { attackRange, elevationNote } from '../public/tactics.js';

const SKILL = 4;
// range bands 0–3 for a rifle: arm's length, near, short, long
const BAND = [-3, 0, -1, -2];

// Two characters in a fight. The one whose turn it is stands on `from`.
function duel(level, from, to, { env = 'cz_saurios', template = env } = {}) {
  const sector = { ...structuredClone(loadAtlasSector(env)), id: 'z', env: template, templateId: template };
  const r = {
    map: { rows: sector.rows, cols: sector.cols, sectorId: 'z' },
    sectors: { z: sector },
    table: { book: true },
    tokens: {},
    sheets: {},
    campaign: { phase: 'zone', init: { list: [] }, ark: { projects: [], food: 0, culture: 0, tech: 0, war: 0 } },
  };
  for (const key of ['a', 'b']) {
    const s = (r.sheets[key] = blankSheet(key));
    s.res.bullets = 9;
    s.skills.shoot = s.skills.fight = SKILL;
    s.items.push(sanitizeItem({ kind: 'weapon', skill: 'shoot', range: 'long', ammo: true, dmg: 1, bonus: 1, slot: 'main' }, 'rifle-' + key));
    r.tokens[key] = { id: key, label: key, owner: key, x: from[0], y: from[1], size: 1, level: 0 };
  }
  r.tokens.b.x++;
  ensureTable(r);
  const send = (id, op, z = {}) => dispatch(r, { id, isGM: id === 'gm', name: id }, { seq: r.table.seq, op, ...z });
  send('gm', 'begin', { ids: ['a', 'b'] });
  const me = r.table.fight.active, foe = me === 'a' ? 'b' : 'a';
  // the GM opens the fight on the floor in view; the two then take their places
  Object.assign(r.tokens[me], { x: from[0], y: from[1], level });
  Object.assign(r.tokens[foe], { x: to[0], y: to[1], level });
  const turn = r.table.fight.turn[me];
  const attack = (kind) => {
    turn.selected = kind === 'shoot' ? 'rifle-' + me : null;
    send(me, 'attack', { kind, to: foe });
    return r.table.fight.pending;
  };
  return { r, me, foe, send, attack, turn, sector };
}
const refused = (d, kind, why) => {
  assert.throws(() => d.attack(kind), why);
  assert.equal(d.turn.action, true, 'a refused attack costs nothing');
  assert.equal(d.r.sheets[d.me].res.bullets, 9);
  assert.ok(!d.r.table.fight.pending);
};
const tiers = (level, ...cells) => cells.map(([x, y]) => tierAt(layer(loadAtlasSector('cz_saurios'), level), x, y));

for (const [name, level, high, low, heights, band, dice] of [
  ['one tier, on the gangway', 0, [70, 48], [70, 51], [4, 3], 2, 1],
  ['two tiers, deck to gangway', 0, [70, 47], [70, 52], [4, 2], 2, 1],
  ['three tiers, deck to beach', 0, [70, 47], [70, 56], [4, 1], 2, 2],
  ['four tiers, deck to waterline', 0, [73, 47], [73, 54], [4, 0], 2, 2],
  ['inside the submarine', -1, [70, 43], [50, 43], [2, 0], 3, 1],
  ['in the reactor hold', -2, [73, 43], [77, 43], [2, 0], 2, 1],
])
  test(`shots uphill and downhill: ${name}`, () => {
    assert.deepEqual(tiers(level, high, low), heights);
    for (const [from, to, bonus] of [[high, low, dice], [low, high, -dice]]) {
      const q = duel(level, from, to).attack('shoot');
      assert.equal(q.attack.mod, BAND[band] + bonus);
      assert.equal(q.attack.skill.length, SKILL + BAND[band] + bonus, 'the dice on the table match');
      assert.match(q.altitude, bonus > 0 ? /\+/ : /−/);
    }
  });

test('level ground gives no height dice', () => {
  const q = duel(0, [60, 47], [64, 47]).attack('shoot');
  assert.equal(q.attack.mod, BAND[2]);
  assert.equal(q.altitude, undefined);
});

test('a ridge stops the shot from both sides, whoever is higher', () => {
  const west = [101, 18], east = [106, 18];
  assert.deepEqual(tiers(0, west, east), [2, 0]);
  for (const [from, to] of [[west, east], [east, west]])
    refused(duel(0, from, to), 'shoot', /Terreno elevado bloqueando a visão/);
});

test('a bulkhead stops the shot, the hatch in it does not', () => {
  // the galley wall at x = 59 inside the submarine
  for (const [from, to] of [[[57, 41], [62, 41]], [[62, 41], [57, 41]]])
    refused(duel(-1, from, to), 'shoot', /Obstáculo bloqueando a visão/);
  assert.ok(duel(-1, [57, 43], [62, 43]).attack('shoot').attack);
});

test('melee reaches one tier up or down and no further', () => {
  for (const [level, high, low, gap] of [
    [0, [70, 53], [69, 53], 1], // off the side of the gangway's foot
    [-1, [70, 46], [70, 45], 1], // the captain's step in the command room
    [0, [70, 50], [69, 50], 2], // halfway up the gangway
    [-2, [66, 41], [67, 42], 2], // the rim of the reactor sump
  ]) {
    const [h, l] = tiers(level, high, low);
    assert.equal(h - l, gap);
    for (const [from, to, bonus] of [[high, low, 1], [low, high, -1]]) {
      const d = duel(level, from, to);
      if (gap > 1) refused(d, 'fight', /Desnível/);
      else assert.equal(d.attack('fight').mod, bonus);
    }
  }
});

test('nobody attacks through the deck: floors are separate even on the same square', () => {
  const d = duel(0, [70, 47], [70, 46]);
  d.r.tokens[d.foe].level = -1;
  for (const kind of ['shoot', 'fight']) refused(d, kind, /mesmo andar/);
});

test('the attacker\'s own floor counts, whatever floor the GM is looking at', () => {
  const d = duel(-2, [73, 43], [77, 43]);
  assert.equal(d.sector.floor, 0, 'the GM is on the beach');
  assert.equal(d.attack('shoot').attack.mod, BAND[2] + 1);
});

test('the preview on the map shows the dice the server rolls', () => {
  for (const [level, from, to] of [[0, [70, 47], [70, 56]], [0, [70, 52], [70, 47]], [-1, [50, 43], [70, 43]], [-2, [73, 43], [77, 43]]]) {
    const d = duel(level, from, to);
    const aim = attackRange(layer(d.sector, level), d.r.tokens[d.me], d.r.tokens[d.foe], d.r.table.fight.scale);
    const q = d.attack('shoot');
    assert.equal(q.attack.mod, BAND[aim.d] + aim.bonus);
    assert.equal(q.altitude, elevationNote(aim));
  }
});

test('outside the island the dice pools do not change', () => {
  // the very same squares, on the same drawing, as any other place
  for (const [from, to, band] of [[[70, 48], [70, 51], 2], [[70, 47], [70, 56], 2], [[70, 56], [70, 47], 2], [[70, 50], [69, 50], 0]]) {
    const q = duel(0, from, to, { template: 'pantano' }).attack('shoot');
    assert.equal(q.attack.mod, BAND[band]);
    assert.equal(q.attack.skill.length, SKILL + BAND[band]);
    assert.equal(q.altitude, undefined);
  }
  assert.equal(duel(0, [70, 50], [69, 50], { template: 'pantano' }).attack('fight').mod, 0, 'and no ledge stops a blow');
  // and real places of the atlas, both ways
  for (const env of ['pantano', 'fabricas', 'cz_fazenda']) {
    const s = loadAtlasSector(env), t = effective(s.tiles, s.cols, s.walls);
    let from;
    for (let y = 0; y < s.rows && !from; y++) for (let x = 0; x < s.cols - 4 && !from; x++)
      if ([0, 1, 2, 3, 4].every((i) => fits(t, s.cols, s.rows, x + i, y))) from = [x, y];
    const to = [from[0] + 4, from[1]];
    for (const [a, b] of [[from, to], [to, from]]) {
      const q = duel(0, a, b, { env }).attack('shoot');
      assert.equal(q.attack.mod, BAND[2], env);
      assert.equal(q.altitude, undefined);
    }
  }
});
