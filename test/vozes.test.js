import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {voiceView,changeVoice,voiceActor} from '../vozes.js';
import {effective,checkMove} from '../sector-rules.js';
const source=readFileSync(new URL('../public/vozes-ui.js',import.meta.url),'utf8').replace('/shared/sector-rules.js',new URL('../sector-rules.js',import.meta.url).href);
const {route,directions,initVozes}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const ark=JSON.parse(readFileSync(new URL('../maps/arca.json',import.meta.url)));
const start=()=>{const c={};assert.equal(changeVoice(c,{action:'start',rev:0},'arca'),undefined);return c};
test('only the current scene and confirmed objectives are released',()=>{
 const c=start();
 for(let i=0;i<15;i++){
   const v=voiceView(c.vozes,false);
   assert.equal(v.done.length,i%3);
   assert.ok(!v.endings&&!v.i);
   assert.equal(voiceActor(c.vozes).talk.lines.length,2);
   if(i===0)assert.doesNotMatch(JSON.stringify(v),/Ivo|Sira|Bia|vagão/);
   if(i<14)assert.equal(changeVoice(c,{action:'next',rev:v.rev}),undefined);
 }
 const last=voiceView(c.vozes,true);
 assert.equal(last.endings.length,3);
 for(const end of last.endings){
   const room=structuredClone(c);
   assert.equal(changeVoice(room,{action:'finish',rev:last.rev,end}),undefined);
   assert.equal(voiceView(room.vozes,false).end,end);
   assert.ok(changeVoice(room,{action:'back',rev:last.rev+1}).error);
 }
});
test('stale click and early ending refused, rollback increments revision',()=>{
 const c=start();assert.ok(changeVoice(c,{action:'finish',rev:1,end:'Nomes vivos'}).error);
 changeVoice(c,{action:'next',rev:1});assert.ok(changeVoice(c,{action:'next',rev:1}).error);
 changeVoice(c,{action:'back',rev:2});assert.deepEqual(c.vozes,{i:0,rev:3});
});
const state=()=>({tokens:[{...ark.start,owner:'p',size:1}],me:'p',map:{cols:ark.cols,rows:ark.rows},sector:ark,table:{},campaign:{vozes:voiceView(start().vozes,false)}});
test('market route uses real collision footprint and stops adjacent',()=>{
 const s=state(),target=directions(s,s.campaign.vozes).pin,tiles=effective(ark.tiles,ark.cols,ark.walls,true);
 let p=ark.start;
 for(const q of route(s,target)){assert.ok(checkMove(tiles,ark.cols,ark.rows,p,q.x,q.y,1).ok);p=q}
 assert.equal(Math.max(Math.abs(p.x-target.x),Math.abs(p.y-target.y)),1);
});
test('fog, another floor, NPC movement, conversation and combat',()=>{
 const s=state(),v=s.campaign.vozes;
 s.map.dynamicLight=true;assert.ok(!directions(s,v).pin);assert.deepEqual(route(s,{x:62,y:53}),[]);
 s.map.dynamicLight=false;s.sector={...ark,floor:1};assert.ok(!directions(s,v).pin);
 s.sector=ark;s.tokens.push({label:'Nara',x:64,y:47,talks:true});assert.match(directions(s,v).tip,/Toque/);
 const node=()=>({dataset:{},children:[],append(a){this.children.push(a)},replaceChildren(){this.children=[]},setAttribute(){}});
 const wrap=node();globalThis.document={createElement:node,querySelector:()=>wrap};
 const mapView={},update=initVozes({mapView});update(s);
 const box=wrap.children[0];box.children[0].onclick();assert.ok(box.children.some(x=>x.textContent==='Ver destino'));
 assert.ok(!box.children.some(x=>x.textContent==='Concluir objetivo'));
 s.table.fight={};update(s);assert.ok(box.hidden&&!mapView.voices);
 s.table.fight=null;s.talk={mine:{}};update(s);assert.ok(box.hidden);
 s.talk=null;s.isGM=true;update(s);assert.ok(box.children.some(x=>x.textContent==='Concluir objetivo'));
 delete globalThis.document;
});
