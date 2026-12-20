import test from 'node:test';
import assert from 'node:assert/strict';
import { dispatch, mesaView } from '../mesa.js';
import { blankSheet } from '../sheet.js';
import { ensureTable, push } from '../mesa-core.js';
import { protect, march } from '../conflict.js';
import { salvage } from '../salvage.js';
import { sanitizeItem, ARTIFACTS } from '../items.js';
import { goods, mutations } from '../public/livro.js';

function game() {
  const r = {
    map: { rows: 20, cols: 20 },
    table: { book: true },
    tokens: {},
    campaign: {
      phase: 'ark',
      init: { list: [] },
      ark: { projects: [], food: 0, culture: 0, tech: 0, war: 0 },
    },
    sheets: {},
  };
  for (const [j, key] of ['a', 'b'].entries()) {
    const s = (r.sheets[key] = blankSheet(key));
    s.res.bullets = 5;
    s.res.water = 1;
    r.tokens[key] = { id: key, label: key, owner: key, x: 3 + j, y: 5, size: 1 };
  }
  ensureTable(r);
  const send = (id, op, z = {}) =>
    dispatch(r, { id, isGM: id === 'gm', name: id }, { seq: r.table.seq, op, ...z });
  const gm = (op, z) => send('gm', op, z);
  const finish = (who, n, list = [], opts = {}) => {
    // Control only the outcome of an already rolled pool to cover rare branches.
    const j = r.table.jobs[who];
    j.dice.successes = n;
    return send(who, 'finish', { id: j.id, list, ...opts });
  };
  const start = () => {
    gm('begin', { ids: ['a', 'b'] });
    const u = r.table.fight.active;
    return [u, u === 'a' ? 'b' : 'a'];
  };
  return { r, send, gm, finish, start };
}
test('D666 covers 216 outcomes and rejects nonexistent faces', () => {
  let count = 0;
  for (let n = 111; n <= 666; n++) {
    const it = salvage(n, () => 2, String(n));
    if (!/^[1-6]{3}$/.test(n)) {
      assert.ok(!it);
      continue;
    }
    assert.ok(it.pt, n + ' missing');
    count++;
  }
  assert.equal(count, 216);
});
test('published stock, reference prices and replay protection', () => {
  const { r, gm, send } = game();
  const stock = { key: 'water', price: 2, left: 1 };
  assert.throws(() => send('a', 'price', stock));
  gm('price', stock);
  assert.throws(() => send('a', 'order', { key: 'water', cost: 1 }));
  send('a', 'order', { key: 'water', cost: 2 });
  assert.equal(r.sheets.a.res.water, 3);
  assert.equal(r.sheets.a.res.bullets, 3);
  assert.throws(() => send('b', 'order', { key: 'water', cost: 2 }));
  assert.throws(() => send('a', 'order', { seq: 0, key: 'water', cost: 2 }));
  assert.equal(r.table.stock.water.left, 0);
  gm('undo');
  assert.equal(r.table.stock.water.left, 1);
  assert.equal(r.sheets.a.res.bullets, 5);
  assert.throws(() => gm('undo'));
  assert.equal(goods({ ...r.campaign.ark, food: 21 }).find((x) => x.key === 'grub').n, 3);
});
test('GM purchase requests are private and debit once after approval', () => {
  const { r, gm, send } = game();
  send('a', 'order', { key: 'toolbox', cost: 1 });
  const order = r.table.orders.a;
  assert.equal(r.sheets.a.res.bullets, 5);
  assert.ok(!mesaView(r, { id: 'b' }).orders.a);
  const z = { who: 'a', id: order.id, accept: true };
  assert.throws(() => send('a', 'answer', z));
  gm('answer', z);
  assert.equal(r.sheets.a.items[0].skill, 'jury');
  assert.equal(r.sheets.a.res.bullets, 4);
  assert.throws(() => gm('answer', z));
});
test('trade revalidates both inventories, supports counteroffer and rejects self approval', () => {
  const { r, gm, send } = game();
  send('a', 'offer', { to: 'b', from: { res: { bullets: 4 } }, want: { res: { water: 1 } } });
  const id = r.table.offers.b.id;
  assert.throws(() => send('a', 'trade', { to: 'b', id, accept: true }));
  gm('grant', { who: 'a', bullets: -2 });
  assert.throws(() => send('b', 'trade', { to: 'b', id, accept: true }));
  assert.equal(r.sheets.b.res.water, 1);
  send('b', 'offer', { to: 'a', counter: id, from: { res: { water: 1 } }, want: { res: { bullets: 2 } } });
  assert.ok(!r.table.offers.b);
  const args = { id: r.table.offers.a.id, to: 'a', accept: true };
  send('a', 'trade', args);
  assert.throws(() => send('a', 'trade', args));
  assert.deepEqual([r.sheets.b.res.bullets, r.sheets.a.res.water], [7, 2]);
});
test('shared and private lockers, travel restrictions and rollback', () => {
  const { r, send } = game();
  send('a', 'store', { where: 'home', n: 1, key: 'water' });
  assert.ok(!mesaView(r, { id: 'b' }).lockers.a);
  send('a', 'store', { where: 'shared', key: 'bullets', n: 2 });
  send('b', 'store', { where: 'shared', key: 'bullets', n: 2, back: true });
  assert.equal(r.sheets.b.res.bullets, 7);
  r.campaign.phase = 'journey';
  assert.throws(() => send('a', 'store', { where: 'home', n: 1, key: 'water', back: true }));
  assert.equal(r.table.lockers.a.res.water, 1);
});
test('build, allocate stunts, repair and permanent loss', () => {
  const { r, gm, send, finish } = game();
  gm('scrap', { who: 'a', roll: 111 });
  const job = { kind: 'build', recipe: 'scrapbino', scrap: [r.sheets.a.items[0].id] };
  assert.throws(() => send('a', 'check', job));
  r.sheets.a.role = 'Gearhead';
  r.sheets.a.roleSkill.value = 3;
  r.sheets.a.talents = 'Inventor';
  send('a', 'check', job);
  assert.equal(r.table.jobs.a.dice.mod, 2);
  assert.throws(() => finish('a', 1, ['last']));
  finish('a', 3, ['last', 'quality']);
  const it = r.sheets.a.items[0];
  assert.equal(it.oneUse, false);
  assert.ok(it.bonus > 1);
  it.bonus = 0;
  send('a', 'check', { kind: 'fix', item: it.id });
  finish('a', 1);
  assert.equal(r.sheets.a.items[0].bonus, it.bonusMax);
  r.sheets.a.items[0].bonus = 0;
  send('a', 'check', { kind: 'fix', item: it.id });
  finish('a', 0);
  assert.equal(r.sheets.a.items.length, 0);
});
test('artifact knowledge travels only with instruction or adequate DEV', () => {
  const { r, send, finish } = game();
  const it = sanitizeItem({ ...ARTIFACTS[0], src: 'artifact', understood: false, dev: ['tech', 30] }, 'art');
  r.sheets.a.items.push(it);
  send('a', 'check', { kind: 'understand', item: 'art' });
  finish('a', 2, ['learn'], { teach: ['b'] });
  send('a', 'offer', { to: 'b', from: { item: 'art' } });
  send('b', 'trade', { to: 'b', id: r.table.offers.b.id, accept: true });
  assert.equal(r.sheets.b.items[0].understood, true);
});
test('project prerequisites, contribution once and automatic development', () => {
  const { r, send, finish } = game();
  assert.throws(() => send('a', 'project', { name: 'Oficina' }));
  send('a', 'project', { name: 'Defesas' });
  const def = r.campaign.ark.projects[0],
    args = { target: def.id, skill: 'force', kind: 'work' };
  assert.equal(def.needed, 4);
  send('a', 'check', args);
  finish('a', 2);
  assert.throws(() => send('a', 'check', args));
  send('b', 'check', args);
  finish('b', 2);
  assert.ok(r.campaign.ark.projects[0].done);
  assert.ok(r.campaign.ark.war >= 2);
});
test('declaration comes before dice, defense costs an action and applies stunts', () => {
  const { r, send, start } = game();
  const [a, b] = start();
  assert.throws(() => send(b, 'attack', { kind: 'fight', to: a }));
  send(a, 'attack', { kind: 'fight', to: b });
  const q = r.table.fight.pending;
  assert.ok(!q.attack);
  const id = q.id;
  assert.throws(() => send(a, 'respond', { id, defend: true }));
  send(b, 'respond', { id, defend: true });
  r.table.fight.pending.defense.successes = 2;
  r.table.fight.pending.attack.successes = 1;
  send(b, 'resolve', { id, list: ['cancel', 'fatigue'] });
  send(a, 'resolve', { id, list: [] });
  assert.equal(r.sheets[b].dmg.str, 0);
  assert.equal(r.sheets[a].dmg.agi, 1);
  send(a, 'next');
  assert.equal(r.table.fight.turn[b].action, false);
  send(b, 'maneuver', { kind: 'cover', n: 3 });
  assert.throws(() => send(b, 'maneuver', { kind: 'aim' }));
  send(b, 'next');
  assert.equal(r.campaign.init.round, 2);
});
test('grab limits movement until escape, resolves on successful check', () => {
  const { r, send, start, finish } = game();
  const [a, b] = start();
  send(a, 'attack', { kind: 'fight', to: b });
  const id = r.table.fight.pending.id;
  send(b, 'respond', { id });
  r.table.fight.pending.attack.successes = 2;
  send(a, 'resolve', { id, list: ['hold'] });
  send(a, 'next');
  assert.throws(() => march(r, { id: b }, r.tokens[b], 3, 6));
  send(b, 'check', { kind: 'escape' });
  assert.throws(() => send(b, 'next'));
  finish(b, 1);
  assert.ok(!r.sheets[b].grabbed);
  march(r, { id: b }, r.tokens[b], 3, 6);
  assert.equal(r.table.fight.turn[b].moves, 0);
});
test('equipment, ammo, distance, push, round persistence', () => {
  const { r, send, start } = game();
  const [a, b] = start();
  r.sheets[a].items.push(
    sanitizeItem({ kind: 'weapon', skill: 'shoot', range: 'long', ammo: true, dmg: 1, bonus: 1 }, 'w'),
  );
  const equip = { kind: 'equip', item: 'w', slot: 'main' };
  send(a, 'maneuver', equip);
  const turn = r.table.fight.turn[a];
  assert.equal(turn.selected, 'w');
  assert.equal(turn.action,false);
  assert.equal(turn.moves,1);
  assert.throws(() => send(a,'attack',{kind:'shoot',to:b}));
  send(a,'next');
  send(b,'next');
  send(a,'maneuver',equip);
  assert.equal(r.table.fight.turn[a].action,true);
  send(a, 'attack', { kind: 'shoot', to: b });
  const id = r.table.fight.pending.id;
  assert.equal(r.table.fight.pending.attack.mod, -3);
  assert.equal(r.sheets[a].res.bullets, 4);
  send(a, 'press', { id });
  assert.throws(() => send(a, 'press', { id }));
  send(a, 'resolve', { id, list: [] });
  assert.equal(r.sheets[a].res.bullets, 4);
});
test('armor and cover are depleted in order, PM capped on push', () => {
  const s = blankSheet('A');
  s.items.push({ id: 'i', kind: 'armor', slot: 'body', prot: 2, bonus: 2, understood: true });
  const rolls = [1, 6, 6, 1],
    cover = { cover: 2 };
  const res = protect(s, cover, 2, true, () => rolls.shift());
  assert.equal(res.amount, 0);
  assert.equal(s.items[0].prot, 1);
  assert.equal(cover.cover, 1);
  s.mp = 9;
  push(s, { attr: 'wit', tool: 'i', base: [1, 1], skill: [], gear: [1] });
  assert.equal(s.mp, 10);
  assert.equal(s.dmg.wit, 2);
  assert.equal(s.items[0].bonus, 1);
});
test('session, XP, daily consumption and saved state', () => {
  const { r, gm, send } = game();
  r.sheets.a.mutations = mutations[0][0];
  gm('start');
  assert.equal(r.sheets.a.mp, 1);
  assert.throws(() => gm('start'));
  gm('xp', { who: 'a', n: 5 });
  assert.throws(() => gm('xp', { who: 'a', n: 4 }));
  send('a', 'evolve', { key: 'move' });
  assert.equal(r.sheets.a.skills.move, 1);
  assert.equal(r.sheets.a.xp, 0);
  gm('clock', { hours: 16 });
  assert.equal(r.sheets.a.res.water, 0);
  assert.equal(r.sheets.a.cond.starving, true);
  assert.equal(r.table.day, 2);
  const copy = JSON.parse(JSON.stringify(r));
  assert.equal(mesaView(copy, { id: 'a' }).day, 2);
  gm('endSession');
  gm('start');
  assert.equal(r.table.session, 2);
});
test('helpers are counted once and cannot assist specialist jobs', () => {
  const { r, send } = game();
  assert.throws(() => send('a', 'ask', { skill: 'role' }));
  send('a', 'ask', { skill: 'scout' });
  send('b', 'help', { who: 'a' });
  assert.throws(() => send('b', 'help', { who: 'a' }));
  send('a', 'check', { kind: 'test', skill: 'scout' });
  assert.equal(r.table.jobs.a.dice.mod, 1);
  assert.ok(!r.table.requests.a);
});

