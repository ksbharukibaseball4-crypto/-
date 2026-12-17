// Three-tier croon (a dish with holes; a generic pachinko device). Top-down physics of a ball rolling in a dish:
// bowl pulls toward the centre, a small dome in the middle pushes out, so the ball settles onto the ring of holes.
// Each hole is a small well: slow balls drop in, fast ones roll over. Rim is a wall. No outcome is scripted.
const fs = require('fs');
const env = (k, d) => Number(process.env[k] ?? d);
const TIERS = [{ R: 250, holes: 3, win: 0, rot: -90, om: 0.55 }, { R: 290, holes: 4, win: 1, rot: -30, om: -0.45 }, { R: 330, holes: 5, win: 2, rot: 30, om: 0.38 }]; // om: dish turns, rev/s
const K = env('K', 26), DOME = 3.4, WR = 0.3, RING = 0.34, KH = env('KH', 520), HS = 17, CAP = 6;
const C_FREE = env('CF', 1.4), C_WALL = env('CW', 0.35), REST = 0.45, DT = 1 / 600;
const holePos = (T, tg = 0) => Array.from({ length: T.holes }, (_, i) => { const a = (T.rot + (360 * i) / T.holes + 360 * T.om * tg) * Math.PI / 180; return [T.R * RING * Math.cos(a), T.R * RING * Math.sin(a)]; });
/** Run one ball on one dish from the entry point; returns {path:[[t,x,y]], hole, t} */
const runDish = (T, v0, entryA, tg0) => {
  let H = holePos(T, tg0); const w = T.R * WR, kd = K * DOME;
  let x = (T.R - 8) * Math.cos(entryA), y = (T.R - 8) * Math.sin(entryA);
  let vx = -Math.sin(entryA) * v0, vy = Math.cos(entryA) * v0, t = 0; const path = [];
  for (let st = 0; st < 600 * 30; st++) {
    if (st % 6 === 0) H = holePos(T, tg0 + t);
    const r = Math.hypot(x, y) || 1e-6, ux = x / r, uy = y / r;
    let ar = -K * r + kd * r * Math.exp(-(r * r) / (w * w)), ax = ar * ux, ay = ar * uy;
    for (const [hx, hy] of H) { const dx = x - hx, dy = y - hy, d2 = dx * dx + dy * dy, e = Math.exp(-d2 / (HS * HS)); ax -= KH * dx * e; ay -= KH * dy * e; }
    let onWall = false;
    vx += ax * DT; vy += ay * DT; x += vx * DT; y += vy * DT;
    const r2 = Math.hypot(x, y), RW = T.R - 8;
    if (r2 > RW) { onWall = true; const nx = x / r2, ny = y / r2, vn = vx * nx + vy * ny; x = nx * RW; y = ny * RW; if (vn > 0) { vx -= (1 + REST) * vn * nx; vy -= (1 + REST) * vn * ny; } }
    const c = onWall ? C_WALL + C_FREE : C_FREE; vx *= Math.exp(-c * DT); vy *= Math.exp(-c * DT);
    t += DT; if (st % 10 === 0) path.push([+t.toFixed(4), +x.toFixed(2), +y.toFixed(2)]);
    for (let i = 0; i < H.length; i++) if (Math.hypot(x - H[i][0], y - H[i][1]) < CAP) { path.push([+t.toFixed(4), +H[i][0].toFixed(2), +H[i][1].toFixed(2)]); return { path, hole: i, t }; }
  }
  return { path, hole: -1, t };
};
let seed = env('SEED', 349) >>> 0; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let z = seed; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }; // mulberry32
const V0 = env('V0', 1350), VJ = env('VJ', 0.12);
const entry = (k) => [-90, 150, 30][k] * Math.PI / 180 - 0.0;
if (process.argv[2] === 'stats') {
  const n = env('NS', 600), win = [0, 0, 0], cnt = [0, 0, 0], tt = [[], [], []];
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const r = runDish(TIERS[k], V0 * (1 - VJ / 2 + VJ * rnd()), entry(k), rnd() * 100); cnt[k]++; tt[k].push(r.t); if (r.hole === TIERS[k].win) win[k]++; }
  const p = win.map((w, k) => w / cnt[k]);
  console.log('p per tier', p.map((x) => x.toFixed(3)).join(' '), 'overall 1 in', (1 / (p[0] * p[1] * p[2])).toFixed(1), 'mean t', tt.map((a) => (a.reduce((s, x) => s + x, 0) / a.length).toFixed(2)).join(' '));
  process.exit(0);
}
// story: drop balls one after another until one goes through all three dishes.
// A new ball drops into the top dish as soon as it is free; winners ride a spiral slide down to the next dish.
const DROP = 0.45, SLIDE = env('SLIDE', 1.2), GAP = 0.3;
const balls = []; let enter = 0.8 + DROP, won = false;
for (let i = 0; i < 40 && !won; i++) {
  const segs = []; let t = enter, k = 0;
  while (true) {
    const r = runDish(TIERS[k], V0 * (1 - VJ / 2 + VJ * rnd()), entry(k), t);
    segs.push({ tier: k, t0: +t.toFixed(4), path: r.path, hole: r.hole }); t += r.t;
    if (k === 0) enter = t + GAP + DROP;
    if (r.hole !== TIERS[k].win) break;
    if (k === 2) { won = true; break; }
    t += SLIDE; k++;
  }
  balls.push({ segs, end: +t.toFixed(3), won });
}
const jp = balls[balls.length - 1].end;
console.log('balls', balls.length, 'won', won, 'jackpot', jp.toFixed(1), balls.map((b) => b.segs.length).join(''));
if (process.argv[2] === 'write') {
  fs.mkdirSync('src/formats/croon', { recursive: true });
  fs.writeFileSync('src/formats/croon/croon.json', JSON.stringify({ tiers: TIERS.map((T) => ({ ...T })), balls, DROP, SLIDE }));
}
