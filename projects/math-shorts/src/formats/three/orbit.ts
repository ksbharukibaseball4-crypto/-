// Three-body figure eight. Positions come from scripts/threebody.py (centre-of-mass frame, 120 samples/s from START).
import raw from './traj.json';

export const DUR = 36, START = 1, NUDGE = 21, SPS = 120, CX = 540, CY = 960, SCALE = 400;
export const EJECTED = 2, PAIR: [number, number] = [0, 1];
const T = raw as number[][];
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };

export type V = [number, number];
/** world position of star i at video time t */
export const pos = (t: number, i: number): V => {
  const s = clamp((t - START) * SPS, 0, T.length - 1), k = Math.floor(s), f = s - k;
  const a = T[k], b = T[Math.min(k + 1, T.length - 1)];
  return [a[2 * i] + (b[2 * i] - a[2 * i]) * f, a[2 * i + 1] + (b[2 * i + 1] - a[2 * i + 1]) * f];
};
const pairCom = (t: number): V => { const a = pos(t, PAIR[0]), b = pos(t, PAIR[1]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
/** camera drifts from the origin onto the surviving pair once the third star is thrown out */
export const cam = (t: number): V => { const w = smooth((t - 26.5) / 3.5), c = pairCom(t); return [c[0] * w, c[1] * w]; };
export const toScreen = (q: V, c: V): V => [CX + (q[0] - c[0]) * SCALE, CY - (q[1] - c[1]) * SCALE];
export const dist = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const times = Array.from({ length: T.length }, (_, k) => START + k / SPS);
/** close passes between two stars after the nudge (local minima of separation) */
export const PASSES: { t: number; i: number; j: number; r: number }[] = [];
for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
  const r = times.map((t) => dist(pos(t, i), pos(t, j)));
  for (let k = 1; k < r.length - 1; k++) if (r[k] < r[k - 1] && r[k] <= r[k + 1] && r[k] < 0.45 && times[k] > NUDGE) PASSES.push({ t: times[k], i, j, r: r[k] });
}
PASSES.sort((a, b) => a.t - b.t);
/** during the dance, each time a star passes through the crossing point of the eight */
export const CROSSINGS: { t: number; i: number }[] = [];
for (let i = 0; i < 3; i++) {
  const r = times.map((t) => Math.hypot(...pos(t, i)));
  for (let k = 1; k < r.length - 1; k++) if (r[k] < r[k - 1] && r[k] <= r[k + 1] && r[k] < 0.05 && times[k] < NUDGE) CROSSINGS.push({ t: times[k], i });
}
CROSSINGS.sort((a, b) => a.t - b.t);
/** the moment the third star is clearly on its way out (leaves the frame) */
export const EJECT_T = times.find((t) => t > NUDGE && Math.abs(toScreen(pos(t, EJECTED), cam(t))[0] - CX) > 560) ?? 28;
/** one full lap of the eight, for the faint guide path */
export const EIGHT: V[] = Array.from({ length: 331 }, (_, k) => toScreen(pos(START + (k / 330) * 5.5, 0), [0, 0]));
