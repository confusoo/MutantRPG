// Orthographic camera looking down at the centre of the legacy viewport.
// cam.x/y remain unrotated pan offsets for follow, focus and combat tweens.
export const elevation = (48 * Math.PI) / 180;
export const pitch = Math.sin(elevation);
export const yaw = (q) => Math.PI / 4 + ((((q % 4) + 4) % 4) * Math.PI) / 2;
export function projection(angle, pitch = Math.sin(elevation)) {
  const a = Math.cos(angle),
    c = -Math.sin(angle),
    b = -c * pitch,
    d = a * pitch;
  return {
    pitch,
    lift: Math.sqrt(1 - pitch * pitch),
    a,
    b,
    c,
    d,
    project: (x, y) => ({ x: a * x + c * y, y: b * x + d * y }),
    inverse: (x, y) => ({ x: (d * x - c * y) / pitch, y: (a * y - b * x) / pitch }),
    extent: (w, h) => ({ w: Math.abs(a * w) + Math.abs(c * h), h: Math.abs(b * w) + Math.abs(d * h) }),
  };
}
export function around(view, x, y, inverse = false) {
  if (!view.world) return { x, y };
  const u = view.c.clientWidth / 2,
    v = view.c.clientHeight / 2;
  const p = view.world.axes[inverse ? 'inverse' : 'project'](x - u, y - v);
  return { x: u + p.x, y: v + p.y };
}
export function direction(name, turn = 0) {
  const dirs = ['up', 'right', 'down', 'left'];
  return dirs[(dirs.indexOf(name) - turn + 4) % 4];
}

// Compass input starts in screen space. At 45 degrees a screen axis is a
// diagonal on the grid. The protocol still uses four cardinal facing names.
export function screenStep(input, turn, diagonal = true) {
  let x = Math.sign(input.dx + input.dy),
    y = Math.sign(input.dy - input.dx);
  for (let i = 0; i < (turn & 3); i++) [x, y] = [y, -x];
  let dir = direction(input.dir, turn);
  if (!x || !y) dir = x ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
  else if (!diagonal) {
    if (dir === 'up' || dir === 'down') x = 0;
    else y = 0;
  }
  return { dx: x || 0, dy: y || 0, dir };
}

// Empty rock outside the excavated area need not dictate the zoom. Unknown
// cells still count, so fitting a player view cannot disclose hidden rooms.
export function fitArea({ map: { cols, rows }, sector, tokens = [] }) {
  const full = { x: 0, y: 0, w: cols, h: rows };
  if (!(sector?.floors?.[sector.floor]?.level < 0) || !sector.tiles) return full;
  let left = cols,
    top = rows,
    right = 0,
    bottom = 0;
  function include(x, y, size = 1) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + size);
    bottom = Math.max(bottom, y + size);
  }
  for (let i = 0; i < sector.tiles.length; i++) {
    if (sector.tiles[i] !== 'X') include(i % cols, Math.floor(i / cols));
  }
  for (const token of tokens) include(token.x, token.y, token.size);
  if (!right || !bottom) return full;
  const x = Math.max(0, left - 3),
    y = Math.max(0, top - 3);
  return { x, y, w: Math.min(cols, right + 3) - x, h: Math.min(rows, bottom + 3) - y };
}

export function faceCamera(ctx, x = 0, y = 0) {
  const m = ctx.getTransform(),
    z = Math.hypot(m.a, m.c);
  ctx.setTransform(z, 0, 0, z, m.e + x * m.a + y * m.c, m.f + x * m.b + y * m.d);
}
