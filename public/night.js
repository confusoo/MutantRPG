import { arena, camp } from './camp.js';
import { sceneOn, sceneLights } from './ark-scene.js';

// Positions on the existing paths. Torch posts are scenery, not movement blockers.
const posts = [
 [13,45],[22,44],[26,49],[33,51],[39,56],[46,53],[51,51],[56,49],[69,49],[75,46],[81,44],
 [88,40],[96,39],[102,36],[109,38],[20,35],[22,24],[28,20],[37,20],[49,19],[56,22],[64,27],
 [62,34],[69,19],[77,22],[79,29],[88,24],[97,25],[103,30],[34,31],[40,36],[47,40],[54,38],
 [74,36],[18,57],[24,60],[28,54],[34,58],[23,68],[19,74],[30,74],[37,77],[46,79],[54,80],
 [62,77],[69,78],[76,78],[82,74],[87,67],[91,59],[96,60],[104,59],[100,69],[100,49],
 [42,62],[44,70],[52,67],[54,59],[62,55],[67,54],[74,58],[78,64],[85,51],[93,45],[60,68],[65,62]
];

export function campLights(tiles, cols) {
  const sources=[];
  const add=(x,y,radius,kind,elastic=0)=>sources.push({x,y,radius,kind,elastic,phase:x*17+y*11});
  const tile=(x,y)=>tiles[y*cols+x];
  for(const [x,y] of posts) if('.,;sa"'.includes(tile(x,y))) add(x+.5,y+.12,4.7,'torch',.085);
  // Pick up custom campfires painted by the GM as well as the original ones.
  for(let i=tiles.indexOf('F');i!==-1;i=tiles.indexOf('F',i+1)){
    const x=i%cols,y=Math.floor(i/cols);
    if(x!==62||y!==37) add(x+.5,y+.65,6.6,'fire',.09);
  }
  for(const p of camp){
    if(tile(p.x,p.y)!==p.tile)continue;
    if(p.kind==='tent')add(p.x+.5,p.y+.53,1.95,'window',.045);
    if(p.kind==='stall')add(p.x+.5,p.y+.35,4,'market',.03);
  }
  // the new districts of the atlas Arca: windows, stalls, fire pits, towers
  if(sceneOn(cols,Math.floor(tiles.length/cols)))for(const [x,y,radius,kind] of sceneLights(tiles,cols))add(x,y,radius,kind,kind==='fire'?.09:kind==='torch'?.085:kind==='lamp'?.04:.03);
  const cx=arena.x+.5,cy=arena.y+.5;
  add(cx,cy,12,'arena');
  add(cx,cy-4.3,6,'arena');
  for(const side of [-1,1]){
    for(const i of [-5,-3,3,5,7]){
      const a=i*.175;
      add(cx+side*244*Math.cos(a)/32,cy+(178*Math.sin(a)-37)/32,3.8,'lamp');
    }
    for(let i=0;i<4;i++)add(cx+side*(50+14*i)/32,cy-237/32,2.1,'lamp');
  }
  return sources;
}

// Lights of any other place at night: its campfires, the props that burn or
// glow (candles, lamps, fire barrels, stoves) and the animated beacons of a
// Compêndio place. No fixed posts: those belong to the Ark's own paths.
const PROP_LIGHT={candle:[2.6,'window'],lamp:[3.8,'lamp'],firebarrel:[4.8,'fire'],stove:[2.2,'window'],ashpit:[3,'fire'],jukebox:[2,'window'],vending:[1.8,'window'],phonebooth:[2,'lamp']};
export function placeLights(tiles, cols, details=[], anim=[], level=0) {
  const sources=[];
  const add=(x,y,radius,kind,elastic=0)=>sources.push({x,y,radius,kind,elastic,phase:x*17+y*11});
  for(let i=tiles.indexOf('F');i!==-1;i=tiles.indexOf('F',i+1)) add(i%cols+.5,Math.floor(i/cols)+.65,6.6,'fire',.09);
  for(const d of details||[]){
    const l=PROP_LIGHT[d.type]; if(!l)continue;
    const [radius,kind]=l;
    add(d.x+(d.w||1)/2,d.y+(d.h||1)/2,radius,kind,kind==='fire'?.09:.04);
  }
  for(const a of anim||[]){
    if((a.level||0)!==level)continue;
    if(a.kind==='beacon')add(a.x+(a.w||1)/2,a.y+(a.h||1)/2,7,'lamp',.05);
  }
  return sources;
}

function glow(ctx,x,y,radius,center,mid){
  const g=ctx.createRadialGradient(x,y,0,x,y,radius);
  g.addColorStop(0,center);
  g.addColorStop(.45,mid);
  g.addColorStop(1,'rgba(255,135,39,0)');
  ctx.fillStyle=g;
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
}

