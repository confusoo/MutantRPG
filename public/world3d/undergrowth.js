import * as T from 'three';
import { seed, iron, zinc, rust, soot, timber } from './models.js';

// One tuft per instance. Blades splay out from a narrow base and curl
// downwind at the tip. Both sides are visible in the rotating camera.
export function tussock() {
  const vertices = [];
  function face(a,b,c) { vertices.push(...a,...b,...c,...c,...b,...a); }
  for (let j=0; j<12; j++) {
    const a=j*2.39996, x=Math.sin(a), z=Math.cos(a);
    const r=.32*seed(j,7), h=.55+.45*seed(j,13)-r*.67;
    const point=(d,y,w) => [x*d+z*w+y*y*.13,y,z*d-x*w];
    const l=point(r,0,-.039), b=point(r,0,.039);
    const m=point(r+.07,h*.61,-.025), n=point(r+.07,h*.61,.025);
    face(l,b,m); face(m,b,n); face(m,n,point(r+.22,h,0));
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.computeVertexNormals();
  return geo;
}

const margin = new Set('Tc#vBhWKtDfJQyge');
export function succession(at,s,x,y,cols,t,low) {
  const i=y*cols+x;
  const edge = margin.has(s.tiles[i-cols]) || margin.has(s.tiles[i+cols]) ||
    (x>0 && margin.has(s.tiles[i-1])) || (x+1<cols && margin.has(s.tiles[i+1]));
  const wet = t==='j' || /pantano|esp_delta/.test(s.env);
  const dry = /deserto|cratera|helldrivers/.test(s.env) || t===',';
  const ruin = /ruinas|fabricas/.test(s.env) || 'asr'.includes(t);
  const patch = seed(x>>1,y>>1,80)*.52+seed(x,y,81)*.48;
  if (patch < (edge ? .21 : t==='.' ? .74 : .45)) return;
  const colors = wet ? [0x36544a,0x597743,0x87964e] :
    dry ? [0x806039,0xb38b4c,0xcfaf6a] : [0x36472a,0x586637,0x899048];
  const count = low ? 1 : edge || wet ? 4 : 2;
  for (let j=0;j<count;j++) {
    const a=seed(x,y,91+j)*6.28, r=seed(y,x,97+j)*.39;
    const size=.32+.39*seed(x,y,119+j);
    const draw=at(x+.5+r*Math.cos(a),y+.5+r*Math.sin(a),1,1,1,a);
    draw('tussock',colors[j%3],0,-.045,0,size,size * (wet ? .92 : edge ? .68 : .41),size);
    if (!low && j===0 && (ruin || edge)) {
      draw('shade',soot,0,.001,0,.72,1,.48);
      for(let k=0;k<4;k++) {
        const w=.074+.15*seed(y,x,49+k);
        draw('stone', [0x514539,0x756b56,0x907e60,timber][k],k*.087-.14,.027,
          Math.sin(k*4)*.123,w,.06+w*.26,w*.7,.1,k);
      }
      if (ruin && patch>.57 && seed(x,y,93)>.48) {
        draw('box',rust,.04,.074,0,.43,.037,.16,0,.56,.14);
        draw('ring',iron,-.15,.087,.11,.31,.31,.14,1.28);
        draw('round',zinc,.17,.093,.13,.095,.21,.095,1.7,.34);
      } else if (wet || (!dry && patch>.64)) {
        draw('foliage',colors[1],0,.135,0,.69,.36,.58,.21,a);
      }
    }
  }
}
