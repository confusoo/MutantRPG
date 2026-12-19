// A small software 3D renderer for the table's miniatures. Coordinates are
// right, towards the viewer, up. Cache lit poses, not a WebGL context per token.
import { clothes } from './sprites.js';

const cache = new Map();
const metal=0x718189, steel=0xb3c2b9, coal=0x27232a, boot=0x49332b, brass=0xd79c43;
const paint = {
  enforcer:0x9b3925,gearhead:0x947139,stalker:0x526238,fixer:0x3f6577,doghandler:0x975236,
  chronicler:0x485c71,boss:0xa4332c,slave:0x996c4e,ghoul:0x506334,cultist:0x723e67,
  helldriver:0x92432c,morlock:0x3d5665,cannibal:0x992d21,nomad:0xc1904a,exile:0x694660,
  arkmutant:0x57634f,merchant:0xb3682e,medic:0xc5c8ae,mechanic:0xaf4829,chief:0x9c3426,
  archivist:0x5d4760,scribe:0x467483,elder:0x5c6540,oracle:0x693459,novice:0x72486e,
  trader:0x376f89,dealer:0xb14124
};
const pets = new Set(['beast','zonedog','companion','rat','zdog','zrat']);
const N=96, TAU=2*Math.PI;
function render(angle,pitch,build) {
  const c=document.createElement('canvas');
  c.width=c.height=N;
  const ctx=c.getContext('2d'), img=ctx.createImageData(N,N);
  const buffer=new Uint32Array(img.data.buffer), depth=new Float32Array(N*N).fill(-1000);
  const ca=Math.cos(angle),sa=Math.sin(angle),cp=Math.cos(pitch),sp=Math.sin(pitch);
  function point(x,y,z) {
    const d=y*ca+x*sa;
    return [48+(x*ca-y*sa)*2,79+(d*sp-z*cp)*2,d*cp+z*sp];
  }
  function triangle(a,b,c,color) {
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2];
    const r=c[0]-a[0],s=c[1]-a[1],t=c[2]-a[2];
    const det=u*s-v*r;
    if(Math.abs(det)<.001) return;
    const nx=(v*t-w*s)/det,ny=(w*r-u*t)/det;
    const n=Math.hypot(nx,ny,2);
    const diffuse=Math.max(0,(-.85*nx-1.42*ny+.93)/n);
    const rim=Math.max(0,(nx-.3*ny)/n);
    const light=.49+.72*diffuse+.28*rim;
    const channel=(v,k)=>Math.min(255,Math.round(v*light+k));
    const col=0xff000000 | channel(color>>16,6+diffuse*10) |
      channel(color>>8&255,3+rim*13)<<8 | channel(color&255,9+rim*27)<<16;
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(N-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(N-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
      const i=((x-a[0])*s-(y-a[1])*r)/det, j=((y-a[1])*u-(x-a[0])*v)/det;
      if(i<-.00001||j<-.00001||i+j>1.00001) continue;
      const z=a[2]+i*w+j*t, k=y*N+x;
      if(z>depth[k]) {depth[k]=z;buffer[k]=col;}
    }
  }
  function quad(a,b,c,d,col) {
    triangle(a,b,c,col); triangle(c,d,a,col);
  }
  function box(x,y,z,w,d,h,col) {
    const corners=[];
    for(let i=0;i<8;i++) corners.push(point(x+(i&1 ? w:-w)/2,y+(i&2 ? d:-d)/2,z+(i&4 ? h:-h)/2));
    for(const [a,b,c,d] of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])
      quad(corners[a],corners[b],corners[c],corners[d],col);
  }
  function round(x,y,z,w,d,h,col,segments=10) {
    let last;
    for(let j=0;j<=6;j++) {
      const phi=(j/6-.5)*Math.PI, ring=[];
      for(let i=0;i<=segments;i++) {
        const a=i/segments*TAU;
        ring.push(point(x+Math.cos(phi)*Math.cos(a)*w,y+Math.cos(phi)*Math.sin(a)*d,z+Math.sin(phi)*h));
        if(last&&i) quad(last[i-1],last[i],ring[i],ring[i-1],col);
      }
      last=ring;
    }
  }
  build(box,round,(a,b,c,d,col)=>quad(point(...a),point(...b),point(...c),point(...d),col));
  // Contact shade at depth discontinuities and a fine dark ink silhouette.
  for(let k=N;k<depth.length-N;k++) {
    const near=Math.max(depth[k-1],depth[k+1],depth[k-N],depth[k+N]);
    if(near<-900) continue;
    if(depth[k]<-900) buffer[k]=0xff20191a;
    else if(near-depth[k]>2) {
      for(let j=k*4;j<k*4+3;j++) img.data[j]*=.68;
    }
  }
  ctx.putImageData(img,0,0);
  return c;
}

