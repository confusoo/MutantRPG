// Fixed 4x4 atlas. Keep the final two slots for first aid and grenades.
const commands = 'move target shoot fight ready aim cover guard mutate stand focus more cancel next heal grenade'.split(' ');
export function combatIcon(key) {
  const index = commands.indexOf(key);
  if (index < 0) return '';
  const column = index % 4, row = Math.floor(index / 4);
  return `<i class="order-print" aria-hidden="true" style="background-position:${column*100/3}% ${row*100/3}%"></i>`;
}

// Share the painted equipment plates with the inventory. Relics use their
// base silhouette with a distinct tint and one illuminated notch per tier.
const plates = new Set(('chain scrapknife machete scrapspear scrapaxe club knuckles spikedbat bat bow ' +
  'derringer sling flamer scrappistol scraprifle scrapcannon bomb crossbow shotgun assault grenade ' +
  'pistol revolver huntingrifle flaregun katana chainsaw').split(' '));
export function weaponArt(key) {
  const relic = /^(echo|rift)([123])$/.exec(key);
  const base = relic ? (relic[1] === 'echo' ? 'scrappistol' : 'scrapknife') : key;
  if (!plates.has(base)) return '';
  const grade = relic ? '<i></i>'.repeat(Number(relic[2])) : '';
  return `<span aria-hidden="true" class="weapon-print ${relic?.[1] || ''}"><img src="/item-art/${base}.webp" alt="" draggable="false">${grade}</span>`;
}
