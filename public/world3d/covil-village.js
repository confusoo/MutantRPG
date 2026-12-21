// Mãe-Casco's above-water settlements. The shelters follow the saved wall and
// door footprints. Each one has its own removable upper shell, so entering a
// room also clears the obstructions from the eaves and the hanging nets.
import { heightAtCell } from '../saurian-height.js';
import { Batch } from './batch.js';
import { seed, timber, oak, iron, zinc, brass, rust } from './models.js';

const ink = 0x18202a, tar = 0x392937, bark = 0x573630, hide = 0x995634;
const sea = 0x1e5254, jade = 0x398782, tide = 0x69ada0, ivory = 0xffe6ae, bone = 0xd7b67e;
const rope = 0xc98d4f, flame = 0xf55c23, sun = 0xffcf61, amber = 0xf69735, red = 0xb03224;
const sides = [-1, 1], half = Math.PI / 2;

// Place a cut plank or a cable along a pair of endpoints, local +Z forward.
function span(d, color, a, b, w, h = w) {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
  d('box', color, a[0]+x/2, a[1]+y/2, a[2]+z/2, w, h, Math.hypot(x,y,z)+.025,
    -Math.atan2(y,Math.hypot(x,z)), Math.atan2(x,z));
}

function lamp(d, x, y, z) {
  d('round', ink, x,y,z,.22,.35,.22);
  d('glow', sun, x,y,z,.21,.23,.21);
  d('cone', brass, x,y+.2,z,.33,.15,.33);
  d('round', rust, x,y-.17,z,.3,.06,.3);
  for (const i of sides) d('box', bark, x+i*.089,y,z+.11,.027,.29,.03);
}

// A ribbed snout and swept horns repeat on the village roofs and bone shrine.
function mask(d, x, y, z, k) {
  d('ball', bone, x,y,z,1.42*k,1.19*k,.81*k);
  d('stone', ivory, x,y-.17*k,z+.31*k,.97*k,.68*k,1.12*k,-.23);
  for (const i of sides) {
    d('stone', tar, x+i*.37*k,y+.07*k,z+.33*k,.49*k,.44*k,.34*k,0,0,i*.3);
    d('glow', amber, x+i*.37*k,y+.07*k,z+.474*k,.088*k,.17*k,.047*k);
    d('box', ivory, x+i*.36*k,y+.31*k,z+.35*k,.66*k,.17*k,.23*k,0,0,i*.31);
    d('stone', bark, x+i*.13*k,y-.25*k,z+.79*k,.114*k,.11*k,.12*k);
    d('cone', ivory, x+i*.36*k,y-.51*k,z+.39*k,.18*k,.45*k,.17*k,Math.PI,0,i*.09);
    d('cone', bone, x+i*.81*k,y+.35*k,z,.52*k,1.33*k,.45*k,-.15,0,-i*1.12);
    d('cone', ivory, x+i*1.28*k,y+.85*k,z-.15*k,.31*k,.96*k,.3*k,-.3,0,-i*.38);
    d('round', red, x+i*1.14*k,y+.55*k,z-.07*k,.33*k,.19*k,.35*k,-.21,0,-i*.76);
  }
}

function standard(d, x, y, z, color) {
  d('round', bark, x,y+.88,z,.09,1.83,.09);
  d('cone', ivory, x,y+1.93,z,.16,.34,.16);
  // Ragged silk caught in the same sea wind at each camp.
  for (let i=0; i<8; i++) {
    const h = .66-i*.042-(i===6 ? .11 : 0), t = z+.09*Math.sin(i*1.3);
    d('box', i===3 ? amber : color, x+.08+i*.18,y+1.67-h*.5-.028*i,t,.19,h,.064,0,.26*Math.cos(i));
  }
}

