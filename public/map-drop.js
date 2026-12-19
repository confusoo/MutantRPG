// Only accept a drag started by our own sidebar. The server still validates
// each placement through the same handlers as click-to-place.
export function initMapDrop(view, getState, send, tokenData) {
  let drag;
  const canvas = view.c;
  const marker = document.createElement('div');
  marker.style.cssText = 'position:fixed;pointer-events:none;z-index:1000;outline:2px solid #ffc76a;background:#ffca5540';
  function finish() { drag = null; marker.remove(); }
  document.addEventListener('dragstart', e => {
    const source = e.target.closest('[data-map-drag]');
    const state = getState();
    if (!source || !state?.isGM) return;
    drag = { data: source.dataset, room: state.code, sector: state.sector?.id, floor: state.sector?.floor };
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', source.title || source.textContent);
  });
  document.addEventListener('dragend', finish);
  canvas.addEventListener('dragleave', () => marker.remove());
  function cell(e) {
    const s = getState();
    if (!drag || !s?.isGM || s.code !== drag.room || s.sector?.id !== drag.sector || s.sector?.floor !== drag.floor) return;
    const w = view.toWorld(e), x = Math.floor(w.x/view.g), y = Math.floor(w.y/view.g);
    if (x >= 0 && y >= 0 && x < s.map.cols && y < s.map.rows) return { x, y };
  }
  canvas.addEventListener('dragover', e => {
    const pos = cell(e);
    if (!pos) return marker.remove();
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (view.world) {
      const g = view.g * view.cam.z;
      const point=view.cellToScreen(pos.x-.5,pos.y-.5);
      const axes=view.world?.axes;
      Object.assign(marker.style,{left:point.x+'px',top:point.y+'px',width:g+'px',height:g+'px',
        transformOrigin:'0 0', transform:axes ? `matrix(${axes.a},${axes.b},${axes.c},${axes.d},0,0)` : 'none'});
    } else {
      const a = view.cellToScreen(pos.x-.5,pos.y-.5);
      const b = view.cellToScreen(pos.x+.5,pos.y+.5);
      Object.assign(marker.style, { transform:'none', left:a.x+'px', top:a.y+'px', width:b.x-a.x+'px', height:b.y-a.y+'px' });
    }
    if (!marker.isConnected) document.body.append(marker);
  });
  canvas.addEventListener('drop', e => {
    const pos = cell(e);
    if (!pos) return;
    e.preventDefault();
    const d = drag.data;
    finish();
    const {x,y} = pos;
    if (d.icon) send('token:add', { ...tokenData(d.icon), x, y });
    else if (d.sg === 'kind') send('sector:item', { op:'add', kind:d.kind, x, y });
    else if (d.sg === 'tile') view.api.paintTiles([[x,y]], d.tile);
    else if (d.preset || d.ev) view.api.dropScene(d, x, y);
    else if (d.act === 'spawn') view.api.dropVehicle(d.kind, x, y);
  });
}
