// The GM's scene tools on the server: enemies from presets (one, a pack, or a
// big one over several squares), editing many enemies at once, effects on
// tokens (Preso, vozes…), events on the map (roots, fire, rubble…) and weather.
import { FOES, EFFECTS, EVENTS, WEATHER, ATTR_KEYS, natural, hide, DEFAULT_VOICES } from './public/scene-data.js';
import { blankSheet } from './sheet.js';
import { activeSector, tokenOnMap, currentLevel, lighting, viewLevel, fogOf } from './sectors.js';
import { effective, campGround, fits, blockedBy } from './sector-rules.js';

const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.trunc(Number(v) || 0)));
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const MAX_TOKENS = 160;

export function ensureScene(room) {
  room.scene ??= {};
  room.scene.events ??= [];
  room.scene.weather ??= { kind: 'none', power: 2 };
  return room.scene;
}

const here = (room) => ({ sector: room.map.sectorId || null, level: room.map.sectorId ? currentLevel(room) : 0 });
export const eventOnMap = (room, ev) =>
  (ev.sector || null) === (room.map.sectorId || null) && (!ev.sector || ev.level === currentLevel(room));
const overlaps = (ev, x, y, size = 1) => x < ev.x + ev.w && ev.x < x + size && y < ev.y + ev.h && ev.y < y + size;

// can a token stand on (x, y)? walls, other tokens, rubble and the map edge
function freeSpot(room, size) {
  const sec = activeSector(room);
  const floor = sec ? effective(sec.tiles, sec.cols, sec.walls, campGround(sec)) : '';
  const occupied = Object.values(room.tokens).filter((o) => tokenOnMap(room, o));
  const events = ensureScene(room).events.filter((e) => e.solid && eventOnMap(room, e));
  return (x, y, placed) =>
    x >= 0 && y >= 0 && x <= room.map.cols - size && y <= room.map.rows - size &&
    (!sec || fits(floor, room.map.cols, room.map.rows, x, y, size)) &&
    !blockedBy([...occupied, ...placed], { id: '', size }, x, y) &&
    !events.some((e) => overlaps(e, x, y, size));
}

// the enemy's sheet: attributes, skills, its natural weapon and hide
export function foeSheet(preset, name) {
  const s = blankSheet(name);
  s.attrs = { ...preset.attrs };
  s.skills.fight = preset.fight;
  s.skills.shoot = preset.shoot;
  const [wname, skill, bonus, dmg, range] = preset.weapon;
  s.items = [
    { id: 'w' + Math.random().toString(36).slice(2, 8), name: wname, pt: wname, kind: 'weapon', skill, bonus, dmg, range,
      slot: 'main', understood: true, natural: true, weight: 0 },
  ];
  // a second natural weapon (a gun arm, acid spit) in the other hand
  if (preset.weapon2) {
    const [n2, k2, b2, d2, r2] = preset.weapon2;
    s.items.push({ id: 'x' + Math.random().toString(36).slice(2, 8), name: n2, pt: n2, kind: 'weapon', skill: k2, bonus: b2, dmg: d2,
      range: r2, slot: 'off', understood: true, natural: true, second: true, weight: 0 });
  }
  for (const [k, v] of Object.entries(preset.skills || {})) s.skills[k] = v;
  if (preset.mutations) s.mutations = preset.mutations.join('\n');
  if (preset.mp) s.mp = preset.mp;
  if (preset.armor)
    s.items.push({ id: 'a' + Math.random().toString(36).slice(2, 8), name: 'Couro', pt: 'Couro grosso', kind: 'armor',
      prot: preset.armor, slot: 'body', understood: true, natural: true, weight: 0 });
  return s;
}