// Draped strips form two pitched faces, with taller ends on the reed houses.
// The near gable and both eaves have individual weathered board ends.
function shelter(world, s, b, low) {
  const { x, y, w, h } = b;
  const cx = x+w/2, cz = y+h/2;
  const pirate = x===44, lookout = x===2, matriarch = x===52;
  const hut = !lookout && !pirate;
  const palette = matriarch ? [0x4e3734,0x794435,0x864032,0x91543e,0x664337] :
    pirate ? [0x272739,0x403446,0x574042,0x3e3344,0x292c3c] :
    lookout ? [iron,sea,0x597671,0x758580,0x436669] : [0x2a3d39,0x384f45,0x355452,0x54675b,0x505547];
  const accent = hut ? (matriarch ? 0x4f7064 : 0x764339) : pirate ? 0x873f31 : rust;
  const roof = new Batch(world.kit);
  roof.at(cx,heightAtCell(s,Math.floor(cx),Math.floor(cz)),cz);
  const d = roof.put.bind(roof);
  const top = 1.77, rise = matriarch ? 2.45 : lookout ? .91 : 1.75;
  const profile = (u, t) => top + rise*t*(hut ? .32+.68*t : pirate ? .4+.6*t : 1)
    + (hut ? .89 : .15)*t*(u/(w*.5))**4;
  const count = 2*w, width = (w+.44)/count;
  const edge = h/2+.24;
  const runs = hut ? 4 : pirate ? 3 : 2;
  for (let i=0; i<count; i++) {
    const u = (i-count/2+.5)*width;
    const r = seed(x,i,41);
    const current = i===1 || i===count-2 || (pirate && i%5===1) ? accent : palette[Math.floor(5*r)];
    for (const side of sides) {
      const eave = side*(edge+r*.22);
      let a = [u,top,eave];
      for (let j=1; j<=runs; j++) {
        const t = j/runs;
        const end = [u,profile(u,t),eave*(1-t)];
        const patch = seed(i,j,side+x);
        const color = j===1 && i%4===0 ? accent : patch>.91 ? (hut ? hide : rust)
          : j===1 && patch<.45 ? 0x494837 : current;
        span(d,color,a,end,width+.045,hut && Math.abs(u)>w*.33 ? .27 : .13);
        if (i%4===0 || i===count-1) {
          span(d,hut ? bone : ink,[u,a[1]+.09,a[2]],[u,end[1]+.09,end[2]],.084);
        } else if (!low && patch>.63) {
          const v = u+width*.28;
          span(d,patch>.84 ? rope : bark,[v,a[1]+.085,a[2]],[v,end[1]+.085,end[2]],.044);
        }
        a = end;
      }
      d('box', bark, u,top-.12,eave-side*.22,width+.04,.2,.24);
      d('box', i%4===0 ? amber : accent, u,top-.16,eave,width-.02,.34+r*.12,.071,side*.14);
      if (hut) d('cone', i%2 ? bone : ivory, u,top-.38,eave,.146,.35+.29*r,.17,Math.PI);
      if (!low && i%3===1) {
        for (const j of sides) d('box', sun, u+j*.069,top-.19,eave+side*.05,.059,.21,.035,0,0,j*.63);
      }
    }
    d('round',bark,u,profile(u,1)+.09,0,.26,width+.08,.26,0,0,half);
    if (hut) {
      d('cone',i%3 ? bone : red,u,profile(u,1)+.32,0,.29,.42+r*.5,.23,0,0,.27);
    } else if (i%4===0) {
      d('round',rope,u,profile(u,1)+.09,0,.31,.095,.32,0,0,half);
    }
  }
  for (const i of sides) {
    const u = i*(w/2-.14), crest = profile(u,1);
    for (let j=0; j<2*h; j++) {
      const v = (j-h+.5)*.5;
      const cap = profile(u,1-Math.abs(v)/edge);
      d('box', j%3 ? bark : timber, u,(top+cap)/2-.11,v,.17,cap-top+.29,.503);
    }
    for (const sign of sides) {
      span(d,oak,[u+i*.13,top,-sign*edge],[u+i*.13,crest-.11,0],.115,.11);
      if (hut) d('cone',bone,u+i*.42,crest+.45,sign*.15,.35,1.47,.34,sign*.15,0,-i*.61);
    }
    d('round',ink,u+i*.15,top+.39,0,.79,.11,.79,0,0,half);
    d('ring',brass,u+i*.21,top+.39,0,.91,.91,.41,0,half);
    d('box',accent,u+i*.26,top+.39,0,.08,.54,.11);
  }
  if (hut) {
    const face = edge*.56, yFace = profile(0,.44);
    mask(d,0,yFace+.42,face,matriarch ? 1.22 : .91);
  } else if (pirate) {
    standard(d,-1.31,profile(-1.31,1),0,red);
    // Crossed ivory oars over a black canvas patch.
    for (const i of sides)
      span(d,ivory,[-i,profile(0,.17)+.18,edge*.83],[i,profile(0,.76)+.19,edge*.24],.19,.13);
  } else {
    const a = -w*.28, r = profile(a,1);
    d('round',iron,a,r+1.17,0,.13,2.77,.13);
    for (let i=0; i<5; i++) d('box',zinc,a,r+2.42-i*.25,0,.64+i*.26,.062,.071);
    d('glow',flame,a,r+2.56,0,.12,.17,.12);
    d('box',rust,1,r-.02,1.39,1.22,.079,1.8,.22,.09);
  }
  const group = roof.seal();
  const material = world.paint.finish(world.kit.matte.clone());
  material.alphaHash = true;
  group.userData.privateMaterial = material;
  for (const mesh of group.children) mesh.material = material;
  world.land.add(group);
  // Only the ground floor rectangle counts for this roof, even in old saves.
  world.roofs.push({group,material,b:{...b,hs:'1'.repeat(w*h)}});
}

