// Server side of items, loot, the workbench and artifacts.
import { relics } from './public/relics.js';
import { salvage } from './salvage.js';
import { teachable } from './mesa-core.js';
import { rollD666 } from './items.js';
import { randomInt } from 'node:crypto';
import { RECIPES, ARTIFACTS, SCRAP, RES, sanitizeItem, itemFrom, rollArtifact, rollScrap, SLOTS, slotFits } from './items.js';

const d6 = () => randomInt(1, 7);
const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.trunc(Number(v) || 0)));
const MAX_ITEMS = 60;
const UPGRADE_CAP = 2;

export function lootState(c) {
  c.loot ||= {};
  c.loot.off ||= [];
  c.loot.scrapOff ||= [];
  c.loot.count ||= 0;
  return c.loot;
}

// Does the Ark already know enough to understand this artifact without a roll?
export function arkUnderstands(c, item) {
  const [type, need] = item.dev || [];
  if (!type) return true;
  return (c.ark?.[type] || 0) >= need;
}

export function createItemHelpers({ uid, addLog, broadcast, ensureCampaign, emitTo }) {
  // Give a found thing to a player: artifact or scrap, by key, or rolled when key is empty.
  function giveLoot(room, pid, src, key, roll, variant) {
    const sheet = room.sheets[pid];
    const p = room.players[pid];
    if (!sheet || !p) return { error: 'No such player.' };
    const c = ensureCampaign(room).campaign;
    const loot = lootState(c);
    const official = src === 'scrap' && !key && room.table?.book && !room.table.customScrap;
    if (official) roll = rollD666(d6);
    if (!key && !official) {
      const r = src === 'artifact' ? rollArtifact(d6, loot.off) : rollScrap(d6, loot.scrapOff);
      if (!r) return { error: 'Every entry is switched off.' };
      ({ key, roll } = r);
    }
    const item = official ? salvage(roll, d6, uid()) : itemFrom(src, key, d6, uid());
    if (!item) return { error: 'Unknown item.' };
    if (variant === 'vorhan' && src === 'gear' && key === 'scraprifle')
      Object.assign(item,{pt:'Rifle de Vorhan (dois canos)',bonus:2,bonusMax:2});
    if (sheet.items.length >= MAX_ITEMS && !Object.keys(item.res).length) return { error: 'Inventory is full.' };
    if (src === 'artifact') {
      item.understood = arkUnderstands(c, item);
      item.known = item.understood ? [pid] : [];
      loot.count++;
    }
    const resGain = Object.keys(item.res).length ? item.res : null;
    if (resGain) for (const [k, v] of Object.entries(resGain)) sheet.res[k] = Math.min(999, (sheet.res[k] || 0) + v);
    else {
      if (sheet.items.length >= MAX_ITEMS) return { error: 'Inventory is full.' };
      sheet.items.push(item);
    }
    const hidden = room.table?.book && !item.understood;
    if (hidden) {
      const mystery = {
        id: item.id,
        kind: 'artifact',
        src: 'artifact',
        name: 'Unknown artifact',
        pt: 'Artefato misterioso',
        understood: false,
        teaser: item.teaser,
        teaserPt: item.teaserPt,
        weight: item.weight,
        doses: null,
        devBonus: {},
      };
      addLog(room, { type: 'loot', by: pid, name: p.name, color: p.color, src, item: mystery });
      emitTo(room, pid, 'loot:reveal', { item: mystery, src, res: null });
      broadcast(room);
      return { ok: true, item };
    }
    addLog(room, { type: 'loot', by: pid, name: p.name, color: p.color, src, roll: roll || null, item: { name: item.name, pt: item.pt, kind: item.kind, understood: item.understood, teaser: item.teaser, teaserPt: item.teaserPt } });
    emitTo(room, pid, 'loot:reveal', { item, src, roll: roll || null, res: resGain });
    broadcast(room);
    return { ok: true, item };
  }

  function findItem(room, pid, itemId) {
    const sheet = room.sheets[pid];
    const idx = sheet ? sheet.items.findIndex((i) => i.id === itemId) : -1;
    return idx < 0 ? {} : { sheet, idx, item: sheet.items[idx] };
  }
  const owns = (p, pid) => p.isGM || p.id === pid;

  // Called by the roll handler: checks and stores a workbench job on a roll.
  function prepareJob(room, p, job) {
    if (!job || typeof job !== 'object') return null;
    const sheet = room.sheets[p.id];
    if (!sheet) return { error: 'Only players with a sheet can do that.' };
    const gearhead = sheet.role === 'Gearhead';
    const mine = (id) => sheet.items.find((i) => i.id === id);
    if (job.type === 'craft') {
      if (!gearhead) return { error: 'Only the Gearhead can jury-rig.' };
      const r = RECIPES.find((x) => x.key === job.recipe);
      if (!r) return { error: 'Unknown recipe.' };
      const scrap = [...new Set(Array.isArray(job.scrap) ? job.scrap : [])].filter((id) => mine(id)?.kind === 'scrap');
      if (scrap.length < r.cost) return { error: 'Not enough scrap.' };
      return { job: { type: 'craft', recipe: r.key, scrap: scrap.slice(0, r.cost) } };
    }
    if (job.type === 'repair' || job.type === 'upgrade') {
      if (!gearhead) return { error: 'Only the Gearhead can jury-rig.' };
      const it = mine(job.itemId);
      if (!it) return { error: 'Item not found.' };
      if (job.type === 'repair' && it.bonus >= it.bonusMax && it.prot >= it.protMax) return { error: 'Nothing to repair.' };
      if (job.type === 'upgrade') {
        if (!['weapon', 'armor'].includes(it.kind) || it.src === 'artifact') return { error: 'Only scrap weapons and armor can be upgraded.' };
        if (it.upgrades >= UPGRADE_CAP) return { error: 'This one cannot get any better.' };
        const sc = sheet.items.find((i) => i.kind === 'scrap' && i.id !== it.id && (!job.scrap || i.id === job.scrap));
        if (!sc) return { error: 'Not enough scrap.' };
        return { job: { type: 'upgrade', itemId: it.id, scrap: [sc.id] } };
      }
      return { job: { type: 'repair', itemId: it.id } };
    }
    if (job.type === 'comprehend') {
      const it = mine(job.itemId);
      if (!it || it.understood) return { error: 'Nothing to figure out.' };
      return { job: { type: 'comprehend', itemId: it.id } };
    }
    return null;
  }

  // Resolve a finished workbench roll. Returns the result shown in the log.
  function finishJob(room, e) {
    const sheet = room.sheets[e.by];
    const job = e.job;
    if (!sheet) return { ok: false, text: 'The sheet is gone.' };
    const s = e.successes;
    const take = (ids) => { sheet.items = sheet.items.filter((i) => !ids.includes(i.id)); };
    const it = job.itemId ? sheet.items.find((i) => i.id === job.itemId) : null;
    if (job.type === 'craft') {
      const r = RECIPES.find((x) => x.key === job.recipe);
      const haveScrap = job.scrap.every((id) => sheet.items.some((i) => i.id === id));
      if (!r || !haveScrap) return { ok: false, text: 'The parts are gone.' };
      take(job.scrap);
      if (s < 1) return { ok: false, text: r.key === 'bomb' ? 'It blows up in your hands! The parts are lost.' : 'It falls apart. The parts are lost.' };
      const base = { ...r.item, key: r.key, src: 'craft', name: r.item.name || r.name, pt: r.item.pt || r.pt };
      let extra = s - 1;
      let oneUse = false;
      if (r.gadget) { oneUse = extra < 1; if (!oneUse) extra--; }
      const ups = Math.min(UPGRADE_CAP, Math.max(0, extra));
      const item = sanitizeItem({ ...base, oneUse, upgrades: ups, bonus: (base.bonus || 0) + (base.kind === 'armor' ? 0 : ups), prot: (base.prot || 0) + (base.kind === 'armor' ? ups : 0) }, uid());
      item.bonusMax = item.bonus; item.protMax = item.prot;
      sheet.items.push(item);
      return { ok: true, text: oneUse ? 'Built {item}. It will hold for one use.' : ups ? 'Built {item}, and it came out great (+{n}).' : 'Built {item}. It will last.', args: { item: item.name, n: ups }, tr: ['item'] };
    }
    if (!it) return { ok: false, text: 'Item not found.' };
    if (job.type === 'repair') {
      if (s >= 1) { it.bonus = it.bonusMax; it.prot = it.protMax; return { ok: true, text: '{item} is fixed.', args: { item: it.name }, tr: ['item'] }; }
      if (it.bonus === 0 && it.bonusMax > 0) { take([it.id]); return { ok: false, text: '{item} is beyond saving. It is gone.', args: { item: it.name }, tr: ['item'] }; }
      it.bonusMax = it.bonus; it.protMax = it.prot;
      return { ok: false, text: '{item} stays as it is, for good.', args: { item: it.name }, tr: ['item'] };
    }
    if (job.type === 'upgrade') {
      const haveScrap = job.scrap.every((id) => sheet.items.some((i) => i.id === id));
      if (!haveScrap) return { ok: false, text: 'The parts are gone.' };
      take(job.scrap);
      if (s < 1) return { ok: false, text: 'The upgrade fails. The scrap is wasted.' };
      it.upgrades++;
      if (it.kind === 'armor') { it.protMax++; it.prot = it.protMax; } else { it.bonusMax++; it.bonus = it.bonusMax; }
      return { ok: true, text: '{item} got better (+1).', args: { item: it.name }, tr: ['item'] };
    }
    if (job.type === 'comprehend') {
      if (s >= 1) { it.understood = true; return { ok: true, text: 'You figured out {item}!', args: { item: it.name }, tr: ['item'] }; }
      return { ok: false, text: 'It is still a mystery.' };
    }
    return { ok: false, text: 'Nothing happens.' };
  }

  function register(on) {
    on('loot:roll', { gm: true }, (room, _p, { src }) => {
      const loot = lootState(ensureCampaign(room).campaign);
      const r = src === 'scrap' ? rollScrap(d6, loot.scrapOff) : rollArtifact(d6, loot.off);
      return r ? { ok: true, src: src === 'scrap' ? 'scrap' : 'artifact', ...r } : { error: 'Every entry is switched off.' };
    });
    on('loot:give', { gm: true }, (room, _p, { src, key, to, roll }) =>
      giveLoot(room, to, src === 'scrap' ? 'scrap' : 'artifact', typeof key === 'string' ? key : '', int(roll, 0, 666) || null));
    on('loot:res', { gm: true }, (room, _p, { to, res }) => {
      const sheet = room.sheets[to];
      if (!sheet) return { error: 'No such player.' };
      for (const k of RES) if (res?.[k]) sheet.res[k] = int((sheet.res[k] || 0) + int(res[k], -99, 99), 0, 999);
      broadcast(room);
    });
    on('loot:settings', { gm: true }, (room, _p, { off, scrapOff, resetCount }) => {
      const loot = lootState(ensureCampaign(room).campaign);
      if (Array.isArray(off)) loot.off = off.filter((k) => ARTIFACTS.some((a) => a.key === k));
      if (Array.isArray(scrapOff)) loot.scrapOff = scrapOff.filter((k) => SCRAP.some((a) => a.key === k));
      if (resetCount) loot.count = 0;
      broadcast(room);
    });

    on('item:add', {}, (room, p, { playerId, src, key, item }) => {
      if (!owns(p, playerId) || !room.sheets[playerId]) return { error: 'Not your sheet.' };
      const sheet = room.sheets[playerId];
      if (sheet.items.length >= MAX_ITEMS) return { error: 'Inventory is full.' };
      const relic = p.isGM && src === 'relic' && relics.find(x => x.key === key);
      const made = relic ? sanitizeItem({ ...relic, upgrades: relic.tier }, uid())
        : src && key ? itemFrom(src, key, d6, uid()) : sanitizeItem({ ...item, src: 'custom' }, uid());
      if (!made) return { error: 'Unknown item.' };
      if (made.src === 'artifact' && !p.isGM) return { error: 'Only the GM hands out artifacts.' };
      if (made.src === 'artifact') made.understood = arkUnderstands(ensureCampaign(room).campaign, made);
      sheet.items.push(made);
      broadcast(room);
    });
    on('item:update', {}, (room, p, { playerId, itemId, patch }) => {
      if (!owns(p, playerId)) return { error: 'Not your sheet.' };
      const { sheet, idx, item } = findItem(room, playerId, itemId);
      if (!item) return { error: 'Item not found.' };
      const { id, understood, dev, devBonus, src, ...rest } = patch || {};
      const next = { ...item, ...rest };
      if (p.isGM && understood !== undefined) next.understood = !!understood;
      sheet.items[idx] = { ...item, ...sanitizeItem(next, item.id) };
      if (p.isGM && understood !== undefined) sheet.items[idx].known = understood ? [playerId] : [];
      broadcast(room);
    });
    on('item:drop', {}, (room, p, { playerId, itemId }) => {
      if (!owns(p, playerId)) return { error: 'Not your sheet.' };
      const { sheet, idx } = findItem(room, playerId, itemId);
      if (idx === undefined) return { error: 'Item not found.' };
      sheet.items.splice(idx, 1);
      broadcast(room);
    });
    on('item:equip', {}, (room, p, { playerId, itemId, slot }) => {
      if (!owns(p, playerId)) return { error: 'Not your sheet.' };
      const { sheet, item } = findItem(room, playerId, itemId);
      if (!item) return { error: 'Item not found.' };
      slot = SLOTS.includes(slot) ? slot : '';
      if (room.table?.book && slot && (!item.understood || item.spent)) return { error: 'Item indisponível.' };
      if (!slotFits(item, slot)) return { error: 'That does not go there.' };
      if (slot) for (const i of sheet.items) if (i.slot === slot) i.slot = '';
      item.slot = slot;
      broadcast(room);
    });
    on('item:give', {}, (room, p, { playerId, itemId, to }) => {
      if (!owns(p, playerId)) return { error: 'Not your sheet.' };
      const target = room.sheets[to];
      const { sheet, idx, item } = findItem(room, playerId, itemId);
      if (!item || !target || to === playerId) return { error: 'Item not found.' };
      if (target.items.length >= MAX_ITEMS) return { error: 'Inventory is full.' };
      sheet.items.splice(idx, 1);
      item.slot = '';
      if (room.table?.book) teachable(item, to, room.campaign.ark);
      target.items.push(item);
      addLog(room, {
        type: 'system',
        text: '{from} gave {item} to {to}.',
        args: {
          from: sheet.name || room.players[playerId]?.name,
          item: item.understood ? item.name : 'Unknown artifact',
          to: target.name || room.players[to]?.name,
        },
        tr: ['item'],
      });
      broadcast(room);
    });
    on('item:use', {}, (room, p, { playerId, itemId }) => {
      if (!owns(p, playerId)) return { error: 'Not your sheet.' };
      const { sheet, idx, item } = findItem(room, playerId, itemId);
      if (!item) return { error: 'Item not found.' };
      if (!item.understood) return { error: 'Nobody knows how to use that yet.' };
      if (item.doses !== null && item.doses <= 0) return { error: 'It is empty.' };
      const h = item.heal;
      if (h === 'all') for (const k of Object.keys(sheet.dmg)) sheet.dmg[k] = 0;
      else if (h === 'str3') sheet.dmg.str = Math.max(0, sheet.dmg.str - 3);
      else if (h) sheet.dmg[h] = 0;
      if (item.doses !== null) item.doses--;
      const gone = (item.doses !== null && item.doses <= 0) || item.oneUse;
      if (gone) sheet.items.splice(idx, 1);
      addLog(room, { type: 'system', text: gone ? '{name} used up {item}.' : '{name} used {item}.', args: { name: sheet.name || p.name, item: item.name }, tr: ['item'] });
      broadcast(room);
    });
    on('item:donate', {}, (room, p, { playerId, itemId }) => {
      if (!owns(p, playerId)) return { error: 'Not your sheet.' };
      const { sheet, idx, item } = findItem(room, playerId, itemId);
      if (!item || item.src !== 'artifact') return { error: 'Only artifacts can go to the Ark.' };
      const c = ensureCampaign(room).campaign;
      const gains = {};
      if (!room.table?.book || !(item.bonusMax && item.bonus === 0))
        for (const [k, v] of Object.entries(item.devBonus)) {
          gains[k] = v === 'D6' ? d6() : 1;
          c.ark[k] = Math.min(99, (c.ark[k] || 0) + gains[k]);
        }
      sheet.items.splice(idx, 1);
      addLog(room, { type: 'donate', by: playerId, name: sheet.name || p.name, color: room.players[playerId]?.color, item: { name: item.name, pt: item.pt }, gains });
      broadcast(room);
    });
    on('res:set', {}, (room, p, { playerId, res }) => {
      if (!owns(p, playerId) || !room.sheets[playerId]) return { error: 'Not your sheet.' };
      for (const k of RES) if (res?.[k] !== undefined) room.sheets[playerId].res[k] = int(res[k], 0, 999);
      broadcast(room);
    });
    on('armor:roll', {}, (room, p, { playerId, itemId, secret }) => {
      if (!owns(p, playerId)) return { error: 'Not your sheet.' };
      const { item } = findItem(room, playerId, itemId);
      if (!item || !item.prot) return { error: 'No protection to roll.' };
      const vals = Array.from({ length: item.prot }, d6);
      const sixes = vals.filter((v) => v === 6).length, ones = vals.filter((v) => v === 1).length;
      item.prot = Math.max(0, item.prot - ones);
      const owner = room.players[playerId];
      addLog(room, { type: 'armor', by: playerId, name: room.sheets[playerId].name || owner?.name, color: owner?.color, item: item.name, vals, sixes, ones, secret: !!secret });
      broadcast(room);
    });
  }

  return { giveLoot, prepareJob, finishJob, register };
}
