// Special silhouettes that are not humanoid. Local faces point down the map (+Z).
const ink = 0x211c20,
  ivory = 0xefd498,
  rust = 0x9d4121,
  gold = 0xe49237,
  steel = 0x5c7372;
const sides = [-1, 1];
export function creature(draw, id, c, step, breath, attack) {
  if (anatomy(draw, id, c, step, breath, attack)) return true;
  if (id.startsWith('saur') && id !== 'saureggs' && id !== 'saurhatch') {
    saurian(draw, id, c, step, breath, attack);
    return true;
  }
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
      draw(
        'glow',
        id === 'acidrain' ? 0xb7d746 : 0xa9d6f1,
        x,
        0.19 + i * 0.079,
        z,
        0.025,
        0.209,
        0.029,
        0.141,
      );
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
      if (id === 'grazer')
        cone(ivory, x + i * 0.132, y + 0.205, z, 0.108, 0.43, 0.089, -0.519, 0, -i * 0.515);
    }
    draw('round', rust, x, y - 0.134, z - 0.045, 0.32, 0.052, 0.313);
  }
  cone(c, 0, back + 0.086, -0.36, 0.083, 0.338, 0.081, -0.811, step * 0.68);
  return true;
}
// Species-specific anatomy. All moving parts use the same local axes as the token.
function anatomy(draw, id, c, step, breath, attack) {
  const orb = (...a) => draw('ball', ...a);
  const horn = (...a) => draw('cone', ...a);
  const plate = (...a) => draw('box', ...a);
  const hoop = (...a) => draw('ring', ...a);
  const y = 0.69 + breath;
  switch (id) {
    case 'eggdrone':
      orb(steel, 0, y, 0, 0.66, 0.72, 0.66);
      hoop(ink, 0, y, 0, 0.712, 0.712, 0.177, Math.PI / 2);
      hoop(ink, 0, y, 0.302, 0.267, 0.267, 0.36);
      orb(0xff3d1a, 0, y, 0.331, 0.155, 0.155, 0.096);
      for (const i of sides) {
        plate(steel, i * 0.332, y, -0.057, 0.093, 0.263, 0.242, -0.31);
        horn(ink, i * 0.129, y - 0.285, -0.097, 0.132, 0.235, 0.142, 2.92);
        draw('glow', 0x78ded6, i * 0.129, y - 0.39, -0.117, 0.041, 0.063, 0.039);
      }
      return true;
    case 'automech':
      for (const i of sides) {
        plate(ink, i * 0.265, 0.158, 0, 0.196, 0.269, 0.667);
        for (let j = -2; j <= 2; j++) {
          draw('round', steel, i * 0.365, 0.151, j * 0.131, 0.121, 0.043, 0.121, 0, 0, 1.571);
          plate(steel, i * 0.265, 0.284, j * 0.131, 0.206, 0.03, 0.056);
        }
        plate(c, i * 0.249, 0.444, 0.067, 0.219, 0.254, 0.511);
        draw('round', ink, i * 0.249, 0.451, 0.359 - attack * 0.075, 0.115, 0.297, 0.115, 1.571);
      }
      draw('round', steel, 0, 0.362, 0, 0.437, 0.241, 0.439);
      plate(c, 0, 0.602, -0.073, 0.416, 0.371, 0.449);
      plate(ink, 0, 0.668, 0.162, 0.322, 0.111, 0.038);
      draw('glow', gold, step * 0.12, 0.663, 0.184, 0.131, 0.047, 0.018);
      plate(steel, -0.129, 0.884, -0.165, 0.028, 0.381, 0.028);
      return true;
    case 'automaton':
      for (const i of sides) {
        hoop(steel, i * 0.264, 0.73, 0, 0.229, 0.229, 0.423, 0, 1.57);
        plate(rust, i * 0.119, 0.64, -0.246, 0.106, 0.423, 0.103);
      }
      plate(ink, 0, 0.944, 0.169, 0.301, 0.104, 0.047);
      draw('glow', gold, 0, 0.947, 0.198, 0.232, 0.029, 0.026);
      break;
    case 'seedmother':
    case 'treepod': {
      const heart = id === 'seedmother',
        size = heart ? 0.697 : 0.384;
      const h = size * 0.67 + breath;
      orb(0x743c26, 0, h, 0, size, size * 1.3, size);
      orb(0xc14326, 0, h, size * 0.456, size * 0.489, size * 0.714 + breath * 2, size * 0.212);
      for (let j = 0; j < (heart ? 12 : 6); j++) {
        const a = j * (heart ? 0.524 : 1.047);
        const x = Math.sin(a),
          z = Math.cos(a);
        horn(c, x * size * 0.36, h, z * size * 0.36, 0.118, size * 1.41, 0.148, -0.29 + breath, a);
        horn(0x69402c, x * 0.292, 0.113, z * 0.292, 0.116, 0.48, 0.117, 1.99, a);
        if (heart) orb(j % 2 ? gold : rust, x * 0.203, h + 0.316, z * 0.203, 0.098, 0.112, 0.104);
      }
      return true;
    }
    case 'killtree':
    case 'killertree':
      for (let j = 0; j < 7; j++) {
        const a = j * 0.898;
        horn(
          0x643822,
          Math.sin(a) * 0.292,
          0.184,
          Math.cos(a) * 0.292,
          0.153,
          0.633,
          0.185,
          2.053 + attack * 0.39,
          a,
        );
        if (id === 'killtree')
          orb(rust, Math.sin(a) * 0.514, 1.42 + breath, Math.cos(a) * 0.514, 0.169, 0.223, 0.181);
      }
      break;
    case 'beast':
    case 'bitterbeast':
    case 'devourer':
      for (let j = 0; j < 6; j++) {
        const z = 0.15 - j * 0.081;
        horn(
          id === 'bitterbeast' ? ivory : rust,
          0,
          (id === 'devourer' ? 0.793 : 0.611) - 0.018 * j,
          z,
          0.104,
          0.283 - 0.022 * j,
          0.119,
          -0.593,
        );
      }
      if (id === 'devourer') {
        orb(ink, 0, 0.585, 0.476, 0.289, 0.207, 0.092);
        for (let j = -2; j <= 2; j++) horn(ivory, j * 0.042, 0.632, 0.519, 0.03, 0.098, 0.04, 3.14);
      }
      if (id === 'bitterbeast')
        for (const i of sides) horn(ivory, i * 0.136, 0.739, 0.224, 0.091, 0.294, 0.098, -0.59, 0, -i * 0.48);
      break;
    case 'zonedog':
      for (const i of sides) orb(rust, i * 0.171, 0.48, -0.134, 0.064, 0.121, 0.144);
      break;
    case 'zrat':
      for (let j = 0; j < 4; j++)
        orb(0xafc944, 0.082 * Math.sin(j), 0.374, -0.195 + j * 0.081, 0.087, 0.104, 0.079);
      break;
    case 'rotant':
      for (let j = -1; j <= 1; j++) plate(0xa6b340, 0, 0.466, -0.145 + j * 0.096, 0.214, 0.037, 0.039);
      break;
    case 'wasps':
      for (const i of sides) {
        orb(c, i * 0.342, y + i * 0.18, -0.247, 0.15, 0.141, 0.32);
        orb(
          ivory,
          i * 0.342,
          y + i * 0.18 + 0.075,
          -0.247,
          0.326,
          0.032,
          0.136,
          0,
          0,
          i * (0.34 + breath * 19),
        );
      }
      break;
    case 'acidrain':
      for (let j = 0; j < 7; j++)
        horn(
          0xbde049,
          0.319 * Math.sin(j),
          0.094 + breath * (j + 1),
          0.264 * Math.cos(j),
          0.06,
          0.153,
          0.063,
          0.17,
        );
      break;
    case 'deathworm':
      for (let j = 0; j < 12; j++) {
        const a = j * 0.524;
        horn(
          ivory,
          0.06 + 0.123 * Math.sin(a),
          0.48 + 0.123 * Math.cos(a),
          0.478,
          0.041,
          0.134,
          0.041,
          1.03 + attack * 0.4,
          0,
          Math.PI - a,
        );
      }
      break;
    case 'zhawk':
      for (let j = -2; j <= 2; j++)
        orb(ivory, j * 0.056, 0.739 + breath, -0.273, 0.102, 0.056, 0.327, 0, -j * 0.21);
      break;
  }
  return false;
}

