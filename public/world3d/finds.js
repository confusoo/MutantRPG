import { prop, brass, iron, zinc, linen, rust, soot, teal, timber, moss, glass, blood } from './models.js';

// Portable finds have their own scale and silhouettes. No item names or
// secret metadata are consulted before a player investigates a find.
export function findModel(draw, kind) {
  const box=(...args)=>draw('box',...args);
  const drum=(...args)=>draw('round',...args);
  const sides=[-1,1], half=Math.PI/2;
  switch (kind) {
    case 'artifact':
      box(soot,0,.26,0,.94,.52,.36);
      box(teal,0,.27,.017,.89,.45,.37);
      for(const i of sides) {
        drum(iron,i*.259,.247,.213,.326,.032,.326,half);
        drum(soot,i*.259,.247,.235,.256,.023,.256,half);
        drum(zinc,i*.259,.247,.255,.102,.016,.102,half);
        box(iron,i*.26,.58,0,.038,.16,.053);
      }
      box(timber,0,.66,0,.56,.05,.07);
      draw('glow',0xffb450,0,.38,.215,.178,.068,.017);
      for(let j=0;j<4;j++) box(linen,-.067+j*.045,.193,.219,.026,.097,.023);
      drum(zinc,.38,.726,-.078,.023,.529,.023,0,0,-.25);
      break;
    case 'water':
      box(teal,0,.333,0,.624,.628,.342);
      box(iron,0,.043,0,.655,.057,.365);
      for(const i of sides) {
        box(zinc,0,.326,.177,.045,.524,.028,0,0,i*.79);
        box(teal,i*.15,.722,0,.046,.169,.065);
      }
      box(teal,0,.804,0,.341,.046,.065);
      drum(soot,.236,.689,0,.113,.083,.113);
      drum(brass,.236,.734,0,.125,.027,.125);
      box(linen,0,.32,.201,.133,.127,.013);
      break;
    case 'grub':
      for(let j=0;j<3;j++) {
        const x=(j-1)*.293, z=j===1?-.144:.121, h=.36+j*.061;
        drum(iron,x,h/2,z,.325,h,.325);
        drum([blood,moss,rust][j],x,h/2,z,.332,h*.76,.332);
        drum(linen,x,h*.64,z,.335,.044,.335);
        drum(zinc,x,h,z,.339,.032,.339);
        draw('ring',soot,x+.042,h+.021,z,.079,.13,.033,half);
      }
      break;
    case 'scrap':
      box(rust,-.07,.08,0,.698,.098,.58,0,.27,.11);
      draw('ring',iron,-.128,.237,.076,.58,.58,.29,1.1);
      for(let j=0;j<3;j++) {
        drum(j===1?brass:zinc,.193+j*.071,.212,-.119,.135,.65,.135,.88,-.41);
        box(soot,-.24,.147+j*.069,-.143,.311,.043,.363,0,.55);
      }
      break;
    case 'bullets':
      box(moss,0,.169,0,.79,.312,.432);
      box(iron,0,.336,0,.831,.051,.451);
      box(moss,0,.54,-.22,.805,.395,.054,-.18);
      for(const i of sides) box(zinc,i*.26,.24,.224,.092,.17,.027);
      for(let j=-2;j<=2;j++) {
        drum(brass,j*.119,.447,.072,.089,.198,.089);
        draw('cone',rust,j*.119,.592,.072,.087,.113,.087);
      }
      break;
    case 'note':
      box(timber,0,.058,0,.791,.094,.864);
      box(linen,.015,.119,0,.718,.044,.787,0,.11);
      for(let j=-2;j<=2;j++) box(iron,-.061,.147,j*.117,.45-.04*j,.009,.019,0,.11);
      drum(blood,.217,.158,.244,.124,.038,.124);
      drum(glass,-.311,.171,-.301,.127,.167,.127);
      break;
    case 'threat':
      prop(draw,'skull');
      for (const i of sides) box(blood,0,.049,0,.99,.046,.084,0,i*.71);
      break;
    default: prop(draw,'crate');
  }
}