test('eight starting roles get legal editable builds, one roll and no duplicate mutation', async () => {
  const { origins, talentList } = await import('../public/livro.js');
  const { r, send } = game();
  const powers = new Set();
  for (const [role, [, bullets, grub, water, keys]] of Object.entries(origins)) {
    r.sheets[role] = blankSheet(role);
    const opts = { role, item: keys.split(' ')[0], talent: talentList[role][0], artifact: true };
    assert.throws(() => send(role, 'create', { ...opts, talent: 'x' }));
    send(role, 'create', opts);
    const s = r.sheets[role];
    assert.equal(
      Object.values(s.attrs).reduce((a, b) => a + b),
      14,
    );
    assert.equal(Object.values(s.skills).reduce((a, b) => a + b) + s.roleSkill.value, 10);
    for (const [k, n] of Object.entries({ bullets, grub, water }))
      assert.ok(s.res[k] >= n && s.res[k] <= 6 * n);
    assert.throws(() => send(role, 'create', opts));
    powers.add(s.mutations);
  }
  assert.equal(powers.size, 8);
});
test('unrevealed artifact remains hidden in a communal locker', () => {
  const { r, send } = game();
  r.sheets.a.items.push(
    sanitizeItem({ name: 'hidden', dev: ['tech', 30], src: 'artifact', understood: false }, 'art'),
  );
  send('a', 'store', { where: 'shared', item: 'art' });
  assert.equal(mesaView(r, { id: 'b' }).lockers.shared.items[0].name, 'Artefato misterioso');
  assert.equal(mesaView(r, { isGM: true }).lockers.shared.items[0].name, 'hidden');
});
test('exploration in a sector reveals the chosen clue and rotation only', () => {
  const { r, send, finish } = game();
  r.sheets.a.role = 'Stalker';
  r.sheets.a.roleSkill.value = 3;
  r.map.sectorId = 's';
  r.sectors = { s: { id: 's', floor: 0, rot: 2, items: [{ kind: 'artifact', x: 10, y: 15 }] } };
  send('a', 'check', { kind: 'path' });
  finish('a', 3, ['rot', 'find']);
  const path = mesaView(r, { id: 'b' }).path;
  assert.deepEqual(path.hint, [10, 15]);
  assert.equal(path.rot, 2);
  send('a', 'check', { kind: 'path' });
  assert.ok(!r.table.jobs.a.options.includes('find'));
});
test('mutations, costs, forced failure and rest', () => {
  const { r, send } = game();
  const s = r.sheets.a;
  s.mutations = 'Velocista';
  s.mp = 2;
  s.res.grub = 3;
  s.dmg.str = 2;
  assert.throws(() => send('a', 'cast', { key: 'Velocista', cost: 3, index: 0 }));
  send('a', 'cast', { key: 'Velocista', cost: 1, index: 0, attr: 'agi', to: 'a' });
  assert.ok(r.sheets.a.mp <= 2);
  send('a', 'rest', { grub: 2, sleep: true });
  assert.equal(r.sheets.a.dmg.str, 0);
  assert.equal(r.sheets.a.res.grub, 1);
});

