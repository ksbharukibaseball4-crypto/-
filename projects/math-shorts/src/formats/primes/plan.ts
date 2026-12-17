/** Sieve of Eratosthenes as hops: from each number nobody has landed on (a prime), a ball hops p, 2p, 3p... */
export const N = 29, X = 230, Y0 = 1370, DY = 31, K = 3.8;
export const yOf = (n: number) => Y0 - (n - 2) * DY;
export type Hop = { p: number; from: number; to: number; t0: number; t1: number };
export const hops: Hop[] = [], lightAt: Record<number, number> = {}, hitAt: Record<number, number> = {};
const BUDGET: Record<number, number> = { 2: 3.0, 3: 2.3, 5: 1.7, 7: 1.5, 11: 0.9, 13: 0.9 };
let t = 1.2;
for (let n = 2; n <= N; n++) {
  if (hitAt[n] !== undefined) continue;
  lightAt[n] = t;
  const steps = Math.floor(N / n) - 1;
  if (steps < 1) { t += 0.35; continue; }
  t += 0.3;
  const d = BUDGET[n] / steps;
  for (let k = 1; k <= steps; k++) {
    const h = { p: n, from: n * k, to: n * (k + 1), t0: t, t1: t + d * 0.92 };
    hops.push(h); if (hitAt[h.to] === undefined) hitAt[h.to] = h.t1;
    t += d;
  }
  t += 0.25;
}
export const END = t; // last prime lit
export const FINAL = END + 0.6;
export const COLOR_U: Record<number, number> = { 2: 1, 3: 0.78, 5: 0.56, 7: 0.36, 11: 0.18, 13: 0 };
