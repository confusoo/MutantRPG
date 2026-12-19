// Voxel trees. Each slice is a horizontal cross-section, bottom to top.
// Cache the wood and leaf geometry, project each elevation separately.
const models = new Map();
const foliage = [
  ['#152524','#263c30','#435632','#657836','#9b9d44','#d4c660'],
  ['#151e23','#203630','#315145','#4d7050','#849646','#b5bb66'],
  ['#271c22','#482928','#783c23','#ae5524','#da842e','#f3be58']
];
const bark = ['#19171b','#302123','#53362b','#865539','#bc8651','#dfb66a'];

function treeModel(seed, dead) {
  const key = seed + (dead ? 10 : 0);
  if (models.has(key)) return models.get(key);
  let state = 4289 + seed;
  const rand = () => (state = Math.imul(1664525,state)+1013904223 >>> 0) / 4294967296;
  const leaves = foliage[seed===5 ? 2 : seed%2];
  const slices = [];
  function blob(x,y,z,rx,ry,rz,palette) {
    for (let h=Math.max(0,Math.ceil(z-rz)); h<=z+rz; h++) {
      if (!slices[h]) {
        const c = document.createElement('canvas');
        c.width = c.height = 48;
        slices[h] = c;
      }
      const ctx = slices[h].getContext('2d');
      for (let j=Math.floor(y-ry); j<=y+ry; j++) for (let i=Math.floor(x-rx); i<=x+rx; i++) {
        const a=(i-x)/rx, b=(j-y)/ry, d=(h-z)/rz;
        const rough = palette===bark ? 0 : rand()*.39;
        if (a*a+b*b+d*d > 1-rough) continue;
        const light = 2.2-a*1.6-b*.7+d*1.9+(rand()-.5)*1.5;
        ctx.fillStyle = palette[Math.max(0,Math.min(5,Math.floor(light)))];
        ctx.fillRect(i+24,j+24,1,1);
      }
    }
  }
  function limb(x,y,z,u,v,w,r) {
    const n = Math.ceil(Math.hypot(u-x,v-y,w-z));
    for (let i=0;i<=n;i++) {
      const t=i/n, s=r*(1-.72*t)+.55;
      blob(x+(u-x)*t,y+(v-y)*t,z+(w-z)*t,s,s,1.3,bark);
    }
  }
  const bend=rand()*6-3;
  limb(0,0,0,bend,1,29,3.3);
  limb(bend,1,29,-bend,0,37,1.5);
  for (let i=0;i<8;i++) {
    const theta=i*2.4+seed, a=Math.cos(theta), b=Math.sin(theta);
    limb(0,0,4,a*6,b*5,0,1);
    const z=13+2*i, r=13-i+rand()*2;
    const x=a*r, y=b*r*.76;
    limb(bend*z/29,0,z,x*.8,y*.8,z+4,2);
    limb(x*.8,y*.8,z+4,x,y,z+11,1.2);
    limb(x*.8,y*.8,z+4,x-b*4,y+a*4,z+7,1);
    if (!dead) {
      blob(x,y,z+10,7,6,6,leaves);
      for (let j=0;j<5;j++) blob(x+rand()*11-5,y+rand()*9-4,z+10+rand()*7,4,4,4,leaves);
    } else if (i%3===0) blob(bend*z/29-2,-1,z,3,2,1.4,foliage[2]);
  }
  // Flatten only the distant silhouette for the overview.
  const far=document.createElement('canvas');
  far.width=48; far.height=72;
  const ctx=far.getContext('2d');
  slices.forEach((c,h)=>ctx.drawImage(c,0,24-h*.55));
  // Batch nearby elevations for crowded views. Preserve their internal
  // vertical offsets so the branches still connect across slab boundaries.
  const slabs=[];
  for(let i=0;i<slices.length;i+=5) {
    const slab=document.createElement('canvas');
    slab.width=48; slab.height=52;
    const c=slab.getContext('2d');
    slices.slice(i,i+5).forEach((layer,h)=>c.drawImage(layer,0,4-h));
    slabs[i]=slab;
  }
  const model={slices,slabs,far};
  models.set(key,model);
  return model;
}

