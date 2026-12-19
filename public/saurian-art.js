// The Saurians of the Covil (Compêndio da Zona I): lizard folk who live in a
// rusted submarine beached on a coastal island. They dress in what the sea and
// the wreck give them: fishing nets, fish bones, shells, hull plates, rivets,
// brass from the periscope. Every one of them has a tail.
//
// Painted with the same Painter as the Zone's other monsters (32 art pixels a
// square, flat shaded tones, ink outline), facing right like the rest. Each
// painter takes a frame `f` so the map can play a slow idle loop: breathing
// (f.b), the tail swaying (f.t from -1 to 1), a blink (f.blink) and the
// tongue tasting the air (f.tongue). Frame 0 is the still portrait.
import { Painter, R, INK, addArt, gridCanvas } from './monster-art.js';

const S = {
  // skins, dark to light
  scout: ['#1c1a10', '#3e3a1e', '#6a6438', '#9c9650', '#d4cc7c'],
  guard: ['#0e1614', '#1c3230', '#2e5248', '#4c7e62', '#88b27c'],
  elder: ['#161c22', '#2e3c44', '#4c6468', '#7c988e', '#bcd2c0'],
  shaman: ['#141a22', '#26384a', '#3a5e6a', '#5c9284', '#a2c89a'],
  kid: ['#13241a', '#265036', '#3e8a48', '#74c25a', '#c4ee84'],
  brute: ['#121612', '#283026', '#44523c', '#6c7c50', '#a6b276'],
  queen: ['#0b131a', '#172b38', '#235058', '#3c8476', '#7ec6a0'],
  hatch: ['#13241a', '#2a5a34', '#4a9a4a', '#86d064', '#d0f690'],
};
const BELLY = ['#3a2a14', '#6e5228', '#a88848', '#d8bc78', '#f8e8b0'];
const CREST = ['#30100c', '#6a1c18', '#b03a26', '#e07038', '#ffb060'];
const GOLD = ['#3a2808', '#7a5a18', '#b8902c', '#e8c458', '#fff0a0'];
const BONE = ['#4a4030', '#8a7c60', '#c8b890', '#e8dcb8', '#fff8e0'];
const SHELL = ['#4a2a2a', '#8a5050', '#c88a7a', '#ecb8a0', '#fff0e0'];
const ROPE = ['#2a2014', '#5a4a30', '#8a7248', '#b09a68', '#d4c08c'];
const GLASS = ['#14262c', '#267479', '#41a0a0', '#71d6cf', '#d8ffff'];
const EGG = ['#3a3428', '#7a705a', '#b8ae90', '#e0d8bc', '#fffaf0'];
const dark = (r) => [r[0], r[0], r[1], r[2], r[3]];

