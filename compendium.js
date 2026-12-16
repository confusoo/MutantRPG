// The people of the Compêndio da Zona I places. When the GM opens one of them
// from the atlas, everyone listed in its map (maps/cz_*.json, built by
// scripts/build-compendium.mjs) is put on the map: with a sheet, a dialogue the
// players can tap, and, for those who can fight, the enemy numbers of their
// preset (public/compendium-data.js). The GM can edit or hide any of them
// afterwards like any other NPC.
import { FOES } from './public/scene-data.js';
import { foeSheet } from './scene.js';
import { blankSheet } from './sheet.js';

export function placePeople(room, s, uid) {
  for (const n of s.npcs || []) {
    const id = uid();
    const preset = n.foe && FOES[n.foe];
    const size = preset?.size || 1;
    room.tokens[id] = {
      id, x: n.x, y: n.y, label: n.label, icon: n.icon, size, level: n.level || 0, sector: s.id,
      owner: null, hidden: !!n.hidden, color: preset ? '#d15c42' : '#54c5bb', resident: true, arc: n.key,
      ...(preset ? { foe: n.foe } : {}), ...(preset?.scale < 1 ? { scale: preset.scale } : {}),
      ...(n.talk ? { talk: structuredClone(n.talk) } : {}),
    };
    if (room.table?.npc) {
      const sheet = preset ? foeSheet(preset, n.label) : blankSheet(n.label);
      if (preset) sheet.foe = n.foe;
      room.table.npc[id] = sheet;
    }
  }
}

// The GM's guide to a Compêndio place (compendium-lore.js): only the GM asks.
import { ARC_LORE } from './compendium-lore.js';
export function registerArc(on) {
  on('arc:lore', { gm: true }, (_room, _p, { env } = {}) => {
    const lore = ARC_LORE[String(env || '')];
    return lore ? { ok: true, lore } : { error: 'Sem roteiro para este local.' };
  });
}
