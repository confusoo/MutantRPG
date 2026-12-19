import { around } from './world3d/projection.js';
// Screen-space dust and edge shading stay independent of the fog buffer.
// World lights are drawn only over the visible map, before tactical labels.
function pool(ctx,x,y,r,color,strength) {
  const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color);
  gradient.addColorStop(.38,color+'70');
  gradient.addColorStop(1,color+'00');
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=strength;
  ctx.fillStyle=gradient;
  ctx.fillRect(x-r,y-r,r*2,r*2);
  ctx.restore();
}

export function atmosphere(ctx,view,now) {
  const {state,cam,g,c,night}=view;
  const fight=state.table?.fight;
  if (!fight) return;
  const w=c.clientWidth,h=c.clientHeight;
  if (!w || !h) return;
  const still=view.reducedMotion.matches;
  const seconds=still ? 0 : now/1000;
  const actor=state.tokens.find(t=>t.id===fight.active && !t.hidden);
  ctx.save();
  ctx.setTransform(c.width/w,0,0,c.height/h,0,0);
  const shade=ctx.createRadialGradient(w/2,h*.46,0,w/2,h*.46,Math.hypot(w,h)*.56);
  shade.addColorStop(0,'#00000000');
  shade.addColorStop(.48,'#11131302');
  shade.addColorStop(1,night?'#030a2085':'#110e0a71');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,w,h);
  if (actor && (actor.owner===state.me || !view.underRoof(actor.x+actor.size/2,actor.y+actor.size/2))) {
    const p=view.glidePos(actor.id,now)||actor;
    const u=g*cam.z;
    const pt=around(view,cam.x+(p.x+actor.size/2)*u,cam.y+(p.y+actor.size/2)*u);
    pool(ctx,pt.x,pt.y,
      Math.min(230,u*(1.9+.08*Math.sin(seconds*2))),night?'#83ceed':'#ffce83',.16);
  }
  if (!still) {
    const count=Math.min(64,Math.ceil(w*h/17500));
    for (let i=0;i<count;i++) {
      const t=seconds*(.45+(i%7)*.09);
      const x=(i*173.7+t*16+12*Math.sin(t+i)+20)%(w+32)-16;
      const y=h+12-(i*87.1+t*10+8*Math.cos(t+i)+10)%(h+24);
      ctx.globalAlpha=.16+.36*Math.sin(i+t)**2;
      if (!night && i%8===0) {
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(i+t);
        ctx.fillStyle=i%3?'#aeac5e':'#c88145';
        ctx.beginPath();
        ctx.ellipse(0,0,4,.5+Math.abs(Math.sin(t))*1.6,0,0,Math.PI*2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle=night?'#a6e5db':'#ffecb9';
        ctx.fillRect(x,y,1+i%2,1+i%2);
      }
    }
  }
  ctx.restore();
}

export function muzzleLight(ctx,a,ux,uy,k) {
  pool(ctx,a.x+ux*.62*a.s,a.y+uy*.62*a.s,2.1-k*.7,'#ffb43c',.68*(1-k)**2);
}

// The burst uses a stable seed per shard, gravity and drag. Coordinates in cells.
export function debris(ctx,p,ux,uy,k,kind) {
  const metal=kind==='metal', dust=kind==='dust';
  const colors=metal?['#fff5ce','#ffbd4b','#879da6']:dust?['#d4b28a','#93755f','#75644f']:['#c34b32','#852c21','#ed8c45'];
  ctx.save();
  if (!dust) pool(ctx,p.x,p.y,1.35,metal?'#8ddaff':'#ff692d',.48*(1-k)**5);
  for (let i=0;i<(dust?9:17);i++) {
    const angle=i*2.39996, speed=.45+(i*17%11)*.11;
    const vx=(ux*.64+Math.cos(angle))*speed,vy=(uy*.64+Math.sin(angle))*speed-.7;
    const t=k*(1.6-.6*k);
    const x=p.x+vx*t,y=p.y+vy*t+1.12*k*k;
    ctx.globalAlpha=(1-k)**1.4;
    ctx.fillStyle=colors[i%3];
    if (metal && i%2) {
      ctx.strokeStyle=colors[i%3];
      ctx.lineWidth=.024;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x-vx*.15,y-(vy+2*k)*.15);
      ctx.stroke();
    } else {
      const size=.03+(i%4)*.014;
      ctx.fillRect(x,y,size,size);
    }
    if (i%4===0) {
      ctx.globalAlpha=.22*(1-k);
      ctx.fillStyle='#ddc49c';
      ctx.beginPath();
      ctx.arc(p.x+vx*t*.48,p.y+vy*t*.25-.32*k,.06+.31*k,0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.restore();
}