// a small spike: from (x, y) pointing along (dx, dy), two pixels wide at the base
function spike(p, x, y, dx, dy, ramp, len = 3) {
  for (let k = 0; k < len; k++) {
    p.dot(x + dx * k, y + dy * k, k === len - 1 ? ramp[3] : ramp[2]);
    if (k < len - 1) p.dot(x + dx * k + (dy ? 1 : 0), y + dy * k + (dx ? 1 : 0), ramp[1]);
  }
}
// claws on a foot or a hand: a row of pale points
function claws(p, x, y, n = 3, dx = 1, dy = 0) {
  for (let i = 0; i < n; i++) p.dot(x + i * dx, y + i * dy, BONE[3]);
}
// a slit-pupil reptile eye, or a closed lid when blinking
function reptEye(p, x, y, iris, blink, skin, big = false) {
  if (blink) {
    p.rect(x - 1, y, big ? 4 : 3, 1, skin[0]);
    return;
  }
  if (big) {
    p.rect(x - 1, y - 1, 4, 3, iris);
    p.rect(x, y - 1, 1, 3, INK);
    p.dot(x - 1, y - 1, '#ffffff');
  } else {
    p.rect(x - 1, y, 3, 2, iris);
    p.rect(x, y, 1, 2, INK);
    p.dot(x - 1, y, '#ffffff');
  }
  p.line(x - 2, y - 1 - (big ? 1 : 0), x + 1, y - 2 - (big ? 1 : 0), skin[0]); // brow ridge
}
// a lizard head facing right: a long flat snout, the skull behind it, a jaw
// line that curls up at the back, a slit-pupil eye under a heavy brow
function head(p, hx, hy, skin, f, o = {}) {
  const { iris = '#e8c040', len: s = 1, big = false, teeth = true, beard = 0 } = o;
  const r = (v) => Math.round(v);
  // snout first, the skull over it so the two read as one head
  p.tube([[hx + s, hy + 0.4 * s], [hx + 4.5 * s, hy + 1.1 * s], [hx + 7.6 * s, hy + 1.5 * s]], 2.6 * s, 1.7 * s, skin);
  if (s > 1.4) p.tube([[hx, hy + 2.6 * s], [hx + 6.6 * s, hy + 2.6 * s]], 1.5 * s, 0.9 * s, skin);
  else p.blob(hx + 3 * s, hy + 3 * s, 4.2 * s, 1.3 * s, BELLY, { rim: false });
  p.blob(hx, hy, 3.7 * s, 3.3 * s, skin, { rim: false });
  // mouth: a dark line from the snout tip back, curling up under the eye
  const my = r(hy + 2.2 * s);
  p.line(hx - r(s), my - 1, hx + r(8.6 * s), my + r(0.4 * s), skin[0]);
  p.dot(hx - r(1.8 * s), my - 2, skin[0]);
  if (teeth) for (let x = hx + r(2 * s); x < hx + 8 * s; x += 2) p.dot(x, my + 1 + (x > hx + 5 * s ? 0 : 0), BONE[4]);
  for (let i = 0; i < beard; i++) p.line(hx + 1 + i * 2, my + 2, hx + 1 + i * 2, my + 4 + (i % 2), '#e8ece4');
  // a lighter ridge along the top of the snout, the nostril at its end
  p.line(hx + r(2 * s), hy - r(1.6 * s), hx + r(7 * s), hy - r(0.2 * s), skin[4]);
  p.dot(hx + r(8 * s), hy + r(0.3 * s), skin[0]);
  reptEye(p, hx + r(0.4 * s), hy - r(1.2 * s), iris, f.blink, skin, big);
  if (f.tongue) {
    const tx = hx + r(9 * s), ty = my + r(0.4 * s);
    p.line(tx, ty, tx + 2, ty, '#d0405a');
    p.dot(tx + 3, ty - 1, '#d0405a');
    p.dot(tx + 3, ty + 1, '#d0405a');
  }
}
// the shared lizard body: upright on two long-footed legs, facing right, the
// tail sweeping behind to the ground. Returns where the gear goes.
function biped(p, f, o) {
  const { skin, cx = 14, b = f.b || 0, t = f.t || 0, crouch = 0, thin = 1, spines = CREST, ridge = dark(skin), belly = BELLY, hy = 6 } = o;
  const by = b + crouch;
  // tail: held off the ground behind, thick at the hip, the tip curling up
  const tail = [[cx - 2, 19 + crouch], [cx - 6, 21 + crouch / 2], [cx - 10, 23], [cx - 13 + t, 21 - t], [cx - 13 + t * 2, 17 - t * 2]];
  p.tube(tail, 3 * thin, 0.7, skin);
  p.line(cx - 4, 22 + crouch / 2, cx - 9, 25, belly[2]);
  p.line(cx - 9, 25, cx - 11, 25, belly[1]);
  spike(p, cx - 6, 18 + crouch / 2, 0, -1, ridge, 2);
  spike(p, cx - 9, 19 + crouch / 3, 0, -1, ridge, 2);
  // back leg and arm, in shadow: the leg steps back
  p.tube([[cx - 1, 21 + crouch], [cx - 2, 25], [cx - 4, 28]], 2 * thin, 1.3, dark(skin));
  p.rect(cx - 6, 28, 5, 2, skin[1]);
  p.tube([[cx, 12 + by], [cx - 2, 16 + by], [cx - 1, 19 + by]], 1.5 * thin, 1.1, dark(skin));
  // torso and pale belly with its bands of scales
  p.blob(cx, 16 + by, 4 * thin, 5.8 - crouch / 2, skin);
  p.blob(cx + 1.6, 17 + by, 2 * thin, 4.2 - crouch / 2, belly, { rim: false });
  for (let y = 14 + by; y < 21 + by; y += 2) p.line(cx + 1, y, cx + 2, y, belly[1]);
  spike(p, cx - 4, 13 + by, -1, 0, ridge, 2);
  spike(p, cx - 4, 16 + by, -1, 0, ridge, 2);
  // front leg: a strong thigh, a backward knee, a long foot
  p.blob(cx + 1, 22 + crouch / 2, 2.7 * thin, 2.6, skin);
  p.tube([[cx + 1, 22 + crouch / 2], [cx + 3, 25], [cx + 1, 28]], 2 * thin, 1.5, skin);
  p.rect(cx, 28, 6, 2, skin[2]);
  p.rect(cx, 29, 6, 1, skin[1]);
  p.dot(cx + 6, 29, BONE[3]);
  // neck and head with a crest of three spines
  const hx = cx + 4, hyy = hy + by;
  p.tube([[cx + 1, 12 + by], [cx + 3, hyy + 3]], 2.5 * thin, 2.2, skin);
  for (const [x, y] of [[hx - 2, hyy - 3], [hx - 4, hyy - 1], [hx - 4, hyy + 2]]) spike(p, x, y, -1, -1, spines, 3);
  head(p, hx, hyy, skin, f, o.head || {});
  return { sx: cx + 1, sy: 12 + by, hx, hy: hyy, cx, by };
}
// an arm from the shoulder to a hand, with claws
function arm(p, pts, skin, r = 1.6) {
  p.tube(pts, r, r * 0.75, skin);
  const [x, y] = pts[pts.length - 1];
  p.blob(x, y, 1.7, 1.5, skin);
  claws(p, x + 1, y + 1, 2, 0, 1);
}
// a fishing net draped over a shape: a diamond mesh of rope on what is painted
function net(p, x0, y0, w, h, c = ROPE[3]) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++)
      if (((x + y) % 4 === 0 || (x - y + 64) % 4 === 0) && p.g[y]?.[x]) p.dot(x, y, c);
}
function rivetPlate(p, x, y, w, h, ramp = R.metal) {
  p.rect(x, y, w, h, ramp[2]);
  p.rect(x, y, w, 1, ramp[3]);
  p.rect(x, y + h - 1, w, 1, ramp[1]);
  p.rivet(x + 1, y + 1);
  if (w > 4) p.rivet(x + w - 2, y + 1);
}

