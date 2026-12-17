/** Pendulum wave: 15 real pendulums (full sin θ, RK4). Pendulum i is cut so it swings 16+i times in GAMMA seconds,
 *  so after GAMMA seconds they are all back in line. Lengths include the finite-amplitude correction. */
export const NP = 15, GAMMA = 16, N0 = 16, REL = 1.5, A = 0.02, G = 9.81, FPS = 60, DUR = 20;
// all bobs are pushed back the same distance A by one board, so each has its own release angle
const corr = (th: number) => 1 + (th * th) / 16 + (11 * th ** 4) / 3072;
export const LEN: number[] = [], TH0: number[] = [];
for (let i = 0; i < NP; i++) { const T = GAMMA / (N0 + i); let L = G * (T / (2 * Math.PI)) ** 2; for (let it = 0; it < 30; it++) { const th = Math.asin(A / L); L = G * (T / corr(th) / (2 * Math.PI)) ** 2; } LEN.push(L); TH0.push(Math.asin(A / L)); }
/** theta[frame][i] */
export const THETA: number[][] = (() => {
  const F = DUR * FPS, out: number[][] = [], th = TH0.slice(), om = Array(NP).fill(0), SUB = 20, dt = 1 / (FPS * SUB);
  for (let f = 0; f < F; f++) {
    out.push(th.slice());
    if (f / FPS < REL) continue;
    for (let s = 0; s < SUB; s++) for (let i = 0; i < NP; i++) {
      const w = G / LEN[i], a = (x: number) => -w * Math.sin(x);
      const k1t = om[i], k1o = a(th[i]), k2t = om[i] + (dt / 2) * k1o, k2o = a(th[i] + (dt / 2) * k1t);
      const k3t = om[i] + (dt / 2) * k2o, k3o = a(th[i] + (dt / 2) * k2t), k4t = om[i] + dt * k3o, k4o = a(th[i] + dt * k3t);
      th[i] += (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t); om[i] += (dt / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
    }
  }
  return out;
})();