function wall(d,x,z,kind,outer,low) {
  const q = seed(x,z,10), pirate = kind==='h', timberWall = kind==='W';
  const h = outer ? 1.73 : .88;
  d('box',tar,0,h*.5,0,1.01,h,.35);
  d('box',ink,0,.12,0,1.02,.24,.52);
  if (timberWall) {
    for (let i=-1; i<=1; i++) {
      const v = seed(x,z,i), height = h+v*.17;
      d('box',[bark,timber,hide,oak][Math.floor(v*4)],i*.32,height*.5,0,.31,height,.39+v*.06,0,.043*i,.04*i);
    }
    for (const i of sides) {
      d('box',bark,0,h*.43,i*.241,1.03,.12,.075,0,0,.05);
      d('box',sea,0,h*.35,i*.23,1,.069,.061);
    }
  } else {
    d('box',pirate ? (q>.46 ? red : rust) : (q>.44 ? sea : iron),0,h*.5,0,.957,h,.38);
    if (!low) for (let j=0; j<5; j++) d('box',q>.5 ? hide : iron, .19*j-.4,h*.51,0,.052,h*.92,.428);
    d('box',pirate ? tar : rust,0,h*.37,0,1,.16,.45);
  }
  if (q>.48) {
    d('round',bark,.41,h*.53,0,.19,h*1.15,.22,0,0,.029);
    d('round',rope,.4,h*.41,0,.26,.16,.51);
  }
  d('box',oak,0,h+.016,0,1.02,.11,.48);
}

function entrance(d, hut, pirate) {
  for (const i of sides) {
    d('round',bark,i*.91,.92,0,.24,1.94,.27,0,0,i*.05);
    for (const y of [.23,1.51]) d('round',rope,i*.91,y,0,.3,.13,.31);
    if (hut) d('cone',ivory,i*1.09,2.1,0,.22,.96,.29,0,0,-i*.45);
  }
  d('box',tar,0,1.73,0,2.49,.18,.27);
  d('canopy',pirate ? red : jade,0,1.68,.56,2.42,.09,1.11,.16);
  for (let i=-3; i<=3; i++) d('cone',i%2 ? amber : ivory,i*.29,1.48,1.11,.12,.27,.11,Math.PI);
  lamp(d,.83,1.18,.37);
  for (const z of [-.29,.02,.33]) d('box',oak,0,.027,z,1.74,.043,.19);
}

