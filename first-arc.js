import { sanitizeTalk } from './talk.js';
import { blankSheet } from './sheet.js';
import { garageCar } from './vehicles.js';
import { effective, fits } from './sector-rules.js';

const say = (text, ...options) => ({text, options: options.map(([label,next,give]) => ({label,next,give}))});
const dialogue = (...lines) => () => sanitizeTalk({lines: lines.map((line,i)=>({...line,id:String(i)}))});

const station = {
  Gargantua: dialogue(
    say('Duas batidas na porta. Agora digam meu nome. Os pálidos ainda não aprenderam.', ['Gargantua, abre.','1'], ['Quantos estão vivos?','2']),
    say('Entra de lado, a dobradiça cedeu. Tem grude? Grit tá mastigando a correia do rifle.', ['Onde está Vorhan?','2'], ['Vamos dividir o que temos.']),
    say('Três aqui. O quarto subiu sem escada. Um bicho de asas levou Vorhan até a chaminé. Se achar o rifle dele, traz pra mim.')),
  Grit: dialogue(
    say('Antes de prometer que vai me levar pra casa, pergunta se eu quero voltar.', ['O que você quer?','1'], ['Como passar pelos Puros?','2']),
    say('Um nome na lista da água. O meu. Na Arca até a minha caneca tinha o nome de Vorhan.', ['Vou falar por você na assembleia.','2'], ['Decida por si.']),
    say('À noite eles se banham no tanque 3A. Espera o canto começar. Enquanto cantam, a escada dos poços fica vazia.')),
  Lambda: dialogue(
    say('Escuta esse ronco. A bomba ainda funciona. Se a gente matar quem sabe limpar o filtro, quanto tempo dura a água?', ['Quem sabe cuidar dela?','1'], ['Tem alguma coisa pra viagem?','2']),
    say('Lutrell. Vai pelos poços, com as mãos vazias. Se o chão respirar, nem pense em atirar.'),
    say('Guardei uma dose pra descida. Bebe antes que a ferrugem passe pelo pano.', ['Pegar a água',null,'scrap:water'])),
  Lutrell: dialogue(
    say('Mergulhe esta tira no copo. Branca. Agora no lago. Preta. Quanto vale a diferença?', ['Diga o preço.','1'], ['Temos gente ferida.','2'], ['E se tomarmos as bombas?','3']),
    say('As armas de fogo ficam. Levem a água que puderem carregar e jurem nunca mais voltar.', ['Vamos levar os termos ao grupo.'], ['Precisamos de uma saída segura.','2']),
    say('Ferido também carrega cantil. Tragam todos juntos. O primeiro cano que eu vir aponta pro chão.', ['E a água?','1']),
    say('Põe o ouvido no piso. Ouviu os dentes? O Profundo não distingue o meu sangue do seu.')),
};

const crew = [
  [61,49,'Lia dos Baldes','nomad',dialogue(
    say('Uma caneca por toca. Amanhã, meia. E o balde de Vorhan ainda está aqui.', ['Onde foi a expedição?','1'], ['Voltamos da estação.','2']),
    say('Foram buscar água na chaminé do lago. Tragam gente viva primeiro. Prego guarda o carro ao lado da oficina.', ['O que levar?','3']),
    say('Põe os baldes no centro da roda. Agora me conta diante de todos. Quem ficou pra trás e quem pagou pela água?'),
    say('Uma ração embrulhada em jornal. Se vir Grit, dá metade pra ele.', ['Guardar grude',null,'scrap:grub']))],
  [48,53,'Prego','mechanic',dialogue(
    say('O Ferrugem tem quatro lugares, tanque cheio e um freio que só respeita quem pisa forte.', ['Vamos buscar a expedição.','1'], ['Onde estacionar?','2']),
    say('Quem vai dirigir? Esse pega a chave e entra primeiro. Tem cópia se vocês separarem o grupo.', ['Pegar a chave','2','gear:arkkey']),
    say('Na margem. Daí pra frente é água até a cintura. Confere o custo da rota e abastece antes de partir.'))],
];

export function signGarage(ground) {
  ground.labels.push({x:49,y:51,text:'Garagem • Ferrugem'});
}

// Install once per saved atlas sector. Respect edited dialogues and spent gifts.
export function installArc(room,s,uid) {
  if (s.firstArc || !['arca','esp_estacao'].includes(s.templateId)) return;
  const floor = level => s.floors.findIndex(f=>f.level===level);
  const data = i => i===s.floor ? s : s.floors[i];
  const ground = data(floor(0));
  const people = Object.values(room.tokens).filter(t=>t.sector===s.id);
  if (s.templateId==='arca') {
    const tiles = effective(ground.tiles,s.cols,ground.walls,true);
    const free = (x,y,size) => fits(tiles,s.cols,s.rows,x,y,size) && !people.some(t=>
      !t.level && t.x<x+size && t.y<y+size && t.x+(t.size||1)>x && t.y+(t.size||1)>y);
    const bay = [[50,53],[51,53],[49,54],[50,54]].find(([x,y])=>free(x,y,2));
    if (!bay || crew.some(([x,y])=>!free(x,y,1))) return;
    const id = uid();
    room.tokens[id] = garageCar(id,s.id,...bay);
    signGarage(ground);
    for (const [x,y,label,icon,talk] of crew) {
      const id = uid();
      room.tokens[id] = {id,x,y,label,icon,level:0,sector:s.id,resident:true,owner:null,size:1,hidden:false,color:'#dc913a',talk:talk()};
      if (room.table?.npc) room.table.npc[id] = blankSheet(label);
    }
  } else {
    for (const t of people) if (t.loreNpc && !t.talk && Object.hasOwn(station,t.label)) t.talk=station[t.label]();
    const nest = data(floor(1));
    if (nest) for (const [x,y,kind,name,key] of [
      [152,52,'bullets','Cartucheira de Vorhan'],
      [153,54,'grub','Ração rasgada'],
      [155,52,'water','Cantil do Batedor'],
      [153,52,'bullets','Balas no cinto'],
      [154,52,'bullets','Balas na bota'],
      [152,53,'grub','Ração de marcha'],
      [152,54,'grub','Ração de reserva'],
      [153,53,'water','Garrafa de água'],
      [154,54,'water','Cantil de reserva'],
      [155,53,'water','Água filtrada'],
      [154,55,'water','Frasco lacrado'],
      [151,54,'artifact','Objeto envolto em lona'],
      [155,54,'gear','Rifle de Vorhan','scraprifle'],
    ]) nest.items.push({id:uid(8),x,y,kind,name,key,found:false,auto:true});
  }
  s.firstArc = true;
}
