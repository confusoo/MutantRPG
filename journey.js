// A journey between two places of the Zone: the group does not jump, it
// crosses the land. Starting from the Zone map (🧭) opens a short road map;
// whoever drives (or walks) takes it to the far end and the group arrives.
//   - by vehicle: the vehicle's fuel (one dose per leg for a car, half for a
//     moped); pedal vehicles cost each rider one ration per leg;
//   - on foot: FOOT_X times that: 5 grub + 5 water per walker per leg.
// A leg is one sector of the Zone map (diagonals count one). Seats: moped 2,
// car 4 (public/vehicles-data.js). All wording is this table's own.
import { activeSector, rng, tokenOnMap } from './sectors.js';
import { cellOf, ensureTrail, nameOf } from './trail.js';
import { vehicles } from './vehicles.js';
import { VEHICLES } from './public/vehicles-data.js';
import { change } from './mesa-core.js';

export const FOOT_X = 10; // walking costs this many times a ration-sized vehicle leg
export const ROWS = 20;
export const colsFor = (legs) => Math.min(110, 44 + 22 * legs);
const here = (s) => s?.templateId || s?.env;

export function legsBetween(a, b) {
  const [ax, ay] = a.split(',').map(Number), [bx, by] = b.split(',').map(Number);
  return Math.max(1, Math.abs(ax - bx), Math.abs(ay - by));
}

// switchTo gathers every player token, including tokens on another floor. A
// quote must use that same party, otherwise someone can travel without paying.
const pcs = (room) => Object.values(room.tokens).filter((t) => t.owner && !t.veh && room.sheets?.[t.owner]);
const nameOfTok = (t) => t.label || 'Alguém';

function partyManifest(room) {
  const members = pcs(room);
  const byId = new Map(members.map((t) => [t.id, t]));
  const byOwner = new Map();
  for (const t of members) byOwner.set(t.owner, [...(byOwner.get(t.owner) || []), t]);
  return { members, byId, duplicateOwners: [...byOwner.values()].filter((v) => v.length > 1) };
}

