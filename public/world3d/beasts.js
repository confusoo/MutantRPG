// Special silhouettes that are not humanoid. Local faces point down the map (+Z).
const ink = 0x211c20,
  ivory = 0xefd498,
  rust = 0x9d4121,
  gold = 0xe49237,
  steel = 0x5c7372;
const sides = [-1, 1];
export function creature(draw, id, c, step, breath) {
  const ball = (...args) => draw('ball', ...args),
    cone = (...args) => draw('cone', ...args);
  const bolt = (...args) => draw('box', ...args);
  const eyes = (x, y, z, offset, color = gold) => {
    for (const i of sides) ball(color, x + i * offset, y, z, 0.044, 0.052, 0.04);
  };
  if (id === 'storm' || id === 'acidrain') {
    for (let i = 0; i < 6; i++) {
      const x = Math.sin(i * 3) * 0.22,
        z = Math.cos(i * 3) * 0.21;
      ball(i % 2 ? c : steel, x, 0.841 + breath, z, 0.426, 0.31, 0.378);
      draw('glow', id === 'acidrain' ? 0xb7d746 : 0xa9d6f1, x, 0.19 + i * 0.079, z, 0.025, 0.209, 0.029, 0.141);
    }
    return true;
  }
  if (id === 'rothotspot' || id === 'mudmother') {
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785,
        x = Math.sin(a) * 0.281,
        z = Math.cos(a) * 0.281;
      ball(i % 2 ? 0x75653a : c, x, 0.16, z, 0.44, 0.28, 0.41);
      ball(0xc5c444, x, 0.31 + breath, z, 0.073, 0.098, 0.067);
    }
    if (id === 'mudmother') {
      ball(c, 0, 0.427, 0, 0.687, 0.829, 0.652);
      eyes(0, 0.616, 0.261, 0.137);
      eyes(0, 0.544, 0.304, 0.071);
      for (const i of sides) cone(0x915683, i * 0.298, 0.467, 0, 0.127, 0.663, 0.135, 0.41, 0, i * 0.493);
    }
    return true;
  }
  if (id === 'saureggs' || id === 'saurhatch') {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047,
        x = Math.sin(a) * 0.213,
        z = Math.cos(a) * 0.213;
      draw('stone', 0x88603d, x * 1.55, 0.071, z * 1.55, 0.44, 0.187, 0.213, 0, a);
      ball(ivory, x, 0.192, z, 0.23, 0.341, 0.23);
      if (id === 'saurhatch' && i % 2) {
        ball(c, x, 0.364 + breath, z, 0.189, 0.201, 0.19);
        eyes(x, 0.398, z + 0.071, 0.043);
      }
    }
    return true;
  }
  if (/^(zcrow|zhawk|chickens)$/.test(id)) {
    const h = (id === 'chickens' ? 0.35 : 0.788) + breath;
    ball(c, 0, h, 0, 0.304, 0.265, 0.53);
    ball(id === 'zhawk' ? ivory : c, 0, h + 0.126, 0.206, 0.223, 0.227, 0.259);
    eyes(0, h + 0.156, 0.278, 0.078, ink);
    cone(gold, 0, h + 0.1, 0.358, 0.103, 0.155, 0.095, Math.PI / 2);
    for (const i of sides) {
      for (let j = 0; j < 4; j++)
        ball(
          j % 2 ? ink : c,
          i * (0.213 + j * 0.046),
          h + 0.052,
          -0.15 + j * 0.076,
          id === 'chickens' ? 0.127 : 0.478,
          0.069,
          0.153,
          0,
          i * 0.192,
          i * (breath * 14 + 0.288),
        );
      if (id === 'chickens') bolt(gold, i * 0.074, 0.154, 0, 0.042, 0.29, 0.042);
    }
    return true;
  }
  if (id === 'rotfish') {
    ball(c, 0, 0.301, 0, 0.305, 0.484, 0.76);
    eyes(0, 0.359, 0.245, 0.111);
    for (const i of sides) {
      ball(steel, i * 0.174, 0.22, 0, 0.241, 0.052, 0.174, 0, i * 0.588);
      cone(rust, breath, 0.31 + i * 0.107, -0.317, 0.086, 0.37, 0.229, i * 2.39);
    }
    return true;
  }
  if (id === 'wormswarm') {
    for (let k = 0; k < 4; k++)
      for (let j = 0; j < 6; j++)
        ball(
          k % 2 ? c : 0xa9452b,
          (k - 1.5) * 0.198 + 0.061 * Math.sin(j + step),
          0.09 + 0.027 * j,
          j * 0.102 - 0.263,
          0.143,
          0.138,
          0.159,
        );
    return true;
  }
  if (/rat$/.test(id)) {
    ball(c, 0, 0.24, 0, 0.386, 0.33, 0.609);
    ball(c, 0, 0.226, 0.237, 0.267, 0.218, 0.36);
    eyes(0, 0.26, 0.337, 0.087, ink);
    ball(0xd28170, 0, 0.225, 0.408, 0.098, 0.083, 0.073);
    for (const i of sides) {
      ball(0xcb7563, i * 0.113, 0.358, 0.217, 0.151, 0.194, 0.074);
      for (const j of sides) ball(rust, i * 0.141, 0.09, j * 0.17 + step * 0.059, 0.082, 0.09, 0.124);
    }
    for (let i = 0; i < 7; i++)
      ball(0xc78b73, 0.046 * i, 0.141, -0.271 - Math.sin(i * 0.49) * 0.192, 0.068, 0.069, 0.115);
    return true;
  }
  if (!/dog$|companion|beast|hound|grazer|devourer|javardo|animals/.test(id)) return false;
  const heavy = /grazer|javardo|devourer|hound/.test(id);
  const back = heavy ? 0.51 : 0.413;
  ball(c, 0, back, 0, heavy ? 0.57 : 0.386, heavy ? 0.484 : 0.329, 0.706);
  ball(c, 0, back + 0.063, 0.196, 0.391, 0.418, 0.362);
  for (const i of sides) {
    for (const j of sides) {
      const offset = step * i * j;
      const x = i * (heavy ? 0.175 : 0.116),
        z = j * 0.218;
      ball(c, x, back - 0.091, z, 0.172, 0.31, 0.197, offset);
      bolt(c, x, 0.191, z - offset * 0.101, 0.105, 0.271, 0.112, offset);
      ball(ink, x, 0.069, z - offset * 0.205 + 0.029, 0.128, 0.116, 0.174);
    }
    if (id === 'companion') {
      bolt(0x745039, i * 0.203, 0.455, -0.047, 0.098, 0.189, 0.249);
      bolt(gold, i * 0.255, 0.461, -0.047, 0.019, 0.045, 0.122);
    }
  }
  const heads = id === 'threehound' ? [-1, 0, 1] : [0];
  for (const j of heads) {
    const x = j * 0.276,
      y = back + 0.182 + breath - Math.abs(j) * 0.067,
      z = 0.306 - Math.abs(j) * 0.067;
    ball(c, x, y, z, 0.317, 0.318, 0.316);
    ball(heavy ? 0x8e573b : 0xc28b5e, x, y - 0.048, z + 0.129, 0.181, 0.137, 0.157);
    ball(ink, x, y - 0.016, z + 0.202, 0.117, 0.086, 0.073);
    eyes(x, y + 0.033, z + 0.127, 0.076, ink);
    for (const i of sides) {
      cone(c, x + i * 0.102, y + 0.155, z - 0.037, 0.127, 0.188, 0.113, -0.164, 0, -i * 0.211);
      if (heavy) cone(ivory, x + i * 0.107, y - 0.057, z + 0.161, 0.057, 0.161, 0.044, 0.211, 0, -i * 0.386);
      if (id === 'grazer') cone(ivory, x + i * 0.132, y + 0.205, z, 0.108, 0.43, 0.089, -0.519, 0, -i * 0.515);
    }
    draw('round', rust, x, y - 0.134, z - 0.045, 0.32, 0.052, 0.313);
  }
  cone(c, 0, back + 0.086, -0.36, 0.083, 0.338, 0.081, -0.811, step * 0.68);
  return true;
}
