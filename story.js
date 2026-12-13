import { chapters, endings } from './campaign-content.js';
import { blankSheet } from './sheet.js';
import { itemRef, sanitizeTalk } from './talk.js';
import { activeSector, currentLevel, sectorMove, tokenOnMap } from './sectors.js';
import { beasts } from './public/livro.js';

export function storyView(room, gm) {
  const progress = room.story;
  if (!progress) return null;
  const { index, done, ending } = progress;
  const { title, map, brief, tasks, npc, enemy, items, gm: secret, clue, fallback } = chapters[index];
  const view = { index, total: chapters.length, title, map, brief, tasks, done, ending: endings[ending] };
  if (gm && !view.ending) {
    const actor = (person, role) => {
      const token = room.tokens[progress[role]];
      return { label: person.label, icon: person.icon, placed: !!token && tokenOnMap(room, token) };
    };
    Object.assign(view, {
      secret, clue, fallback, npc: actor(npc, 'npc'), enemy: enemy && actor(enemy, 'enemy'),
      items: items.map((ref, i) => ({ name: itemRef(ref).pt, to: progress.given[i] })),
      endings: index === chapters.length - 1 ? endings : [],
    });
  }
  return view;
}

function position(room) {
  const local = Object.values(room.tokens).filter(t => tokenOnMap(room, t));
  const sector = activeSector(room);
  const anchor = local.find(t => t.owner) || sector?.start ||
    { x: Math.floor(room.map.cols / 2), y: Math.floor(room.map.rows / 2) };
  for (let radius = 1; radius <= 5; radius++) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const x = anchor.x + dx, y = anchor.y + dy;
        if (x < 0 || y < 0 || x >= room.map.cols || y >= room.map.rows) continue;
        if (local.some(t => x >= t.x && x < t.x + t.size && y >= t.y && y < t.y + t.size)) continue;
        if (sector && sectorMove(sector, { x: anchor.x, y: anchor.y, size: 1 }, x, y, false).error) continue;
        return { x, y };
      }
    }
  }
}

function place(room, role, uid) {
  const progress = room.story;
  const person = chapters[progress.index][role];
  const existing = room.tokens[progress[role]];
  if (!person || (existing && tokenOnMap(room, existing))) return { error: 'Confira as peças da cena.' };
  if (!existing && Object.keys(room.tokens).length >= 120) return { error: 'Limite de peças atingido.' };
  const cell = position(room);
  if (!cell) return { error: 'Mova o grupo para uma área livre.' };
  const token = existing || {
    id: uid(), label: person.label, icon: person.icon, size: 1, hidden: false, owner: null,
    color: role === 'enemy' ? '#b54b33' : '#36897c',
  };
  if (!existing && role === 'enemy') {
    const [, str, agi, wit, emp, fight] = beasts[person.icon];
    const sheet = blankSheet(person.label);
    sheet.attrs = { str, agi, wit, emp };
    sheet.skills.fight = fight;
    room.table.npc[token.id] = sheet;
  }
  if (!existing && person.talk) token.talk = sanitizeTalk(person.talk);
  Object.assign(token, cell, { sector: room.map.sectorId || null, level: currentLevel(room) });
  room.tokens[token.id] = token;
  progress[role] = token.id;
  if (role === 'npc') progress.witnesses[person.icon] = token.id;
}

export function registerStory(on, { uid, broadcast, giveLoot, addLog }) {
  function begin(room, index) {
    const chapter = chapters[index];
    // A returning witness keeps a single miniature, even after changing sectors.
    const witnesses = room.story?.witnesses || {};
    const previous = room.tokens[witnesses[chapter.npc.icon]];
    if (previous) {
      for (const [pid, talk] of Object.entries(room.talks || {})) {
        if (talk.npc === previous.id) delete room.talks[pid];
      }
      delete room.tokens[previous.id];
    }
    room.story = { index, witnesses, done: chapter.tasks.map(() => false), given: [] };
    addLog(room, { type: 'system', text: 'Vozes da Arca · ' + chapter.title });
  }
  on('story:act', { gm: true }, (room, p, { op, index, slot, to, done }) => {
    const m = room.table;
    if (!m.book || m.fight || Object.keys(m.jobs).length) return { error: 'Use o modo Livro e conclua testes e conflitos.' };
    const progress = room.story;
    const invalid = { error: 'Confira o capítulo e os objetivos da campanha.' };
    if (!progress) {
      if (op !== 'start') return invalid;
      begin(room, 0);
    } else {
      if (progress.index !== index || progress.ending !== undefined) return invalid;
      const chapter = chapters[index];
      if (op === 'task' && Number.isInteger(slot) && chapter.tasks[slot] && typeof done === 'boolean') {
        progress.done[slot] = done;
      } else if (op === 'npc' || op === 'enemy') {
        const failure = place(room, op, uid);
        if (failure) return failure;
      } else if (op === 'reward' && Number.isInteger(slot) && chapter.items[slot]) {
        if (progress.given[slot] || !Object.hasOwn(room.sheets, to)) return invalid;
        const { src, key } = itemRef(chapter.items[slot]);
        const result = giveLoot(room, to, src, key);
        if (result.error) return result;
        progress.given[slot] = to;
      } else if (op === 'advance' && progress.done.every(Boolean) && chapters[index + 1]) {
        begin(room, index + 1);
      } else if (op === 'finish' && progress.done.every(Boolean) && index === chapters.length - 1 &&
                 Number.isInteger(slot) && endings[slot]) {
        progress.ending = slot;
        addLog(room, { type: 'system', text: 'Vozes da Arca · ' + endings[slot].title });
      } else return invalid;
    }
    broadcast(room);
  });
}