test('a cast leaves an animation cue; insect wings keep the mutant aloft until landing', () => {
  const { r, send, gm, start } = game();
  const s = r.sheets.a;
  s.mutations = 'Asas de Inseto';
  s.mp = 5;
  send('a', 'cast', { key: 'Asas de Inseto', cost: 1, index: 0, attr: 'agi', to: 'b' });
  assert.equal(r.table.fx.key, 'Asas de Inseto');
  assert.equal(r.table.fx.effect, 'Voar');
  assert.equal(r.table.fx.token, 'a');
  assert.equal(r.table.fx.to, 'b');
  assert.equal(r.table.aura.a, 'fly');
  assert.equal(mesaView(r, { id: 'b' }).aura.a, 'fly');
  send('a', 'land');
  assert.equal(r.table.aura.a, undefined);
  assert.equal(r.table.fx.effect, 'Pousar');
  assert.throws(() => send('a', 'land'));
  // the fight's result says whether it was a melee or a ranged attack
  const [u, v] = start();
  r.table.fight.turn[u].action = true;
  send(u, 'attack', { kind: 'fight', to: v });
  const q = r.table.fight.pending;
  if (q.step === 'react') send(v, 'respond', { id: q.id });
  if (r.table.fight.pending.step === 'guard') send(v, 'resolve', { id: q.id, list: [] });
  send(u, 'resolve', { id: q.id, list: [] });
  assert.equal(r.table.fight.last.kind, 'fight');
  r.table.aura[u] = 'fly';
  gm('end');
  assert.deepEqual(r.table.aura, {});
});

