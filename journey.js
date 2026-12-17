// A journey between two places of the Zone: the group does not jump, it
// crosses the land. Starting from the Zone map (🧭) opens a short road map;
// whoever drives (or walks) takes it to the far end and the group arrives.
//   - by vehicle: the vehicle's fuel (one dose per leg for a car, half for a
//     moped); pedal vehicles cost each rider one ration per leg;
//   - on foot: FOOT_X times that: 5 grub + 5 water per walker per leg.
// A leg is one sector of the Zone map (diagonals count one). Seats: moped 2,
// car 4 (public/vehicles-data.js). All wording is this table's own.
import { activeSector, rng, tokenOnMap, sectorHooks } from './sectors.js';
import { cellOf, ensureTrail, nameOf } from './trail.js';
import { vehicles, stash } from './vehicles.js';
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

const hash = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0; return h.toString(36); };
// one line per cost, for the GM card and for showing what changed
export const summary = (q) => [
  ...q.vehicles.map((v) => `${v.pt} (${v.riders.join(', ')}): ${v.fuel ? `${v.fuel} combustível` : `${v.rations} comida por pessoa`}`),
  ...q.walkers.map((w) => `${w.name} a pé: ${w.grub} comida + ${w.water} água`),
];
// what a player may see: group readiness and their own itemized cost, nothing else
export function playerView(q, pid) {
  if (q.error) return { error: q.error };
  const mine = q.need?.[pid] || { grub: 0, water: 0 };
  const own = q.shortages.filter((x) => x.owner === pid || !x.owner).map((x) => x.text);
  const others = q.shortages.some((x) => x.owner && x.owner !== pid);
  return {
    ok: q.ok, legs: q.legs, toName: q.toName, cols: q.cols, rev: q.rev, own: mine,
    vehicles: q.vehicles.map((v) => ({ pt: v.pt, riders: v.riders, fuel: v.fuel, rations: v.rations })),
    walkers: q.walkers.map((w) => (w.owner === pid ? { name: w.name, mine: true, grub: w.grub, water: w.water } : { name: w.name })),
    problems: [...q.invalid, ...own, ...(others ? ['Alguém do grupo não tem recursos para a viagem.'] : [])],
  };
}

