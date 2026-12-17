// Real-physics Galton board (planck / Box2D). Units: 1 = 20 px, y down. 60 fps frames, 4 substeps.
// Writes public/data/pgalton.bin (Int16: [N, F, 0, 0], then F x N x (x*4, y*4) in px, -32768 = not yet dropped)
// and src/formats/pgalton/events.json (peg hits + landings for sound, board geometry).
const pl = require('planck'), fs = require('fs');
const env = (k, d) => Number(process.env[k] ?? d);
const S = 20, sx = (x) => 540 + x * S, sy = (y) => y * S;
const ROWS = 12, DX = 1.8, DY = 1.55, TOP = 31, R = 0.4, PR = 0.4, NB = ROWS + 4, FLOOR = 71.5;
const N = env('N', 260), SPAWN0 = 1, SPAWN_EVERY = env('SP', 3) / 60, FPS = 60, DUR = 20;
let seed = env('SEED', 4); const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const w = new pl.World({ gravity: pl.Vec2(0, env('G', 120)), allowSleep: false }), g = w.createBody();
const pegs = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c <= NB; c++) {
  const x = (c - NB / 2) * DX + (r % 2 ? DX / 2 : 0); if (Math.abs(x) > (NB / 2) * DX - 0.3) continue;
  const y = TOP + r * DY; pegs.push([x, y, r]); const f = g.createFixture(pl.Circle(pl.Vec2(x, y), PR), { restitution: 0.05, friction: 0.1 }); f.setUserData({ peg: r });
}
const binTop = TOP + ROWS * DY + 0.4, HALF = (NB / 2) * DX;
const box = (cx, cy, hw, hh) => g.createFixture(pl.Box(hw, hh, pl.Vec2(cx, cy)), { friction: 0.2, restitution: 0.05 });
for (let b = 0; b <= NB; b++) box((b - NB / 2) * DX, (binTop + FLOOR) / 2, 0.06, (FLOOR - binTop) / 2);
box(0, FLOOR + 1, HALF + 1, 1); // thick floor: nothing tunnels through
box(-HALF - 0.5, (TOP - 5 + FLOOR) / 2, 0.5, (FLOOR - TOP + 5) / 2); box(HALF + 0.5, (TOP - 5 + FLOOR) / 2, 0.5, (FLOOR - TOP + 5) / 2);
g.createFixture(pl.Edge(pl.Vec2(-5, TOP - 6), pl.Vec2(-0.9, TOP - 2.2))); g.createFixture(pl.Edge(pl.Vec2(5, TOP - 6), pl.Vec2(0.9, TOP - 2.2)));
const balls = [], hits = [], lands = [];
let tNow = 0;
w.on('begin-contact', (c) => {
  const a = c.getFixtureA(), b = c.getFixtureB(), pa = a.getUserData(), pb = b.getUserData();
  const peg = pa && pa.peg !== undefined ? pa : pb && pb.peg !== undefined ? pb : null;
  const ball = (pa && pa.ball !== undefined) ? pa : (pb && pb.ball !== undefined) ? pb : null;
  if (peg && ball) hits.push([+tNow.toFixed(3), peg.peg, ball.ball]);
});
const F = DUR * FPS, frames = [];
for (let f = 0; f < F; f++) {
  const t = f / FPS;
  while (balls.length < N && t >= SPAWN0 + balls.length * SPAWN_EVERY) {
    const b = w.createDynamicBody({ position: pl.Vec2((rnd() - 0.5) * 0.6, TOP - 7), bullet: true });
    const fx = b.createFixture(pl.Circle(R), { density: 1, restitution: 0.05, friction: 0.1 }); fx.setUserData({ ball: balls.length });
    b.landed = false; balls.push(b);
  }
  const fr = new Int16Array(2 * N).fill(-32768);
  balls.forEach((b, i) => { const p = b.getPosition(); fr[2 * i] = Math.round(sx(p.x) * 4); fr[2 * i + 1] = Math.round(sy(p.y) * 4); });
  frames.push(fr);
  for (let s = 0; s < 4; s++) { w.step(1 / 240, 10, 4); tNow = t + (s + 1) / 240; }
  balls.forEach((b, i) => { const p = b.getPosition(), v = b.getLinearVelocity(); if (!b.landed && p.y > binTop + 1 && Math.hypot(v.x, v.y) < 0.6) { b.landed = true; lands.push([+t.toFixed(3), i, Math.round(p.x / DX + NB / 2 - 0.5)]); } });
}
const buf = new Int16Array(4 + F * 2 * N); buf.set([N, F, 0, 0], 0); frames.forEach((fr, k) => buf.set(fr, 4 + k * 2 * N));
fs.mkdirSync('public/data', { recursive: true }); fs.writeFileSync('public/data/pgalton.bin', Buffer.from(buf.buffer));
fs.mkdirSync('src/formats/pgalton', { recursive: true });
const counts = Array(NB).fill(0); balls.forEach((b) => { const p = b.getPosition(); if (p.y > binTop) counts[Math.max(0, Math.min(NB - 1, Math.floor(p.x / DX + NB / 2)))]++; });
fs.writeFileSync('src/formats/pgalton/events.json', JSON.stringify({ hits, lands, counts, pegs: pegs.map(([x, y, r]) => [sx(x), sy(y), r]), PR: PR * S, R: R * S, binX: Array.from({ length: NB + 1 }, (_, b) => sx((b - NB / 2) * DX)), binTop: sy(binTop), floor: sy(FLOOR), top: sy(TOP - 5), funnel: [sx(-5), sy(TOP - 6), sx(-0.9), sy(TOP - 2.2)], DXpx: DX * S, N }));
console.log('counts', counts.join(' '), 'landed', lands.length, 'hits', hits.length, 'lastSpawn', (SPAWN0 + (N - 1) * SPAWN_EVERY).toFixed(1));