test('guided creation reserves cards, validates point pools and commits individual dice exactly once', async () => {
  const { startingBuild, split } = await import('../public/livro.js');
  const { r, send } = game();
  r.sheets.a = blankSheet('A');
  r.sheets.b = blankSheet('B');
  send('a', 'drawOrigin');
  send('b', 'drawOrigin');
  const card = r.sheets.a.birthCard;
  assert.notEqual(card, r.sheets.b.birthCard);
  assert.throws(() => send('a', 'drawOrigin'));
  const opts = {
    guided: true,
    role: 'Dog Handler',
    name: 'Lua',
    dogName: 'Sol',
    look: 'Capa',
    dream: 'Éden',
    partner: 'B',
    rival: 'C',
    protect: 'D',
    den: 'Ônibus',
    loss: 'str',
    talent: 'Sabujo',
    item: 'chain',
    card,
    ...startingBuild('Dog Handler'),
  };
  opts.attrs = { str: 2, agi: 5, wit: 4, emp: 3 };
  opts.skills.role = 1;
  opts.skills.heal = 2;
  for (const bad of [
    { card: 'falsa' },
    { attrs: { str: 5, agi: 2, wit: 4, emp: 3 } },
    { attrs: { ...opts.attrs, str: 3 } },
    { skills: { ...opts.skills, role: 0, heal: 3 } },
    { skills: { ...opts.skills, heal: 1 } },
    { loss: 'other' },
    { item: 'bow' },
  ]) {
    assert.throws(() => send('a', 'create', { ...opts, ...bad }));
    assert.deepEqual(r.sheets.a.res, blankSheet().res);
    assert.equal(r.sheets.a.birthCard, card);
  }
  send('a', 'create', opts);
  const a = r.sheets.a;
  assert.equal(a.attrs.str, 1);
  assert.equal(a.roleSkill.value, 1);
  assert.equal(a.dogName, 'Sol');
  assert.equal(r.tokens.a.icon, 'doghandler');
  assert.equal(split(a.mutations)[0], card);
  assert.equal(new Set([...split(a.mutations), r.sheets.b.birthCard]).size, 3);
  assert.equal(a.birthCard, undefined);
  for (const [k, dice] of Object.entries(a.birthRolls)) {
    assert.equal(dice.length, 1);
    assert.equal(dice[0], a.res[k]);
  }
  assert.throws(() => send('a', 'create', opts));
  assert.throws(() => send('a', 'drawOrigin'));
});

test('live player stats follow combat, trauma, recovery and armor depletion', async () => {
  const { combatStats } = await import('../public/combat-stats.js');
  const { protect } = await import('../conflict.js');
  const { r, start, gm } = game();
  const active = start()[0];
  const stats = () => combatStats(r.sheets[active], Object.values(r.tokens), r.table.fight, active);
  assert.equal(stats().turn.moves, 1);
  assert.equal(stats().active, true);
  gm('maneuver', { kind: 'cover', n: 3 });
  assert.equal(stats().turn.cover, 3);
  assert.equal(stats().turn.moves, 0);
  const s = r.sheets[active];
  s.items.push({ key: 'coat', kind: 'armor', slot: 'body', prot: 3, understood: true });
  s.items.push({ key: 'shield', kind: 'armor', slot: 'off', prot: 1, understood: true });
  assert.equal(stats().protection, 4);
  protect(s, stats().turn, 2, true, () => 1);
  assert.equal(stats().turn.cover, 0);
  assert.equal(stats().protection, 0);
  const pool = stats().fight;
  s.dmg.str = 2;
  assert.equal(stats().current.str, 1);
  assert.equal(stats().fight, pool - 2);
  s.dmg.str = 0;
  assert.equal(stats().fight, pool);
  s.dmg.wit = 3;
  assert.equal(stats().down, true);
  gm('end');
  assert.equal(stats().turn, undefined);
});

