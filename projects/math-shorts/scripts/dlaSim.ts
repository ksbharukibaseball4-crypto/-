// Off-lattice diffusion-limited aggregation. Walkers take unit steps in random directions and stick on touching the cluster.
// Writes public/data/dla.bin (Int16): [N, TR, 0, 0], then N x (x*10, y*10), then N x TR x (x*10, y*10) = each walker's last TR steps.
import { writeFileSync, mkdirSync } from 'node:fs';
const N = Number(process.argv[2] ?? 9000), TR = 48, D = 1; // particle diameter 1
let s = 4242; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const px = new Float64Array(N), py = new Float64Array(N);
const cell = new Map<number, number[]>(), key = (x: number, y: number) => (Math.floor(x) + 4096) * 8192 + (Math.floor(y) + 4096);
const add = (i: number) => { const k = key(px[i], py[i]); let c = cell.get(k); if (!c) cell.set(k, (c = [])); c.push(i); };
const touching = (x: number, y: number) => {
  const cx = Math.floor(x), cy = Math.floor(y);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const c = cell.get((cx + a + 4096) * 8192 + (cy + b + 4096)); if (!c) continue;
    for (const j of c) if ((px[j] - x) ** 2 + (py[j] - y) ** 2 < D * D) return true;
  }
  return false;
};
const trails = new Int16Array(N * TR * 2);
px[0] = 0; py[0] = 0; add(0); let rmax = 0;
const hx = new Float64Array(TR), hy = new Float64Array(TR);
for (let i = 1; i < N; i++) {
  for (;;) {
    let a = rnd() * 2 * Math.PI, R = rmax + 4, x = R * Math.cos(a), y = R * Math.sin(a), h = 0, stuck = false;
    for (;;) {
      const d = Math.hypot(x, y);
      if (d > 3 * rmax + 30) break; // wandered off: relaunch
      const step = d > rmax + 6 ? d - rmax - 4 : 1; // big strides far away, unit steps near the cluster
      a = rnd() * 2 * Math.PI; x += step * Math.cos(a); y += step * Math.sin(a);
      if (step === 1) { hx[h % TR] = x; hy[h % TR] = y; h++; } else h = 0;
      if (step === 1 && touching(x, y)) { stuck = true; break; }
    }
    if (!stuck) continue;
    px[i] = x; py[i] = y; add(i); rmax = Math.max(rmax, Math.hypot(x, y));
    for (let k = 0; k < TR; k++) { const src = h >= TR ? (h + k) % TR : Math.max(0, h - TR + k) < 0 ? 0 : Math.min(h - 1, Math.max(0, h - TR + k)); trails[(i * TR + k) * 2] = Math.round(hx[src] * 10); trails[(i * TR + k) * 2 + 1] = Math.round(hy[src] * 10); }
    break;
  }
}
mkdirSync('public/data', { recursive: true });
const buf = new Int16Array(4 + 2 * N + trails.length); buf.set([N, TR, Math.round(rmax * 10), 0], 0);
for (let i = 0; i < N; i++) { buf[4 + 2 * i] = Math.round(px[i] * 10); buf[5 + 2 * i] = Math.round(py[i] * 10); }
buf.set(trails, 4 + 2 * N);
writeFileSync('public/data/dla.bin', Buffer.from(buf.buffer));
console.log('N', N, 'rmax', rmax.toFixed(1), 'bytes', buf.byteLength);
