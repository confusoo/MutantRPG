// Vehicles on the map, following the rulebook (Conflict chapter, "Veículos"):
// getting in and starting the engine each take a manoeuvre, every manoeuvre
// spent moving counts double, fuel goes per sector crossed, the Gear Bonus
// drops with damage (one step each time the damage reaches the Resilience),
// Armor covers the vehicle and whoever rides in it, the driver can run people
// over (Agility + Move + the vehicle's Gear Bonus, damage 1 + spikes) or ram
// a vehicle with no more Resilience than theirs. Gearheads repair and tune the
// vehicle at the workbench (checks.js), working on the same inventory item.
//
// A vehicle is a token with `veh`: { kind, pt, bonus, bonusMax, prot, protMax,
// dmg, res, seats, hits, fuel, engine, driver, riders[], owner, item }.
// Riders keep their own token, marked `ride`, on the vehicle's square.
import { VEHICLES, floats, sail, isVehicleItem, canGo, besideVehicle } from './public/vehicles-data.js';
import { activeSector, tokenOnMap, currentLevel, layer, viewLevel } from './sectors.js';
import { isCovil } from './public/saurian-height.js';
import { effective, campGround, fits, blockedBy, reachable } from './sector-rules.js';
import { gap, elevationNote } from './public/tactics.js';
import { id, fail, d6, num, text, hurt, change, fightActor, down, roll } from './mesa-core.js';

const LAND_OUT = 1; // how far from the vehicle a rider steps out

// ---------- the vehicle and its inventory item ----------
export const isVehicle = (t) => !!t?.veh && Object.hasOwn(VEHICLES, t.veh.kind);
export const vehicles = (room) => Object.values(room.tokens).filter(isVehicle);
export function vehicleOf(room, tok) {
  const v = tok?.ride && room.tokens[tok.ride];
  return isVehicle(v) ? v : null;
}
// the item behind a parked vehicle, wherever it is now (given, traded...)
function link(room, v) {
  if (!v.veh.item) return null;
  for (const s of Object.values(room.sheets || {})) {
    const item = s.items?.find((i) => i.id === v.veh.item);
    if (item) return item;
  }
  return null;
}
// the item is the authority for the Gear Bonus, Armor and spikes: the
// workbench repairs and tunes it. A raft or canoe item has no numbers: the
// vehicle keeps its own.
export function pull(room, v) {
  const it = link(room, v);
  if (!it) return v;
  const s = v.veh;
  if (it.bonusMax > 0) [s.bonus, s.bonusMax] = [it.bonus, it.bonusMax];
  if (it.protMax > 0 || s.protMax === 0) [s.prot, s.protMax] = [it.prot || 0, it.protMax || 0];
  s.dmg = it.dmg || 0;
  s.dead = !!it.dead;
  if (it.spent) s.bonus = 0;
  return v;
}
export function keepVehicle(room, v) {
  store(room, v);
}
function store(room, v) {
  const it = link(room, v);
  if (!it) return;
  const s = v.veh;
  if (it.bonusMax > 0) it.bonus = Math.max(0, Math.min(it.bonusMax, s.bonus));
  if (it.protMax > 0) it.prot = Math.max(0, Math.min(it.protMax, s.prot));
}
// keep every vehicle in step with its item (the workbench changes items)
export function syncVehicles(room) {
  for (const v of vehicles(room)) {
    pull(room, v);
    // a rider who left the table, or whose token is gone, leaves the seat
    v.veh.riders = v.veh.riders.filter((r) => room.tokens[r]?.ride === v.id);
    if (v.veh.driver && !v.veh.riders.includes(v.veh.driver)) v.veh.driver = null;
    if (v.veh.bonus <= 0) v.veh.engine = false;
    seat(room, v);
  }
}

function make(kind, extra = {}) {
  const d = VEHICLES[kind];
  return {
    kind, pt: d.pt,
    bonus: d.bonus, bonusMax: d.bonus, prot: d.armor, protMax: d.armor, dmg: 0,
    res: d.res, seats: d.seats, hits: 0,
    fuel: d.fuel ? Math.min(d.tank, 2) : 0,
    engine: false, driver: null, riders: [], owner: null, item: null,
    ...extra,
  };
}

