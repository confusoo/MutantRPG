import { PROP_INFO, paintProp } from './world-art.js';

// Marks and rugs stay flush with the ground.
const flat = new Set(['rug','bedroll','crack','glass','debris','ashpit','rotpool','crossing','rope','wire','net','bigtree','arkbig','arklow','arkspot']);
const art = new Map();
function prop(p) {
  const info=PROP_INFO[p.type] || PROP_INFO.crate;
  const w=p.w || info.w, h=p.h || info.h;
  const key=[p.type,w,h,p.v||0,...(p.top||[])].join(':');
  let sprite=art.get(key);
  if (!sprite) {
    sprite=document.createElement('canvas');
    sprite.width=w*16; sprite.height=h*16;
    paintProp(sprite.getContext('2d'),{...p,x:0,y:0},16);
    art.set(key,sprite);
  }
  const solid = info.solid && ['machine','storage','furnishing','vehicle','large'].includes(info.cat);
  return {sprite,kind:solid?'solid':'prop',left:p.x,top:p.y,w,h,depth:p.y+h,window:p.type==='window'};
}

export function prepareObjects(sec,objects) {
  const ground=[];
  for(const p of sec.details||[]) {
    if(flat.has(p.type)) ground.push(p);
    else objects.push(prop(p));
  }
  return ground;
}

export function objectLayer(objects) {
  objects.sort((a,b)=>a.depth-b.depth);
  // Merge the already sorted trees and objects without sorting the map
  // again on every animation frame.
  let cursor = 0;
  const draw=(ctx,g,view,until=Infinity)=>{
    while (cursor<objects.length && objects[cursor].depth<=until) {
      const obj=objects[cursor++];
      const {sprite,left,top,w,h,depth,kind}=obj;
      if(depth<view.top-.7 || left>view.right+1 || left+w<view.left-1 || top>view.bottom+2) continue;
      if(obj.window && view.volume) {
        ctx.drawImage(sprite,left*g,(top-.28)*g,w*g,h*g);
        continue;
      }
      const mask = view.volume
        ? view.volume(ctx,sprite,left*g,top*g,w*g,h*g,depth*g,kind)
        : ctx.drawImage(sprite,left*g,top*g,w*g,h*g);
      if (h>=1) draw.masks.push(mask || obj);
    }
  };
  draw.begin=()=>{ cursor=0; draw.masks.length=0; };
  draw.masks=[];
  return draw;
}
