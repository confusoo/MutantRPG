// Talking to NPCs. The GM writes a little dialogue on any NPC token: lines the NPC
// says, and under each line the replies a player can pick. A reply can lead to
// another line, end the talk, and give the player an item, take one from them, or
// both (a trade). A player starts a talk only by tapping the NPC while their own
// token stands next to it (one square, diagonals count); walking away ends it.
// Items move here on the server, through the same giveLoot the rest of the table uses.
import { down } from './mesa-core.js';
import { prepareDuel } from './conflict.js';
import { GEAR, ARTIFACTS, SCRAP } from './items.js';
import { tokenOnMap, sameFloor, activeSector, tokLevel, viewLevel } from './sectors.js';
import { gap, isDealer } from './blackjack.js';

const CATALOG = { gear: GEAR, artifact: ARTIFACTS, scrap: SCRAP };
export const MAX_LINES = 24;
export const MAX_OPTIONS = 6;
const TEXT = 280, LABEL = 80;
const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// 'gear:chain' -> { src, key, name, pt, res? }, or null for anything unknown
export function itemRef(v) {
  if (v && typeof v === 'object') v = `${v.src}:${v.key}`;
  const [src, key] = String(v || '').split(':');
  const it = CATALOG[src]?.find((x) => x.key === key);
  if (!it) return null;
  const ref = { src, key, name: it.name, pt: it.pt || it.name };
  if (it.res && Object.keys(it.res).length) ref.res = { ...it.res };
  return ref;
}

const validId = id => typeof id === 'string' && /^[\w-]{1,16}$/.test(id);
const optionId = (id, i, j) => validId(id) ? id : `o${i + 1}-${j + 1}`;

// Older maps and saved tables lack reply IDs. Resolve them identically
// when rendering a choice and when accepting it, including mid-conversation.
function lineOf(npc, id) {
  const lines = npc?.talk?.lines;
  const i = lines?.findIndex(l => l.id === id);
  const line = lines?.[i];
  if (!line || line.options.every(o => validId(o.id))) return line;
  return { ...line, options: line.options.map((o, j) => ({ ...o, id: optionId(o.id, i, j) })) };
}

// What the GM's editor sends, made safe: ids kept when they look like ids,
// replies that point at a line that doesn't exist end the talk instead.
export function sanitizeTalk(raw) {
  const lines = (Array.isArray(raw?.lines) ? raw.lines : []).slice(0, MAX_LINES).map((l, i) => ({
    id: validId(l?.id) ? l.id : `l${i + 1}`,
    text: clean(l?.text, TEXT),
    options: (Array.isArray(l?.options) ? l.options : []).slice(0, MAX_OPTIONS).map((o, j) => {
      const give = itemRef(o?.give), take = itemRef(o?.take);
      return {
        id: optionId(o?.id, i, j),
        label: clean(o?.label, LABEL) || '…',
        action: ['fight', 'vanish', 'run'].includes(o?.action) ? o.action : null,
        next: typeof o?.next === 'string' && o.next ? o.next : null,
        give,
        take,
        // a free gift is once per player unless the GM says otherwise; a trade can repeat
        once: o?.once === undefined ? !!give && !take : !!o.once,
      };
    }),
  }));
  // unique line ids, then drop links to lines that are gone
  const seen = new Set();
  for (const l of lines) { while (seen.has(l.id)) l.id += 'x'; seen.add(l.id); }
  for (const l of lines) for (const o of l.options) if (o.action || (o.next && !seen.has(o.next))) o.next = null;
  const kept = lines.filter((l) => l.text || l.options.length);
  return kept.length ? { lines: kept } : null;
}

// an NPC: a token no player owns or walks (not a mutant, not a dog)
export const isNpc = (t) => !!t && !t.veh && !t.owner && !t.handler;

function canTalk(room, npc) {
  if (!isNpc(npc)) return false;
  const sheet = room.table?.npc?.[npc.id];
  return !sheet || !down(sheet);
}

export function endUnavailableTalks(room) {
  for (const [pid, c] of Object.entries(room.talks || {})) {
    if (!canTalk(room, room.tokens[c.npc])) delete room.talks[pid];
  }
}