export function garageCar(id,sector,x,y) {
  return {id,sector,x,y,level:0,label:'Ferrugem',color:'#b46b33',owner:null,size:VEHICLES.car.size,
    hidden:false,icon:'vehicle',img:null,dir:'right',veh:make('car',{pt:'Ferrugem',fuel:VEHICLES.car.tank,keyRequired:true})};
}

export function hasKey(room,s,driver) {
  return !s.keyRequired || room.sheets[room.tokens[driver]?.owner]?.items?.some(i=>i.src==='gear' && i.key==='arkkey');
}
function requireKey(room,s,driver) {
  fail(hasKey(room,s,driver),'O motorista precisa da Chave do Ferrugem. Fale com Prego na garagem.');
}

// ---------- the ground under it ----------
// A driver remains on the vehicle's floor when the GM changes views.
// On arrival in a new sector, placement still uses the destination floor.
function vehicleLevel(room, v) {
  const live = activeSector(room);
  return isCovil(live) && v.sector === live.id ? v.level ?? 0 : undefined;
}
function ground(room, v) {
  const live = activeSector(room), level = vehicleLevel(room, v);
  const sec = level === undefined ? live : layer(live, level);
  return sec ? { sec, floor: effective(sec.tiles, sec.cols, sec.walls, campGround(sec)) } : null;
}
// can the vehicle sit at (x, y)? Land vehicles need open ground, boats water.
function standsAt(room, v, x, y) {
  const { cols, rows } = room.map, size = v.size || 1;
  if (x < 0 || y < 0 || x > cols - size || y > rows - size) return false;
  const g = ground(room, v);
  if (!g) return true;
  return VEHICLES[v.veh.kind].water ? floats(g.sec.tiles, cols, rows, x, y, size) : fits(g.floor, cols, rows, x, y, size);
}
const others = (room, v) => {
  const level = vehicleLevel(room, v);
  return Object.values(room.tokens).filter((o) => o.id !== v.id && !o.ride && tokenOnMap(room, o, level));
};
// nearest free spot around (x, y) for something of this size
function spotNear(room, thing, x, y, ok, radius = 8) {
  for (let r = 0; r <= radius; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (ok(x + dx, y + dy)) return [x + dx, y + dy];
      }
  return null;
}
// riders sit on the vehicle's square (they are drawn inside it)
function seat(room, v) {
  for (const r of v.veh.riders) {
    const t = room.tokens[r];
    if (!t) continue;
    t.x = v.x;
    t.y = v.y;
    t.dir = v.dir;
  }
}

// ---------- combat: what a manoeuvre costs ----------
// In a conflict, getting in, getting out and starting the engine each cost a
// manoeuvre (the action if no manoeuvre is left), on your own turn.
function manoeuvre(room, p, tok) {
  const f = room.table?.fight;
  if (!f || !f.turn[tok.id]) return;
  const b = f.turn[tok.id];
  fail(tok.id === f.active && !f.pending, 'Aguarde seu turno.');
  fail(!b.holds && !b.heldBy, 'Resolva o agarrão.');
  if (b.moves) b.moves--;
  else {
    fail(b.action, 'Sem manobras.');
    b.action = false;
  }
}

// ---------- damage ----------
// One step of Gear Bonus lost each time the damage taken reaches the
// Resilience. At zero the vehicle stops and needs a Gearhead.
export function harm(room, v, n) {
  const s = v.veh;
  if (n <= 0 || s.bonus <= 0) return '';
  s.hits += n;
  let lost = 0;
  while (s.hits >= s.res && s.bonus > 0) {
    s.hits -= s.res;
    s.bonus--;
    lost++;
  }
  if (s.bonus <= 0) {
    s.hits = 0;
    s.engine = false;
  }
  store(room, v);
  fx(room, v, s.bonus <= 0 ? 'break' : 'dent');
  return s.pt + (lost ? ' • Bônus de Equipamento −' + lost + (s.bonus <= 0 ? ' • QUEBROU' : '') : ' • amassou (' + s.hits + '/' + s.res + ')');
}
// the armor roll: one die per point of Armor, each 6 stops one point.
// Like any armor, each 1 wears it down a step.
export function armorRoll(room, v, amount, die = d6) {
  const s = v.veh;
  if (!s.prot || !amount) return { amount, report: '' };
  const dice = Array.from({ length: s.prot }, die),
    blocked = dice.filter((x) => x === 6).length,
    lost = dice.filter((x) => x === 1).length;
  s.prot = Math.max(0, s.prot - lost);
  store(room, v);
  return { amount: Math.max(0, amount - blocked), report: 'Carroceria [' + dice.join(' ') + '] • bloqueio ' + blocked + ' • desgaste ' + lost };
}
// pushing a roll with the vehicle's dice: each gear 1 costs a step of its bonus
export function wearGear(room, vid, n) {
  const v = room.tokens[vid];
  if (!isVehicle(v) || !n) return;
  v.veh.bonus = Math.max(0, v.veh.bonus - n);
  if (!v.veh.bonus) v.veh.engine = false;
  store(room, v);
}
// someone in a vehicle is hit: the shell takes the blow first
export function shell(room, tokId) {
  const v = vehicleOf(room, room.tokens[tokId]);
  return v && v.veh.prot > 0 ? v : null;
}

