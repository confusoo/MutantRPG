// Vehicles on the map: the numbers from the rulebook's artifact cards and the
// Ark's Steam Car project (Gear Bonus, Armor, Resilience, passengers, fuel).
// Shared by the server (rules) and the browser (art, dock, forecasts).
// The text here is our own wording, written for this table.

// seats: who fits inside (the driver too). res: Resilience. armor: Armor.
// fuel: doses spent per sector crossed (0 = muscles or the wind).
// size: squares it covers on the map. water: moves only on water.
export const VEHICLES = {
  car: { pt: 'Automóvel', bonus: 3, armor: 3, res: 1, seats: 5, fuel: 1, size: 2, motor: true, tank: 6,
    note: 'Carcaça da Velha Era que voltou a rodar. Leva cinco.' },
  steamcar: { pt: 'Carro a vapor', bonus: 1, armor: 3, res: 3, seats: 10, fuel: 1, size: 2, motor: true, tank: 8,
    note: 'Caldeira, chaminé e muito barulho. Leva uns dez.' },
  moped: { pt: 'Mobilete', bonus: 2, armor: 0, res: 1, seats: 2, fuel: 0.5, size: 1, motor: true, tank: 4,
    note: 'Duas rodas e um motorzinho. Leva dois.' },
  bicycle: { pt: 'Bicicleta', bonus: 2, armor: 0, res: 1, seats: 1, fuel: 0, size: 1, motor: false,
    note: 'Pedal e pneu cravado. Leva um.' },
  motorboat: { pt: 'Lancha', bonus: 3, armor: 0, res: 2, seats: 5, fuel: 1, size: 2, motor: true, water: true, tank: 6,
    note: 'Bote de plástico com motor de popa. Leva cinco.' },
  canoe: { pt: 'Canoa', bonus: 2, armor: 0, res: 1, seats: 4, fuel: 0, size: 1, motor: false, water: true,
    note: 'Remo e paciência. Leva quatro.' },
  raft: { pt: 'Jangada de sucata', bonus: 1, armor: 0, res: 1, seats: 5, fuel: 0, size: 2, motor: false, water: true,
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
