// Placement is stored as fractions of the grid so it survives cell and canvas resizing.
function rectangle(image, placement, width, height) {
  if (placement?.mode === 'manual') return placement;
  if (placement?.mode === 'contain') {
    const scale = Math.min(width/image.width, height/image.height);
    const w = image.width*scale/width, h = image.height*scale/height;
    return { x:(1-w)/2, y:(1-h)/2, w, h };
  }
  return { x:0, y:0, w:1, h:1 };
}

export function drawBackground(ctx, image, placement, width, height) {
  const { x, y, w, h } = rectangle(image, placement, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0,0,width,height);
  ctx.clip();
  ctx.drawImage(image, x*width, y*height, w*width, h*height);
  ctx.restore();
}

export function adjustBackground(view, send, translateDom) {
  const image = view.bg, map = view.state.map;
  if (!image || view.state.sector) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'map-adjust';
  dialog.innerHTML = `<h3>Map image</h3>
    <div class="row"><select><option value="stretch">Stretch to grid</option>
    <option value="contain">Maintain aspect ratio</option><option value="manual">Manual adjustment</option></select>
    <label class="check"><input type="checkbox"> Lock proportions</label></div>
    <canvas></canvas><p>Drag to move. Drag a corner to resize.</p>
    <div class="row"><button class="btn">Reset</button><button class="btn">Cancel</button><button class="btn primary">Apply</button></div>`;
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  const canvas = dialog.querySelector('canvas'), ctx = canvas.getContext('2d');
  const select = dialog.querySelector('select'), lock = dialog.querySelector('input');
  const scale = Math.min(innerWidth*.78/map.cols, innerHeight*.55/map.rows);
  const W = canvas.width = Math.max(1,Math.round(map.cols*scale));
  const H = canvas.height = Math.max(1,Math.round(map.rows*scale));
  let placement = map.placement || { mode:'stretch' }, drag;
  function paint() {
    select.value = placement.mode;
    ctx.fillStyle = '#211e19';
    ctx.fillRect(0,0,W,H);
    drawBackground(ctx,image,placement,W,H);
    ctx.strokeStyle = '#ffffff52';
    if (map.showGrid !== false) {
      ctx.beginPath();
      for (let i=1;i<map.cols;i++) { ctx.moveTo(i*W/map.cols,0); ctx.lineTo(i*W/map.cols,H); }
      for (let i=1;i<map.rows;i++) { ctx.moveTo(0,i*H/map.rows); ctx.lineTo(W,i*H/map.rows); }
      ctx.stroke();
    }
    const r = rectangle(image,placement,W,H);
    ctx.fillStyle = '#ffcb65';
    for (const x of [r.x,r.x+r.w]) for (const y of [r.y,r.y+r.h]) ctx.fillRect(x*W-9,y*H-9,18,18);
  }
  select.onchange = () => {
    placement = select.value === 'manual' ? { ...rectangle(image,placement,W,H), mode:'manual' } : { mode:select.value };
    paint();
  };
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    const r = rectangle(image,placement,W,H);
    const x = e.offsetX/W, y = e.offsetY/H;
    const edge = (v,start,size,n) => Math.abs(v-start)*n < 16 ? -1 : Math.abs(v-start-size)*n < 16 ? 1 : 0;
    drag = { r, x, y, a:edge(x,r.x,r.w,W), b:edge(y,r.y,r.h,H) };
  };
  canvas.onpointermove = e => {
    if (!drag) return;
    const { r,x,y,a,b } = drag, dx = e.offsetX/W-x, dy = e.offsetY/H-y;
    if (a && b) {
      const w = Math.max(.02,r.w+a*dx), h = lock.checked ? w*r.h/r.w : Math.max(.02,r.h+b*dy);
      placement = { mode:'manual', w,h, x:r.x+(a<0?r.w-w:0), y:r.y+(b<0?r.h-h:0) };
    } else placement = { ...r, mode:'manual', x:r.x+dx, y:r.y+dy };
    paint();
  };
  canvas.onlostpointercapture = () => { drag = null; };
  const [reset,cancel,apply] = dialog.querySelectorAll('button');
  reset.onclick = () => { placement = { mode:'stretch' }; paint(); };
  cancel.onclick = () => dialog.close();
  apply.onclick = async () => {
    if (view.bg !== image || view.state.sector) return dialog.close();
    if (!(await send('map:settings',{ placement }))?.error) dialog.close();
  };
  translateDom(dialog);
  dialog.showModal();
  paint();
}
