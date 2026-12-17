// 2D shaken jar (Brazil-nut effect). Discs with spring-dashpot contacts + Coulomb-capped tangential damping,
// simulated in the jar's frame (shaking = oscillating gravity). Writes public/data/jar.bin (Int16 x,y*100 per disc per sample).
import { writeFileSync, mkdirSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const LID = Number(args.lid ?? 32), Wd = 20, NS = Number(args.ns ?? 380), NB = 5, DB = 3, G = 1;
const GAMMA = Number(args.gamma ?? 3), OMEGA = Number(args.omega ?? 1.6), K = 4000, GN = Number(args.gn ?? 20), MU = 0.5, GT = Number(args.gt ?? 10);
const TSIM = Number(args.t ?? 900), SAMPLES = Number(args.samples ?? 1080), DT = 2e-3;
// video timing: still until V_START, shaking until V_STOP (gamma ramps down over the last second), then settle until V_END
const V_START = 1, V_STOP = 31, V_END = 36, FPS = 60, KV = Number(args.shake ?? 820) / (V_STOP - V_START), PRE = 120;
const video = !args.report, RAMP = Number(args.ramp ?? 0.1);
const A = (GAMMA * G) / (OMEGA * OMEGA);
const N = NS + NB, r = new Float64Array(N), m = new Float64Array(N), x = new Float64Array(N), y = new Float64Array(N), vx = new Float64Array(N), vy = new Float64Array(N), fx = new Float64Array(N), fy = new Float64Array(N);
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// big ones on the floor, small ones rained on top in a loose lattice
for (let i = 0; i < NB; i++) { r[i] = DB / 2; x[i] = 2 + (i + 0.5) * (Wd - 4) / NB; y[i] = DB / 2 + 0.05; }
for (let i = NB, k = 0; i < N; i++, k++) { r[i] = 0.5 * (0.92 + 0.16 * rnd()); const col = k % 18, row = Math.floor(k / 18); x[i] = 0.6 + col * 1.04 + (row % 2) * 0.4; y[i] = DB + 0.6 + row * 1.05; }
for (let i = 0; i < N; i++) m[i] = r[i] * r[i] * 4;
const CELL = DB, NCX = Math.ceil(Wd / CELL) + 1;
const frames: Int16Array[] = []; let next = 0;
const steps = Math.round((video ? PRE + (V_END - V_START) * KV : TSIM) / DT);
const vt = (t: number) => V_START + (t - PRE) / KV; // video time of sim time t (video mode)
for (let s = 0; s <= steps; s++) {
  const t = s * DT;
  if (video && t >= PRE && t >= next) { const fr = new Int16Array(2 * N); for (let i = 0; i < N; i++) { fr[2 * i] = Math.round(x[i] * 100); fr[2 * i + 1] = Math.round(y[i] * 100); } if (!frames.length) for (let k = 0; k < V_START * FPS; k++) frames.push(fr); frames.push(fr); next = PRE + (frames.length / FPS - V_START) * KV; }
  if (!video && t >= next) { const fr = new Int16Array(2 * N); for (let i = 0; i < N; i++) { fr[2 * i] = Math.round(x[i] * 100); fr[2 * i + 1] = Math.round(y[i] * 100); } frames.push(fr); next += TSIM / (SAMPLES - 1); }
  const amp = !video ? 1 : t < PRE ? 0 : Math.max(0, Math.min(1, (V_STOP - vt(t)) / RAMP));
  const ph = video ? t - PRE : t;
  const gy = -G + amp * A * OMEGA * OMEGA * Math.sin(OMEGA * ph);
  fx.fill(0); fy.fill(0);
  // cell list
  const grid = new Map<number, number[]>();
  for (let i = 0; i < N; i++) { const key = Math.floor(x[i] / CELL) + NCX * Math.floor(Math.max(0, y[i]) / CELL); let c = grid.get(key); if (!c) grid.set(key, (c = [])); c.push(i); }
  const contact = (i: number, j: number, nx: number, ny: number, ov: number, wall: boolean) => {
    const rvx = (wall ? 0 : vx[j]) - vx[i], rvy = (wall ? 0 : vy[j]) - vy[i];
    const vn = rvx * nx + rvy * ny, meff = wall ? m[i] : (m[i] * m[j]) / (m[i] + m[j]);
    let fn = K * ov * Math.sqrt(meff) - GN * meff * vn; if (fn < 0) fn = 0;
    const tvx = rvx - vn * nx, tvy = rvy - vn * ny, tv = Math.hypot(tvx, tvy);
    let ft = GT * meff * tv; if (ft > MU * fn) ft = MU * fn;
    const tx = tv > 1e-9 ? tvx / tv : 0, ty = tv > 1e-9 ? tvy / tv : 0;
    const Fx = -fn * nx + ft * tx, Fy = -fn * ny + ft * ty;
    fx[i] += Fx; fy[i] += Fy; if (!wall) { fx[j] -= Fx; fy[j] -= Fy; }
  };
  for (const [key, list] of grid) {
    const cx = key % NCX, cy = Math.floor(key / NCX);
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const other = grid.get(cx + ox + NCX * (cy + oy)); if (!other) continue;
      for (const i of list) for (const j of other) {
        if (j <= i) continue;
        const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy, rr = r[i] + r[j];
        if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2); contact(i, j, dx / d, dy / d, rr - d, false);
      }
    }
  }
  for (let i = 0; i < N; i++) {
    if (x[i] < r[i]) contact(i, -1, -1, 0, r[i] - x[i], true);
    if (x[i] > Wd - r[i]) contact(i, -1, 1, 0, x[i] - (Wd - r[i]), true);
    if (y[i] < r[i]) contact(i, -1, 0, -1, r[i] - y[i], true);
    if (y[i] > LID - r[i]) contact(i, -1, 0, 1, y[i] - (LID - r[i]), true);
    vx[i] += (fx[i] / m[i]) * DT; vy[i] += (fy[i] / m[i] + gy) * DT;
    x[i] += vx[i] * DT; y[i] += vy[i] * DT;
  }
  const PER = Math.round((2 * Math.PI / OMEGA) / DT) * 12;
  if (args.report && s % PER === 0) {
    const hb = Array.from({ length: NB }, (_, i) => y[i].toFixed(1)).join(' ');
    let top = 0; for (let i = NB; i < N; i++) top = Math.max(top, y[i]);
    console.log(t.toFixed(0), 'big', hb, 'top', top.toFixed(1));
  }
}
if (!args.report) {
  mkdirSync('public/data', { recursive: true });
  const head = new Int16Array([N, NB, frames.length, Math.round(KV * 100)]);
  const buf = new Int16Array(4 + N + frames.length * 2 * N); buf.set(head, 0);
  for (let i = 0; i < N; i++) buf[4 + i] = Math.round(r[i] * 1000);
  frames.forEach((f, k) => buf.set(f, 4 + N + k * 2 * N));
  writeFileSync(args.out ?? 'public/data/jar.bin', Buffer.from(buf.buffer));
  console.log('frames', frames.length, 'bytes', buf.byteLength, 'A', A.toFixed(3));
}