// The lantern hangs off the remaining north wall of Farol Partido, keeping
// the walkable centre and the broken southern doorway clear.
function beacon(d) {
  for (const i of sides) {
    span(d,iron,[i*.72,1.69,-1.92],[i*.63,2.85,.22],.19,.25);
    span(d,rust,[i*.69,2.73,-1.92],[i*.69,2.73,.41],.14,.12);
  }
  d('round',ink,0,2.91,0,2.68,.29,2.68);
  d('round',rust,0,3.04,0,2.71,.12,2.71);
  d('round',zinc,0,3.13,0,2.52,.11,2.52);
  d('round',sea,0,3.25,0,1.62,.26,1.62);
  d('round',brass,0,3.4,0,1.48,.08,1.48);
  for (let j=0; j<10; j++) {
    const a = j*Math.PI/5, x = Math.sin(a), z = Math.cos(a);
    d('round',ink,x*.68,3.82,z*.68,.066,1,.066);
    if (j===2 || j===3) continue;
    d('round',iron,x*1.26,3.46,z*1.26,.056,.73,.056);
    const b = a+Math.PI/10;
    d('box',rust,1.2*Math.sin(b),3.79,1.2*Math.cos(b),.8,.069,.061,0,b);
  }
  for (let j=0; j<5; j++) {
    const k = .62-.05*Math.abs(j-2);
    d('glow',j%2 ? sun : 0xffffb3,0,3.51+j*.13,0,k,.11,k);
  }
  d('round',ink,0,4.29,0,1.8,.14,1.8);
  d('cone',red,0,4.69,0,1.81,.68,1.81);
  d('round',brass,0,5.08,0,.39,.22,.39);
  d('round',ink,0,5.48,0,.08,.72,.08,0,0,.13);
  d('ring',amber,-.07,5.73,0,.33,.33,.14,0,.41);
}

function beaconWall(d,x,z,low) {
  const high = z===22 && x>104 && x<108;
  const h = high ? 2.98 : .32+seed(x,z)*1.58;
  d('box',iron,0,h*.5,0,.99,h,.92);
  d('box',0xd3c196,0,h*.57,0,1,h*.67,.95);
  d('box',red,0,h*.33,0,1.03,h*.21,.98);
  d('box',tar,0,h*.19,0,1.02,.06,.98);
  if (high) {
    d('box',red,0,h-.51,0,1,.68,.97);
    d('box',zinc,0,h+.03,0,1.04,.16,1.02);
  } else {
    d('stone',0xb7af8e,.04,h,-.09,.94,.55,.88,.36,x);
    if (!low) for (const i of sides) d('round',rust,i*.22,h+.16,0,.051,.77,.049,0,0,i*.22);
  }
}

function tent(d, pirate) {
  d('shade',ink,0,.007,0,1.72,1,1.32);
  d('box',ink,0,.072,0,1.08,.14,1.08);
  for (const i of sides) {
    for (let j=0; j<3; j++) {
      const z = (j-1)*.39;
      const cloth = pirate ? (j===2 ? red : tar) : (j===2 ? amber : sea);
      span(d,cloth,[i*.68,.07,z],[0,1.22,z],.41,.066);
    }
    span(d,rope,[i*.64,.09,.63],[0,1.25,.63],.055);
    d('cone',bark,i*.71,.17,.64,.12,.43,.13);
  }
  d('box',bark,0,1.24,0,.087,.11,1.53);
  d('cone',tar,0,.58,-.38,1.22,1.17,.23);
  d('roll',rust,-.32,.19,.16,.28,.18,.65);
}