test('Ark battles lock ones and sixes, apply the casualty table and recover a level daily', async () => {
  const { battleResult } = await import('../ark-rules.js');
  for (const n of [-2, -1, 0, 1, 2]) {
    const result = battleResult(Array(2 + n).fill(6), [6, 6], () => 3);
    assert.equal(result.dead, (2 - n) * 3);
    assert.equal(result.destroyed, n === -2 ? 3 : n === -1 ? 1 : 0);
  }
  const { r, send, gm } = game();
  r.campaign.ark.war = 13;
  assert.throws(() => send('a', 'siege', { enemy: 2 }));
  gm('siege', { enemy: 2, alert: true });
  assert.equal(r.table.siege.ark.length, 3);
  r.table.siege.ark = [1, 6, 3];
  gm('siegePush', { side: 'ark' });
  assert.deepEqual(r.table.siege.ark.slice(0, 2), [1, 6]);
  r.table.siege.ark = [1, 6, 6];
  r.table.siege.enemy = [2, 2];
  gm('siegeEnd');
  assert.equal(r.table.population, 200);
  assert.equal(r.table.fatigue, 1);
  gm('clock', { hours: 24 });
  assert.equal(r.table.fatigue, 0);
});

test('Expeditions require a majority and a return before granting DEV', () => {
  const { r, gm, send } = game();
  const data = { origin: 'A1', ruin: 'Biblioteca', stat: 'culture', participate: true };
  assert.throws(() => gm('expedition', data));
  data.approved = true;
  assert.throws(() => send('a', 'expedition', data));
  gm('expedition', data);
  const [t] = r.table.expeditions;
  assert.ok(t.distance >= 2 && t.distance <= 12);
  const before = r.campaign.ark.culture;
  gm('returnParty', { id: t.id, outcome: 'success' });
  assert.ok(r.campaign.ark.culture >= before + 2);
  assert.throws(() => gm('returnParty', { id: t.id, outcome: 'success' }));
  assert.throws(() => gm('expedition', data));
  r.table.session++;
  gm('expedition', { ...data, participate: false });
  const message = { id: r.table.expeditions[0].id, alternate: 'food' };
  assert.throws(() => gm('returnParty', message));
  r.table.session++;
  gm('returnParty', message);
  assert.throws(() => gm('returnParty', message));
});

test('Clinic checks the doctor and prevents repeat treatment of the same injury', () => {
  const { r, send } = game();
  r.tokens.doc = { id: 'doc', icon: 'medic', resident: true, hidden: true };
  r.table.npc.doc = blankSheet('Médico');
  r.table.npc.doc.skills.heal = 3;
  r.sheets.a.wounds = [{ id: 'cut', days: 6, limit: '' }];
  const visit = { id: 'doc', wound: 'cut' };
  assert.throws(() => send('a', 'clinic', visit));
  r.tokens.doc.hidden = false;
  assert.throws(() => send('b', 'clinic', visit));
  send('a', 'clinic', visit);
  assert.ok([3, 6].includes(r.sheets.a.wounds[0].days));
  assert.throws(() => send('a', 'clinic', visit));
});

test('Arena announcements belong to the GM on the camp surface and leave a journal entry', () => {
  const { r, send, gm } = game();
  const data = { type: 'Festival', message: 'Hoje na arena' };
  assert.throws(() => gm('arenaStart', data));
  r.map.sectorId = 'ark';
  r.sectors = { ark: { id: 'ark', camp: true, floor: 0, floors: [{ level: 0 }, { level: -1 }] } };
  assert.throws(() => send('a', 'arenaStart', data));
  assert.throws(() => gm('arenaStart', { ...data, message: ' ' }));
  assert.throws(() => gm('arenaStart', { ...data, type: 'outro' }));
  gm('arenaStart', data);
  assert.equal(mesaView(r, { id: 'a' }).arena.message, data.message);
  assert.throws(() => gm('arenaStart', data));
  assert.throws(() => send('b', 'arenaEnd'));
  gm('arenaEnd');
  assert.ok(!r.table.arena);
  assert.match(r.table.history[1].line, /Hoje na arena/);
  r.sectors.ark.floor = 1;
  assert.throws(() => gm('arenaStart', data));
});
test('walking square by square: one manoeuvre pays for two squares, two strides at most', () => {
  const { r, start } = game();
  start();
  const id = r.table.fight.active,
    t = r.tokens[id],
    b = r.table.fight.turn[id];
  const walk = () => {
    march(r, { id }, t, t.x + 1, t.y, true);
    t.x++;
  };
  walk();
  assert.equal(b.moves, 0);
  assert.equal(b.action, true);
  walk(); // second square of the same stride: free
  assert.equal(b.action, true);
  walk(); // a new stride takes the action
  assert.equal(b.action, false);
  walk();
  assert.throws(walk, /Manobras/);
});

import { odds, gap, range, budget, coverAt } from '../public/tactics.js';
import { relics, nextRelic } from '../public/relics.js';
import { itemIconSvg } from '../public/item-icons.js';

