// Miniatures drawn on the same square pixel grid as the tabletop props.
// All 24 stamps share an ink outline, oxidised steel and rust palette.
const ink='#262624', shadow='#48413a', steel='#737c76', light='#c7c7a6',
  rust='#a34e32', sun='#f7b64f', moss='#56623c', leaf='#889451', water='#427571';
function draw(env) {
  let art = '';
  function box(x,y,w,h,c=ink) {
    art += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  }
  function block(x,y,w,h,c=steel) {
    box(x,y,w,h); box(x+1,y+1,w-2,h-2,c);
    box(x+1,y+1,w-2,1,light); box(x+w-2,y+2,1,h-3,shadow);
  }
  function oval(x,y,w,h,c) {
    for(let i=-h;i<=h;i++){
      const r=Math.round(w*Math.sqrt(1-(i/(h+.25))**2));
      box(x-r,y+i,2*r+1,1,c);
    }
  }
  function tree(x,y,h,dead=false) {
    box(x-1,y-h,3,h); box(x,y-h,1,h-1,shadow);
    for(let i=0;i<4;i++){
      const a=x+(i%2?1:-1)*(2+i%3), b=y-h+2+i*2;
      box(Math.min(a,x),b,Math.abs(a-x)+1,2); box(a,b-3,1,4);
      if(!dead){
        oval(a,b-2,4,4,ink); oval(a,b-2,3,3,moss);
        box(a-2,b-4,4,2,leaf); box(a-1,b-5,2,1,light);
      }
    }
  }
  function tower(x,y,w,h,c=steel) {
    block(x,y,w,h,c);
    for(let j=3;j<h-2;j+=4)for(let i=2;i<w-2;i+=3)
      box(x+i,y+j,2,2,(i+j)%5?ink:sun);
  }
  function hut(x,y,c=rust) {
    block(x,y,12,8,light); box(x+7,y+3,3,5); box(x+2,y+3,3,2,shadow);
    for(let i=0;i<5;i++){
      box(x+3-i,y-4+i,6+i*2,2); box(x+4-i,y-4+i,4+i*2,1,c);
    }
  }
  function waves(){
    for(let i=0;i<9;i++)box(3+i*4,24+i%3,6,2,water);
    for(let i=0;i<5;i++)box(3+i*7,28-i%2,5,1,steel);
  }
  function flag(x,y) {
    box(x,y,1,9); box(x+1,y,6,3,rust); box(x+6,y+1,3,3,rust);
  }
  box(4,26,32,1,shadow); box(9,27,19,1,steel);
  for(let i=0;i<12;i++)box(2+(i*13)%36,24+i%4,2,1,shadow);
  switch(env){
    case 'arca':
      tower(14,9,10,16); flag(17,2); hut(5,17); hut(23,16);
      for(let x=3;x<37;x+=3)block(x,20+x%2,4,6,rust);
      box(17,20,7,7); box(18,21,5,1,sun); break;
    case 'campo':
    case 'matagal':
    case 'pantano':
      if(env==='pantano')waves();
      if(env==='campo'){box(21,8,2,18);box(16,12,12,2);block(20,6,5,6,rust);}
      for(let i=0;i<18;i++){
        const x=3+i*7%34,y=24-i%3,h=(env==='matagal'?8:2)+i*13%7;
        box(x,y-h,1,h,moss);box(x-1,y-h+2,1,3,leaf);
        box(x,y-h-2,2,4,env==='campo'?sun:env==='pantano'?rust:leaf);
      }
      break;
    case 'mata_morta':
    case 'mata_densa':
      for(const [x,h] of [[12,15],[26,18],[6,11],[32,11],[19,16]])tree(x,26,h,env==='mata_morta');
      break;
    case 'deserto':
      oval(26,10,6,6,rust);box(22,9,9,2,sun);
      for(let i=0;i<10;i++){box(2+i,16+i,14+i*2,1,shadow);box(4+i,16+i,10+i*2,1,i%3?steel:light);}
      box(10,12,2,9);box(7,14,8,2);break;
    case 'cratera':
      for(const [w,h,c] of [[18,8,ink],[17,7,steel],[14,6,light],[13,5,shadow],[10,4,ink],[6,2,rust]])oval(20,19,w,h,c);
      box(19,18,4,1,sun);box(15,9,2,5,steel);box(17,6,2,4,steel);break;
    case 'fabricas':
      for(const x of [7,15,28]){block(x,4+x%3,5,19,rust); box(x,9,5,2,light);box(x-1,4+x%3,7,2);}
      tower(4,16,31,11,shadow);box(9,22,7,5,rust);break;
    case 'povoado':hut(14,11,steel);hut(3,18);hut(24,18);break;
    case 'ruinas_intactas':
    case 'ruinas_desabando':
    case 'ruinas_deterioradas':
    case 'ruinas_encobertas':
      tower(5,10,10,16);tower(14,4,12,22,shadow);tower(25,13,10,13);
      if(env!=='ruinas_intactas'){
        for(let i=0;i<5;i++)box(14+i,4+i*2,3,3);
        block(12,21,10,5,rust);
      }
      if(env==='ruinas_desabando'){
        for(let i=0;i<8;i++)block(3+4*i,21-i%3,6,6,shadow);
        box(18,10,14,2,rust);box(30,8,2,13);
      }
      if(env==='ruinas_encobertas'){tree(8,26,13);tree(28,26,10);}
      break;
    case 'esp_estacao':
      waves();for(const x of [5,23]){box(x+3,13,2,12);box(x+9,13,2,12);block(x,7,14,11,water);oval(x+7,7,7,2,ink);oval(x+7,7,5,1,light);}
      box(15,19,11,3,steel);break;
    case 'esp_outra_arca':
      tower(10,10,18,16,shadow);tower(14,4,12,22);flag(22,1);block(5,21,29,6,rust);box(16,22,6,5);break;
    case 'esp_culto_nova':
      for(let i=0;i<6;i++)box(20-i,2+i*2,1+i*2,2,rust);
      block(15,13,11,13,light);box(16,17,8,3,rust);box(18,14,3,2);
      for(const x of [9,26])block(x,20,6,6,shadow);break;
    case 'esp_helldrivers':
      block(10,11,17,9,rust);box(13,13,11,5,water);box(19,13,2,5);
      block(3,17,34,8,rust);box(28,19,7,3,sun);box(5,14,2,6);flag(5,6);
      for(const x of [10,29]){oval(x,24,5,5,ink);oval(x,24,2,2,steel);}break;
    case 'esp_castelo':
      waves();tower(10,9,11,12);tower(21,12,10,9,rust);flag(13,2);
      for(let i=0;i<6;i++)box(2+i,19+i,36-i*2,1,i===0||i===5?ink:rust);
      box(10,21,18,1,light);break;
    case 'esp_delta':
      for(let i=0;i<8;i++)box(13-i,10+i*2,14+i*2,2,shadow);
      block(10,13,20,14);box(13,16,14,11);box(20,16,1,11,steel);box(17,14,6,1,sun);
      box(20,3,1,9);box(17,5,7,1);box(20,2,2,2,rust);break;
    case 'cz_saurios':
      waves();block(16,10,9,9);box(20,5,2,7);box(20,5,5,2);
      box(5,13,3,11);oval(21,20,17,5,ink);oval(21,20,16,4,steel);
      box(11,17,20,1,light);box(9,22,25,2,shadow);
      for(let x=14;x<34;x+=4)box(x,19,2,1);box(2,18,2,5,rust);break;
    case 'cz_oraculo':
      for(let i=0;i<22;i++){
        const r=Math.round(Math.sqrt(1-((i-11)/11)**2)*(7+i/5));
        box(20-r,4+i,2*r+1,1);
        if(r>1)box(21-r,4+i,2*r-1,1,steel);
        if(r>3)box(22-r,4+i,r,1,light);
      }
      box(16,9,2,6,'#fff8df');box(18,21,5,6);box(19,22,3,1,sun);break;
    case 'cz_semente':
      block(5,16,30,10,water);for(let x=9;x<35;x+=5)box(x,17,1,8);
      tree(20,26,19);tree(13,24,13);tree(26,25,12);oval(20,17,3,3,rust);box(19,16,2,2,sun);break;
    case 'cz_fazenda':
      block(24,9,9,16,light);oval(28,9,5,3,rust);hut(9,16);box(4,23,32,2,shadow);
      for(let x=4;x<36;x+=5)box(x,21,2,6,shadow);break;
    default: throw new Error('Sem ilustração: '+env);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 31" shape-rendering="crispEdges">${art}</svg>`;
}
const cache = new Map();
export function stamp(env) {
  if (!cache.has(env)) cache.set(env, 'data:image/svg+xml,' + encodeURIComponent(draw(env)));
  return cache.get(env);
}
