// One complete left/right cycle per body-length. Start each crossing at
// mid-stance, so the feet meet naturally when a one-cell move ends.
export function walkingPhase(p, scale = 1) {
  if (!p || p.k >= 1 || p.k <= 0) return 0;
  const cycles = Math.max(1, Math.round(2 * Math.hypot(p.dx, p.dy) / scale) / 2);
  return Math.PI * 2 * p.k * cycles;
}

// For half a cycle the supporting foot moves back at the speed of the
// root. During recovery the knee folds and the toe clears the ground.
export function legPose(phase, side) {
  if (!phase) return { thigh: 0, knee: 0 };
  const t = (phase / (2 * Math.PI) + (side === 1 ? .75 : .25)) % 1;
  const swing = t > .5;
  const u = swing ? (t - .5) * 2 : t * 2;
  const reach = (swing ? u * u * (3 - 2 * u) - .5 : .5 - u) * .46;
  const lift = swing ? Math.sin(Math.PI * u) ** 2 : 0;
  const knee = 1.04 * lift;
  return { thigh: -Math.asin(reach / .45) - knee * .53, knee };
}
