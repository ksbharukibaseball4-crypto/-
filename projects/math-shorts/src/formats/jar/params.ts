// Shared with scripts/jarSim.ts (video timing) and the sound script.
export const DUR = 36, START = 1, STOP = 31, FPS = 60;
export const OMEGA = 1.6, GAMMA = 3, A = GAMMA / (OMEGA * OMEGA), KV = 820 / (STOP - START), RAMP = 0.1;
/** jar displacement (in grain diameters, up = +) at video time t */
export const shake = (t: number) => {
  if (t < START) return 0;
  const amp = Math.max(0, Math.min(1, (STOP - t) / RAMP));
  return amp * A * Math.sin(OMEGA * (t - START) * KV);
};
