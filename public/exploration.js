// Inputs are continuous, but the authority accepts one neighbouring cell per step.
// Keep the dominant cardinal facing for four-frame sprites and flashlight cones.
const vectors = { up:[0,-1], down:[0,1], left:[-1,0], right:[1,0] };
export function intent(held, stick, diagonal) {
  const keys = stick || held;
  const dir = keys.at(-1);
  if (!dir) return null;
  let [dx,dy] = vectors[dir];
  if (diagonal) {
    for (let i=keys.length-2; i>=0; i--) {
      const [x,y] = vectors[keys[i]];
      if (x*dx + y*dy === 0) { dx += x; dy += y; break; }
    }
  }
  return { dx, dy, dir };
}

export function stickKeys(x,y) {
  const horizontal = x > 0 ? 'right' : 'left';
  const vertical = y > 0 ? 'down' : 'up';
  const keys = Math.abs(x) > Math.abs(y) ? [vertical,horizontal] : [horizontal,vertical];
  return Math.min(Math.abs(x),Math.abs(y)) < Math.max(Math.abs(x),Math.abs(y)) * Math.tan(Math.PI/8)
    ? keys.slice(1) : keys;
}

export function stride(input, free) {
  const {dx,dy,dir} = input;
  if (!dx || !dy) return free(dx,dy) ? input : null;
  const across = free(dx,0), along = free(0,dy);
  if (across && along && free(dx,dy)) return input;
  // Slide along a solid edge, never snap across its corner.
  if (across && (!along || vectors[dir][0])) return { dx, dy:0, dir:dx>0?'right':'left' };
  if (along) return { dx:0, dy, dir:dy>0?'down':'up' };
  return null;
}

export function cameraAxis(focus, size, extent, anchor=.5) {
  if (extent <= size) return (size-extent)/2;
  return Math.max(size-extent, Math.min(0, size*anchor-focus));
}

// Courtyards and open landmarks keep their skyline and sky visible.
export function enclosed(b) {
  return !!b.door && !/^(Hortas?\b|Curral|Reserva de água|Arena|Canal|Poço\b|Doca|Portão|Estufa Velha|Escotilha)/i.test(b.name || '');
}

export function interiorAt(buildings, x, y) {
  return buildings?.find(b => enclosed(b) && x >= b.x && x < b.x+b.w && y >= b.y && y < b.y+b.h);
}

// Paint under fog so lit windows and the doorway never expose unseen cells.
export function roomLight(ctx, b, g, opacity) {
  const x=b.x*g, y=b.y*g, w=b.w*g, h=b.h*g;
  ctx.save();
  ctx.globalAlpha *= opacity;
  const wash = ctx.createLinearGradient(x,y,x+w,y+h);
  wash.addColorStop(0,'rgba(255,182,89,.16)');
  wash.addColorStop(.55,'rgba(255,200,125,.06)');
  wash.addColorStop(1,'rgba(36,23,41,.19)');
  ctx.fillStyle=wash;
  ctx.fillRect(x,y,w,h);
  // A cutaway wall cap and contact shadows ground the furniture.
  ctx.translate(x,y);
  for (const [length,depth] of [[w,h],[h,w],[w,h],[h,w]]) {
    ctx.fillStyle='#241c19';
    ctx.fillRect(0,0,length,.14*g);
    ctx.fillStyle='#a78058';
    ctx.fillRect(0,.14*g,length,.055*g);
    const shade=ctx.createLinearGradient(0,.19*g,0,1.42*g);
    shade.addColorStop(0,'rgba(18,10,9,.56)');
    shade.addColorStop(1,'rgba(18,10,9,0)');
    ctx.fillStyle=shade;
    ctx.fillRect(0,.19*g,length,Math.min(depth,1.23*g));
    ctx.translate(length,0);
    ctx.rotate(Math.PI/2);
  }
  ctx.restore();
}

export function shadeExterior(ctx, b, g, opacity, view) {
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.fillStyle='rgba(9,8,15,.74)';
  ctx.beginPath();
  ctx.rect((view.left-1)*g,(view.top-1)*g,(view.right-view.left+2)*g,(view.bottom-view.top+2)*g);
  ctx.rect(b.x*g,b.y*g,b.w*g,b.h*g);
  ctx.fill('evenodd');
  ctx.restore();
}

// Cache the silhouette using the same painter and pixel origin as the ground.
export function silhouette(left,top,w,h,depth,paint) {
  const sprite = document.createElement('canvas');
  sprite.width = w*16;
  sprite.height = h*16;
  const ctx = sprite.getContext('2d');
  ctx.translate(-left*16,-top*16);
  paint(ctx);
  return {sprite,left,top,w,h,depth};
}

export function covers(m,x,y,size) {
  return y+size < m.depth && x < m.left+m.w && x+size > m.left &&
    y-.1*size < m.top+m.h && y+size > m.top;
}
