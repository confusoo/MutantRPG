// Original pixel sprites. Variations change wear, trim and surface material.
export const WORLD_PROPS = ['bed','table','sink','cabinet','chair','lamp','books','radio','conveyor','generator','pipe','forklift','net','boat','reeds','pump','roots','fern','mushroom','stump','terminal','banner','chain','console','poster','bicycle','mailbox','planter','sign','photo','journal','tape','plaque','archive','window','crack','grass','stone','paper','locker','barrel','crate','bottle','cup','plate','pan','stove','fridge','toilet','bath','sofa','rug','clock','fan','vent','battery','engine','tire','helmet','toolbox','wrench','ladder','rope','candle','statue','flag','bell','cross','cage','sack','hay','scarecrow','flower','vine','bone','skull','glass','wire','antenna','satellite','gauge','valve','kettle'];
export const PROP_COUNT = new Set(WORLD_PROPS).size * 10;
export function paintProp(c,p,scale=16){
 const {type,x=0,y=0,w=1,h=1,v=0}=p;
 c.save();c.translate(x*scale,y*scale);c.scale(w*scale/16,h*scale/16);
 const palettes=[['#b59a6a','#554737'],['#8d9f8b','#364840'],['#b77f60','#5b3e31'],['#a8a4a0','#4b4d50'],['#baad85','#625747'],['#879fa5','#344952'],['#a39d63','#55592e'],['#bc8f83','#5d4140'],['#a09bab','#464352'],['#b9a39a','#66524d']];
 const [hi,lo]=palettes[v%10],r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const line=(x,y,xx,yy,col)=>{c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()};
 r(3,13,12,2,'#191d1b55');
 if(['grass','reeds','fern','roots','vine','flower','planter','hay','scarecrow'].includes(type)){
  if(type==='planter')r(3,10,10,5,lo);
  for(let i=0;i<5;i++){line(8,14,2+i*3,3+(i%3)*2,'#687849');r(1+i*3,3+(i%3)*2,3,2,i===2&&type==='flower'?hi:'#96a062')}
  if(type==='scarecrow'){r(7,1,2,14,hi);r(2,5,12,2,hi);r(5,1,6,4,lo)}
 }else if(['photo','journal','poster','paper','plaque','sign','books','archive','tape'].includes(type)){
  r(2,2,12,12,lo);r(3,3,10,10,hi);
  if(['photo','poster'].includes(type)){r(6,5,4,4,lo);r(4,9,8,3,lo)}else for(let i=0;i<3;i++)r(5,5+i*3,6-(i%2)*2,1,lo);
  if(type==='sign')r(7,13,2,3,lo);if(type==='tape'){r(4,6,3,3,lo);r(9,6,3,3,lo)}
 }else if(['terminal','radio','console','clock','gauge','television','battery'].includes(type)){
  r(1,3,14,10,lo);r(3,4,8,6,'#283e37');r(4,5,5,1,'#9cc88a');r(4,7,3,1,'#72986c');r(12,5,2,2,hi);r(3,11,10,1,hi);
  if(type==='radio'){line(12,3,14,0,hi);r(3,5,1,5,hi);r(6,5,1,5,hi)}
 }else if(['bed','sofa','bath','boat','rug'].includes(type)){
  r(2,1,12,14,lo);r(3,3,10,10,hi);r(4,3,8,3,'#d0c7ac');r(4,8,8,4,lo);if(type==='boat'){r(1,1,3,3,'#485558');r(12,12,3,3,'#485558')}
 }else if(['sink','toilet','plate','cup','bottle','pan'].includes(type)){
  r(3,4,10,10,hi);r(5,6,6,6,lo);r(7,1,2,5,hi);if(type==='bottle'){r(3,4,3,10,'#35594f');r(10,4,3,10,'#35594f')}
 }else if(['window','net','cage','glass'].includes(type)){
  r(1,1,14,13,lo);r(2,2,12,11,'#6e969766');for(let i=3;i<14;i+=4){r(i,2,1,11,hi);r(2,i,12,1,hi)}
 }else if(['pipe','chain','rope','wire','ladder','antenna','valve'].includes(type)){
  r(6,0,3,16,lo);r(7,0,1,16,hi);for(let y=2;y<16;y+=4)r(3,y,9,2,hi);if(type==='valve'){r(3,5,10,6,lo);r(5,7,6,2,hi)}
 }else if(['lamp','candle','bell','fan','satellite'].includes(type)){
  r(7,6,2,9,lo);r(4,13,8,2,lo);r(4,2,8,5,hi);r(6,2,4,3,'#ead28b');
 }else if(['mushroom','stone','stump','bone','skull','crack'].includes(type)){
  if(type==='crack'){line(2,1,9,6,lo);line(9,6,6,11,lo);line(6,11,14,15,lo)}else{r(5,8,6,6,lo);r(3,4,10,6,hi);r(5,2,6,2,hi);r(6,5,2,2,lo)}
 }else if(['bicycle','tire','forklift','engine','conveyor'].includes(type)){
  r(1,10,4,5,lo);r(11,10,4,5,lo);line(3,12,8,5,hi);line(8,5,13,12,hi);line(3,12,13,12,hi);r(5,4,6,4,hi);
  if(type==='conveyor')for(let i=1;i<15;i+=3)r(i,2,2,11,hi);
 }else if(['banner','flag','cross','statue'].includes(type)){
  r(2,1,2,14,hi);r(4,2,10,8,lo);r(8,3,2,6,hi);r(6,5,6,2,hi);
 }else{
  r(2,3,12,11,lo);r(3,3,10,3,hi);r(3,8,10,1,hi);r(5,10,2,2,hi);r(10,10,2,2,hi);
  if(type==='table'||type==='chair'){r(3,12,2,4,lo);r(11,12,2,4,lo)}
 }
 // Permanent small scratches, independent of render timing.
 r(3+(v*3)%9,4+(v*7)%8,2,1,'#d9cdb344');c.restore();
}
export function drawDetails(ctx, details, scale=16){for(const p of details||[])paintProp(ctx,p,scale)}
export function drawRoofs(ctx,buildings,g,tokens,isGM){
 for(const b of buildings||[]){
  const inside=tokens.some(t=>t.x>b.x&&t.x<b.x+b.w&&t.y>b.y&&t.y<b.y+b.h);
  if(inside||isGM)continue;
  ctx.fillStyle=['#635848','#576261','#705348'][b.roof%3];ctx.fillRect(b.x*g,b.y*g,b.w*g,b.h*g);
  ctx.strokeStyle='#282d2a88';ctx.lineWidth=g*.06;
  for(let y=b.y+1;y<b.y+b.h;y++) {ctx.beginPath();ctx.moveTo(b.x*g,y*g);ctx.lineTo((b.x+b.w)*g,y*g);ctx.stroke()}
 }
}