test('forecast counts net successes and measures between token edges', () => {
  assert.equal(odds(0, -1, 0), 0);
  assert.ok(Math.abs(odds(1, -1, 0) - 5 / 36) < 1e-10);
  assert.ok(Math.abs(odds(3, 2, 1) - (1 - (5 / 6) ** 6)) < 1e-10);
  assert.equal(gap({ x: 1, y: 1, size: 3 }, { x: 4, y: 3, size: 1 }), 1);
  assert.deepEqual(
    [1, 2, 3, 15, 16].map((n) => range(n, 2)),
    [0, 1, 2, 2, 3],
  );
});
test('mixed drag and step consume the same stride, preserving partial movement', () => {
  const { r, start } = game();
  const [id] = start(),
    t = r.tokens[id],
    b = r.table.fight.turn[id];
  b.cover = 4;
  b.aim = 1;
  march(r, { id }, t, t.x, 6, true);
  t.y = 6;
  assert.equal(b.cover + b.aim, 0);
  assert.equal(budget(b, false).normal, 1);
  march(r, { id }, t, t.x, 7);
  t.y = 7;
  assert.equal(b.action, true);
  march(r, { id }, t, t.x, 8);
  t.y = 8;
  assert.equal(b.action, false);
  assert.equal(budget(b, false).max, 1);
  assert.throws(() => march(r, { id }, t, t.x, 10));
  march(r, { id }, t, t.x, 9, true);
  t.y = 9;
  assert.equal(budget(b, false).max, 0);
  assert.throws(() => march(r, { id }, t, t.x, 10, true));
});
test('sector cover requires adjacent solid terrain and ignores inflated player ratings', () => {
  const { r, start, send } = game();
  const [id] = start(),
    t = r.tokens[id];
  r.map.sectorId = 'z';
  r.sectors = { z: { id: 'z', cols: 20, rows: 20, tiles: '.'.repeat(400), walls: {} } };
  assert.throws(() => send(id, 'maneuver', { kind: 'cover', n: 7 }), /adjacente/);
  assert.equal(r.table.fight.turn[id].moves, 1);
  const a = r.sectors.z.tiles.split('');
  a[(t.y - 1) * 20 + t.x] = 'g';
  r.sectors.z.tiles = a.join('');
  send(id, 'maneuver', { kind: 'cover', n: 7 });
  assert.equal(r.table.fight.turn[id].cover, 3);
  assert.equal(coverAt('..#...', 3, { x: 0, y: 1, size: 1 }), 0);
});
test('an unseen target cannot be attacked by id even when initiative is public', () => {
  const { r, start, send } = game();
  const [id, to] = start();
  r.map.fog = true;
  r.map.revealed = {};
  assert.throws(() => send(id, 'attack', { kind: 'fight', to }), /alvo/);
  assert.equal(r.table.fight.turn[id].action, true);
  r.map.revealed[r.tokens[to].x + ',5'] = 1;
  send(id, 'attack', { kind: 'fight', to });
  assert.equal(r.table.fight.pending.step, 'react');
});
test('only entry relics are sold and every upgrade has a unique icon', () => {
  const { r } = game();
  assert.equal(new Set(relics.map((it) => itemIconSvg(it))).size, 12);
  for (const item of relics) {
    assert.equal(
      goods(r.campaign.ark).some((x) => x.key === item.key),
      item.tier === 0,
    );
    assert.equal(nextRelic(item)?.tier, item.tier === 2 ? undefined : item.tier + 1);
  }
});
test('workshop charges exact materials and preserves identity, slot and wear through tier III', () => {
  const { r, send, gm } = game();
  gm('price', { key: 'echo1', price: 4, left: 1 });
  send('a', 'order', { key: 'echo1', cost: 4 });
  const s = r.sheets.a,
    gear = s.items.find((x) => x.key === 'echo1');
  assert.equal(gear.kind, 'weapon');
  gear.slot = 'main';
  gear.bonus = 0;
  const item = gear.id;
  const ids = Array.from({ length: 6 }, (_, i) => 'part' + i);
  s.items.push(...ids.map((k) => sanitizeItem({ kind: 'scrap', src: 'scrap' }, k)));
  assert.throws(() => send('a', 'reforge', { item, scrap: [ids[0], ids[0]] }));
  assert.throws(() => send('a', 'reforge', { item, scrap: [ids[0], item] }));
  assert.equal(r.sheets.a.res.bullets, 1);
  send('a', 'reforge', { item, scrap: ids.slice(0, 2) });
  const current = () => r.sheets.a.items.find((x) => x.id === item);
  assert.equal(current().key, 'echo2');
  assert.equal(current().bonus, 1);
  assert.equal(current().slot, 'main');
  assert.equal(r.sheets.a.res.bullets, 0);
  assert.throws(() => send('a', 'reforge', { item, scrap: ids.slice(2) }));
  r.sheets.a.res.bullets = 2;
  send('a', 'reforge', { item, scrap: ids.slice(2) });
  assert.equal(current().key, 'echo3');
  assert.equal(current().dmg, 2);
  assert.equal(current().bonus, 1);
  assert.equal(r.sheets.a.items.filter((x) => ids.includes(x.id)).length, 0);
  assert.throws(() => send('a', 'reforge', { item, scrap: [] }));
});
test('reinforcements placed on a busy square appear on distinct free cells', () => {
  const { r, gm } = game();
  gm('npc', { kind: 'ghoul', x: 3, y: 5 });
  gm('npc', { kind: 'ghoul', x: 3, y: 5 });
  const cells = Object.values(r.tokens).map((t) => t.x + ',' + t.y);
  assert.equal(new Set(cells).size, 4);
});
test('cover sides name each solid edge so the map can draw a shield there', async () => {
  const { coverSides } = await import('../public/tactics.js');
  // a wall (#, 6) west of the square and a bush-like crate (g, 3) to the south
  const tiles = '...' + '#..' + '.g.';
  assert.deepEqual(coverSides(tiles, 3, { x: 1, y: 1, size: 1 }), [[-1, 0, 6], [0, 1, 3]]);
  assert.deepEqual(coverSides(tiles, 3, { x: 2, y: 0, size: 1 }), []);
});

test('Zelador knocks out the last player and releases the map after resolution', () => {
  const { r, gm } = game();
  delete r.tokens.b.owner;
  r.table.npc.b = blankSheet('Zelador');
  gm('begin', { ids: ['a', 'b'] });
  if (r.table.fight.active === 'a') gm('next');
  gm('attack', { kind: 'fight', to: 'a' });
  const id = r.table.fight.pending.id;
  gm('respond', { id });
  Object.assign(r.table.fight.pending.attack, { successes: 1, damage: 9 });
  gm('resolve', { id, list: [] });
  assert.equal(r.table.outcome.title, 'Derrota');
  assert.equal(r.table.fight, null);
  assert.equal(r.campaign.phase, 'ark');
  assert.deepEqual(r.campaign.init.list, []);
  assert.equal(r.sheets.a.dmg.str, r.sheets.a.attrs.str);
});