function humanoid(id,step,box,round) {
  const coat=paint[id], mutant=['ghoul','morlock','arkmutant','cannibal'].includes(id);
  const heavy=['enforcer','chief','boss','helldriver','cannibal'].includes(id);
  const mask=['stalker','gearhead','mechanic','morlock','helldriver'].includes(id);
  const skin=mutant?0x93a954:0xc47e50;
  const strap=0x603825, trim=heavy?0xd5933f:0x96714a;
  const stride=[0,1,-1][step]||0;
  // Rucksack, rolled blanket and salvaged steel rifle.
  box(0,-5,18,14,6,14,boot);
  round(0,-6,25,8,2.4,2.6,0x89724d);
  if (heavy || mask || id==='doghandler') {
    box(-7,-5,22,2.3,2,20,metal);
    box(-7,-5,32,1.3,1.3,6,coal);
  }
  round(0,0,13,6,4.2,4,boot);
  round(0,0,19,heavy?8.3:7,5,7,coat);
  box(0,0,14,13,10,2.2,strap);
  box(0,5.3,14,3,1,2.1,brass);
  for(const side of [-1,1]) {
    const x=side*4, swing=side*stride, lift=Math.max(0,swing)*2.5;
    round(x,swing*1.6,9+lift,3,3.2,5,0x463d37);
    box(x,2+swing*3,3+lift,5.7,8,5.3,boot);
    box(x,2+swing*3,1+lift,6,8.5,1.7,coal);
    round(x,4+swing*2,7+lift,2.5,1.2,2,metal);
    const arm=side*(heavy?9:7.6);
    round(arm,-swing,19,3.2,3.6,5,coat);
    round(arm,0,22,heavy?4.7:3.6,4,3.2,heavy?metal:trim);
    box(arm,2-swing*3,15,4.9,5,5,boot);
    round(arm,3-swing*3,12,2.5,2.6,2.6,mutant?skin:0x614631);
    box(x,4.3,18,2,2,8,strap);
    box(x,5.3,16,3.5,2,3,trim);
    box(x,6.4,16,1,.6,1,brass);
  }
  round(0,0,24,7,5.5,2.7,id==='medic'?0xb52c22:heavy?coal:0x743121);
  round(0,.3,30,7.1,6.5,7.3,coat);
  round(0,4.3,29,5.7,3.3,5.3,mask?coal:skin);
  if(id==='merchant'||id==='trader'||id==='dealer') {
    round(0,0,34,10,9,1.5,brass);
    round(0,-.5,36,6.6,6,2.8,trim);
    box(0,5.6,35,10,1,1.8,strap);
    round(-9,2,16,4,4,5,0x99512a);
  } else if(heavy || mask || id==='medic') {
    round(0,0,33,7.6,7.2,4.4,coat);
    round(0,3,33,7.9,5.6,1.2,metal);
    box(0,6.9,35,3,1,3,brass);
  } else if(mutant) {
    for(let i=-1;i<=1;i++) round(i*4,0,36,1.5,3,3.3,0xabbe4f);
    round(-6,4,30,2,2,2.8,skin);
  }
  for(const side of [-1,1]) {
    const x=side*2.7;
    round(x,7,30,2.45,1.6,2.2,coal);
    round(x,8.3,30,mask?1.9:1.15,.85,mask?1.55:1,mutant?0xc1ff39:mask?0x54d8e6:0xffc252);
    round(x-.45,9,30.5,.55,.35,.55,0xfff6cf,6);
    if(mask) round(side*4,7,26,2,1.9,2,metal);
  }
  if(mask) {
    round(0,8,26.8,2.7,2,2.4,metal);
    box(0,10,26.8,3,1,2,coal);
  } else if(mutant) {
    box(0,7.4,26.7,7,1.5,2.2,coal);
    for(let x=-3;x<=3;x+=2) box(x,8.3,27,1,1,2,0xecddb1);
  } else {
    round(0,6.1,26,5,2.6,2.3,id==='elder'?steel:boot);
    box(0,7.8,28,2,1.7,1.5,skin);
  }
  if (id==='elder' || id==='oracle' || id==='cultist') {
    box(9,5,17,1.6,1.6,34,strap);
    round(9,5,35,3,3,3,id==='elder'?brass:0x9fe154);
  } else if (['scribe','archivist','chronicler'].includes(id)) {
    box(6,7,17,8,2,10,strap); box(6,8.2,17,6,1,8,0xd4b989);
    for(let i=0;i<3;i++) box(6,9,16+i*1.5,4,1,.6,boot);
  } else if (id==='gearhead'||id==='mechanic') {
    box(9,6,17,2,2,17,metal);
    for(const x of [7.3,10.7]) box(x,6,26,2,2,5,steel);
  } else if (heavy) {
    for(let i=0;i<3;i++) round(8+i*1.6,1,25,1,1,3-i*.5,steel);
    box(-9,6,17,8,2,14,metal);
    box(-9,7.5,17,6,1,11,coat);
    box(-9,8,17,5,1,2,brass);
  }
  if(id==='medic') {
    box(0,7.6,35,4,1,1.5,0xe33427);box(0,7.6,35,1.5,1,4,0xe33427);
  }
}