// What the trip from here to `toEnv` would cost, and what stands in the way.
export function quote(room, toEnv, isGM = false) {
  const s = activeSector(room);
  // invalid: the trip cannot happen at all; shortages: only the payment is missing
  const out = { ok: false, problems: [], invalid: [], shortages: [], vehicles: [], walkers: [], manifest: [] };
  const bad = (t) => out.invalid.push(t), short = (t, owner = null) => out.shortages.push({ text: t, owner });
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
  for (const group of party.duplicateOwners) bad(`${nameOfTok(group[0])} tem mais de um personagem ativo. O Mestre precisa resolver isso antes da viagem.`);
  const riding = new Set();
  const riderVehicle = new Map();
  for (const v of vehicles(room)) {
    if ((v.sector ?? s.id) !== s.id || !v.veh.riders.length) continue;
    const sv = v.veh, d = VEHICLES[sv.kind];
    const riders = sv.riders.filter((id) => party.byId.has(id));
    const names = riders.map((id) => nameOfTok(room.tokens[id]));
    if (riders.length !== sv.riders.length || riders.some((id) => room.tokens[id].ride !== v.id)) {
      bad(`${sv.pt} tem passageiros fora de sincronia. Peça ao Mestre para reorganizar os assentos.`);
      continue;
    }
    if (riders.length > d.seats || new Set(riders).size !== riders.length) {
      bad(`${sv.pt} excede a capacidade de passageiros.`);
      continue;
    }
    if (!riders.includes(sv.driver) || !party.byId.has(sv.driver)) {
      bad(`${sv.pt} está sem motorista.`);
      continue;
    }
    if (riders.some((id) => riderVehicle.has(id))) {
      bad('Um personagem está em mais de um veículo.');
      continue;
    }
    riders.forEach((id) => { riding.add(id); riderVehicle.set(id, v.id); });
    const row = { id: v.id, pt: sv.pt, riders: names, fuel: 0, rations: 0, has: sv.fuel };
    if (d.water) bad(`${sv.pt} só anda na água: desçam dele para seguir por terra.`);
    else if (sv.bonus <= 0 || sv.dead) bad(`${sv.pt} está quebrado.`);
    else if (d.motor) {
      row.fuel = d.fuel * legs;
      if (sv.fuel < row.fuel) short(`${sv.pt} precisa de ${row.fuel} dose(s) de combustível e tem ${sv.fuel}.`);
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
    for (const k of ['grub', 'water']) if ((res[k] || 0) < m[k]) short(`${nameOfTok(Object.values(room.tokens).find((t) => t.owner === owner) || {})} precisa de ${m[k]} de ${k === 'grub' ? 'comida' : 'água'} e tem ${res[k] || 0}.`, owner);
  }
  out.need = Object.fromEntries(need);
  out.problems = [...out.invalid, ...out.shortages.map((x) => x.text)];
  out.ok = !out.problems.length;
  // revision: anything that changes who goes, how, or what it costs
  const have = Object.fromEntries([...need.keys()].map((o) => [o, [room.sheets[o]?.res?.grub || 0, room.sheets[o]?.res?.water || 0]]));
  out.rev = hash(JSON.stringify([here(s), toEnv, legs, FOOT_X, out.manifest.map((m) => [m.id, m.owner, m.vehicle]), out.vehicles.map((v) => [v.id, v.fuel, v.rations, v.has]), out.need, have, out.invalid]));
  out.lines = summary(out);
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

// ---------- requests, guards and recovery (module level, shared by every socket) ----------
const cmp = (room) => (room.campaign ||= {});
const MAX_PENDING = 8;

// Requests from players waiting for the GM. They expire when the group changes
// map or a fight starts; a bare `journeyProposal` from older saves is dropped.
export function pending(room) {
  const c = cmp(room);
  delete c.journeyProposal;
  const list = c.journeyProposals;
  if (!Array.isArray(list)) return [];
  const keep = room.table?.fight ? [] : list.filter((x) => x.sectorId === (room.map?.sectorId ?? null) && room.players?.[x.by]);
  if (keep.length !== list.length) c.journeyProposals = keep;
  return c.journeyProposals;
}
sectorHooks.afterSwitch.push((room) => { if (room.campaign?.journeyProposals) room.campaign.journeyProposals = []; });

// Events that would drag the group off an active road, or delete the road or
// the place it started from. Returns the refusal text, or ''.
export function roadGuard(room, event, payload = {}) {
  const s = activeSector(room);
  const roads = Object.values(room.sectors || {}).filter((x) => x.journey);
  if (!roads.length) return '';
  const msg = 'O grupo está na estrada. Chegue ou volte antes de trocar de mapa.';
  if (['sector:switch', 'sector:generate'].includes(event) && s?.journey) return msg;
  if (event === 'atlas:open' && payload.open && s?.journey) return msg;
  if (event === 'sector:delete' && roads.some((r) => r.id === payload.id || r.journey.fromId === payload.id)) return 'Este mapa faz parte da viagem em andamento.';
  return '';
}

// Whatever is still on the road when it goes away (vehicles that could not
// follow, things dropped by the GM) is kept at the place the trip started
// from, or at the destination when that no longer exists. Returns the names.
export function sweepRoad(room, road, target) {
  const home = room.sectors?.[road.journey?.fromId] || target;
  const left = [];
  for (const t of Object.values(room.tokens)) {
    if (t.owner || t.handler || (t.sector ?? null) !== road.id) continue;
    stash(room, t, home);
    left.push(t.veh?.pt || t.label || 'Objeto');
  }
  return { left, home };
}

export function registerJourney(on, { broadcast, addLog, uid, sectors, online = () => true }) {
  const log = (room, text) => addLog(room, { type: 'system', text: '{text}', args: { text } });
  const busy = (room) => room.table?.fight || Object.keys(room.table?.jobs || {}).length;
  const view = (room, p, q) => (p.isGM ? q : playerView(q, p.id));

  on('journey:quote', {}, (room, p, { env } = {}) => {
    const q = quote(room, String(env || ''), p.isGM);
    if (q.error) return { error: q.error };
    return { quote: view(room, p, q) };
  });

  // the review queue: the GM sees every request with a fresh quote; a player
  // sees the others' requests by destination only, and their own with costs
  on('journey:pending', {}, (room, p) => {
    const out = [];
    for (const x of pending(room)) {
      const mine = x.by === p.id;
      const row = { id: x.id, toName: x.toName, byName: x.byName, createdAt: x.createdAt, mine };
      if (p.isGM || mine) {
        const q = quote(room, x.to, p.isGM);
        if (!q.error) {
          row.quote = view(room, p, q);
          row.changed = q.rev !== x.rev;
          if (p.isGM) {
            row.byOnline = online(room, x.by);
            row.party = q.manifest.map((m) => ({ name: m.name, online: online(room, m.owner), vehicle: m.vehicle }));
            row.diff = diffLines(x.lines, q.lines);
          }
        } else row.error = q.error;
      }
      out.push(row);
    }
    return { proposals: out };
  });

  on('journey:propose', {}, (room, p, { env } = {}) => {
    const q = quote(room, String(env || ''), false);
    if (q.error) return { error: q.error };
    if (!q.ok) return { error: q.problems[0], problems: view(room, p, q).problems };
    const list = pending(room), c = cmp(room);
    const dup = list.find((x) => x.by === p.id && x.to === q.to);
    if (dup) return { ok: true, pending: true, id: dup.id, existing: true };
    if (list.length >= MAX_PENDING) return { error: 'Já há pedidos demais aguardando o Mestre.' };
    const x = { id: uid(), to: q.to, toName: q.toName, by: p.id, byName: p.name || 'Jogador', sectorId: room.map.sectorId ?? null, createdAt: Date.now(), rev: q.rev, lines: q.lines };
    c.journeyProposals = [...list, x];
    broadcast(room);
    return { ok: true, pending: true, id: x.id };
  });

  on('journey:withdraw', {}, (room, p, { id } = {}) => {
    const list = pending(room);
    const x = list.find((y) => (id ? y.id === id : y.by === p.id));
    if (!x) return { error: 'Não há viagem aguardando aprovação.' };
    if (!p.isGM && x.by !== p.id) return { error: 'Somente quem solicitou pode cancelar.' };
    cmp(room).journeyProposals = list.filter((y) => y !== x);
    broadcast(room);
    return { ok: true };
  });

  on('journey:reject', { gm: true }, (room, _p, { id } = {}) => {
    const list = pending(room), x = list.find((y) => y.id === id);
    if (!x) return { error: 'Esse pedido não existe mais.' };
    cmp(room).journeyProposals = list.filter((y) => y !== x);
    log(room, `🛣 O Mestre recusou a viagem de ${x.byName} para ${x.toName}.`);
    broadcast(room);
    return { ok: true };
  });

  // Start the trip. A request is approved by its id AND the revision the GM
  // saw: if anything changed (seats, fuel, rations, prices) it is refused with
  // the difference and the GM approves again. `tripKey` (the request id, or one
  // the GM's browser made) makes a repeated click or a second GM tab harmless.
  on('journey:go', { gm: true }, (room, p, { env, free, id, rev, tripKey } = {}) => {
    const c = cmp(room);
    c.tripKeys ||= {};
    const key = String(id || tripKey || '');
    if (key && c.tripKeys[key]) return { ok: true, already: true, tripId: c.tripKeys[key] };
    if (busy(room)) return { error: 'Resolva o conflito ou os testes em andamento antes de partir.' };
    const x = id ? pending(room).find((y) => y.id === id) : null;
    if (id && !x) return { error: 'Esse pedido não existe mais (aprovado, retirado ou expirou).' };
    const q = quote(room, String(x?.to || env || ''), p.isGM);
    if (q.error) return { error: q.error };
    if (x && !rev) return { error: 'Revise o pedido antes de aprovar.' };
    if (rev && rev !== q.rev) {
      const diff = diffLines(x?.lines, q.lines);
      if (x) { x.rev = q.rev; x.lines = q.lines; broadcast(room); }
      return { error: 'A viagem mudou desde que você a viu. Revise e aprove de novo.', changed: true, quote: q, diff };
    }
    // the waiver is for payment only: nobody can travel with a broken car or no driver
    const waive = !!free && !q.invalid.length;
    if (free && q.invalid.length) return { error: q.invalid[0], problems: q.invalid };
    if (!q.ok && !waive) return { error: q.problems[0], problems: q.problems };
    const count = Object.keys(room.sectors).length;
    if (count >= 60 || (count >= 59 && !sectors.hasEnv(room, q.to))) return { error: 'Não há espaço para a estrada e o destino. Apague mapas antes de partir.' };
    const from = activeSector(room);
    if (!waive && !pay(room, q)) return { error: 'Os recursos mudaram. Confira o custo novamente.' };
    const road = roadSector({ legs: q.legs, toName: q.toName });
    const tripId = uid();
    Object.assign(road.journey, { to: q.to, fromId: from.id, foot: q.walkers.length, manifest: q.manifest, startedAt: Date.now(), paid: !waive, tripId });
    road.id = uid();
    road.order = Date.now();
    room.sectors[road.id] = road;
    // record first: from here on a repeated approval finds the trip and does nothing
    (c.trips ||= {})[tripId] = { to: q.to, at: Date.now(), paid: !waive, by: x?.by || p.id };
    if (key) c.tripKeys[key] = tripId;
    for (const k of Object.keys(c.tripKeys).slice(0, -30)) delete c.tripKeys[k];
    for (const k of Object.keys(c.trips).slice(0, -30)) delete c.trips[k];
    sectors.switchTo(room, road.id);
    c.journeyProposals = [];
    const how = q.vehicles.length ? q.vehicles.map((v) => v.pt).join(', ') : 'a pé';
    log(room, `🛣 O grupo parte para ${q.toName} (${q.legs} trecho${q.legs > 1 ? 's' : ''}) · ${how}`);
    broadcast(room);
    return { ok: true, tripId };
  });

  // leave the road: the group goes to `target`; what was left on it is kept
  const leave = (room, road, target, text) => {
    sectors.switchTo(room, target.id);
    const { left, home } = sweepRoad(room, road, target);
    delete room.sectors[road.id];
    const t = room.campaign?.trips?.[road.journey.tripId];
    if (t) t.done = Date.now();
    log(room, text);
    if (left.length) log(room, `📦 Ficou na estrada e foi guardado em ${home.name}: ${left.join(', ')}. Combustível e estado foram mantidos.`);
    broadcast(room);
    return { ok: true, left };
  };

  const finish = (room, to) => {
    const road = activeSector(room);
    if (!road?.journey) return { error: 'Não há viagem em andamento.' };
    const id = sectors.openEnv(room, to);
    const dest = id && room.sectors[id];
    if (!dest) return { error: 'Não foi possível abrir o destino. A viagem continua na estrada: tente Chegar de novo ou Volte.' };
    return leave(room, road, dest, `📍 O grupo chega: ${road.journey.toName}.`);
  };

  // after anybody moves: has someone reached the far end of the road?
  const arrived = (room) => {
    const s = activeSector(room);
    if (!s?.journey || busy(room)) return false;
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
    if (!back) return { error: 'A origem desta viagem não existe mais. Use Chegar para seguir ao destino.' };
    return leave(room, s, back, '↩ A viagem foi cancelada: o grupo volta ao ponto de partida.');
  });
  return { arrived };
}

// what changed between two cost summaries
function diffLines(a = [], b = []) {
  return [...b.filter((x) => !a.includes(x)).map((x) => `+ ${x}`), ...a.filter((x) => !b.includes(x)).map((x) => `− ${x}`)];
}