test('guard costs the turn and reduces attacks until the next turn', () => {
  const { r, start, send, gm } = game();
  const [a, b] = start();
  send(a, 'guard');
  assert.equal(r.table.fight.active, b);
  send(b, 'attack', { kind: 'fight', to: a });
  const { id, mod } = r.table.fight.pending;
  assert.equal(mod, -2);
  gm('respond', { id });
  r.table.fight.pending.attack.successes = 0;
  gm('resolve', { id, list: [] });
  gm('next');
  if (r.table.fight.active === b) gm('next');
  assert.ok(!r.table.fight.turn[a].guarding);
});

test('skip fallen allies and finish when the last NPC falls', () => {
  const { r, gm } = game();
  r.tokens.c = { ...r.tokens.b, owner: null, id: 'c', x: 5 };
  r.table.npc.c = blankSheet('Zelador');
  gm('begin', { ids: ['a', 'b', 'c'] });
  r.sheets.a.dmg.str = r.sheets.a.attrs.str;
  for (let i = 0; i < 6; i++) {
    gm('next');
    assert.notEqual(r.table.fight.active, 'a');
  }
  r.table.npc.c.dmg.str = r.table.npc.c.attrs.str;
  gm('next');
  for (const isGM of [false, true]) assert.equal(mesaView(r, { id: 'a', isGM }).npc.c.defeated, true);
  r.table.npc.c.dmg.str = 0;
  assert.equal(mesaView(r, { id: 'a' }).npc.c.defeated, false);
  assert.equal(r.table.outcome.title, 'Vitória');
  assert.equal(r.table.fight, null);
});

test('combat boundary prompts without spending, then resolves flight and reentry', async t => {
  const { default: crypto } = await import('node:crypto');
  const { syncBuiltinESMExports } = await import('node:module');
  const { r, start, gm } = game();
  const [a, b] = start();
  let f = r.table.fight, i = r.campaign.init;
  assert.deepEqual(f.area, { left: 0, top: 1, right: 9, bottom: 10 });
  const exit = (id, seq) => {
    const tok = r.tokens[id];
    tok.y = 9;
    return march(r, { id }, tok, tok.x, 10, true, null, null, seq);
  };
  const before = structuredClone(f);
  assert.deepEqual(exit(a), { prompt: r.table.seq, stop: true });
  assert.deepEqual(f, before);
  assert.throws(() => exit(b, r.table.seq));
  assert.throws(() => exit(a, r.table.seq - 1));
  let face = 2;
  const mock = t.mock.method(crypto, 'randomInt', () => face);
  syncBuiltinESMExports();
  t.after(() => { mock.mock.restore(); syncBuiltinESMExports(); });
  assert.equal(exit(a, r.table.seq).stop, true);
  assert.equal(f.turn[a].action, false);
  assert.equal(f.active, a);
  assert.throws(() => exit(a, r.table.seq));
  gm('next');
  f = r.table.fight;
  i = r.campaign.init;
  face = 6;
  r.table.aura[b] = 'fly';
  r.table.aura[a] = 'shield';
  assert.match(exit(b, r.table.seq).message, /fugiu/);
  assert.deepEqual(r.table.aura, { [a]: 'shield' });
  assert.equal(i.round, 2);
  assert.equal(f.active, a);
  assert.equal(f.turn[b], undefined);
  const tok = r.tokens[b];
  tok.y = 10;
  march(r, { id: b }, tok, tok.x, 11, true);
  assert.deepEqual(f.fled, [b]);
  march(r, { id: b }, tok, tok.x, 9, true);
  assert.deepEqual(i.list.map(e => e.id), [a, b]);
  assert.equal(f.active, a);
  assert.equal(f.turn[b].action, true);
  gm('next');
  f = r.table.fight;
  i = r.campaign.init;
  assert.equal(f.active, b);
  exit(b, r.table.seq);
  exit(a, r.table.seq);
  assert.equal(r.table.fight, null);
  assert.equal(r.campaign.phase, 'ark');
  assert.deepEqual(i.list, []);

  gm('npc', { kind: 'ghoul', x: 5, y: 5 });
  const npc = Object.keys(r.table.npc)[0];
  r.tokens[a].y = 5;
  gm('begin', { ids: [a, npc] });
  if (r.table.fight.active !== a) gm('next');
  exit(a, r.table.seq);
  assert.equal(r.table.fight, null);
  assert.deepEqual(r.campaign.init.list, []);
});

for (const book of [false, true]) test('rest spends provisions and applies sleep and connection (book=' + book + ')', () => {
  const { r, send } = game();
  r.table.book = book;
  const s = r.sheets.a;
  s.dmg = { str: 1, agi: 1, wit: 1, emp: 1 };
  s.cond.starving = true;
  s.res.grub = 1;
  const plan = { grub: 1, water: 1, sleep: true, bond: true };
  assert.throws(() => send('a', 'rest', plan));
  assert.equal(r.sheets.a.res.grub, 1);
  s.res.grub++;
  send('a', 'rest', plan);
  assert.deepEqual(r.sheets.a.dmg, { str: 0, agi: 0, wit: 0, emp: 0 });
  assert.equal(r.sheets.a.res.grub, 0);
  assert.equal(r.sheets.a.res.water, 0);
});