function hearth(d, low) {
  d('shade',ink,0,.009,0,1.98,1,1.7);
  d('round',tar,0,.053,0,1.37,.11,1.37);
  for (let j=0; j<10; j++) {
    const a=j*Math.PI/5;
    d('stone',j%2 ? 0x726256 : iron,Math.sin(a)*.71,.13,Math.cos(a)*.71,.53,.34,.41,0,a,.13);
    d('round',bark,Math.sin(a)*.24,.32,Math.cos(a)*.24,.14,.95,.15,-.97,a);
    const h = .46+.55*seed(11,j);
    d('cone',j%2 ? amber : flame,.27*Math.sin(a),h*.5+.14,.26*Math.cos(a),.34,h,.36,.19,a);
    if (!low) d('glow',sun,.27*Math.sin(a),.77+seed(j,6)*.68,.19*Math.cos(a),.044,.083,.05);
  }
  d('glow',0xffd553,0,.57,0,.41,.76,.41,0,.9,.13);
  d('glow',0xfff198,.04,1,0,.18,.33,.17,.09,.42,-.33);
  for (const i of sides)
    span(d,bark,[i*.84,0,-.2],[0,1.62,-.13],.083);
  d('round',ink,0,1.29,-.13,.052,.56,.052);
  d('ball',iron,0,1.11,-.13,.58,.47,.59);
  d('round',ink,0,1.23,-.13,.54,.11,.54);
}

// Tile-level furniture can also be inspected. Returning the actual model
// height lets the same selection ray reach both short objects and tall poles.
function boneShrine(d) {
  d('shade',ink,0,.008,0,1.31,1,1.15);
  d('stone',iron,0,.25,0,1.09,.64,1,.33);
  d('round',tar,0,1.53,0,.34,3.12,.34);
  for (let i=0; i<7; i++) {
    const y = .4+i*.26;
    d('round',i%3===0 ? red : rope,0,y,0,.43,.12,.43);
    if (i<2) continue;
    for (const j of sides) {
      d('cone', bone,j*(.21+.043*i),y+.08,.025,.146,i*.14+.22,.15,0,0,-j*1.25);
      d('round',brass,j*.18,y,.16,.09,.059,.09,half);
    }
  }
  mask(d,0,2.39,.14,.75);
  for (let i=0; i<4; i++) {
    const a=.39+half*i;
    d('ball',brass,.3*Math.sin(a),3.52+.3*Math.cos(a),0,.29,.7,.14,0,.32,-a-.31);
  }
  d('round',iron,0,3.52,.078,.31,.16,.31,half);
  d('round',amber,0,3.52,.19,.14,.099,.14,half);
  for (const i of sides) {
    d('box',i<0 ? jade : red,i*.83,1.77,0,.22,1.14,.09,0,0,i*.14);
    d('box',amber,i*.89,1.39,0,.23,.09,.1,0,0,i*.14);
    d('cone',bone,i*.92,1.12,0,.119,.36,.13,Math.PI);
  }
}

function nest(d) {
  d('shade',ink,0,.008,0,2.4,1,2.26);
  d('round',hide,0,.08,0,2.01,.14,1.8);
  for (let j=0; j<18; j++) {
    const a=j*2.4, r=.85+seed(j,6)*.17;
    d('box',[bark,oak,rope,hide][j%4],Math.sin(a)*r,.18+j*.009,Math.cos(a)*r,.95,.079,.12,.19,a,.16);
  }
  for (let i=0; i<7; i++) {
    const a=i*Math.PI/3, x=i===6 ? 0 : .57*Math.sin(a), z=i===6 ? 0 : .57*Math.cos(a);
    const h=.71+.27*seed(i,12);
    d('ball',i%2 ? 0xffedb5 : 0xa2d3ab,x,.16+h*.5,z,.52,h,.53,.13,a,-.17);
    for (const j of sides) d('stone',i%2 ? rope : jade,x+.115*j,h*.77+.15,z+.16,.094,.084,.085);
  }
  for (const i of sides) {
    d('cone',bone,i,.6,-.18,.17,1.44,.14,0,0,-i*.43);
    d('round',red,i*1.13,.93,-.18,.136,.11,.147,0,0,-i*.43);
  }
}

