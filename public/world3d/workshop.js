// Special assemblies and fittings. All parts are real solids, including backs,
// rivets and the two faces of one-cell partitions.
const ink = 0x262227,
  steel = 0x55646b,
  primer = 0xa54a2e,
  zinc = 0x9ca39a,
  ivory = 0xd9c899,
  teal = 0x327573,
  oak = 0x98603c,
  wood = 0x6a3d28,
  red = 0xb9372b,
  yellow = 0xe6a24a;
const sides = [-1, 1],
  half = Math.PI / 2;
export function workshop(draw, id, v, c) {
  const box = (...a) => draw('box', ...a),
    cyl = (...a) => draw('round', ...a),
    ball = (...a) => draw('ball', ...a),
    ring = (...a) => draw('ring', ...a);
  switch (id) {
    case 'window':
      box(0x263e47, 0, 0.736, 0, 0.903, 0.647, 0.063);
      box(wood, 0, 0.251, 0, 1, 0.502, 0.172);
      box(steel, 0, 1.128, 0, 1, 0.154, 0.172);
      box(zinc, 0, 0.444, 0, 1, 0.085, 0.244);
      for (const i of sides) {
        box(oak, i * 0.445, 0.813, 0, 0.097, 0.76, 0.158);
        box(zinc, i * 0.196, 0.778, 0, 0.027, 0.598, 0.096);
        box(0x608283, -0.109, 0.968, i * 0.036, 0.139, 0.118, 0.012);
      }
      box(ironTone(v), 0, 0.794, 0, 0.85, 0.042, 0.104);
      break;
    case 'lamp':
      cyl(ink, 0, 0.065, 0, 0.389, 0.132, 0.389);
      cyl(steel, 0, 0.49, 0, 0.074, 0.93, 0.074);
      cyl(ink, 0, 0.914, 0, 0.334, 0.071, 0.334);
      draw('glow', 0xffd484, 0, 1.082, 0, 0.223, 0.275, 0.223);
      for (const i of sides) for (const j of sides) box(steel, i * 0.123, 1.089, j * 0.123, 0.024, 0.33, 0.024);
      draw('cone', c, 0, 1.297, 0, 0.471, 0.18, 0.471);
      ring(ink, 0, 1.414, 0, 0.129, 0.143, 0.134);
      break;
    case 'clock':
      cyl(oak, 0, 0.943, 0, 0.827, 0.221, 0.827, half);
      cyl(ivory, 0, 0.943, 0.12, 0.713, 0.049, 0.713, half);
      box(ink, 0, 0.565, 0, 0.119, 1.13, 0.124);
      for (let j = 0; j < 12; j++)
        box(
          ink,
          Math.sin(j * 0.524) * 0.291,
          0.943 + Math.cos(j * 0.524) * 0.291,
          0.154,
          0.019,
          0.053,
          0.016,
          0,
          0,
          -j * 0.524,
        );
      box(ink, 0.057, 1.012, 0.166, 0.037, 0.223, 0.016, 0, 0, -0.7);
      box(red, -0.086, 0.892, 0.177, 0.025, 0.253, 0.016, 0, 0, -1.052);
      break;
    case 'rope':
    case 'chain':
    case 'wire':
      for (let j = 0; j < 4; j++)
        ring(
          id === 'rope' ? oak : id === 'wire' ? ink : zinc,
          0.038 * Math.cos(j),
          0.071 + j * 0.074,
          0.029 * Math.sin(j),
          0.71,
          0.69,
          0.36,
          half,
        );
      cyl(id === 'rope' ? ivory : steel, 0.351, 0.061, 0.123, 0.082, 0.449, 0.082, half);
      break;
    case 'books':
    case 'journal':
    case 'paper':
      for (let j = 0; j < (id === 'books' ? 4 : 1); j++) {
        const a = 0.11 * (j - 1),
          y = j * 0.1;
        box(ivory, 0, y + 0.045, 0, 0.454, id === 'paper' ? 0.015 : 0.084, 0.623, 0, a);
        if (id !== 'paper') {
          box([teal, primer, wood, steel][j], 0, y + 0.093, 0, 0.481, 0.019, 0.641, 0, a);
          box(wood, -0.213, y + 0.058, 0, 0.068, 0.106, 0.61, 0, a);
        }
      }
      break;
    case 'bone':
    case 'skull':
    case 'skeleton':
      if (id !== 'bone') {
        const z = id === 'skull' ? 0 : -0.321;
        ball(ivory, 0, 0.156, z, 0.329, 0.328, 0.333);
        for (const i of sides) ball(ink, i * 0.071, 0.206, z + 0.101, 0.089, 0.092, 0.096);
        box(ivory, 0, 0.1, z + 0.13, 0.167, 0.089, 0.103);
      }
      if (id === 'skeleton') {
        cyl(ivory, 0, 0.064, 0.033, 0.05, 0.557, 0.05, half);
        for (let j = 0; j < 5; j++) box(ivory, 0, 0.099, -0.109 + j * 0.054, 0.31 - 0.025 * j, 0.041, 0.034);
      }
      if (id !== 'skull')
        for (const i of sides) {
          cyl(ivory, i * 0.142, 0.082, 0.272, 0.058, 0.408, 0.058, half, i * 0.32);
          ball(ivory, i * 0.084, 0.074, 0.093, 0.092, 0.092, 0.087);
          ball(ivory, i * 0.198, 0.074, 0.454, 0.085, 0.079, 0.089);
        }
      break;
    case 'engine':
    case 'engines':
    case 'generator':
    case 'pump':
      for (const i of sides) box(ink, i * 0.327, 0.057, 0, 0.119, 0.096, 0.901);
      cyl(c, 0, 0.359, -0.073, 0.552, 0.649, 0.552, half);
      cyl(steel, 0, 0.359, 0.282, 0.471, 0.121, 0.471, half);
      ring(zinc, 0, 0.359, 0.362, 0.414, 0.415, 0.356);
      for (let j = 0; j < 3; j++) box(ink, 0, 0.359, 0.361, 0.056, 0.39, 0.037, 0, 0, j * 1.047);
      for (const i of sides)
        for (let j = 0; j < 4; j++) {
          const z = -0.257 + j * 0.143;
          cyl(ironTone(j), i * 0.218, 0.54, z, 0.116, 0.281, 0.119, 0, 0, -i * 0.45);
          cyl(zinc, i * 0.282, 0.674, z, 0.126, 0.041, 0.123, 0, 0, -i * 0.45);
        }
      box(primer, 0, 0.664, -0.096, 0.279, 0.158, 0.598);
      cyl(ink, -0.262, 0.681, -0.344, 0.1, 0.572, 0.098);
      cyl(zinc, -0.262, 0.936, -0.344, 0.139, 0.032, 0.141);
      if (id === 'pump') cyl(steel, 0.352, 0.354, 0, 0.161, 0.384, 0.162, 0, 0, half);
      break;
    case 'archive':
    case 'rack':
      for (const i of sides) box(wood, i * 0.422, 0.652, 0, 0.08, 1.304, 0.553);
      if (id === 'archive') box(oak, 0, 0.65, -0.268, 0.8, 1.3, 0.044);
      for (let shelf = 0; shelf < 4; shelf++) {
        box(wood, 0, shelf * 0.394 + 0.083, 0, 0.872, 0.063, 0.583);
        if (shelf < 3)
          for (let j = 0; j < 6; j++) {
            const color = [ivory, teal, primer, steel, oak][(j + v + shelf) % 5];
            box(color, -0.318 + j * 0.125, shelf * 0.394 + 0.25, 0.047, 0.107, 0.293 - (j % 3) * 0.035, 0.307);
            box(ivory, -0.318 + j * 0.125, shelf * 0.394 + 0.263, 0.205, 0.065, 0.044, 0.016);
          }
      }
      break;
    case 'radio':
    case 'terminal':
    case 'console':
      box(oak, 0, 0.261, 0, 0.826, 0.512, 0.692);
      box(ink, 0, 0.713, 0, 0.725, 0.429, 0.435);
      box(zinc, 0, 0.713, 0.219, 0.69, 0.398, 0.036);
      if (id === 'radio') {
        for (let j = 0; j < 6; j++) box(ink, -0.286 + j * 0.069, 0.715, 0.244, 0.034, 0.268, 0.025);
        for (const i of sides) cyl(wood, 0.223, 0.704 + i * 0.088, 0.26, 0.115, 0.07, 0.111, half);
        cyl(steel, 0.213, 1.106, 0, 0.021, 0.572, 0.023, 0, 0, -0.284);
      } else {
        box(0x183932, 0, 0.715, 0.245, 0.561, 0.307, 0.021);
        for (let j = 0; j < 3; j++)
          draw('glow', 0x91e8bb, -0.094, 0.824 - j * 0.059, 0.261, 0.266 - 0.056 * j, 0.021, 0.008);
        for (let j = 0; j < 8; j++) box(ink, -0.262 + j * 0.074, 0.525, 0.311, 0.057, 0.032, 0.088);
      }
      break;
    case 'barrier':
      for (const i of sides) {
        box(ink, i * 0.336, 0.337, 0, 0.065, 0.667, 0.074);
        box(steel, i * 0.336, 0.053, 0, 0.089, 0.104, 0.53);
      }
      box(yellow, 0, 0.495, 0, 0.963, 0.246, 0.082);
      for (let j = 0; j < 4; j++) box(ink, -0.335 + j * 0.223, 0.495, 0, 0.103, 0.257, 0.091, 0, 0, -0.416);
      break;
    case 'toolbox':
      box(primer, 0, 0.159, 0, 0.758, 0.291, 0.447);
      box(ink, 0, 0.294, 0, 0.782, 0.04, 0.47);
      box(red, 0, 0.346, 0, 0.76, 0.083, 0.446);
      for (const i of sides) {
        box(steel, i * 0.131, 0.431, 0, 0.042, 0.097, 0.042);
        box(zinc, i * 0.206, 0.284, 0.237, 0.086, 0.093, 0.018);
      }
      box(ink, 0, 0.489, 0, 0.31, 0.05, 0.059);
      break;
    case 'cage':
      for (const h of [0.082, 0.864]) box(steel, 0, h, 0, 0.973, 0.082, 0.953);
      for (const i of sides)
        for (let j = -3; j <= 3; j++) {
          cyl(ink, i * 0.424, 0.464, j * 0.142, 0.035, 0.782, 0.036);
          cyl(ink, j * 0.142, 0.464, i * 0.424, 0.035, 0.782, 0.036);
        }
      box(yellow, 0.103, 0.488, 0.467, 0.112, 0.129, 0.081);
      break;
    case 'arch':
    case 'swing':
      for (const i of sides) {
        box(oak, i * 0.432, 0.72, 0, 0.074, 1.44, 0.115);
        if (id === 'swing') box(ink, i * 0.256, 0.874, 0, 0.026, 1.091, 0.027);
      }
      box(wood, 0, 1.457, 0, 0.992, 0.147, 0.147);
      if (id === 'swing') box(oak, 0, 0.348, 0, 0.57, 0.079, 0.301);
      break;
    case 'gauge':
    case 'valve':
    case 'fan':
      cyl(steel, 0, 0.324, 0, 0.129, 0.648, 0.129);
      if (id === 'gauge') {
        cyl(ink, 0, 0.652, 0, 0.496, 0.188, 0.496, half);
        cyl(ivory, 0, 0.652, 0.099, 0.441, 0.028, 0.441, half);
        box(red, -0.044, 0.706, 0.127, 0.026, 0.188, 0.023, 0, 0, 0.73);
      } else {
        ring(id === 'valve' ? red : steel, 0, 0.633, 0, 0.768, 0.76, 0.51);
        for (let j = 0; j < 3; j++)
          box(zinc, 0, 0.633, 0, id === 'valve' ? 0.047 : 0.121, 0.561, 0.042, 0, 0, j * 1.047);
        cyl(ink, 0, 0.633, 0.05, 0.126, 0.136, 0.126, half);
      }
      break;
    case 'wrench':
    case 'helmet':
      if (id === 'helmet') {
        ball(c, 0, 0.174, 0, 0.489, 0.368, 0.492);
        cyl(ironTone(v), 0, 0.12, 0, 0.58, 0.063, 0.586);
      } else {
        box(zinc, 0, 0.039, 0, 0.081, 0.071, 0.526);
        ring(steel, 0, 0.042, -0.303, 0.18, 0.181, 0.14, half);
        for (const i of sides) box(zinc, i * 0.073, 0.041, 0.274, 0.068, 0.073, 0.165, 0, i * 0.271);
      }
      break;
    case 'piano':
      box(wood, 0, 0.417, -0.111, 0.93, 0.816, 0.447);
      box(ink, 0, 0.501, 0.152, 0.912, 0.096, 0.221);
      for (let j = 0; j < 16; j++) {
        box(ivory, -0.418 + j * 0.055, 0.553, 0.151, 0.049, 0.032, 0.181);
        if (j % 3) box(ink, -0.394 + j * 0.055, 0.584, 0.112, 0.021, 0.034, 0.096);
      }
      for (const i of sides) box(wood, i * 0.41, 0.236, 0.195, 0.065, 0.449, 0.069);
      break;
    case 'flag':
    case 'banner':
      cyl(steel, -0.411, 0.771, 0, 0.05, 1.53, 0.05);
      for (let j = 0; j < 6; j++)
        box(
          j === 2 ? ivory : c,
          -0.328 + j * 0.134,
          1.202,
          0.042 * Math.sin(j),
          0.139,
          0.468,
          0.033,
          0,
          -0.276 * Math.cos(j),
        );
      break;
    default:
      return false;
  }
  return true;
}
function ironTone(v) {
  return v % 2 ? steel : ink;
}
