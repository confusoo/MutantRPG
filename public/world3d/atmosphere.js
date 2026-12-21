import { heightAtCell } from '../saurian-height.js';
import { seed } from './models.js';

// Key colour, sky, reflected ground, key strength and hemisphere strength.
const day = [0xffddaa, 0xc3deec, 0x857467, 2.32, 1.47];
const moon = [0xa7c7ff, 0x889efc, 0x655776, 0.38, 0.72];
const cellar = [0xffc991, 0xbce0f9, 0x856563, 1.12, 1.48];
const marsh = [0xffe6bc, 0xc0ebe4, 0x819d86, 1.82, 1.71];
const canopy = [0xffe7ac, 0xd3ead3, 0x829769, 1.76, 1.67];
const dust = [0xffd69a, 0xffedd7, 0xc4916e, 2.17, 1.61];
const ash = [0xffe5cc, 0xcad9ed, 0x99827e, 1.82, 1.74];

export function lightPalette(env, level, night) {
  if (env === 'cz_saurios') {
    if (level < 0) return [0xe9c69e,0x9ec4d3,0x766973,night ? .74 : 1.29,night ? 1.12 : 1.44];
    if (!night) return [0xe8c798,0xbcdbdd,0x708382,2.06,1.25];
  }
  if (night) return moon;
  if (level < 0) return cellar;
  if (env === 'arca' || env === 'esp_estacao') return [0xd3e4ee, 0xaccfee, 0x60888b, 2.48, 1.03];
  if (/^(pantano|esp_delta|cz_saurios)$/.test(env)) return marsh;
  if (/^(mata_densa|matagal|cz_semente|ruinas_encobertas)$/.test(env)) return canopy;
  if (/^(cratera|deserto|esp_helldrivers)$/.test(env)) return dust;
  if (/^(ruinas_|fabricas|mata_morta)/.test(env)) return ash;
  return day;
}

// Deterministic phase offsets keep each emitter stable when the camera turns.
export function emit(sector, level, cols, batch, visible, seconds, low) {
  for (const a of sector?.anim || []) {
    if ((a.level || 0) !== level) continue;
    const k = a.kind,
      plume = k === 'smoke' || k === 'steam',
      rain = k === 'drip' || k === 'sprinkler';
    if (!plume && !rain && !['lights', 'glitter', 'pollen', 'waves', 'beacon'].includes(k)) continue;
    const count = k === 'beacon' ? 1 : plume ? 6 : Math.min(low ? 28 : 96, Math.ceil((a.w * a.h) / 7));
    for (let i = 0; i < count; i++) {
      const r = seed(i, a.x, 23);
      const t = (seconds * (rain ? 1.15 : plume ? 0.35 : 0.23) + i / count + r * 0.14) % 1;
      const x = a.x + (plume || k === 'beacon' ? 0.5 : r * a.w);
      const z = a.y + (plume || k === 'beacon' ? 0.5 : seed(i, a.y, 12) * a.h);
      if (!visible(x, z)) continue;
      const pulse = Math.sin(t * Math.PI);
      batch.at(x, heightAtCell(sector,x,z), z);
      if (plume) {
        const d = 0.035 + pulse * 0.21;
        batch.put(
          'stone',
          k === 'smoke' ? 0x756960 : 0xc2dddb,
          t * t * 0.65,
          1.48 + t * 2.7,
          0.13 * Math.sin(t * 7),
          d,
          d * 1.3,
          d,
          0,
          t * 6,
        );
      } else if (rain) {
        batch.put('glow', 0x9ed4dc, 0, 0.095 + (1 - t) * 1.47, 0, 0.018, 0.146, 0.018, 0, 0, 0.14);
      } else if (k === 'waves') {
        if (!'w~'.includes(sector.tiles[Math.floor(z) * cols + Math.floor(x)])) continue;
        batch.put('glow', 0x95c6c3, 0, 0.027, t * 0.23, 0.53 * pulse, 0.012, 0.045);
      } else if (k === 'beacon') {
        batch.put(
          'glow',
          0xfff0a2,
          0.4 * Math.sin(t * 6.283),
          3.68,
          0.4 * Math.cos(t * 6.283),
          0.18,
          0.29,
          0.18,
        );
      } else {
        const d = (k === 'lights' ? 0.117 : 0.059) * pulse;
        batch.put(
          'glow',
          k === 'glitter' ? 0xc5efff : 0xffdf87,
          0,
          k === 'lights' ? 1.31 : 0.25 + pulse * 1.2,
          0,
          d,
          d,
          d,
        );
      }
    }
  }
}