function animal(id,step,box,round) {
  const wild=id==='beast'||id==='zonedog'||id==='zdog', rat=id==='rat'||id==='zrat';
  const fur=rat?0x736070:wild?0x983225:0xa16a3b;
  round(0,-2,13,8,12,8,fur);
  round(0,4,16,10,7,9,fur);
  for(const s of [-1,1]) {
    for(const f of [-1,1]) {
      const swing=(step===0?0:step===1?1:-1)*s*f;
      round(s*5,f*7+swing,7,3,3.6,6,fur);
      round(s*5,f*7+swing*2+1,2,3.2,4,2,boot);
    }
    if(rat) round(s*7,6,26,4,2.5,5,0xbe817a);
    else if(wild) round(s*7,6,26,2.1,2.5,5,boot);
    else for(let j=0;j<5;j++) round(s*(5+j*.7),6,26+j*1.6,3-j*.55,2-j*.35,2,boot);
    if(wild) for(let j=0;j<3;j++) round(s*6,2-j*5,23-j,1.4,2.2,4,steel);
  }
  round(0,8,21,8.3,7.5,7.4,fur);
  if(rat) {
    for(let j=0;j<12;j++) round(6+j,-10+j*.6,5+Math.sin(j*.55)*2,1.4,1.4,1.4,0xb37468);
    round(0,14,18,4,7,3.8,0x927168);
    for(const s of [-1,1]) box(s*1.1,19,15,1.7,1.5,4,0xe9d7a4);
  } else round(0,14,18,5.5,5,4.3,0xbc8253);
  round(0,rat?20:18,20,rat?2:3.4,2,2,rat?0xc37874:coal);
  for(const s of [-1,1]) {
    round(s*4,14,23,2,1.2,1.8,coal);
    round(s*4,15,23,1,.8,1,wild?0xc7ff33:brass);
    if(wild) round(s*4,17,16,1.2,1.2,3,0xffedc1);
  }
  if(!wild&&!rat) {
    round(0,6,15,9,6.5,2,0xc52726);
    round(0,13,12,2,1,2.5,brass);
    round(0,17,14,1.8,1,2.8,0xda6658);
    for(let i=0;i<9;i++) round(4+i,-10-i*.6,14+i,2,2,2,i>6?steel:fur);
  }
}

