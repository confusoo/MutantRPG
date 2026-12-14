import {createCanvas} from '@napi-rs/canvas';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
globalThis.document={createElement:()=>createCanvas(16,16)};
const {renderSector}=await import('../public/tiles.js');
const {WORLD_PROPS,PROP_INFO,PROP_CATEGORIES,paintProp}=await import('../public/world-art.js');
mkdirSync('review',{recursive:true});
const catalog=JSON.parse(readFileSync('public/world/catalog.json'));
const mosaic=createCanvas(1600,Math.ceil(catalog.length/4)*340),mc=mosaic.getContext('2d');mc.fillStyle='#141b18';mc.fillRect(0,0,mosaic.width,mosaic.height);
for(let i=0;i<catalog.length;i++){
 const s=JSON.parse(readFileSync(`maps/${catalog[i].id}.json`));const layers=[];
 const canvas=renderSector({...s,camp:s.env==='arca',layers});
 for(const layer of layers)layer(canvas.getContext('2d'),16);
 writeFileSync(`review/${s.env}.png`,canvas.toBuffer('image/png'));
 const x=(i%4)*400,y=Math.floor(i/4)*340;mc.drawImage(canvas,x+8,y+30,384,290);mc.fillStyle='#e2d9bf';mc.font='18px sans-serif';mc.fillText(s.name,x+10,y+23);
}
writeFileSync('review/world-contact-sheet.png',mosaic.toBuffer('image/png'));
// every prop by category, at 3x the map's size: plain, two variants and worn
{
 const S=48,PAD=12,COLS=6,cats=PROP_CATEGORIES.map(c=>[c,WORLD_PROPS.filter(k=>PROP_INFO[k].cat===c)]);
 const cell=(k)=>Math.max(4,PROP_INFO[k].w*4+1)*S/4;
 const rowsOf=(list)=>{const out=[];let row=[],wsum=0;for(const k of list){const w=PROP_INFO[k].w*S*4+PAD*5;if(wsum+w>1560&&row.length){out.push(row);row=[];wsum=0}row.push(k);wsum+=w}if(row.length)out.push(row);return out};
 let H=20;for(const [,l] of cats){H+=34;for(const row of rowsOf(l))H+=Math.max(...row.map(k=>PROP_INFO[k].h))*S+36}
 const art=createCanvas(1600,H),ac=art.getContext('2d');ac.fillStyle='#252c27';ac.fillRect(0,0,1600,H);ac.imageSmoothingEnabled=false;
 let y=20;
 for(const [cat,list] of cats){
  ac.fillStyle='#e2d9bf';ac.font='bold 20px sans-serif';ac.fillText(cat,16,y+20);y+=34;
  for(const row of rowsOf(list)){
   let x=16;const rh=Math.max(...row.map(k=>PROP_INFO[k].h))*S;
   for(const k of row){
    const w=PROP_INFO[k].w*S;
    [0,3,6,8].forEach((v,i)=>{ac.fillStyle='#3a4038';ac.fillRect(x+i*(w+PAD)-2,y-2,w+4,PROP_INFO[k].h*S+4);paintProp(ac,{type:k,x:(x+i*(w+PAD))/S,y:y/S,v},S)});
    ac.fillStyle='#c8c0a8';ac.font='13px sans-serif';ac.fillText(k+(PROP_INFO[k].solid?' ■'.repeat(PROP_INFO[k].solid):''),x,y+rh+16);
    x+=4*(w+PAD)+PAD;
   }
   y+=rh+36;
  }
 }
 writeFileSync('review/tile-contact-sheet.png',art.toBuffer('image/png'));
}
// the permanent floors below each location, one tile per floor
{
 const below=catalog.flatMap(c=>{const s=JSON.parse(readFileSync(`maps/${c.id}.json`));return s.floors.filter(f=>f.level<0).map(f=>({s,f}))});
 const sheet=createCanvas(1600,Math.ceil(below.length/4)*340),sc=sheet.getContext('2d');sc.fillStyle='#141b18';sc.fillRect(0,0,sheet.width,sheet.height);
 below.forEach(({s,f},i)=>{
  const layers=[];const canvas=renderSector({cols:s.cols,rows:s.rows,tiles:f.tiles,details:f.details,layers});
  for(const layer of layers)layer(canvas.getContext('2d'),16);
  // crop to what is dug out, so small cellars are visible
  let x0=s.cols,y0=s.rows,x1=0,y1=0;for(let y=0;y<s.rows;y++)for(let x=0;x<s.cols;x++)if(f.tiles[y*s.cols+x]!=='X'){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  x0=Math.max(0,x0-2);y0=Math.max(0,y0-2);x1=Math.min(s.cols-1,x1+2);y1=Math.min(s.rows-1,y1+2);
  const w=(x1-x0+1)*16,h=(y1-y0+1)*16,k=Math.min(384/w,290/h);
  const x=(i%4)*400,y=Math.floor(i/4)*340;sc.drawImage(canvas,x0*16,y0*16,w,h,x+8,y+30,w*k,h*k);
  sc.fillStyle='#e2d9bf';sc.font='16px sans-serif';sc.fillText(`${s.name} · ${f.name}`,x+10,y+23);
 });
 writeFileSync('review/underground-contact-sheet.png',sheet.toBuffer('image/png'));
}
