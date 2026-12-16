// Props of the atlas maps: the registry (what each one is, its size in cells
// and what it blocks) and an original pixel drawing for each, made in code.
// Drawn on a 16-pixel grid per cell, seen from above with a slight front
// face, a 1-pixel dark outline and a shadow to the lower right.
//
// solid: 0 = walk over it, 1 = blocks walking (you see past it),
//        2 = blocks walking and sight.
// The build (scripts/world/kit.mjs) puts a blocking ground mark under the whole
// footprint of a solid prop ('Q' for 1, 'J' for 2), so the art and the rules
// cover the same squares. `only` names the places a prop is made for.
import { arkRoof } from './ark-art.js';
const R = (cat, solid = 0, w = 1, h = 1, only) => ({ cat, solid, w, h, ...(only ? { only } : {}) });
export const PROP_INFO = {
  // furnishings
  bed: R('furnishing', 1), table: R('furnishing', 1), chair: R('furnishing'), sofa: R('furnishing', 1),
  cabinet: R('furnishing', 2), locker: R('furnishing', 2), archive: R('furnishing', 2), books: R('furnishing', 2),
  rug: R('furnishing'), clock: R('furnishing'), stove: R('furnishing', 1), fridge: R('furnishing', 2),
  sink: R('furnishing'), toilet: R('furnishing'), bath: R('furnishing', 1),
  counter: R('furnishing',1,2,1), bellpost: R('sign',1),
  crossing: R('building',0,2,3,['fabricas']), intake: R('machine',0,1,3,['fabricas']),
  feed: R('machine',0,1,2,['ruinas_intactas']),
  manifold: R('machine',1,3,1,['fabricas']),
  bowl: R('small'), bucket: R('water'), arch: R('building',0,1,1,['fabricas']),
  relay: R('machine',2,2,3,['ruinas_intactas']),
  // tableware and small things
  bottle: R('small'), cup: R('small'), plate: R('small'), pan: R('small'), kettle: R('small'),
  // written and story objects
  photo: R('story'), journal: R('story'), paper: R('story'), poster: R('story'), plaque: R('story'), tape: R('story'),
  // signs, flags and memorials
  sign: R('sign'), mailbox: R('sign'), banner: R('sign'), flag: R('sign'), cross: R('sign'), statue: R('sign', 1), bell: R('sign'),
  // lighting
  lamp: R('lighting'), candle: R('lighting'), firebarrel: R('lighting', 1),
  // building parts and marks on the ground
  window: R('building', 1), glass: R('mark'), crack: R('mark'), vent: R('mark'), fan: R('building'),
  // machines and electronics
  terminal: R('machine'), console: R('machine', 1), radio: R('machine'), battery: R('machine'), generator: R('machine', 1),
  engine: R('machine', 1), conveyor: R('machine', 1), forklift: R('vehicle', 1), gauge: R('machine'), valve: R('machine'),
  pipe: R('machine'), pump: R('water'), antenna: R('machine'), satellite: R('machine'),
  // tools and gear
  toolbox: R('gear'), wrench: R('gear'), helmet: R('gear'), tire: R('gear'), bicycle: R('vehicle'), ladder: R('gear'),
  rope: R('gear'), chain: R('gear'), wire: R('gear'), net: R('water'), cage: R('gear', 1),
  // storage
  barrel: R('storage', 1), crate: R('storage', 1), sack: R('storage'), hay: R('storage', 1),
  // plants
  grass: R('plant'), reeds: R('plant'), fern: R('plant'), roots: R('plant'), vine: R('plant'), flower: R('plant'),
  planter: R('plant'), mushroom: R('plant'), stump: R('plant', 1), scarecrow: R('plant'),
  // remains and stone
  bone: R('remains'), skull: R('remains'), stone: R('mark'),
  // large things, several squares each
  boat: R('water', 0, 2, 1), car: R('vehicle', 1, 2, 1), truck: R('vehicle', 2, 3, 2), bus: R('vehicle', 2, 5, 2),
  tractor: R('vehicle', 1, 2, 2, ['campo']), stall: R('large', 1, 2, 2), bigtree: R('plant', 2, 2, 2),
  watertower: R('large', 1, 3, 3), press: R('machine', 2, 2, 2, ['fabricas']), tank: R('large', 2, 2, 2),
  cart: R('vehicle', 1, 2, 1), altar: R('large', 1, 2, 1, ['esp_culto_nova']), bike: R('vehicle', 1, 2, 1, ['esp_helldrivers']),
  throne: R('large', 1, 2, 2, ['esp_castelo']), pod: R('machine', 2, 2, 2, ['esp_estacao']),
  // ---- atlas dressing (Worker C): ground storytelling and easter eggs ----
  vending: R('machine', 1), jukebox: R('furnishing', 1), phonebooth: R('building', 2), mannequin: R('story', 1),
  trolley: R('vehicle'), capsule: R('story'), barrier: R('building', 1, 2, 1), debris: R('mark'), ashpit: R('mark'),
  skeleton: R('remains'), teddy: R('story'), billboard: R('sign', 2, 3, 1), hydrant: R('water', 1), signal: R('sign', 1),
  bedroll: R('furnishing'), swing: R('large', 1, 2, 1), piano: R('furnishing', 1, 2, 1), gnome: R('story'),
  scope: R('machine', 1), rotpool: R('mark', 0, 3, 2), planewreck: R('vehicle', 1, 4, 3, ['campo']), fuelpump: R('machine', 1),
  // the Arca's hand-drawn scenery (public/ark-art.js paints it with the ground):
  // these only carry its footprint and its look / shop / act fields
  arkbig: R('building', 2, 1, 1, ['arca']), arklow: R('building', 1, 1, 1, ['arca']), arkspot: R('mark', 0, 1, 1, ['arca']),
};
export const WORLD_PROPS = Object.keys(PROP_INFO);
export const PROP_CATEGORIES = [...new Set(WORLD_PROPS.map((k) => PROP_INFO[k].cat))];

const O = '#1b1d1a', SH = 'rgba(8,10,8,0.34)', LIGHT = '#f3d98c', GLOW = '#8fd18a', SCREEN = '#1f3430';
const WOOD = ['#7a5636', '#523822', '#9c764b'], MET = ['#6f7774', '#444b4a', '#9aa29d'], RUST = ['#87563a', '#583726', '#ab764f'];
const PAPER = ['#d4caad', '#a19676', '#ede4c8'], PLANT = ['#5b7839', '#3a5025', '#86a453'], STONE = ['#88867b', '#5a5951', '#aba89b'];
const PORC = ['#c8c6b8', '#8f8e83', '#e4e2d6'], BONE = ['#d6cdb3', '#9b937b'];
// paint and cloth vary by the prop's variant number, never at random
const PAINT = [['#5d786a', '#3d5247', '#7c9a8a'], ['#7c5850', '#523a35', '#9c766c'], ['#4f6478', '#344453', '#6e86a0'], ['#8a7a48', '#5c5130', '#ab9a63'], ['#6b6e3f', '#46482a', '#8d9158']];
const CLOTH = [['#6b7d5a', '#48553c', '#8a9c76'], ['#7d5a5a', '#553c3c', '#9c7676'], ['#55697d', '#394756', '#7489a0'], ['#8a7d5f', '#5e5540', '#ab9c7a'], ['#6a5a7a', '#463c52', '#8a78a0']];

function kit(c) {
  const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const px = (x, y, col) => r(x, y, 1, 1, col);
  const sh = (x, y, w, h) => r(x + 1, y + 1, w, h, SH);
  // an outlined block: fill, light top edge, dark bottom edge
  const box = (x, y, w, h, [f, d, l], shadow = true) => {
    if (shadow) sh(x, y, w, h);
    r(x, y, w, h, O); r(x + 1, y + 1, w - 2, h - 2, f); r(x + 1, y + 1, w - 2, 1, l); r(x + 1, y + h - 2, w - 2, 1, d);
  };
  const disc = (cx, cy, rad, col) => {
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++)
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= rad * rad) px(x, y, col);
  };
  // outlined disc with a light upper-left and dark lower-right
  const ball = (cx, cy, rad, [f, d, l], shadow = true) => {
    if (shadow) disc(cx + 1, cy + 1, rad, SH);
    disc(cx, cy, rad, O); disc(cx, cy, rad - 1, d); disc(cx - 0.5, cy - 0.5, rad - 1.5, f); disc(cx - rad / 3, cy - rad / 3, Math.max(1, rad / 3), l);
  };
  const line = (x0, y0, x1, y1, col) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), col);
  };
  return { r, px, sh, box, disc, ball, line };
}
// a worn copy (variants 8 and 9): rust, chips and dirt on the drawing
const wear = (k, v, x, y, w, h) => {
  if (v < 8) return;
  for (let i = 0; i < 4; i++) k.px(x + 1 + ((v * 7 + i * 5) % Math.max(1, w - 2)), y + 1 + ((v * 3 + i * 7) % Math.max(1, h - 2)), i % 2 ? '#3b2a1f' : 'rgba(150,90,50,0.7)');
};

