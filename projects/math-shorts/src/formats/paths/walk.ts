// "Left or right": M walkers, each takes STEPS steps down, choosing left or right at random every step.
export const DUR = 20, START = 1, SLOW_END = 5, GROW_END = 15, CURVE_AT = 16.3, FPS = 60;
export const M = 400, STEPS = 64, DESC = 1.1; // seconds to walk down
export const X0 = 540, Y0 = 560, DX = 9, DY = 11.5, BAR_TOP = Y0 + STEPS * DY + 16, BAR_W = 14, BAR_UNIT = 4.2;
let s = 777;
const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** X[i*(STEPS+1)+k] = position (in steps, -k..k) of walker i after k steps */
export const X = new Int8Array(M * (STEPS + 1));
for (let i = 0; i < M; i++) for (let k = 1; k <= STEPS; k++) X[i * (STEPS + 1) + k] = X[i * (STEPS + 1) + k - 1] + (rnd() < 0.5 ? -1 : 1);
export const endOf = (i: number) => X[i * (STEPS + 1) + STEPS];
const SLOW_N = 6;
/** start time of walker i: the first six one by one, then faster and faster */
export const startTime = (i: number) => (i < SLOW_N ? START + (i * (SLOW_END - START)) / SLOW_N : SLOW_END + (GROW_END - SLOW_END) * ((i - SLOW_N) / (M - SLOW_N)) ** 0.55);
export const landTime = (i: number) => startTime(i) + DESC;
/** exact binomial probability of ending at position x (x has the parity of STEPS) */
export const binom = (x: number) => {
  const k = (STEPS + x) / 2; if (!Number.isInteger(k) || k < 0 || k > STEPS) return 0;
  let lg = 0; for (let j = 1; j <= STEPS; j++) lg += Math.log(j);
  for (let j = 1; j <= k; j++) lg -= Math.log(j);
  for (let j = 1; j <= STEPS - k; j++) lg -= Math.log(j);
  return Math.exp(lg - STEPS * Math.log(2));
};