// What the trip from here to `toEnv` would cost, and what stands in the way.
export function quote(room, toEnv, isGM = false) {
  const s = activeSector(room);
  const out = { ok: false, problems: [], vehicles: [], walkers: [], manifest: [] };
  if (!s) return { ...out, error: 'Abra um lugar do mapa antes de viajar.' };
  if (s.journey) return { ...out, error: 'O grupo já está na estrada.' };
  const c = ensureTrail(room);
  const from = cellOf(c, here(s)), to = cellOf(c, toEnv);
  if (!from) return { ...out, error: 'Este lugar não está no mapa da Zona.' };
  if (!to) return { ...out, error: 'Destino desconhecido.' };
  if (!isGM && !to[1].known) return { ...out, error: 'Ninguém sabe onde fica esse lugar.' };
  if (from[0] === to[0]) return { ...out, error: 'O grupo já está aqui.' };
  const legs = legsBetween(from[0], to[0]);
  Object.assign(out, { legs, from: here(s), to: toEnv, toName: nameOf(toEnv), cols: colsFor(legs) });
  const party = partyManifest(room);
  for (const group of party.duplicateOwners) out.problems.push(`${nameOfTok(group[0])} tem mais de um personagem ativo. O Mestre precisa resolver isso antes da viagem.`);
  const riding = new Set();
  const riderVehicle = new Map();
  for (const v of vehicles(room)) {
    if ((v.sector ?? s.id) !== s.id || !v.veh.riders.length) continue;
    const sv = v.veh, d = VEHICLES[sv.kind];
    const riders = sv.riders.filter((id) => party.byId.has(id));
    const names = riders.map((id) => nameOfTok(room.tokens[id]));
    if (riders.length !== sv.riders.length || riders.some((id) => room.tokens[id].ride !== v.id)) {
      out.problems.push(`${sv.pt} tem passageiros fora de sincronia. Peça ao Mestre para reorganizar os assentos.`);
      continue;
    }
    if (riders.length > d.seats || new Set(riders).size !== riders.length) {
      out.problems.push(`${sv.pt} excede a capacidade de passageiros.`);
      continue;
    }
    if (!riders.includes(sv.driver) || !party.byId.has(sv.driver)) {
      out.problems.push(`${sv.pt} está sem motorista.`);
      continue;
    }
    if (riders.some((id) => riderVehicle.has(id))) {
      out.problems.push('Um personagem está em mais de um veículo.');
      continue;
    }
    riders.forEach((id) => { riding.add(id); riderVehicle.set(id, v.id); });
    const row = { id: v.id, pt: sv.pt, riders: names, fuel: 0, rations: 0 };
    if (d.water) out.problems.push(`${sv.pt} só anda na água: desçam dele para seguir por terra.`);
    else if (sv.bonus <= 0 || sv.dead) out.problems.push(`${sv.pt} está quebrado.`);
    else if (d.motor) {
      row.fuel = d.fuel * legs;
      if (sv.fuel < row.fuel) out.problems.push(`${sv.pt} precisa de ${row.fuel} dose(s) de combustível e tem ${sv.fuel}.`);
    } else row.rations = legs; // pedal or muscle: one ration per rider per leg
    out.vehicles.push(row);
  }
  for (const t of party.members) {
    if (riding.has(t.id)) continue;
    out.walkers.push({ id: t.id, owner: t.owner, name: nameOfTok(t), grub: (FOOT_X / 2) * legs, water: (FOOT_X / 2) * legs });
  }
  out.manifest = party.members.map((t) => ({ id: t.id, owner: t.owner, name: nameOfTok(t), vehicle: riderVehicle.get(t.id) || null }));
  // everybody pays from their own sheet
  const need = new Map();
  const add = (owner, k, n) => { const m = need.get(owner) || { grub: 0, water: 0 }; m[k] += n; need.set(owner, m); };
  for (const w of out.walkers) { add(w.owner, 'grub', w.grub); add(w.owner, 'water', w.water); }
  for (const r of out.vehicles) if (r.rations) for (const id of vehicles(room).find((v) => v.id === r.id).veh.riders) { const o = party.byId.get(id)?.owner; if (o) add(o, 'grub', r.rations); }
  for (const [owner, m] of need) {
    const res = room.sheets[owner]?.res || {};
    for (const k of ['grub', 'water']) if ((res[k] || 0) < m[k]) out.problems.push(`${nameOfTok(Object.values(room.tokens).find((t) => t.owner === owner) || {})} precisa de ${m[k]} de ${k === 'grub' ? 'comida' : 'água'} e tem ${res[k] || 0}.`);
  }
  out.need = Object.fromEntries(need);
  out.ok = !out.problems.length;
  return out;
}

// pay for the trip: fuel from the vehicles, rations from the sheets
export function pay(room, q) {
  if (!q?.ok) return false;
  for (const r of q.vehicles) {
    const v = room.tokens[r.id];
    if (!v?.veh || (r.fuel && v.veh.fuel < r.fuel)) return false;
  }
  for (const [owner, m] of Object.entries(q.need || {})) {
    const res = room.sheets[owner]?.res || {};
    if ((res.grub || 0) < (m.grub || 0) || (res.water || 0) < (m.water || 0)) return false;
  }
  for (const r of q.vehicles) {
    const v = room.tokens[r.id];
    if (r.fuel) v.veh.fuel = Math.max(0, Math.round((v.veh.fuel - r.fuel) * 2) / 2);
  }
  for (const [owner, m] of Object.entries(q.need || {})) {
    const s = room.sheets[owner];
    for (const k of ['grub', 'water']) if (m[k]) change(s, k, -Math.min(m[k], s.res[k] || 0));
  }
  return true;
}

