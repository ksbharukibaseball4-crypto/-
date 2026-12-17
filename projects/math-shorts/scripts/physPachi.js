// Pachinko, real physics (planck / Box2D). Units 1 = 20 px, y down, origin = board centre (540, 1000).
// Balls are fired up the left lane, ride the outer rail by their own speed, hit the stopper or peel off,
// then fall through nails, spinning windmills (free, driven only by the balls) and maybe into the centre pocket.
const pl = require('planck'), fs = require('fs');
const env = (k, d) => Number(process.env[k] ?? d);
const S = 20, sx = (x) => 540 + x * S, sy = (y) => 1000 + y * S;
const R = 23.5, BR = 0.32, NR = 0.13, G = env('G', 250), FPS = 60, DUR = 20, SUB = 8;
const N = env('N', 96), SPAWN0 = 0.6, EVERY = env('EV', 0.16);
let seed = env('SEED', 9); const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const w = new pl.World({ gravity: pl.Vec2(0, G), allowSleep: false }), g = w.createBody();
const P = (r, a) => pl.Vec2(r * Math.cos(a), r * Math.sin(a)), D = Math.PI / 180;
const arc = (r, a0, a1, n, opt) => { for (let i = 0; i < n; i++) g.createFixture(pl.Edge(P(r, a0 + (a1 - a0) * i / n), P(r, a0 + (a1 - a0) * (i + 1) / n)), opt); };
const WALL = { friction: 0.05, restitution: 0.15 };
arc(R, 100 * D, 440 * D, 240, WALL);                 // outer rail, gap at the bottom = out
const RG = R - 0.95; arc(RG, 117 * D, 212 * D, 70, WALL); // lane guide
g.createFixture(pl.Edge(P(R, 116 * D), P(RG, 116 * D)), WALL);   // lane floor
const STOP = 322 * D; g.createFixture(pl.Edge(P(R + 0.05, STOP), P(R - 1.1, STOP + 2.2 * D)), { friction: 0.1, restitution: 0.5 }); // rubber stopper
// nails
const nails = [], MOON = [0, -6, 4.6], HESO = [0, 9], WM = [[-9.6, 2.6], [9.6, 2.6]];
const addNail = (x, y) => { nails.push([x, y]); g.createFixture(pl.Circle(pl.Vec2(x, y), NR), { restitution: 0.35, friction: 0.1 }).setUserData({ nail: nails.length - 1 }); };
const dist = (x, y, a, b) => Math.hypot(x - a, y - b);
for (const [rr, a0, a1] of [[MOON[2] + 2.0, 195, 345], [MOON[2] + 4.3, 185, 355]]) {
  const n = Math.round(((a1 - a0) * D * rr) / 1.5);
  for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D; addNail(MOON[0] + rr * Math.cos(a), MOON[1] + rr * Math.sin(a)); }
}
const SP = env('SPACE', 2.1);
for (let r = 0, y = -19; y < 21; r++, y += SP * 0.866) for (let x = -R; x <= R; x += SP) {
  const xx = x + (r % 2 ? SP / 2 : 0);
  if (Math.hypot(xx, y) > R - 1.15) continue;
  if (Math.atan2(y, xx) < -60 * D && Math.atan2(y, xx) > -175 * D && Math.hypot(xx, y) > R - 3.2) continue; // keep the rail's top free
  if (xx < 0 && Math.hypot(xx, y) > RG - 0.9 && Math.atan2(y, xx) > 110 * D) continue;
  if (dist(xx, y, MOON[0], MOON[1]) < MOON[2] + 5.6) continue;
  if (WM.some(([a, b]) => dist(xx, y, a, b) < 2.4)) continue;
  if (dist(xx, y, HESO[0], HESO[1]) < 2.2) continue;
  if (y > -1.5 && y < 8.2 && Math.abs(xx) < 6.4 - (y + 1.5) * 0.52) continue; // inside the funnel
  if (Math.abs(xx) < 2.6 && y > HESO[1] + 1 && y < HESO[1] + 4.5) continue; // nothing right under the pocket
  addNail(xx, y);
}
[[-0.55, 8.35], [0.55, 8.35]].forEach(([x, y]) => addNail(x, y));
for (const sgn of [-1, 1]) { const x0 = 6.2, y0 = -0.6, x1 = 1.45, y1 = 7.3, n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.78); for (let i = 0; i <= n; i++) addNail(sgn * (x0 + (x1 - x0) * i / n), y0 + (y1 - y0) * i / n); }
// centre pocket (cup)
g.createFixture(pl.Edge(pl.Vec2(-0.5, 8.8), pl.Vec2(-0.5, 9.9)), WALL); g.createFixture(pl.Edge(pl.Vec2(0.5, 8.8), pl.Vec2(0.5, 9.9)), WALL); g.createFixture(pl.Edge(pl.Vec2(-0.5, 9.9), pl.Vec2(0.5, 9.9)), WALL);
g.createFixture(pl.Circle(pl.Vec2(MOON[0], MOON[1]), MOON[2]), { restitution: 0.3, friction: 0.1 });
// windmills: free rotors, only the balls turn them
const mills = WM.map(([x, y]) => {
  const b = w.createDynamicBody({ position: pl.Vec2(x, y), angularDamping: 0.6 });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; b.createFixture(pl.Box(0.72, 0.07, pl.Vec2(0.72 * Math.cos(a), 0.72 * Math.sin(a)), a), { density: 0.6, friction: 0.1, restitution: 0.3 }); }
  w.createJoint(pl.RevoluteJoint({}, g, b, pl.Vec2(x, y))); return b;
});
let tNow = 0, fouls = 0; const hits = [], pockets = [], launches = [];
w.on('begin-contact', (c) => {
  const a = c.getFixtureA().getUserData(), b = c.getFixtureB().getUserData();
  const nl = a && a.nail !== undefined ? a : b && b.nail !== undefined ? b : null;
  if (nl) hits.push([+tNow.toFixed(3), nl.nail]);
});
const balls = [], F = DUR * FPS, frames = [], mAng = [];
for (let f = 0; f < F; f++) {
  const t = f / FPS;
  while (balls.length < N && t >= SPAWN0 + balls.length * EVERY) {
    const a = 124 * D, v = env('V0', 168) * (0.98 + 0.13 * rnd());
    const b = w.createDynamicBody({ position: P(R - 0.475, a), bullet: true, linearVelocity: pl.Vec2(-Math.sin(a) * v, Math.cos(a) * v) });
    b.createFixture(pl.Circle(BR), { density: 1, restitution: 0.3, friction: 0.08 }); b.alive = true; b.i = balls.length; balls.push(b); launches.push(+t.toFixed(3));
  }
  const fr = new Int16Array(2 * N).fill(-32768);
  balls.forEach((b, i) => { if (!b.alive) return; const p = b.getPosition(); fr[2 * i] = Math.round(sx(p.x) * 4); fr[2 * i + 1] = Math.round(sy(p.y) * 4); });
  frames.push(fr); mAng.push(mills.map((m) => +m.getAngle().toFixed(4)));
  for (let s = 0; s < SUB; s++) {
    w.step(1 / (FPS * SUB), 10, 4); tNow = t + (s + 1) / (FPS * SUB);
    for (const b of balls) {
      if (!b.alive) continue; const p = b.getPosition();
      if (Math.abs(p.x) < 0.5 && p.y > 9.0 && p.y < 9.9) { b.alive = false; w.destroyBody(b); pockets.push([+tNow.toFixed(3), b.i]); }
      else if (p.y > R + 2) { b.alive = false; w.destroyBody(b); }
      else { const r = Math.hypot(p.x, p.y), an = Math.atan2(p.y, p.x); if (r > RG && an > 116 * D && an < 140 * D && b.getLinearVelocity().y > 0 && tNow - launches[b.i] > 0.1) { b.alive = false; w.destroyBody(b); fouls++; } }
    }
  }
}
const buf = new Int16Array(4 + F * 2 * N); buf.set([N, F, 0, 0], 0); frames.forEach((fr, k) => buf.set(fr, 4 + k * 2 * N));
fs.writeFileSync('public/data/pachi.bin', Buffer.from(buf.buffer));
fs.mkdirSync('src/formats/pachi', { recursive: true });
fs.writeFileSync('src/formats/pachi/pachi.json', JSON.stringify({
  N, F, hits, pockets, launches, mills: mAng, S, cx: 540, cy: 1000, R: R * S, RG: RG * S, BR: BR * S, NR: NR * S,
  nails: nails.map(([x, y]) => [+sx(x).toFixed(1), +sy(y).toFixed(1)]), moon: [sx(MOON[0]), sy(MOON[1]), MOON[2] * S],
  wm: WM.map(([x, y]) => [sx(x), sy(y)]), wmL: 1.44 * S, heso: [sx(0), sy(8.8)], stop: [sx((R + 0.05) * Math.cos(STOP)), sy((R + 0.05) * Math.sin(STOP)), sx((R - 1.1) * Math.cos(STOP + 2.2 * D)), sy((R - 1.1) * Math.sin(STOP + 2.2 * D))],
}));
const alive = balls.filter((b) => b.alive).length;
console.log('fouls', fouls, 'nails', nails.length, 'pockets', pockets.map((p) => p[0].toFixed(1)).join(' '), 'alive@end', alive, 'hits', hits.length);
