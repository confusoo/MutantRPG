// Paint into the cached ground once. No new solid or interactive tiles.
import {camp,propShown,hash} from './camp.js';
export function finishGround(c,tiles,cols,rows){
 if(cols!==176||rows!==144)return;
 c.save();
 const glow=(x,y,r,a,b)=>{
   const f=c.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,a);f.addColorStop(1,b);
   c.fillStyle=f;c.fillRect(x-r,y-r,2*r,2*r);
 };
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const k=y*cols+x,t=tiles[k],h=hash(x,y)>>>0,u=x*16,v=y*16;
   if(t==='w'||t==='~'){
     const shore=tiles[k-1]!=='w'||tiles[k+1]!=='w';
     c.fillStyle=shore?'#439f932e':'#082c4359';c.fillRect(u,v,16,16);
     for(let i=0;i<3;i++){
       c.fillStyle=['#a0edcc50','#5facab44','#93b3ca20'][i];
       c.fillRect(u+((h>>>(i*5))%10),v+((h>>>(i*7))%16),2+((h>>>(i*3))%5),1);
     }
   }
   if((t===','||t===';')&&h%7===0){
     glow(u,v,31,'#1c362945','#13292700');
     for(let i=0;i<6;i++){
       let a=u+((h>>>(i*3))%15),b=v+((h>>>(i*4))%14);
       c.fillStyle='#28301c99';c.fillRect(a-1,b,4,2);
       c.fillStyle=i%2?'#8f913a':'#566730';c.fillRect(a,b-2,1,3);c.fillRect(a+1,b-1,2,1);
       if(h%17===0){c.fillStyle='#f0b858';c.fillRect(a,b-3,1,1)}
     }
   }
 }
 for(const p of camp){
   if(!propShown(p,tiles,cols))continue;
   const x=p.x*16+8,y=p.y*16+10;
   if(['tent','stall','tower','bus'].includes(p.kind)){
     c.save();c.translate(x,y);c.scale(1,.36);
     glow(9,4,50*p.size,'#100d17bc','#15101a00');c.restore();
   }
   if(p.kind==='stall'||p.kind==='fire')glow(x,y,62,'#ffb32f50','#ff911700');
 }
 // Four washes of worn paint lead the eye along the market paths.
 for(const [x,y,a] of [[56,56,0],[64,52,1],[72,55,2],[60,62,3]]){
   if(tiles[y*cols+x]!=='e')continue;
   c.save();c.translate(x*16+8,y*16+9);c.rotate((a-1)*.056);
   c.fillStyle='#2e1d1b88';c.fillRect(-18,1,37,16);
   c.fillStyle=['#24685c','#953825','#b06c21','#3b6075'][a];c.fillRect(-18,0,36,15);
   for(const i of [1,12]){c.fillStyle='#f3c781';c.fillRect(-17,i,34,1)}
   for(let j=-16;j<=16;j+=4){
     c.fillStyle='#e7b572';c.fillRect(j,6,2,2);c.fillRect(j,14,1,2+(j%3));
     c.fillStyle='#411b1b66';c.fillRect(j+1,3,1,9);
   }
   c.restore();
 }
 c.restore();
}

// On the existing trade counter, in local sprite pixels.
export function radio({line,rect,oval}){
 const ink='#1c1c23',brass='#efbd69';
 line(-19,-18,-27,-42,ink,2);line(-19,-18,-27,-42,'#e6d3ac');
 rect(-28,-44,3,3,'#ff8b38');
 rect(-23,-24,20,13,ink);rect(-22,-23,18,10,'#456263');
 rect(-21,-22,16,2,'#90a58c');rect(-19,-27,11,3,ink);rect(-18,-26,9,2,brass);
 oval(-17,-17,4,4,ink);oval(-17,-17,2,2,'#647478');
 for(let i=-20;i<=-14;i+=2)rect(i,-19,1,5,ink);
 rect(-11,-20,6,3,ink);rect(-10,-19,4,1,'#ffdd65');
 rect(-11,-16,2,2,brass);rect(-7,-16,2,2,brass);
 for(let i=0;i<3;i++)rect(-32-i*3,-43-i,1,2+i*2,'#ffe691');
 rect(3,-16,11,6,'#efdcab');for(let i=0;i<3;i++)rect(5,-15+i*2,5+i,1,'#815339');
}

export function assembly({line,rect,oval}){
 for(const side of [-1,1]){
   const x=side*43;
   line(x,-130,x,-105,'#352623',3);
   rect(x-9,-114,19,4,'#352623');rect(x-8,-114,16,2,'#e0a258');
   oval(x,-118,7,4,'#1e2125');oval(x,-119,6,3,'#8ca49b');oval(x,-120,5,2,'#3d473e');
   rect(x-4,-118,6,1,'#f1cb83');
   for(let i=0;i<6;i++){
     const u=side*(21+11*i),v=-151+Math.round(8*Math.sin(i*.62));
     line(u,v,side*(32+11*i),-151+Math.round(8*Math.sin((i+1)*.62)),'#271a1d',2);
     rect(u-3,v,7,9,'#432626');rect(u-2,v+1,5,6,'#f09832');rect(u-1,v+2,3,4,'#fff1a4');
   }
 }
}
