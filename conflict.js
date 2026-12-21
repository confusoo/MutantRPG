import { has, beasts } from './public/livro.js';
import { slotFits, SLOTS } from './items.js';
import { blankSheet } from './sheet.js';
import { tokenOnMap, activeSector, tokenVisible, layer, tokLevel } from './sectors.js';
import { isCovil } from './public/saurian-height.js';
import { vehicleTerrain, effective, campGround, attackObstruction, reachable, fits, blockedBy } from './sector-rules.js';
import {
  id,
  fail,
  d6,
  num,
  text,
  now,
  hurt,
  down,
  change,
  roll,
  push,
  consume,
  picks,
  describe,
  fightActor,
  getItem,
  take,
} from './mesa-core.js';
import { attackRange, elevationNote, modifier, budget, coverAt } from './public/tactics.js';
import { weapon, initialWeapon, usableWeapon, protectionLayers } from './public/combat-stats.js';
import { ramTarget, crash, rideRoll, shell, wearGear, strikeVehicle, isVehicle, keepVehicle } from './vehicles.js';
export function initiative(r, entries) {
  const groups = new Map();
  for (const x of entries) {
    const s = fightActor(r, x.id);
    const key = s?.group || x.id;
    if (!groups.has(key))
      groups.set(key, {
        value: d6() + (has(s || {}, 'Combatente veterano') ? 2 : 0),
        agi: s ? now(s, 'agi') : 0,
        tie: Math.random(),
      });
    Object.assign(x, groups.get(key));
  }
  return sort(entries);
}
function sort(list) {
  return list.sort((a, b) => b.value - a.value || b.agi - a.agi || a.tie - b.tie);
}
// step = one square walked with the keyboard or joystick: one manoeuvre pays
// for a stride of 2 squares (4 when fast), the same rate as a drag
export function march(r, p, t, x, y, step = false, veh = null, dist = null, confirmSeq = undefined) {
  const f = r.table?.fight;
  // t is the one whose turn pays; body is what moves (the token, or the vehicle it drives)
  const body = veh || t;
  if (!f || p.isGM || (x === body.x && y === body.y)) return;
  const area = f.area;
  const inside = area && x >= area.left && x + (body.size || 1) <= area.right &&
    y >= area.top && y + (body.size || 1) <= area.bottom;
  const party = veh ? veh.veh.riders : [t.id];
  if (f.fled?.includes(t.id)) {
    if (!inside) return;
    fail(!f.pending && !Object.keys(r.table.jobs).length, 'Aguarde a resolução da ação.');
    const list = r.campaign.init.list;
    for (const key of party.filter(k => f.fled.includes(k))) {
      const token = r.tokens[key];
      f.fled.splice(f.fled.indexOf(key), 1);
      list.push({ id: key, name: token.label, color: token.color, value: Math.min(0, list.at(-1).value - 1), agi: 0, tie: 0 });
      f.turn[key] = { action: true, moves: 1, reload: {}, ...f.fledLoadout?.[key], acted: false };
    }
    r.table.seq++;
    return { message: t.label + ' voltou ao combate • última iniciativa' };
  }
  const b = f.turn[t.id],
    s = fightActor(r, t.id);
  fail(
    t.id === f.active &&
      !f.pending &&
      b &&
      !s.grabbed &&
      !s.holding &&
      !s.prone &&
      !Object.keys(r.table.jobs).length,
    'Aguarde seu turno ou resolva a ação.',
  );
  // The GM can be on the beach while the active player is in the reactor.
  const live = activeSector(r);
  const level = isCovil(live) ? tokLevel(live, body) : undefined;
  const sec = level === undefined ? live : layer(live, level);
  const { size, free, max } = budget(b, down(s), !!veh);
  // search as far as the budget reaches (a fast mutant with a spare step can pass 8)
  const distance =
    dist ??
    (sec
      ? reachable(vehicleTerrain(effective(sec.tiles, sec.cols, sec.walls, campGround(sec)),
          sec.cols, Object.values(r.tokens).filter(t => tokenOnMap(r, t, level)), body), sec.cols, sec.rows, body, Math.max(1, max), sec).get(
          x + ',' + y,
        )
      : Math.max(Math.abs(x - body.x), Math.abs(y - body.y)));
  fail(distance > 0 && distance <= max && (!step || distance === 1), 'Manobras insuficientes.');
  const n = Math.max(0, Math.ceil((distance - free) / size));
  if (area && !inside && t.owner) {
    fail(b.action && !down(s), 'Fugir exige uma ação.');
    const leaving = party.filter(k => f.turn[k]);
    fail(leaving.every(k => !f.turn[k].holds && !f.turn[k].heldBy), 'Resolva o agarrão.');
    if (confirmSeq === undefined) return { prompt: r.table.seq, stop: true };
    fail(confirmSeq === r.table.seq, 'O combate mudou. Tente novamente.');
    const dice = veh ? rideRoll(s, veh) : roll(s, 'agi', s.skills.move || 0);
    const message = t.label + ' • Mover [' + [...dice.base, ...dice.skill, ...dice.gear].join(', ') + '] • ';
    b.action = false;
    r.table.seq++;
    if (!dice.successes) return { message: message + 'falhou na fuga', stop: true };
    const i = r.campaign.init;
    // Keep the next surviving participant in order, even when passengers leave too.
    i.turn = i.list.slice(0, i.turn).filter(e => !leaving.includes(e.id)).length;
    i.list = i.list.filter(e => !leaving.includes(e.id));
    for (const key of leaving) {
      (f.fledLoadout ??= {})[key] = {selected:f.turn[key].selected, reload:f.turn[key].reload};
      delete f.turn[key];
      delete r.table.aura[key];
      f.fled.push(key);
    }
    if (!i.list.some(e => r.tokens[e.id].owner)) closeFight(r);
    else if (i.turn >= i.list.length) {
      i.round++;
      startRound(r, i.list);
    } else f.active = i.list[i.turn].id;
    if (r.table.fight) {
      enterTurn(r);
      settleFight(r);
    }
    return { message: message + 'fugiu' + (r.table.fight ? '' : ' • Conflito encerrado') };
  }
  if (n > b.moves) b.action = false;
  b.moves = Math.max(0, b.moves - n);
  b.strides = (b.strides || 0) + n;
  b.stride = free + n * size - distance;
  b.cover = 0;
  b.aim = 0;
}
function startRound(r, entries) {
  const f = r.table.fight;
  for (const x of entries) {
    const b = f.turn[x.id] || {};
    x.value += b.next || 0;
    f.turn[x.id] = {
      ...(f.id ? {selected: b.selected === undefined ? initialWeapon(fightActor(r,x.id)) : b.selected} : {}),
      guarding: !!b.guarding,
      action: !b.debt,
      moves: 1,
      cover: b.cover || 0,
      reload: b.reload || {},
      holds: b.holds,
      heldBy: b.heldBy,
      acted: false,
    };
  }
  sort(entries);
  r.campaign.init.turn = 0;
  f.active = entries[0].id;
}
// Resolve on the attacker's actual deck even if the GM is looking elsewhere.
// No height, range, or modifier from the socket payload is trusted.
export function aimAt(r, p, a, b, kind) {
  const live = activeSector(r);
  const covil = isCovil(live);
  const level = covil ? tokLevel(live, a) : undefined;
  const sec = covil ? layer(live, level) : live;
  if (covil) {
    fail(b && !b.hidden && tokenOnMap(r, a, level) && tokenOnMap(r, b, level) && tokenVisible(r, b, p),
      'Selecione um alvo visível no mesmo andar.');
  } else if (kind !== 'ram' && !b.veh) {
    fail(tokenOnMap(r, b) && tokenVisible(r, b, p), 'Selecione um alvo ativo.');
  }
  const aim = attackRange(sec, a, b, r.table.fight.scale);
  if (kind !== 'shoot') fail(!aim.steep, 'Desnível de mais de um nível. Aproxime-se pelo mesmo patamar.');
  if (sec && (covil || (kind !== 'ram' && !b.veh))) {
    const terrain = effective(sec.tiles, sec.cols, sec.walls, campGround(sec));
    const blocked = attackObstruction(sec, terrain, sec.cols, sec.rows, a, b);
    fail(!blocked, blocked);
  }
  return aim;
}

