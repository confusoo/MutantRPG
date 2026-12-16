// The Saurians' pixel art (Compêndio da Zona I · Covil dos Sáurios).
// Owned by the Saurian art work: this file only exports painters, and
// public/compendium-art.js registers them with the monster art (addArt).
// Each painter gets a Painter from monster-art.js: 32 art pixels per square.
// Until the real art lands, compendium-art.js paints simple stand-ins for
// any id missing here.
//
// ids the arc uses (token icon = art id):
//   saurian     Guerreiro sáurio (1×1): spear, fish-bone armour, tail
//   saurshaman  Olho-do-Periscópio, the shaman (1×1): staff with a lens
//   saurmother  Mãe-Ninhada, guardian of the eggs (1×1, bigger build)
//   saurkid     Kesh, the young interpreter (1×1, drawn small)
//   saurchief   Grão-Escama Tssarak, the chief (boss, 3×3)
export const SAURIAN_ART = {};
export const SAURIAN_SIZE = {}; // e.g. { saurchief: 3 }
export const SAURIAN_BOSSES = []; // e.g. ['saurchief']
