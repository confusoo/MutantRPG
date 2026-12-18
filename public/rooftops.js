import { brush, SHEETS, sheet, streaks, windowLit, vent, solar, antenna, sandbags, waterDrum } from './ark-art.js';

// Orthographic three-quarter projection, in source pixels (16 per cell).
// Hip rafters join a raised ridge. Each course is clipped to its own slope.
export function rooftop(c,b,scale,hash) {
  const w=b.w*scale, bottom=(b.h+b.up)*scale;
  const north=Math.round((b.up-b.lift)*scale);
  const wallHeight=b.top===1 ? Math.min(42,Math.round((bottom-north)*.28)) : Math.round(b.lift*scale);
  const eave=bottom-wallHeight, depth=eave-north;
  const hip=Math.floor(Math.min(w*.32,depth*.44));
  const peak=north+Math.round(depth*.23);
  const seed=b.x*97+b.y;
  const camp=/acampamento|abrigo|barraco/i.test(b.name);
  const variant=camp ? 0 : Math.floor(hash(b.x,b.y,6)*4);
  const pen=brush(c,seed), {rect,px,oval,r}=pen;
  const ink='#241d20', wood='#654332', gold='#c49759';
  const medical=/enfermaria|hospital|clínica/i.test(b.name);
  const radio=/rádio|vigia|observatório|comando/i.test(b.name);
  const industrial=/oficina|garagem|usina|motor|fábrica/i.test(b.name);
  const stock=medical ? [0,5,2] : industrial ? [1,0,3] : [[0,1,2],[2,0,4],[5,1,0],[4,0,1]][(seed+b.roof)%4];
  const base=SHEETS[stock[0]][0];
  function poly(points,color) {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    c.closePath();
    c.fillStyle=color;
    c.fill();
  }
  function beam(x,y,u,v,size,color) {
    const n=Math.max(Math.abs(u-x),Math.abs(y-v),1);
    for(let i=0;i<=n;i++) rect(x+(u-x)*i/n,y+(v-y)*i/n,size,size,color);
  }
  function stripes(x,y,n) {
    rect(x,y,n,5,ink);
    for(let i=0;i<n-5;i+=7) beam(x+i,y+3,x+i+3,y,2,'#daa746');
  }
  // Patchwork siding, boarded openings and scavenged shutters.
  if (b.top===1) {
    rect(0,eave,w,bottom-eave,ink);
    rect(3,eave,w-6,bottom-eave-3,'#76604a');
    for(let y=eave;y<bottom-3;y+=4) rect(3,y,w-6,1,'#4c3b32');
    const bays=Math.max(1,Math.round(w/48)), width=(w-8)/bays;
    const door=b.door?.y===b.y+b.h-1 ? (b.door.x-b.x+.5)*scale : -50;
    for(let i=0;i<=bays;i++) {
      const x=Math.round(4+i*width);
      rect(x-2,eave,5,wallHeight-2,ink);
      rect(x-1,eave,3,wallHeight-3,wood);
      rect(x-1,eave,1,wallHeight-4,gold);
      if (i===bays) continue;
      const mid=x+Math.round(width/2);
      const panel=hash(seed,i,4);
      if(panel<.5) {
        sheet(pen,x+3,eave,width-4,wallHeight-6,SHEETS[panel<.22?4:0]);
        rect(x+3,eave,width-4,wallHeight-6,'#281c2055');
      }
      streaks(pen,x+4,eave,width-6,wallHeight-5,10);
      if(Math.abs(mid-door)<19 || wallHeight<24) continue;
      const y=bottom-Math.round(wallHeight*.63);
      if(panel>.8) {
        beam(x+5,bottom-10,x+width-6,eave+4,3,ink);
        beam(x+5,bottom-11,x+width-6,eave+3,2,'#a3744b');
        continue;
      }
      rect(mid-11,y-3,24,16,'#20191daa');
      windowLit(pen,mid-9,y,18,9,panel<.31);
      for(let j=-6;j<=6;j+=4) rect(mid+j,y-1,1,11,ink);
      if(panel>.3) {
        beam(mid-11,y+8,mid+9,y-2,3,ink);
        beam(mid-11,y+7,mid+9,y-3,2,'#98643f');
        rect(mid-11,y,22,2,wood);
      }
      rect(mid-11,y+10,23,2,ink);
      rect(mid-10,y+10,20,1,'#938571');
    }
    for(let j=0;j<2;j++) for(let x=2+j*4;x<w-7;x+=9) {
      rect(x,bottom-7+j*3,8,3,ink);
      rect(x,bottom-7+j*3,8,2,hash(x,seed,j)<.5?'#77635a':'#574e50');
    }
    if(door>0) {
      const high=Math.min(27,wallHeight-2);
      rect(door-10,bottom-high,20,high,ink);
      rect(door-7,bottom-high+2,14,high-2,wood);
      for(let x=-6;x<7;x+=3) rect(door+x,bottom-high+2,1,high-2,'#432929');
      rect(door-5,bottom-high+4,10,6,'#ffb94e');
      rect(door-1,bottom-high+4,2,6,wood);
      rect(door+3,bottom-9,2,2,gold);
      stripes(door-12,bottom-high-2,24);
    }
    rect(0,eave,w,6,'#24182288');
  }
  rect(0,north,w,depth,ink);
  const a=[hip,peak], d=[w-hip,peak];
  const nw=[0,north], ne=[w,north], sw=[0,eave], se=[w,eave];
  // Overlapping corrugated sheets. The flutes follow the runoff on each slope.
  function face(points,top,end,shadow,side=false) {
    c.save();
    poly(points,base);
    c.clip();
    if(side) { c.translate(0,north); c.transform(0,1,1,0,0,0); }
    const length=side?depth:w, height=side?w:end-top;
    for(let y=side?0:top; y<(side?w:end);) {
      const h=Math.min(height,26+Math.floor(r()*16));
      for(let x=-Math.floor(r()*22);x<length;) {
        const width=21+Math.floor(r()*19);
        const q=r(), index=stock[q<.68?0:q<.88?1:2];
        const [paint,dark,light]=SHEETS[index];
        rect(x,y,width,h,paint);
        for(let i=1;i<width;i+=4) {
          rect(x+i,y,1,h,dark);
          rect(x+i+1,y,1,h-1,light);
        }
        rect(x,y,width,h,q<.35?'#30272c33':'#19192717');
        rect(x,y,1,h,'#201821b0');
        rect(x,y,width,2,'#251c2299');
        rect(x,y+h-1,width,1,light);
        for(let i=3;i<width;i+=12) {
          rect(x+i,y+3,2,2,dark);
          px(x+i,y+3,'#ccc4a6');
        }
        // Oxidation spreads from fasteners and the exposed bottom seam.
        for(let k=0;k<3;k++) {
          const u=x+Math.floor(r()*(width-5)), v=y+h-2-Math.floor(r()*6);
          for(let j=0;j<9;j++) rect(u+r()*5,v+r()*3,1+r()*2,1+r()*2,r()<.5?'#893e27aa':'#46252677');
        }
        streaks(pen,x,y,width,h,3);
        x+=width;
      }
      y+=h;
    }
    c.restore();
    poly(points,shadow);
  }
  face([nw,ne,d,a],north,peak,'#231c3077');
  face([a,d,se,sw],peak,eave,'#301c1d16');
  face([nw,a,sw],north,eave,'#ffca8133',true);
  face([d,ne,se],north,eave,'#21152a88',true);
  for(const [[x,y],[u,v]] of [[nw,a],[ne,d],[a,sw],[d,se],[a,d]]) {
    beam(x-2,y-1,u-2,v-1,5,ink);
    beam(x-1,y-1,u-1,v-1,3,wood);
    beam(x-1,y-1,u-1,v-1,1,gold);
  }
  rect(0,north,w,2,ink);
  rect(0,eave-3,w,5,ink);
  rect(1,eave-3,w-2,1,gold);
  rect(1,eave-2,w-2,2,wood);
  // Salvage differs by building, but is stable across visits and zoom levels.
  if(w>=64 && depth>=54) {
    const x=Math.floor(w*.5), y=peak+Math.floor((eave-peak)*.48);

    if(medical) {
      oval(x,y,19,17,'#d7cdb5cd');
      rect(x-4,y-13,8,26,'#9b3429');
      rect(x-14,y-4,28,8,'#9b3429');
      streaks(pen,x-15,y-14,30,28,12);
    } else if(industrial || (!radio && variant===1)) {
      rect(x-16,y-8,34,19,'#21192388');
      sheet(pen,x-17,y-11,32,18,SHEETS[0]);
      vent(pen,x-13,y-8);
      vent(pen,x,y-8);
      stripes(x-17,y+4,32);
    } else if(radio || variant===2) {
      solar(pen,x-20,y-5);
      solar(pen,x+1,y-5);
      antenna(pen,x+16,y-7);
    } else {
      // A faded canvas patch pulled tight with crossed wire and old tyres.
      const u=x-22,v=y-13;
      poly([[u,v],[u+47,v-3],[u+43,v+29],[u+27,v+26],[u+19,v+31],[u+1,v+26]],'#1b151bb0');
      poly([[u,v],[u+44,v-5],[u+40,v+25],[u+23,v+22],[u+17,v+27],[u-2,v+23]],variant?'#676643':'#345758');
      poly([[u,v],[u+42,v-4],[u+11,v+6]],'#d3ca8e4d');
      poly([[u-1,v+22],[u+40,v+24],[u+26,v+17]],'#1715235e');
      beam(u-6,v-3,u+44,v+27,1,'#baa37a');
      beam(u-4,v+25,u+49,v-8,1,ink);
      for(const [tx,ty] of [[u+3,v+4],[u+36,v+19]]) {
        oval(tx+2,ty+2,6,5,'#17152080');
        oval(tx,ty,6,5,ink);
        oval(tx,ty,4,3,'#51504b');
        oval(tx,ty,3,2,'#1b1b20');
      }
    }
    if(w>134 && depth>92) {
      if(camp || variant===3) sandbags(pen,12,eave-10,4);
      if(camp || medical || variant===0) waterDrum(pen,w-24,eave-18);
    }
  }
  // Stove flue, improvised aerial, a slack cable and a torn signal pennant.
  if(w>=80 && peak>=19) {
    const x=Math.round(w*.69), y=peak+7, mast=Math.round(w*.29);
    poly([[x,y],[x+6,y-4],[x+22,y+9],[x+12,y+10]],'#1e112a66');
    rect(x-4,y-4,16,6,ink);
    rect(x,y-23,8,24,ink);
    rect(x+1,y-22,5,21,'#5d6160');
    rect(x+2,y-22,1,20,'#a4a599');
    for(const dy of [-18,-8]) rect(x-1,y+dy,10,2,'#88482f');
    rect(x-2,y-25,12,4,ink);
    rect(x-1,y-24,10,1,'#949281');
    if(w>=112 && (radio || camp || variant===3)) {
      const h=Math.min(y-1,35);
      rect(mast,y-h,3,h,ink);
      rect(mast+1,y-h,1,h,'#8e8578');
      poly([[mast,y-h+2],[mast-10,y-h+5],[mast-21,y-h+3],[mast-14,y-h+9],
        [mast-20,y-h+13],[mast-10,y-h+11],[mast,y-h+12]],'#9c3728');
      beam(mast-3,y-h+5,mast-10,y-h+9,1,'#d0b183');
      for(let i=mast+2;i<x;i++) {
        const t=(i-mast)/(x-mast);
        px(i,y-16+Math.sin(Math.PI*t)*13,ink);
      }
    }
  }
  // Side porches project from the tile containing the entrance.
  if(b.door && (b.door.x===b.x || b.door.x===b.x+b.w-1)) {
    c.save();
    if (b.door.x===b.x) { c.translate(w,0); c.scale(-1,1); }
    const y=(b.up+b.door.y-b.y)*scale;
    rect(w-17,y-5,17,21,ink);
    rect(w-14,y-3,12,16,wood);
    rect(w-12,y-2,10,15,'#241719');
    rect(w-5,y-2,3,15,'#eea44d');
    poly([[w-24,y-5],[w-13,y-17],[w,y-17],[w,y-5]],ink);
    for(let j=0;j<3;j++) rect(w-13-j*3,y-15+j*3,13+j*3,2,'#c87342');
    stripes(w-22,y-7,22);
    c.restore();
  }
}