function attackRoll(s, q, def = false, r = null) {
  // running someone down: Agility + Move + the vehicle's Gear Bonus
  if (!def && q.kind === 'ram') return rideRoll(s, r.tokens[q.veh], q.mod);
  const key = def ? 'fight' : q.kind;
  const tool = q.hold ? null : weapon(s, key, def ? undefined : q);
  fail(tool || key === 'fight', 'Equipe um item compatível.');
  const attr = key === 'shoot' || (def && has(s, 'Peso mosca')) ? 'agi' : 'str';
  const mod = def ? (has(s, 'Bom jogo de pernas') ? 2 : 0) - (q.armed && !tool ? 2 : 0) : q.mod;
  const a = roll(s, attr, s.skills[key], tool, mod);
  a.damage = tool?.dmg || (has(s, 'Golpe surpresa') ? 2 : 1);
  return a;
}
export function protect(s, b, amount, ranged, die = d6, car = null) {
  const report = [];
  const layers = [
    ...(ranged && b.cover ? [{ pt: 'Cobertura', prot: b.cover, cover: true }] : []),
    // inside a vehicle, its shell takes the blow first
    ...(car ? [car.veh] : []),
    ...protectionLayers(s),
  ];
  for (const i of layers) {
    if (!amount || !i.prot) continue;
    const dice = Array.from({ length: i.prot }, die),
      blocked = dice.filter((x) => x === 6).length;
    const lost = dice.filter((x) => x === 1).length;
    i.prot -= lost;
    if (i.cover) b.cover = i.prot;
    if (i.oneUse) {
      i.spent = true;
      i.prot = 0;
    }
    amount = Math.max(0, amount - blocked);
    report.push((i.pt || i.name) + ' [' + dice.join(' ') + '] • bloqueio ' + blocked + ' • desgaste ' + lost);
  }
  return { amount, report };
}
const attackOptions = ['damage', 'fatigue', 'initiative', 'drop', 'trip', 'hold'];
const defendOptions = ['cancel', 'initiative', 'drop', 'trip', 'fatigue', 'counter'];
function effect(s, t, b, list) {
  if (list.includes('fatigue')) hurt(t, 'agi', 1);
  if (list.includes('initiative')) b.next = (b.next || 0) + 2;
  if (list.includes('trip')) t.prone = true;
  if (list.includes('drop')) {
    const i = t.items.find((i) => i.slot === 'main');
    if (i) i.slot = '';
  }
  if (list.includes('hold')) {
    t.grabbed = s.name;
    s.holding = t.name;
  }
}
function result(r, q) {
  const f = r.table.fight,
    A = fightActor(r, q.from),
    D = fightActor(r, q.to);
  const a = q.attack,
    d = q.defense,
    opts = q.aChoices || [],
    def = q.dChoices || [];
  const hit = a.successes > def.filter((x) => x === 'cancel').length;
  const effects = [];
  const out = [
    A.name + ' → ' + D.name + ' • ' + a.successes + ' sucesso(s)' + (d ? ' / defesa ' + d.successes : ''),
    q.altitude,
    describe([...opts, ...def]),
  ];
  const strike = (s, target, to, n, choices, ranged) => {
    const car = shell(r, to), incoming = n, before = now(target,"str");
    if (to === q.to && q.absorb) {
      out.push('Mutação • bloqueio ' + Math.min(n, q.absorb));
      n = Math.max(0, n - q.absorb);
    }
    const x = protect(target, f.turn[to], n, ranged, d6, car);
    if (car) keepVehicle(r, car);
    const wound = hurt(target, 'str', x.amount, true);
    const loss = before - now(target,'str');
    effects.push({to, incoming, blocked:incoming-x.amount, loss});
    if (to === q.to) q.damage = loss;
    out.push(...x.report, target.name + ' −' + loss + ' FOR' + wound);
    effect(s, target, f.turn[to === q.to ? q.from : q.to], choices);
  };
  if (hit && opts.includes('hold')) {
    fail(!f.turn[q.to].heldBy && !f.turn[q.to].holds && !f.turn[q.from].holds);
    f.turn[q.to].heldBy = q.from;
    f.turn[q.from].holds = q.to;
  }
  if (hit) strike(A, D, q.to, a.damage + opts.filter((x) => x === 'damage').length, opts, q.kind === 'shoot');
  else out.push('Sem acerto');
  if (def.includes('counter')) strike(D, A, q.from, d.damage, def, false);
  else effect(D, A, f.turn[q.to], def);
  if (down(A) || down(D)) release(r);
  consume(A, a);
  if (d) consume(D, d);
  f.last = {
    id: q.id,
    from: q.from,
    to: q.to,
    kind: q.kind,
    attack: a,
    defense: d,
    hit,
    damage: q.damage || 0, effects,
    lines: out.filter(Boolean),
  };
  f.pending = null;
  return f.last.lines.join(' · ');
}
function release(r, all = false) {
  const f = r.table.fight;
  for (const [k, b] of Object.entries(f.turn)) {
    if (!b.holds) continue;
    const s = fightActor(r, k),
      t = fightActor(r, b.holds);
    if (!all && !down(s) && !down(t)) continue;
    delete s.holding;
    delete t.grabbed;
    delete f.turn[b.holds].heldBy;
    delete b.holds;
  }
}
function closeFight(r) {
  const m = r.table, c = r.campaign, i = c.init, f = m.fight;
  release(r, true);
  c.phase = f.before === 'combat' ? 'encounter' : f.before;
  m.fight = null;
  m.aura = {};
  i.list = [];
  i.round = i.turn = 0;
  for (const u of Object.values(m.used)) u.blocked = false;
}

