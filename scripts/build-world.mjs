// Offline map authoring. Runtime only reads the committed JSON files.
import {openUp,reachable,effective} from '../sector-rules.js';
import {makeMap,reconcile,tidy} from './world/kit.mjs';
import {voices,chambers} from './world/voices.mjs';
import {dress} from './world/dressing.mjs';
import {LAYOUTS} from './world/layouts.mjs';
import {buildBasements,BASEMENTS} from './world/basements.mjs';
import {WORLD_PROPS} from '../public/world-art.js';
import {STORIES} from './world/stories.mjs';
import {LARGE} from './world/large.mjs';
import {generateSector} from '../sectors.js';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const specs = [
['arca',176,144,',','Arca do Povo','Reserva de água|Hortas comunitárias|Oficina de motores|Enfermaria da Margem Leste|Curral|Memorial dos ausentes|Arquivo do Ancião|Observatório'],
['campo',144,112,',','Campo','Casa da família Vale|Silo Horizonte|Moinho parado|Estufa de sementes|Galpão de tratores|Canal de irrigação|Celeiro das andorinhas|Adega enterrada'],
['cratera',160,128,'s','Cratera Enorme','Posto de observação|Acampamento de escavação|Laboratório de impacto|Torre do relógio|Abrigo dos geólogos|Depósito de sondas|Evacuação interrompida|Galeria vitrificada'],
['deserto',176,128,'a','Deserto de Cinzas','Posto Última Paragem|Centro comercial Aurora|Abrigo da rodovia|Garagem soterrada|Escola sob as cinzas|Motel Miragem|Terminal rodoviário|Estação de rádio'],
['fabricas',176,128,'_','Fábricas Abandonadas','Linha de montagem|Administração|Refeitório dos turnos|Armazém químico|Doca de carga|Central elétrica|Oficina de moldes|Arquivo dos operários'],
['mata_densa',160,128,';','Mata Densa','Posto florestal|Casa entre raízes|Acampamento da cascata|Ponte dos vigias|Estação botânica|Cabana das cordas|Refúgio na encosta|Gruta das águas'],
['mata_morta',144,112,'s','Mata Morta','Vila queimada|Cabana do caçador|Torre dos sinos|Posto de incêndio|Serraria morta|Abrigo do rio seco|Cemitério dos animais|Toca da cinza'],
['matagal',144,112,';','Matagal','Centro de jardinagem|Estufa de vidro|Casa das roseiras|Escola do bairro|Praça dos brinquedos|Casa do jardineiro|Oficina de bicicletas|Entrada da drenagem'],
['pantano',160,128,'%','Pântano','Aldeia das palafitas|Estação de bombeamento|Laboratório inundado|Casa do pescador|Cais das lanternas|Capela submersa|Abrigo dos barqueiros|Arquivo das marés'],
['povoado',160,128,'l','Povoado','Câmara municipal|Escola das acácias|Igreja da praça|Mercearia Pinto|Clínica do vale|Casa dos aniversários|Correios|Arquivo do cemitério'],
['ruinas_desabando',160,128,'r','Ruínas Desabando','Bloco das varandas|Estacionamento partido|Ponte dos cabos|Escritório de obras|Bombeiros|Passagem do viaduto|Casa sem fachada|Abrigo dos pilares'],
['ruinas_deterioradas',160,128,'_','Ruínas Deterioradas','Cinema Última Sessão|Supermercado Popular|Farmácia Esperança|Restaurante dos noivos|Lavandaria|Hotel Continental|Oficina de televisões|Estação do metrô'],
['ruinas_encobertas',160,128,';','Ruínas Encobertas','Jardim botânico|Escritórios verdes|Biblioteca das raízes|Estufa municipal|Galeria inundada|Teatro das trepadeiras|Casa do colecionador|Laboratório das sementes'],
['ruinas_intactas',160,128,'l','Ruínas Intactas','Hotel Alvorada|Hospital Central|Banco da Praça|Apartamento 047|Restaurante Mirante|Museu do Amanhã|Centro telefônico|Arquivo municipal'],
['esp_estacao',192,144,'l','A Estação Pura','Recepção de quarentena|Laboratório clínico|Observação|Alojamento técnico|Arquivo de pesquisa|Controle central|Ventilação|Ala restrita'],
['esp_outra_arca',192,144,',','A Outra Arca','Assembleia|Casas das bandeiras|Mercado das trocas|Casa da liderança|Refeitório coletivo|Oficina comunitária|Memorial antigo|Primeiro assentamento'],
['esp_culto_nova',192,144,'l','O Culto Nova','Templo principal|Hospedaria dos peregrinos|Câmara ritual|Jardim sagrado|Arquivo das escrituras|Casa das velas|Observatório sagrado|Santuário fechado'],
['esp_helldrivers',192,144,'_','Os Helldrivers','Garagem dos campeões|Oficina de motores|Depósito de combustível|Tribuna da corrida|Casas contêineres|Ferro-velho|Salão das apostas|Garagem subterrânea'],
['esp_castelo',192,144,'r','Castelo da Ferrugem','Portão das correntes|Torre central|Salão do trono|Prisão dos rebites|Fornos antigos|Terraços habitados|Casa dos elevadores|Fundação selada']
];
mkdirSync('public/world',{recursive:true});
const catalog=[];
// props the layouts name that the sprite library draws under another name
const ALIAS={map:'paper',cake:'plate',book:'books',grate:'vent',hose:'rope',basket:'sack',television:'terminal',trophy:'statue',bench:'chair'};
const PROPS=new Set(WORLD_PROPS);
for(let si=0;si<specs.length;si++){
 const [env,cols,rows,ground,name,names]=specs[si];
 const old=JSON.parse(readFileSync(env==='arca'?'scripts/arca-source.json':`maps/${env}.json`));
 const m=makeMap(cols,rows,ground,si+1);
 const {out,start,stairs}=LAYOUTS[env](m,names.split('|'),{old});
 voices(m,env);
 dress(m,env,{out,start}); // scripts/world/dressing.mjs: storytelling and interactive spots
 const {details,labels}=m,secrets=[];
 // the landmark buildings only: unnamed houses and buried roofs are scenery
 const buildings=m.buildings.map(({id,name,x,y,w,h,door,roof})=>({id,name,x,y,w,h,door,roof}));
 out.forEach((b,i)=>{
  const [prop,thing,lore]=STORIES[env][i];
  secrets.push({id:`${env}-secret-${i}`,x:b.clue.x,y:b.clue.y,title:thing+' · '+b.name,text:lore,secret:true});
  details.push({type:prop,x:b.clue.x,y:b.clue.y,w:1,h:1,v:i});
 });
 for(const d of details){if(!PROPS.has(d.type))d.type=ALIAS[d.type]||'crate';}
 // the large props; on a special sector, never over the preserved heart
 const heartArea=env.startsWith('esp_')?(x,y,w,h)=>x<128&&x+w>64&&y<96&&y+h>48:()=>false;
 for(const [type,x,y,v] of LARGE[env]||[])if(!m.big(type,x,y,v,heartArea))console.warn(`${env}: no room for ${type} near ${x},${y}`);
 // Retain the individually authored special-sector heart within the larger grounds.
 if(env.startsWith('esp_')){
   const heart=generateSector({env,seed:1500}),ox=Math.floor((cols-heart.cols)/2),oy=Math.floor((rows-heart.rows)/2);
   for(let y=0;y<heart.rows;y++)for(let x=0;x<heart.cols;x++)m.put(ox+x,oy+y,heart.tiles[y*heart.cols+x]);
   for(const l of heart.labels||[])labels.push({...l,x:l.x+ox,y:l.y+oy});
   for(const it of heart.items.filter(i=>i.kind==='note'))secrets.push({id:`heart-${it.id}`,x:it.x+ox,y:it.y+oy,title:it.name,text:it.story||it.name});
   // the way in to the preserved central compound
   for(let x=ox-4;x<ox+2;x++)for(let y=oy+heart.start.y-1;y<=oy+heart.start.y+1;y++)if(x<ox||!'#BvhWUCXSgK'.includes(m.get(x,y)))m.put(x,y,x<ox?'.':m.get(x,y));
 }
 // The inset overwrites the original southern approach with deep water.
 if(env==='esp_castelo'){
   m.rect(123,48,6,2,'k',true);
   const sign=details.find(d=>d.type==='sign'&&d.x===125&&d.y===49);
   Object.assign(sign,{x:129,y:49});
 }
 // Keep the collector's threshold clear of the later vine scatter.
 if(env==='ruinas_encobertas'){
   const i=details.findIndex(d=>d.type==='vine'&&d.x===112&&d.y===76);
   if(i>=0)details.splice(i,1);
 }
 // Make every authored chamber reachable while keeping its outline.
 let cells=openUp(m.cells.join(''),cols,rows,[start]).split('');
 const floors=[];
 floors.push({level:0,name:'Superfície',tiles:'',items:[],labels,details,buildings,secrets,revealed:{}});
 // Permanent floors under the building that explains them (scripts/world/basements.mjs).
 const below=buildBasements(env,cols,rows,ground,si,out,name);
 if(below.floors.length){
  const up=below.stairs[0].up;
  // the stairs and the squares around them stay clear of furniture
  const b=out[BASEMENTS[env][0].under],tally={};
  for(let y=b.y+1;y<b.y+b.h-1;y++)for(let x=b.x+1;x<b.x+b.w-1;x++)tally[cells[y*cols+x]]=(tally[cells[y*cols+x]]||0)+1;
  const floorTile=Object.entries(tally).sort((p,q)=>q[1]-p[1])[0][0];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const k=(up.y+dy)*cols+up.x+dx;if('eSyFDmcgQJ'.includes(cells[k]))cells[k]=floorTile;}
  cells[up.y*cols+up.x]='L';
  floors[0].start=up;
  floors[0].details=details.filter(d=>!(d.x===up.x&&d.y===up.y));
  floors[0].secrets=secrets.filter(d=>!(d.x===up.x&&d.y===up.y));
  floors[0].labels.push({x:up.x,y:up.y-1,text:'▼ '+below.floors[0].name});
  floors.push(...below.floors);
 }
 floors[0].tiles=cells.join('');
 floors[0].details=tidy(floors[0].tiles,cols,reconcile(floors[0].tiles,cols,floors[0].details),floors[0].secrets);
 // a clue placed where nobody can walk (deep water in an old heart) moves to the nearest shore
 if(env!=='arca'){
  const walk=reachable(effective(floors[0].tiles,cols,{},false),cols,rows,start,0),cand=[...walk.keys()].map(k=>k.split(',').map(Number));
  for(const c of floors[0].secrets){
   if([-1,0,1].some(dy=>[-1,0,1].some(dx=>walk.has(`${c.x+dx},${c.y+dy}`))))continue;
   const [x,y]=cand.reduce((b,p)=>Math.hypot(p[0]-c.x,p[1]-c.y)<Math.hypot(b[0]-c.x,b[1]-c.y)?p:b);
   Object.assign(c,{x,y});
  }
 }
 if(env==='arca'){
  // Keep the existing hatch destinations and underground story layout.
  for(const f of old.floors.filter(f=>f.level!==0&&f.tiles)){
   const t=Array(cols*rows).fill('X');for(let y=0;y<old.rows;y++)for(let x=0;x<old.cols;x++)t[y*cols+x]=f.tiles[y*old.cols+x];
   floors[1]={...f,tiles:t.join(''),items:[],details:[],buildings:[],secrets:[],start:{x:43,y:19}};
  }
  chambers(floors[1],cols);
  for(const it of generateSector({env:'arca',seed:42}).items.filter(i=>i.kind==='note'))secrets.push({id:it.id,x:it.x,y:it.y,title:it.name,text:it.story||it.name,secret:true});
 }
 const s={...old,name,cols,rows,templateId:env,templateVersion:5,tiles:cells.join(''),items:[],labels:[...(env==='arca'?old.labels:[]),...labels],details:floors[0].details,buildings,secrets:floors[0].secrets,revealed:{},walls:{},floors,floor:0,start,seed:1};
 delete s.camp;if(env==='arca')s.camp=old.camp;
 if(['arca','fabricas','ruinas_intactas','ruinas_encobertas','esp_castelo'].includes(env))s.templateVersion=6;
 if(['arca','fabricas','ruinas_intactas'].includes(env))s.templateVersion=7;
 if(env==='arca'){
   const market=s.labels.find(l=>l.text==='Feira');
   Object.assign(market,{x:61,y:54,cx:64,cy:55});
   floors[0].labels=s.labels;
 }
 writeFileSync(`maps/${env}.json`,JSON.stringify(s));
 const colors={'Q':'#4a4438','J':'#36322a','.':'#746048',',':'#777348',';':'#4a613b','"':'#3f5530','T':'#2f4426','t':'#4d4134','_':'#414345','-':'#8a8a78','l':'#77776c','r':'#6d6258','s':'#4a4540','a':'#999082','d':'#85704f','w':'#2f525a','~':'#4b7172','%':'#4a3f2e','j':'#5b6b3a','R':'#719444','o':'#6c6a63','G':'#8fb0b0','B':'#925e46','W':'#806749','h':'#785d4e','v':'#5d6e45','#':'#8b8b86','U':'#7a4c32','C':'#5a5550','X':'#252b2a','I':'#aaa18b','N':'#8c6b46','x':'#777d7a','k':'#9b7a4d','f':'#5c5446','y':'#6a8f96','e':'#4e3b2a','S':'#4e3b2a','K':'#7b5a38','g':'#8a6a3c','c':'#6e3f2f','m':'#4f5552','E':'#3d3a33','A':'#5a524a','P':'#20201f','n':'#9c8a5c','z':'#3a4a22','u':'#8d6f7d','b':'#d6cfbf','D':'#7d6a4c','H':'#3b5c66','L':'#c9b27c','O':'#141414','p':'#6d6f6a','F':'#d57a2c'};
 const toSvg=(tiles,bg)=>{
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${colors[bg]||'#615e45'}"/>`;
  for(let y=0;y<rows;y++){let st=0;for(let x=1;x<=cols;x++)if(x===cols||tiles[y*cols+x]!==tiles[y*cols+st]){const ch=tiles[y*cols+st];if(ch!==bg)svg+=`<path fill="${colors[ch]||'#615e45'}" d="M${st} ${y}h${x-st}v1H${st}z"/>`;st=x}}
  return svg+'</svg>';
 };
 writeFileSync(`public/world/${env}.svg`,toSvg(cells,ground));
 // one small plan per floor, for the GM's floor list and minimap
 const floorList=floors.map((f,i)=>{const preview=i?`/world/${env}-${i}.svg`:`/world/${env}.svg`;if(i)writeFileSync(`public/world/${env}-${i}.svg`,toSvg(f.tiles,'X'));return {level:f.level,name:f.name,preview};});
 catalog.push({id:env,name,special:env.startsWith('esp_'),cols,rows,floors:floors.length,floorList,landmarks:labels.filter(l=>names.split('|').includes(l.text)||['Vagão sem rodas','Casa das bombas','Torre de retransmissão'].includes(l.text)),preview:`/world/${env}.svg`});
}
writeFileSync('public/world/catalog.json',JSON.stringify(catalog));
console.log(`Authored ${catalog.length} maps with ${catalog.reduce((a,b)=>a+b.cols*b.rows,0)} surface cells.`);