function fishingRack(d) {
  for (const i of sides) {
    d('round',bark,i*.68,.74,0,.099,1.58,.1,0,0,i*.05);
    d('round',rope,i*.64,1.34,0,.135,.13,.14);
    d('box',bark,0,1.41,.03,1.63,.092,.1,0,0,.025);
  }
  for (let i=0; i<10; i++) {
    const x = i*.136-.61;
    for (const dir of sides) span(d, i%2 ? bone : rope,[x,1.36,0],[x*.7+dir*.2,.36+.33*x*x,.06],.018);
    if (i%3===0) {
      d('ball',i%2 ? tide : ivory,x,.93,.11,.14,.49,.11,.03,0,.13);
      d('cone',jade,x-.038,.71,.12,.19,.15,.06);
      d('box',ink,x,1.06,.153,.045,.045,.03);
    }
  }
}

function skiff(d) {
  for (const i of sides) {
    d('box',sea,0,.13,i*.37,1.67,.24,.11,i*.15);
    d('box',amber,0,.248,i*.37,1.73,.052,.13);
    d('box',bark,i*.8,.15,0,.12,.27,.68);
    d('box',oak,i*.45,.195,0,.23,.09,.75);
    d('box',hide,i*.9,.2,0,.27,.26,.56,0,0,i*.51);
  }
  d('box',tar,0,.083,0,1.78,.11,.78);
  d('round',timber,-.3,.77,0,.068,1.64,.068,0,0,-.055);
  d('canopy',red,.13,1.06,0,.8,.104,.77,half);
  d('box',ivory,.13,1.22,.13,.79,.087,.033);
  d('ring',rope,.42,.29,0,.42,.41,.23,half);
}

export function villageProp(at, id, x, z, w, h, v) {
  const d = at(x+w/2,z+h/2,1,1,1,v*.037);
  switch (id) {
    case 'net': fishingRack(d); return 1.56;
    case 'statue': boneShrine(d); return 3.94;
    case 'boat': skiff(d); return 1.63;
    case 'skull': mask(d,0,.31,0,.39); return .8;
    case 'cage':
      for (const i of sides) {
        d('box',i<0 ? bark : tar,0,.78+i*.69,0,.99,.14,.98);
        for (let j=-2;j<=2;j++) {
          d('round',i<0 ? iron : zinc,i*.435,.79,j*.217,.054,1.46,.054);
          d('round',iron,j*.217,.79,i*.435,.056,1.44,.056);
        }
        d('box',rope,0,.96+i*.23,0,.96,.04,.96);
      }
      d('ring',brass,0,1.64,0,.34,.33,.2);
      d('box',amber,.04,.92,.51,.19,.18,.07);
      return 1.74;
    default: return 0;
  }
}

// A landing occupies the entire grid cell. Set each rope segment against the
// next landing so the rails follow the rise in both directions.
function landing(s, at, x, z, wide, towards) {
  const d = at(x+.5,z+.5);
  const a = heightAtCell(s,x,z);
  for (let i=0;i<5;i++) {
    d('box',[oak,hide,timber,oak,bark][i],0,-.045,.2*i-.4,.994,.12,.192);
    for (const j of sides) d('box',brass,j*.36,.02,.2*i-.4,.043,.027,.05);
  }
  for (const side of sides) {
    if (wide && ((x===70) !== (side===-1))) continue;
    const edge = .48*side;
    d('round',tar,edge,.43-a/2,0,.108,1.12+a,.108);
    d('round',rope,edge,.76,0,.138,.18,.138);
    d('glow',sun,edge,.99,0,.099,.063,.099);
    const diff = heightAtCell(s,x,z+towards)-a;
    for (const y of [.37,.79]) span(d,rope,[edge,y,0],[edge,y+diff,towards],.047);
    if (diff>.5 && (wide || side===-1)) {
      for (const j of [1,2]) d('box',j===2 ? oak : rope,0,diff*j/3-.055,towards*(.135+j*.147),.982,.121,.176);
    }
  }
}

