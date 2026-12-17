// Galton board: N balls each bounce left/right at random on ROWS rows of pegs (seeded), and pile up into a bell curve.
import { mulberry32 } from '../../lib/rng';
export const N = 1000, ROWS = 12, BINS = ROWS + 1, SEED = 2026;
export const DX = 56, DY = 48, CX = 540, TOP = 560, BIN_TOP = TOP + (ROWS - 0.3) * DY, FLOOR = 1470;
export const BALL_R = 3.6, PER_ROW = 6;                // balls stacked 6 across in each bin
export const ROW_T = 0.075, START = 1.0, RELEASE_SPAN = 22, DUR = 31;
export const CURVE_AT = 25;
export type Ball = { rel: number; steps: number[]; bin: number; slot: number };
export const BALLS: Ball[] = (() => {
  const rnd = mulberry32(SEED), count = new Array(BINS).fill(0), out: Ball[] = [];
  for (let i = 0; i < N; i++) {
    const steps: number[] = []; let b = 0;
    for (let r = 0; r < ROWS; r++) { const s = rnd() < 0.5 ? 0 : 1; steps.push(s); b += s; }
    out.push({ rel: START + RELEASE_SPAN * Math.pow(i / N, 0.7), steps, bin: b, slot: count[b]++ });
  }
  return out;
})();
export const COUNTS = BALLS.reduce((c, b) => { c[b.bin]++; return c; }, new Array(BINS).fill(0) as number[]);
export const peg = (r: number, j: number): [number, number] => [CX + (j - r / 2) * DX, TOP + r * DY];
export const binX = (b: number) => CX + (b - ROWS / 2) * DX;
const restPos = (b: Ball): [number, number] => {
  const col = b.slot % PER_ROW, row = Math.floor(b.slot / PER_ROW);
  return [binX(b.bin) + (col - (PER_ROW - 1) / 2) * BALL_R * 2.1, FLOOR - BALL_R - row * BALL_R * 2.05];
};
/** Ball position at time t (null before release). Returns also whether it has landed. */
export const ballAt = (b: Ball, t: number): { x: number; y: number; landed: boolean } | null => {
  const tau = t - b.rel; if (tau < 0) return null;
  const k = Math.floor(tau / ROW_T);
  if (k < ROWS) {
    const u = tau / ROW_T - k;
    let off = 0; for (let r = 0; r < k; r++) off += b.steps[r];
    const x0 = CX + (off - k / 2) * DX, x1 = x0 + (b.steps[k] ? 0.5 : -0.5) * DX;
    const e = u * u * (3 - 2 * u);
    return { x: x0 + (x1 - x0) * e, y: TOP - 14 + k * DY + u * DY - 16 * Math.sin(Math.PI * u), landed: false };
  }
  // free fall from below the last row into the pile
  const [rx, ry] = restPos(b), y0 = TOP - 14 + ROWS * DY, fallT = Math.sqrt((2 * Math.max(1, ry - y0)) / 2600);
  const ft = tau - ROWS * ROW_T;
  if (ft >= fallT) return { x: rx, y: ry, landed: true };
  const xs = CX + (b.bin - ROWS / 2) * DX;
  return { x: xs + (rx - xs) * (ft / fallT), y: y0 + 0.5 * 2600 * ft * ft, landed: false };
};
export const landTime = (b: Ball) => { const [, ry] = restPos(b), y0 = TOP - 14 + ROWS * DY; return b.rel + ROWS * ROW_T + Math.sqrt((2 * Math.max(1, ry - y0)) / 2600); };
