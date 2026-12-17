// 2D sand pile: discs dropped one by one from a point onto a floor. Same contact model as jarSim.
// Writes public/data/sand.bin: header [Nmax, frames, 0, 0], radii*1000, then per frame x,y*100 (Int16; unborn = -32768).
import { writeFileSync, mkdirSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const NMAX = Number(args.n ?? 560), G = 1, K = 4000, GN = Number(args.gn ?? 20), MU = Number(args.mu ?? 0.7), GT = 10, DT = 2e-3;
const SRC_Y = Number(args.src ?? 40), HALF = Number(args.half ?? 34); // floor runs from -HALF..HALF
const V_START = 1, V_FEED = Number(args.feed ?? 29), V_END = 36, FPS = 60, KV = Number(args.kv ?? 10);
const w = new Float64Array(NMAX), tq = new Float64Array(NMAX), RR = Number(args.rr ?? 0.1);
const r = new Float64Array(NMAX), m = new Float64Array(NMAX), x = new Float64Array(NMAX), y = new Float64Array(NMAX), vx = new Float64Array(NMAX), vy = new Float64Array(NMAX), fx = new Float64Array(NMAX), fy = new Float64Array(NMAX);
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
for (let i = 0; i < NMAX; i++) { r[i] = 0.5 * (0.8 + 0.4 * rnd()); m[i] = 4 * r[i] * r[i]; }
let n = 0; const alive = new Uint8Array(NMAX);
const interval = ((V_FEED - V_START) * KV) / NMAX;
const frames: Int16Array[] = []; let nextF = 0;
const heights: number[] = [];
let springs = new Map<number, number>(), nextSprings = new Map<number, number>();
const T = (V_END - V_START) * KV, steps = Math.round(T / DT), CELL = 1.3;
for (let s = 0; s <= steps; s++) {
  const t = s * DT;
  if (t >= nextF) {
    const fr = new Int16Array(2 * NMAX).fill(-32768);
    for (let i = 0; i < n; i++) if (alive[i]) { fr[2 * i] = Math.round(x[i] * 100); fr[2 * i + 1] = Math.round(y[i] * 100); }
    let hh = 0; for (let i = 0; i < n; i++) if (alive[i] && Math.abs(vy[i]) < 0.5 && Math.abs(x[i]) < 3 && y[i] < SRC_Y - 3) hh = Math.max(hh, y[i] + r[i]);
    if (!frames.length) for (let k = 0; k < V_START * FPS; k++) heights.push(0);
    heights.push(Math.round(hh * 100) / 100);
    if (!frames.length) for (let k = 0; k < V_START * FPS; k++) frames.push(fr);
    frames.push(fr); nextF = (frames.length / FPS - V_START) * KV;
  }
  while (n < NMAX && t >= n * interval) { x[n] = (rnd() - 0.5) * 0.3; y[n] = SRC_Y; vx[n] = 0; vy[n] = -2; alive[n] = 1; n++; }
  fx.fill(0, 0, n); fy.fill(0, 0, n); tq.fill(0, 0, n);
  const grid = new Map<number, number[]>();
  for (let i = 0; i < n; i++) if (alive[i]) { const key = Math.floor(x[i] / CELL + 1000) + 4000 * Math.floor(Math.max(-5, y[i]) / CELL + 10); let c = grid.get(key); if (!c) grid.set(key, (c = [])); c.push(i); }
  // tangential springs give real static friction (the pile can stand); keyed by pair, dropped when contact ends
  const contact = (i: number, j: number, nx: number, ny: number, ov: number) => {
    const wall = j < 0, rvx = (wall ? 0 : vx[j]) - vx[i], rvy = (wall ? 0 : vy[j]) - vy[i];
    const vn = rvx * nx + rvy * ny, meff = wall ? m[i] : (m[i] * m[j]) / (m[i] + m[j]);
    let fn = K * ov * Math.sqrt(meff) - GN * meff * vn; if (fn < 0) fn = 0;
    const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty - w[i] * r[i] - (wall ? 0 : w[j] * r[j]), key = i * (NMAX + 1) + (j + 1);
    const kt = 0.5 * K * Math.sqrt(meff);
    let xi = (springs.get(key) ?? 0) + vt * DT;
    let ft = kt * xi + GT * meff * vt;
    if (Math.abs(ft) > MU * fn) { ft = Math.sign(ft) * MU * fn; xi = (ft - GT * meff * vt) / kt; }
    nextSprings.set(key, xi);
    const Fx = -fn * nx + ft * tx, Fy = -fn * ny + ft * ty;
    fx[i] += Fx; fy[i] += Fy; tq[i] += r[i] * ft - RR * fn * r[i] * Math.sign(w[i]);
    if (!wall) { fx[j] -= Fx; fy[j] -= Fy; tq[j] += r[j] * ft - RR * fn * r[j] * Math.sign(w[j]); }
  };
  for (const [key, list] of grid) {
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const other = grid.get(key + ox + 4000 * oy); if (!other) continue;
      for (const i of list) for (const j of other) {
        if (j <= i) continue;
        const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy, rr = r[i] + r[j];
        if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2); contact(i, j, dx / d, dy / d, rr - d);
      }
    }
  }
  for (let i = 0; i < n; i++) {
    if (!alive[i]) continue;
    if (y[i] < r[i] && Math.abs(x[i]) < HALF) contact(i, -1, 0, -1, r[i] - y[i]);
    vx[i] += (fx[i] / m[i]) * DT; vy[i] += (fy[i] / m[i] - G) * DT;
    const I = 0.5 * m[i] * r[i] * r[i], wn = w[i] + (tq[i] / I) * DT;
    w[i] = Math.sign(wn) !== Math.sign(w[i]) && w[i] !== 0 && Math.abs(tq[i]) > 0 ? 0 : wn; // rolling resistance stops, never reverses
    x[i] += vx[i] * DT; y[i] += vy[i] * DT;
    if (y[i] < -20) alive[i] = 0;
  }
  springs = nextSprings; nextSprings = new Map();
  if (args.report && s % Math.round(15 / DT) === 0) {
    // slope: top surface height in columns, fit both flanks between 20% and 80% of the peak height
    const top = new Map<number, number>();
    for (let i = 0; i < n; i++) if (alive[i] && Math.abs(vy[i]) < 0.5 && y[i] < SRC_Y - 5) { const c = Math.round(x[i]); top.set(c, Math.max(top.get(c) ?? 0, y[i] + r[i])); }
    const H = Math.max(0, ...top.values());
    const fit = (sgn: number) => { const pts = [...top].filter(([c, h]) => c * sgn > 0 && h > 0.2 * H && h < 0.8 * H); if (pts.length < 3) return NaN; const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length; const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0), sxy = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0); return Math.atan(Math.abs(sxy / sxx)) * 57.3; };
    console.log((V_START + t / KV).toFixed(1), 'n', n, 'H', H.toFixed(1), 'angle', fit(-1).toFixed(1), fit(1).toFixed(1));
  }
}
if (!args.report) {
  mkdirSync('public/data', { recursive: true });
  const buf = new Int16Array(4 + NMAX + frames.length * 2 * NMAX); buf.set([NMAX, frames.length, 0, 0], 0);
  for (let i = 0; i < NMAX; i++) buf[4 + i] = Math.round(r[i] * 1000);
  frames.forEach((f, k) => buf.set(f, 4 + NMAX + k * 2 * NMAX));
  writeFileSync(args.out ?? 'public/data/sand.bin', Buffer.from(buf.buffer));
  writeFileSync('src/formats/sand/heights.json', JSON.stringify(heights));
  console.log('frames', frames.length, 'bytes', buf.byteLength);
}
