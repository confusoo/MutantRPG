// What the high ground is worth on the Ilha da Mãe-Casco: two equal pairs of
// shooters trade fire on the real map until one pair is out, through the
// server's own conflict code. The same squares are then played with the
// height rules off, so the difference is the bonus and nothing else.
//   node scripts/covil/balance.mjs [fights per row, default 600]
import { dispatch } from '../../mesa.js';
import { ensureTable, down } from '../../mesa-core.js';
import { blankSheet } from '../../sheet.js';
import { sanitizeItem } from '../../items.js';
import { loadAtlasSector } from '../../sectors.js';
import { odds } from '../../public/tactics.js';

const FIGHTS = Number(process.argv[2]) || 600;
const base = loadAtlasSector('cz_saurios');
const HIGH = [[70, 47], [71, 47]];
const PLACES = [
  ['one tier  (deck / upper gangway)', [[70, 48], [71, 48]], [[70, 51], [71, 51]]],
  ['two tiers (deck / lower gangway)', HIGH, [[70, 52], [71, 52]]],
  ['three     (deck / beach)', HIGH, [[70, 56], [71, 56]]],
];
const CREWS = [['green', 3, 1, 1], ['seasoned', 4, 3, 2], ['veteran', 5, 5, 3]];

function fight(template, high, low, [, agi, shoot, gear]) {
  const r = {
    map: { rows: base.rows, cols: base.cols, sectorId: 'z' },
    sectors: { z: { ...base, id: 'z', env: template, templateId: template } },
    table: { book: true }, tokens: {}, sheets: {},
    campaign: { phase: 'zone', init: { list: [] }, ark: { projects: [], food: 0, culture: 0, tech: 0, war: 0 } },
  };
  const sides = { h0: high[0], h1: high[1], l0: low[0], l1: low[1] };
  for (const [key, [x, y]] of Object.entries(sides)) {
    const s = (r.sheets[key] = blankSheet(key));
    Object.assign(s.attrs, { str: 3, agi, wit: 3, emp: 3 });
    s.skills.shoot = shoot;
    s.res.bullets = 99;
    s.items.push(sanitizeItem({ kind: 'weapon', skill: 'shoot', range: 'long', ammo: true, dmg: 1, bonus: gear, slot: 'main' }, 'w' + key));
    r.tokens[key] = { id: key, label: key, owner: key, x, y, size: 1, level: 0 };
  }
  ensureTable(r);
  const send = (id, op, z = {}) => dispatch(r, { id, isGM: id === 'gm', name: id }, { seq: r.table.seq, op, ...z });
  send('gm', 'begin', { ids: Object.keys(sides) });
  const out = (side) => ['0', '1'].every((n) => down(r.sheets[side + n]));
  let shots = 0, hits = 0;
  for (let i = 0; i < 400 && r.table.fight && !out('h') && !out('l'); i++) {
    const f = r.table.fight, me = f.active, turn = f.turn[me];
    const foe = ['0', '1'].map((n) => (me[0] === 'h' ? 'l' : 'h') + n).find((k) => !down(r.sheets[k]));
    if (!down(r.sheets[me]) && turn.action) {
      if (Object.keys(turn.reload).length) send(me, 'maneuver', { kind: 'ready' });
      send(me, 'attack', { kind: 'shoot', to: foe });
      const q = r.table.fight.pending, n = q.attack.successes;
      if (me[0] === 'h') { shots++; hits += n > 0; }
      send(me, 'resolve', { id: q.id, list: Array(Math.max(0, n - 1)).fill('damage') });
    }
    if (r.table.fight?.active === me && !out('h') && !out('l')) send(me, 'next');
  }
  return { won: out('l') ? 1 : 0, shots, hits };
}
const pct = (n) => (100 * n).toFixed(0).padStart(4) + '%';

console.log(`${FIGHTS} fights per row; margin of error about ±${(196 * Math.sqrt(0.25 / FIGHTS)).toFixed(1)} points\n`);
console.log('crew      place                              hit from above  from below | upper pair wins  same squares, no height rules');
for (const crew of CREWS)
  for (const [name, high, low] of PLACES) {
    const bonus = name.startsWith('three') ? 2 : 1;
    const run = (template) => {
      let won = 0;
      for (let i = 0; i < FIGHTS; i++) won += fight(template, high, low, crew).won;
      return won / FIGHTS;
    };
    // short range costs a die before height counts
    const [, agi, shoot, gear] = crew;
    console.log(crew[0].padEnd(10) + name.padEnd(35) + pct(odds(agi, shoot - 1 + bonus, gear)).padStart(8) + pct(odds(agi, shoot - 1 - bonus, gear)).padStart(15) +
      '  |' + pct(run('cz_saurios')).padStart(12) + pct(run('pantano')).padStart(20));
  }
