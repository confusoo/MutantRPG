import { arena, camp } from './camp.js';

// Positions on the existing paths. Torch posts are scenery, not movement blockers.
const posts = [
 [13,45],[22,44],[26,49],[33,51],[39,56],[46,53],[51,51],[56,49],[69,49],[75,46],[81,44],
 [88,40],[96,39],[102,36],[109,38],[20,35],[22,24],[28,20],[37,20],[49,19],[56,22],[64,27],
 [62,34],[69,19],[77,22],[79,29],[88,24],[97,25],[103,30],[34,31],[40,36],[47,40],[54,38],
 [74,36],[18,57],[24,60],[28,54],[34,58],[25,68],[21,75],[30,74],[37,77],[46,79],[54,80],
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

function glow(ctx,x,y,radius,center,mid){
  const g=ctx.createRadialGradient(x,y,0,x,y,radius);
  g.addColorStop(0,center);
  g.addColorStop(.45,mid);
  g.addColorStop(1,'rgba(255,135,39,0)');
  ctx.fillStyle=g;
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
}

// Compose a small light texture, independent of screen resolution. The map's
// opaque sight mask is applied afterwards, so no light opens unexplored cells.
export function nightLayer(tiles,cols,rows){
 const lights=campLights(tiles,cols);
 const texture=document.createElement('canvas'), k=6;
 texture.width=cols*k;texture.height=rows*k;
 const c=texture.getContext('2d');
 c.scale(k,k);
 return (ctx,cell,time)=>{
   c.globalCompositeOperation='source-over';
   c.fillStyle='#394b7b';c.fillRect(0,0,cols,rows);
   c.globalCompositeOperation='lighter';
   for(const s of lights){
     const beat=Math.sin(time*.006+s.phase)*.6+Math.sin(time*.013+s.phase*.3)*.4;
     s.pulse=1+beat*s.elastic;
     glow(c,s.x,s.y,s.radius*s.pulse,s.kind==='arena'?'#ffdf89':'#ffc058',s.kind==='arena'?'#deab63':'#b95d1d');
   }
   ctx.save();
   ctx.imageSmoothingEnabled=true;
   ctx.globalCompositeOperation='multiply';
   ctx.drawImage(texture,0,0,cols*cell,rows*cell);
   ctx.globalCompositeOperation='screen';
   ctx.fillStyle='#07112a';ctx.fillRect(0,0,cols*cell,rows*cell);
   ctx.scale(cell,cell);
   for(const s of lights){
     const {x,y,kind,pulse}=s;
     if(kind==='arena')continue;
     const flame=kind==='fire'||kind==='torch';
     const radius=kind==='fire'?2.8:kind==='window'?.72:1.55;
     glow(ctx,x,y,radius*pulse,flame?'#ffb32dd9':'#ffb65399','#ff661523');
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
}
