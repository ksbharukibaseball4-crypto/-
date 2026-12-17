// (Drawing shrinks the swing angle by VIS in Metro.tsx so arms do not cross; the dynamics are unscaled.)
// Five metronomes on a free board (Pantaleone 2002 model: van der Pol escapement + board recoil).
// theta_i'' + W^2 (1+d_i) sin theta_i + mu W ((theta_i/TH0)^2 - 1) theta_i' = -cos theta_i * x''/l,
// x/l = -BETA * sum sin theta_j  (board momentum balances the swinging weights).
export const N = 5, START = 1, DUR = 36, FPS = 60;
const W = 2 * Math.PI, BETA = 0.04, MU = 0.1, TH0 = 0.4, SPREAD = 0.004, SUB = 10;

let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const ph = Array.from({ length: N }, (_, k) => (2 * Math.PI * k) / N + (rnd() - 0.5) * 0.8);
for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ph[i], ph[j]] = [ph[j], ph[i]]; }
const dl = Array.from({ length: N }, (_, k) => SPREAD * (k - (N - 1) / 2) / ((N - 1) / 2));

const acc = (th: number[], om: number[]) => {
  const c = th.map(Math.cos);
  const s2 = th.reduce((a, x, j) => a + Math.sin(x) * om[j] * om[j], 0);
  const b = th.map((x, i) => -W * W * (1 + dl[i]) * Math.sin(x) - MU * W * ((x / TH0) ** 2 - 1) * om[i] - BETA * c[i] * s2);
  const cb = c.reduce((a, ci, i) => a + ci * b[i], 0), cc = c.reduce((a, ci) => a + ci * ci, 0);
  return b.map((bi, i) => bi + (BETA * c[i] * cb) / (1 - BETA * cc));
};

/** per frame (from t = 0): angles and board offset (in arm lengths) */
export const FR: { th: number[]; x: number }[] = [];
/** each time a metronome's arm passes the middle */
export const TICKS: { t: number; i: number }[] = [];
{
  let th = ph.map((p) => TH0 * Math.cos(p)), om = ph.map((p) => -TH0 * W * Math.sin(p));
  const dt = 1 / (FPS * SUB), frames = DUR * FPS + 1;
  for (let f = 0; f < frames; f++) {
    FR.push({ th: [...th], x: -BETA * th.reduce((a, x) => a + Math.sin(x), 0) });
    if (f / FPS < START) continue; // held still until START
    for (let s = 0; s < SUB; s++) {
      const k1 = acc(th, om);
      const a1 = th.map((x, i) => x + om[i] * dt / 2), v1 = om.map((v, i) => v + k1[i] * dt / 2), k2 = acc(a1, v1);
      const a2 = th.map((x, i) => x + v1[i] * dt / 2), v2 = om.map((v, i) => v + k2[i] * dt / 2), k3 = acc(a2, v2);
      const a3 = th.map((x, i) => x + v2[i] * dt), v3 = om.map((v, i) => v + k3[i] * dt), k4 = acc(a3, v3);
      const nth = th.map((x, i) => x + (dt / 6) * (om[i] + 2 * v1[i] + 2 * v2[i] + v3[i]));
      om = om.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
      const t = f / FPS + (s + 1) * dt;
      nth.forEach((x, i) => { if (Math.sign(x) !== Math.sign(th[i])) TICKS.push({ t, i }); });
      th = nth;
    }
  }
}
/** how together they are: 1 = perfectly in step */
const orderAt = (f: number) => {
  const a = FR[f].th, b = FR[Math.min(f + 1, FR.length - 1)].th;
  let re = 0, im = 0;
  a.forEach((x, i) => { const p = Math.atan2(-(b[i] - x) * FPS / W, x); re += Math.cos(p); im += Math.sin(p); });
  return Math.hypot(re, im) / N;
};
export const ORDER = FR.map((_, f) => orderAt(f));
/** first moment after which they stay in step */
export const SYNC_T = (() => { let k = FR.length - 1; while (k > 0 && ORDER[k] > 0.97) k--; return (k + 1) / FPS; })();
export const AMP = Math.max(...FR.flatMap((r) => r.th.map(Math.abs)));