export function covilVillage(world, s, cols, at, occupied, visible) {
  const low = world.low;
  const light = (x,z,h,power=4) => world.arkLamps.push([x,heightAtCell(s,x,z)+h,z,0xffa548,power]);
  // Signal lamps mark the two usable gangways and the torn stern.
  for (const x of [69.555,72.438]) if (visible(x,48.449)) {
    const d = at(x,48.449);
    d('glow',0xffb05a,0,1.60,0,.33,.31,.33);
    light(x,48.449,1.52,6);
  }
  if (visible(84,38) && s.tiles[38*cols+84]==='x') light(84.5,38.5,.9,5);
  if (visible(48,48)) {
    lamp(at(48.5,48.5),-.68,.89,-.62);
    light(48.5,48.5,.83,4.8);
  }
  for (const b of s.buildings || []) {
    const {x,y,w,h,door} = b;
    let seen = false;
    for (let u=x;u<x+w;u++) for (let v=y;v<y+h;v++) {
      if (!visible(u,v)) continue;
      seen = true;
      const i = u + v*cols, t=s.tiles[i];
      if (!'WBh'.includes(t) || s.walls?.[u+','+v]) continue;
      const vertical = u===x || u===x+w-1 || (v!==y && v!==y+h-1 && s.tiles[i+cols]===t);
      wall(at(u+.5,v+.5,1,1,1,vertical ? half : 0),u,v,t,u===x||v===y||u===x+w-1||v===y+h-1,low);
      occupied.add(i);
    }
    if (seen) shelter(world,s,b,low);
    if (door && visible(door.x,door.y)) {
      const angle = door.y===y ? Math.PI : door.x===x+w-1 ? half : 0;
      entrance(at(door.x+.5,door.y+.5,1,1,1,angle),x===52||x===34,x===44);
      light(door.x+.5,door.y+.5,1.4);
    }
  }
  for (let i=0;i<s.tiles.length;i++) {
    const x=i%cols, z=Math.floor(i/cols), t=s.tiles[i];
    if (!visible(x,z) || s.walls?.[x+','+z]) continue;
    if (t==='D') tent(at(x+.5,z+.5),z<25);
    else if (t==='F') {
      hearth(at(x+.5,z+.5),low);
      light(x+.5,z+.5,1.03,8);
    } else if (t==='C') beaconWall(at(x+.5,z+.5),x,z,low);
    else if (t==='k' && z>=34) landing(s,at,x,z,x!==84,x===84?1:-1);
    else continue;
    occupied.add(i);
  }
  if (visible(106,24)) {
    beacon(at(106.5,24.5));
    light(106.5,24.5,4,8);
  }
  if (visible(84,70)) nest(at(84.5,70.5));
  // Lime-painted edges of the steps to the broken light and to each shelter.
  for (const [x0,x1,z0,z1,dir] of [[105,107,27,30,-1],[5,8,28,30,-1],[56,59,55,57,1],[47,50,21,22,-1],[43,43,62,64,0]]) {
    for(let x=x0;x<=x1;x++) for(let z=z0;z<=z1;z++) {
      if (!visible(x,z)) continue;
      const diff = heightAtCell(s,dir?x:x-1,z+dir) - heightAtCell(s,x,z);
      const d = at(x+.5,z+.5,1,1,1,dir===0 ? half : dir>0 ? Math.PI : 0);
      for (let j=0;j<4;j++) {
        const rise = .035 + Math.max(0,diff)*Math.max(0,(j-1)/3);
        d('box',j%2 ? timber : oak,0,rise/2,.36-j*.25,.985,rise,.24);
        if (j===3) d('box',ivory,0,rise+.007,.45-j*.25,.91,.016,.052);
      }
    }
  }
}
