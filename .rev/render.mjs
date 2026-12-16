import {createCanvas} from '@napi-rs/canvas';
import {readFileSync,writeFileSync} from 'node:fs';
globalThis.document={createElement:()=>createCanvas(16,16)};
const {renderSector}=await import('/home/user/mutantrpg/public/tiles.js');
for(const env of ['cz_saurios','cz_oraculo','cz_semente','cz_fazenda']){
 const s=JSON.parse(readFileSync(`/home/user/mutantrpg/maps/${env}.json`));
 s.floors.forEach((f,i)=>{const layers=[];const c=renderSector({...s,tiles:f.tiles,details:f.details,labels:f.labels,layers});for(const l of layers)l(c.getContext('2d'),16);
 const sm=createCanvas(c.width/2,c.height/2);const x=sm.getContext('2d');x.drawImage(c,0,0,sm.width,sm.height);writeFileSync(`/tmp/rev/${env}-${i}.png`,sm.toBuffer('image/png'));});
}