// Saurian anatomy and equipment follow the profiles in saurian-art.js.
function saurian(draw, id, skin, stride, breath, attack) {
  const orb = (...args) => draw('ball', ...args);
  const horn = (...args) => draw('cone', ...args);
  const bar = (...args) => draw('round', ...args);
  const guard = id === 'saurguard',
    brute = id === 'saurbrute';
  const queen = id === 'saurmatriarch',
    young = id === 'saurkid';
  const sage = id === 'saurelder',
    shaman = id === 'saurshaman';
  const bulky = brute || guard || queen;
  const h = (queen ? 0.81 : young ? 0.48 : sage ? 0.55 : 0.641) + breath;
  const width = bulky ? 0.487 : 0.321;
  const head = h + (sage ? 0.185 : 0.302);
  const snout = sage ? 0.21 : 0.119;
  const tail = stride * 0.27 + breath * 4;
  for (let j = 0; j < 7; j++) {
    const x = (queen ? -0.29 : tail) * (j / 6) ** 2;
    const r = 0.215 - j * 0.024;
    const y = h * 0.62 - Math.sin(j * 0.37) * 0.164;
    const z = -0.115 - j * 0.072;
    orb(skin, x, y, z, r, r, 0.218, 0, tail);
    if (brute && j === 6) {
      orb(steel, x, y, z, 0.218, 0.204, 0.202);
      for (const i of sides) horn(ivory, x + i * 0.127, y, z, 0.071, 0.168, 0.073, 0, 0, -i * 1.571);
    }
  }
  orb(skin, 0, h, -0.028, width, h * 0.97, 0.356, -0.19);
  for (let j = -2; j <= 2; j++) {
    orb(0xcaac70, 0, h + j * 0.069, 0.124, 0.24 - 0.019 * Math.abs(j), 0.105, 0.091);
    if (brute || guard) horn(brute ? ivory : steel, 0, h + j * 0.086, -0.229, 0.138, 0.214, 0.123, -1.03);
  }
  orb(skin, 0, h + 0.164, snout * 0.67, 0.243, 0.39, 0.256, 0.52);
  orb(skin, 0, head, snout, 0.36, 0.296, 0.363);
  orb(ink, 0, head - 0.05, snout + 0.166, 0.234, 0.078 + attack * 0.087, 0.235);
  orb(skin, 0, head, snout + 0.163, 0.242, 0.106, 0.251);
  orb(ivory, 0, head - 0.091 - attack * 0.064, snout + 0.164, 0.213, 0.066, 0.212);
  for (const i of sides) {
    const x = i * width * 0.32,
      phase = i * stride;
    orb(skin, x, h * 0.52, 0.034 + phase * 0.124, 0.184, h * 0.495, 0.206, -0.45 - phase * 0.45);
    bar(skin, x, 0.188, -0.029 + phase * 0.229, 0.109, 0.281, 0.116, 0.44 - phase * 0.45);
    orb(skin, x, 0.066, 0.041 + phase * 0.274, 0.171, 0.112, 0.271);
    for (let j = -1; j <= 1; j++)
      horn(ivory, x + 0.047 * j, 0.053, 0.172 + phase * 0.274, 0.042, 0.093, 0.037, 1.77);
    const hand = width * 0.5 + 0.064;
    orb(guard ? steel : skin, i * width * 0.5, h + 0.092, 0, 0.179, 0.159, 0.208);
    bar(skin, i * hand, h - 0.007, 0.038, 0.112, 0.295, 0.118, -0.38 + phase * 0.29);
    orb(
      brute ? steel : skin,
      i * hand,
      h - 0.104,
      0.162 + attack * 0.155,
      brute ? 0.215 : 0.129,
      0.153,
      0.228 + attack * 0.113,
    );
    orb(gold, i * 0.143, head + 0.042, snout + 0.091, young ? 0.105 : 0.071, 0.082, 0.08);
    orb(ink, i * 0.154, head + 0.044, snout + 0.119, 0.027, 0.059, 0.028);
    orb(ink, i * 0.065, head + 0.039, snout + 0.226, 0.023, 0.019, 0.036);
    if (sage) horn(ivory, i * 0.081, head - 0.109, snout + 0.202, 0.049, 0.217, 0.036, 2.77, 0, i * 0.34);
    if (shaman)
      for (let j = 0; j < 3; j++)
        bar(ivory, i * 0.161, head - 0.036, snout - 0.063 * j, 0.019, 0.101, 0.017, 0.26);
  }
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.411;
    const r = queen ? 0.264 : 0.133;
    horn(
      queen ? (j % 2 ? gold : rust) : skin,
      Math.sin(a) * r,
      head + Math.cos(a) * r,
      snout - 0.118,
      queen ? 0.165 : 0.071,
      queen ? 0.44 : 0.167,
      0.078,
      -0.406,
      0,
      -a,
    );
  }
  if (brute) return;
  if (young) {
    orb(0x926038, 0.162, 0.331, -0.058, 0.203, 0.221, 0.204);
    for (let j = 0; j < 3; j++) orb(j ? gold : steel, 0.135 + j * 0.041, 0.426, -0.068, 0.064, 0.071, 0.067);
    return;
  }
  const x = width * 0.5 + 0.064,
    z = 0.187 + attack * 0.155;
  bar(shaman ? gold : guard || queen ? steel : 0x835634, x, 0.626, z, 0.042, 1.14, 0.043);
  if (shaman) {
    bar(gold, x, 1.167, z + 0.071, 0.091, 0.183, 0.091, 1.571);
    bar(0x6cc9cd, x, 1.167, z + 0.17, 0.077, 0.025, 0.077, 1.571);
  } else if (sage) {
    draw('box', 0x995125, x, 1.042, z, 0.121, 0.291, 0.034, 0, 0.27);
    for (let j = 0; j < 5; j++) orb(ivory, -0.136 + j * 0.068, h - 0.146, 0.127, 0.046, 0.054, 0.047);
  } else if (queen) {
    draw('ring', gold, 0, h, 0.195, 0.247, 0.247, 0.171);
    orb(0x367988, 0, h, 0.183, 0.192, 0.197, 0.038);
    bar(steel, x, 0.946, z, 0.046, 0.308, 0.038, 0, 0, 1.57);
    for (const i of sides) horn(steel, x + i * 0.093, 0.248, z, 0.077, 0.245, 0.072, 0, 0, -i * 0.828);
    orb(0x95ac99, -0.249, 0.134, -0.204, 0.217, 0.216, 0.556);
    for (let j = 0; j < 3; j++) bar(rust, -0.249, 0.134, -0.32 + j * 0.104, 0.218, 0.028, 0.218, 1.571);
  } else {
    horn(guard ? steel : ivory, x, 1.174, z, 0.109, 0.239, 0.053);
    if (guard) horn(steel, x - 0.058, 1.124, z, 0.058, 0.143, 0.044, 0, 0, 2.43);
    else
      for (const i of sides)
        for (let j = -2; j <= 2; j++)
          bar(0x93724c, j * 0.067, h, -0.186, 0.018, 0.391, 0.019, 0, 0, i * 0.461);
  }
}