// Light colour per kind: [core, middle] as r,g,b. Painted OVER the blue
// moonlight (a blend, not a sum), so warm light replaces the blue instead of
// adding to it: adding orange to blue made the lit ground salmon pink.
const TINT={
  arena:['255,214,140','222,160,86'],
  market:['255,200,120','214,132,58'],
  window:['255,196,112','210,124,50'],
  lamp:['255,206,130','216,138,60'],
  torch:['255,190,100','214,118,44'],
  fire:['255,184,92','220,112,38'],
};
function pool(c,s,r){
  const [core,mid]=TINT[s.kind]||TINT.torch;
  const g=c.createRadialGradient(s.x,s.y,0,s.x,s.y,r);
  g.addColorStop(0,`rgba(${core},.96)`);
  g.addColorStop(.4,`rgba(${mid},.62)`);
  g.addColorStop(.75,`rgba(${mid},.18)`);
  g.addColorStop(1,`rgba(${mid},0)`);
  c.fillStyle=g;
  c.fillRect(s.x-r,s.y-r,r*2,r*2);
}

// Horizontal runs keep the path small. Use the same line-of-sight rule as
// the server, including GM overrides. The first wall receives light.
export function lightRuns(s, cols, rows, visible) {
  const runs = [], cx = Math.floor(s.x), cy = Math.floor(s.y);
  const r = Math.ceil(s.radius);
  for (let y = Math.max(0, cy-r); y <= Math.min(rows-1, cy+r); y++) {
    let start = -1;
    const end = Math.min(cols, cx+r+1);
    for (let x = Math.max(0, cx-r); x <= end; x++) {
      if (x < end && visible(cx, cy, x, y)) {
        if (start < 0) start = x;
      } else if (start >= 0) {
        runs.push([start, y, x-start]);
        start = -1;
      }
    }
  }
  return runs;
}

export function gridAlpha(editing, dragging, fighting) {
  return editing ? .20 : dragging ? .15 : fighting ? .10 : .035;
}

// Cache moonlight and occluded pools in world coordinates. Only the small
// highlights and flame sprites flicker. No full-size screen buffer is needed.
export function nightLayer(tiles, cols, rows, visible, place = null, include = () => true) {
 // the Ark's ground has its own posts and districts; any other map, its props
 const lights = (place ? placeLights(tiles, cols, place.details, place.anim, place.level) : campLights(tiles, cols)).filter(include);
 const texture = document.createElement('canvas'), k = 6;
 texture.width = cols*k;
 texture.height = rows*k;
 const c = texture.getContext('2d');
 c.scale(k,k);
 c.fillStyle = '#34477a';
 c.fillRect(0,0,cols,rows);
 for (const s of lights) {
   s.clip = new Path2D();
   for (const [x,y,w] of lightRuns(s,cols,rows,visible)) s.clip.rect(x,y,w,1);
   c.save();
   c.clip(s.clip);
   pool(c,s,s.radius);
   c.restore();
 }
 c.globalCompositeOperation = 'lighter';
 for (const s of lights) {
   if (s.kind === 'arena' || s.kind === 'window') continue;
   const r = s.radius*.38;
   c.save();
   c.clip(s.clip);
   const g = c.createRadialGradient(s.x,s.y,0,s.x,s.y,r);
   g.addColorStop(0,'rgba(90,60,24,.55)');
   g.addColorStop(1,'rgba(90,60,24,0)');
   c.fillStyle=g;
   c.fillRect(s.x-r,s.y-r,r*2,r*2);
   c.restore();
 }
 const draw=(ctx,cell,time,view)=>{
   const x0=Math.max(0,Math.floor(view.left)), y0=Math.max(0,Math.floor(view.top));
   const x1=Math.min(cols,Math.ceil(view.right)), y1=Math.min(rows,Math.ceil(view.bottom));
   if(x1<=x0||y1<=y0)return;
   const near=(s,r)=>s.x+r>x0&&s.x-r<x1&&s.y+r>y0&&s.y-r<y1;
   ctx.save();
   ctx.imageSmoothingEnabled=true;
   ctx.globalCompositeOperation='multiply';
   ctx.drawImage(texture,x0*k,y0*k,(x1-x0)*k,(y1-y0)*k,x0*cell,y0*cell,(x1-x0)*cell,(y1-y0)*cell);
   ctx.globalCompositeOperation='screen';
   ctx.fillStyle='#07112a';ctx.fillRect(x0*cell,y0*cell,(x1-x0)*cell,(y1-y0)*cell);
   ctx.scale(cell,cell);
   for(const s of lights){
     const {x,y,kind}=s;
     if(kind==='arena'||!near(s,3.2))continue;
     const beat=Math.sin(time*.006+s.phase)*.6+Math.sin(time*.013+s.phase*.3)*.4;
     const pulse=1+beat*s.elastic;
     const flame=kind==='fire'||kind==='torch';
     const radius=kind==='fire'?2.8:kind==='window'?.72:1.55;
     ctx.save();
     ctx.clip(s.clip);
     glow(ctx,x,y,radius*pulse,flame?'#ffb32dd9':'#ffb65399','#ff661523');
     ctx.restore();
     if(!flame)continue;
     ctx.save();
     ctx.translate(x,y);
     ctx.scale(1/16,1/16);
     ctx.globalCompositeOperation='source-over';
     const box=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
     if(kind==='torch'){
       box(-1,0,3,13,'#23141b');box(-1,1,1,11,'#aa6731');box(-3,-1,7,3,'#513023');box(-2,2,5,1,'#e49342');
     }
     const h=Math.round(pulse*6);
     box(-2,-h,5,h,'#fa5726');box(-1,-h-1,3,h,'#ffb52e');
     box(Math.round(Math.sin(time*.01+s.phase)),-h-3,1,3,'#ffa426');
     box(0,-4,2,4,'#fff6b8');
     box(-2,-h-5,1,1,'#ffbc58');
     ctx.restore();
   }
   ctx.restore();
 };
 // Clip only idle animation frames. A camera, token or state change
 // always repaints the complete viewport.
 draw.clipIdle = (ctx, cell, view) => {
   ctx.beginPath();
   for (const s of lights) {
     if (s.kind === 'arena') continue;
     const r = s.kind === 'fire' ? 3.2 : s.kind === 'window' ? 1 : 1.8;
     if (s.x+r<view.left || s.x-r>view.right || s.y+r<view.top || s.y-r>view.bottom) continue;
     // Integer device pixels avoid repeated alpha blending at clip edges.
     const x = Math.floor((s.x-r-view.left)*cell);
     const y = Math.floor((s.y-r-view.top)*cell);
     const size = Math.ceil(2*r*cell)+1;
     ctx.rect(x,y,size,size);
   }
   ctx.clip();
 };
 draw.lights=lights;
 return draw;
}

