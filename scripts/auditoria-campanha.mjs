// Read-only review. All mutations affect disposable in-memory rooms.
import { PLACES, arrive, ensureTrail, zoneView, registerTrail, cellOf } from '../trail.js';
import { LORE, loreFor } from '../zone-lore.js';
import { quote, legsBetween } from '../journey.js';
import { loadAtlasSector } from '../sectors.js';
import { effective, fits } from '../sector-rules.js';
import { FOES } from '../public/scene-data.js';
import { stamp } from '../public/zone-art.js';

const handlers = {};
const noop = () => {};
registerTrail((event, _, fn) => { handlers[event] = fn; }, { addLog:noop, emitRoom:noop, broadcast:noop });
const gm = { id:'gm', isGM:true }, player = { id:'p', name:'Ana' };
function room() {
  const r = {
    campaign:{ ark:{ food:0, war:0, culture:0, tech:0 } }, table:{ population:200 },
    map:{ sectorId:'a' }, sectors:{ a:{ id:'a', env:'arca' } },
    tokens:{ p:{ id:'p', owner:'p', x:0, y:0, size:1 }, n:{ id:'n', sector:'a', icon:'scribe', x:1, y:0, size:1 } },
    sheets:{ p:{ res:{ bullets:2, water:100, grub:100 } } },
  };
  ensureTrail(r);
  return r;
}
const call = (r, name, args) => handlers['trail:'+name](r, gm, args);
const buy = r => handlers['trail:buy'](r, player, {});
const seen = r => zoneView(r,false).cells;
let floors = 0, npcs = 0, talks = 0;
const images = new Set(), reached = new Set(['arca']);
for (const env of reached) for (const rumor of LORE[env].rumors) if (rumor.points) reached.add(rumor.points);
const problems = [];
for (const env in PLACES) {
  const s = loadAtlasSector(env);
  floors += s.floors.length;
  images.add(stamp(env));
  for (const f of s.floors) if (f.tiles.length !== s.cols*s.rows) problems.push([env,f.level,'dimensão']);
  const people = s.npcs || LORE[env].gm.npcs.filter(n => n.token).map(n => n.token);
  for (const n of people) {
    npcs++;
    const f = s.floors.find(f => f.level === (n.level || 0));
    if (!f || !fits(effective(f.tiles,s.cols,f.walls),s.cols,s.rows,n.x,n.y,FOES[n.foe]?.size || 1))
      problems.push([env,n.x,n.y,'posição']);
    if (!n.talk) continue;
    talks++;
    const lines = n.talk.lines;
    for (const l of lines) for (const o of l.options)
      if (o.next && !lines.some(x => x.id === o.next)) problems.push([env,l.id,o.next,'fala']);
  }
}
console.log({floors, npcs, talks, stamps:images.size, problems, outsideRumors:Object.keys(PLACES).filter(k=>!reached.has(k))});
const a = room();
arrive(a,'arca');
buy(a);
console.log('Após comprar na Arca', Object.keys(seen(a)).length, 'marcas. Viagens iniciais por rumor');
for (const {points} of LORE.arca.rumors) {
  const q = quote(a,points,false);
  console.log(points,legsBetween(String(PLACES.arca),String(PLACES[points])),q.need?.p || q.error);
}
for (const id of ['toca','camera','cartao']) call(a,'artifact',{id,status:'found'});
console.log('Delta',seen(a)['1,0'],quote(a,'esp_delta',false).error);
const b = room();
arrive(b,'esp_castelo');
console.log('Salvar o Castelo',call(b,'outcome',{env:'esp_castelo',i:0}));
arrive(b,'esp_castelo');
console.log('Relógio ao voltar',b.campaign.clocks.esp_castelo);
console.log('Afundar depois de salvar',call(b,'outcome',{env:'esp_castelo',i:1}));
const c = room();
buy(c);
call(c,'cell',{x:6,y:5,env:'cz_saurios'});
console.log('Campo após trocar pelo menu',cellOf(c.campaign,'campo'));
call(c,'place',{x:2,y:1,env:'cz_fazenda'});
console.log('Fazenda sem visita',seen(c)['2,1']);
console.log('Objetivos públicos',loreFor('cz_fazenda',false).objectives);
const d = room();
arrive(d,'arca');
console.log('Compra',buy(d),'mapa vazio',seen(d));
arrive(d,'esp_helldrivers');
console.log('Volta para Arca',seen(d)['5,4']);
