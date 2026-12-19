// The map canvas is projected onto the ground plane by lens.js. For upright
// artwork, map each elevation back to that plane before the CSS projection.
// At z=0 both projections agree, so the feet never slide off the grid.
const shadows = new WeakMap();
function shadowOf(image) {
  if (!shadows.has(image)) {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth || image.width;
    canvas.height = image.naturalHeight || image.height;
    const c = canvas.getContext('2d');
    c.drawImage(image, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#100d19';
    c.fillRect(0, 0, canvas.width, canvas.height);
    shadows.set(image, canvas);
  }
  return shadows.get(image);
}

// Expose the far edges of solid objects as the camera passes them. Sample
// the existing palette one pixel inside the outline, leaving the face intact.
const rims = new WeakMap();
function rimOf(image) {
  if (rims.has(image)) return rims.get(image);
  const w = image.width, h = image.height;
  const pixels = image.getContext('2d').getImageData(0,0,w,h).data;
  const faces = [];
  const solid = (x,y) => x>=0 && y>=0 && x<w && y<h && pixels[4*(y*w+x)+3]>=190;
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    if (!solid(x,y)) continue;
    for (const dir of [-1,0,1]) {
      const dy = dir===0 ? -1 : 0;
      if (solid(x+dir,y+dy) || !solid(x-dir,y-dy)) continue;
      const i = 4*((y-dy)*w+x-dir);
      const light = dir===0 ? 1.08 : dir===1 ? .53 : .76;
      const rgb = [0,1,2].map(j=>Math.min(255,Math.round(pixels[i+j]*light)));
      const a = x+(dir===1 ? 1 : 0);
      faces.push({dir, x:a/w, y:y/h, color:'rgb('+rgb.join(',')+')'});
    }
  }
  rims.set(image,faces);
  return faces;
}

function drawSides(ctx,image,w,h,top,dx,dy) {
  for (const edge of rimOf(image)) {
    if (edge.dir && edge.dir*dx<=0) continue;
    const x=(edge.x-.5)*w, y=top+edge.y*h;
    const u=edge.dir ? 0 : w/image.width, v=edge.dir ? h/image.height : 0;
    ctx.fillStyle=edge.color;
    // A one-pixel overlap keeps the seams closed at fractional zoom.
    ctx.fillRect(x+dx,y+dy,u||w/image.width,v||h/image.height);
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x+u,y+v);
    ctx.lineTo(x+u+dx,y+v+dy);
    ctx.lineTo(x+dx,y+dy);
    ctx.closePath();
    ctx.fill();
  }
}

export function upright(view, g, pitch, x, foot, kind) {
  const cx = (view.left + view.right) * g / 2;
  const cy = (view.top + view.bottom) * g / 2;
  const span = Math.max(6*g, (view.bottom - view.top)*g);
  // Structures already include some roof depth in their source art.
  const height = kind === 'low' ? .10 : kind === 'structure' ? .29 : kind === 'actor' ? .62 : .48;
  const rise = 1 + pitch * height;
  const lean = pitch * (kind === 'low' ? .45 : kind === 'structure' ? .65 : .96);
  const side = Math.max(-.84, Math.min(.84, (x-cx)/span));
  const vertical = Math.max(-.5, Math.min(.5, (foot-cy)/span));
  const shear = side * lean;
  const scale = rise - vertical * (lean - .36*pitch*rise);
  return { shear, scale };
}

export function volumeCamera(view, g, pitch) {
  if (!pitch) return null;
  return (ctx, image, x, y, w, h, foot, kind = 'prop', mirror = false) => {
    const center = x+w/2;
    const { shear, scale } = upright(view, g, pitch, center, foot, kind);
    const top = y-foot;
    const draw = (c, shadow) => {
      c.save();
      c.imageSmoothingEnabled = false;
      c.translate(center, foot);
      // A separate cast silhouette lies on the floor. Only the original
      // unmodified frame is drawn on the upright plane.
      if (shadow) {
        c.save();
        c.globalAlpha *= .42*pitch;
        c.transform(mirror ? -1 : 1, 0, -.62, -.32, 0, 0);
        c.drawImage(shadowOf(image), -w/2, top, w, h);
        c.restore();
      }
      c.transform(mirror ? -1 : 1, 0, -shear, scale, 0, 0);
      if (shadow && (kind==='solid' || kind==='vehicle')) {
        const depth = pitch * Math.min(.25*g, .23*h);
        const offset = (center-(view.left+view.right)*g/2)/Math.max(g*6,(view.bottom-view.top)*g);
        drawSides(c,image,w,h,top,depth*(mirror?1:-1)*offset,-depth/scale);
      }
      c.drawImage(image, -w/2, top, w, h);
      c.restore();
    };
    draw(ctx, true);
    // Occlusion uses the same elevated silhouette, without its cast shadow.
    const a = -top*shear, b = -(top+h)*shear;
    return {
      left:(x+Math.min(a,b))/g, top:(foot+top*scale)/g,
      w:(w+Math.abs(a-b))/g, h:h*scale/g, depth:foot/g,
      paint: c => draw(c, false)
    };
  };
}
