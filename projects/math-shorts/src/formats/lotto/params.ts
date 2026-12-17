/** 20,000,000 tickets = one unit of the Year-End Jumbo; it holds exactly one first prize. */
export const COLS = 4000, ROWS = 5000;
export const BOX = { x: 180, y: 440, w: 720 }; // final framing: whole field 720 x 900 px
export const S_END = BOX.w / COLS, S0 = 120;
export const GI = 2200, GJ = 2650; // the winning ticket's cell
export const Z0 = 2, Z1 = 16, PING = 17.8;
const ss = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
/** cell spacing in px at time t (log-scale zoom out, held at the gold ticket's final screen position) */
export const spacing = (t: number) => Math.exp(Math.log(S0) + (Math.log(S_END) - Math.log(S0)) * ss((t - Z0) / (Z1 - Z0)));
export const hash = (i: number, j: number, k: number) => {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
export const cellPos = (i: number, j: number): [number, number] => [i + 0.5 + (hash(i, j, 1) - 0.5) * 0.7, j + 0.5 + (hash(i, j, 2) - 0.5) * 0.7];
const [gx, gy] = cellPos(GI, GJ);
export const GOLD_FIELD = [gx, gy];
/** fixed screen point of the gold ticket (= where it sits in the final framing) */
export const P = [BOX.x + gx * S_END, BOX.y + gy * S_END];
/** number of tickets inside the screen at spacing s */
export const visible = (s: number) => {
  const c = (a: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, a));
  const x0 = c(gx - P[0] / s, 0, COLS), x1 = c(gx + (1080 - P[0]) / s, 0, COLS);
  const y0 = c(gy - P[1] / s, 0, ROWS), y1 = c(gy + (1920 - P[1]) / s, 0, ROWS);
  return (x1 - x0) * (y1 - y0);
};
