import { PROP_INFO, paintProp } from './world-art.js';

// Marks stay on the ground. Older tile-only maps use the same object models
// as authored sectors without changing the saved tiles or movement rules.
const flat = new Set(['rug','bedroll','crack','glass','debris','ashpit','rotpool','crossing','rope','wire','net','bigtree','arkbig','arklow','arkspot']);
export const legacy = {e:'table',c:'car',m:'generator',y:'barrel',g:'crate',S:'books',D:'tent',E:'antenna',u:'mushroom',j:'reeds',b:'bone'};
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
  const width=Math.max(w,h)*(['barrel','crate','tank','sack'].includes(p.type)?1.45:1.16);
  const pose=p.top?.length ? null : {id:p.type,v:p.v,width};
  return {sprite,left:p.x,top:p.y,w,h,depth:p.y+h,pose,window:p.type==='window'};
}

export function prepareObjects(sec,cols,objects) {
  const ground=[];
  for(const p of sec.details||[]) {
    if(flat.has(p.type)) ground.push(p);
    else objects.push(prop(p));
  }
  if(!sec.camp) for(let i=0;i<sec.tiles.length;i++) {
    const type=legacy[sec.tiles[i]];
    if(type) objects.push(prop({type,x:i%cols,y:Math.floor(i/cols),w:1,h:1,v:i%4}));
  }
  return ground;
}

export function objectLayer(objects) {
  objects.sort((a,b)=>a.depth-b.depth);
  const draw=(ctx,g,view)=>{
    draw.masks.length=0;
    for(const obj of objects) {
      const {sprite,left,top,w,h,depth,kind}=obj;
      if(depth<view.top-.7 || left>view.right+1 || left+w<view.left-1 || top>view.bottom+2) continue;
      if (obj.pose?.width && obj.pose.id!=='tower') {
        const half=obj.pose.width*.65, center=left+w/2;
        if(center-half>view.right+1 || center+half<view.left-1) continue;
      }
      if(obj.window && view.volume) {
        ctx.drawImage(sprite,left*g,(top-.28)*g,w*g,h*g);
        continue;
      }
      const mask = view.volume
        ? view.volume(ctx,sprite,left*g,top*g,w*g,h*g,depth*g,kind,false,obj.pose)
        : ctx.drawImage(sprite,left*g,top*g,w*g,h*g);
      if (h>=1) draw.masks.push(mask || obj);
    }
  };
  draw.masks=[];
  return draw;
}