export function miniature(id,dir,step,azimuth,elevation) {
  if(!Object.hasOwn(clothes,id)&&!pets.has(id)) return null;
  const key=[id,dir,step,azimuth,elevation].join('/');
  if(!cache.has(key)) {
    const angle=({down:0,up:Math.PI,left:1.35,right:-1.35}[dir]||0)+azimuth*.085;
    const draw=pets.has(id)?animal:humanoid;
    if(cache.size>=320) cache.delete(cache.keys().next().value);
    cache.set(key,render(angle,.47+elevation*.06,(...args)=>draw(id,step,...args)));
  }
  return cache.get(key);
}

const salvage = new Set(['crate','crates','barrel','barrels','stall','tent','table','chair','locker','cabinet','fridge','bed','counter','sack','hay','terminal','generator','battery','toolbox','car','bus','truck','tank','lamp','chest','sofa','stove','radio','archive','books','signshield','vending','jukebox','press','console','engine','artifact','water','grub','bullets','scrap']);
function scenery(id,v,box,round,face) {
  const wood=0x9e673d, oak=0x704128, rust=0xb04c29, light=0xf6be55, blue=0x386479;
  const enamel=[0xaa4b2e,0x45736b,0x8c873e,0x537283,0xb47c36,0x6a764a][v%6];
  const crate=(x,y,z,s)=>{
    box(x,y,z+s/2,s,s,s,oak);
    for(let i=-1;i<=1;i++) {
      box(x+i*s*.31,y+s*.5,z+s/2,s*.28,1,s*.92,wood);
      box(x+i*s*.31,y,z+s,s*.28,s,1,wood);
    }
    for(const a of [-1,1]) {
      box(x+a*s*.46,y,z+s*.5,1.8,s+1,s,wood);
      box(x,y+s*.54,z+s*(.5+a*.41),s,1.2,1.5,brass);
      for(const b of [-1,1]) box(x+a*s*.39,y+s*.59,z+s*(.5+b*.39),1,.8,1,coal);
    }
    face([x-s*.42,y+s*.56,z+1],[x-s*.3,y+s*.56,z+1],[x+s*.43,y+s*.56,z+s-1],[x+s*.27,y+s*.56,z+s-1],oak);
  };
  const drum=(x,y,r,h,color)=>{
    for(let i=0;i<16;i++) {
      const pt=(j,z)=>[x+Math.cos(j*TAU/16)*r,y+Math.sin(j*TAU/16)*r,z];
      face(pt(i,0),pt(i+1,0),pt(i+1,h),pt(i,h),color);
      face(pt(i,h),pt(i+1,h),[x,y,h],[x,y,h],steel);
    }
    for(const z of [1,h*.28,h*.76,h]) round(x,y,z,r+.6,r+.6,1,coal,16);
    round(x,y,h+.5,r-.6,r-.6,1,metal,16);
    round(x-r*.5,y,h+1.4,r*.16,r*.16,.6,coal);
  };
  const legs=(w,d,h)=>{
    for(const x of [-w,w]) for(const y of [-d,d]) box(x,y,h/2,2,2,h,oak);
  };
  switch(id) {
    case 'crate': case 'chest': crate(0,0,0,23); break;
    case 'crates': crate(-9,0,0,16); crate(9,0,0,16); crate(-2,-2,17,14); break;
    case 'barrel': case 'tank': drum(0,0,12,26,enamel); break;
    case 'barrels': drum(-9,-2,8,19,blue);drum(8,3,8,17,rust);break;
    case 'table': case 'counter': case 'chair': case 'bed': case 'sofa': {
      const chair=id==='chair', bed=id==='bed', h=bed?7:chair?12:15;
      const w=chair?10:17;
      legs(w-2,8,h);
      for(let j=-2;j<=2;j++) box(0,j*4,h,w*2,3.8,2,j%2?oak:wood);
      if(chair||bed||id==='sofa') box(0,-10,h+7,w*2,3,15,oak);
      if(bed||id==='sofa') {
        box(0,0,h+3,32,18,4,enamel);
        round(-10,0,h+6,5,8,2.4,0xc0ad85);
      }
      break;
    }
    case 'tent': {
      for(const a of [-1,1]) {
        for(let i=-3;i<=3;i++) {
          const y=i*3;
          face([0,y,26],[18*a,y,1],[18*a,y+3,1],[0,y+3,26],i===1?oak:enamel);
        }
        face([0,12,26],[a*18,12,1],[a*6,12,1],[0,12,18],enamel);
        box(a*17,0,1.5,2,26,2,oak);
        box(a*17,12,2,1.6,2,5,metal);
      }
      face([0,11,20],[-7,11,0],[7,11,0],[0,11,20],coal);
      box(0,0,26,2,27,2,wood);
      box(6,13,12,2,2,4,light);
      break;
    }
    case 'stall': {
      legs(14,7,26);
      box(0,4,7,31,12,12,oak);
      for(let i=-4;i<=4;i++) {
        const x=i*3.6;
        box(x,10,7,3.35,1,11,wood);
        box(x,0,27,3.7,22,1.8,i%2?enamel:0xc9a271);
        box(x,11,25,3.7,1,4,i%2?enamel:0xc9a271);
        if(Math.abs(i)<4) round(x,6,15,1.9,2,1.8,[light,0x6f9344,rust][(i+4)%3]);
      }
      box(0,3,13,35,15,2,wood);
      box(0,-9,29,36,2,2,metal);
      for(const x of [-14,14]) round(x,8,21,1.6,1.6,2.5,light);
      break;
    }
    case 'truck': case 'car': case 'bus': {
      const bus=id==='bus', h=bus?14:10;
      box(0,0,6,35,12,5,coal);
      box(0,0,9,36,13,6,enamel);
      box(bus?0:-3,0,h+3,bus?35:20,12,7,blue);
      for(let i=bus?-16:-13;i<(bus?18:8);i+=5) {
        box(i,6,h+3,1.2,1.4,7,coal);
        box(i+1,6.1,h+5,2,1,1,steel);
        box(i,6.6,9,2,1,2,oak);
      }
      box(bus?0:-3,0,h+7,bus?36:21,13,1.6,metal);
      for(const side of [-1,1]) {
        for(const x of [-11,11]) {
          round(x,side*6,4,4.4,2,4.4,coal);
          round(x,side*7.7,4,2,1,2,metal);
        }
        box(18,side*4,9,1,3,2,light);
      }
      box(18,0,6,1.5,15,2,metal);
      break;
    }
    case 'sack': case 'hay':
      round(0,0,11,13,10,12,wood);round(0,0,23,6,5,3,brass);round(0,0,21,6,5,1,oak);break;
    case 'engine': case 'generator': case 'press':
      box(0,0,3,33,21,5,coal);
      box(6,0,11,17,17,14,enamel);
      box(-8,0,10,12,16,12,metal);
      for(let i=-2;i<=2;i++) box(6+i*2.5,9,11,1.5,2,9,coal);
      for(let i=0;i<4;i++) box(-13+i*3,0,17,1.6,13,5,steel);
      box(-11,-5,22,3,4,13,rust);box(-11,-5,29,5,5,2,coal);
      round(-8,9,10,5,2,5,coal);round(-8,11,10,3,1,3,brass);
      box(6,1,20,14,11,4,rust);round(9,1,23,2,2,1,steel);
      break;
    case 'lamp':
      box(0,0,15,2,2,30,metal);box(0,0,2,11,11,4,coal);
      box(0,0,29,8,8,10,light);box(0,0,35,12,12,2,rust);break;
    case 'grub': case 'water':
      drum(0,0,11,23,id==='grub'?rust:blue);
      box(0,11,12,10,1,8,id==='grub'?brass:steel);
      if(id==='water') box(0,0,26,8,8,5,brass);
      break;
    case 'bullets':
      for(let i=-1;i<=1;i++) {
        drum(i*10,Math.abs(i)*5,4,19,brass);
        round(i*10,Math.abs(i)*5,23,3.7,3.7,7,rust);
      }
      break;
    case 'scrap':
      crate(0,0,0,18);round(-6,1,20,7,7,3,metal);box(6,2,21,6,5,14,rust);break;
    default: {
      const cabinet=['fridge','locker','cabinet','archive','books','vending','jukebox'].includes(id);
      const h=cabinet?32:21;
      box(0,0,h/2,24,17,h,cabinet?enamel:metal);
      box(0,0,h,26,19,2,steel);
      box(0,9,h*.61,20,1,h*.52,coal);
      if(id==='books'||id==='archive') {
        for(let i=-4;i<=4;i++) box(i*2,10,20,1.7,2,11+i%3,[wood,rust,blue][(i+4)%3]);
      } else if(cabinet) {
        box(0,10,h*.61,19,1,h*.5,enamel);
        box(6,11,16,2,2,6,steel);
      } else {
        box(-3,10,13,11,1,7,0x49b8a9);
        for(let i=0;i<3;i++) box(6,10,10+i*3,3,1,1.5,i===2?light:rust);
      }
      for(let i=-3;i<=3;i++) box(i*2.7,9,4,1.5,1,3,coal);
    }
  }
}

