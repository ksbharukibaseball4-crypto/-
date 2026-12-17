import D from './croon.json';
export const TILT = 0.38, CYS = [600, 955, 1315], CX = 540, BALL = 11, WALL = 34, START = [CX, 430];
export const DROP = D.DROP, SLIDE = D.SLIDE, JACKPOT = D.jackpot;
export const TIERS = D.tiers as { R: number; holes: number; win: number; rot: number }[];
export const HOLES = D.holes as number[][][];
export const CAPTURES = D.captures as number[][]; // [t, tier, hole, win, dwell]
export const NEARS = D.nears as number[][]; // [t, tier, hole, x]
export const ENTRIES = D.entries as number[][]; // [t, tier]
export const ENTRY = [-90, 150, 30].map((a) => (a * Math.PI) / 180);
export const toScreen = (k: number, x: number, y: number) => {
  const R = TIERS[k].R, r = Math.min(1, Math.hypot(x, y) / R);
  return [CX + x, CYS[k] + y * TILT + 16 * (1 - r * r)];
};
export const entryPt = (k: number) => { const R = TIERS[k].R - 8; return toScreen(k, R * Math.cos(ENTRY[k]), R * Math.sin(ENTRY[k])); };
/** spiral slide from under dish k (u=0) once round the column onto the rim of dish k+1 (u=1) */
export const slidePt = (k: number, u: number) => {
  const R1 = TIERS[k + 1].R, phi = ENTRY[k + 1] - 2 * Math.PI * (1 - u);
  const out = R1 + 34, rho = u < 0.2 ? 0.3 * TIERS[k].R + (out - 0.3 * TIERS[k].R) * (u / 0.2) : u > 0.88 ? out + (R1 - 8 - out) * ((u - 0.88) / 0.12) : out;
  const y0 = CYS[k] + WALL + 14, y1 = CYS[k + 1] - 4, base = y0 + (y1 - y0) * u;
  return { x: CX + rho * Math.cos(phi), y: base + rho * Math.sin(phi) * TILT, back: Math.sin(phi) < 0 };
};
export type BS = { x: number; y: number; r: number; o: number; back: boolean; trail: number[][]; idx: number };
type Get = (f: number, i: number) => number[]; // [mode, tier, a, b, u]
const place = (m: number[]): { x: number; y: number; r: number; o: number; back: boolean } | null => {
  const [mode, k, a, b, u] = m;
  if (mode === 1) { const e = entryPt(0), v = a * a; return { x: START[0] + (e[0] - START[0]) * v, y: START[1] + (e[1] - START[1]) * v, r: BALL, o: Math.min(1, a * 3), back: false }; }
  if (mode === 2) { const [x, y] = toScreen(k, a, b); return { x, y, r: BALL, o: 1, back: false }; }
  if (mode === 3) {
    const [hx, hy] = HOLES[k][TIERS[k].win], [sx, sy] = toScreen(k, hx, hy);
    if (a < 0.12) { const v = a / 0.12, p = slidePt(k, 0); return { x: sx + (p.x - sx) * v, y: sy + (p.y - sy) * v * v, r: BALL, o: 1, back: true }; }
    const p = slidePt(k, Math.pow((a - 0.12) / 0.88, 1.25)); return { x: p.x, y: p.y, r: BALL, o: 1, back: p.back };
  }
  if (mode === 4 || mode === 5) { const [x, y] = toScreen(k, a, b); return { x, y: y + 6 * u, r: BALL * (1 - 0.8 * u), o: 1 - u, back: false }; }
  return null;
};
export const ballsAt = (get: Get, N: number, f: number): BS[] => {
  const out: BS[] = [];
  for (let i = 0; i < N; i++) {
    const m = get(f, i), p = place(m); if (!p) continue;
    const trail: number[][] = [];
    if (m[0] === 2 || m[0] === 3) for (let j = 10; j >= 1; j--) { if (f - j < 0) continue; const q = get(f - j, i); if (q[0] !== m[0] || q[1] !== m[1]) continue; const pq = place(q); if (pq) trail.push([pq.x, pq.y]); }
    trail.push([p.x, p.y]);
    out.push({ ...p, trail, idx: i });
  }
  return out;
};
/** dish k glows while some ball that won there is still on its way down (or the jackpot) */
export const litTarget = (get: Get, N: number, f: number, k: number) => {
  for (let i = 0; i < N; i++) { const [mode, tier] = get(f, i); if ((mode === 3 && tier >= k) || (mode >= 2 && mode !== 4 && tier > k) || (mode === 5)) return 1; }
  return 0;
};
