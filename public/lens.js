// Homogeneous ground-plane projection, centred on the camera's focus.
// Overscan keeps the far corners covered. Ease back to plan view at atlas scale.
export function lens(width, height, unit) {
  const d = Math.max(0, Math.min(1, (unit - 9) / 22));
  const X = 1 + .39*d, Y = 1 + .19*d, k = .36*d / Math.max(height,1);
  const cx = width/2, cy = height/2;
  return {
    d, css: d ? `matrix3d(${X},0,0,0,0,${Y},0,${-k},0,0,1,0,0,0,0,1)` : 'none',
    project(x,y) {
      const w = 1-k*(y-cy);
      return { x:cx+X*(x-cx)/w, y:cy+Y*(y-cy)/w };
    },
    inverse(x,y) {
      const v = (y-cy)/(Y+k*(y-cy));
      return { x:cx+(x-cx)*(1-k*v)/X, y:cy+v };
    }
  };
}
