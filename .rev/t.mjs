import {createCanvas} from '@napi-rs/canvas';
import {readFileSync} from 'node:fs';
globalThis.document={createElement:()=>createCanvas(16,16)};
const {arcLayer}=await import('/home/user/mutantrpg/public/compendium-anim.js');
const s=JSON.parse(readFileSync('/home/user/mutantrpg/maps/cz_saurios.json'));
for (const fi of [1,2]) { const f=s.floors[fi]; const L=arcLayer({...s,floor:fi,tiles:f.tiles},s.cols); console.log(fi, L && L.count); }