// Far lights seen through the dark: with dynamic sight the camp beyond the
// player's own light is black, but a torch or a campfire still shows from
// afar as a soft glow and a speck of flame. Only light, never the ground
// around it, so nothing hidden is revealed. Drawn over the sight mask.
export function farLights(ctx,lights,cell,time,view,revealed,eye){
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(const s of lights){
    if(s.kind==='arena'&&s.radius<10)continue;
    if(revealed[Math.floor(s.x)+','+Math.floor(s.y)])continue;
    const big=s.kind==='arena', r=(big?5.5:s.kind==='fire'?2.6:s.kind==='window'?.9:1.6);
    if(s.x+r<view.left||s.x-r>view.right||s.y+r<view.top||s.y-r>view.bottom)continue;
    // Fade distant beacons in as they leave the player's radius.
    ctx.globalAlpha = eye ? Math.min(1,Math.max(0,
      (Math.hypot(s.x-eye.x,s.y-eye.y)-eye.radius+.5)/1.5)) : 1;
    if (!ctx.globalAlpha) continue;
    const a=big?.1:s.kind==='window'?.16:.22, x=s.x*cell, y=s.y*cell;
    const g=ctx.createRadialGradient(x,y,0,x,y,r*cell);
    g.addColorStop(0,`rgba(255,170,70,${a})`);
    g.addColorStop(.35,`rgba(220,110,40,${a*.45})`);
    g.addColorStop(1,'rgba(220,110,40,0)');
    ctx.fillStyle=g;ctx.fillRect(x-r*cell,y-r*cell,2*r*cell,2*r*cell);
    if(big||s.kind==='market')continue;
    // the flame (or the lit window) itself, a small warm point
    const k=s.kind==='window'?.05:.09, f=.75+.25*Math.sin(time*.011+s.phase);
    const d=ctx.createRadialGradient(x,y-.1*cell,0,x,y-.1*cell,k*2.5*cell);
    d.addColorStop(0,`rgba(255,226,150,${.85*f})`);d.addColorStop(1,'rgba(255,170,70,0)');
    ctx.fillStyle=d;ctx.fillRect(x-k*2.5*cell,y-(.1+k*2.5)*cell,k*5*cell,k*5*cell);
  }
  ctx.restore();
}