export function spawn(room, z, uid) {
  const preset = FOES[z.preset];
  if (!preset) return { error: 'Escolha um inimigo.' };
  const count = int(z.count || preset.count, 1, 20);
  if (Object.keys(room.tokens).length + count > MAX_TOKENS) return { error: 'Peças demais no mapa.' };
  const size = preset.size;
  const name = str(z.name, 20) || preset.label;
  // every enemy of one spawn shares an initiative group, so a pack acts together
  // (a second pack of the same name is a separate group: "Rato da Zona · bando 2")
  const taken = new Set(Object.values(room.table.npc).map((s) => s.group));
  let n = 1;
  while (taken.has(`${name} · bando ${n}`)) n++;
  const group = str(z.group, 30) || (count > 1 ? `${name} · bando ${n}` : '');
  const ok = freeSpot(room, size);
  const cx = int(z.x, 0, room.map.cols - size), cy = int(z.y, 0, room.map.rows - size);
  const spots = [];
  search: for (let r = 0; r < 14; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        // a pack spreads out a little; big ones keep a square between them
        const x = cx + dx * (count > 1 && size > 1 ? size : 1), y = cy + dy * (count > 1 && size > 1 ? size : 1);
        const placed = spots.map(([px, py]) => ({ id: 'p', x: px, y: py, size }));
        if (!ok(x, y, placed)) continue;
        spots.push([x, y]);
        if (spots.length === count) break search;
      }
  if (!spots.length) return { error: 'Sem espaço livre por perto. Escolha outro ponto.' };
  const m = room.table;
  const where = here(room);
  const ids = [];
  spots.forEach(([x, y], i) => {
    const id = uid();
    const label = spots.length > 1 ? `${name} ${i + 1}` : name;
    const s = foeSheet(preset, label);
    s.group = group;
    s.foe = z.preset;
    m.npc[id] = s;
    room.tokens[id] = {
      id, label, icon: preset.icon, size, color: '#d15c42', owner: null, x, y,
      hidden: !!z.hidden, foe: z.preset, ...(preset.scale < 1 ? { scale: preset.scale } : {}),
      ...(where.sector ? where : {}),
    };
    ids.push(id);
  });
  return { ok: true, ids, msg: spots.length > 1 ? `${spots.length}× ${name} entraram em cena` : `${name} entrou em cena` };
}

// Change many enemies at once. set: field -> value; add: field -> delta.
// Fields: str agi wit emp (maximum), fight shoot, wdmg wbonus (weapon), armor;
// hurt: attr -> damage taken (+ hurts, − heals); heal: clears all damage.
export function editFoes(room, z) {
  const m = room.table;
  const ids = (Array.isArray(z.ids) ? z.ids : []).filter((id) => m.npc[id] && room.tokens[id]).slice(0, 200);
  if (!ids.length) return { error: 'Selecione ao menos um inimigo.' };
  const set = z.set && typeof z.set === 'object' ? z.set : {};
  const add = z.add && typeof z.add === 'object' ? z.add : {};
  const value = (k, old, lo, hi) => {
    if (set[k] !== undefined && set[k] !== '' && set[k] !== null) return int(set[k], lo, hi);
    if (add[k] !== undefined) return int(old + int(add[k], -20, 20), lo, hi);
    return old;
  };
  for (const id of ids) {
    const s = m.npc[id], t = room.tokens[id];
    for (const k of ATTR_KEYS) {
      s.attrs[k] = value(k, s.attrs[k], 1, 20);
      s.dmg[k] = Math.min(s.dmg[k], s.attrs[k]);
    }
    s.skills.fight = value('fight', s.skills.fight || 0, 0, 10);
    s.skills.shoot = value('shoot', s.skills.shoot || 0, 0, 10);
    let w = natural(s);
    if (!w && (set.wdmg !== undefined || add.wdmg !== undefined || set.wbonus !== undefined || add.wbonus !== undefined)) {
      w = { id: 'w' + id, name: 'Ataque', pt: 'Ataque', kind: 'weapon', skill: 'fight', bonus: 0, dmg: 1, range: 'arm',
        slot: 'main', understood: true, natural: true, weight: 0 };
      s.items.push(w);
    }
    if (w) {
      w.dmg = value('wdmg', w.dmg ?? 1, 0, 10);
      w.bonus = value('wbonus', w.bonus ?? 0, 0, 10);
    }
    let a = hide(s);
    const prot = value('armor', a?.prot ?? 0, 0, 12);
    if (prot && !a) s.items.push((a = { id: 'a' + id, name: 'Couro', pt: 'Couro grosso', kind: 'armor', prot,
      slot: 'body', understood: true, natural: true, weight: 0 }));
    if (a) a.prot = prot;
    if (z.heal) for (const k of ATTR_KEYS) s.dmg[k] = 0;
    if (z.hurt && typeof z.hurt === 'object')
      for (const k of ATTR_KEYS) if (z.hurt[k]) s.dmg[k] = int(s.dmg[k] + int(z.hurt[k], -20, 20), 0, s.attrs[k]);
    if (z.hidden !== undefined) t.hidden = !!z.hidden;
    if (z.group !== undefined) s.group = str(z.group, 30);
    if (z.rename && ids.length === 1) t.label = s.name = str(z.rename, 24) || t.label;
  }
  if (z.remove) {
    if (m.fight && ids.some((id) => m.fight.turn[id])) return { error: 'Tire do conflito antes: encerre o conflito.' };
    for (const id of ids) {
      delete room.tokens[id];
      delete m.npc[id];
    }
  }
  return { ok: true, n: ids.length };
}