const ART = {
  arkbig() {}, arklow() {}, arkspot() {},
  // ---------------------------------------------------------- furnishings
  bed(k, v) {
    const cl = CLOTH[v % 5];
    k.box(2, 1, 12, 14, WOOD); k.r(3, 2, 10, 12, PAPER[1]);
    k.r(4, 3, 8, 3, PAPER[2]); k.r(4, 5, 8, 1, PAPER[1]);
    k.r(3, 7, 10, 7, cl[0]); k.r(3, 7, 10, 1, cl[2]); k.r(3, 12, 10, 1, cl[1]); k.r(8, 8, 1, 5, cl[1]);
    wear(k, v, 3, 7, 10, 7);
  },
  table(k, v) {
    k.sh(1, 3, 14, 10); k.r(2, 11, 2, 3, O); k.r(12, 11, 2, 3, O);
    k.box(1, 3, 14, 9, WOOD, false); k.r(2, 6, 12, 1, WOOD[1]); k.r(2, 9, 12, 1, WOOD[1]);
    if (v % 3 === 0) { k.r(5, 5, 3, 2, PORC[2]); k.px(10, 7, '#8a4a2a'); }
    if (v % 3 === 1) k.r(9, 4, 3, 4, PAPER[2]);
    wear(k, v, 1, 3, 14, 9);
  },
  chair(k, v) {
    const w = v % 2 ? WOOD : MET;
    k.r(5, 12, 1, 3, O); k.r(10, 12, 1, 3, O);
    k.box(4, 2, 8, 4, [w[1], O, w[0]]); k.box(4, 6, 8, 7, w);
    if (v >= 8) { k.px(6, 8, O); k.line(5, 9, 9, 11, w[1]); }
  },
  sofa(k, v) {
    const cl = CLOTH[(v + 2) % 5];
    k.box(1, 3, 14, 11, cl); k.r(2, 4, 12, 3, cl[1]); k.r(2, 4, 12, 1, cl[2]);
    k.r(2, 7, 2, 6, cl[1]); k.r(12, 7, 2, 6, cl[1]); k.r(8, 7, 1, 6, cl[1]);
    wear(k, v, 4, 7, 8, 6);
  },
  cabinet(k, v) {
    k.box(2, 1, 12, 14, WOOD); k.r(8, 2, 1, 12, WOOD[1]);
    k.px(7, 8, LIGHT); k.px(9, 8, LIGHT); k.r(3, 13, 10, 1, O);
    wear(k, v, 2, 1, 12, 14);
  },
  locker(k, v) {
    const p = PAINT[(v + 2) % 5];
    k.box(2, 0, 12, 16, p); k.r(8, 1, 1, 14, O);
    for (const x of [4, 10]) { k.r(x, 2, 3, 1, p[1]); k.r(x, 4, 3, 1, p[1]); k.r(x, 6, 3, 1, p[1]); k.r(x + 1, 9, 1, 3, MET[2]); }
    if (v % 4 === 0) { k.r(9, 1, 4, 14, SCREEN); k.r(9, 2, 1, 12, p[1]); }
    wear(k, v, 2, 0, 12, 16);
  },
  archive(k, v) {
    k.box(3, 1, 10, 14, MET);
    for (const y of [4, 8, 12]) k.r(4, y, 8, 1, O);
    for (const y of [2, 6, 10]) { k.r(6, y, 4, 1, PAPER[0]); k.r(7, y + 1, 2, 1, MET[1]); }
    if (v % 3 === 0) { k.r(4, 5, 8, 3, MET[1]); k.r(5, 5, 6, 1, PAPER[2]); }
    wear(k, v, 3, 1, 10, 14);
  },
  books(k, v) {
    k.box(1, 1, 14, 14, WOOD); k.r(2, 7, 12, 1, WOOD[1]);
    const cols = ['#7c4a3a', '#4f6478', '#8a7a48', '#5d786a', '#a19676', '#6a5a7a'];
    for (let i = 0; i < 6; i++) {
      if ((i + v) % 5 !== 4) k.r(2 + i * 2, 2, 2, 5, cols[(i + v) % 6]);
      if ((i + v) % 4 !== 1) k.r(2 + i * 2, 8 + (i % 2), 2, 6 - (i % 2), cols[(i * 2 + v) % 6]);
    }
  },
  rug(k, v) {
    const cl = CLOTH[v % 5];
    k.r(1, 3, 14, 10, cl[1]); k.r(2, 4, 12, 8, cl[0]); k.r(4, 6, 8, 4, cl[2]); k.r(6, 7, 4, 2, cl[1]);
    for (let y = 3; y < 13; y += 2) { k.px(0, y, PAPER[1]); k.px(15, y, PAPER[1]); }
    wear(k, v, 2, 4, 12, 8);
  },
  clock(k, v) {
    if (v === 20) {
      // a factory time clock on its own post: steel box, round face, card rack
      k.r(7, 9, 2, 6, O); k.r(7, 9, 1, 6, MET[2]); k.r(5, 14, 6, 2, O);
      k.box(3, 0, 10, 10, MET); k.disc(8, 4, 3, O); k.disc(8, 4, 2.2, PAPER[2]);
      k.line(8, 4, 8, 2, O); k.px(9, 4, O);
      k.r(4, 8, 8, 1, O); for (const x of [5, 7, 9, 11]) k.px(x, 7, PAPER[1]);
      return;
    }
    k.ball(8, 8, 6.5, WOOD); k.disc(8, 8, 4.5, PAPER[2]);
    for (const [x, y] of [[8, 4], [12, 8], [8, 12], [4, 8]]) k.px(x, y, O);
    k.line(8, 8, 8, 5, O); k.line(8, 8, 10 + (v % 2), 9, O); k.px(8, 8, '#8a4a2a');
    if (v >= 8) k.line(5, 6, 9, 11, PAPER[1]);
  },
  stove(k, v) {
    k.box(2, 1, 12, 14, MET); k.r(3, 2, 10, 9, '#2c3130');
    for (const [x, y] of [[5, 4], [10, 4], [5, 9], [10, 9]]) { k.disc(x + 0.5, y + 0.5, 2, O); k.px(x, y, v % 3 ? '#4b5150' : '#c4552e'); }
    for (const x of [4, 7, 10]) k.r(x, 12, 2, 2, MET[2]);
  },
  fridge(k, v) {
    k.box(3, 0, 10, 16, PORC); k.r(4, 6, 8, 1, PORC[1]); k.r(11, 2, 1, 3, MET[1]); k.r(11, 8, 1, 5, MET[1]);
    if (v % 3 === 0) k.r(5, 9, 3, 3, ['#a8443a', '#4f6478', '#8a7a48'][v % 3]);
    wear(k, v, 3, 0, 10, 16);
  },
  sink(k, v) {
    k.box(2, 4, 12, 10, PORC); k.r(4, 6, 8, 6, PORC[1]); k.r(5, 7, 6, 4, '#6f8f8f');
    k.r(7, 2, 2, 4, MET[2]); k.px(7, 2, O); k.px(8, 9, O);
    if (v >= 8) k.r(5, 10, 3, 1, '#7a5a3a');
  },
  toilet(k, v) {
    k.box(4, 1, 8, 4, PORC); k.ball(8, 10, 5, PORC); k.disc(8, 10.5, 2.5, '#6f8f8f'); k.px(9, 2, MET[2]);
    if (v >= 8) k.line(4, 8, 6, 13, PORC[1]);
  },
  bath(k, v) {
    k.box(2, 1, 12, 14, PORC); k.r(4, 3, 8, 10, PORC[1]); k.r(4, 6, 8, 7, v % 3 ? '#6f9a9a' : '#7f7a5a');
    k.r(5, 7, 3, 1, '#9cc0c0'); k.r(7, 1, 2, 2, MET[2]);
  },
  // ------------------------------------------------------- small objects
  bottle(k, v) {
    const g = [['#35594f', '#21382f', '#5f8f7f'], ['#6a4a2a', '#3f2a18', '#9a7040'], ['#4a5a6a', '#2f3a45', '#7a8ea0']][v % 3];
    k.box(5, 5, 6, 10, g); k.box(6, 1, 4, 5, g, false); k.r(6, 8, 4, 3, PAPER[0]);
    if (v >= 7) { k.box(10, 11, 5, 3, g); k.px(15, 12, g[2]); }
  },
  cup(k, v) {
    k.ball(7, 9, 5, v % 2 ? PORC : PAINT[v % 5]); k.disc(7, 9, 3, '#4a3424'); k.r(12, 7, 3, 1, O); k.r(14, 7, 1, 4, O); k.r(12, 10, 3, 1, O);
  },
  counter(k,v) {
    const p = v ? MET : WOOD;
    k.sh(1,5,30,10);
    for(const x of [2,27]) k.box(x,9,3,7,p,false);
    k.box(0,2,32,11,p,false);
    k.r(1,10,30,2,p[1]);
    for(const x of [2,29]) k.px(x,10,p[2]);
    if(v) for(const x of [5,17]) k.r(x,11,8,1,O);
    else for(const y of [5,8]) k.r(1,y,30,1,WOOD[1]);
  },
  bellpost(k) {
    k.sh(1,12,14,3);
    for(const x of [0,14]) k.r(x,1,2,15,WOOD[1]);
    ART.bell(k,1);
    k.r(12,2,1,12,'#dcac6a'); k.r(11,12,3,2,WOOD[2]);
  },
  crossing(k) {
    // The full width of a two-cell stone bridge fits the navigable deck.
    for(let i=0;i<8;i++){
      k.r(0,i*5,32,5,STONE[1]);
      for(let x=i%2?-8:0;x<32;x+=16) {
        const a=Math.max(0,x), w=Math.min(x+15,32)-a;
        k.r(a,i*5,w,4,i%3?STONE[0]:'#817b70');
        k.r(a,i*5,w,1,'#a49e90');
      }
    }
    for(const x of [0,29]) k.box(x,0,3,42,STONE,false);
    k.r(0,39,32,9,STONE[1]);
    for(let x=4;x<28;x++){
      const y=Math.round(46-7*Math.sqrt(1-((x-16)/12)**2));
      k.r(x,y,1,48-y,'#162a31'); k.r(x,y-2,1,2,STONE[2]);
    }
    k.r(9,46,12,1,'#47747a'); k.r(16,44,8,1,'#35505a');
  },
  intake(k) {
    k.sh(5,0,6,47);
    k.r(4,0,8,48,O); k.r(5,0,6,48,MET[1]); k.r(6,0,3,48,MET[0]);
    k.r(6,0,1,48,MET[2]);
    for(const y of [0,21,43]) k.box(2,y,12,5,RUST,false);
  },
  manifold(k) {
    k.box(0,3,47,12,MET);
    k.r(4,8,8,8,O); k.r(5,8,6,8,MET[0]);
    k.r(6,8,1,8,MET[2]); k.box(2,2,12,9,PAINT[0],false);
    k.r(12,6,27,4,O); k.r(12,7,27,2,RUST[2]);
    for(let i=4;i<12;i+=2) k.r(i,4,1,5,SCREEN);
    k.ball(24,8,7,PAINT[1],false); k.disc(24,8,5,O);
    for(const a of [0,1,2]) {
      const dx=Math.round(6*Math.cos(a*Math.PI/3)),dy=Math.round(6*Math.sin(a*Math.PI/3));
      k.line(24-dx,8-dy,24+dx,8+dy,'#d66843');
    }
    k.ball(40,6,5,PORC,false); k.line(40,6,42,4,O);
  },
  bowl(k) {
    k.disc(8,10,5,O); k.disc(8,9,5,PORC[1]);
    k.box(2,5,12,6,PORC,false); k.r(4,7,8,2,PORC[2]);
    k.r(5,11,6,1,'#476d88');
  },
  bucket(k) {
    k.box(3,5,10,10,MET); k.r(4,6,8,2,SCREEN);
    k.r(2,3,1,6,O); k.r(13,3,1,6,O); k.r(3,2,10,1,MET[2]);
    k.r(5,3,6,1,WOOD[1]); k.r(5,10,1,3,MET[2]);
  },
  arch(k) {
    k.r(0,7,16,9,STONE[1]);
    for (let x=2;x<14;x++) {
      const y = Math.round(14-Math.sqrt(36-(x-8)**2));
      k.r(x,y,1,16-y,'#162a31'); k.r(x,y-2,1,2,STONE[2]);
    }
    k.r(0,3,16,2,STONE[0]); k.r(0,3,16,1,STONE[2]);
    k.r(5,14,7,1,'#47747a');
  },
  feed(k) {
    for(const x of [3,6]) {
      k.line(x,0,x,23,O); k.line(x,23,x-3,26,O); k.line(x-3,26,x-3,31,O);
      k.line(x+1,0,x+1,23,RUST[0]);
    }
    for(const y of [2,17])k.box(1,y,9,4,MET,false);
  },
  relay(k) {
    k.line(16,0,16,6,O);
    k.line(0,39,11,39,O);
    k.line(0,41,11,41,RUST[0]);
    k.box(1,42,30,5,STONE);
    for (const side of [-1,1]) {
      const leg = y => 16+side*(2+Math.floor(y/5));
      for(let y=9;y<=42;y++) k.r(leg(y)-1,y,3,1, y%12<6?RUST[2]:PORC[1]);
      for(let y=11;y<40;y+=10) k.line(leg(y),y,32-leg(y+10),y+10,MET[2]);
    }
    k.r(15,1,2,11,MET[2]); k.r(4,10,24,2,MET[0]);
    k.r(8,6,16,1,PORC[0]); k.disc(16,2,2,'#ee6036'); k.px(16,1,LIGHT);
    k.box(12,37,8,9,MET); k.r(14,39,4,2,SCREEN); k.px(15,39,GLOW);
  },
  plate(k, v) {
    k.ball(8, 8, 6.5, PORC); k.disc(8, 8, 4, PORC[2]);
    if (v % 3 === 0) { k.disc(7, 7, 1.5, '#8a6a3a'); k.disc(10, 9, 1.5, '#6a8a4a'); }
    k.r(14, 3, 1, 10, MET[2]);
  },
  pan(k, v) {
    k.ball(7, 9, 5.5, MET); k.disc(7, 9, 4, '#2c3130'); k.r(12, 8, 4, 2, WOOD[1]);
    if (v % 2) k.disc(7, 9, 1.5, '#d8b840');
  },
  kettle(k, v) {
    const p = v % 2 ? MET : RUST;
    k.ball(8, 9, 5.5, p); k.r(12, 6, 3, 2, O); k.r(14, 4, 2, 2, p[0]);
    k.r(5, 2, 6, 1, O); k.r(5, 2, 1, 3, O); k.r(10, 2, 1, 3, O); k.px(8, 9, p[2]);
  },
  // ------------------------------------------------------ written things
  photo(k, v) {
    k.box(3, 2, 10, 12, WOOD); k.r(4, 3, 8, 10, '#b5a27e'); k.r(4, 10, 8, 3, '#8f7c5c');
    k.disc(8, 6.5, 2, '#5c4a36'); k.r(6, 8, 4, 3, '#5c4a36');
    if (v % 3 === 0) { k.disc(5.5, 7.5, 1.2, '#6e5a42'); }
    if (v >= 8) k.line(4, 3, 11, 12, '#e8dcc0');
  },
  journal(k, v) {
    const c = [['#6a3a30', '#45251f', '#8a5244'], ['#3f4e5c', '#28323c', '#5b6e80'], ['#5a5030', '#3b341f', '#7a6e44']][v % 3];
    k.box(3, 2, 10, 13, c); k.r(11, 3, 1, 11, PAPER[2]); k.r(4, 3, 1, 11, c[1]); k.r(4, 8, 8, 1, c[1]);
    k.r(6, 5, 4, 2, PAPER[0]);
  },
  paper(k, v) {
    k.sh(2, 4, 9, 10); k.r(2, 4, 9, 10, PAPER[1]); k.r(3, 5, 7, 8, PAPER[0]);
    k.sh(6, 2, 9, 11); k.r(6, 2, 9, 11, PAPER[1]); k.r(7, 3, 7, 9, PAPER[2]);
    for (let y = 5; y < 12; y += 2) k.r(8, y, 5 - (y % 4 ? 2 : 0), 1, '#6a6050');
  },
  poster(k, v) {
    const p = PAINT[v % 5];
    k.box(3, 1, 10, 14, [PAPER[0], PAPER[1], PAPER[2]]); k.r(4, 2, 8, 7, p[0]); k.disc(8, 5.5, 2.2, p[2]); k.r(4, 7, 8, 2, p[1]);
    k.r(5, 10, 6, 1, O); k.r(5, 12, 4, 1, O);
    k.px(3, 1, '#c8c0a0'); k.px(12, 1, '#c8c0a0');
    if (v >= 7) k.line(9, 14, 12, 10, PAPER[1]);
  },
  plaque(k, v) {
    const b = ['#a38a4a', '#6b5a2e', '#c8ad66'];
    k.box(1, 4, 14, 8, b); k.r(4, 6, 8, 1, b[1]); k.r(3, 8, 10, 1, b[1]); k.r(5, 10, 6, 1, b[1]);
    for (const [x, y] of [[2, 5], [13, 5], [2, 10], [13, 10]]) k.px(x, y, O);
    if (v >= 8) k.r(9, 6, 4, 4, '#4c7060');
  },
  tape(k, v) {
    k.box(1, 4, 14, 9, ['#2f3432', O, '#4b5150']); k.r(3, 5, 10, 3, ['#c8b878', '#a8443a', '#7a9cb0'][v % 3]);
    k.disc(5, 9.5, 1.8, PAPER[2]); k.disc(11, 9.5, 1.8, PAPER[2]); k.px(4, 9, O); k.px(10, 9, O); k.r(6, 9, 4, 1, '#5a4a3a');
  },
  // ---------------------------------------------- signs, flags, memorials
  sign(k, v) {
    k.r(7, 9, 2, 7, O); k.r(7, 9, 1, 6, WOOD[0]);
    const p = v % 2 ? WOOD : PAINT[v % 5];
    k.box(1, 2, 14, 8, p); k.r(3, 4, 6, 1, PAPER[2]); k.r(3, 6, 9, 1, PAPER[2]);
    if (v >= 8) k.r(12, 3, 2, 3, p[1]);
  },
  mailbox(k, v) {
    k.r(7, 9, 2, 7, O); k.box(3, 3, 10, 7, PAINT[(v + 1) % 5]); k.r(4, 4, 8, 1, PAINT[(v + 1) % 5][2]); k.r(6, 6, 4, 1, O);
    k.r(12, 2, 2, 4, '#a8443a');
  },
  banner(k, v) {
    const cl = CLOTH[v % 5];
    k.r(1, 1, 14, 2, O); k.r(2, 1, 12, 1, WOOD[2]);
    k.sh(4, 3, 8, 11); k.r(4, 3, 8, 10, O); k.r(5, 3, 6, 9, cl[0]); k.r(5, 3, 6, 1, cl[1]);
    k.px(4, 13, O); k.px(11, 13, O); k.r(5, 12, 2, 1, cl[0]); k.r(9, 12, 2, 1, cl[0]);
    k.disc(8, 7, 2, cl[2]); k.px(8, 7, cl[1]);
  },
  flag(k, v) {
    const cl = CLOTH[(v + 3) % 5];
    k.r(2, 1, 2, 15, O); k.r(2, 1, 1, 14, WOOD[2]);
    k.sh(4, 2, 10, 7);
    for (let x = 0; x < 10; x++) { const dy = x % 4 < 2 ? 0 : 1; k.r(4 + x, 2 + dy, 1, 7, x % 3 ? cl[0] : cl[1]); k.px(4 + x, 2 + dy, cl[2]); }
    if (v >= 7) k.r(12, 7, 2, 2, O);
  },
  cross(k, v) {
    k.disc(8, 13, 4, '#4a3a2a'); k.r(4, 12, 8, 3, '#5a4632');
    k.box(7, 1, 3, 13, v % 2 ? WOOD : STONE); k.box(3, 4, 11, 3, v % 2 ? WOOD : STONE, false);
    if (v % 3 === 0) k.disc(6, 13, 1.2, '#a8443a');
  },
  statue(k, v) {
    k.box(2, 11, 12, 5, STONE);
    k.sh(5, 3, 6, 8); k.r(5, 5, 6, 7, O); k.r(6, 5, 4, 6, STONE[0]); k.r(6, 5, 1, 6, STONE[2]);
    k.ball(8, 3.5, 2.5, STONE, false);
    if (v % 2) { k.r(3, 6, 2, 1, O); k.r(11, 5, 2, 1, O); k.px(3, 5, STONE[2]); }
    if (v >= 8) { k.px(7, 2, O); k.r(9, 8, 2, 1, '#4c6a4c'); }
  },
  bell(k, v) {
    k.r(1, 1, 14, 2, O); k.r(2, 1, 12, 1, WOOD[2]); k.r(7, 3, 2, 2, O);
    const b = v >= 8 ? ['#5c7a68', '#3a5446', '#7ea08c'] : ['#a3823a', '#6b5424', '#ceaa5a'];
    k.sh(4, 5, 8, 9); k.r(5, 5, 6, 2, O); k.r(4, 7, 8, 6, O); k.r(3, 12, 10, 2, O);
    k.r(6, 6, 4, 1, b[2]); k.r(5, 7, 6, 5, b[0]); k.r(4, 12, 8, 1, b[1]); k.r(6, 7, 1, 4, b[2]); k.px(8, 14, O);
  },
  // ------------------------------------------------------------ lighting
  lamp(k, v) {
    if (v % 3 !== 2) k.disc(8, 4, 6, 'rgba(243,217,140,0.16)');
    k.ball(8, 13, 2.5, MET); k.r(7, 6, 2, 7, O); k.r(7, 6, 1, 6, MET[2]);
    k.r(4, 2, 8, 1, O); k.r(3, 3, 10, 3, O); k.r(4, 3, 8, 2, v % 3 === 2 ? MET[1] : LIGHT); k.r(5, 2, 6, 1, PAPER[2]);
  },
  candle(k, v) {
    k.disc(8, 7, 5, 'rgba(243,200,110,0.18)');
    k.ball(8, 13, 3, ['#c8bc9c', '#8f8670', '#e8dcc0']);
    k.r(7, 6, 3, 7, O); k.r(8, 7, 1, 5, PAPER[2]); k.px(7, 7, PAPER[0]);
    k.r(8, 3, 1, 3, '#f0b040'); k.px(8, 4, LIGHT); k.px(8, 2, '#c86a2a');
    if (v % 2) { k.r(11, 9, 2, 5, O); k.r(11, 10, 1, 3, PAPER[1]); k.px(11, 8, '#f0b040'); }
  },
  firebarrel(k, v) {
    // a rusted drum burning scrap; the flames on top move (world-anim.js)
    k.ball(8, 9, 6.5, RUST); k.disc(8, 8.5, 4.8, O); k.disc(8, 8.5, 4, '#3a2418');
    k.disc(8, 8.5, 2.6, '#c4572a'); k.px(7, 8, '#f2c14e'); k.px(9, 9, '#e08a2c');
    for (const [x, y] of [[3, 7], [12, 7], [8, 14]]) k.px(x, y, RUST[1]);
    wear(k, v, 3, 3, 10, 10);
  },
  // -------------------------------------------- building parts and marks
  window(k, v) {
    // a pane set in the wall: frame, glass, cross bars (drawn over the wall)
    k.r(2, 2, 12, 12, O); k.r(3, 3, 10, 10, WOOD[1]); k.r(4, 4, 8, 8, v >= 7 ? '#2a3332' : '#5f8a8c');
    if (v < 7) { k.r(4, 4, 3, 1, '#a8cccc'); k.px(4, 5, '#a8cccc'); } else { k.line(4, 4, 9, 11, '#7aa0a0'); k.line(11, 4, 8, 8, '#7aa0a0'); }
    k.r(7, 4, 2, 8, WOOD[0]); k.r(4, 7, 8, 2, WOOD[0]);
  },
  glass(k, v) {
    for (const [x, y, s] of [[3, 4, 3], [9, 3, 2], [6, 9, 4], [11, 10, 2], [2, 12, 2]]) {
      k.line(x, y + s, x + s, y + s, '#3a5050'); k.line(x, y + s, x + Math.ceil(s / 2), y, '#a8d0d0'); k.line(x + Math.ceil(s / 2), y, x + s, y + s, '#6f9a9a');
    }
  },
  crack(k, v) {
    const c = 'rgba(15,15,12,0.7)';
    k.line(1, 2 + (v % 3), 7, 6, c); k.line(7, 6, 5, 11, c); k.line(5, 11, 13, 15, c); k.line(7, 6, 14, 4 + (v % 4), c); k.px(9, 9, c);
  },
  vent(k, v) {
    k.box(2, 2, 12, 12, MET); for (let y = 4; y < 12; y += 2) k.r(3, y, 10, 1, O);
    for (const [x, y] of [[3, 3], [12, 3], [3, 12], [12, 12]]) k.px(x, y, MET[2]);
    if (v >= 8) k.r(4, 8, 4, 3, '#2c1f16');
  },
  fan(k, v) {
    k.ball(8, 8, 7, MET); k.disc(8, 8, 5.5, '#2c3130');
    const b = v % 2 ? [[8, 3, 8, 7], [12, 11, 9, 9], [4, 11, 7, 9]] : [[12, 5, 9, 7], [10, 13, 8, 9], [3, 7, 7, 8]];
    for (const [x0, y0, x1, y1] of b) { k.line(x0, y0, x1, y1, MET[2]); k.line(x0 + 1, y0, x1 + 1, y1, MET[0]); }
    k.disc(8, 8, 1.5, MET[1]);
  },
  stone(k, v) {
    const s = v % 2 ? STONE : ['#7a7468', '#504b42', '#9c9686'];
    k.ball(7, 9, 5 + (v % 2), s); if (v % 3 === 0) k.ball(12, 12, 2.5, s); k.line(5, 9, 8, 11, s[1]);
  },
  // ---------------------------------------- machines and electronics
  terminal(k, v) {
    k.box(1, 2, 14, 10, MET); k.r(3, 4, 10, 6, SCREEN);
    if (v < 8) { k.r(4, 5, 6, 1, GLOW); k.r(4, 7, 4, 1, '#5f9a68'); k.px(9, 7, GLOW); } else { k.line(4, 4, 11, 9, '#4b6a60'); }
    k.box(3, 12, 10, 4, [MET[1], O, MET[0]], false); for (let x = 4; x < 12; x += 2) k.px(x, 13, MET[2]);
  },
  console(k, v) {
    k.box(1, 3, 14, 11, PAINT[(v + 3) % 5]); k.r(2, 4, 12, 4, '#2c3130');
    const leds = ['#c4552e', GLOW, LIGHT, '#5a9ab0'];
    for (let i = 0; i < 5; i++) k.r(3 + i * 2, 5 + (i % 2), 1, 1, leds[(i + v) % 4]);
    k.r(3, 9, 3, 3, MET[2]); k.r(8, 9, 2, 2, '#a8443a'); k.r(11, 9, 2, 3, MET[1]); k.px(12, 9, LIGHT);
  },
  radio(k, v) {
    k.line(11, 3, 15, 0, MET[2]);
    k.box(1, 4, 14, 10, v % 2 ? WOOD : PAINT[v % 5]);
    for (let y = 6; y < 12; y += 2) for (let x = 3; x < 8; x += 2) k.px(x, y, O);
    k.ball(11, 9, 2.2, MET, false); k.px(11, 9, O); k.r(9, 6, 5, 1, LIGHT);
  },
  battery(k, v) {
    k.box(2, 4, 12, 10, ['#2f3432', O, '#4b5150']); k.r(3, 7, 10, 3, v % 2 ? '#c8b878' : '#5a9ab0');
    k.r(4, 2, 3, 2, '#a8443a'); k.r(9, 2, 3, 2, MET[2]); k.px(5, 2, '#d86a5a');
    if (v >= 8) k.r(10, 10, 3, 2, '#8fb070');
  },
  generator(k, v) {
    const p = PAINT[(v + 3) % 5];
    k.box(1, 2, 14, 12, p); k.r(2, 3, 6, 7, MET[1]);
    for (let y = 4; y < 10; y += 2) k.r(3, y, 4, 1, O);
    k.r(9, 4, 4, 3, '#2c3130'); k.px(10, 5, v % 2 ? GLOW : '#c4552e'); k.r(9, 9, 4, 1, O);
    k.r(12, 0, 2, 3, O); k.r(2, 13, 3, 2, O); k.r(11, 13, 3, 2, O);
    wear(k, v, 1, 2, 14, 12);
  },
  engine(k, v) {
    k.box(1, 3, 14, 10, RUST); k.r(2, 4, 12, 3, MET[1]);
    for (let x = 3; x < 13; x += 3) { k.ball(x + 0.5, 5.5, 1.3, MET, false); }
    k.r(3, 8, 10, 1, O); k.r(3, 10, 10, 2, RUST[1]); k.r(13, 7, 2, 3, '#2c3130');
    wear(k, v, 1, 3, 14, 10);
  },
  conveyor(k, v) {
    k.box(0, 3, 16, 10, MET); k.r(1, 5, 14, 6, '#2c3130');
    for (let x = 1 + (v % 3); x < 15; x += 3) k.r(x, 5, 1, 6, MET[1]);
    k.r(0, 13, 2, 3, O); k.r(14, 13, 2, 3, O);
    if (v % 3 === 0) k.box(5, 4, 5, 5, WOOD, false);
  },
  forklift(k, v) {
    k.r(0, 4, 4, 1, MET[1]); k.r(0, 11, 4, 1, MET[1]);
    k.box(3, 2, 12, 12, ['#b08a2a', '#6b5418', '#d4ae48']); k.r(4, 3, 1, 10, O);
    k.r(8, 5, 5, 6, '#2c3130'); k.r(9, 6, 3, 2, MET[1]);
    k.r(4, 1, 3, 2, O); k.r(4, 13, 3, 2, O); k.r(12, 1, 3, 2, O); k.r(12, 13, 3, 2, O);
    wear(k, v, 3, 2, 12, 12);
  },
  gauge(k, v) {
    k.r(7, 11, 2, 5, O); k.ball(8, 7, 6, MET); k.disc(8, 7, 4.5, PAPER[2]);
    k.r(5, 4, 1, 1, '#a8443a'); k.r(11, 4, 1, 1, '#a8443a');
    const a = [[5, 5], [8, 3], [11, 5], [12, 8]][v % 4]; k.line(8, 7, a[0], a[1], O); k.px(8, 7, '#a8443a');
  },
  valve(k, v) {
    k.r(0, 6, 16, 4, O); k.r(0, 7, 16, 2, MET[0]); k.r(0, 7, 16, 1, MET[2]);
    const w = v % 2 ? ['#a8443a', '#6a2a22', '#d06a5a'] : ['#b08a2a', '#6b5418', '#d4ae48'];
    k.disc(8, 8, 6, O); k.disc(8, 8, 5, w[0]); k.disc(8, 8, 3.5, O); k.disc(8, 8, 2.5, '#2c3130');
    k.line(8, 3, 8, 13, w[0]); k.line(3, 8, 13, 8, w[0]); k.px(7, 4, w[2]);
  },
  pipe(k, v) {
    const p = v % 2 ? MET : RUST;
    k.sh(0, 5, 16, 6); k.r(0, 5, 16, 6, O); k.r(0, 6, 16, 4, p[0]); k.r(0, 6, 16, 1, p[2]); k.r(0, 9, 16, 1, p[1]);
    k.r(6, 4, 3, 8, O); k.r(7, 5, 1, 6, p[2]);
    if (v >= 8) { k.px(12, 10, '#5a9ab0'); k.px(12, 12, '#5a9ab0'); }
  },
  pump(k, v) {
    k.disc(9, 13, 3, 'rgba(90,140,150,0.5)');
    k.box(5, 4, 5, 10, v % 2 ? ['#4f6a5a', '#33463b', '#6f8f7c'] : RUST); k.r(10, 6, 4, 2, O); k.r(13, 8, 1, 2, O);
    k.line(7, 4, 2, 1, O); k.line(7, 3, 2, 0, MET[2]); k.px(1, 0, O);
  },
  antenna(k, v) {
    k.ball(8, 14, 2, MET); k.r(7, 1, 2, 13, O); k.r(7, 1, 1, 12, MET[2]);
    for (const [y, w] of [[3, 10], [6, 8], [9, 6]]) { k.r(8 - w / 2, y, w, 1, O); k.r(8 - w / 2 + 1, y, w - 2, 1, MET[0]); }
    k.px(7, 0, '#c4552e');
  },
  satellite(k, v) {
    k.r(7, 11, 2, 5, O);
    k.disc(8, 7, 6.5, O); k.disc(8, 7, 5.5, PORC[1]); k.disc(7, 6, 4.5, PORC[0]); k.disc(6, 5, 1.5, PORC[2]);
    k.line(8, 7, 12, 3, O); k.px(12, 3, '#a8443a');
    if (v >= 8) k.r(9, 8, 3, 2, RUST[0]);
  },
  // -------------------------------------------------------- tools, gear
  toolbox(k, v) {
    const p = v % 2 ? ['#a8443a', '#6a2a22', '#d06a5a'] : PAINT[v % 5];
    k.r(5, 2, 6, 1, O); k.r(5, 2, 1, 3, O); k.r(10, 2, 1, 3, O);
    k.box(1, 5, 14, 9, p); k.r(2, 8, 12, 1, O); k.r(7, 7, 2, 3, MET[2]);
    if (v % 3 === 0) { k.r(11, 3, 4, 2, MET[2]); }
  },
  wrench(k, v) {
    const m = MET; k.line(3, 13, 11, 5, O); k.line(4, 13, 12, 5, O); k.line(3, 12, 11, 4, m[2]); k.line(4, 12, 11, 5, m[0]);
    k.disc(12, 4, 3, O); k.disc(12, 4, 2, m[0]); k.px(13, 3, O); k.px(13, 2, O); k.px(14, 3, O);
    k.disc(3.5, 12.5, 2, O); k.disc(3.5, 12.5, 1.2, m[2]);
  },
  helmet(k, v) {
    const p = [['#b08a2a', '#6b5418', '#d4ae48'], ['#5d786a', '#3d5247', '#7c9a8a'], PORC][v % 3];
    k.r(2, 10, 12, 3, O); k.r(3, 11, 10, 1, p[1]);
    k.ball(8, 9, 5.5, p); k.r(7, 4, 2, 6, p[2]);
    if (v % 3 === 1) k.px(5, 7, LIGHT);
  },
  tire(k, v) {
    k.ball(8, 8, 7, ['#2c2f2e', '#151716', '#4b5150']); k.disc(8, 8, 3.5, O); k.disc(8, 8, 2.5, v % 2 ? MET[1] : '#3a3020');
    for (let a = 0; a < 8; a++) k.px(Math.round(8 + Math.cos(a * 0.785) * 5.5), Math.round(8 + Math.sin(a * 0.785) * 5.5), '#3e4342');
  },
  bicycle(k, v) {
    const f = PAINT[v % 5][0];
    for (const cx of [3.5, 12.5]) k.disc(cx, 11, 3.2, O);
    for (const cx of [3.5, 12.5]) { k.disc(cx, 11, 2.2, '#3a3f3c'); k.disc(cx, 11, 1.2, '#22251f'); k.px(cx, 11, MET[2]); }
    k.line(4, 11, 8, 6, f); k.line(8, 6, 12, 11, f); k.line(4, 11, 9, 11, f); k.line(8, 6, 11, 6, f);
    k.r(6, 5, 3, 1, O); k.r(11, 4, 1, 3, O); k.r(10, 4, 3, 1, MET[2]);
  },
  ladder(k, v) {
    k.sh(3, 0, 10, 16); k.r(3, 0, 2, 16, O); k.r(11, 0, 2, 16, O); k.r(4, 0, 1, 16, WOOD[2]); k.r(12, 0, 1, 16, WOOD[0]);
    for (let y = 2; y < 16; y += 3) { if (v >= 8 && y === 8) continue; k.r(5, y, 6, 1, WOOD[0]); k.r(5, y + 1, 6, 1, O); }
  },
  rope(k, v) {
    const c = ['#a08a5a', '#6b5a38', '#c4ad78'];
    k.ball(8, 8, 6.5, c); k.disc(8, 8, 4.5, c[1]); k.disc(8, 8, 3.5, c[0]); k.disc(8, 8, 1.5, O);
    k.line(13, 10, 15, 15, c[0]); k.px(15, 15, O);
  },
  chain(k, v) {
    for (let y = 0; y < 16; y += 4) {
      const x = 6 + ((y / 4) % 2);
      k.r(x, y, 4, 5, O); k.r(x + 1, y + 1, 2, 3, '#2c2f2e'); k.px(x, y, MET[2]); k.px(x + 3, y + 4, MET[1]);
    }
  },
  wire(k, v) {
    const c = v % 2 ? '#2c2f2e' : '#5a2a22';
    k.line(1, 12, 5, 4, c); k.line(5, 4, 10, 9, c); k.line(10, 9, 7, 13, c); k.line(7, 13, 14, 6, c); k.line(2, 12, 6, 4, c);
    k.px(14, 6, '#c87a40'); k.px(15, 5, '#c87a40'); k.px(1, 13, '#c87a40');
  },
  net(k, v) {
    const c = '#8a8060';
    for (let i = 1; i < 16; i += 3) { k.line(i, 1, i + 2, 14, c); k.line(1, i, 14, i + 1, c); }
    for (const [x, y] of [[2, 2], [13, 3], [3, 13], [12, 12]]) k.ball(x, y, 1.6, ['#c4552e', '#6a2a22', '#e08060'], false);
  },
  cage(k, v) {
    k.box(1, 2, 14, 13, ['#2c2f2e', O, MET[1]]); k.r(2, 3, 12, 11, 'rgba(30,30,25,0.6)');
    for (let x = 3; x < 14; x += 2) k.r(x, 3, 1, 11, MET[v % 2 ? 2 : 0]);
    k.r(2, 3, 12, 1, MET[2]); k.r(2, 8, 12, 1, MET[0]);
    if (v >= 7) k.r(7, 9, 3, 5, 'rgba(20,20,15,0.9)');
  },
  // -------------------------------------------------------------- storage
  barrel(k, v) {
    const p = [RUST, PAINT[2], ['#4f6a3a', '#33461f', '#6f8f4c'], PAINT[3]][v % 4];
    k.ball(8, 8, 6.8, p); k.disc(8, 8, 5, p[1]); k.disc(8, 8, 4.2, p[0]);
    k.px(10, 6, O); k.px(5, 9, p[2]);
    if (v % 4 === 2) { k.px(7, 7, LIGHT); k.px(8, 8, O); k.px(9, 7, LIGHT); }
    wear(k, v, 3, 3, 10, 10);
  },
  crate(k, v) {
    const w = v % 3 === 2 ? ['#8a7350', '#5c4b33', '#aa9068'] : WOOD;
    k.box(1, 1, 14, 14, w); k.r(2, 5, 12, 1, w[1]); k.r(2, 10, 12, 1, w[1]);
    k.line(2, 13, 13, 2, w[1]); k.line(2, 2, 2, 13, w[2]);
    if (v % 4 === 0) k.r(5, 7, 6, 2, '#2c2f2e');
    wear(k, v, 1, 1, 14, 14);
  },
  sack(k, v) {
    const c = ['#a08a5a', '#6b5a38', '#c4ad78'];
    k.ball(8, 9.5, 5.8, c); k.r(6, 2, 4, 3, O); k.r(7, 2, 2, 3, c[0]); k.r(5, 4, 6, 1, '#5a4632');
    k.r(6, 9, 4, 1, c[1]);
    if (v % 3 === 0) { k.px(4, 14, '#d8c890'); k.px(5, 15, '#d8c890'); k.px(3, 15, '#d8c890'); }
  },
  hay(k, v) {
    const c = ['#b8a058', '#7a6838', '#d8c47a'];
    k.box(1, 3, 14, 11, c); for (let x = 3; x < 14; x += 2) k.r(x, 4, 1, 9, c[1]);
    k.r(4, 3, 1, 11, '#5a4632'); k.r(11, 3, 1, 11, '#5a4632');
    k.px(0, 7, c[2]); k.px(15, 9, c[2]);
  },
  // --------------------------------------------------------------- plants
  grass(k, v) {
    const g = PLANT;
    for (const [x, h] of [[3, 7], [6, 10], [9, 8], [12, 6]]) { k.line(x, 14, x - 1 + (v % 3), 14 - h, g[1]); k.line(x + 1, 14, x + 1 + (v % 2), 15 - h, g[2]); }
  },
  reeds(k, v) {
    for (const [x, h] of [[3, 11], [6, 13], [9, 10], [12, 12]]) {
      k.line(x, 15, x + (x % 2), 15 - h, PLANT[1]); k.r(x + (x % 2) - 0, 15 - h, 2, 3, '#5a3a22'); k.px(x + (x % 2), 15 - h, '#7a5432');
    }
    k.line(1, 15, 3, 9, PLANT[2]); k.line(14, 15, 13, 10, PLANT[2]);
  },
  fern(k, v) {
    for (const [dx, dy] of [[-6, -4], [6, -4], [-5, 3], [5, 3], [0, -6]]) {
      k.line(8, 9, 8 + dx, 9 + dy, PLANT[1]);
      for (let i = 1; i < 5; i++) k.px(8 + (dx * i) / 5 + (i % 2 ? 1 : -1), 9 + (dy * i) / 5, PLANT[(i + v) % 2 ? 0 : 2]);
    }
  },
  roots(k, v) {
    const c = ['#6b4e32', '#45311f', '#8a6a46'];
    k.line(0, 4, 6, 7, O); k.line(6, 7, 15, 5, O); k.line(6, 7, 4, 15, O); k.line(6, 7, 12, 13, O);
    k.line(0, 3, 6, 6, c[0]); k.line(6, 6, 15, 4, c[2]); k.line(5, 7, 3, 15, c[0]); k.line(7, 7, 13, 13, c[1]);
  },
  vine(k, v) {
    k.line(8, 0, 6, 5, PLANT[1]); k.line(6, 5, 10, 10, PLANT[1]); k.line(10, 10, 7, 16, PLANT[1]);
    for (const [x, y] of [[5, 2], [9, 4], [5, 8], [11, 9], [7, 12], [9, 14]]) { k.r(x, y, 2, 2, PLANT[0]); k.px(x, y, PLANT[2]); }
    if (v % 3 === 0) k.px(10, 5, '#c8b0d0');
  },
  flower(k, v) {
    const pet = ['#d8a040', '#c86a6a', '#c8c0e0', '#e0d070', '#a07ac0'][v % 5];
    for (const [x, y] of [[4, 6], [8, 3], [12, 7], [6, 10], [11, 11]]) {
      k.line(x, y + 2, x, 15, PLANT[1]);
      k.px(x - 1, y, pet); k.px(x + 1, y, pet); k.px(x, y - 1, pet); k.px(x, y + 1, pet); k.px(x, y, '#e8d890');
    }
  },
  planter(k, v) {
    k.r(4, 1, 2, 9, PLANT[1]); k.r(9, 2, 2, 8, PLANT[1]);
    k.ball(5, 4, 3, PLANT, false); k.ball(10, 5, 3, PLANT, false); k.ball(7.5, 2.5, 2.5, PLANT, false);
    k.box(2, 9, 12, 6, v % 2 ? ['#9a5a3a', '#6a3a22', '#b8785a'] : WOOD); k.r(3, 10, 10, 1, '#3a2a1a');
  },
  mushroom(k, v) {
    const cap = [['#a8443a', '#6a2a22', '#d06a5a'], ['#b8a078', '#7a6848', '#d8c49c'], ['#7a8a9a', '#4a5866', '#a0b0c0']][v % 3];
    for (const [x, y, s] of [[5, 8, 3.2], [11, 6, 2.6], [10, 12, 2]]) {
      k.r(x - 1, y, 2, s + 2, PAPER[0]); k.ball(x, y, s, cap, true);
      if (v % 3 === 0) { k.px(x - 1, y - 1, PAPER[2]); }
    }
  },
  stump(k, v) {
    k.ball(8, 9, 6, WOOD); k.disc(8, 8, 4.5, '#b8955e'); k.disc(8, 8, 3, '#9c7a4a'); k.disc(8, 8, 1.5, '#b8955e');
    k.line(2, 13, 0, 15, WOOD[1]); k.line(13, 13, 15, 15, WOOD[1]);
    if (v % 2) k.line(8, 8, 11, 4, O);
  },
  scarecrow(k, v) {
    const cl = CLOTH[v % 5];
    k.r(7, 4, 2, 12, O); k.r(7, 4, 1, 11, WOOD[2]);
    k.r(1, 6, 14, 2, O); k.r(2, 6, 12, 1, WOOD[2]);
    k.box(5, 6, 6, 6, cl); k.ball(8, 3.5, 3, ['#c4ad78', '#8a7a50', '#e0cc96'], false);
    k.r(4, 0, 8, 2, O); k.r(5, 0, 6, 1, '#6b5a38'); k.px(7, 3, O); k.px(9, 3, O);
    k.px(1, 8, '#c4ad78'); k.px(14, 8, '#c4ad78');
  },
  // ------------------------------------------------------ remains, stone
  bone(k, v) {
    const b = BONE;
    k.line(3, 12, 12, 4, O); k.line(4, 12, 13, 4, O); k.line(4, 11, 12, 4, b[0]);
    for (const [x, y] of [[2, 12], [4, 14], [12, 2], [14, 4]]) { k.disc(x, y, 1.6, O); k.disc(x, y, 1, b[0]); }
    if (v % 2) { k.line(2, 4, 7, 6, b[1]); k.line(9, 13, 14, 11, b[1]); }
  },
  skull(k, v) {
    k.ball(8, 7, 5.5, [BONE[0], BONE[1], '#ece4cc']); k.r(5, 11, 6, 3, O); k.r(6, 11, 4, 2, BONE[0]);
    k.r(5, 7, 2, 2, O); k.r(9, 7, 2, 2, O); k.px(8, 10, O); k.px(7, 12, O); k.px(9, 12, O);
    if (v >= 7) k.line(6, 3, 9, 6, BONE[1]);
  },

  // --------------------------------------------- large: several squares
  boat(k, v) {
    const w = v % 2 ? WOOD : ['#4f6478', '#344453', '#6e86a0'];
    k.disc(17, 9, 7, SH);
    k.r(4, 2, 22, 12, O); k.r(26, 4, 3, 8, O); k.r(29, 6, 2, 4, O); k.r(2, 4, 2, 8, O);
    k.r(4, 3, 22, 10, w[0]); k.r(26, 5, 3, 6, w[0]); k.r(29, 7, 1, 2, w[0]); k.r(3, 5, 1, 6, w[0]);
    k.r(4, 3, 22, 1, w[2]); k.r(5, 5, 20, 6, w[1]);
    for (const x of [9, 17]) k.r(x, 4, 2, 8, WOOD[2]);
    k.line(12, 1, 22, 15, O); k.line(12, 0, 22, 14, WOOD[0]);
    wear(k, v, 4, 3, 22, 10);
  },
  car(k, v) {
    const p = PAINT[v % 5];
    k.sh(1, 2, 30, 12);
    for (const x of [5, 22]) { k.r(x, 1, 5, 2, O); k.r(x, 13, 5, 2, O); }
    k.r(2, 2, 28, 12, O); k.r(1, 3, 30, 10, O);
    k.r(2, 3, 28, 10, p[0]); k.r(2, 3, 28, 1, p[2]); k.r(2, 12, 28, 1, p[1]);
    k.r(9, 3, 13, 10, p[1]); k.r(10, 4, 11, 8, p[2]);
    k.r(8, 3, 2, 10, v >= 6 ? '#1c2524' : '#3d5656'); k.r(21, 4, 2, 8, '#3d5656');
    if (v < 6) { k.px(8, 4, '#a8cccc'); k.px(8, 5, '#a8cccc'); } else k.line(8, 4, 9, 11, '#6f9a9a');
    k.r(1, 4, 1, 2, LIGHT); k.r(1, 10, 1, 2, LIGHT); k.r(30, 4, 1, 2, '#a8443a'); k.r(30, 10, 1, 2, '#a8443a');
    if (v >= 4) { k.r(13, 6, 4, 3, RUST[0]); k.px(26, 9, RUST[1]); k.px(4, 5, RUST[0]); }
  },
  truck(k, v) {
    const p = PAINT[(v + 1) % 5];
    k.sh(1, 4, 46, 24);
    for (const x of [5, 30, 38]) { k.r(x, 3, 6, 3, O); k.r(x, 26, 6, 3, O); }
    k.box(1, 6, 14, 20, p, false); k.r(3, 8, 3, 16, '#3d5656'); k.px(3, 9, '#a8cccc'); k.r(7, 8, 6, 16, p[2]); k.r(1, 9, 1, 3, LIGHT); k.r(1, 20, 1, 3, LIGHT);
    k.r(15, 10, 2, 12, O);
    k.box(17, 4, 30, 24, v % 2 ? MET : RUST, false);
    for (let x = 20; x < 46; x += 4) k.r(x, 5, 1, 22, v % 2 ? MET[1] : RUST[1]);
    if (v % 3 === 0) { k.box(22, 8, 8, 7, WOOD, false); k.box(31, 15, 8, 8, WOOD, false); }
    wear(k, v, 17, 4, 30, 24);
  },
  bus(k, v) {
    const p = v % 2 ? ['#a88b3c', '#6e5a24', '#cbae5c'] : ['#5d786a', '#3d5247', '#7c9a8a'];
    k.sh(1, 3, 78, 26);
    for (const x of [8, 60]) { k.r(x, 2, 8, 3, O); k.r(x, 27, 8, 3, O); }
    k.r(1, 3, 78, 26, O); k.r(2, 4, 76, 24, p[0]); k.r(2, 4, 76, 1, p[2]); k.r(2, 26, 76, 1, p[1]);
    k.r(4, 6, 3, 20, '#3d5656'); k.px(4, 7, '#a8cccc');
    for (let x = 10; x < 74; x += 8) { k.r(x, 5, 6, 3, x % 16 === 2 && v >= 5 ? '#1c2524' : '#3d5656'); k.r(x, 24, 6, 3, '#3d5656'); }
    k.r(10, 11, 64, 10, p[1]); k.r(11, 12, 62, 8, p[2]);
    for (const x of [22, 48]) k.box(x, 13, 7, 6, MET, false);
    k.r(1, 7, 1, 3, LIGHT); k.r(1, 22, 1, 3, LIGHT);
    if (v >= 4) { k.r(36, 14, 6, 4, RUST[0]); k.r(66, 8, 4, 3, RUST[1]); k.r(14, 22, 5, 2, RUST[0]); }
  },
  tractor(k, v) {
    const p = v % 2 ? ['#a8443a', '#6a2a22', '#d06a5a'] : ['#5d786a', '#3d5247', '#7c9a8a'];
    k.sh(2, 2, 28, 28);
    for (const y of [1, 23]) { k.box(2, y, 12, 8, ['#2c2f2e', '#151716', '#4b5150'], false); for (let x = 4; x < 13; x += 2) k.r(x, y + 1, 1, 6, '#151716'); }
    for (const y of [6, 22]) k.box(22, y, 7, 5, ['#2c2f2e', '#151716', '#4b5150'], false);
    k.box(6, 9, 22, 14, p, false); k.r(18, 11, 9, 10, p[1]); for (let y = 12; y < 20; y += 2) k.r(19, y, 7, 1, O);
    k.box(6, 11, 9, 10, ['#3d5656', '#22302f', '#a8cccc'], false); k.r(8, 13, 5, 6, MET[1]);
    k.r(24, 9, 2, 3, O);
    wear(k, v, 6, 9, 22, 14);
  },
  stall(k, v) {
    const a = [['#a8443a', '#e0d6b8'], ['#4f6478', '#e0d6b8'], ['#5d786a', '#d8cfa8']][v % 3];
    k.sh(1, 1, 30, 29);
    k.r(2, 14, 2, 16, O); k.r(28, 14, 2, 16, O);
    k.box(1, 17, 30, 11, WOOD, false); k.r(2, 20, 28, 1, WOOD[1]);
    const goods = ['#c86a3a', '#8aa453', '#d8b840', '#a8443a', '#7a5a8a', PAPER[2]];
    for (let i = 0; i < 6; i++) k.ball(5 + i * 4.4, 23, 1.8, [goods[(i + v) % 6], O, '#f0e8d0'], false);
    k.r(0, 1, 32, 15, O);
    for (let x = 1; x < 31; x += 4) { k.r(x, 2, 2, 12, a[0]); k.r(x + 2, 2, 2, 12, a[1]); }
    for (let x = 1; x < 31; x += 4) { k.r(x, 14, 2, 2, a[0]); k.r(x + 2, 14, 2, 1, a[1]); }
    k.r(1, 2, 30, 1, 'rgba(255,255,255,0.18)'); k.r(1, 8, 30, 1, 'rgba(0,0,0,0.15)');
    if (v >= 7) k.r(18, 3, 6, 5, O);
  },
  bigtree(k, v) {
    k.disc(17, 18, 13, SH);
    if (v >= 7) {
      k.disc(16, 16, 4, O); k.disc(16, 16, 3, WOOD[0]);
      for (const [x, y] of [[3, 4], [29, 6], [4, 27], [27, 28], [16, 1], [1, 16], [30, 17]]) { k.line(16, 16, x, y, O); k.line(16, 15, x, y - 1, WOOD[1]); }
      return;
    }
    const g = v % 3 === 1 ? ['#6a7a3a', '#465226', '#94a456'] : PLANT;
    k.disc(16, 16, 14.5, O);
    k.disc(16, 16, 13.5, g[1]);
    for (const [x, y, s] of [[10, 10, 7], [21, 9, 7], [10, 21, 7], [22, 21, 7], [16, 15, 8]]) k.disc(x, y, s, g[0]);
    for (const [x, y, s] of [[8, 8, 3], [19, 7, 3], [8, 19, 2.5], [14, 13, 3], [21, 18, 2.5]]) k.disc(x, y, s, g[2]);
    for (const [x, y] of [[12, 24], [25, 14], [18, 26], [5, 14]]) k.px(x, y, g[1]);
    if (v % 3 === 2) for (const [x, y] of [[11, 12], [20, 10], [15, 21], [24, 22]]) k.px(x, y, '#c86a3a');
  },
  watertower(k, v) {
    k.disc(25, 26, 20, SH);
    for (const [x, y] of [[4, 4], [42, 4], [4, 42], [42, 42]]) { k.r(x, y, 3, 3, O); k.r(x, y, 2, 2, MET[2]); }
    for (const [x0, y0, x1, y1] of [[5, 5, 43, 43], [43, 5, 5, 43], [5, 5, 43, 5], [5, 43, 43, 43], [5, 5, 5, 43], [43, 5, 43, 43]]) k.line(x0, y0, x1, y1, MET[1]);
    const t = v % 2 ? RUST : MET;
    k.disc(24, 24, 17, O); k.disc(24, 24, 16, t[1]); k.disc(23, 23, 15, t[0]);
    k.disc(24, 24, 11, O); k.disc(24, 24, 10, t[0]); k.disc(21, 21, 4, t[2]); k.disc(24, 24, 3, O); k.disc(24, 24, 2, t[1]);
    for (let y = 30; y < 46; y += 2) k.r(31, y, 3, 1, O); k.r(31, 30, 1, 16, O); k.r(33, 30, 1, 16, O);
    wear(k, v, 10, 10, 28, 28);
  },
  press(k, v) {
    k.sh(1, 1, 30, 30);
    k.box(1, 1, 30, 30, MET, false);
    for (let x = 2; x < 30; x += 4) { k.r(x, 2, 2, 2, '#c8a030'); k.r(x + 2, 2, 2, 2, O); k.r(x, 28, 2, 2, '#c8a030'); k.r(x + 2, 28, 2, 2, O); }
    k.box(7, 6, 18, 18, PAINT[(v + 4) % 5], false); k.r(9, 8, 14, 3, O); k.r(10, 9, 12, 1, MET[2]);
    k.box(10, 12, 12, 10, MET, false); k.r(12, 14, 8, 6, '#2c3130');
    k.ball(27, 9, 2.5, MET, false); k.px(27, 9, '#a8443a'); k.r(26, 13, 3, 6, '#2c3130'); k.px(27, 14, v % 2 ? GLOW : '#c4552e');
    wear(k, v, 1, 1, 30, 30);
  },
  tank(k, v) {
    const t = [['#9aa29d', '#6f7774', '#c8ccc6'], ['#5d786a', '#3d5247', '#7c9a8a'], RUST][v % 3];
    k.disc(17, 17, 15, SH);
    k.disc(16, 16, 15, O); k.disc(16, 16, 14, t[1]); k.disc(15, 15, 13, t[0]);
    k.disc(16, 16, 9, t[1]); k.disc(16, 16, 8, t[0]); k.disc(12, 12, 3, t[2]);
    k.box(13, 13, 6, 6, MET, false); k.px(15, 15, O);
    k.r(23, 21, 6, 5, '#c8a030'); k.px(25, 22, O); k.px(26, 23, O); k.px(25, 24, O);
    wear(k, v, 6, 6, 20, 20);
  },
  cart(k, v) {
    // a two-wheeled hand cart, load by variant
    k.sh(1, 2, 30, 12);
    k.r(25, 6, 7, 1, O); k.r(25, 9, 7, 1, O); k.r(25, 6, 6, 1, WOOD[2]); k.r(25, 9, 6, 1, WOOD[0]);
    for (const y of [0, 13]) { k.r(9, y, 8, 3, O); k.r(10, y + 1, 6, 1, '#3a3f3c'); }
    k.box(2, 2, 23, 12, WOOD, false); for (let x = 6; x < 24; x += 4) k.r(x, 3, 1, 10, WOOD[1]);
    if (v % 3 === 0) { k.ball(8, 7, 3, ['#a08a5a', '#6b5a38', '#c4ad78'], false); k.ball(15, 8, 3, ['#a08a5a', '#6b5a38', '#c4ad78'], false); }
    if (v % 3 === 1) { k.box(5, 4, 7, 6, WOOD, false); k.ball(17, 8, 3, RUST, false); }
    wear(k, v, 2, 2, 23, 12);
  },
  altar(k, v) {
    k.sh(1, 2, 30, 12);
    k.box(1, 2, 30, 12, STONE, false); k.r(2, 3, 28, 1, STONE[2]);
    k.r(10, 2, 12, 12, '#6a2a22'); k.r(11, 2, 10, 12, '#8a3a2e'); k.r(15, 4, 2, 7, LIGHT); k.r(13, 6, 6, 2, LIGHT);
    for (const x of [4, 7, 25, 28]) { k.r(x, 5, 1, 4, PAPER[2]); k.px(x, 4, '#f0b040'); k.disc(x + 0.5, 4, 2, 'rgba(243,200,110,0.2)'); }
    if (v % 2) k.r(5, 11, 4, 1, '#5a2018');
  },
  bike(k, v) {
    const p = [['#2c2f2e', '#151716', '#4b5150'], ['#a8443a', '#6a2a22', '#d06a5a']][v % 2];
    k.sh(1, 4, 30, 9);
    k.ball(5, 8, 4.5, ['#2c2f2e', '#151716', '#4b5150'], false); k.ball(26, 8, 4.5, ['#2c2f2e', '#151716', '#4b5150'], false);
    k.disc(5, 8, 1.5, MET[2]); k.disc(26, 8, 1.5, MET[2]);
    k.box(9, 5, 14, 6, p, false); k.r(12, 6, 6, 4, MET[1]); k.r(10, 6, 2, 4, O);
    k.line(21, 3, 25, 5, MET[2]); k.line(21, 13, 25, 11, MET[2]); k.r(20, 2, 2, 12, O);
    k.r(8, 11, 6, 2, MET[2]); k.px(14, 12, '#c4552e');
    for (const [x, y] of [[14, 4], [17, 12]]) { k.px(x, y, '#c8c0a0'); k.px(x + 1, y, O); }
  },
  throne(k, v) {
    k.sh(2, 1, 28, 30);
    k.box(4, 1, 24, 8, ['#5c5a52', '#3a3934', '#7a786c'], false);
    for (let x = 6; x < 26; x += 5) { k.r(x, 0, 3, 3, O); k.r(x + 1, 0, 1, 2, '#a3823a'); }
    k.box(2, 8, 6, 20, STONE, false); k.box(24, 8, 6, 20, STONE, false);
    k.box(8, 9, 16, 19, ['#6a2a22', '#45180f', '#8a3a2e'], false); k.r(10, 11, 12, 8, '#8a3a2e'); k.r(10, 11, 12, 1, '#a85040');
    for (const x of [3, 25]) k.ball(x + 2, 9, 2, ['#a3823a', '#6b5424', '#ceaa5a'], false);
    k.r(9, 26, 14, 4, STONE[1]);
    if (v >= 7) { k.line(11, 13, 16, 20, '#45180f'); k.px(27, 20, O); }
  },
  pod(k, v) {
    k.disc(17, 17, 15, SH);
    k.ball(16, 16, 14.5, PORC, false); k.disc(16, 16, 11, O);
    k.disc(16, 16, 10, v >= 7 ? '#2a3332' : '#4f8a7a'); k.disc(13, 13, 4, v >= 7 ? '#3a4a48' : '#8fd1b8');
    if (v < 7) { k.disc(17, 18, 3, '#3a6a5a'); k.px(17, 17, '#2a4a40'); } else { k.line(9, 10, 22, 21, '#6f9a9a'); k.line(20, 8, 14, 24, '#6f9a9a'); }
    for (const a of [0.4, 2, 3.6, 5.2]) { const x = Math.round(16 + Math.cos(a) * 12.5), y = Math.round(16 + Math.sin(a) * 12.5); k.r(x - 1, y - 1, 3, 3, O); k.px(x, y, (v + a) % 2 > 1 ? GLOW : '#5a9ab0'); }
  },
  // ---- atlas dressing (Worker C): ground storytelling and easter eggs ----
  vending(k, v) {
    // a drinks machine: glass front with rows of cans, a lit coin panel
    const p = PAINT[(v + 1) % 5];
    k.box(2, 0, 12, 16, p); k.r(3, 1, 10, 1, p[2]);
    k.r(3, 2, 7, 11, O); k.r(4, 3, 5, 9, SCREEN);
    for (const y of [4, 7, 10]) for (const x of [4, 6, 8]) k.px(x, y, ['#c4552e', '#e0c060', '#6ea0c0'][(x + y + v) % 3]);
    k.r(11, 3, 2, 3, O); k.px(11, 4, v >= 8 ? '#5a2a22' : '#8fe0ff'); k.px(12, 4, v >= 8 ? '#3a2a22' : '#f3d98c');
    k.r(11, 8, 2, 1, MET[2]); k.r(4, 13, 6, 2, O);
    if (v >= 8) k.line(4, 3, 8, 11, '#a8cccc');
    wear(k, v, 2, 0, 12, 16);
  },
  jukebox(k, v) {
    // an arched music box: chrome top, coloured tubes, a speaker grille
    k.sh(2, 1, 12, 15); k.r(3, 3, 10, 13, O); k.disc(8, 5, 5, O); k.disc(8, 5, 4, '#8a3a2e');
    k.r(4, 5, 8, 10, '#6a2a22'); k.disc(8, 5, 3, '#d8a040'); k.disc(8, 5, 2, '#f3d98c');
    k.r(4, 8, 1, 6, '#e08a2c'); k.r(11, 8, 1, 6, '#6ea0c0');
    for (let y = 9; y < 14; y += 2) k.r(6, y, 4, 1, O);
    k.r(5, 15, 6, 1, MET[1]);
  },
  phonebooth(k, v) {
    // a public telephone cabin seen from above: roof, glass sides, the receiver hanging
    const p = [['#a8443a', '#6a2a22', '#d06a5a'], ['#4f6478', '#344453', '#6e86a0']][v % 2];
    k.sh(1, 0, 14, 16); k.box(1, 0, 14, 16, p, false);
    k.r(3, 3, 10, 11, '#6f9a9a'); k.r(4, 4, 8, 9, '#3d5656'); k.r(4, 4, 2, 9, '#8ab8b8');
    k.r(9, 6, 3, 4, O); k.r(10, 7, 1, 2, MET[2]); k.line(10, 10, 8, 12, O);
    k.r(3, 1, 10, 1, PAPER[2]);
    if (v >= 8) { k.line(5, 5, 9, 11, '#a8cccc'); k.px(12, 13, '#3b2a1f'); }
  },
  mannequin(k, v) {
    // a shop dummy on its stand, from above with a slight front: pale, blank, dressed by variant
    const cl = CLOTH[v % 5];
    k.disc(9, 14, 3, SH); k.r(7, 13, 2, 3, O); k.r(5, 15, 6, 1, MET[1]);
    k.box(4, 6, 8, 8, cl); k.r(5, 7, 6, 1, cl[2]);
    k.r(2, 7, 2, 5, O); k.r(12, 7, 2, 5, O); k.px(2, 8, PORC[2]); k.px(13, 8, PORC[2]); k.px(2, 11, PORC[0]); k.px(13, 11, PORC[0]);
    k.ball(8, 3.5, 3, PORC, false);
    if (v >= 8) { k.r(10, 2, 2, 1, O); k.px(12, 9, PORC[0]); }
  },
  trolley(k, v) {
    // a supermarket cart: a wire basket on four small wheels, the handle bar
    k.sh(2, 3, 12, 10);
    k.r(2, 3, 12, 9, O); k.r(3, 4, 10, 7, '#3a3f3c');
    for (let x = 4; x < 13; x += 2) k.r(x, 4, 1, 7, MET[2]);
    for (let y = 5; y < 11; y += 2) k.r(3, y, 10, 1, MET[0]);
    k.r(1, 2, 14, 1, MET[2]); k.px(1, 2, '#c4552e'); k.px(14, 2, '#c4552e');
    for (const [x, y] of [[3, 12], [11, 12]]) { k.r(x, y, 2, 2, O); }
    if (v % 3 === 0) { k.r(5, 6, 3, 3, '#8a7a48'); k.r(9, 7, 2, 3, '#a8443a'); }
    if (v >= 8) k.line(3, 4, 12, 10, '#87563a');
  },
  capsule(k, v) {
    // a time capsule: a capped steel cylinder half out of the earth, a little plaque
    k.disc(8, 9, 6.5, '#3b2a1f'); k.disc(8, 9, 5.5, '#5d4d39');
    k.ball(8, 8, 4.5, MET, false); k.disc(8, 8, 2.5, MET[1]); k.disc(7, 7, 1, MET[2]);
    k.r(4, 13, 8, 3, O); k.r(5, 14, 6, 1, '#c8a030');
    if (v % 2) { k.px(11, 5, O); k.px(12, 6, O); }
  },
  barrier(k, v) {
    // a striped road barrier on two trestles, two cells wide
    k.sh(1, 6, 30, 6);
    for (const x of [3, 26]) { k.r(x, 4, 3, 10, O); k.r(x + 1, 5, 1, 8, MET[2]); }
    k.r(0, 6, 32, 5, O);
    for (let x = 1; x < 31; x += 4) { k.r(x, 7, 2, 3, v >= 8 ? '#9c766c' : '#c4452e'); k.r(x + 2, 7, 2, 3, v >= 8 ? '#a19676' : '#e8e0cc'); }
    if (v % 2) { k.ball(28, 3, 1.5, ['#c08030', '#7a4a20', '#f3c060'], false); }
    if (v >= 8) { k.r(14, 6, 3, 5, '#583726'); }
  },
  debris(k, v) {
    // fallen bricks, plaster and a splintered board
    const pts = [[2, 3], [9, 2], [5, 9], [12, 8], [3, 13], [10, 13]];
    pts.forEach(([x, y], i) => { if ((i + v) % 5 === 4) return; const c = i % 3 === 0 ? ['#925e46', '#5e3a2a', '#b07a5e'] : STONE; k.box(x, y, 3 + (i % 2), 2 + ((i + v) % 2), c); });
    k.line(1, 7 + (v % 3), 9, 5 + (v % 3), WOOD[1]); k.px(7, 11, PAPER[0]);
  },
  ashpit(k, v) {
    // a cold campfire: a ring of stones round charcoal and grey ash
    k.disc(8, 8, 6, '#3d3833'); k.disc(8, 8, 4, '#8a857a'); k.disc(8, 8, 2.5, '#2a2622');
    k.line(5, 7, 11, 9, '#1b1d1a'); k.line(6, 10, 10, 6, '#4a3020');
    for (let a = 0; a < 8; a++) { const x = Math.round(8 + Math.cos(a * 0.785) * 6), y = Math.round(8 + Math.sin(a * 0.785) * 6); k.r(x - 1, y - 1, 2, 2, STONE[(a + v) % 3]); k.px(x, y, O); }
    if (v % 3 === 1) k.px(8, 8, '#c4572a');
  },
  skeleton(k, v) {
    // human remains lying on the ground, an arm thrown out
    const b = BONE;
    k.disc(4, 4, 2.5, O); k.disc(4, 4, 2, b[0]); k.px(3, 4, O); k.px(5, 4, O);
    k.r(5, 6, 1, 1, b[1]);
    for (let i = 0; i < 4; i++) k.r(5 + i, 7 + i, 4, 1, i % 2 ? b[1] : b[0]);
    k.line(6, 6, 11, 11, b[0]); k.line(11, 11, 14, 14, b[1]); k.line(10, 12, 9, 15, b[1]);
    k.line(6, 7, 1, 10, b[1]); k.line(7, 6, 12, 4, b[1]);
    if (v % 2) { k.r(7, 8, 4, 3, CLOTH[v % 5][1]); }
  },
  teddy(k, v) {
    // a small worn plush bear sitting up
    const c = [['#9c7650', '#6a5038', '#c09a70'], ['#8a7a5f', '#5e5540', '#ab9c7a']][v % 2];
    k.ball(8, 11, 3.5, c); k.ball(8, 6, 3, c, false);
    k.disc(5.5, 3.5, 1.3, c[1]); k.disc(10.5, 3.5, 1.3, c[1]);
    k.px(7, 6, O); k.px(9, 6, O); k.px(8, 7, c[1]);
    k.ball(4.5, 10, 1.5, c, false); k.ball(11.5, 10, 1.5, c, false);
    if (v >= 8) { k.px(9, 6, PAPER[2]); k.r(7, 12, 2, 1, '#e8dcc0'); }
  },
  billboard(k, v) {
    // a roadside hoarding three cells wide: two legs, a faded old-world picture
    k.sh(1, 2, 46, 11);
    for (const x of [8, 37]) { k.r(x, 10, 3, 6, O); k.r(x + 1, 10, 1, 5, MET[2]); }
    k.r(0, 1, 48, 11, O); k.r(1, 2, 46, 9, ['#cbb98c', '#9ab0a8', '#c8a08a'][v % 3]);
    k.r(1, 2, 46, 1, PAPER[2]);
    // a sun and a road: the promise of a holiday, letters bleached away
    k.disc(9, 6, 3, '#e0a040'); k.r(1, 9, 46, 2, '#7a6a50'); k.r(16, 4, 22, 2, '#6a2a22'); k.r(16, 7, 14, 1, '#4f6478');
    if (v >= 7) { k.r(30, 2, 10, 9, '#8a7a5f'); k.line(30, 2, 39, 10, O); k.r(40, 6, 7, 5, O); }
  },
  hydrant(k, v) {
    const p = v % 2 ? ['#c4452e', '#8a2a1e', '#e06a50'] : ['#c8a030', '#8a6a20', '#e8c060'];
    k.ball(8, 10, 4.5, p); k.r(3, 9, 10, 2, O); k.r(4, 9, 8, 1, p[0]); k.ball(8, 9, 2, MET, false);
    if (v >= 8) k.r(5, 11, 3, 2, '#583726');
  },
  signal(k, v) {
    // a traffic light, dark, on its pole
    k.disc(8, 14, 2.5, SH); k.r(7, 9, 2, 6, O); k.r(7, 9, 1, 5, MET[2]);
    k.box(4, 0, 8, 11, ['#3a3f3c', '#202322', '#5a605d']);
    [['#5a2a22', 2], ['#5a4a22', 5], ['#24402c', 8]].forEach(([c, y], i) => { k.r(6, y, 4, 2, c); if (v % 3 === i && v < 8) k.r(6, y, 4, 2, ['#d04030', '#e0a030', '#50c070'][i]); });
  },
  bedroll(k, v) {
    const cl = CLOTH[(v + 3) % 5];
    k.sh(2, 3, 12, 11); k.box(2, 3, 12, 11, cl); k.r(3, 4, 10, 2, cl[2]);
    k.ball(4, 8, 2, cl, false); k.r(6, 6, 1, 7, cl[1]);
    if (v % 2) k.box(9, 1, 5, 4, ['#a08a5a', '#6b5a38', '#c4ad78'], false);
  },
  swing(k, v) {
    // a playground swing set, two cells wide: an A-frame each side, two seats on chains
    for (const x of [1, 28]) { k.r(x + 1, 15, 3, 1, SH); }
    for (const x of [1, 28]) { k.line(x, 0, x, 15, O); k.line(x + 2, 0, x + 2, 15, O); k.r(x + 1, 1, 1, 14, MET[0]); }
    k.r(2, 1, 28, 3, O); k.r(3, 2, 26, 1, ['#c4452e', '#4f6478', '#c8a030'][v % 3]);
    for (const x of [9, 20]) { k.line(x, 4, x, 10, MET[2]); k.line(x + 4, 4, x + 4, 10, MET[2]); k.r(x - 1, 10, 7, 2, O); k.r(x, 10, 5, 1, WOOD[2]); }
    if (v >= 8) { k.line(20, 4, 22, 12, MET[1]); k.r(19, 12, 7, 2, O); }
  },
  piano(k, v) {
    // an upright piano, two cells wide, keys facing down; worn ones have lost their lid
    k.sh(1, 1, 30, 14); k.box(1, 1, 30, 10, WOOD);
    k.r(2, 2, 28, 2, WOOD[2]); k.r(2, 10, 28, 4, O); k.r(3, 10, 26, 3, PORC[2]);
    for (let x = 4; x < 29; x += 3) k.r(x, 10, 1, 3, O);
    for (let x = 5; x < 29; x += 3) if (x % 7) k.r(x, 10, 1, 2, '#1b1d1a');
    if (v >= 8) { k.r(8, 3, 12, 6, '#2a2622'); for (let x = 9; x < 19; x += 2) k.line(x, 3, x, 8, MET[2]); k.px(22, 11, O); }
  },
  gnome(k, v) {
    // a garden gnome: red hat, white beard, chipped paint
    const hat = v % 2 ? '#c4452e' : '#4f6478';
    k.disc(9, 14, 3, SH); k.box(5, 8, 6, 7, CLOTH[v % 5]);
    k.disc(8, 8, 2.5, '#d6c0a0'); k.r(6, 9, 4, 3, '#e8e2d6');
    for (let y = 0; y < 6; y++) { const w = 1 + Math.floor(y * 0.9); k.r(8 - w, y, w * 2, 1, O); if (y) k.r(9 - w, y, w * 2 - 2, 1, hat); }
    k.px(8, 0, hat);
    if (v >= 8) { k.px(9, 12, '#3b2a1f'); k.r(5, 3, 2, 2, '#c8c0a0'); }
  },
  rotpool(k, v) {
    // a puddle of the Rot: flat oily sludge, a sick yellow film, slow ripples and bubbles
    const blobs = [[12, 16, 10], [24, 14, 11], [36, 17, 9], [20, 22, 7], [30, 9, 6]];
    const sh = v % 3;
    for (const [x, y, r] of blobs) k.disc(x + sh, y, r + 1, '#24261a');
    for (const [x, y, r] of blobs) k.disc(x + sh, y, r - 0.5, '#34421a');
    for (const [x, y, r] of blobs) k.disc(x + sh + 0.5, y + 1, r - 3, '#3c4c1c');
    // ripples: thin pale arcs, a film of yellow-green, glints
    k.line(9 + sh, 12, 15 + sh, 10, '#5a7224'); k.line(29 + sh, 20, 36 + sh, 22, '#5a7224'); k.line(18 + sh, 24, 24 + sh, 25, '#5a7224');
    k.r(20 + sh, 13, 9, 2, '#6e8c26'); k.r(22 + sh, 12, 5, 1, '#9cb83a'); k.r(32 + sh, 15, 4, 1, '#6e8c26');
    for (const [x, y] of [[14, 15], [31, 18], [27, 9], [18, 21], [37, 14]]) { k.px(x + sh, y, '#d2e070'); k.px(x + sh, y + 1, '#1b1d1a'); }
    k.r(8 + sh, 9, 2, 1, 'rgba(230,240,180,0.5)'); k.r(34 + sh, 11, 2, 1, 'rgba(230,240,180,0.5)');
  },
  planewreck(k, v) {
    // a crop-duster nosed into the field: fuselage, one wing torn off, the tail snapped up
    const p = ['#c8a030', '#8a6a20', '#e8c060'];
    // the furrow it ploughed and the burn under the engine
    k.r(0, 22, 18, 6, '#4a3a28'); k.disc(14, 24, 7, '#2c2622'); k.disc(12, 24, 4, '#1b1a18');
    // wing still attached, across the fuselage, ribs showing through torn fabric
    k.r(22, 2, 12, 42, O); k.r(23, 3, 10, 40, p[0]); k.r(23, 3, 10, 1, p[2]); k.r(23, 42, 10, 1, p[1]);
    for (let y = 6; y < 42; y += 5) k.r(23, y, 10, 1, p[1]);
    k.r(25, 30, 7, 9, '#5a4a30'); for (let y = 31; y < 39; y += 2) k.r(25, y, 7, 1, WOOD[1]);
    // fuselage from nose (left, buried) to tail (right)
    k.r(10, 19, 44, 10, O); k.r(11, 20, 42, 8, p[0]); k.r(11, 20, 42, 2, p[2]); k.r(11, 26, 42, 2, p[1]);
    k.r(36, 21, 5, 6, '#3d5656'); k.r(37, 22, 2, 2, '#a8cccc');
    k.r(44, 21, 1, 6, p[1]); k.r(14, 22, 1, 4, p[1]);
    // the engine and bent propeller at the nose
    k.ball(11, 24, 5, MET); k.line(6, 15, 11, 24, O); k.line(7, 15, 11, 23, MET[2]); k.line(11, 24, 15, 33, O); k.line(12, 24, 16, 32, MET[0]);
    // tail: snapped and lying askew
    k.r(52, 16, 10, 16, O); k.r(53, 17, 8, 14, p[0]); k.r(53, 17, 8, 1, p[2]); k.r(56, 12, 3, 8, O); k.r(57, 13, 1, 6, '#a8443a');
    // the torn-off lower wing lying apart
    k.r(40, 34, 20, 7, O); k.r(41, 35, 18, 5, p[1]); k.r(41, 35, 18, 1, p[0]); k.line(46, 35, 52, 39, '#5a4a30');
    // registration letters, almost gone
    k.r(46, 22, 2, 3, O); k.r(49, 22, 2, 3, O); k.px(47, 23, p[2]);
    wear(k, 9, 11, 20, 42, 8);
  },
  fuelpump(k, v) {
    // a petrol pump: tall cabinet, a dial window, the hose hanging in a loop
    const p = PAINT[(v + 4) % 5];
    k.box(3, 1, 10, 14, p); k.r(4, 2, 8, 1, p[2]);
    k.r(5, 3, 6, 4, O); k.r(6, 4, 4, 2, v >= 8 ? '#3a3f3c' : PAPER[2]); k.px(7, 5, O); k.px(9, 4, O);
    k.r(5, 9, 6, 2, '#c4452e'); k.r(5, 13, 6, 1, O);
    k.line(12, 5, 14, 9, O); k.line(14, 9, 13, 13, O); k.r(12, 12, 2, 2, MET[1]);
    wear(k, v, 3, 1, 10, 14);
  },
  scope(k, v) {
    // a brass telescope on a tripod pointing at the horizon
    k.line(8, 9, 3, 15, O); k.line(8, 9, 13, 15, O); k.line(8, 9, 8, 15, O);
    k.r(2, 4, 12, 4, O); k.r(3, 5, 10, 2, '#c8a030'); k.r(3, 5, 10, 1, '#e8c060'); k.r(12, 4, 3, 4, O); k.r(12, 5, 2, 2, '#6f9a9a');
    k.r(1, 5, 2, 2, '#8a6a20'); k.ball(8, 9, 1.5, MET, false);
  },
};