// ---------- the road ----------
// A winding road from west to east across open country: wrecks and barrels
// to steer around, some rubble and a few finds along the edge. The far end
// is where the group arrives (the last three columns).
export function roadSector({ legs, toName, seed }) {
  seed = seed >>> 0 || Math.floor(Math.random() * 2 ** 31) + 1;
  const r = rng(seed), cols = colsFor(legs), rows = ROWS, t = new Array(cols * rows).fill('.');
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < cols && y < rows) t[y * cols + x] = c; };
  const get = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : t[y * cols + x]);
  const ph = r() * 6, ph2 = r() * 6;
  const cy = (x) => Math.round(rows / 2 + 3.2 * Math.sin(x / 9 + ph) + 1.6 * Math.sin(x / 4.1 + ph2));
  const HALF = 3; // road is seven squares wide
  for (let x = 0; x < cols; x++) {
    const y0 = cy(x);
    for (let y = 0; y < rows; y++) {
      const d = Math.abs(y - y0);
      if (d <= HALF) set(x, y, '_');
      else if (d === HALF + 1 && r.chance(0.5)) set(x, y, '-');
      else if (d > HALF + 2) set(x, y, r.chance(0.16) ? 'T' : r.chance(0.12) ? '"' : r.chance(0.05) ? 'r' : '.');
    }
  }
  // things to steer around, never two in a column, never the whole width
  const spots = [];
  for (let x = 12; x < cols - 10; x += r.int(7, 11)) {
    const y0 = cy(x), side = r.chance(0.5) ? -1 : 1;
    const y = y0 + side * r.int(0, 2);
    set(x, y, r.chance(0.6) ? 'c' : 'y');
    if (r.chance(0.4)) set(x + 1, y + side, 'r');
    spots.push([x, y]);
  }
  // finds just off the road (auto-pickup when someone stops next to them)
  const items = [];
  const kinds = ['scrap', 'scrap', 'grub', 'water', 'scrap'];
  for (let i = 0; i < kinds.length; i++) {
    const x = r.int(10, cols - 8), y = cy(x) + (r.chance(0.5) ? -1 : 1) * (HALF + 1);
    if (get(x, y) && !'cy#'.includes(get(x, y))) items.push({ id: `${seed.toString(36)}j${i}`, kind: kinds[i], name: { scrap: 'Sucata', grub: 'Grude', water: 'Água' }[kinds[i]], x, y, found: false, auto: true });
  }
  // the entry and the far end stay clear
  for (const x of [0, 1, 2, 3, cols - 4, cols - 3, cols - 2, cols - 1]) for (let y = 0; y < rows; y++) if (Math.abs(y - cy(x)) <= HALF + 1) set(x, y, '_');
  const start = { x: 2, y: cy(2) };
  return {
    id: '', name: `Estrada para ${toName}`, env: 'campo', cols, rows, seed, rot: 0,
    tiles: t.join(''), items, revealed: {}, start, labels: [{ x: cols - 6, y: cy(cols - 6) - 4, text: `➜ ${toName}` }],
    autoReveal: true, sight: 8, glimpse: 14, moveLimit: 0, floors: [{ level: 0, name: 'Estrada' }], floor: 0,
    journey: { legs, toName, cols },
  };
}

