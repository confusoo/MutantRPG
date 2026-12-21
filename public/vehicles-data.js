// Vehicles on the map: the numbers from the rulebook's artifact cards and the
// Ark's Steam Car project (Gear Bonus, Armor, Resilience, passengers, fuel).
// Shared by the server (rules) and the browser (art, dock, forecasts).
// The text here is our own wording, written for this table.
import { canTraverse, isCovil } from './saurian-height.js';
import { gap } from './tactics.js';

// seats: who fits inside (the driver too). res: Resilience. armor: Armor.
// fuel: doses spent per sector crossed (0 = muscles or the wind).
// size: squares it covers on the map. water: moves only on water.
// step: ms per square when walked with keys/joystick (default VEH_STEP_MS);
// boats are slow, oars slowest.
export const VEHICLES = {
  car: { pt: 'Automóvel', bonus: 3, armor: 3, res: 1, seats: 4, fuel: 1, size: 2, motor: true, tank: 6,
    note: 'Carcaça da Velha Era que voltou a rodar. Leva quatro.' },
  steamcar: { pt: 'Carro a vapor', bonus: 1, armor: 3, res: 3, seats: 10, fuel: 1, size: 2, motor: true, tank: 8,
    note: 'Caldeira, chaminé e muito barulho. Leva uns dez.' },
  moped: { pt: 'Mobilete', bonus: 2, armor: 0, res: 1, seats: 2, fuel: 0.5, size: 1, motor: true, tank: 4,
    note: 'Duas rodas e um motorzinho. Leva dois.' },
  bicycle: { pt: 'Bicicleta', bonus: 2, armor: 0, res: 1, seats: 1, fuel: 0, size: 1, motor: false,
    note: 'Pedal e pneu cravado. Leva um.' },
  motorboat: { pt: 'Lancha', bonus: 3, armor: 0, res: 2, seats: 5, fuel: 1, size: 2, motor: true, water: true, tank: 6, step: 200,
    note: 'Bote de plástico com motor de popa. Leva cinco.' },
  canoe: { pt: 'Canoa', bonus: 2, armor: 0, res: 1, seats: 4, fuel: 0, size: 1, motor: false, water: true, step: 320,
    note: 'Remo e paciência. Leva quatro.' },
  raft: { pt: 'Jangada de sucata', bonus: 1, armor: 0, res: 1, seats: 5, fuel: 0, size: 2, motor: false, water: true, step: 360,
    note: 'Tambores e tábuas amarrados. Leva cinco.' },
};
// the inventory items that can be parked on the map (items.js keys)
export const PARKABLE = Object.keys(VEHICLES);
export const isVehicleItem = (i) => i?.kind === 'vehicle' && Object.hasOwn(VEHICLES, i.key);

// tiles a boat floats on (shallow and deep water)
export const WATER = new Set(['~', 'w']);
// Can a boat of this size sit at (x, y)? Every square under it must be water.
export function floats(tiles, cols, rows, x, y, size = 1) {
  for (let dy = 0; dy < size; dy++)
    for (let dx = 0; dx < size; dx++) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= cols || Y >= rows || !WATER.has(tiles[Y * cols + X])) return false;
    }
  return true;
}
// squares a boat can reach in `max` steps over water (8 directions)
export function sail(tiles, cols, rows, from, max) {
  const size = from.size || 1, out = new Map([[`${from.x},${from.y}`, 0]]);
  let front = [[from.x, from.y]];
  for (let step = 1; step <= max && front.length; step++) {
    const next = [];
    for (const [x, y] of front)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const k = `${x + dx},${y + dy}`;
          if ((!dx && !dy) || out.has(k) || !floats(tiles, cols, rows, x + dx, y + dy, size)) continue;
          out.set(k, step);
          next.push([x + dx, y + dy]);
        }
    front = next;
  }
  return out;
}