// ----- effects on tokens -----
export function addEffect(tok, key, extra = {}) {
  const base = EFFECTS[key];
  const custom = key === 'custom';
  if (!base && !custom) return false;
  tok.effects ??= [];
  const k = custom ? 'custom_' + (str(extra.label, 24).toLowerCase().replace(/[^a-z0-9]+/g, '') || 'x') : key;
  const e = {
    key: k,
    label: custom ? str(extra.label, 24) || 'Efeito' : base.label,
    emoji: custom ? str(extra.emoji, 4) || '✦' : base.emoji,
    color: base?.color || '#c7b17a',
    text: str(extra.text, 160) || base?.text || '',
    secret: extra.secret !== undefined ? !!extra.secret : !!base?.secret,
    blocks: !!base?.blocks,
  };
  if (k === 'vozes') {
    const lines = Array.isArray(extra.voices) ? extra.voices : String(extra.voices || '').split(/\n|\|/);
    e.voices = lines.map((l) => str(l, 80)).filter(Boolean).slice(0, 12);
    if (!e.voices.length) e.voices = DEFAULT_VOICES;
  }
  tok.effects = tok.effects.filter((x) => x.key !== k);
  tok.effects.push(e);
  if (tok.effects.length > 8) tok.effects.shift();
  return e;
}
export function removeEffect(tok, key) {
  if (!tok.effects) return false;
  const n = tok.effects.length;
  tok.effects = key ? tok.effects.filter((x) => x.key !== key) : [];
  if (!tok.effects.length) delete tok.effects;
  return n !== (tok.effects?.length || 0);
}
export const isStuck = (tok) => !!tok?.effects?.some((e) => e.blocks);

// ----- events on the map -----
export function placeEvent(room, z, uid) {
  const base = EVENTS[z.kind];
  if (!base) return { error: 'Escolha um evento.' };
  const sc = ensureScene(room);
  if (sc.events.length >= 60) return { error: 'Eventos demais no mapa. Remova alguns.' };
  const w = int(z.w || base.size, 1, 12), h = int(z.h || base.size, 1, 12);
  const ev = {
    id: uid(), kind: z.kind, label: str(z.label, 30) || base.label,
    x: int(z.x, 0, room.map.cols - 1), y: int(z.y, 0, room.map.rows - 1), w, h,
    hidden: !!z.hidden, solid: !!base.solid, effect: base.effect || null, at: Date.now(),
    ...here(room),
  };
  ev.w = Math.min(ev.w, room.map.cols - ev.x);
  ev.h = Math.min(ev.h, room.map.rows - ev.y);
  sc.events.push(ev);
  const caught = catchIn(room, ev);
  return { ok: true, ev, caught };
}
// tokens inside the event get its effect; a hidden trap shows itself when it bites
export function catchIn(room, ev, only = null) {
  if (!ev.effect) return [];
  const names = [];
  for (const t of only ? [only] : Object.values(room.tokens)) {
    if (!tokenOnMap(room, t) || !overlaps(ev, t.x, t.y, t.size || 1)) continue;
    if (t.effects?.some((e) => e.key === ev.effect)) continue;
    // the big tree doesn't trap itself; a token in a hidden trap springs it
    if (t.foe && FOES[t.foe]?.still) continue;
    addEffect(t, ev.effect);
    names.push(t.label);
  }
  if (names.length) ev.hidden = false;
  return names;
}
// after a token moves: what did it walk into?
export function afterMove(room, tok) {
  const sc = ensureScene(room);
  const out = [];
  for (const ev of sc.events) {
    if (!eventOnMap(room, ev)) continue;
    const names = catchIn(room, ev, tok);
    if (names.length) out.push(`${ev.label}: ${names.join(', ')} → ${EFFECTS[ev.effect].label}`);
  }
  return out;
}
export function solidAt(room, tok, x, y) {
  return ensureScene(room).events.find((e) => e.solid && eventOnMap(room, e) && overlaps(e, x, y, tok.size || 1)) || null;
}

export function setWeather(room, z) {
  if (!WEATHER[z.kind]) return { error: 'Clima desconhecido.' };
  ensureScene(room).weather = { kind: z.kind, power: int(z.power || 2, 1, 3), at: Date.now() };
  return { ok: true };
}

