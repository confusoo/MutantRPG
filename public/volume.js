import { miniature, salvageModel, creatureModel } from './miniatures.js';
// Build depth slices from the inked silhouettes. Edge pixels have less
// thickness than the interior, so projecting them reveals rounded shoulders,
// recessed seams and the sides of equipment. Cache once per animation frame.
const shadows = new WeakMap();
function shadowOf(model) {
  if(!shadows.has(model)) {
    const c=document.createElement('canvas');
    c.width=model.width; c.height=model.height;
    const ctx=c.getContext('2d');
    ctx.drawImage(model,0,0);
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle='#100e19'; ctx.fillRect(0,0,c.width,c.height);
    shadows.set(model,c);
  }
  return shadows.get(model);
}
const models = new WeakMap();
function modelFor(image) {
  if (models.has(image)) return models.get(image);
  const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
  const canvas = () => {
    const c = document.createElement('canvas');
    c.width=w; c.height=h;
    return c;
  };
  const mask=canvas(), ctx=mask.getContext('2d');
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,w,h), data=pixels.data;
  const distances=new Uint8Array(w*h);
  // Two passes measure distance to air in art pixels.
  for(let i=0;i<distances.length;i++) {
    if(data[i*4+3]<170) continue;
    distances[i]=1+Math.min(i%w ? distances[i-1] : 0,distances[i-w]||0,15);
  }
  for(let i=distances.length-1;i>=0;i--) {
    distances[i]=Math.min(distances[i],1+Math.min((i+1)%w ? distances[i+1] : 0,distances[i+w]||0));
    if(!distances[i]) data[i*4+3]=0;
  }
  const layers=[];
  for(let z=0;z<4;z++) {
    const layer=canvas(), c=layer.getContext('2d');
    const ink=c.createImageData(w,h);
    for(let i=0;i<distances.length;i++) {
      const j=i*4;
      if(distances[i]<=z) continue;
      const light=.53+z*.16+(distances[i-1]<distances[i] ? .16 : 0);
      ink.data[j]=data[j]*light;
      ink.data[j+1]=data[j+1]*light;
      ink.data[j+2]=data[j+2]*(light+.06);
      ink.data[j+3]=255;
    }
    c.putImageData(ink,0,0);
    layers.push(layer);
  }
  ctx.putImageData(pixels,0,0);
  ctx.globalCompositeOperation='source-in';
  ctx.fillStyle='#100e19';
  ctx.fillRect(0,0,w,h);
  const model={layers,mask};
  models.set(image,model);
  return model;
}

// x,y,w,h and foot are in the same world units as the caller's canvas.
// Preserve the footprint as the camera moves. Only elevated pixels lean.
export function volumeCamera(view,g,pitch) {
  if (!pitch) return null;
  const midX=(view.left+view.right)*g/2, midY=(view.top+view.bottom)*g/2;
  const span=Math.max(g*8,(view.bottom-view.top)*g);
  return (ctx,image,x,y,w,h,foot,kind='prop',mirror=false,pose)=>{
    const actor=kind==='actor', structure=kind==='structure';
    const dx=Math.max(-1,Math.min(1,(x+w/2-midX)/span));
    const dy=Math.max(-.6,Math.min(.6,(foot-midY)/span));
    if (pose) {
      const azimuth=Math.round(3+dx*5), elevation=Math.round(dy*4);
      const model=actor ? (miniature(pose.id,pose.dir,pose.step,azimuth,elevation) || creatureModel(image,azimuth,elevation))
        : salvageModel(pose.id,(pose.v||0)%6,azimuth,elevation);

      if(model) {
        const size=actor ? w*(1+.58*pitch) : pose.width*g;
        const base=actor ? foot : foot-size*.1;
        ctx.save();
        ctx.imageSmoothingEnabled=true;
        ctx.translate(x+w/2,base);
        ctx.save();
        ctx.transform(1,0,-.55,-.26,0,0);
        ctx.globalAlpha*=.38;
        ctx.drawImage(shadowOf(model),-size/2,-size*79/96,size,size);
        ctx.restore();
        ctx.drawImage(model,-size/2,-size*79/96,size,size);
        ctx.restore();
        return {sprite:model,left:(x+w/2-size/2)/g,top:(base-size*79/96)/g,w:size/g,h:size/g,depth:foot/g};
      }
    }
    const rise=actor ? .31 : structure ? .09 : kind==='item' ? .19 : .23;
    const shear=dx*pitch*(structure ? .074 : .18);
    const stretch=1+pitch*(rise-dy*(structure ? .055 : .13));
    const thickness=Math.min(g*(structure ? .1 : .08),h*.077)*pitch;
    const {layers,mask}=modelFor(image);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(x+w/2,foot);
    if(mirror) ctx.scale(-1,1);
    const left=-w/2, top=y-foot;
    ctx.save();
    ctx.globalAlpha*=.38*pitch;
    ctx.transform(1,0,mirror ? .55 : -.55,-.28,0,0);
    ctx.drawImage(mask,left,top,w,h);
    ctx.restore();
    ctx.transform(1,0,mirror ? shear : -shear,stretch,0,0);
    // Back faces are shaded. Thin details such as blades stay on the
    // original surface, with thicker volumes stepping out towards the eye.
    for(let i=0;i<3;i++) {
      const d=thickness*(1-i/3);
      ctx.drawImage(layers[0],left-d*dx,top-d,w,h);
    }
    ctx.drawImage(image,left,top,w,h);
    for(let i=1;i<4;i++) {
      const d=thickness*i*.13;
      ctx.drawImage(layers[i],left+d*dx,top+d,w,h);
    }
    ctx.restore();
  };
}