export function paintProp(c, p, scale = 16) {
  const info = PROP_INFO[p.type] || PROP_INFO.crate, draw = ART[p.type] || ART.crate;
  const w = p.w || info.w, h = p.h || info.h, v = p.v || 0;
  c.save();
  c.translate((p.x || 0) * scale, (p.y || 0) * scale);
  c.scale(scale / 16, scale / 16);
  // older saves may give a prop another size: fit the drawing to it
  if (w !== info.w || h !== info.h) c.scale(w / info.w, h / info.h);
  // A freestanding terminal or receiver sits on a low equipment case.
  // Counter contents below use the raw sprite and share one work surface.
  if (p.type==='terminal' || p.type==='radio') {
    const k=kit(c);
    k.box(0,6,16,9,p.type==='radio'?WOOD:MET);
    k.r(2,12,12,2,O); k.r(6,12,4,1,MET[2]);
    c.translate(2,0);
    c.scale(.75,.75);
  }
  // The token is one square wide. Loose cups and cutlery should be smaller.
  if (info.cat==='small' || p.type==='tape' || p.type==='paper') {
    c.translate(3,4);
    c.scale(.625,.625);
  }
  draw(kit(c), v);
  if(p.type==='counter' && p.top?.length) {
    const size = p.top.length===4?8:10;
    p.top.forEach((type,i)=>{
      const drawItem = ART[type];
      if (!Object.hasOwn(ART,type)) return;
      c.save();
      c.translate(Math.round(32*(i+.5)/p.top.length-size/2),1);
      c.scale(size/16,size/16);
      drawItem(kit(c),1);
      c.restore();
    });
  }
  c.restore();
}
export function drawDetails(ctx, details, scale = 16) { for (const p of details || []) paintProp(ctx, p, scale); }
export function drawRoofs(ctx, buildings, g, tokens, isGM, unit = 0, view = null) {
  // The GM sees inside every house, but on the Arca the roofs stay while the
  // map is seen from far (one cell under ~28 screen px), so the overview shows
  // a town and not a floor plan; they fade out as the GM zooms in.
  const gmAlpha = Math.max(0, Math.min(1, (40 - unit) / 12));
  for (const b of buildings || []) {
    // off screen (with a cell of margin for the shadow): nothing to draw
    if (view && (b.x > view.right + 1 || b.y > view.bottom + 1 || b.x + b.w < view.left - 1 || b.y + b.h < view.top - 1)) continue;
    const inside = tokens.some((t) => t.x >= b.x && t.x < b.x + b.w && t.y >= b.y && t.y < b.y + b.h);
    const ark = b.id?.startsWith('arca-');
    if (inside || (isGM && (!ark || !gmAlpha))) continue;
    // the Arca's roofs are drawn sheet by sheet (ark-art.js), over a shadow
    const art = ark && arkRoof(b);
    if (art) {
      const a0 = ctx.globalAlpha;
      if (isGM) ctx.globalAlpha = a0 * gmAlpha;
      ctx.fillStyle = 'rgba(16,10,12,0.32)'; ctx.fillRect((b.x + 0.35) * g, (b.y + b.h) * g, b.w * g, 0.45 * g); ctx.fillRect((b.x + b.w) * g, (b.y + 0.35) * g, 0.3 * g, (b.h + 0.1) * g);
      ctx.drawImage(art, b.x * g, b.y * g, b.w * g, b.h * g);
      ctx.globalAlpha = a0;
      continue;
    }
    if (isGM) continue;
    ctx.fillStyle = ['#635848', '#576261', '#705348'][b.roof % 3]; ctx.fillRect(b.x * g, b.y * g, b.w * g, b.h * g);
    ctx.strokeStyle = '#282d2a88'; ctx.lineWidth = g * 0.06;
    for (let y = b.y + 1; y < b.y + b.h; y++) { ctx.beginPath(); ctx.moveTo(b.x * g, y * g); ctx.lineTo((b.x + b.w) * g, y * g); ctx.stroke(); }
  }
}
