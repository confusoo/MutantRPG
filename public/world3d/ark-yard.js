import { iron, zinc, soot, rust, oak, timber, teal, linen, brass, glass, seed } from './models.js';

const sides = [-1, 1];
const half = Math.PI / 2;

// X follows the road. Keep the end panels inset to leave room for bumpers.
export function yardVehicle(draw, bus, v) {
  const box = (...args) => draw('box', ...args);
  const paint = bus ? [0xc98d36, teal][v % 2] : [teal, rust, 0x798263, 0xafa78c, 0x824134][v % 5];
  draw('shade', soot, 0, 0.002, 0, 0.99, 1, 0.99);
  box(soot, 0, 0.22, 0, 0.92, 0.16, 0.78);
  box(paint, 0, 0.367, 0, 0.944, 0.244, 0.858);
  box(iron, 0, 0.48, 0, 0.95, 0.036, 0.87);
  for (const s of sides) {
    // Hub rings, mismatched doors and rocker panels.
    for (const i of sides) {
      const x = i * (bus ? 0.317 : 0.304);
      draw('round', soot, x, 0.176, s * 0.394, 0.127, 0.158, 0.356, half);
      draw('round', i === 1 ? zinc : rust, x, 0.176, s * 0.478, 0.079, 0.014, 0.219, half);
      draw('round', iron, x, 0.176, s * 0.49, 0.04, 0.011, 0.11, half);
    }
    box(linen, 0, 0.424, s * 0.433, 0.928, 0.029, 0.012);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.178;
      box(i === v % 5 ? rust : paint, x, 0.354, s * 0.435, 0.174, 0.098, 0.012);
      if (i === 1 || i === 2) box(zinc, x + 0.059, 0.384, s * 0.45, 0.036, 0.017, 0.018);
    }
    box(iron, s * 0.477, 0.244, 0, 0.031, 0.083, 0.941);
    for (const z of [-0.314, 0.314])
      draw('round', s === 1 ? linen : 0x9e3523, s * 0.477, 0.37, z, 0.045, 0.02, 0.119, 0, 0, half);
    for (let j = 0; j < 4; j++) box(soot, s * 0.474, 0.31 + j * 0.034, 0, 0.016, 0.018, 0.382);
    box(linen, s * 0.495, 0.224, 0, 0.008, 0.058, 0.247);
  }
  if (bus) {
    box(soot, 0, 0.666, 0, 0.903, 0.39, 0.752);
    for (const s of sides) {
      for (let j = 0; j < 8; j++) {
        const x = (j - 3.5) * 0.114;
        box(j === v + 2 ? timber : glass, x, 0.677, s * 0.401, 0.106, 0.315, 0.026);
        box(linen, x - 0.054, 0.674, s * 0.412, 0.01, 0.377, 0.03);
        box(iron, x, 0.742, s * 0.422, 0.11, 0.015, 0.022);
      }
      box(glass, s * 0.458, 0.667, 0, 0.021, 0.34, 0.806);
      box(zinc, s * 0.473, 0.671, 0, 0.015, 0.341, 0.025);
      for (const z of [-0.39, 0.39]) box(linen, s * 0.46, 0.68, z, 0.022, 0.365, 0.044);
      for (let j = 0; j < 2; j++)
        box(oak, -0.184, 0.59 + j * 0.115, s * 0.445, 0.277, 0.053, 0.027, 0, 0, j ? 0.158 : -0.124);
      box(paint, 0, 0.837, s * 0.392, 0.94, 0.068, 0.107, s * 0.48);
      box(iron, 0, 0.897, s * 0.287, 0.896, 0.025, 0.024);
    }
    box(0xc0ad87, 0, 0.87, 0, 0.938, 0.075, 0.763);
    for (let j = -4; j <= 4; j++) box(j === -2 ? rust : zinc, j * 0.103, 0.914, 0, 0.012, 0.018, 0.75);
    box(iron, 0.24, 0.937, 0, 0.179, 0.043, 0.423);
    for (let j = -3; j <= 3; j++) box(soot, 0.24 + j * 0.021, 0.961, 0, 0.012, 0.013, 0.341);
    // Luggage rack with a spare and a strapped canvas bundle.
    for (const z of [-0.26, 0.26]) box(timber, -0.23, 0.936, z, 0.376, 0.034, 0.042);
    draw('ring', soot, -0.31, 0.963, 0, 0.127, 0.358, 0.22, half);
    box(0x68724c, -0.151, 0.979, 0, 0.124, 0.092, 0.466);
    for (const z of [-0.16, 0.16]) box(soot, -0.151, 0.981, z, 0.128, 0.097, 0.022);
  } else {
    // Raked windscreen and long sloping tail of a salvaged hatchback.
    box(glass, -0.085, 0.658, 0, 0.388, 0.332, 0.74);
    for (const s of sides) {
      box(glass, -0.085 + s * 0.238, 0.658, 0, 0.024, 0.369, 0.72, 0, 0, s * 0.305);
      for (const z of [-0.374, 0.374])
        box(paint, -0.085 + s * 0.237, 0.66, z, 0.024, 0.392, 0.032, 0, 0, s * 0.305);
      box(iron, -0.098, 0.657, s * 0.378, 0.021, 0.371, 0.038);
      box(paint, -0.086, 0.837, s * 0.354, 0.405, 0.052, 0.065, s * 0.35);
      box(iron, 0.12, 0.566, s * 0.421, 0.048, 0.083, 0.096);
    }
    box(paint, -0.085, 0.855, 0, 0.408, 0.061, 0.699);
    box(v % 2 ? rust : paint, 0.325, 0.474, 0, 0.283, 0.04, 0.791, 0, 0, -0.077);
    for (let j = 0; j < 4; j++) box(soot, 0.216 + j * 0.018, 0.541, -0.171, 0.011, 0.015, 0.271);
    box(rust, -0.19, 0.891, -0.163, 0.169, 0.014, 0.218, 0, 0.137);
  }
  for (let j = 0; j < 5; j++) {
    const x = seed(v, j, 61) * 0.76 - 0.38;
    draw('foliage', j % 2 ? 0x69763a : 0x48532b, x, 0.14, -0.38, 0.133, 0.38, 0.28, 0, 0, 0.25);
  }
}
