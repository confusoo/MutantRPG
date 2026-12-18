import { activeSector, tokenOnMap, sectorHooks } from './sectors.js';
import { VEHICLES } from './public/vehicles-data.js';

// Map coordinates are in cells. Keep arrivals one step inland so arriving
// never starts another trip. The Ark's west gate is beside Muralhas.
export function exitOf(s) {
  if (!s?.start || s.journey) return null;
  if (s.env === 'arca') return { x:0, y:45, w:1, h:3, south:false };
  const south = s.start.y >= s.rows-2;
  return south
    ? { x:s.start.x-2, y:s.rows-1, w:5, h:1, south }
    : { x:0, y:s.start.y-2, w:1, h:5, south };
}

const arrivals = new WeakMap();
sectorHooks.afterSwitch.push(room => arrivals.delete(room));
const overlaps = (gate,t) => t.x < gate.x+gate.w && t.y < gate.y+gate.h &&
  t.x+(t.size || 1)>gate.x && t.y+(t.size || 1)>gate.y;
const running = t => !t.veh || !VEHICLES[t.veh.kind]?.motor || t.veh.engine;

// Called only after accepted movement. Boarding a parked vehicle at the
// boundary does not count as driving it out.
export function crossing(room,t,previous) {
  const gate = exitOf(activeSector(room));
  if (!gate || !(t.owner || t.veh)) return;
  let records = arrivals.get(room);
  if (!records) arrivals.set(room,records=new Map());
  if (!overlaps(gate,t) || !tokenOnMap(room,t,0) || !running(t)) {
    records.delete(t.id);
    return;
  }
  if (overlaps(gate,previous)) return;
  if (t.veh && !t.veh.driver) return;
  records.set(t.id,{ driver:t.veh?.driver, riders:[...(t.veh?.riders || [])] });
}

export function departure(room,p) {
  const gate = exitOf(activeSector(room));
  if (!gate) return null;
  const waiting = [];
  let ready = false;
  for (const pc of Object.values(room.tokens)) {
    if (!pc.owner || pc.veh || !room.sheets[pc.owner]) continue;
    const t = pc.ride ? room.tokens[pc.ride] : pc;
    const record = t && arrivals.get(room)?.get(t.id);
    if (!record || !tokenOnMap(room,t,0) || !overlaps(gate,t) || !running(t) ||
        (pc.ride && (record.driver!==t.veh?.driver || !record.riders.includes(pc.id)))) {
      waiting.push(pc.label || 'Viajante');
    } else if (pc.owner===p.id) ready=true;
  }
  return {gate,ready,waiting};
}
