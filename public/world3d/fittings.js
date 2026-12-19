// Coordinates in footprint units. Return true for a complete assembly.
// Otherwise these fittings attach to the standard frame in models or workshop.
const iron = 0x46525a,
  zinc = 0x99a6a4,
  ink = 0x222029,
  wood = 0x805034,
  oak = 0xb48253,
  ivory = 0xedd8a3,
  rust = 0xa44930,
  red = 0xb42e24,
  gold = 0xf5b745,
  glass = 0x2b5158,
  leaf = 0x6a8639;
const half = Math.PI / 2,
  sides = [-1, 1];
export function fittings(draw, id, c) {
  const box = (...a) => draw('box', ...a),
    drum = (...a) => draw('round', ...a),
    orb = (...a) => draw('ball', ...a),
    ring = (...a) => draw('ring', ...a),
    cone = (...a) => draw('cone', ...a);
  switch (id) {
    case 'altar':
      box(rust, 0, 0.423, 0, 0.386, 0.017, 0.842);
      for (const i of sides) {
        drum(ivory, i * 0.34, 0.533, -0.24, 0.076, 0.235, 0.076);
        draw('glow', gold, i * 0.34, 0.697, -0.24, 0.059, 0.093, 0.061);
      }
      break;
    case 'counter':
      for (let j = 0; j < 7; j++) box(j % 2 ? wood : oak, (j - 3) * 0.125, 0.19, 0.368, 0.12, 0.333, 0.053);
      break;
    case 'antenna':
      for (let j = 0; j < 5; j++) box(zinc, 0, 1.121 + j * 0.123, 0, 0.73 - j * 0.121, 0.026, 0.032);
      box(iron, 0, 1.416, 0, 0.044, 0.639, 0.044);
      draw('glow', red, 0, 1.75, 0, 0.063, 0.071, 0.061);
      break;
    case 'memorial':
      for (let j = 0; j < 3; j++)
        box(zinc, 0, 0.066 + 0.119 * j, 0, 0.93 - 0.17 * j, 0.125, 0.73 - 0.121 * j);
      box(iron, 0, 0.593, 0, 0.561, 0.489, 0.16);
      box(gold, 0, 0.591, 0.093, 0.433, 0.313, 0.03);
      break;
    case 'scarecrow':
      orb(ivory, 0, 1.242, 0, 0.346, 0.321, 0.291);
      drum(oak, 0, 1.369, 0, 0.529, 0.042, 0.489);
      cone(c, 0, 0.879, 0, 0.554, 0.508, 0.254);
      for (const i of sides) {
        orb(ink, i * 0.072, 1.251, 0.125, 0.043, 0.044, 0.042);
        box(c, i * 0.276, 0.986, 0, 0.227, 0.162, 0.148);
      }
      break;
    case 'scope':
      drum(iron, 0, 1.301, 0, 0.224, 0.828, 0.216, 1.33);
      drum(glass, 0, 1.406, 0.415, 0.264, 0.063, 0.268, 1.33);
      for (const i of sides) box(zinc, i * 0.163, 0.368, 0, 0.047, 0.804, 0.048, 0, 0, i * 0.456);
      break;
    case 'totem':
      for (let j = 0; j < 3; j++) {
        orb(j % 2 ? rust : oak, 0, 0.289 + j * 0.403, 0, 0.422, 0.487, 0.356);
        for (const i of sides) orb(ivory, i * 0.087, 0.322 + j * 0.403, 0.144, 0.069, 0.076, 0.06);
      }
      break;
    case 'arcade':
      box(ink, 0, 0.777, 0.419, 0.826, 0.091, 0.245);
      drum(zinc, -0.211, 0.859, 0.461, 0.031, 0.13, 0.033);
      orb(red, -0.211, 0.938, 0.46, 0.085, 0.084, 0.085);
      for (const i of sides) drum(i > 0 ? red : gold, 0.197 + i * 0.058, 0.834, 0.464, 0.078, 0.024, 0.077);
      break;
    case 'jukebox':
      orb(wood, 0, 1.292, 0, 0.859, 0.581, 0.585);
      ring(gold, 0, 1.16, 0.357, 0.661, 0.794, 0.293);
      for (const i of sides) box(gold, i * 0.347, 0.556, 0.35, 0.056, 0.938, 0.041);
      break;
    case 'phonebooth':
      box(red, 0, 1.438, 0, 0.934, 0.174, 0.724);
      for (const i of sides)
        for (let j = 0; j < 3; j++) box(glass, i * 0.419, 0.521 + j * 0.313, 0, 0.035, 0.275, 0.489);
      box(ink, 0.233, 0.831, 0.388, 0.058, 0.359, 0.064);
      for (const i of sides) box(ink, 0.233, 0.831 + i * 0.167, 0.426, 0.106, 0.084, 0.132);
      break;
    case 'vending':
      for (let j = 0; j < 5; j++)
        drum(j % 2 ? red : gold, (j - 2) * 0.103, 0.989, 0.389, 0.072, 0.191, 0.071);
      box(ink, 0, 0.194, 0.364, 0.497, 0.108, 0.073);
      break;
    case 'arkbig':
      box(iron, 0.236, 1.02, -0.176, 0.131, 0.543, 0.164);
      box(zinc, 0.236, 1.317, -0.176, 0.196, 0.054, 0.209);
      break;
    case 'coop':
      for (let j = -4; j <= 4; j++) box(zinc, j * 0.049, 0.326, 0.388, 0.017, 0.651, 0.019);
      for (let j = 0; j < 4; j++) box(oak, 0, 0.051 + j * 0.045, 0.483 - j * 0.051, 0.369, 0.052, 0.073);
      break;
    case 'fieldtent':
      for (const i of sides) {
        box(ivory, i * 0.441, 0.43, 0, 0.041, 0.452, 0.451);
        for (const n of [0, 1]) box(red, i * 0.468, 0.43, 0, 0.026, n ? 0.109 : 0.351, n ? 0.35 : 0.105);
      }
      break;
    case 'hut':
      for (let j = -2; j <= 2; j++) box(oak, j * 0.191, 0.956, 0, 0.179, 0.053, 0.574, 0, 0, j * 0.034);
      break;
    case 'shack':
      for (const i of sides) {
        box(glass, i * 0.449, 0.454, 0.012, 0.04, 0.327, 0.39);
        box(zinc, i * 0.481, 0.448, 0, 0.032, 0.073, 0.484, 0.39);
      }
      break;
    case 'bar':
      for (const i of sides) drum(oak, i * 0.229, 0.224, 0.481, 0.173, 0.447, 0.174);
      break;
    case 'stall':
      for (let j = -2; j <= 2; j++) orb(j % 2 ? red : gold, j * 0.154, 0.519, 0.344, 0.132, 0.135, 0.124);
      break;
    case 'arkspot':
      ring(gold, 0, 1.218, 0, 0.39, 0.39, 0.254);
      break;
    case 'billboard':
      for (const i of sides) {
        box(iron, i * 0.37, 0.481, -0.086, 0.081, 0.955, 0.075);
        box(zinc, i * 0.37, 1.049, 0.122, 0.196, 0.054, 0.259);
      }
      break;
    case 'board':
      for (let j = -1; j <= 1; j++) box(ivory, j * 0.25, 0.81, 0.079, 0.206, 0.271, 0.022, 0, 0, j * 0.087);
      break;
    case 'days':
      for (let j = -3; j <= 3; j++) box(red, j * 0.076, 0.796, 0.081, 0.025, 0.291, 0.022, 0, 0, 0.128);
      break;
    case 'photo':
      box(wood, 0, 0.8, 0.056, 0.56, 0.452, 0.033);
      box(ivory, 0, 0.8, 0.08, 0.51, 0.404, 0.021);
      orb(iron, 0, 0.824, 0.103, 0.21, 0.23, 0.041);
      break;
    case 'plaque':
      for (const i of sides)
        for (const j of sides) orb(gold, i * 0.41, 0.802 + j * 0.183, 0.051, 0.056, 0.056, 0.041);
      break;
    case 'poster':
      box(ivory, 0, 0.806, 0.071, 0.437, 0.636, 0.02);
      orb(red, 0, 0.881, 0.091, 0.295, 0.308, 0.038);
      break;
    case 'mailbox':
      box(wood, 0, 0.353, 0, 0.089, 0.709, 0.096);
      box(c, 0, 0.851, 0, 0.533, 0.32, 0.753);
      drum(c, 0, 1.001, 0, 0.53, 0.754, 0.524, half);
      box(ink, 0, 1.012, 0.386, 0.382, 0.058, 0.032);
      box(red, 0.291, 1.149, 0, 0.043, 0.474, 0.048);
      box(red, 0.292, 1.354, 0.08, 0.048, 0.12, 0.177);
      return true;
    case 'banner':
      drum(zinc, 0.411, 0.771, 0, 0.05, 1.53, 0.05);
      box(wood, 0, 1.481, 0, 0.886, 0.042, 0.046);
      break;
    case 'bucket':
      ring(zinc, 0, 0.773, 0, 0.739, 0.824, 0.143);
      drum(0x356374, 0, 0.803, 0, 0.554, 0.014, 0.556);
      break;
    case 'hydrant':
      drum(red, 0, 0.511, 0, 0.224, 0.963, 0.223, 0, 0, half);
      orb(red, 0, 0.785, 0, 0.714, 0.249, 0.711);
      drum(iron, 0, 0.938, 0, 0.131, 0.089, 0.131);
      break;
    case 'kiln':
      orb(rust, 0, 0.787, 0, 0.721, 0.507, 0.734);
      box(ink, 0, 0.34, 0.338, 0.427, 0.399, 0.088);
      draw('glow', gold, 0, 0.279, 0.39, 0.336, 0.218, 0.019);
      break;
    case 'stump':
      for (let j = 0; j < 6; j++) {
        const a = j * 1.047;
        cone(wood, 0.326 * Math.sin(a), 0.16, 0.326 * Math.cos(a), 0.173, 0.482, 0.149, -0.613, a);
      }
      for (let j = 1; j <= 3; j++) ring(wood, 0, 0.814, 0, j * 0.134, j * 0.134, 0.049, half);
      break;
    case 'tank':
      orb(iron, 0, 0.796, 0, 0.693, 0.276, 0.692);
      drum(zinc, 0, 0.988, 0, 0.218, 0.133, 0.216);
      ring(red, 0, 1.082, 0, 0.297, 0.297, 0.13, half);
      break;
    case 'bath':
      for (const i of sides) box(ivory, i * 0.376, 0.374, 0, 0.122, 0.366, 0.837);
      break;
    case 'toilet':
      box(ivory, 0, 0.747, -0.31, 0.731, 0.637, 0.185);
      ring(ivory, 0, 0.577, 0.073, 0.789, 0.599, 0.199, half);
      break;
    case 'catcher':
      for (const i of sides) box(zinc, i * 0.219, 0.876, 0, 0.591, 0.064, 0.874, 0, 0, i * 0.633);
      break;
    case 'battery':
      for (const i of sides) drum(i > 0 ? red : ink, i * 0.271, 0.768, 0, 0.126, 0.159, 0.124);
      break;
    case 'conveyor':
      for (let j = -3; j <= 3; j++) drum(iron, j * 0.139, 0.769, 0, 0.119, 0.659, 0.119, half);
      break;
    case 'press':
      for (const i of sides) box(iron, i * 0.354, 1, 0, 0.074, 0.681, 0.391);
      box(zinc, 0, 1.369, 0, 0.849, 0.126, 0.494);
      drum(iron, 0, 1.21, 0, 0.208, 0.303, 0.205);
      box(rust, 0, 1.061, 0, 0.544, 0.088, 0.418);
      break;
    case 'relay':
      for (let j = -1; j <= 1; j++) {
        drum(zinc, j * 0.24, 0.896, 0, 0.057, 0.414, 0.057);
        for (let n = 0; n < 3; n++) drum(ivory, j * 0.24, 0.809 + n * 0.089, 0, 0.139, 0.043, 0.144);
      }
      break;
    case 'stove':
      for (const i of sides)
        for (const j of sides) ring(ink, i * 0.226, 0.738, j * 0.16, 0.25, 0.25, 0.148, half);
      break;
    case 'bedroll':
      orb(c, 0, 0.102, 0, 0.697, 0.19, 0.961);
      drum(ivory, 0, 0.212, -0.323, 0.206, 0.689, 0.208, 0, 0, half);
      return true;
    case 'bell':
      cone(gold, 0, 0.298, 0, 0.761, 0.53, 0.77);
      orb(iron, 0, 0.061, 0, 0.151, 0.117, 0.154);
      ring(wood, 0, 0.588, 0, 0.207, 0.203, 0.151);
      return true;
    case 'bowl':
      orb(wood, 0, 0.141, 0, 0.687, 0.341, 0.686);
      drum(ivory, 0, 0.282, 0, 0.512, 0.041, 0.517);
      return true;
    case 'cup':
      ring(c, 0.232, 0.173, 0, 0.195, 0.213, 0.184);
      drum(wood, 0, 0.295, 0, 0.364, 0.016, 0.364);
      break;
    case 'plate':
      drum(ivory, 0, 0.034, 0, 0.812, 0.062, 0.819);
      ring(zinc, 0, 0.074, 0, 0.836, 0.839, 0.161, half);
      return true;
    case 'pan':
      drum(ink, -0.113, 0.069, 0, 0.627, 0.117, 0.627);
      box(wood, 0.309, 0.134, 0, 0.386, 0.061, 0.092, 0, 0, 0.23);
      return true;
    case 'bellpost':
      cone(gold, 0.292, 0.811, 0, 0.321, 0.35, 0.328);
      orb(ink, 0.292, 0.621, 0, 0.089, 0.086, 0.093);
      break;
    case 'bench':
      for (const i of sides) box(wood, i * 0.408, 0.54, 0, 0.096, 0.237, 0.685);
      break;
    case 'throne':
      box(red, 0, 0.928, -0.336, 0.579, 0.957, 0.178);
      for (let i = -2; i <= 2; i++)
        cone(gold, i * 0.16, 1.391 - Math.abs(i) * 0.08, -0.348, 0.127, 0.322, 0.127);
      break;
    case 'ferry':
      for (const i of sides) box(c, i * 0.234, 0.419, 0, 0.041, 0.509, 0.043);
      box(c, 0, 0.68, 0, 0.583, 0.071, 0.728);
      break;
    case 'candle':
    case 'candles':
      for (let j = 0; j < (id === 'candle' ? 1 : 3); j++) {
        const x = 0.178 * Math.sin(j * 2.094),
          z = 0.147 * Math.cos(j * 2.094),
          h = 0.341 + j * 0.099;
        drum(ivory, x, h / 2, z, 0.138, h, 0.137);
        draw('glow', gold, x, h + 0.078, z, 0.052, 0.147, 0.05);
      }
      return true;
    case 'kettle':
      ring(iron, 0, 0.406, 0, 0.528, 0.501, 0.198);
      drum(zinc, 0.223, 0.284, 0, 0.088, 0.31, 0.087, 0, 0, -0.863);
      break;
    case 'fridge':
      box(ivory, 0, 1.109, 0.371, 0.762, 0.328, 0.068);
      box(ink, 0.244, 1.115, 0.427, 0.029, 0.191, 0.042);
      break;
    case 'locker':
      for (let i = 0; i < 4; i++) box(ink, 0, 1.172 - i * 0.06, 0.378, 0.428, 0.03, 0.021);
      break;
    case 'capsule':
      orb(glass, 0, 0.353, 0, 0.491, 0.749, 0.477);
      for (const y of [0.068, 0.658]) drum(zinc, 0, y, 0, 0.534, 0.097, 0.528);
      return true;
    case 'cart':
    case 'trolley':
      for (const i of sides) {
        ring(iron, i * 0.337, 0.209, 0, 0.41, 0.41, 0.409, 0, half);
        box(wood, i * 0.284, 0.406, 0, 0.063, 0.304, 0.712);
        box(iron, i * 0.238, 0.42, -0.34, 0.038, 0.721, 0.038, 0.328);
      }
      box(oak, 0, 0.252, 0, 0.567, 0.062, 0.738);
      if (id === 'trolley') box(zinc, 0, 0.748, -0.224, 0.607, 0.069, 0.082);
      else for (const i of sides) box(oak, i * 0.223, 0.221, 0.329, 0.046, 0.039, 0.398);
      return true;
    case 'truck':
      box(c, 0, 0.493, -0.176, 0.612, 0.434, 0.571);
      for (let i = -2; i <= 2; i++) box(iron, 0.112 * i, 0.498, -0.464, 0.018, 0.411, 0.02);
      break;
    case 'chain':
      for (let j = -2; j <= 2; j++)
        ring(iron, 0.069 * j, 0.087, 0.367, 0.141, 0.129, 0.124, j % 2 ? 0 : half);
      break;
    case 'wire':
      for (let j = -1; j <= 1; j++) box(zinc, 0.183 * j, 0.103, 0.316, 0.019, 0.193, 0.02, 0, 0, 0.7);
      break;
    case 'console':
      for (const i of sides) drum(red, i * 0.262, 0.972, 0, 0.085, 0.113, 0.083);
      break;
    case 'containers':
      for (let j = -3; j <= 3; j++) box(iron, 0.121 * j, 0.356, 0.453, 0.031, 0.688, 0.061);
      break;
    case 'crack':
      for (let j = -3; j <= 3; j++)
        box(ink, j * 0.119, 0.014, 0.048 * Math.sin(j * 2), 0.198, 0.022, 0.042, 0, 0.673 * Math.cos(j * 2));
      return true;
    case 'tape':
      for (let j = -2; j <= 2; j++) box(gold, j * 0.17, 0.026, 0, 0.091, 0.045, 0.243, 0, 0.473);
      return true;
    case 'crossing':
      drum(iron, 0, 0.396, 0, 0.214, 0.995, 0.217, half);
      break;
    case 'feed':
      drum(zinc, 0, 0.342, 0, 0.214, 0.548, 0.214);
      break;
    case 'intake':
      drum(ink, 0, 0.311, 0.176, 0.365, 0.432, 0.364, half);
      for (let i = -2; i <= 2; i++) box(zinc, i * 0.061, 0.314, 0.402, 0.026, 0.267, 0.029);
      break;
    case 'manifold':
      for (let j = -1; j <= 1; j++) drum(zinc, j * 0.259, 0.224, 0.153, 0.151, 0.528, 0.151, half);
      break;
    case 'glass':
      for (let j = 0; j < 6; j++)
        draw(
          'stone',
          j % 2 ? glass : zinc,
          0.307 * Math.cos(j),
          0.031,
          0.312 * Math.sin(j),
          0.198,
          0.046,
          0.265,
          0,
          j,
        );
      return true;
    case 'hay':
      box(gold, 0, 0.227, 0, 0.871, 0.45, 0.588);
      for (const i of sides) box(wood, i * 0.244, 0.229, 0, 0.046, 0.466, 0.604);
      return true;
    case 'hulk':
      box(rust, 0, 0.418, 0, 0.728, 0.44, 0.471, 0, 0, 0.223);
      ring(iron, 0.231, 0.431, 0.28, 0.451, 0.439, 0.392);
      break;
    case 'junk':
      ring(iron, 0, 0.369, 0, 0.48, 0.487, 0.512, 0.339);
      break;
    case 'rubble':
      for (let j = 0; j < 4; j++)
        box(rust, 0.29 * Math.cos(j), 0.238, 0.197 * Math.sin(j), 0.331, 0.148, 0.156, 0, j, 0.389);
      break;
    case 'sack':
      orb(oak, 0, 0.282, 0, 0.64, 0.59, 0.63);
      cone(wood, 0, 0.576, 0, 0.189, 0.189, 0.187, 3.141);
      drum(ink, 0, 0.519, 0, 0.171, 0.035, 0.172);
      return true;
    case 'scrap':
      for (const i of sides) box(iron, i * 0.176, 0.283, 0, 0.351, 0.061, 0.693, 0.194, 0.527, -i * 0.38);
      break;
    case 'stack':
      for (let j = 0; j < 5; j++)
        box(j % 2 ? wood : oak, 0, 0.062 + j * 0.102, 0, 0.797, 0.096, 0.538, 0, 0.08 * Math.sin(j));
      return true;
    case 'stone':
      draw('stone', zinc, 0, 0.211, 0, 0.888, 0.541, 0.754, 0.11, 0.456, 0.289);
      return true;
    case 'woodpile':
      for (let j = 0; j < 3; j++)
        for (let n = 0; n < 3 - j; n++)
          drum(wood, (n - 1 + j * 0.5) * 0.216, 0.127 + j * 0.186, 0, 0.219, 0.879, 0.219, half);
      return true;
    case 'generator':
      box(ink, 0, 0.864, 0, 0.394, 0.257, 0.295);
      ring(zinc, 0, 0.855, 0.166, 0.231, 0.231, 0.167);
      break;
    case 'fern':
      for (let j = -2; j <= 2; j++) orb(leaf, j * 0.097, 0.273, 0, 0.133, 0.485, 0.072, 0.37, j, -j * 0.404);
      break;
    case 'reeds':
      for (let j = -1; j <= 1; j++) {
        drum(leaf, j * 0.202, 0.366, 0, 0.032, 0.729, 0.031);
        drum(wood, j * 0.202, 0.726, 0, 0.079, 0.24, 0.082);
      }
      break;
    case 'roots':
      for (let j = 0; j < 7; j++)
        cone(wood, 0.211 * Math.sin(j), 0.112, 0.207 * Math.cos(j), 0.182, 0.534, 0.166, 2.01, j);
      return true;
    case 'vine':
      for (let j = 0; j < 8; j++)
        orb(leaf, 0.113 * Math.cos(j), 0.081 + j * 0.091, 0.137 * Math.sin(j), 0.242, 0.156, 0.186, 0.23, j);
      return true;
    case 'firebarrel':
      drum(iron, 0, 0.239, 0, 0.712, 0.473, 0.71);
      ring(rust, 0, 0.472, 0, 0.807, 0.807, 0.141, half);
      break;
    case 'firepit':
      for (let j = 0; j < 9; j++)
        orb(iron, 0.36 * Math.sin(j * 0.698), 0.123, 0.36 * Math.cos(j * 0.698), 0.248, 0.232, 0.236);
      break;
    case 'flower':
      for (let j = 0; j < 6; j++)
        orb(ivory, 0.113 * Math.sin(j), 0.437, 0.113 * Math.cos(j), 0.122, 0.069, 0.131);
      break;
    case 'gnome':
      cone(red, 0, 1.245, 0, 0.403, 0.417, 0.412);
      orb(ivory, 0, 0.862, 0.135, 0.238, 0.321, 0.126);
      break;
    case 'statue':
      drum(zinc, 0, 0.057, 0, 0.814, 0.112, 0.813);
      break;
    case 'teddy':
      orb(wood, 0, 0.284, 0, 0.449, 0.491, 0.42);
      orb(oak, 0, 0.593, 0, 0.526, 0.453, 0.478);
      for (const i of sides) {
        orb(wood, i * 0.185, 0.761, 0, 0.178, 0.187, 0.134);
        orb(ink, i * 0.092, 0.633, 0.218, 0.046, 0.05, 0.043);
        orb(oak, i * 0.19, 0.112, 0.141, 0.208, 0.201, 0.276);
        orb(wood, i * 0.229, 0.369, 0, 0.143, 0.283, 0.162, 0, 0, i * 0.438);
      }
      orb(ink, 0, 0.554, 0.241, 0.077, 0.061, 0.054);
      return true;
    case 'oil':
      drum(ink, 0.349, 0.021, 0.291, 0.267, 0.032, 0.22);
      break;
    case 'rotpool':
      for (let j = 0; j < 4; j++)
        orb(0xb6cf43, 0.257 * Math.cos(j), 0.047, 0.212 * Math.sin(j), 0.109, 0.097, 0.102);
      break;
    case 'scaffold':
      for (let j = 0; j < 9; j++) box(zinc, 0.176, 0.126 + j * 0.156, 0.379, 0.319, 0.043, 0.045);
      break;
  }
  return false;
}