function enterTurn(r) {
  const f = r.table.fight;
  delete f.turn[f.active].guarding;
  const owner = r.tokens[f.active]?.owner;
  if (owner && r.table.used[owner]) r.table.used[owner].blocked = false;
}

function advance(r) {
  const f = r.table.fight, i = r.campaign.init, b = f.turn[f.active];
  b.action = false;
  b.moves = 0;
  b.acted = true;
  b.aim = 0;
  if (++i.turn >= i.list.length) {
    i.round++;
    startRound(r, i.list);
  } else f.active = i.list[i.turn].id;
  enterTurn(r);
}

// Finish only after the whole exchange, including counters and pushed dice.
export function settleFight(r) {
  const m = r.table, f = m?.fight;
  if (!f || f.pending || Object.keys(m.jobs).length) return;
  release(r);
  const ids = Object.keys(f.turn);
  const player = k => !!r.tokens[k]?.owner;
  const standing = ids.filter(k => !down(fightActor(r, k)));
  const mixed = ids.some(player) && ids.some(k => !player(k));
  const party = standing.some(player), enemies = standing.some(k => !player(k));
  if (mixed ? !party || !enemies : standing.length < 2 && !(party && f.fled?.length)) {
    const title = !standing.length ? 'Empate' : !mixed ? 'Fim do conflito' : party ? 'Vitória' : 'Derrota';
    const names = standing.map(k => fightActor(r, k).name).join(', ');
    const detail = names ? 'De pé • ' + names : 'Todos fora de combate';
    m.outcome = { id: id(), title, detail, last:f.last, recap:f.recap, round: r.campaign.init.round };
    closeFight(r);
    return title + ' • ' + detail;
  }
  while (!standing.includes(f.active)) advance(r);
}

