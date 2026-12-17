// Three-tier croon v2: dishes do not turn; balls are fed one after another and collide with each other.
// Top-down physics per dish: bowl pulls to the centre, small dome in the middle, a small well at each hole
// (slow balls drop in, fast ones roll over), rim wall, rolling resistance. Winners take a spiral slide to the next dish.
const fs = require('fs');
const env = (k, d) => Number(process.env[k] ?? d);
const TIERS = [{ R: 250, holes: 3, win: 0, rot: -90 }, { R: 290, holes: 4, win: 1, rot: -45 }, { R: 330, holes: 5, win: 2, rot: 18 }];
const ENTRY = [-90, 150, 30].map((a) => (a * Math.PI) / 180);
const TS = env('TS', 2.3); // time scale: a steeper dish = same paths, faster
const A = env('A', 2500) * TS * TS, WR = 0.3, RING = 0.34, KH = env('KH', 520) * TS * TS, HS = 17, CAP = env('CAP', 8), VC = env('VC', 350) * TS, CF = env('CF', 0.5) * TS, CW = 0.35 * TS, REST = 0.45, BR = 11, BREST = 0.8;
const DT = 1 / 600, FPS = 60, SUB = 10, V0 = env('V0', 1000), VJ = env('VJ', 0.35), DROP = 0.45, SLIDE = 1.2;
const DUR = env('DUR', 20), FEED = env('FEED', 1.0) / TS;
let seed = env('SEED', 52) >>> 0; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let z = seed; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
const holes = TIERS.map((T) => Array.from({ length: T.holes }, (_, i) => { const a = (T.rot + (360 * i) / T.holes) * Math.PI / 180; return [T.R * RING * Math.cos(a), T.R * RING * Math.sin(a)]; }));
const stats = process.argv[2] === 'stats';
const balls = [], captures = [], nears = [], entries = [];
let jackpot = -1, nextFeed = 0.6;
const enterDish = (b, k, t) => { const R = TIERS[k].R - 8, a = ENTRY[k], v = env('VF', 1.6) * Math.sqrt(A * R) * (1 - VJ / 2 + VJ * rnd()); Object.assign(b, { mode: 2, tier: k, x: R * Math.cos(a), y: R * Math.sin(a), vx: -Math.sin(a) * v, vy: Math.cos(a) * v, t0: t, lastNear: -1 }); entries.push([+t.toFixed(3), k]); };
const F = Math.round(DUR * FPS), frames = [];
const TOTAL = stats ? env('ST', 600) : DUR;
let t = 0;
for (let f = 0; t < TOTAL; f++) {
  if (!stats) { const fr = new Float32Array(balls.length * 5); balls.forEach((b, i) => { const s = b.mode === 3 ? [b.u, 0] : b.mode === 1 ? [b.u, 0] : [b.x, b.y]; fr.set([b.mode, b.tier, s[0], s[1], b.mode === 4 || b.mode === 5 ? b.u : 0], i * 5); }); frames.push(fr); }
  for (let s = 0; s < SUB; s++) {
    t += DT;
    if ((stats || jackpot < 0) && t >= nextFeed) { balls.push({ mode: 1, tier: 0, u: 0, x: 0, y: 0, t0: t }); nextFeed = t + FEED * (0.85 + 0.3 * rnd()); }
    for (const b of balls) {
      if (b.mode === 1) { b.u = (t - b.t0) / DROP; if (b.u >= 1) enterDish(b, 0, t); continue; }
      if (b.mode === 3) { b.u = (t - b.t0) / SLIDE; if (b.u >= 1) enterDish(b, b.tier + 1, t); continue; }
      if (b.mode === 4 || b.mode === 5) { b.u = Math.min(1, (t - b.t0) / 0.5); if (b.u >= 1 && (b.mode === 4 || stats)) b.mode = 0; continue; }
      if (b.mode !== 2) continue;
      const T = TIERS[b.tier], H = holes[b.tier], w = T.R * WR, rs = T.R * RING, wd = rs / 0.8326;
      const r = Math.hypot(b.x, b.y) || 1e-6, ar = -A + 2 * A * Math.exp(-(r * r) / (wd * wd)); // cone down to a ring of holes; dome top in the middle (unstable)
      let ax = ar * b.x / r, ay = ar * b.y / r;
      { // ridges between holes: along the ring the surface slopes down toward the nearest hole, so no ball can rest between holes
        const th = Math.atan2(b.y, b.x), th0 = T.rot * Math.PI / 180, n = T.holes, g = Math.exp(-(((r - rs) / (0.22 * T.R)) ** 2));
        const at = -env('B', 300) * TS * TS * g * Math.sin(n * (th - th0)); ax += at * (-b.y / r); ay += at * (b.x / r);
      }
      for (const [hx, hy] of H) { const dx = b.x - hx, dy = b.y - hy, e = Math.exp(-(dx * dx + dy * dy) / (HS * HS)); ax -= KH * dx * e; ay -= KH * dy * e; }
      b.vx += ax * DT; b.vy += ay * DT; b.x += b.vx * DT; b.y += b.vy * DT;
      const r2 = Math.hypot(b.x, b.y), RW = T.R - 8; let wall = false;
      if (r2 > RW) { wall = true; const nx = b.x / r2, ny = b.y / r2, vn = b.vx * nx + b.vy * ny; b.x = nx * RW; b.y = ny * RW; if (vn > 0) { b.vx -= (1 + REST) * vn * nx; b.vy -= (1 + REST) * vn * ny; } }
      { const rb = T.R * env('BUMP', 0.13), r3 = Math.hypot(b.x, b.y); // hard bump in the middle: scatters balls that cross the centre
        if (r3 < rb + BR) { const nx = b.x / (r3 || 1), ny = b.y / (r3 || 1), vn = b.vx * nx + b.vy * ny; b.x = nx * (rb + BR); b.y = ny * (rb + BR); if (vn < 0) { b.vx -= 1.7 * vn * nx; b.vy -= 1.7 * vn * ny; } } }
      const c = wall ? CW + CF : CF; b.vx *= Math.exp(-c * DT); b.vy *= Math.exp(-c * DT);
      for (let i = 0; i < H.length; i++) {
        const d = Math.hypot(b.x - H[i][0], b.y - H[i][1]);
        if (d < CAP && Math.hypot(b.vx, b.vy) < VC) { const win = i === T.win; captures.push([+t.toFixed(3), b.tier, i, win ? 1 : 0, +(t - b.t0).toFixed(2)]); b.x = H[i][0]; b.y = H[i][1]; b.t0 = t; b.u = 0;
          if (!win) b.mode = 4; else if (b.tier === 2) { b.mode = 5; jackpot = t; } else { b.mode = 3; } break; }
        if (d < 20 && t - b.lastNear > 0.25) { b.lastNear = t; nears.push([+t.toFixed(3), b.tier, i, +b.x.toFixed(0)]); }
      }
    }
    // ball-ball collisions on the same dish
    const on = balls.filter((b) => b.mode === 2);
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
      const a = on[i], b = on[j]; if (a.tier !== b.tier) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 2 * BR || d < 1e-6) continue;
      const nx = dx / d, ny = dy / d, vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, ov = (2 * BR - d) / 2;
      a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
      if (vn < 0) { const jv = -(1 + BREST) * vn / 2; a.vx -= jv * nx; a.vy -= jv * ny; b.vx += jv * nx; b.vy += jv * ny; }
    }
  }
}
if (process.env.DBG) { balls.filter((b) => b.mode === 2).slice(0, 12).forEach((b) => console.log(b.tier, b.x.toFixed(0), b.y.toFixed(0), Math.hypot(b.vx, b.vy).toFixed(0), (t - b.t0).toFixed(1))); console.log('in dish', balls.filter((b) => b.mode === 2).length); }
if (stats) {
  const n = [0, 0, 0], w = [0, 0, 0]; captures.forEach(([, k, , win]) => { n[k]++; w[k] += win; });
  const p = w.map((x, k) => x / n[k]);
  const dw = [0, 1, 2].map((k) => { const a = captures.filter((c) => c[1] === k); return (a.reduce((x, c) => x + c[4], 0) / a.length).toFixed(1); });
  console.log('dwell', dw.join('/'), 'captures', n.join('/'), 'p', p.map((x) => x.toFixed(3)).join(' '), 'overall 1 in', (1 / (p[0] * p[1] * p[2])).toFixed(1), 'per hole t0', JSON.stringify([0, 1, 2].map((k) => holes[k].map((_, i) => captures.filter((c) => c[1] === k && c[2] === i).length))));
  process.exit(0);
}
const maxN = balls.length;
console.log('balls', maxN, 'jackpot', jackpot.toFixed(2), 'reached2', captures.filter((c) => c[1] === 1).length, 'reached3', captures.filter((c) => c[1] === 2).length);
if (process.argv[2] === 'write') {
  const buf = new Float32Array(2 + F * maxN * 5); buf[0] = maxN; buf[1] = F;
  frames.slice(0, F).forEach((fr, k) => buf.set(fr, 2 + k * maxN * 5));
  fs.writeFileSync('public/data/croon.bin', Buffer.from(buf.buffer));
  fs.writeFileSync('src/formats/croon/croon.json', JSON.stringify({ tiers: TIERS, holes, captures, nears, entries, jackpot, DROP, SLIDE, N: maxN, F }));
}