export function registerJourney(on, { broadcast, addLog, uid, sectors }) {
  const log = (room, text) => addLog(room, { type: 'system', text: '{text}', args: { text } });
  const clearProposal = (room) => { if (room.campaign) delete room.campaign.journeyProposal; };

  on('journey:quote', {}, (room, p, { env } = {}) => {
    const q = quote(room, String(env || ''), p.isGM);
    if (q.error) return { error: q.error };
    return { quote: q };
  });

  on('journey:propose', {}, (room, p, { env } = {}) => {
    const q = quote(room, String(env || ''), false);
    if (q.error) return { error: q.error };
    if (!q.ok) return { error: q.problems[0], problems: q.problems };
    room.campaign ||= {};
    room.campaign.journeyProposal = { to: q.to, toName: q.toName, by: p.id, byName: p.name || 'Jogador', createdAt: Date.now() };
    broadcast(room);
    return { ok: true, pending: true };
  });

  on('journey:withdraw', {}, (room, p) => {
    const proposal = room.campaign?.journeyProposal;
    if (!proposal) return { error: 'Não há viagem aguardando aprovação.' };
    if (!p.isGM && proposal.by !== p.id) return { error: 'Somente quem solicitou pode cancelar.' };
    clearProposal(room);
    broadcast(room);
    return { ok: true };
  });

  on('journey:go', { gm: true }, (room, p, { env, free } = {}) => {
    const proposal = room.campaign?.journeyProposal;
    const destination = String(env || proposal?.to || '');
    const q = quote(room, destination, p.isGM);
    if (q.error) return { error: q.error };
    const waive = p.isGM && free;
    if (!q.ok && !waive) return { error: q.problems[0], problems: q.problems };
    const count = Object.keys(room.sectors).length;
    if (count >= 60 || (count >= 59 && !sectors.hasEnv(room, q.to))) return { error: 'Não há espaço para a estrada e o destino. Apague mapas antes de partir.' };
    const from = activeSector(room);
    if (!waive && !pay(room, q)) return { error: 'Os recursos mudaram. Confira o custo novamente.' };
    const road = roadSector({ legs: q.legs, toName: q.toName });
    Object.assign(road.journey, { to: q.to, fromId: from.id, foot: q.walkers.length, manifest: q.manifest, startedAt: Date.now(), paid: !waive });
    road.id = uid();
    road.order = Date.now();
    room.sectors[road.id] = road;
    sectors.switchTo(room, road.id);
    clearProposal(room);
    const how = q.vehicles.length ? q.vehicles.map((v) => v.pt).join(', ') : 'a pé';
    log(room, `🛣 O grupo parte para ${q.toName} (${q.legs} trecho${q.legs > 1 ? 's' : ''}) · ${how}`);
    broadcast(room);
    return { ok: true };
  });

  const finish = (room, to) => {
    const road = activeSector(room);
    if (!road?.journey) return { error: 'Não há viagem em andamento.' };
    const id = sectors.openEnv(room, to);
    if (!id) return { error: 'Não foi possível abrir o destino. A viagem continua na estrada.' };
    sectors.switchTo(room, id);
    delete room.sectors[road.id];
    log(room, `📍 O grupo chega: ${road.journey.toName}.`);
    broadcast(room);
    return { ok: true };
  };

  // after anybody moves: has someone reached the far end of the road?
  const arrived = (room) => {
    const s = activeSector(room);
    if (!s?.journey || room.table?.fight || Object.keys(room.table?.jobs || {}).length) return false;
    const ids = new Set((s.journey.manifest ?? pcs(room)).map(t => t.id));
    const hit = Object.values(room.tokens).some(t => {
      if (t.ride || t.x < s.cols - 3 || !tokenOnMap(room, t)) return false;
      if (!t.veh) return !!t.owner && ids.has(t.id);
      const driver = t.veh.driver;
      return ids.has(driver) && t.veh.riders.includes(driver) && room.tokens[driver]?.ride === t.id;
    });
    return hit ? !!finish(room, s.journey.to).ok : false;
  };

  on('journey:arrive', { gm: true }, (room) => {
    const s = activeSector(room);
    if (!s?.journey) return { error: 'Não há viagem em andamento.' };
    return finish(room, s.journey.to);
  });
  on('journey:cancel', { gm: true }, (room) => {
    const s = activeSector(room);
    if (!s?.journey) return { error: 'Não há viagem em andamento.' };
    const back = room.sectors[s.journey.fromId];
    if (!back) return { error: 'A origem desta viagem não existe mais. Escolha um destino de recuperação.' };
    sectors.switchTo(room, back.id);
    delete room.sectors[s.id];
    log(room, '↩ A viagem foi cancelada: o grupo volta ao ponto de partida.');
    broadcast(room);
    return { ok: true };
  });
  return { arrived };
}