function beginFight(r, entries, scale) {
  const m = r.table, c = r.campaign, i = c.init;
  delete m.outcome;
  const area = {
    left: Math.max(0, Math.min(...entries.map(t => t.x)) - 4),
    top: Math.max(0, Math.min(...entries.map(t => t.y)) - 4),
    right: Math.min(r.map.cols, Math.max(...entries.map(t => t.x + (t.size || 1))) + 4),
    bottom: Math.min(r.map.rows, Math.max(...entries.map(t => t.y + (t.size || 1))) + 4),
  };
  m.fight = { id: id(), area, fled: [], turn: {}, scale: num(scale || 2, 2, 20), before: c.phase };
  c.phase = 'combat';
  i.list = initiative(
    r,
    entries.map((x) => ({ name: x.label, color: x.color, id: x.id })),
  );
  i.round = 1;
  startRound(r, i.list);
  return 'Iniciativa • ' + i.list.map((x) => x.name + ' ' + x.value).join(' → ');
}

// Validate before exchanging dialogue items. Only commit after the exchange succeeds.
export function prepareDuel(room, player, npc) {
  const m = room.table;
  if (m.npc[npc.id] && down(m.npc[npc.id])) return { error: 'Adversário derrotado.' };
  if (m.siege) return { error: 'Conclua a defesa da Arca.' };
  if (Object.keys(m.jobs).length) return { error: 'Conclua os testes em andamento.' };
  if (!room.sheets[player.owner] || [player, npc].some(t => t.hidden || !tokenOnMap(room, t)))
    return { error: 'Os participantes precisam estar visíveis no andar ativo.' };
  return { start() {
    m.npc[npc.id] ||= blankSheet(npc.label);
    return beginFight(room, [player, npc]);
  } };
}