// does the player have this item? Resources (grub, water, bullets) count from the sheet's totals
function has(sheet, ref) {
  if (!sheet) return false;
  if (ref.res) return Object.entries(ref.res).every(([k, n]) => (sheet.res?.[k] || 0) >= n);
  return sheet.items.some((i) => matches(i, ref));
}
const matches = (i, ref) => (i.src === ref.src && i.key === ref.key) || (!i.key && i.name === ref.name && i.understood !== false);

const said = (ref) => ref.pt || ref.name;

export function registerTalk(on, { broadcast, addLog, giveLoot, tokenVisible, blackjack, depart }) {
  const mineOn = (room, pid) =>
    Object.values(room.tokens).filter((t) => t.owner === pid && tokenOnMap(room, t, activeSector(room) ? tokLevel(activeSector(room), t) : undefined));
  // next to the NPC, on the same floor
  const neighbor = (room, pid, npc) => tokenOnMap(room, npc, activeSector(room) ? tokLevel(activeSector(room), npc) : undefined) && mineOn(room, pid).find((t) => sameFloor(room, t, npc) && gap(t, npc) <= 1);
  const end = (room, pid) => { if (room.talks) delete room.talks[pid]; };
  const log = (room, p, npc, text, args = {}) =>
    addLog(room, { type: 'system', text, args: { name: p.name, npc: npc.label, ...args } });

  on('npc:action', { gm: true }, (room, _p, { id, action, target }) => {
    const npc = room.tokens[id];
    if (!isNpc(npc) || !tokenOnMap(room, npc) || room.table.fight) return { error: 'NPC indisponível.' };
    if (action === 'fight') {
      const player = room.tokens[target];
      if (!player?.owner) return { error: 'Escolha um mutante.' };
      const duel = prepareDuel(room, player, npc);
      if (duel.error) return duel;
      addLog(room, { type: 'system', text: duel.start() });
      room.talks = {};
    } else if (action === 'run' || action === 'vanish') {
      depart(room, npc, action);
    } else return { error: 'Ação inválida.' };
    broadcast(room);
  });

  // the player tapped an NPC on the map
  on('talk:open', {}, (room, p, { id }) => {
    const npc = room.tokens[id];
    if (p.isGM) return { error: 'The GM edits NPCs: tap one to open its dialogue.' };
    if (!canTalk(room, npc) || !tokenOnMap(room, npc, viewLevel(room, p)) || !tokenVisible(room, npc, p)) return { error: 'Nobody to talk to there.' };
    if (room.table?.fight) return { error: 'No time to talk in a fight.' };
    if (!mineOn(room, p.id).length) return { error: 'Put your token on the map first.' };
    if (!neighbor(room, p.id, npc)) return { error: 'Walk up next to {npc} to talk.', args: { npc: npc.label } };
    // El Tigre keeps his own table: the tap is what sits you down now
    if (isDealer(npc) && !npc.talk) {
      if (!room.table?.tiger) return { error: 'El Tigre desativado.' };
      if (room.bj?.[p.id]) return { ok: true };
      if (blackjack.ask(room, p.id, npc) === false) return { error: 'Table occupied.' };
      broadcast(room);
      return { ok: true, dealer: true };
    }
    const first = npc.talk?.lines[0];
    if (!first) return { error: '{npc} has nothing to say.', args: { npc: npc.label } };
    (room.talks ||= {})[p.id] = { npc: npc.id, line: first.id, note: null };
    broadcast(room);
    return { ok: true };
  });

  on('talk:choose', {}, (room, p, { option }) => {
    if (room.table?.fight) return { error: 'No time to talk in a fight.' };
    const c = room.talks?.[p.id];
    const npc = c && room.tokens[c.npc];
    const line = canTalk(room, npc) && lineOf(npc, c.line);
    if (!line) { end(room, p.id); broadcast(room); return { error: 'The talk is over.' }; }
    const player = neighbor(room, p.id, npc);
    if (!player || !tokenVisible(room, npc, p)) { end(room, p.id); broadcast(room); return { error: 'You walked away.' }; }
    const o = line.options.find((x) => x.id === option);
    if (!o) return { error: 'Pick one of the answers.' };
    const duel = o.action === 'fight' && prepareDuel(room, player, npc);
    if (duel.error) return duel;
    const done = (npc.talkDone ||= {});
    if (o.once && done[o.id]?.includes(p.id)) {
      c.note = 'Already done.';
      broadcast(room);
      return { error: 'Already done.' };
    }
    const sheet = room.sheets[p.id];
    if (o.take && !has(sheet, o.take)) {
      c.note = 'You have no {item}.';
      c.noteArgs = { item: said(o.take) };
      broadcast(room);
      return { error: 'You have no {item}.', args: { item: said(o.take) } };
    }
    // take first, so a full bag still has room for what comes back; undo if the gift fails
    let taken = null;
    if (o.take) {
      if (o.take.res) for (const [k, n] of Object.entries(o.take.res)) sheet.res[k] -= n;
      else {
        const i = sheet.items.findIndex((x) => matches(x, o.take));
        [taken] = sheet.items.splice(i, 1);
      }
    }
    if (o.give) {
      const r = giveLoot(room, p.id, o.give.src, o.give.key);
      if (!r?.item) {
        if (o.take?.res) for (const [k, n] of Object.entries(o.take.res)) sheet.res[k] += n;
        else if (taken) sheet.items.push(taken);
        c.note = r?.error || 'Inventory is full.';
        broadcast(room);
        return { error: c.note };
      }
    }
    if (o.once) (done[o.id] ||= []).push(p.id);
    if (o.take && o.give) log(room, p, npc, '🗣 {name} traded {a} for {b} with {npc}.', { a: said(o.take), b: said(o.give) });
    else if (o.give) log(room, p, npc, '🗣 {npc} gave {b} to {name}.', { b: said(o.give) });
    else if (o.take) log(room, p, npc, '🗣 {name} gave {a} to {npc}.', { a: said(o.take) });
    if (duel) {
      addLog(room, { type: 'system', text: duel.start() });
      room.talks = {};
    } else if (o.action === 'vanish' || o.action === 'run') {
      depart(room, npc, o.action);
    }
    const next = !o.action && o.next && lineOf(npc, o.next);
    if (next) Object.assign(c, { line: next.id, note: null, noteArgs: null, reply: o.label, replyAt: Date.now() });
    else end(room, p.id);
    broadcast(room);
    return { ok: true, ended: !next };
  });

  on('talk:close', {}, (room, p) => {
    end(room, p.id);
    broadcast(room);
  });

  // GM: write (or clear) the dialogue of an NPC token
  on('talk:set', { gm: true }, (room, _p, { id, talk, reset }) => {
    const npc = room.tokens[id];
    if (!isNpc(npc)) return { error: 'Only NPC tokens talk.' };
    if (talk !== undefined) {
      npc.talk = talk ? sanitizeTalk(talk) : null;
      if (!npc.talk) delete npc.talk;
      // talks already open on this NPC start over with the new text
      for (const [pid, c] of Object.entries(room.talks || {})) if (c.npc === id) end(room, pid);
    }
    if (reset) delete npc.talkDone; // every one-time gift can be given again
    broadcast(room);
    return { ok: true };
  });

  // after any move: a player who walked away from the NPC stops talking to it
  function onMove(room) {
    for (const [pid, c] of Object.entries(room.talks || {})) {
      const npc = room.tokens[c.npc];
      if (!isNpc(npc) || !neighbor(room, pid, npc)) end(room, pid);
    }
  }

  return { onMove, end };
}

// What one seat sees: its own talk (with the replies it can pick), and which NPCs
// are busy talking. The GM sees every talk's current line, read only.
export function talkView(room, p, visible) {
  const talks = room.talks || {};
  const out = { mine: null, busy: [], all: [] };
  for (const [pid, c] of Object.entries(talks)) {
    const npc = room.tokens[c.npc];
    const line = canTalk(room, npc) && lineOf(npc, c.line);
    if (!line) continue;
    if (pid === p.id) {
      const done = npc.talkDone || {};
      out.mine = {
        npc: npc.id,
        name: npc.label,
        text: line.text,
        note: c.note || null,
        noteArgs: c.noteArgs || null,
        options: line.options.map((o) => ({
          id: o.id,
          label: o.label,
          give: o.give ? said(o.give) : null,
          take: o.take ? said(o.take) : null,
          used: !!(o.once && done[o.id]?.includes(p.id)),
          end: !o.next,
        })),
      };
    } else if (p.isGM) out.all.push({ npc: npc.id, player: room.players[pid]?.name || '?', text: line.text });
    else if (visible(npc)) out.busy.push(npc.id);
  }
  out.busy = [...new Set(out.busy)];
  return out;
}