export function salvageModel(id,v,azimuth,elevation) {
  if(!salvage.has(id)) return null;
  const key=[id,v,azimuth,elevation].join(':');
  if(!cache.has(key)) {
    if(cache.size>=320) cache.delete(cache.keys().next().value);
    cache.set(key,render(azimuth*.075,.53+elevation*.05,(...args)=>scenery(id,v,...args)));
  }
  return cache.get(key);
}

// Preserve the individual markings of unusual monsters. Reconstruct the
// front surface as a mesh, bulging each connected part towards its centre.
const creatures = new WeakMap();
export function creatureModel(image,azimuth,elevation) {
  let asset=creatures.get(image);
  if(!asset) {
    const canvas=document.createElement('canvas');
    const w=canvas.width=image.naturalWidth||image.width;
    const h=canvas.height=image.naturalHeight||image.height;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    const rgba=ctx.getImageData(0,0,w,h).data;
    const dist=new Float32Array(w*h);
    for(let i=0;i<dist.length;i++) if(rgba[4*i+3]>140)
      dist[i]=1+Math.min(i%w?dist[i-1]:0,dist[i-w]||0);
    for(let i=dist.length-1;i>=0;i--)
      dist[i]=Math.min(dist[i],1+Math.min((i+1)%w?dist[i+1]:0,dist[i+w]||0));
    const surface=[];
    const scale=36/Math.max(w,h);
    const vertex=(x,y)=>{
      let sum=0;
      for(let j=y-1;j<=y;j++) for(let i=x-1;i<=x;i++)
        if(i>=0&&i<w) sum+=dist[j*w+i]||0;
      return [(x-w/2)*scale,Math.sqrt(sum*scale)*1.46,(h-y)*scale];
    };
    for(let i=0;i<dist.length;i++) if(dist[i]) {
      const x=i%w,y=Math.floor(i/w),j=i*4;
      const col=rgba[j]<<16|rgba[j+1]<<8|rgba[j+2];
      const corners=[vertex(x,y),vertex(x+1,y),vertex(x+1,y+1),vertex(x,y+1)];
      surface.push([...corners,col]);
      for(let k=0;k<4;k++) {
        const a=corners[k],b=corners[(k+1)%4];
        if(a[1]+b[1]>5) continue;
        surface.push([a,b,[b[0],-b[1],b[2]],[a[0],-a[1],a[2]],col]);
      }
    }
    asset={surface,views:new Map()};
    creatures.set(image,asset);
  }
  const key=azimuth+','+elevation;
  if(!asset.views.has(key)) {
    if(asset.views.size>=8) asset.views.delete(asset.views.keys().next().value);
    asset.views.set(key,render(azimuth*.055,.32+elevation*.05,(_,__,face)=>{
      for(const row of asset.surface) face(...row);
    }));
  }
  return asset.views.get(key);
}