// a short effect every screen plays (engine start, horn, crash...)
function fx(room, v, kind, extra = {}) {
  room.table.vfx = { id: id(), kind, veh: v.id, x: v.x, y: v.y, size: v.size, ...extra };
}

// the dice for running someone down: Agility + Move + the vehicle's bonus
export function rideRoll(s, v, mod = 0) {
  const a = roll(s, 'agi', s.skills.move || 0, { bonus: v.veh.bonus, understood: true }, mod);
  a.damage = 1 + (v.veh.dmg || 0);
  a.veh = v.id;
  return a;
}

// ---------- combat: ramming ----------
// The driver runs down someone next to the vehicle: an attack like Fight,
// rolled with Agility and Move plus the vehicle's Gear Bonus.
// Against another vehicle (Resilience no greater than yours) it resolves at
// once: its armor, then the rest to everyone inside, and the target vehicle
// takes that damage times your Resilience.
export function ramTarget(r, p, k, to) {
  const t = r.tokens,
    v = vehicleOf(r, t[k]);
  fail(v && v.veh.driver === k, 'Só quem dirige pode atropelar.');
  requireKey(r,v.veh,k);
  fail(canGo(v), v.veh.bonus <= 0 ? 'O veículo está quebrado.' : 'Ligue o motor primeiro.');
  const target = t[to];
  const level = isCovil(activeSector(r)) ? v.level : undefined;
  fail(target && tokenOnMap(r, target, level) && !target.hidden && to !== v.id, 'Selecione um alvo.');
  fail(gap(v, target) <= 1, 'Encoste o veículo no alvo primeiro.');
  return { v, target };
}
export function crash(r, k, v, target, aim) {
  const to = target.id;
  fail(isVehicle(target), 'Selecione um veículo.');
  pull(r, target);
  fail(v.veh.res >= target.veh.res, 'Seu veículo é frágil demais: Resiliência ' + v.veh.res + ' contra ' + target.veh.res + '.');
  const s = fightActor(r, k);
  const a = rideRoll(s, v, aim.bonus);
  const lines = [s.name + ' bate ' + v.veh.pt + ' em ' + target.veh.pt + ' • ' + a.successes + ' sucesso(s)'];
  if (aim.bonus) lines.push(elevationNote(aim));
  let hit = a.successes > 0,
    damage = 0;
  if (hit) {
    const armor = armorRoll(r, target, a.damage + a.successes - 1);
    damage = armor.amount;
    if (armor.report) lines.push(armor.report);
    for (const rid of target.veh.riders) {
      const who = fightActor(r, rid);
      if (who && damage) lines.push(who.name + ' −' + damage + ' FOR' + hurt(who, 'str', damage, true));
    }
    const smash = harm(r, target, damage * v.veh.res);
    if (smash) lines.push(smash);
  } else lines.push('Passou raspando');
  fx(r, v, 'crash', { to: target.id, hit });
  const f = r.table.fight;
  if (f)
    f.last = { id: id(), from: k, to, kind: 'ram', attack: a, defense: null, hit, damage, lines };
  return lines.join(' · ');
}
// hitting the vehicle itself (a rock, a club, a bullet): its armor, then damage
export function strikeVehicle(r, v, a, who) {
  pull(r, v);
  const lines = [who + ' → ' + v.veh.pt + ' • ' + a.successes + ' sucesso(s)'];
  let damage = 0;
  if (a.successes) {
    const armor = armorRoll(r, v, a.damage + a.successes - 1);
    damage = armor.amount;
    if (armor.report) lines.push(armor.report);
    lines.push(harm(r, v, damage) || 'Sem dano');
  } else lines.push('Sem acerto');
  return { lines, damage, hit: a.successes > 0 };
}

