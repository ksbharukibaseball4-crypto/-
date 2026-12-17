// Timing for the DLA "frost" short (data: public/data/dla.bin from scripts/dlaSim.ts, 20000 particles).
export const DUR = 20, START = 1, SLOW_END = 4, GROW_END = 16, FPS = 60, N = 20000, SLOW_N = 40, WALK = 0.5;
/** particles stuck by time t: the first 40 one by one, then faster and faster */
export const stuckAt = (t: number) => {
  if (t <= START) return 1;
  if (t <= SLOW_END) return 1 + SLOW_N * ((t - START) / (SLOW_END - START)) ** 1.5;
  return Math.min(N, 1 + SLOW_N + (N - 1 - SLOW_N) * ((t - SLOW_END) / (GROW_END - SLOW_END)) ** 1.9);
};
/** time particle i sticks (inverse of stuckAt) */
export const stickTime = (i: number) => {
  if (i <= 1 + SLOW_N) return START + (SLOW_END - START) * ((i - 1) / SLOW_N) ** (1 / 1.5);
  return SLOW_END + (GROW_END - SLOW_END) * ((i - 1 - SLOW_N) / (N - 1 - SLOW_N)) ** (1 / 1.9);
};
/** only some walkers are drawn: at most ~7 on screen at once */
export const walkerStride = (t: number) => {
  const dn = stuckAt(t) - stuckAt(t - WALK);
  return Math.max(1, Math.ceil(dn / 7));
};