// What a player gets: visible events on this map, the weather. Effects marked
// secret are filtered from tokens in tokenEffectsFor.
export function sceneView(room, p, light) {
  const sc = ensureScene(room);
  const seen = (ev) => {
    if (p.isGM) return true;
    if (ev.hidden) return false;
    if (!light && !lighting(room, viewLevel(room, p)).fog) return true;
    const cells = light || fogOf(room, activeSector(room), viewLevel(room, p));
    for (let x = ev.x; x < ev.x + ev.w; x++) for (let y = ev.y; y < ev.y + ev.h; y++) if (cells[x + ',' + y]) return true;
    return false;
  };
  return { events: sc.events.filter((ev) => eventOnMap(room, ev) && seen(ev)), weather: sc.weather };
}
export function tokenForView(t, p) {
  if (!t.effects || p.isGM || t.owner === p.id) return t;
  const effects = t.effects.filter((e) => !e.secret);
  const { effects: _, ...rest } = t;
  return effects.length ? { ...rest, effects } : rest;
}

export function registerScene(on, { broadcast, addLog, uid, emitRoom }) {
  const log = (room, text) => addLog(room, { type: 'system', text });
  on('scene:spawn', { gm: true }, (room, _p, z) => {
    if (!room.table) return { error: 'Mesa indisponível.' };
    const r = spawn(room, z, uid);
    if (r.error) return r;
    if (!z.hidden) log(room, r.msg);
    broadcast(room);
    return r;
  });
  on('scene:foes', { gm: true }, (room, _p, z) => {
    const r = editFoes(room, z);
    if (r.error) return r;
    broadcast(room);
    return r;
  });
  on('scene:effect', { gm: true }, (room, _p, z) => {
    const ids = (Array.isArray(z.ids) ? z.ids : [z.id]).filter((id) => room.tokens[id]).slice(0, 60);
    if (!ids.length) return { error: 'Selecione um alvo.' };
    if (z.remove !== undefined) {
      for (const id of ids) removeEffect(room.tokens[id], z.remove || null);
    } else {
      let e;
      for (const id of ids) e = addEffect(room.tokens[id], z.key, z);
      if (!e) return { error: 'Efeito desconhecido.' };
      if (!e.secret) log(room, `${e.emoji} ${ids.map((id) => room.tokens[id].label).join(', ')}: ${e.label}`);
    }
    broadcast(room);
  });
  // a stuck character spends an action to break free
  on('scene:free', {}, (room, p, { id }) => {
    const tok = room.tokens[id];
    if (!tok || !(p.isGM || tok.owner === p.id || tok.handler === p.id)) return { error: 'Not your token.' };
    if (!isStuck(tok)) return { error: 'Você não está preso.' };
    const f = room.table?.fight;
    const b = f?.turn?.[id];
    if (b && !p.isGM) {
      if (f.active !== id || f.pending) return { error: 'Espere seu turno para se soltar.' };
      if (!b.action) return { error: 'Você já usou sua ação neste turno.' };
      b.action = false;
    }
    for (const e of tok.effects.filter((x) => x.blocks)) removeEffect(tok, e.key);
    log(room, `${tok.label} gastou uma ação e se soltou`);
    broadcast(room);
  });
  on('scene:event', { gm: true }, (room, _p, z) => {
    const sc = ensureScene(room);
    if (z.remove) {
      sc.events = z.remove === 'all' ? sc.events.filter((e) => !eventOnMap(room, e)) : sc.events.filter((e) => e.id !== z.remove);
      broadcast(room);
      return;
    }
    if (z.reveal) {
      const ev = sc.events.find((e) => e.id === z.reveal);
      if (ev) ev.hidden = !ev.hidden;
      broadcast(room);
      return;
    }
    const r = placeEvent(room, z, uid);
    if (r.error) return r;
    if (!r.ev.hidden || r.caught.length)
      log(room, `${EVENTS[r.ev.kind].emoji} ${r.ev.label}` + (r.caught.length ? ` • ${r.caught.join(', ')} → ${EFFECTS[r.ev.effect].label}` : ''));
    broadcast(room);
    return { ok: true, id: r.ev.id, caught: r.caught };
  });
  on('scene:weather', { gm: true }, (room, _p, z) => {
    const r = setWeather(room, z);
    if (r.error) return r;
    log(room, `${WEATHER[z.kind].emoji} ${WEATHER[z.kind].label}`);
    broadcast(room);
  });
  // a one-off jolt on every screen: an earthquake, a blast nearby
  on('scene:shake', { gm: true }, (room, _p, z) => {
    const kind = ['quake', 'flash', 'boom'].includes(z.kind) ? z.kind : 'quake';
    emitRoom(room, 'scene:shake', { kind });
    log(room, { quake: '🌋 O chão treme!', flash: '⚡ Um clarão cega por um instante', boom: '💥 Uma explosão ecoa por perto' }[kind]);
    broadcast(room);
  });
}

