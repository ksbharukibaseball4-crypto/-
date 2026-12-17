// Pendulum wave: N pendulums; pendulum n makes (K + n) swings in CYCLE seconds, so they drift apart
// into travelling waves, split into groups, and all line up again after CYCLE seconds.
export const N = 15, K = 18, CYCLE = 40, START = 1.0, DUR = 43;
export const period = (n: number) => CYCLE / (K + n);
/** Horizontal displacement in [-1, 1] (released from the right at START). */
export const disp = (n: number, t: number) => Math.cos((2 * Math.PI * Math.max(0, t - START)) / period(n));
export const ROW_Y0 = 560, ROW_DY = 48, CX = 540, AMP = 320;
export const rowY = (n: number) => ROW_Y0 + n * ROW_DY;
export const bobX = (n: number, t: number) => CX + AMP * disp(n, t);
// colours flow gold -> silver -> moon blue down the rows
const STOPS: [number, number, number][] = [[232, 199, 122], [233, 230, 223], [156, 200, 232]];
export const rowColor = (n: number) => {
  const u = (n / (N - 1)) * 2, i = Math.min(1, Math.floor(u)), f = u - i;
  const c = STOPS[i].map((v, k) => Math.round(v + (STOPS[i + 1][k] - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