// Put a token that was left behind (vehicle, dropped thing) in a sector that
// is not on the table: first free open spot around its start. Riders are
// seated out, the engine is off; fuel, condition and item stay on the token.
export function stash(room, tok, sec) {
  if (tok.veh) {
    for (const rid of tok.veh.riders || []) if (room.tokens[rid]) delete room.tokens[rid].ride;
    Object.assign(tok.veh, { riders: [], driver: null, engine: false });
  }
  const size = tok.size || 1;
  const floor = effective(sec.tiles, sec.cols, sec.walls, campGround(sec));
  const water = tok.veh && VEHICLES[tok.veh.kind].water;
  const taken = (x, y) => Object.values(room.tokens).some((o) => o.id !== tok.id && (o.sector ?? null) === sec.id && !o.ride && x < o.x + (o.size || 1) && o.x < x + size && y < o.y + (o.size || 1) && o.y < y + size);
  const ok = (x, y) => x >= 0 && y >= 0 && x <= sec.cols - size && y <= sec.rows - size && (water ? floats(sec.tiles, sec.cols, sec.rows, x, y, size) : fits(floor, sec.cols, sec.rows, x, y, size)) && !taken(x, y);
  const at = sec.start || { x: 0, y: 0 };
  let spot = null;
  for (let r = 0; r <= Math.max(sec.cols, sec.rows) && !spot; r++)
    for (let dy = -r; dy <= r && !spot; dy++)
      for (let dx = -r; dx <= r && !spot; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && ok(at.x + dx, at.y + dy)) spot = [at.x + dx, at.y + dy];
  tok.sector = sec.id;
  delete tok.level;
  [tok.x, tok.y] = spot || [Math.min(at.x, sec.cols - size), Math.min(at.y, sec.rows - size)];
  return !!spot;
}

// ---------- travel between sectors ----------
// The group's vehicles come along when the GM moves to another sector: one
// dose of fuel per sector (the moped half). Without fuel, or broken, it stays.
export function travel(room, from, to, log) {
  const was = (from && from.id) || null;
  if (!to) {
    // back to the plain table map: everyone gets out
    for (const v of vehicles(room))
      if ((v.sector ?? null) === was) {
        for (const rid of v.veh.riders) if (room.tokens[rid]) delete room.tokens[rid].ride;
        Object.assign(v.veh, { riders: [], driver: null, engine: false });
      }
    return;
  }
  for (const v of vehicles(room)) {
    if ((v.sector ?? null) !== was || !v.veh.riders.length) continue;
    pull(room, v);
    const d = VEHICLES[v.veh.kind],
      s = v.veh;
    const why = !hasKey(room,s,s.driver) ? 'sem chave' : s.bonus <= 0 ? 'quebrado' : s.dead ? 'motor morto' : d.motor && !(to.journey || from?.journey) && s.fuel < d.fuel ? 'sem combustível' : '';
    const place = () => {
      const start = to.floors?.[to.floor]?.start || to.start || { x: 0, y: 0 };
      const ok = (x, y) => standsAt(room, v, x, y) && !blockedBy(others(room, v), v, x, y);
      return spotNear(room, v, start.x, start.y, ok, Math.max(to.cols, to.rows));
    };
    const spot = !why && place();
    if (!spot) {
      for (const rid of s.riders) if (room.tokens[rid]) delete room.tokens[rid].ride;
      s.riders = [];
      s.driver = null;
      s.engine = false;
      log(s.pt + ' ficou para trás (' + (why || (d.water ? 'sem água' : 'sem espaço') + ' no próximo setor') + ')');
      continue;
    }
    // a journey (journey.js) already took its fuel; the road itself costs none
    const road = to.journey || from?.journey;
    if (d.motor) {
      if (!road) s.fuel = Math.max(0, Math.round((s.fuel - d.fuel) * 2) / 2);
      s.engine = true;
    }
    v.sector = to.id;
    v.level = currentLevel(room);
    [v.x, v.y] = spot;
    seat(room, v);
    log(s.pt + (road ? ' segue viagem' : ' atravessou o setor' + (d.motor ? ' • combustível ' + s.fuel : '') + ' • metade do tempo'));
  }
}
// half the time to cross a sector when the Stalker rides
export const riding = (room, pid) =>
  Object.values(room.tokens).some((t) => t.owner === pid && t.ride && canGo(room.tokens[t.ride]));