export function conflict(r, p, z) {
  const m = r.table,
    c = r.campaign,
    i = c.init,
    t = r.tokens,
    f = m.fight;
  const gm = () => fail(p.isGM, 'Só o Mestre.');
  const can = (k) => p.isGM || t[k]?.owner === p.id;
  const actor = (k) => fightActor(r, k);
  if (z.op === 'npc') {
    gm();
    fail(!f && Object.hasOwn(beasts, z.kind) && Object.keys(t).length < 120);
    const [label, str, agi, wit, emp, fight] = beasts[z.kind],
      key = id();
    const s = blankSheet(text(z.name, 22) || label);
    s.attrs = { str: num(z.str || str, 1, 10), agi: num(z.agi || agi, 1, 10), wit, emp };
    s.skills.fight = num(z.skill ?? fight, 0, 10);
    s.group = text(z.group, 16);
    m.npc[key] = s;
    const anchor = Object.values(t).find((x) => x.owner && tokenOnMap(r, x));
    const tile = {
      id: key,
      label: s.name,
      icon: z.kind,
      size: 1,
      color: '#d15c42',
      owner: null,
      x: num(z.x ?? Math.min((anchor?.x || 0) + 1, r.map.cols - 1), 0, r.map.cols - 1),
      y: num(z.y ?? anchor?.y ?? 0, 0, r.map.rows - 1),
      hidden: false,
    };
    const sec = activeSector(r);
    if (sec) {
      tile.sector = sec.id;
      tile.level = sec.floors[sec.floor].level;
    }
    const floor = sec ? effective(sec.tiles, sec.cols, sec.walls, campGround(sec)) : '';
    const occupied = Object.values(t).filter((o) => tokenOnMap(r, o));
    const valid = (x, y) => fits(floor, r.map.cols, r.map.rows, x, y) && !blockedBy(occupied, tile, x, y);
    if (!valid(tile.x, tile.y)) {
      // Prefer the closest available square instead of stacking new NPCs.
      const cells = reachable(floor, r.map.cols, r.map.rows, tile, 6, sec);
      const spot = Array.from(cells.keys(), (cell) => cell.split(',').map(Number)).find(([x, y]) =>
        valid(x, y),
      );
      fail(spot, 'Sem espaço livre por perto. Escolha outro ponto.');
      [tile.x, tile.y] = spot;
    }
    t[key] = tile;
    return s.name + ' entrou em cena';
  }
  if (z.op === 'begin') {
    gm();
    fail(!f);
    const entries = Object.values(t).filter(
      (x) =>
        tokenOnMap(r, x) && !x.hidden && z.ids?.includes(x.id) && (x.owner ? r.sheets[x.owner] : m.npc[x.id] && !down(m.npc[x.id])),
    );
    fail(
      new Set(entries.map((t) => t.owner || t.id)).size === entries.length,
      'Selecione só uma peça por personagem.',
    );
    fail(entries.length >= 2 && entries.length <= 30, 'Selecione ao menos dois participantes.');
    fail(!Object.keys(m.jobs).length, 'Conclua os testes em andamento.');
    return beginFight(r, entries, z.scale);
  }
  fail(f, 'Conflito encerrado.');
  fail(!Object.keys(m.jobs).length, 'Conclua o teste em andamento.');
  if (z.op === 'end') {
    gm();
    closeFight(r);
    return 'Conflito encerrado';
  }
  const k = f.active,
    b = f.turn[k],
    s = actor(k),
    q = f.pending;
  if (q) {
    fail(z.id === q.id, 'Esta ação já mudou.');
    const defender = ['react', 'guard'].includes(q.step);
    fail(can(defender ? q.to : q.from), 'Aguarde o outro participante.');
    const target = actor(q.to),
      db = f.turn[q.to];
    if (q.step === 'react') {
      fail(z.op === 'respond');
      if (z.defend) {
        fail(!db.defended && !down(target));
        db.defended = true;
        if (db.action) db.action = false;
        else db.debt = true;
        q.defense = attackRoll(target, q, true);
      }
      q.attack = attackRoll(s, q, false, r);
      q.step = q.defense ? 'guard' : 'attack';
      return z.defend ? 'Defesa declarada • dados simultâneos' : 'Rolagem revelada';
    }
    const a = defender ? q.defense : q.attack;
    if (z.op === 'press') {
      push(defender ? target : s, a);
      // the vehicle's dice: each 1 on them costs it a step of Gear Bonus
      if (a.veh) wearGear(r, a.veh, a.gearDamage);
      return 'Rolagem forçada • ' + a.successes + ' sucesso(s)';
    }
    fail(z.op === 'resolve');
    if (defender) {
      q.dChoices = picks(defendOptions, z.list, a.successes, ['cancel']);
      q.step = 'attack';
      return 'Defesa resolvida • ' + describe(q.dChoices);
    }
    q.aChoices = picks(
      q.kind === 'shoot' || q.kind === 'ram' || q.hold || f.turn[q.to].holds || f.turn[q.to].heldBy
        ? attackOptions.slice(0, -1)
        : attackOptions,
      z.list,
      Math.max(0, a.successes - 1 - (q.dChoices || []).filter((x) => x === 'cancel').length),
      ['damage'],
    );
    return result(r, q);
  }
  fail(can(k), 'Aguarde seu turno.');
  if (z.op === 'guard') {
    fail(b.action && !down(s) && !b.heldBy && !b.holds, 'Defesa indisponível.');
    b.guarding = true;
    advance(r);
    return s.name + ' em defesa • −2 dados nos ataques até seu próximo turno';
  }
  if (z.op === 'next') {
    advance(r);
    return 'Vez de ' + actor(f.active).name;
  }
  if (z.op === 'escapeNPC') {
    gm();
    fail(!t[k].owner && b.heldBy && b.action);
    b.action = false;
    const dice = roll(s, 'str', s.skills.fight);
    if (dice.successes) {
      const other = b.heldBy;
      delete actor(other).holding;
      delete f.turn[other].holds;
      delete b.heldBy;
      delete s.grabbed;
    }
    return s.name + ' • escapar • ' + dice.successes + ' sucesso(s)';
  }
  if (z.op === 'release') {
    fail(b.holds);
    const target = actor(b.holds);
    delete target.grabbed;
    delete f.turn[b.holds].heldBy;
    delete b.holds;
    delete s.holding;
    return 'Soltou o oponente';
  }
  if (z.op === 'maneuver') {
    fail(!b.holds && !b.heldBy, 'Resolva o agarrão.');
    if (f.id && z.kind === 'equip') {
      const item = getItem(s,z.item);
      if (['shoot','fight'].includes(item.skill)) {
        const slot = z.slot || item.slot || 'main';
        fail(['main','off'].includes(slot) && slotFits(item,slot) && usableWeapon(item), 'Arma indisponível.');
        if (b.selected === item.id && item.slot === slot) return 'Arma já selecionada';
        fail(b.action && !down(s), 'Trocar de arma exige uma ação.');
        for (const other of s.items) if (other.slot === slot) other.slot = '';
        item.slot = slot;
        b.selected = item.id;
        b.action = false;
        b.aim = 0;
        return s.name + ' equipou ' + (item.pt || item.name) + ' • 1 ação';
      }
    }
    fail(b.moves || (b.action && !down(s)), 'Sem manobras.');
    if (b.moves) b.moves--;
    else b.action = false;
    switch (z.kind) {
      case 'cover': {
        const live = activeSector(r);
        const sec = isCovil(live) ? layer(live, tokLevel(live, t[k])) : live;
        const rating =
          sec && coverAt(effective(sec.tiles, sec.cols, sec.walls, campGround(sec)), sec.cols, t[k]);
        if (sec && !p.isGM) fail(rating, 'Sem cobertura adjacente.');
        b.cover = sec && !p.isGM ? rating : num(z.n, 2, 7);
        return 'Cobertura ' + b.cover;
      }
      case 'aim':
        b.aim = b.cover ? 2 : 1;
        return 'Mira +' + b.aim;
      case 'equip': {
        const item = getItem(s, z.item);
        fail(SLOTS.includes(z.slot) && slotFits(item, z.slot) && item.understood && !item.spent);
        for (const i of s.items) if (i.slot === z.slot) i.slot = '';
        item.slot = z.slot;
        return 'Equipou ' + (item.pt || item.name);
      }
      case 'use': {
        const item = getItem(s, z.item);
        fail(item.understood && !item.spent && (item.doses > 0 || item.oneUse || item.heal));
        if (item.heal === 'all') for (const k of Object.keys(s.dmg)) s.dmg[k] = 0;
        else if (item.heal === 'str3') hurt(s, 'str', -3);
        else if (item.heal) hurt(s, item.heal, -10);
        if (item.oneUse || (item.doses !== null && --item.doses <= 0)) take(s, item.id);
        return 'Usou ' + (item.pt || item.name);
      }
      case 'stand':
        s.prone = false;
        return 'De pé';
      case 'veteran':
        fail(has(s, 'Combatente veterano'));
        b.next = (b.next || 0) + 2;
        return 'Iniciativa +2';
      case 'ready':
        b.reload = {};
        return 'Pronto';
      case 'move':
        return 'Manobra narrativa';
      default:
        fail(false);
    }
  }
  fail(z.op === 'attack' && b.action && !down(s) && !s.prone, 'Sem ação disponível ou personagem caído.');
  const to = z.to,
    T = actor(to);
  // at the wheel: run someone down, or ram another vehicle
  if (z.kind === 'ram') {
    fail(!b.holds && !b.heldBy, 'Resolva o agarrão.');
    const { v } = ramTarget(r, p, k, to);
    const aim = aimAt(r, p, v, t[to], 'ram');
    if (isVehicle(t[to])) {
      b.action = false;
      return crash(r, k, v, t[to], aim);
    }
    fail(T && f.turn[to] && !down(T) && tokenVisible(r, t[to], p), 'Selecione um alvo ativo.');
    fail(!t[to].ride, 'Quem está dentro de um veículo: bata no veículo.');
    b.action = false;
    const q = (f.pending = { id: id(), from: k, to, kind: 'ram', armed: true, hold: false, step: 'react',
      mod: aim.bonus - (f.turn[to].guarding ? 2 : 0), veh: v.id });
    if (aim.bonus) q.altitude = elevationNote(aim);
    if (f.turn[to].defended || f.turn[to].heldBy || f.turn[to].holds) {
      q.attack = attackRoll(s, q, false, r);
      q.step = 'attack';
    }
    return s.name + ' acelera contra ' + T.name + (q.step === 'react' ? ' • aguardando defesa' : ' • dados na mesa');
  }
  // a blow or a shot at a vehicle itself: its armor, then its Gear Bonus
  if (isVehicle(t[to])) {
    const kind = z.kind;
    fail(['fight', 'shoot'].includes(kind) && !b.holds && !b.heldBy);
    fail(t[to].id !== t[k].ride, 'Você está dentro dele.');
    const tool = weapon(s, kind, b), aim = aimAt(r, p, t[k], t[to], kind);
    fail(aim.d <= (tool ? ['arm', 'near', 'short', 'long'].indexOf(tool.range || 'arm') : 0), 'Fora de alcance.');
    if (kind === 'shoot') {
      fail(tool && !b.reload[tool.id], 'Prepare o equipamento antes de agir.');
      if (tool.ammo) change(s, 'bullets', -1);
      if (tool.src !== 'artifact' || tool.key === 'bow') b.reload[tool.id] = true;
    }
    b.action = false;
    const a = attackRoll(s, { kind, selected:b.selected, mod: modifier(b, kind, aim.d) + aim.bonus });
    b.aim = 0;
    const out = strikeVehicle(r, t[to], a, s.name);
    if (aim.bonus) out.lines.splice(1, 0, elevationNote(aim));
    consume(s, a);
    f.last = { id: id(), from: k, to, kind, attack: a, defense: null, hit: out.hit, damage: out.damage, lines: out.lines };
    return out.lines.join(' · ');
  }
  fail(
    to !== k &&
      T &&
      f.turn[to] &&
      !down(T) &&
      !t[to].hidden,
    'Selecione um alvo ativo.',
  );
  const kind = z.kind;
  fail(['fight', 'shoot'].includes(kind));
  fail(!b.heldBy && (!b.holds || (b.holds === to && kind === 'fight')), 'Resolva o agarrão.');
  const tool = b.holds ? null : weapon(s, kind, b),
    aim = aimAt(r, p, t[k], t[to], kind);
  fail(aim.d <= (tool ? ['arm', 'near', 'short', 'long'].indexOf(tool.range || 'arm') : 0), 'Fora de alcance.');
  const shot = kind === 'shoot';
  if (shot) {
    fail(tool && !b.reload[tool.id], 'Prepare o equipamento antes de agir.');
    if (tool.key === 'bow' && tool.doses !== null) {
      fail(tool.doses > 0, 'Sem flechas.');
      tool.doses--;
    }
    if (tool.ammo) change(s, 'bullets', -1);
    if (tool.key === 'flamer') change(s, 'booze', -1);
    if (tool.src !== 'artifact' || tool.key === 'bow') b.reload[tool.id] = true;
  }
  b.action = false;
  const a = (f.pending = {
    id: id(),
    from: k,
    to,
    kind,
    selected: b.selected,
    armed: !!tool,
    hold: !!b.holds,
    step: 'react',
    mod: modifier(b, kind, aim.d) + aim.bonus - (f.turn[to].guarding ? 2 : 0),
  });
  if (aim.bonus) a.altitude = elevationNote(aim);
  b.aim = 0;
  if (shot || b.holds || f.turn[to].defended || f.turn[to].heldBy || f.turn[to].holds) {
    a.attack = attackRoll(s, a);
    a.step = 'attack';
  }
  return s.name + ' → ' + T.name + (a.step === 'react' ? ' • aguardando defesa' : ' • dados na mesa');
}