test('acid costs an action, rejects invalid targets and can end combat', () => {
  const { r, send, start } = game();
  const [a, b] = start();
  Object.assign(r.sheets[a], { mp: 5, mutations: 'Cuspe Ácido' });
  const power = { key: 'Cuspe Ácido', cost: 2, index: 0, attr: 'wit' };
  assert.throws(() => send(a, 'cast', { ...power, to: 'missing' }));
  assert.equal(r.sheets[a].mp, 5);
  r.sheets[b].attrs.str = 2;
  send(a, 'cast', { ...power, to: b });
  assert.equal(r.sheets[b].dmg.str, 2);
  assert.equal(r.sheets[b].wounds.length, 1);
  assert.ok(!r.table.fight);
});

test('reactive protection only reduces the pending hit and preserves the action', () => {
  const { r, send, start } = game();
  const [a, b] = start();
  Object.assign(r.sheets[b], { mp: 4, mutations: 'Insetóide' });
  const power = { key: 'Insetóide', index: 0, cost: 1, attr: 'wit' };
  assert.throws(() => send(b, 'cast', power));
  send(a, 'attack', { kind: 'fight', to: b });
  const id = r.table.fight.pending.id;
  send(b, 'cast', power);
  assert.equal(r.table.fight.turn[b].action, true);
  send(b, 'respond', { id });
  Object.assign(r.table.fight.pending.attack, { successes: 1, damage: 2 });
  send(a, 'resolve', { id, list: [] });
  assert.equal(r.sheets[b].dmg.str, 1);
  assert.ok(!r.table.fight.pending);
});

test('Ark mechanic makes permanent equipment for non-Gearheads with exact payment', () => {
  const { r, send } = game();
  const s = r.sheets.a;
  s.role = 'Stalker';
  const scrap = ['part1', 'part2'];
  s.items.push(...scrap.map(k => sanitizeItem({ kind: 'scrap', src: 'scrap' }, k)));
  const order = { key: 'machete', scrap };
  assert.throws(() => send('a', 'commission', { ...order, key: 'unknown' }));
  assert.throws(() => send('a', 'commission', { ...order, scrap: ['part1', 'part1'] }));
  s.res.bullets = 1;
  assert.throws(() => send('a', 'commission', order));
  assert.equal(r.sheets.a.items.length, 2);
  s.res.bullets = 2;
  send('a', 'commission', order);
  const [item] = r.sheets.a.items;
  assert.equal(r.sheets.a.items.length, 1);
  assert.equal(item.key, 'machete');
  assert.equal(item.dmg, 2);
  assert.equal(item.oneUse, false);
  assert.equal(r.sheets.a.res.bullets, 0);
});

test('a melee mutation requires proximity and spends exactly the action', () => {
  const { r, send, start } = game();
  const [a, b] = start();
  Object.assign(r.sheets[a], { mp: 4, mutations: 'Homem-Fera' });
  const power = { key: 'Homem-Fera', index: 0, cost: 1, attr: 'wit', to: b };
  r.tokens[b].x = 10;
  assert.throws(() => send(a, 'cast', power), /Aproxime/);
  r.tokens[b].x = r.tokens[a].x + 1;
  send(a, 'cast', power);
  assert.equal(r.sheets[b].dmg.str, 1);
  assert.equal(r.table.fight.turn[a].action, false);
  assert.equal(r.table.fight.turn[a].moves, 1);
  assert.throws(() => send(a, 'cast', power));
});

test('disorientation lasts until the affected player takes the next turn', () => {
  const { r, send, start } = game();
  const [a, b] = start();
  r.table.used[a] = { blocked: true };
  send(a, 'next');
  assert.equal(r.table.used[a].blocked, true);
  send(b, 'next');
  if (r.table.fight.active === b) send(b, 'next');
  assert.equal(r.table.used[a].blocked, false);
});

test('two held weapons require an explicit switch and keep reload state', () => {
  const { r, start, send } = game();
  for (const sheet of Object.values(r.sheets)) {
    sheet.items = ['off','main'].map(slot=>({
      ...sanitizeItem({kind:'weapon',skill:'shoot',range:'short',dmg:1},slot), slot
    }));
  }
  const [a,b]=start();
  const turn = r.table.fight.turn[a];
  assert.equal(turn.selected,'main');
  turn.reload.off=true;
  const swap = {kind:'equip',item:'off',slot:'off'};
  assert.throws(()=>send(b,'maneuver',swap));
  send(a,'maneuver',swap);
  assert.throws(()=>send(a,'maneuver',{...swap,item:'main',slot:'main'}));
  send(a,'next');
  send(b,'next');
  assert.equal(r.table.fight.turn[a].selected,'off');
  assert.throws(()=>send(a,'attack',{kind:'shoot',to:b}), /Prepare/);
});

test('finishing hit survives settlement, caps displayed loss and is undone with the exchange', () => {
  const { r, start, send, gm } = game();
  const [a,b]=start();
  r.sheets[b].attrs.str=1;
  send(a,'attack',{kind:'fight',to:b});
  const id=r.table.fight.pending.id;
  send(b,'respond',{id,defend:false});
  r.table.fight.pending.attack.successes=3;
  send(a,'resolve',{id,list:['damage','damage']});
  assert.equal(r.table.fight,null);
  assert.equal(r.table.outcome.last.damage,1);
  assert.deepEqual(r.table.outcome.recap.at(-1).changes,[{from:a,to:b,attr:'str',loss:1}]);
  gm('undo');
  assert.equal(r.table.fight.pending.id,id);
  assert.equal(r.table.outcome,undefined);
});
