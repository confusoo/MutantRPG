// The destination floor is already authoritative when the snapshot arrives.
// Ascending emerges through its opening. Descending starts above its ladder.
export function stairPose(motion, token, now) {
  if (!motion || motion.id !== token.id || motion.x !== token.x || motion.y !== token.y) return null;
  const p = Math.max(0, (now - motion.start) / 1050);
  if (p >= 1) return null;
  const remaining = 1 - p*p*(3 - 2*p);
  const phase = p * 6 * Math.PI * (motion.up ? 1 : -1);
  const grip = Math.min(1, (1-p)*5);
  return {
    phase, grip,
    lift: (motion.up ? -.91 : 1.14) * remaining + .035 * Math.abs(Math.sin(phase)) * grip,
  };
}