// ---------- moving the vehicle ----------
// a step (keys, joystick) or a drag. In a conflict the driver pays with
// manoeuvres; each one covers twice the ground it would on foot.
export function moveVehicle(room, p, v, x, y, { step, override, march, dir, confirmSeq }) {
  pull(room, v);
  const s = v.veh,
    d = VEHICLES[s.kind];
  if (dir) v.dir = dir;
  if (x === v.x && y === v.y) return { ok: true, turned: true };
  let result;
  if (!override) {
    fail(s.bonus > 0, 'O veículo está quebrado. Chame um Engenhoqueiro.');
    fail(!d.motor || s.engine, 'Ligue o motor primeiro.');
    fail(s.driver, 'Ninguém está dirigindo.');
    requireKey(room,s,s.driver);
    const driver = room.tokens[s.driver];
    fail(p.isGM || driver?.owner === p.id, 'Só quem dirige move o veículo.');
    fail(standsAt(room, v, x, y), d.water ? 'Barcos só andam na água.' : 'Não há espaço para o veículo aí.');
    fail(!blockedBy(others(room, v), v, x, y), 'Tem alguém no caminho. Use "Atropelar".');
    const g = ground(room, v);
    let distance = Math.max(Math.abs(x - v.x), Math.abs(y - v.y));
    if (g) {
      const max = step ? 1 : 12;
      const map = d.water
        ? sail(g.sec.tiles, room.map.cols, room.map.rows, v, max)
        : reachable(g.floor, room.map.cols, room.map.rows, v, max, g.sec);
      distance = map.get(x + ',' + y);
      fail(distance, 'Não há caminho para o veículo.');
    }
    fail(!step || distance === 1, 'Um quadrado por vez.');
    const f = room.table?.fight;
    if (f?.turn[driver.id] || f?.fled?.includes(driver.id)) {
      result = march(room, { ...p, isGM: false }, driver, x, y, step, v, distance, confirmSeq);
      if (result?.stop) return result;
    }
  }
  v.x = x;
  v.y = y;
  seat(room, v);
  return result || { ok: true };
}

