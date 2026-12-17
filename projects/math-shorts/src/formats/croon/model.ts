import D from './croon.json';
export const TILT = 0.38, CYS = [600, 955, 1315], CX = 540, BALL = 11, WALL = 34;
export const DROP = D.DROP, SLIDE = D.SLIDE;
export type Seg = { tier: number; t0: number; path: number[][]; hole: number };
export type Ball = { segs: Seg[]; end: number; won: boolean };
export const TIERS = D.tiers as { R: number; holes: number; win: number; rot: number; om: number }[];
export const BALLS = D.balls as Ball[];
export const ENTRY = [-90, 150, 30].map((a) => (a * Math.PI) / 180);
export const holeAt = (k: number, i: number, t: number) => {
  const T = TIERS[k], a = ((T.rot + (360 * i) / T.holes + 360 * T.om * t) * Math.PI) / 180;
  return [T.R * 0.34 * Math.cos(a), T.R * 0.34 * Math.sin(a)];
};
/** plane (x, y) on dish k -> screen; the bowl dips a little toward the middle */
export const toScreen = (k: number, x: number, y: number) => {
  const R = TIERS[k].R, r = Math.min(1, Math.hypot(x, y) / R);
  return [CX + x, CYS[k] + y * TILT + 16 * (1 - r * r)];
};
export const segEnd = (s: Seg) => s.t0 + s.path[s.path.length - 1][0];
export const isWin = (s: Seg) => s.hole === TIERS[s.tier].win;
const LAST = BALLS[BALLS.length - 1];
export const JACKPOT = segEnd(LAST.segs[2]);
/** spiral slide from under dish k (u=0) once round the column onto the rim of dish k+1 (u=1); returns screen point and whether it is behind */
export const slidePt = (k: number, u: number) => {
  const R1 = TIERS[k + 1].R, phi = ENTRY[k + 1] - 2 * Math.PI * (1 - u);
  const out = R1 + 34, rho = u < 0.2 ? 0.3 * TIERS[k].R + (out - 0.3 * TIERS[k].R) * (u / 0.2) : u > 0.88 ? out + (R1 - 8 - out) * ((u - 0.88) / 0.12) : out;
  const y0 = CYS[k] + WALL + 14, y1 = CYS[k + 1] - 4, base = y0 + (y1 - y0) * u;
  return { x: CX + rho * Math.cos(phi), y: base + rho * Math.sin(phi) * TILT, back: Math.sin(phi) < 0 };
};
export type BS = { x: number; y: number; r: number; o: number; back: boolean; trail: number[][]; idx: number };
export const ballsAt = (t: number): BS[] => {
  const out: BS[] = [];
  BALLS.forEach((b, idx) => {
    for (let j = 0; j < b.segs.length; j++) {
      const s = b.segs[j], P = s.path, te = segEnd(s);
      if (j === 0 && t >= s.t0 - DROP && t < s.t0) { const u = (t - s.t0 + DROP) / DROP, e = entryPt(0); out.push({ x: CX + (e[0] - CX) * u * u, y: 430 + (e[1] - 430) * u * u, r: BALL, o: Math.min(1, u * 3), back: false, trail: [], idx }); return; }
      if (t >= s.t0 && t < te) {
        const tr = t - s.t0; let k = Math.min(P.length - 1, Math.max(0, Math.floor(tr * 60)));
        while (k + 1 < P.length && P[k + 1][0] <= tr) k++;
        while (k > 0 && P[k][0] > tr) k--;
        const [x, y] = toScreen(s.tier, P[k][1], P[k][2]);
        out.push({ x, y, r: BALL, o: 1, back: false, trail: P.slice(Math.max(0, k - 14), k + 1).map(([, a, c]) => toScreen(s.tier, a, c)), idx }); return;
      }
      const [hx, hy] = toScreen(s.tier, P[P.length - 1][1], P[P.length - 1][2]);
      if (isWin(s) && s.tier < 2 && t >= te && t < te + SLIDE) {
        const tau = (t - te) / SLIDE;
        if (tau < 0.12) { const v = tau / 0.12, a = slidePt(s.tier, 0); out.push({ x: hx + (a.x - hx) * v, y: hy + (a.y - hy) * v * v, r: BALL, o: 1, back: true, trail: [], idx }); return; }
        const u = Math.pow((tau - 0.12) / 0.88, 1.25), p = slidePt(s.tier, u);
        const tr = [0.06, 0.04, 0.02].map((d) => { const q = slidePt(s.tier, Math.max(0, u - d)); return [q.x, q.y]; });
        out.push({ x: p.x, y: p.y, r: BALL, o: 1, back: p.back, trail: [...tr, [p.x, p.y]], idx }); return;
      }
      if (!isWin(s) && t >= te && t < te + 0.5) { const u = (t - te) / 0.5; out.push({ x: hx, y: hy + 6 * u, r: BALL * (1 - 0.8 * u), o: 1 - u, back: false, trail: [], idx }); return; }
      if (isWin(s) && s.tier === 2 && t >= te && t < te + 0.5) { const u = (t - te) / 0.5; out.push({ x: hx, y: hy, r: BALL * (1 - 0.7 * u), o: 1 - u, back: false, trail: [], idx }); return; }
    }
  });
  return out;
};
export const entryPt = (k: number) => { const R = TIERS[k].R - 8; return toScreen(k, R * Math.cos(ENTRY[k]), R * Math.sin(ENTRY[k])); };
/** capture events: [t, tier, hole, win, ball] */
export const CAPTURES = BALLS.flatMap((b, i) => b.segs.map((s) => [segEnd(s), s.tier, s.hole, isWin(s) ? 1 : 0, i]));
/** how lit dish k is: a ball that won there is still alive (or the jackpot) */
export const litAt = (k: number, t: number) => {
  let m = 0;
  BALLS.forEach((b) => { const s = b.segs.find((x) => x.tier === k && isWin(x)); if (!s) return; const a = segEnd(s); const end = b.won ? 1e9 : b.end + 0.3; if (t >= a) m = Math.max(m, Math.min(1, (t - a) / 0.5) * (t < end ? 1 : Math.max(0, 1 - (t - end) / 0.8))); });
  return m;
};
/** ball number dropped so far */
export const ballNo = (t: number) => BALLS.filter((b) => t >= b.segs[0].t0 - DROP).length;
