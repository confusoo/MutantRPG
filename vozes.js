// Server-only script. Only the released beat travels with campaignView.
const scenes = [
 ['Feira','arca','Nara',[
 ['Confira a lista com Nara','O rádio chama Lia, que morreu há dois invernos. Pergunte a Nara de quem era a voz.'],
 ['Identifique o som de fundo','Ouça as três batidas. Que lugar da Zona soa assim?'],
 ['Escolham quem guarda o rádio','Digam a Nara quem vai levar o aparelho e o que prometem preservar.']]],
 ['Pátio ferroviário','fabricas','Ivo',[
 ['Consigam passagem até o vagão','Procurem o sino na porta. Expliquem como vão entrar sem assustar o operador.'],
 ['Descubram para quem é a chamada','Perguntem a Ivo por que há duas tigelas limpas no chão.'],
 ['Sigam o cabo azul','Examinem a saída do cabo e combinem como seguir a linha.']]],
 ['Torre','ruinas_intactas','Sira',[
 ['Negociem acesso à imagem','Sira protege a câmera. Perguntem o que ela precisa em troca.'],
 ['Separem a gravação antiga da chamada','Comparem os sinais na tela com o que ouviram no rádio.'],
 ['Localizem a casa das bombas','Examinem o fundo da imagem e escolham a rota com o grupo.']]],
 ['Casa das bombas','fabricas','Bia',[
 ['Ouçam o turno do poço','Perguntem a Bia o que acontece quando o papel chega ao fim.'],
 ['Comparem o crachá com os registros','Confiram quem trabalha e quem recebe água. Quem ficou de fora?'],
 ['Escolham quem fala na assembleia','Combinem quem assume o turno e quem leva as provas à Arca.']]],
 ['Arena do Povo','arca','Nara',[
 ['Apresentem uma prova','Mostrem o que trouxeram e ouçam uma objeção antes de responder.'],
 ['Decidam de quem é a gravação','Digam quem poderá guardar, ouvir e compartilhar as vozes.'],
 ['Votem uma regra para a água','Expliquem quem recebe água amanhã e quem assume o trabalho.']]]
];
const endings = ['Nomes vivos','Duas vozes emprestadas','O turno comum'];
export function voiceView(v,gm) {
 if(!v) return null;
 if(v.end) return {rev:v.rev,end:v.end};
 const [place,env,npc,beats]=scenes[Math.floor(v.i/3)];
 const step=v.i%3, [goal,clue]=beats[step];
 const out={rev:v.rev,place,env,npc,step,goal,clue,done:beats.slice(0,step).map(b=>b[0])};
 if(gm && v.i===14) out.endings=endings;
 return out;
}
export function changeVoice(c,{action,rev,end},env) {
 const v=c.vozes;
 if((v?.rev??0)!==rev || v?.end) return {error:'Confira a missão atual.'};
 if(!v && (action!=='start'||env!=='arca')) return {error:'Abra a Arca para começar.'};
 let i=v?.i??0;
 if(action==='back'&&i>0) i--;
 else if(action==='next'&&v&&i<14) i++;
 else if(action==='finish'&&i===14&&endings.includes(end)) {
   c.vozes={i,rev:rev+1,end}; return;
 } else if(action!=='start'||v) return {error:'Etapa inválida.'};
 c.vozes={i,rev:rev+1};
}

const introductions=[
 ['Não desligue. Era a voz da minha irmã.','Posso conferir a lista?','Aqui está. Leia os nomes em voz alta. Qual deles você reconhece?'],
 ['Se eu soltar o botão, eles fecham a comporta.','De quem são essas tigelas?','Prometam ouvir até o fim antes de contar à fila o que viram.'],
 ['Você se lembra de ter sido criança?','Podemos olhar juntos?','Antes, me digam quem vai guardar a imagem quando sairmos daqui.'],
 ['O papel acabou. Meu turno ainda não.','Como funciona a fila?','Observe a torneira quando o próximo nome for lido. Quem ficou esperando?'],
 ['A praça inteira está ouvindo. Quem vai começar?','Trouxemos uma prova.','Mostrem a todos. Quero ouvir primeiro quem discorda.']
];
export function voiceActor(v){
 const n=Math.floor(v.i/3),[text,label,answer]=introductions[n];
 return {icon:['scribe','mechanic','stalker','arkmutant','scribe'][n],
 talk:{lines:[{id:'inicio',text,options:[{label,next:'resposta'},{label:'Voltamos daqui a pouco.'}]},
 {id:'resposta',text:answer,options:[{label:'Vamos conversar com o grupo.'}]}]}};
}