export function forest(sec,cols) {
  const trees=[];
  let cutaway;
  function plant(x,y,size,dead) {
    const hash=Math.imul(x+19,73856093)^Math.imul(y+71,19349663);
    trees.push({x:x+size/2,y:y+size*.72,dead,seed:(hash>>>0)%6,
      scale:(.71+((hash>>>8)&255)/740)*Math.sqrt(size)});
  }
  for(let i=0;i<sec.tiles.length;i++) {
    const ch=sec.tiles[i];
    if(ch==='T'||ch==='t') plant(i%cols,Math.floor(i/cols),1,ch==='t');
  }
  for(const p of sec.details||[]) if(p.type==='bigtree') plant(p.x,p.y,p.w||2,false);
  trees.sort((a,b)=>a.y-b.y);
  return (ctx,g,v,unit,pitch,time,focus,objects)=>{
    const visible=[];
    for(const t of trees) {
      if(t.y>v.bottom+6) break;
      if(t.y<v.top-1 || t.x<v.left-2.7 || t.x>v.right+2.7) continue;
      visible.push(t);
    }
    const compact=visible.length>36 || unit<48 || (v.right-v.left)*unit<640;
    const masks=[];
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.fillStyle='#100e19a3';
    for(const {x,y,scale:s,dead} of visible) {
      ctx.beginPath();
      ctx.ellipse(x*g,y*g,.54*s*g,.28*s*g,0,0,Math.PI*2);
      ctx.fill();
      if(unit>10) {
        ctx.save();
        ctx.translate(x*g,y*g);
        ctx.transform(.9,.38,-.3,.55,0,0);
        const shade=ctx.createRadialGradient(s*g,0,0,s*g,0,s*g*1.5);
        shade.addColorStop(0,dead?'#19101a66':'#12121caa');
        shade.addColorStop(1,'#100d1900');
        ctx.fillStyle=shade;
        ctx.fillRect(-g,-2*g,5*g,4*g);
        ctx.restore();
      }
    }
    const cx=(v.left+v.right)/2,cy=(v.top+v.bottom)/2;
    for(const {x,y,scale,seed,dead} of visible) {
      objects?.(ctx,g,v,y);
      const {far,slices,slabs}=treeModel(seed,dead);
      const u=scale/16;
      if(unit<16 || !pitch) {
        ctx.drawImage(far,(x-24*u)*g,(y-48*u)*g,48*u*g,72*u*g);
        continue;
      }
      const gust=Math.sin(time*.0019+x*.49+y*.23)*.038+Math.sin(time*.003+x*.31)*.018;
      // Height reduces camera distance. The same transform is used for
      // occlusion so a moving crown only hides pixels directly behind it.
      const focal=Math.max(12,(v.bottom-v.top)*2.8);
      const paint=(c,g)=>{
        const layers = compact ? slabs : slices;
        layers.forEach((layer,h)=>{
          const z=h*u, k=1/(1-z*pitch/focal);
          const sx=cx+(x-cx)*k+gust*z*z*.32;
          const sy=cy+(y-cy-z*(.55+.47*pitch))*k;
          const r=24*u*k;
          const extra=(layer.height-48)*u*k;
          c.drawImage(layer,(sx-r)*g,(sy-r-extra)*g,2*r*g,(2*r+extra)*g);
        });
      };
      const open=focus && Math.abs(focus.x-x)<1.1*scale && focus.y<y && focus.y>y-3.6*scale;
      const silhouette=(c,g)=>{
        // Fade the whole tree once, not every overlapping slice.
        if (!cutaway) {
          cutaway=document.createElement('canvas');
          cutaway.width=256; cutaway.height=384;
        }
        const buffer=cutaway.getContext('2d');
        buffer.setTransform(1,0,0,1,0,0);
        buffer.clearRect(0,0,256,384);
        buffer.translate(128-x*40,300-y*40);
        buffer.imageSmoothingEnabled=false;
        paint(buffer,40);
        c.drawImage(cutaway,(x-3.2)*g,(y-7.5)*g,6.4*g,9.6*g);
      };
      if (open) {
        ctx.save();
        ctx.globalAlpha=.27;
        silhouette(ctx,g);
        ctx.restore();
        continue;
      }
      paint(ctx,g);
      masks.push({left:x-2.8,top:y-7,w:5.6,h:8,depth:y+.22,foliage:true,paint:silhouette});
    }
    ctx.restore();
    return masks;
  };
}
