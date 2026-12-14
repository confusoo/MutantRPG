// Offline map authoring. Runtime only reads the committed JSON files.
import {openUp} from '../sector-rules.js';
import {generateSector} from '../sectors.js';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const specs = [
['arca',176,144,',','Arca do Povo','Reserva de água|Hortas comunitárias|Oficina de motores|Enfermaria|Curral|Memorial dos ausentes|Arquivo do Ancião|Observatório','Um rádio repete três coordenadas.|O retrato de El Tigre tem uma dedicatória ilegível.|Uma miniatura da Arca possui uma porta extra.|O registro de desaparecidos termina em 047.'],
['campo',144,112,',','Campo','Casa da família Vale|Silo Horizonte|Moinho parado|Estufa de sementes|Galpão de tratores|Canal de irrigação|Celeiro das andorinhas|Adega enterrada','O espantalho veste um fato com o nome Vale.|Uma fotografia mostra três gerações na mesma colheita.|O livro de contas registra água entregue após o abandono.|O calendário marca uma festa que nunca ocorreu.'],
['cratera',160,128,'s','Cratera Enorme','Posto de observação|Acampamento de escavação|Laboratório de impacto|Torre do relógio|Abrigo dos geólogos|Depósito de sondas|Evacuação interrompida|Galeria vitrificada','Todos os relógios pararam às 04h07.|Pegadas terminam na borda do lago.|O vidro guarda a impressão de uma mão.|A última transmissão pede que ninguém olhe para cima.'],
['deserto',176,128,'a','Deserto de Cinzas','Posto Última Paragem|Centro comercial Aurora|Abrigo da rodovia|Garagem soterrada|Escola sob as cinzas|Motel Miragem|Terminal rodoviário|Estação de rádio','Um parquímetro ainda cobra o mesmo minuto.|O anúncio promete amanhã sem preocupações.|Um escorrega emerge da cinza.|Uma mala tem bilhetes para dois destinos incompatíveis.'],
['fabricas',176,128,'_','Fábricas Abandonadas','Linha de montagem|Administração|Refeitório dos turnos|Armazém químico|Doca de carga|Central elétrica|Oficina de moldes|Arquivo dos operários','O funcionário 047 aparece em todas as fotografias anuais.|Um relógio de ponto conserva a última saída.|Cartas de baralho escondem anotações sobre os turnos.|Uma caixa de reclamações nunca foi aberta.'],
['mata_densa',160,128,';','Mata Densa','Posto florestal|Casa entre raízes|Acampamento da cascata|Ponte dos vigias|Estação botânica|Cabana das cordas|Refúgio na encosta|Gruta das águas','Desenhos infantis retratam árvores com olhos.|Uma raiz atravessou um anel de casamento.|As marcas na rocha representam uma antiga estrada.|Um livro de aves descreve cantos agora desconhecidos.'],
['mata_morta',144,112,'s','Mata Morta','Vila queimada|Cabana do caçador|Torre dos sinos|Posto de incêndio|Serraria morta|Abrigo do rio seco|Cemitério dos animais|Toca da cinza','Sinos pequenos pendem de galhos voltados ao norte.|O diário registra silêncio antes do incêndio.|O caçador anotou que os animais partiram juntos.|Uma fotografia preservou a cor do rio.'],
['matagal',144,112,';','Matagal','Centro de jardinagem|Estufa de vidro|Casa das roseiras|Escola do bairro|Praça dos brinquedos|Casa do jardineiro|Oficina de bicicletas|Entrada da drenagem','Todos os gnomos olham para o poço.|Um arco de casamento conserva flores de plástico.|Uma cidade em miniatura ocupa a sala de estar.|Um recibo pede sementes para um jardim impossível.'],
['pantano',160,128,'%','Pântano','Aldeia das palafitas|Estação de bombeamento|Laboratório inundado|Casa do pescador|Cais das lanternas|Capela submersa|Abrigo dos barqueiros|Arquivo das marés','Um carro de casamento descansa sob o cais.|O diário de pesca registra uma captura que falou.|Marcas de água sobem até o teto.|Uma carta foi selada em cera para resistir à cheia.'],
['povoado',160,128,'l','Povoado','Câmara municipal|Escola das acácias|Igreja da praça|Mercearia Pinto|Clínica do vale|Casa dos aniversários|Correios|Arquivo do cemitério','A lousa conserva uma lição sobre o futuro.|A mesa está posta para sete convidados.|O cartaz eleitoral promete água para todos.|A fotografia da família Vale inclui o funcionário 047.'],
['ruinas_desabando',160,128,'r','Ruínas Desabando','Bloco das varandas|Estacionamento partido|Ponte dos cabos|Escritório de obras|Bombeiros|Passagem do viaduto|Casa sem fachada|Abrigo dos pilares','Um elevador anuncia o andar treze num prédio de quatro pisos.|Uma maquete mostra a ponte intacta.|Cartas pedem reparos anos antes do colapso.|Uma gaiola aberta ficou presa na fachada.'],
['ruinas_deterioradas',160,128,'_','Ruínas Deterioradas','Cinema Última Sessão|Supermercado Popular|Farmácia Esperança|Restaurante dos noivos|Lavandaria|Hotel Continental|Oficina de televisões|Estação do metrô','O filme anunciado nunca teve estreia.|Um gravador repete a promoção do dia.|Um jantar espera clientes que não chegaram.|Uma televisão mostra apenas a hora 04h07.'],
['ruinas_encobertas',160,128,';','Ruínas Encobertas','Jardim botânico|Escritórios verdes|Biblioteca das raízes|Estufa municipal|Galeria inundada|Teatro das trepadeiras|Casa do colecionador|Laboratório das sementes','Uma árvore cresceu em torno de um piano.|O catálogo da biblioteca termina com um livro sem autor.|Sementes estão etiquetadas com nomes de pessoas.|Um modelo da cidade indica uma rua desaparecida.'],
['ruinas_intactas',160,128,'l','Ruínas Intactas','Hotel Alvorada|Hospital Central|Banco da Praça|Apartamento 047|Restaurante Mirante|Museu do Amanhã|Centro telefônico|Arquivo municipal','O prontuário 047 foi transferido para a Estação.|O calendário do banco tem um único dia riscado.|O livro de hóspedes repete a mesma assinatura.|Um jantar mantém lugares reservados há décadas.'],
['esp_estacao',192,144,'l','A Estação Pura','Recepção de quarentena|Laboratório clínico|Observação|Alojamento técnico|Arquivo de pesquisa|Controle central|Ventilação|Ala restrita','O dossiê 047 está incompleto.|Uma sala de observação tem vidro dos dois lados.|O sistema registra pacientes antes da inauguração.|Uma mensagem pede que os nomes sejam preservados.'],
['esp_outra_arca',192,144,',','A Outra Arca','Assembleia|Casas das bandeiras|Mercado das trocas|Casa da liderança|Refeitório coletivo|Oficina comunitária|Memorial antigo|Primeiro assentamento','Duas crônicas atribuem a fundação a pessoas diferentes.|Um mural foi pintado sobre outro.|Um memorial conserva nomes proibidos.|As marcas de construção revelam uma terceira muralha.'],
['esp_culto_nova',192,144,'l','O Culto Nova','Templo principal|Hospedaria dos peregrinos|Câmara ritual|Jardim sagrado|Arquivo das escrituras|Casa das velas|Observatório sagrado|Santuário fechado','Um objeto sagrado conserva instruções de manutenção.|Uma escritura tem páginas substituídas.|Um sino toca com a corrente desligada.|A planta do templo inclui uma sala omitida.'],
['esp_helldrivers',192,144,'_','Os Helldrivers','Garagem dos campeões|Oficina de motores|Depósito de combustível|Tribuna da corrida|Casas contêineres|Ferro-velho|Salão das apostas|Garagem subterrânea','Um troféu espera o nome do vencedor.|Um carro de luxo foi protegido sob mantas.|Um cartaz de El Tigre anuncia uma corrida sem data.|As contas das apostas terminam empatadas.'],
['esp_castelo',192,144,'r','Castelo da Ferrugem','Portão das correntes|Torre central|Salão do trono|Prisão dos rebites|Fornos antigos|Terraços habitados|Casa dos elevadores|Fundação selada','Uma estátua do fundador está virada para a parede.|Sob o trono existe uma inscrição anterior ao castelo.|Uma cela tem fechadura do lado de dentro.|Uma planta descreve um elevador além das fundações.']
];
// Eight explicitly placed sites per plan. Each sector uses its own arrangement.
const positions=[[[136,8],[133,37],[137,68],[133,102],[8,109],[39,110],[70,109],[103,110]],[[14,12],[56,10],[106,18],[18,57],[68,47],[108,76],[40,82],[78,80]],[[13,9],[64,9],[121,12],[12,53],[123,59],[23,91],[73,96],[118,98]],[[14,15],[63,10],[121,18],[28,59],[79,61],[139,64],[13,99],[98,98]],[[12,10],[65,9],[124,10],[12,57],[69,57],[128,57],[27,99],[103,99]],[[12,12],[64,9],[117,18],[22,54],[77,55],[122,78],[13,94],[66,97]],[[11,11],[55,10],[108,12],[22,53],[68,48],[109,62],[14,86],[72,83]],[[12,9],[57,13],[104,10],[16,52],[61,49],[108,51],[30,84],[85,83]],[[12,10],[66,9],[119,12],[23,53],[79,52],[121,61],[15,95],[78,96]],[[13,12],[66,10],[118,14],[14,56],[68,55],[119,58],[27,99],[92,99]],[[11,9],[62,15],[115,9],[18,56],[73,53],[121,59],[13,97],[82,98]],[[12,12],[65,10],[118,12],[15,56],[70,57],[121,57],[28,99],[91,99]],[[14,10],[65,15],[117,10],[20,54],[73,59],[119,58],[13,97],[82,98]],[[12,10],[64,10],[116,10],[12,56],[65,56],[117,56],[29,99],[92,99]],[[15,12],[73,12],[136,12],[16,64],[74,64],[137,64],[35,111],[110,111]],[[12,12],[72,16],[138,12],[20,64],[79,65],[141,67],[32,111],[111,111]],[[14,13],[75,10],[137,15],[18,63],[76,66],[140,64],[35,111],[112,111]],[[15,12],[74,10],[138,13],[20,63],[78,63],[141,65],[35,111],[113,111]],[[15,13],[75,12],[137,14],[19,64],[78,64],[139,64],[35,111],[112,111]]];
mkdirSync('public/world',{recursive:true});
const catalog=[];
for(let si=0;si<specs.length;si++){
 const [env,cols,rows,ground,name,names,stories]=specs[si];
 const old=JSON.parse(readFileSync(env==='arca'?'scripts/arca-source.json':`maps/${env}.json`));
 let cells=Array(cols*rows).fill(ground),details=[],buildings=[],labels=[],secrets=[];
 const put=(x,y,ch)=>{if(x>=0&&y>=0&&x<cols&&y<rows)cells[y*cols+x]=ch};
 const rect=(x,y,w,h,ch)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,ch)};
 const path=(x,y,xx,yy,ch='.')=>{while(x!==xx){rect(x,y,3,3,ch);x+=Math.sign(xx-x)}while(y!==yy){rect(x,y,3,3,ch);y+=Math.sign(yy-y)}rect(x,y,3,3,ch)};
 const detail=(type,x,y,w=1,h=1,v=0)=>details.push({type,x,y,w,h,v});
 // Terrain contours are fixed curves authored per environment, compiled once.
 for(let y=3;y<rows-3;y++)for(let x=3;x<cols-3;x++){
  const wave=Math.sin(x/12+si)*5+rows*.43;
  if(['pantano','mata_densa','campo','ruinas_encobertas'].includes(env)&&Math.abs(y-wave)<4)put(x,y,Math.abs(y-wave)<2?'w':'~');
  if(env==='cratera'){const d=Math.hypot((x-cols/2)*1.15,y-rows/2);if(d<18)put(x,y,'R');else if(d<23)put(x,y,'o');else if(d<29)put(x,y,'d')}
  if(env==='deserto'&&Math.abs(y-rows*.45-Math.sin(x/20)*7)<3)put(x,y,'_');
  if((x*13+y*7+si)%71===0)detail(['crack','grass','stone','paper','mushroom'][si%5],x,y,1,1,(x+y)%10);
  if(['mata_densa','mata_morta','matagal'].includes(env)&&(x*7+y*11)%83===0)put(x,y,env==='mata_morta'?'t':'T');
 }
 const hub={x:Math.floor(cols/2),y:Math.floor(rows/2)};
 path(1,Math.floor(rows/2),cols-6,Math.floor(rows/2));path(hub.x,4,hub.x,rows-6);
 // The original Arca footprint and NPC coordinates remain intact.
 if(env==='arca')for(let y=0;y<old.rows;y++)for(let x=0;x<old.cols;x++)put(x,y,old.tiles[y*old.cols+x]);
 // Landscape districts. Placement is fixed in source and compiled to saved cells.
 const grove=(cx,cy,rx,ry,dead=false)=>{for(let y=cy-ry;y<=cy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<1){if((x*3+y*5)%7<2)put(x,y,dead?'t':'T');else if((x+y)%5===0)put(x,y,dead?'b':'u')}};
 if(env==='campo'){
  for(const [x,y,w,h] of [[4,34,40,13],[60,30,39,12],[25,70,30,9],[99,45,33,12]]){
   rect(x,y,w,h,'d');for(let yy=y+1;yy<y+h;yy+=3)for(let xx=x+1;xx<x+w-1;xx++) {put(xx,yy,',');detail('hay',xx,yy,1,1,2)}
  }
  for(const [x,y] of [[48,16],[94,65],[7,84]]){put(x,y,'c');detail('engine',x,y,3,2,2)}
 }
 if(['mata_densa','mata_morta','matagal'].includes(env))for(const args of [[37,36,23,12],[102,40,20,14],[42,73,17,13],[104,96,23,10],[7,36,6,20],[145,97,10,20]])grove(...args,env==='mata_morta');
 if(env==='pantano')for(let y=25;y<rows-4;y++)for(let x=3;x<cols-3;x++)if(Math.sin(x/11)+Math.cos(y/9)>.3){put(x,y,'~');if((x+y)%7===0)detail('reeds',x,y)}
 if(['fabricas','esp_helldrivers','esp_castelo'].includes(env)){
  for(let y=34;y<rows-15;y+=46)for(let x=9;x<cols-8;x+=13){rect(x,y,7,5,env==='fabricas'?'x':'P');detail(env==='esp_helldrivers'?'engine':'generator',x,y,4,3,x%10);put(x+3,y+1,'m')}
  for(let x=5;x<cols-5;x++)put(x,rows-7,'A');
 }
 if(env==='deserto')for(let x=9;x<cols-12;x+=17){put(x,41,'c');detail('engine',x,41,3,2,3);rect(x+3,44,4,2,'a')}
 if(env.startsWith('ruinas')||env==='povoado'){
  for(let y=34;y<rows;y+=44){rect(0,y,cols,7,'_');for(let x=4;x<cols;x+=9)rect(x,y+3,3,1,'-')}
  for(let x=44;x<cols;x+=52){rect(x,0,6,rows,'_');for(let y=3;y<rows;y+=9)rect(x+3,y,1,3,'-')}
  for(const [x,y] of [[6,89],[52,42],[103,38],[153,90]]){put(x,y,'c');detail('bicycle',x+2,y,2,1)}
  if(env==='ruinas_encobertas')for(const args of [[50,90,10,15],[100,39,12,10],[150,105,7,13]])grove(...args);
 }
 if(env.startsWith('esp_')){
  for(let x=5;x<cols-5;x++){put(x,5,'h');put(x,rows-5,'h')}
  for(let y=5;y<rows-5;y++){put(5,y,'h');put(cols-5,y,'h')}
  rect(4,hub.y-2,3,8,'.');rect(cols-6,hub.y-2,3,8,'.');
  for(const [x,y] of [[7,7],[cols-13,7],[7,rows-13],[cols-13,rows-13]]){rect(x,y,6,6,'x');detail('antenna',x+1,y+1,3,3)}
 }
 const wall=env.includes('arca')||env==='pantano'?'W':env.includes('mata')?'W':env==='esp_castelo'||env==='esp_helldrivers'?'h':'B';
 names.split('|').forEach((title,i)=>{
  const [x,y]=positions[si][i],w=16+((si+i*3)%4)*2,h=12+((si*2+i)%3)*2,door={x:x+Math.floor(w/2),y:y+h-1};
  path(door.x,door.y+1,env==='arca'?132:hub.x,env==='arca'?104:hub.y);
  rect(x,y,w,h,wall);rect(x+1,y+1,w-2,h-2,env==='pantano'?'N':'I');
  // Two lateral rooms open onto a central corridor, with two exits.
  for(let yy=y+2;yy<y+h-2;yy++)if(yy!==y+7&&yy!==y+8){put(x+6,yy,wall);put(x+w-7,yy,wall)}
  rect(door.x,door.y,2,1,'I');rect(x+w-1,y+7,1,2,'I');path(x+w,y+7,x+w+3,door.y+2);
  put(x+2,y+2,'e');put(x+3,y+2,'e');put(x+w-3,y+2,'S');put(x+2,y+h-3,'e');
  // Windows provide light through the wall, while the wall stays impassable.
  for(const wx of [x+3,x+w-4]){put(wx,y,'y');detail('window',wx,y)}
  const interior=env==='fabricas'?['conveyor','generator','gauge','locker','toolbox','lamp','valve','radio']:env.startsWith('mata')?['bed','table','rope','cabinet','chair','lamp','journal','radio']:env==='esp_estacao'?['bed','console','sink','terminal','chair','lamp','archive','radio']:['bed','table','sink','cabinet','chair','lamp','books','radio'];
  interior.forEach((type,j)=>detail(type,x+2+(j%4)*4,y+3+Math.floor(j/4)*(h-7),1,1,(i+si)%10));
  const thematic=env==='fabricas'?['conveyor','generator','pipe','forklift']:env==='pantano'?['net','boat','reeds','pump']:env.includes('mata')||env==='matagal'?['roots','fern','mushroom','stump']:env.startsWith('esp_')?['terminal','banner','chain','console']:['poster','bicycle','mailbox','planter'];
  thematic.forEach((type,j)=>detail(type,x+2+j*4,y+h+1,1,1,i%10));
  detail('sign',door.x,door.y+1,1,1,i);put(x+w-4,y+h-3,'F');
  // Individual courtyards, fences and service annexes keep silhouettes varied.
  if(i%2===0){for(let xx=x;xx<x+w;xx++)put(xx,y+h+5,'f');rect(door.x,y+h+5,3,1,'.');detail('planter',x+1,y+h+3,2,1,i)}
  if(i%3===1){rect(x+w-5,y-3,5,3,wall);rect(x+w-4,y-2,3,2,'N');put(x+w-3,y,'I');detail('cabinet',x+w-4,y-2)}
  labels.push({x:door.x,y:door.y+2,text:title});buildings.push({id:`${env}-${i}`,name:title,x,y,w,h,door,roof:i%3});
  const lore=stories.split('|')[i%4]+(i>=4?' Uma anotação no verso indica outro marco deste setor.':'');
  secrets.push({id:`${env}-secret-${i}`,x:x+3,y:y+4,title:['Vestígio','Registro','Mensagem','Memória'][i%4]+' · '+title,text:lore,secret:true});
  detail(['photo','journal','tape','plaque'][i%4],x+3,y+4,1,1,i);
 });
 // Retain the individually authored special-sector heart within the larger grounds.
 if(env.startsWith('esp_')){
   const heart=generateSector({env,seed:1500}),ox=Math.floor((cols-heart.cols)/2),oy=Math.floor((rows-heart.rows)/2);
   for(let y=0;y<heart.rows;y++)for(let x=0;x<heart.cols;x++)put(ox+x,oy+y,heart.tiles[y*heart.cols+x]);
   for(const l of heart.labels||[])labels.push({...l,x:l.x+ox,y:l.y+oy});
   for(const it of heart.items.filter(i=>i.kind==='note'))secrets.push({id:`heart-${it.id}`,x:it.x+ox,y:it.y+oy,title:it.name,text:it.story||it.name});
   // Clear landing to the preserved central compound.
   path(ox-3,hub.y,ox+2,hub.y);
 }
 // Make all authored chambers accessible while preserving their silhouettes.
 cells=openUp(cells.join(''),cols,rows,[env==='arca'?old.start:{x:1,y:Math.floor(rows/2)}]).split('');
 // Two connected permanent sublevels, with a different story and furnished chambers.
 const floors=[];
 for(let f=0;f<3;f++){
  if(f===0){floors.push({level:0,name:'Superfície',tiles:cells.join(''),items:[],labels,details,buildings,secrets,revealed:{}});continue}
  const t=Array(cols*rows).fill('X'),ds=[],ls=[],bs=[],ss=[];
  const set=(x,y,c)=>{t[y*cols+x]=c};
  const corridorY=positions[si][0][1]+10;
  for(let x=positions[si][0][0]+8;x<Math.min(cols-8,positions[si][0][0]+100);x++)for(let dy=0;dy<3;dy++)set(x,corridorY+dy,'x');
  for(let j=0;j<4;j++){
   const x=positions[si][0][0]+j*23,y=corridorY-8;
   if(x+20>=cols)continue;
   for(let yy=y;yy<y+18;yy++)for(let xx=x;xx<x+20;xx++)set(xx,yy,'x');
   for(let xx=x;xx<x+20;xx++){set(xx,y,'#');set(xx,y+17,'#')}
   for(let yy=y;yy<y+18;yy++){set(x,yy,'#');set(x+19,yy,'#')}
   for(let dy=0;dy<3;dy++){set(x,corridorY+dy,'x');set(x+19,corridorY+dy,'x')}
   ds.push({type:['generator','archive','pump','console'][j],x:x+3,y:y+3,w:2,h:2,v:si%10});
   ls.push({x:x+5,y:y+6,text:['Reservas','Arquivo fechado','Manutenção','Sala de escuta'][j]});
   ss.push({id:`${env}-depth-${f}-${j}`,x:x+5,y:y+7,title:'Documento preservado',text:`${name}: ${stories.split('|')[j]} O documento está marcado com o número ${f===1?'047':'0407'}.`,secret:true});
  }
  const stairs={x:positions[si][0][0]+10,y:corridorY};set(stairs.x,stairs.y,'L');
  floors.push({level:-f,name:f===1?'Subsolo · manutenção':'Subsolo · arquivo',tiles:t.join(''),items:[],labels:ls,details:ds,buildings:bs,secrets:ss,revealed:{},start:stairs});
  if(f===1)cells[stairs.y*cols+stairs.x]='L';
 }
 floors[0].tiles=cells.join('');
 if(env==='arca'){
  // Keep the existing hatch destinations and underground story layout.
  for(const f of old.floors.filter(f=>f.level!==0&&f.tiles)){
   const t=Array(cols*rows).fill('X');for(let y=0;y<old.rows;y++)for(let x=0;x<old.cols;x++)t[y*cols+x]=f.tiles[y*old.cols+x];
   floors[1]={...f,tiles:t.join(''),items:[],details:[],buildings:[],secrets:[],start:{x:43,y:19}};
  }
 }
 if(env==='arca')for(const it of generateSector({env:'arca',seed:42}).items.filter(i=>i.kind==='note'))secrets.push({id:it.id,x:it.x,y:it.y,title:it.name,text:it.story||it.name,secret:true});
 const s={...old,name,cols,rows,templateId:env,templateVersion:2,tiles:cells.join(''),items:[],labels:[...(env==='arca'?old.labels:[]),...labels],details,buildings,secrets,revealed:{},walls:{},floors,floor:0,start:env==='arca'?old.start:{x:1,y:Math.floor(rows/2)},seed:1};
 writeFileSync(`maps/${env}.json`,JSON.stringify(s));
 const colors={'.':'#746048',',':'#777348',';':'#4a613b','_':'#414345','l':'#77776c','r':'#6d6258','s':'#4a4540','a':'#999082','w':'#2f525a','~':'#4b7172','R':'#719444','B':'#925e46','W':'#806749','h':'#785d4e','I':'#aaa18b','x':'#777d7a','X':'#252b2a'};
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${colors[ground]}"/>`;
 for(let y=0;y<rows;y++){let start=0;for(let x=1;x<=cols;x++)if(x===cols||cells[y*cols+x]!==cells[y*cols+start]){const ch=cells[y*cols+start];if(ch!==ground)svg+=`<path fill="${colors[ch]||'#615e45'}" d="M${start} ${y}h${x-start}v1H${start}z"/>`;start=x}}
 svg+='</svg>';writeFileSync(`public/world/${env}.svg`,svg);
 catalog.push({id:env,name,cols,rows,floors:floors.length,landmarks:labels,preview:`/world/${env}.svg`});
}
writeFileSync('public/world/catalog.json',JSON.stringify(catalog));
console.log(`Authored ${catalog.length} maps with ${catalog.reduce((a,b)=>a+b.cols*b.rows,0)} surface cells.`);