// Board or dismount at a touching edge of the vehicle. A car parked by
// the base of a cliff cannot ferry someone straight to the ledge above.
export function besideVehicle(sector, t, v) {
  const distance = gap(t, v);
  if (!isCovil(sector) || distance !== 1) return distance <= 1;
  for (let x = t.x; x < t.x + t.size; x++)
    for (let y = t.y; y < t.y + t.size; y++) {
      const vx = Math.max(v.x, Math.min(v.x + v.size - 1, x));
      const vy = Math.max(v.y, Math.min(v.y + v.size - 1, y));
      if (Math.max(Math.abs(x - vx), Math.abs(y - vy)) === 1 && canTraverse(sector, x, y, vx, vy)) return true;
    }
  return false;
}

// the token a player is riding in, and whether they hold the wheel
export const rideOf = (tokens, tok) => (tok?.ride && tokens.find((v) => v.id === tok.ride && v.veh)) || null;
export const drives = (v, tok) => !!v?.veh && v.veh.driver === tok?.id;
// can it move right now? A motor needs to be running; legs and oars always work
export const canGo = (v) => !!v?.veh && v.veh.bonus > 0 && (!VEHICLES[v.veh.kind]?.motor || v.veh.engine);

// how bad it looks: 0 fine, 1 dented, 2 smoking, 3 broken down
export function wear(v) {
  const s = v.veh;
  if (!s) return 0;
  if (s.bonus <= 0) return 3;
  if (s.bonus < (s.bonusMax || s.bonus)) return s.bonus <= Math.ceil((s.bonusMax || 1) / 2) ? 2 : 1;
  return s.hits ? 1 : 0;
}

// Headlights: a running motor (not the steam car, which has none) throws a
// cone of light ahead. With dynamic sight on, riders see along that cone,
// further than their own light radius. Our table rule, not the book's.
const AHEAD = { right: 0, left: Math.PI, down: Math.PI / 2, up: -Math.PI / 2 };
export const BEAM_HALF = 0.42; // half the cone's width, in radians (about 24°)
export function beam(v, radius = 5) {
  const s = v?.veh;
  if (!s || !VEHICLES[s.kind]?.motor || !s.engine || s.lights === false || !(s.bonus > 0) || s.kind === 'steamcar') return null;
  return { ang: AHEAD[v.dir] ?? 0, half: BEAM_HALF, len: radius + 6 };
}
// A flashlight in hand (equipped in any slot, not used up): a narrower cone
// ahead of the mutant, in the way they face. Our table rule, not the book's.
export const HAND_HALF = 0.5; // about 29°
export const holdsLight = (sheet) => !!sheet?.items?.some((i) => i.key === 'flashlight' && i.slot && !i.spent);
export function handBeam(tok, sheet, radius = 5) {
  if (!tok || tok.veh || tok.ride || tok.handler || !holdsLight(sheet)) return null;
  return { ang: AHEAD[tok.dir] ?? Math.PI / 2, half: HAND_HALF, len: radius + 5 };
}
// the cells the beam lights; see(x0, y0, x1, y1) says whether nothing opaque is between
export function beamCells(v, radius, cols, rows, see, b = beam(v, radius)) {
  if (!b) return [];
  const size = v.size || 1;
  const cx = v.x + (size - 1) / 2, cy = v.y + (size - 1) / 2;
  const ox = Math.round(cx), oy = Math.round(cy);
  const out = [];
  for (let y = Math.floor(cy - b.len); y <= Math.ceil(cy + b.len); y++)
    for (let x = Math.floor(cx - b.len); x <= Math.ceil(cx + b.len); x++) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d < 0.5 || d > b.len + 0.3) continue;
      let off = Math.abs(Math.atan2(y - cy, x - cx) - b.ang);
      if (off > Math.PI) off = 2 * Math.PI - off;
      // half a cell of slack so the cone's edge isn't a thin stair
      if (off > b.half + Math.atan2(0.5, d)) continue;
      if (see(ox, oy, x, y)) out.push(x + ',' + y);
    }
  return out;
}