export const SAURIAN_ART = {
  // Sáurio Batedor: lean, sand-coloured, striped; a net for a cloak and a
  // javelin tipped with a fish's jawbone
  saurscout(p, f = {}) {
    p.shadow(14, 30, 12, 2);
    const at = biped(p, f, { skin: S.scout, thin: 0.9, crouch: 1, head: { iris: '#f0d040' } });
    for (const y of [12, 15, 18]) p.line(at.cx - 3, y + at.by, at.cx - 1, y + at.by + 1, S.scout[1]);
    // the net cloak over the back
    p.blob(at.cx - 2, 14 + at.by, 3, 4, ROPE, { rim: false });
    net(p, at.cx - 5, 10 + at.by, 6, 9, ROPE[0]);
    // the javelin, raised to throw
    p.line(at.cx - 5, 22, 30, 4, ROPE[1]);
    p.line(at.cx - 4, 22, 30, 5, ROPE[3]);
    p.rect(29, 2, 2, 3, BONE[3]);
    p.dot(31, 2, BONE[4]);
    p.dot(28, 4, BONE[2]);
    p.line(26, 8, 27, 7, ROPE[0]);
    arm(p, [[at.sx, at.sy + 1], [at.sx + 4, at.sy + 2], [at.sx + 7, at.sy - 1]], S.scout, 1.5);
  },
  // Sáurio Guarda: dark and heavy, a hull plate on the shoulder, a barbed
  // harpoon of rebar
  saurguard(p, f = {}) {
    p.shadow(14, 30, 12, 2);
    // the harpoon, upright, behind the hand
    p.line(25, 4, 24, 30, R.rust[1], 2);
    p.line(25, 4, 24, 30, R.rust[3]);
    p.rect(24, 0, 3, 4, R.metal[3]);
    p.dot(25, 0, R.metal[4]);
    p.dot(23, 3, R.metal[2]);
    p.dot(27, 3, R.metal[2]);
    const at = biped(p, f, { skin: S.guard, thin: 1.1, head: { iris: '#f07a30' } });
    // a belt of fish bones
    p.rect(at.cx - 3, 21 + at.by, 7, 1, BONE[1]);
    for (let x = at.cx - 3; x < at.cx + 4; x += 2) p.dot(x, 22 + at.by, BONE[3]);
    arm(p, [[at.sx, at.sy], [at.sx + 4, at.sy + 3], [at.sx + 8, at.sy + 2]], S.guard, 1.7);
    // the shoulder plate, riveted, hung from a chain across the chest
    p.line(at.cx - 2, 12 + at.by, at.cx + 3, 19 + at.by, R.metal[3]);
    rivetPlate(p, at.sx - 3, at.sy - 2, 6, 4, R.rust);
  },
  // the hatchlings: one out on its own, one still in its shell
  saurhatch(p, f = {}) {
    const b = f.b || 0, t = f.t || 0, sk = S.hatch;
    p.shadow(16, 28, 14, 2.5);
    // shell pieces on the ground
    p.blob(4, 27, 2.6, 1.6, EGG);
    p.blob(13, 28, 2, 1.2, EGG);
    // the one out: on all fours, tail up, head raised
    p.tube([[8, 22], [4, 21], [2 + t, 17 - t]], 1.8, 0.6, sk);
    p.tube([[9, 23], [8, 27]], 1.2, 1, dark(sk));
    p.blob(11, 21 + b, 4, 3, sk);
    p.blob(12, 22 + b, 2.4, 1.6, BELLY, { rim: false });
    p.tube([[13, 23], [14, 27]], 1.3, 1, sk);
    p.rect(13, 27, 3, 1, sk[2]);
    p.blob(15, 16 + b, 3, 2.7, sk);
    p.blob(18, 17 + b, 2.4, 1.6, sk);
    p.line(14, 18 + b, 20, 18 + b, sk[0]);
    p.dot(20, 16 + b, sk[0]);
    reptEye(p, 15, 15 + b, '#f0d040', f.blink, sk, true);
    spike(p, 13, 14 + b, -1, -1, CREST, 2);
    // the egg with the second one breaking out of it
    p.blob(24, 22, 6, 7, EGG);
    p.speckle(24, 22, 6, 7, ['#7a705a', '#5a7a5a'], 0.12, 9);
    // the broken top edge, the head poking out
    for (let x = 18; x <= 30; x++) if (x % 3 !== 1) for (let y = 13; y < 17 + (x % 2); y++) p.dot(x, y, '');
    p.blob(25, 14 - b, 3, 2.6, sk);
    p.blob(28, 15 - b, 2.2, 1.4, sk);
    p.line(23, 16 - b, 30, 16 - b, sk[0]);
    reptEye(p, 25, 13 - b, '#f0d040', f.blink, sk, true);
    p.rect(19, 17, 12, 1, EGG[2]);
    for (let x = 19; x < 31; x += 2) p.dot(x, 16, EGG[3]);
    p.dot(21, 19, EGG[0]);
    p.line(26, 20, 28, 23, EGG[0]);
    p.tube([[20, 17], [18, 20]], 1, 0.8, sk);
    claws(p, 17, 20, 2, 0, 1);
  },
  // Velho Hssiv, Contador de Marés: old, grey, bent over a broken oar, a cord of
  // knots for counting the tides at his belt, white whiskers
  saurelder(p, f = {}) {
    p.shadow(14, 30, 12, 2);
    const at = biped(p, f, { skin: S.elder, crouch: 2, spines: dark(S.elder), head: { iris: '#bcd8e0', teeth: false, beard: 2 } });
    // a shawl of old sailcloth over the shoulders, with a patch
    const SAIL = ['#2a261e', '#5a5444', '#8a8268', '#b0a888', '#d4ccac'];
    p.blob(at.cx - 1, 13 + at.by, 4.2, 3.2, SAIL, { light: [-0.3, -0.7] });
    p.rect(at.cx - 3, 13 + at.by, 2, 2, '#7a5038');
    p.line(at.cx - 4, 15 + at.by, at.cx - 4, 18 + at.by, SAIL[1]);
    // the tide cord hanging from the hip, knotted
    p.line(at.cx - 1, 20 + at.by, at.cx - 2, 26, ROPE[3]);
    for (const y of [22, 24]) p.rect(at.cx - 3, y, 3, 1, ROPE[1]);
    p.dot(at.cx - 2, 26, SHELL[3]);
    // the oar he leans on, in front, the blade up
    p.line(25, 7, 25, 29, R.bark[2], 2);
    p.line(25, 7, 25, 29, R.bark[3]);
    p.blob(25, 4, 2, 3.4, R.bark);
    arm(p, [[at.sx, at.sy + 1], [at.sx + 4, at.sy + 4], [at.sx + 8, at.sy + 3]], S.elder, 1.4);
  },
  // Olho-do-Periscópio: a shaman whose staff is a length of brass periscope,
  // the lens still at its tip; rivets and shells on a wire, white paint
  saurshaman(p, f = {}) {
    p.shadow(14, 30, 12, 2);
    const glow = f.glow || 0;
    const at = biped(p, f, { skin: S.shaman, spines: GOLD, head: { iris: '#97ee61' } });
    // white paint: dots down the side, a stripe over the eye
    for (const [x, y] of [[at.cx - 2, 14], [at.cx - 3, 16], [at.cx - 2, 18]]) p.dot(x, y + at.by, '#e8f0e0');
    p.line(at.hx - 2, at.hy - 3, at.hx + 3, at.hy - 3, '#e8f0e0');
    // necklace: rivets on a wire, a big shell in the middle
    p.line(at.cx, 12 + at.by, at.cx + 3, 14 + at.by, R.metal[3]);
    for (let i = 0; i < 3; i++) p.rivet(at.cx + i, 13 + at.by + (i ? 1 : 0));
    p.blob(at.cx + 3, 15 + at.by, 1.4, 1.4, SHELL);
    // the periscope staff, in front: a brass tube, rings, the eyepiece and lens
    p.rect(24, 8, 3, 22, GOLD[2]);
    p.rect(24, 8, 1, 22, GOLD[3]);
    p.rect(26, 8, 1, 22, GOLD[1]);
    for (const y of [13, 21]) p.rect(23, y, 5, 2, GOLD[1]);
    p.rect(22, 2, 7, 6, GOLD[2]);
    p.rect(22, 2, 7, 1, GOLD[4]);
    p.rect(28, 2, 1, 6, GOLD[1]);
    p.blob(27, 5, 2, 2, GLASS);
    p.dot(26, 4, glow ? '#ffffff' : GLASS[4]);
    if (glow) { p.dot(30, 4, '#d8ffff'); p.dot(31, 6, '#d8ffff'); }
    arm(p, [[at.sx, at.sy], [at.sx + 4, at.sy + 3], [at.sx + 8, at.sy + 3]], S.shaman, 1.5);
  },
  // Kesh: young, thin, curious, big-eyed; a net bag full of finds on the hip
  saurkid(p, f = {}) {
    p.shadow(16, 30, 9, 1.6);
    const b = f.b || 0, t = f.t || 0;
    const cx = 15;
    // a long thin tail
    p.tube([[cx - 2, 22], [cx - 6, 25], [cx - 10, 27], [cx - 13 + t, 24 - t], [cx - 12 + t * 2, 20 - t]], 2, 0.6, S.kid);
    // legs
    p.tube([[cx - 1, 23], [cx - 2, 26], [cx - 1, 28]], 1.6, 1.2, dark(S.kid));
    p.rect(cx - 2, 28, 4, 2, S.kid[1]);
    p.tube([[cx + 1, 23], [cx + 2, 26], [cx + 1, 28]], 1.7, 1.3, S.kid);
    p.rect(cx, 28, 5, 2, S.kid[2]);
    p.dot(cx + 5, 29, BONE[3]);
    // the net bag on the hip, a shell and a bottle cap in it
    p.blob(cx - 4, 23 + b, 3, 2.6, ROPE, { rim: false });
    net(p, cx - 7, 20 + b, 7, 6, ROPE[0]);
    p.dot(cx - 5, 23 + b, SHELL[3]);
    p.dot(cx - 3, 24 + b, '#df4935');
    // body
    p.blob(cx, 19 + b, 3.4, 4.6, S.kid);
    p.blob(cx + 1, 20 + b, 1.8, 3.4, BELLY, { rim: false });
    p.line(cx - 4, 18 + b, cx + 1, 24 + b, ROPE[2]); // the bag's strap
    // a scarf of red cloth
    p.blob(cx + 1, 15 + b, 3, 1.6, CREST, { rim: false });
    p.line(cx - 2, 15 + b, cx - 4, 18 + b, CREST[2], 2);
    // big head, big eyes
    const hx = cx + 3, hy = 10 + b;
    p.blob(hx, hy, 4.2, 3.8, S.kid);
    p.blob(hx + 4, hy + 1.4, 3, 2, S.kid);
    p.line(hx + 1, hy + 3, hx + 6, hy + 3, S.kid[0]);
    p.dot(hx + 6, hy, S.kid[0]);
    reptEye(p, hx + 1, hy - 1, '#f0d040', f.blink, S.kid, true);
    if (f.tongue) { p.line(hx + 7, hy + 3, hx + 8, hy + 3, '#d0405a'); p.dot(hx + 9, hy + 2, '#d0405a'); p.dot(hx + 9, hy + 4, '#d0405a'); }
    for (const [x, y] of [[hx - 3, hy - 3], [hx - 4, hy]]) spike(p, x, y, -1, -1, CREST, 2);
    // a hand raised: curious, waving
    p.tube([[cx + 2, 17 + b], [cx + 5, 15 + b], [cx + 7, 12 + b]], 1.2, 1, S.kid);
    p.blob(cx + 7, 11 + b, 1.4, 1.4, S.kid);
    claws(p, cx + 7, 9 + b, 2);
  },
  // Sáurio Couraçado: a hulking one with bony plates down the back, fists like
  // anchors and a tail ending in a spiked club
  saurbrute(p, f = {}) {
    const b = f.b || 0, t = f.t || 0, sk = S.brute;
    p.shadow(32, 61, 26, 3);
    // tail with its club
    p.tube([[20, 42], [12, 48], [6, 55], [3 + t, 50 - t * 2], [4 + t * 2, 44 - t * 3]], 6, 2.4, sk);
    const tx = 4 + t * 2, ty = 42 - t * 3;
    p.blob(tx, ty, 4.4, 4, BONE);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [0, -1]]) spike(p, Math.round(tx + dx * 4), Math.round(ty + dy * 3), dx, dy, BONE, 3);
    // back leg
    p.tube([[26, 44], [22, 51], [25, 58]], 5, 3.6, dark(sk));
    p.rect(21, 57, 10, 4, sk[1]);
    claws(p, 31, 59, 2);
    // back arm
    p.tube([[32, 26 + b], [24, 34 + b], [22, 44]], 4, 3.4, dark(sk));
    p.blob(22, 46, 4, 3.6, dark(sk));
    // the body: wide, hunched, a pale belly
    p.blob(32, 36 + b, 13, 13, sk);
    p.speckle(32, 36 + b, 13, 13, [sk[1], sk[3]], 0.1, 31);
    p.blob(37, 39 + b, 6, 9, BELLY, { rim: false });
    for (let y = 32 + b; y < 48 + b; y += 3) p.line(33, y, 41, y, BELLY[1]);
    // bony plates down the back (osteoderms), with spikes
    for (const [x, y] of [[26, 23], [21, 28], [19, 34], [20, 40]]) {
      p.blob(x, y + b, 4, 3, BONE);
      spike(p, x - 2, y - 2 + b, -1, -1, BONE, 4);
    }
    // front leg
    p.blob(36, 48, 6, 5, sk);
    p.tube([[36, 49], [40, 54], [37, 58]], 4.6, 3.4, sk);
    p.rect(34, 57, 12, 4, sk[2]);
    p.rect(34, 60, 12, 1, sk[1]);
    claws(p, 46, 59, 2);
    p.dot(46, 58, BONE[3]);
    // a chain wrapped round the belly, a broken shackle
    p.chain(24, 44 + b, 44, 44 + b);
    // neck and head, low and forward
    const hx = 46, hy = 22 + b;
    p.tube([[36, 28 + b], [42, 24 + b]], 6, 5, sk);
    head(p, hx, hy, sk, f, { len: 2, iris: '#ff7a30' });
    p.scar([[hx - 3, hy - 3], [hx + 2, hy + 1]], sk[0], sk[3]);
    for (const [x, y] of [[hx - 5, hy - 4], [hx - 7, hy - 1]]) spike(p, x, y, -1, -1, BONE, 4);
    // the front arm, fist down like an anchor
    p.tube([[38, 28 + b], [46, 36 + b], [50, 44]], 4.6, 4, sk);
    p.blob(51, 47, 4.6, 4.2, sk);
    claws(p, 49, 51, 4);
    rivetPlate(p, 43, 30 + b, 7, 5, R.rust);
  },
  // Matriarca Tssarah, a Grão-Escama: the tallest of them, crowned by a frill of
  // fire colours; a hull plate with a porthole on her chest, a mantle of net
  // with glass floats, a ship's anchor for a weapon, her tail coiled round a
  // torpedo they keep as a sacred egg
  saurmatriarch(p, f = {}) {
    const b = f.b || 0, t = f.t || 0, sk = S.queen, glow = f.glow || 0;
    p.shadow(48, 91, 36, 4);
    // the mantle of net, hung from her shoulders and widening to the ground
    const SEA = ['#101a18', '#22342e', '#3a5046', '#5a7060', '#8a9c80'];
    p.next();
    for (let y = 30 + b; y < 84; y++) {
      const k = (y - 30 - b) / (54 - b), x0 = Math.round(34 - Math.sqrt(k) * 24), x1 = Math.round(54 + k * 4);
      for (let x = x0; x <= x1; x++) {
        const fold = Math.sin((x - x0) * 0.55 + k * 2) * 0.5 + 0.5;
        p.dot(x, y, x === x0 || y === 83 ? SEA[0] : SEA[fold > 0.75 ? 3 : fold > 0.35 ? 2 : 1]);
      }
    }
    for (let x = 10; x < 58; x += 3) p.rect(x, 83 + (x % 2), 2, 2, SEA[1]);
    net(p, 8, 30 + b, 50, 56, SEA[4]);
    for (const [x, y] of [[18, 62], [26, 52], [14, 74]]) {
      p.blob(x, y, 2.6, 2.6, GLASS);
      p.dot(x - 1, y - 1, '#ffffff');
      p.line(x, y - 3, x, y - 5, ROPE[2]);
    }
    for (const [x, y] of [[22, 70], [30, 44]]) p.blob(x, y, 2, 1.4, SHELL);
    // the tail comes out behind her and coils round the sacred egg
    p.tube([[40, 64], [30, 70], [18, 72], [8, 74], [3 + t, 80]], 8, 4, sk);
    for (const [x, y] of [[30, 65], [20, 67], [10, 69]]) spike(p, x, y, 0, -1, CREST, 4);
    // the torpedo they keep as a sacred egg, painted with spirals and hand prints
    p.blob(22, 83, 15, 5.4, R.metal, { light: [-0.2, -0.9] });
    p.rect(36, 79, 3, 9, R.metal[1]);
    p.rect(39, 77, 2, 13, R.metal[2]);
    p.rect(39, 77, 1, 13, R.metal[3]);
    for (const x of [14, 30]) p.rect(x, 78, 1, 10, R.metal[1]);
    for (const [x, c] of [[18, '#f0e0a0'], [24, '#e07038']]) {
      p.rect(x, 80, 3, 1, c); p.rect(x + 2, 81, 1, 2, c); p.rect(x, 83, 3, 1, c); p.dot(x, 82, c);
    }
    p.rect(9, 81, 2, 3, '#f0e0a0');
    p.dot(8, 80, '#f0e0a0'); p.dot(10, 80, '#f0e0a0'); p.dot(11, 80, '#f0e0a0');
    if (glow) {
      p.dot(19, 80, '#ffffff'); p.dot(25, 80, '#ffffff');
      p.rect(16, 79, 12, 1, '#fff0a088');
    }
    // the tip of the tail wraps in front of it
    p.tube([[3 + t, 80], [6 + t, 88], [18, 90], [28 + t, 89]], 4, 1, sk);
    spike(p, 6 + t, 85, -1, 0, CREST, 3);
    // back leg
    p.tube([[46, 66], [40, 76], [44, 86]], 6, 4.4, dark(sk));
    p.rect(38, 84, 13, 5, sk[1]);
    claws(p, 51, 87, 2);
    // the anchor in her back hand, held upright: shank, stock, flukes
    p.rect(70, 14, 4, 66, R.metal[1]);
    p.rect(71, 14, 1, 66, R.metal[3]);
    p.rect(64, 20, 16, 3, R.metal[2]);
    p.rect(64, 20, 16, 1, R.metal[3]);
    p.blob(72, 11, 4, 4, R.metal);
    p.blob(72, 11, 1.6, 1.6, [INK, INK, INK, INK, INK], { rim: false, flat: true });
    p.tube([[72, 80], [64, 78], [60, 72]], 3, 2, R.metal);
    p.tube([[72, 80], [80, 78], [84, 72]], 3, 2, R.metal);
    spike(p, 59, 71, -1, -1, R.metal, 3);
    spike(p, 85, 71, 1, -1, R.metal, 3);
    p.chain(72, 24, 88, 40);
    p.chain(88, 40, 82, 62);
    // body: tall, upright
    p.blob(46, 50 + b, 13, 18, sk);
    p.speckle(46, 50 + b, 13, 18, [sk[1], sk[3]], 0.08, 77);
    p.blob(50, 54 + b, 6, 12, BELLY, { rim: false });
    for (let y = 46 + b; y < 66 + b; y += 3) p.line(46, y, 55, y, BELLY[1]);
    // front leg
    p.blob(50, 68, 7, 6, sk);
    p.tube([[50, 69], [56, 77], [52, 86]], 5.6, 4.4, sk);
    p.rect(49, 84, 15, 5, sk[2]);
    p.rect(49, 88, 15, 1, sk[1]);
    claws(p, 64, 87, 2);
    p.dot(64, 86, BONE[3]);
    // belt of fish bones and a skirt of rope ends
    p.rect(34, 64 + b, 24, 3, BONE[1]);
    for (let x = 35; x < 58; x += 3) { p.rect(x, 63 + b, 1, 5, BONE[3]); p.dot(x, 67 + b, BONE[2]); }
    // the hull plate with its porthole on her chest
    rivetPlate(p, 38, 38 + b, 17, 14, R.rust);
    p.rect(38, 44 + b, 17, 1, R.rust[1]);
    p.blob(46, 45 + b, 5, 5, R.metal);
    p.blob(46, 45 + b, 3.4, 3.4, GLASS);
    p.dot(45, 43 + b, '#ffffff');
    p.dot(44, 44 + b, '#ffffff');
    for (const [x, y] of [[41, 40], [52, 40], [41, 50], [52, 50]]) p.rivet(x, y + b);
    // arms: the back one holds the anchor's shank, the front one points a claw
    p.tube([[40, 36 + b], [52, 28 + b], [66, 22]], 4.4, 3.6, dark(sk));
    p.blob(70, 22, 4, 3.6, dark(sk));
    claws(p, 72, 19, 3, 0, 1);
    // neck and head with the great frill
    const hx = 58, hy = 18 + b;
    p.tube([[48, 36 + b], [53, 26 + b]], 7, 6, sk);
    // the frill: a sail of skin on long spines, rising up and back from the
    // skull, fire coloured, scalloped between the spines
    const fx = hx - 3, fy = hy + 1, a0 = 1.55, a1 = 3.75, n = 8, dA = (a1 - a0) / (n - 1), RF = 21;
    p.next();
    for (let y = fy - RF - 1; y <= fy + RF; y++)
      for (let x = fx - RF - 1; x <= fx + 2; x++) {
        const dx = x - fx, dy = fy - y, d = Math.hypot(dx, dy);
        let ang = Math.atan2(dy, dx);
        if (ang < 0) ang += Math.PI * 2;
        if (ang < a0 || ang > a1 || d < 3) continue;
        const ph = ((ang - a0) / dA) % 1, scal = 0.74 + 0.26 * Math.abs(Math.cos(Math.PI * ph));
        if (d > RF * scal) continue;
        const edge = d > RF * scal - 1.2;
        const v = d / RF + (Math.sin(ang * 9) * 0.08);
        p.dot(x, y, edge ? CREST[1] : v < 0.45 ? CREST[2] : v < 0.78 ? CREST[3] : CREST[4]);
      }
    for (let i = 0; i < n; i++) {
      const ang = a0 + i * dA, ex = fx + Math.cos(ang) * (RF + 2), ey = fy - Math.sin(ang) * (RF + 2);
      p.line(fx, fy, ex, ey, CREST[0]);
      p.line(fx + Math.cos(ang) * 6, fy - Math.sin(ang) * 6 - 1, fx + Math.cos(ang) * 14, fy - Math.sin(ang) * 14 - 1, CREST[4]);
      p.dot(ex, ey, GOLD[4]);
      p.dot(fx + Math.cos(ang) * (RF + 1), fy - Math.sin(ang) * (RF + 1), GOLD[2]);
    }
    head(p, hx, hy, sk, f, { len: 2.2, iris: '#ffd061', big: true });
    p.scar([[hx + 3, hy - 4], [hx + 8, hy - 1]], sk[0], sk[3]);
    // a circlet of gold rings and a pearl over the brow
    p.line(hx - 3, hy - 5, hx + 4, hy - 7, GOLD[2], 2);
    p.blob(hx + 1, hy - 7, 1.6, 1.6, ['#5a5050', '#c8c0c8', '#e8e0ec', '#ffffff', '#ffffff']);
    // the front arm, reaching forward
    p.tube([[52, 38 + b], [62, 44 + b], [72, 42 + b]], 4.4, 3.4, sk);
    p.blob(75, 41 + b, 3.4, 3, sk);
    for (const [x, y] of [[78, 38], [79, 41], [78, 44]]) { p.dot(x + 1, y + b, BONE[3]); p.dot(x + 2, y + b, BONE[4]); }
    // a necklace of teeth

    for (let i = 0; i < 6; i++) { p.dot(48 + i * 2, 36 + b + (i % 2), BONE[4]); p.dot(48 + i * 2, 37 + b + (i % 2), BONE[2]); }
  },
  // Ninho sáurio: thick-shelled eggs in a ring of stones on seaweed
  saureggs(p, f = {}) {
    const wob = f.t || 0, glow = f.glow || 0;
    p.shadow(16, 26, 14, 3);
    p.blob(16, 25, 13, 4, R.rot, { rim: false, flat: true });
    // the stones at the back of the ring
    for (const [x, y, r] of [[5, 21, 3], [11, 18, 2.6], [18, 17, 2.8], [25, 19, 2.8]]) p.blob(x, y, r, r * 0.8, R.grey);
    // the eggs: speckled, one of them rocking
    const eggs = [[10, 21, 4, 5, 0], [17, 19, 4.4, 5.6, wob], [23, 22, 3.8, 4.8, 0], [15, 24, 3.6, 4.4, 0]];
    for (const [x, y, rx, ry, w] of eggs) {
      p.blob(x + w * 0.6, y, rx, ry, EGG);
      p.speckle(x + w * 0.6, y, rx, ry, ['#7a705a', '#5a7a5a'], 0.16, x * 3 + y);
    }
    // a crack on the rocking egg
    p.line(15 + wob, 17, 17 + wob, 19, EGG[0]);
    p.line(17 + wob, 19, 16 + wob, 21, EGG[0]);
    if (glow) p.dot(16 + wob, 19, '#d8ffb0');
    // stones in front
    for (const [x, y, r] of [[4, 27, 3], [11, 28, 2.6], [20, 28, 3], [27, 26, 3]]) p.blob(x, y, r, r * 0.8, R.grey);
    p.speckle(16, 26, 15, 4, [R.grey[1], R.rot[3]], 0.1, 3);
  },
};

