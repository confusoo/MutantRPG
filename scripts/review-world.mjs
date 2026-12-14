import {createCanvas} from '@napi-rs/canvas';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
globalThis.document={createElement:()=>createCanvas(16,16)};
const {renderSector}=await import('../public/tiles.js');
const {WORLD_PROPS,paintProp}=await import('../public/world-art.js');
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
const art=createCanvas(640,Math.ceil(WORLD_PROPS.length/10)*80),ac=art.getContext('2d');ac.fillStyle='#252c27';ac.fillRect(0,0,art.width,art.height);
WORLD_PROPS.forEach((type,i)=>{paintProp(ac,{type,x:(i%10)*2,y:Math.floor(i/10)*2.5,v:i%10},32)});
writeFileSync('review/tile-contact-sheet.png',art.toBuffer('image/png'));
