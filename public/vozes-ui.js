import { campGround,effective,reachable,BLOCK } from '/shared/sector-rules.js';

export function directions(S,v) {
 const sec=S.sector, me=S.tokens.find(t=>t.owner===S.me);
 if(!me&&!S.isGM) return {tip:'Use “Ir para o mapa” na ficha para colocar sua peça.'};
 if(sec?.env!==v.env) return {tip:'Destino do grupo: '+v.place+'. Combine a viagem com o Mestre.'};
 if(sec.env==='arca'&&!campGround(sec)) return {tip:'Volte à superfície da Arca.'};
 const npc=S.tokens.find(t=>!t.owner&&!t.hidden&&!t.handler&&(!t.voiceActor||t.voiceActor===v.place)&&t.label?.split(/[ ,]/)[0]===v.npc);
 const pin=npc || (sec.env==='arca'&&S.map.cols===176&&S.map.rows===144 ?
    (v.place==='Feira'?{x:62,y:53}:{x:63,y:43}):null);
 if(!pin) return {tip:'Procure '+v.npc+' com o grupo. O Mestre pode interpretar a cena.'};
 const seen=S.isGM||!(S.map.dynamicLight||S.map.fog)||S.map.revealed?.[pin.x+','+pin.y];
 if(!seen) return {tip:'Explore com o grupo até avistar '+v.place+'.'};
 const near=me && Math.max(Math.abs(me.x-pin.x),Math.abs(me.y-pin.y))<=1;
 return {pin,npc:!!npc,tip:near?(npc?.talks?'Toque em '+v.npc+' para conversar.':'Você chegou. Converse com '+v.npc+' pela mesa.') :
    npc?'Fique a uma casa de '+v.npc+', inclusive na diagonal.':'Reúna o grupo em '+v.place+' para a cena com '+v.npc+'.'};
}

// Reverse distance field cached across player steps. Never calculate through fog.
let cache;
export function route(S,target) {
 const t=S.tokens.find(t=>t.owner===S.me),sec=S.sector,m=S.map;
 if(!target||!t||t.ride||t.size>1||m.fog||m.dynamicLight||!sec||S.table?.fight) return [];
 const {cols,rows}=m, {x,y}=target;
 if(x<0||y<0||x>=cols||y>=rows)return [];
 const tiles=effective(sec.tiles,cols,sec.walls,campGround(sec));
 const key=[cols,rows,x,y].join('/');
 if(cache?.tiles!==tiles||cache.key!==key){
   if(BLOCK.has(tiles[y*cols+x]))return [];
   cache={tiles,key,dist:reachable(tiles,cols,rows,{x,y},0)};
 }
 const out=[],pos={x:t.x,y:t.y};
 let n=cache.dist.get(pos.x+','+pos.y);
 while(n>1&&out.length<18) {
   const next=[...reachable(tiles,cols,rows,pos,1).keys()].find(k=>cache.dist.get(k)===n-1);
   if(!next)break;
   [pos.x,pos.y]=next.split(',').map(Number);out.push({...pos});n--;
 }
 return out;
}

export function paintTrail(ctx,g,z,guide) {
 if(!guide?.pin)return;
 ctx.save();ctx.scale(g,g);
 const u=Math.min(.18,7/(g*z));
 for(const p of guide.path){
   ctx.beginPath();ctx.arc(p.x+.5,p.y+.5,u,0,Math.PI*2);ctx.fillStyle='#392219';ctx.fill();
   ctx.beginPath();ctx.arc(p.x+.5,p.y+.5,u*.68,0,Math.PI*2);ctx.fillStyle='#ffe28d';ctx.fill();
 }
 const {x,y}=guide.pin;
 ctx.translate(x+.5,y+.5);
 ctx.lineWidth=.11;ctx.strokeStyle='#321e18';ctx.beginPath();ctx.arc(0,0,.46,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#ffda65';ctx.lineWidth=.056;ctx.stroke();
 ctx.translate(0,guide.npc?-1.35:-.85);
 ctx.rotate(Math.PI/4);ctx.fillStyle='#311f19';ctx.fillRect(-.24,-.24,.48,.48);
 ctx.fillStyle='#ffda65';ctx.fillRect(-.18,-.18,.36,.36);
 ctx.fillStyle='#9e421e';ctx.fillRect(-.085,-.085,.17,.17);ctx.restore();
}

export function initVozes({mapView,send,viewCenterCell}) {
 const box=document.createElement('section');
 box.id='vozes';box.dataset.noi18n='';box.setAttribute('aria-label','Vozes da Arca');
 document.querySelector('#mapwrap').append(box);
 let expanded=false,prev='',S,revision,confirmEnd;
 const el=(tag,label,action)=>{
   const node=document.createElement(tag);node.textContent=label;
   if(action)node.onclick=action;box.append(node);return node;
 };
 function update(state){
   S=state;
   const v=S.campaign?.vozes,gm=S.isGM;
   const hide=!!S.table?.fight||!!S.talk?.mine||(!v&&(!gm||S.sector?.env!=='arca'));
   const dir=!hide&&v&&!v.end?directions(S,v):{};
   mapView.voices=dir.pin?{...dir,path:route(S,dir.pin)}:null;
   mapView.dirty=true;
   box.hidden=hide;if(hide)return;
   if(revision!==v?.rev){revision=v?.rev;confirmEnd=null;expanded=false}
   const stamp=JSON.stringify([v,gm,dir,expanded,confirmEnd,S.sector?.env]);
   if(prev===stamp)return;prev=stamp;
   box.replaceChildren();
   const rerender=()=>update(S);
   const act=(action,end)=>send('camp:vozes',{action,end,rev:v?.rev??0});
   const toggle=el('button',v?.end?'Vozes da Arca · '+v.end:v?v.place+'   ·   '+(v.step+1)+'/3':'Vozes da Arca',()=>{expanded=!expanded;confirmEnd=null;rerender()});
   toggle.setAttribute('aria-expanded',String(expanded));
   if(v&&!v.end)el('strong',v.goal);
   if(!expanded)return;
   if(!v){el('p','Comece na Feira. Interprete Nara ou coloque uma peça chamada Nara perto do rádio.');el('button','Iniciar campanha',()=>act('start'));return}
   if(v.end){el('p','Campanha encerrada. Conte ao grupo como foi o reencontro na Arca.');return}
   for(const item of v.done)el('small','✓ '+item);
   el('p',v.clue);el('small',dir.tip);
   if(dir.pin)el('button','Ver destino',()=>mapView.focusCell(dir.pin.x,dir.pin.y));
   if(!gm)el('button','Minha peça',()=>mapView.focusOwn());
   if(gm){
     if(!dir.npc&&v.env===S.sector?.env&&(S.sector.floors?.[S.sector.floor]?.level??0)===0){
       const move=S.tokens.some(t=>t.voiceActor&&t.label===v.npc);
       el('button',(move?'Mover e atualizar ':'Colocar ')+v.npc+(dir.pin?' · '+v.place:' no centro da tela'),
          ()=>send('camp:voiceActor',{rev:v.rev,...viewCenterCell()}));
     }
     if(v.rev>0&&(v.step||v.place!=='Feira'))el('button','Voltar uma etapa',()=>act('back'));
     if(!v.endings)el('button','Concluir objetivo',()=>act('next'));
     else if(!confirmEnd)for(const e of v.endings)el('button',e,()=>{confirmEnd=e;rerender()});
     else {el('button','Encerrar com “'+confirmEnd+'”',()=>act('finish',confirmEnd));el('button','Cancelar',()=>{confirmEnd=null;rerender()})}
   }
 }
 return update;
}