// ---------- the dock's orders (mesa op "vehicle") ----------
function pickToken(r, p, z) {
  const level = isCovil(activeSector(r)) ? viewLevel(r, p) : undefined;
  const t = z.tok ? r.tokens[z.tok] : Object.values(r.tokens).find((x) => x.owner === p.id && tokenOnMap(r, x, level));
  fail(t && (p.isGM || t.owner === p.id) && (level === undefined || tokenOnMap(r, t, level)), 'Coloque seu personagem no mapa.');
  return t;
}
export function vehicleOp(r, p, z) {
  const m = r.table;
  const live = activeSector(r);
  const level = isCovil(live) ? viewLevel(r, p) : undefined;
  const floor = level === undefined ? live : layer(live, level);
  const near = (t, v) => besideVehicle(floor, t, v);
  const gm = () => fail(p.isGM, 'Só o Mestre.');
  if (z.act === 'spawn') {
    gm();
    fail(Object.hasOwn(VEHICLES, z.kind), 'Escolha um veículo.');
    fail(vehicles(r).length < 30, 'Veículos demais no mapa.');
    const v = { id: id().slice(0, 10), label: VEHICLES[z.kind].pt, color: '#8a6a3a', owner: null, size: VEHICLES[z.kind].size, hidden: false, icon: 'vehicle', img: null, dir: 'right' };
    v.veh = make(z.kind, { fuel: VEHICLES[z.kind].fuel ? num(z.fuel ?? 2, 0, 20) : 0 });
    const sec = activeSector(r);
    if (sec) [v.sector, v.level] = [sec.id, currentLevel(r)];
    const cx = num(z.x ?? 0, 0, r.map.cols - 1), cy = num(z.y ?? 0, 0, r.map.rows - 1);
    const spot = spotNear(r, v, cx, cy, (x, y) => standsAt(r, v, x, y) && !blockedBy(others(r, v), v, x, y), 14);
    fail(spot, VEHICLES[z.kind].water ? 'Barcos precisam de água por perto.' : 'Sem espaço livre por perto.');
    [v.x, v.y] = spot;
    r.tokens[v.id] = v;
    fx(r, v, 'arrive');
    return v.veh.pt + ' chegou ao mapa';
  }
  if (z.act === 'park') {
    // a vehicle from the inventory goes on the map next to its owner
    const who = p.isGM && z.tok ? r.tokens[z.tok]?.owner : p.id;
    const s = r.sheets[who];
    const it = s?.items.find((i) => i.id === z.item);
    fail(isVehicleItem(it) && it.understood && !it.spent, 'Veículo indisponível.');
    fail(!vehicles(r).some((v) => v.veh.item === it.id), 'Este veículo já está no mapa.');
    fail(!m.fight, 'Não dá para tirar um veículo da mochila no meio do conflito.');
    const me = Object.values(r.tokens).find((x) => x.owner === who && !x.ride && tokenOnMap(r, x, level));
    fail(me, 'Coloque seu personagem no mapa.');
    const d = VEHICLES[it.key];
    const v = { id: id().slice(0, 10), label: it.pt || d.pt, color: '#8a6a3a', owner: null, size: d.size, hidden: false, icon: 'vehicle', img: null, dir: me.dir === 'left' ? 'left' : 'right' };
    v.veh = make(it.key, { owner: who, item: it.id, pt: it.pt || d.pt, fuel: d.fuel ? 1 : 0 });
    if (!(it.bonusMax > 0)) [v.veh.bonus, v.veh.bonusMax] = [d.bonus, d.bonus];
    pull(r, v);
    const sec = activeSector(r);
    if (sec) [v.sector, v.level] = [sec.id, level ?? currentLevel(r)];
    const spot = spotNear(r, v, me.x, me.y, (x, y) => near(me, { x, y, size: d.size }) && standsAt(r, v, x, y) && !blockedBy(others(r, v), v, x, y), 2);
    fail(spot, d.water ? 'Fique na beira da água para pôr o barco.' : 'Sem espaço ao seu lado para o veículo.');
    [v.x, v.y] = spot;
    r.tokens[v.id] = v;
    fx(r, v, 'arrive');
    return v.veh.pt + ' estacionado' + (v.veh.dead ? ' • o motor não pega: precisa de um Engenhoqueiro' : '');
  }
  const v = r.tokens[z.id];
  fail(isVehicle(v) && tokenOnMap(r, v, level), 'Veículo não encontrado.');
  pull(r, v);
  const s = v.veh,
    d = VEHICLES[s.kind];
  switch (z.act) {
    case 'board': {
      const t = pickToken(r, p, z);
      fail(!t.ride, 'Saia do outro veículo primeiro.');
      fail(near(t, v), 'Chegue perto do veículo.');
      if (!s.driver) requireKey(r,s,t.id);
      fail(s.riders.length < s.seats, 'Não cabe mais ninguém.');
      fail(!fightActor(r, t.id) || !down(fightActor(r, t.id)) || p.isGM, 'Personagem acabado.');
      manoeuvre(r, p, t);
      t.ride = v.id;
      s.riders.push(t.id);
      if (!s.driver) s.driver = t.id;
      seat(r, v);
      fx(r, v, 'board', { who: t.id });
      return t.label + ' embarcou ' + (s.driver === t.id ? 'e assumiu o volante de ' : 'em ') + s.pt;
    }
    case 'leave': {
      const t = pickToken(r, p, z);
      fail(t.ride === v.id, 'Você não está neste veículo.');
      const g = ground(r, v);
      const ok = (x, y) =>
        gap({ x, y, size: t.size || 1 }, v) === LAND_OUT &&
        x >= 0 && y >= 0 && x < r.map.cols && y < r.map.rows &&
        near({ x, y, size: t.size || 1 }, v) &&
        (!g || fits(g.floor, r.map.cols, r.map.rows, x, y, t.size || 1)) &&
        !blockedBy([...others(r, v), v], t, x, y);
      const spot = spotNear(r, t, v.x, v.y, ok, (v.size || 1) + 1);
      fail(spot, d.water ? 'Não há terra firme ao lado.' : 'Não há espaço para descer.');
      manoeuvre(r, p, t);
      delete t.ride;
      [t.x, t.y] = spot;
      s.riders = s.riders.filter((x) => x !== t.id);
      if (s.driver === t.id) s.driver = null;
      fx(r, v, 'leave', { who: t.id });
      return t.label + ' desceu de ' + s.pt;
    }
    case 'wheel': {
      // swap seats: take the wheel when nobody holds it
      const t = pickToken(r, p, z);
      fail(t.ride === v.id && !s.driver, 'Alguém já está dirigindo.');
      requireKey(r,s,t.id);
      manoeuvre(r, p, t);
      s.driver = t.id;
      return t.label + ' assumiu o volante';
    }
    case 'lights': {
      fail(d.motor && s.kind !== 'steamcar', 'Este veículo não tem faróis.');
      fail(p.isGM || r.tokens[s.driver]?.owner === p.id, 'Só quem dirige controla os faróis.');
      s.lights = s.lights === false;
      return s.pt + (s.lights ? ' • faróis ativados' : ' • faróis desligados');
    }
    case 'engine': {
      fail(d.motor, 'Este veículo não tem motor.');
      fail(p.isGM || r.tokens[s.driver]?.owner === p.id, 'Só quem dirige liga o motor.');
      if (s.engine) {
        s.engine = false;
        fx(r, v, 'stop');
        return s.pt + ' • motor desligado';
      }
      requireKey(r,s,s.driver);
      fail(!s.dead, 'O motor não pega: um Engenhoqueiro precisa Fazer Gambiarra (Bancada → Reparar).');
      fail(s.bonus > 0, 'O veículo está quebrado. Chame um Engenhoqueiro.');
      fail(s.fuel > 0, 'Tanque vazio: abasteça com birita ou gasolina.');
      if (s.driver) manoeuvre(r, p, r.tokens[s.driver]);
      s.engine = true;
      fx(r, v, 'start');
      return s.pt + ' • motor ligado';
    }
    case 'horn': {
      fx(r, v, 'horn');
      return s.pt + ' • BIIII!';
    }
    case 'refuel': {
      fail(d.motor, 'Este veículo não usa combustível.');
      const t = pickToken(r, p, z);
      fail(t.ride === v.id || near(t, v), 'Chegue perto do veículo.');
      const sheet = r.sheets[t.owner];
      fail(sheet, 'Sem ficha.');
      const n = num(z.n ?? 1, 1, 6);
      fail((sheet.res.booze || 0) >= n, 'Sem birita suficiente.');
      fail(s.fuel + n <= d.tank, 'O tanque não cabe tudo isso.');
      change(sheet, 'booze', -n);
      s.fuel += n;
      fx(r, v, 'refuel');
      return t.label + ' abasteceu ' + s.pt + ' com ' + n + ' birita • combustível ' + s.fuel;
    }
    case 'stow': {
      // back to the backpack (or the GM takes it off the map)
      fail(!s.riders.length, 'Todos precisam descer antes.');
      fail(!m.fight, 'Não no meio do conflito.');
      if (!p.isGM) {
        const me = Object.values(r.tokens).find((x) => x.owner === p.id && tokenOnMap(r, x, level));
        fail(s.owner === p.id && me && near(me, v), 'Só o dono, ao lado do veículo, pode guardá-lo.');
      }
      store(r, v);
      delete r.tokens[v.id];
      return s.pt + ' guardado';
    }
    case 'damage': {
      gm();
      const n = num(z.n, 1, 20);
      const armor = z.armor === false ? { amount: n, report: '' } : armorRoll(r, v, n);
      return [s.pt + ' sofre ' + n + ' de dano', armor.report, harm(r, v, armor.amount) || 'Sem efeito'].filter(Boolean).join(' · ');
    }
    case 'set': {
      gm();
      if (z.fuel !== undefined) s.fuel = Math.min(d.tank || 0, num(z.fuel, 0, 20));
      if (z.bonus !== undefined) s.bonus = Math.min(s.bonusMax, num(z.bonus, 0, 9));
      if (z.prot !== undefined) s.prot = Math.min(s.protMax, num(z.prot, 0, 12));
      if (z.hits !== undefined) s.hits = Math.min(Math.max(0, s.res - 1), num(z.hits, 0, 20));
      if (z.fix) {
        s.bonus = s.bonusMax;
        s.prot = s.protMax;
        s.hits = 0;
        const it = link(r, v);
        if (it) it.dead = false;
        s.dead = false;
      }
      if (z.label !== undefined) v.label = text(z.label, 24) || v.label;
      if (s.bonus <= 0) s.engine = false;
      store(r, v);
      return s.pt + ' ajustado pelo Mestre';
    }
    default:
      fail(false);
  }
}
