// "Same drop": three balls released 0.0001 apart (each in its own world so they never touch),
// then 40 more released one by one from the same spot (shared world). planck / Box2D, 1 = 20 px, y down.
const pl = require('planck'), fs = require('fs');
const env = (k, d) => Number(process.env[k] ?? d);
const S = 20, sx = (x) => 540 + x * S, sy = (y) => y * S;
const G = env('G', 120), DX = 2.2, DY = 1.9, TOP = 33, ROWS = 14, PR = 0.22, R = 0.45, FLOOR = 70, SIDE = 14, Y0 = 27;
const X0 = env('X0', 0.55), FPS = 60, DUR = 20, SUB = 8, T1 = 1, T2 = 6, N2 = env('N2', 40), GAP2 = 0.24;
const pegs = []; for (let r = 0; r < ROWS; r++) for (let c = -6; c <= 6; c++) { const x = c * DX + (r % 2 ? DX / 2 : 0); if (Math.abs(x) < SIDE - 0.5) pegs.push([x, TOP + r * DY]); }
const binTop = TOP + ROWS * DY, bins = Array.from({ length: 13 }, (_, i) => (i - 6) * DX + DX / 2).filter((x) => Math.abs(x) < SIDE);
const build = (w) => {
  const g = w.createBody();
  pegs.forEach(([x, y]) => g.createFixture(pl.Circle(pl.Vec2(x, y), PR), { restitution: 0.5, friction: 0.05 }));
  g.createFixture(pl.Box(0.5, (FLOOR - 18) / 2, pl.Vec2(-SIDE - 0.5, (FLOOR + 18) / 2))); g.createFixture(pl.Box(0.5, (FLOOR - 18) / 2, pl.Vec2(SIDE + 0.5, (FLOOR + 18) / 2)));
  g.createFixture(pl.Box(SIDE + 1, 1, pl.Vec2(0, FLOOR + 1)), { friction: 0.6, restitution: 0.3 });
  bins.forEach((x) => g.createFixture(pl.Box(0.06, (FLOOR - binTop) / 2, pl.Vec2(x, (binTop + FLOOR) / 2)), { restitution: 0.3 }));
  return g;
};
const ball = (w, x, t0) => { const b = w.createDynamicBody({ position: pl.Vec2(x, Y0), bullet: true, awake: true }); b.createFixture(pl.Circle(R), { density: 1, restitution: 0.5, friction: 0.05 }); b.t0 = t0; return b; };
const F = DUR * FPS, P1 = [[], [], []], hits = [];
// round 1
const worlds = [0, 1, 2].map((k) => { const w = new pl.World({ gravity: pl.Vec2(0, G), allowSleep: false }); build(w); return w; });
const b1 = [];
for (let f = 0; f < F; f++) {
  const t = f / FPS;
  if (t >= T1 && !b1.length) worlds.forEach((w, k) => b1.push(ball(w, X0 + k * 1e-4, T1)));
  for (let k = 0; k < 3; k++) { const p = b1[k] ? b1[k].getPosition() : pl.Vec2(X0 + k * 1e-4, Y0); P1[k].push([sx(p.x), sy(p.y)]); }
  if (b1.length) for (let s = 0; s < SUB; s++) worlds.forEach((w) => w.step(1 / (FPS * SUB), 10, 4));
}
const end1 = b1.map((b) => b.getPosition());
// round 2: shared world; round-1 balls sit where they landed (as static discs)
const w2 = new pl.World({ gravity: pl.Vec2(0, G), allowSleep: false }); const g2 = build(w2);
end1.forEach((p) => g2.createFixture(pl.Circle(pl.Vec2(p.x, p.y), R), { friction: 0.3 }));
const b2 = [], P2 = [];
let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
for (let f = 0; f < F; f++) {
  const t = f / FPS;
  while (b2.length < N2 && t >= T2 + b2.length * GAP2) b2.push(ball(w2, X0 + (b2.length + 3) * 1e-4, t));
  P2.push(b2.map((b) => { const p = b.getPosition(); return [sx(p.x), sy(p.y)]; }));
  for (let s = 0; s < SUB; s++) w2.step(1 / (FPS * SUB), 10, 4);
}
// peg-hit times for sound (from round 1 only: when a ball passes close to a peg)
const near = (P) => { const ev = []; let lastPeg = -1; P.forEach(([x, y], f) => { pegs.forEach(([px, py], j) => { if (j !== lastPeg && Math.hypot(sx(px) - x, sy(py) - y) < (PR + R) * S + 2) { ev.push([+(f / FPS).toFixed(3), j]); lastPeg = j; } }); }); return ev; };
const out = { P1, ends1: end1.map((p) => [sx(p.x), sy(p.y)]), hits1: P1.map(near), land2: P2[F - 1].map((p, i) => [i, p[0], p[1]]), T1, T2, GAP2, N2, F,
  pegs: pegs.map(([x, y]) => [sx(x), sy(y)]), PR: PR * S, R: R * S, bins: bins.map(sx), binTop: sy(binTop), floor: sy(FLOOR), side: [sx(-SIDE), sx(SIDE)], top: sy(18) };
fs.mkdirSync('src/formats/samedrop', { recursive: true });
fs.writeFileSync('src/formats/samedrop/round1.json', JSON.stringify(out));
const buf = new Int16Array(4 + F * N2 * 2).fill(-32768); buf.set([N2, F, 0, 0], 0);
P2.forEach((fr, f) => fr.forEach(([x, y], i) => { buf[4 + (f * N2 + i) * 2] = Math.round(x * 4); buf[5 + (f * N2 + i) * 2] = Math.round(y * 4); }));
fs.mkdirSync('public/data', { recursive: true }); fs.writeFileSync('public/data/samedrop.bin', Buffer.from(buf.buffer));
const split = (() => { for (let f = 0; f < F; f++) { const d = Math.hypot(P1[0][f][0] - P1[2][f][0], P1[0][f][1] - P1[2][f][1]); if (d > 3) return (f / FPS).toFixed(2); } return 'never'; })();
console.log('ends', out.ends1.map((p) => p.map((v) => v.toFixed(0)).join(',')).join(' '), 'split at', split, 'round2 x', P2[F - 1].map((p) => Math.round((p[0] - 540) / 44)).sort((a, b) => a - b).join(','));