export const SAURIAN_SIZE = { saurbrute: 2, saurmatriarch: 3 };
export const SAURIAN_BOSSES = ['saurmatriarch'];
export const SAURIAN_IDS = Object.keys(SAURIAN_ART);
// the small ones get the bosses' darker lines where one part overlaps another
// too: at 32 pixels it is what keeps a leg apart from the tail behind it
for (const id of SAURIAN_IDS) {
  if (SAURIAN_BOSSES.includes(id) || id === 'saureggs') continue;
  const paintIt = SAURIAN_ART[id];
  SAURIAN_ART[id] = (p, f) => {
    paintIt(p, f);
    p.innerLines();
  };
}
addArt(SAURIAN_ART, SAURIAN_SIZE, SAURIAN_BOSSES);

// ---------- the idle loop ----------
// Four frames per Saurian: still, breathing in with the tail swinging one way,
// a blink, the tongue out with the tail swinging back. The eggs rock and glow.
const FRAMES = [{}, { b: 1, t: 1 }, { blink: 1 }, { t: -1, tongue: 1, glow: 1 }];
const frameCache = new Map();
function paint(id, f) {
  const p = new Painter(SAURIAN_SIZE[id] || 1);
  const boss = SAURIAN_BOSSES.includes(id);
  p.deep = boss;
  SAURIAN_ART[id](p, f);
  if (boss) {
    p.innerLines();
  }
  p.rimLight(boss ? '#9fc4d0' : '#829b98');
  return p.outline().g;
}
export const isSaurian = (id) => Object.hasOwn(SAURIAN_ART, id);
// the frame grid (art pixels) for a Saurian at frame i
export function saurianGrid(id, i = 0) {
  const k = id + ':' + i;
  if (!frameCache.has(k)) frameCache.set(k, paint(id, FRAMES[i % FRAMES.length]));
  return frameCache.get(k);
}
const canvasCache = new Map();
// which frame to show now: mostly still, breathing every couple of seconds,
// a blink now and then, the tongue rarely. Each token gets its own rhythm.
export function saurianFrameAt(seed, now) {
  const len = 3200 + (seed % 7) * 180;
  const k = ((now + seed * 397) % len) / len;
  const cyc = Math.floor((now + seed * 397) / len) + seed;
  if (k < 0.32) return 0;
  if (k < 0.62) return 1;
  if (k < 0.66 && cyc % 2 === 0) return 2;
  if (k > 0.82 && k < 0.9 && cyc % 3 === 0) return 3;
  return 0;
}
export function saurianFrame(id, seed, now) {
  const i = saurianFrameAt(seed, now);
  const k = id + ':' + i;
  if (!canvasCache.has(k) && typeof document !== 'undefined') canvasCache.set(k, gridCanvas(saurianGrid(id, i)));
  return canvasCache.get(k) || null;
}
// a number for each token, so two Saurians side by side don't breathe as one
export function saurianSeed(id) {
  let h = 7;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 997;
}
// what frames the visible Saurians are on: when this changes, redraw the map
export function saurianSig(tokens, now) {
  let sig = '';
  for (const t of tokens || []) if (!t.img && isSaurian(t.icon)) sig += saurianFrameAt(saurianSeed(t.id), now);
  return sig;
}
