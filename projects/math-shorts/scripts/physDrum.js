// Lottery drum: a slowly turning drum with four baffles and one opening; 48 balls (3 colours) tumble and fall out
// into a funnel and a tube. planck / Box2D, 1 = 20 px, y down. Writes src/formats/drum/drum.json (+ public/data/drum.bin).
const pl = require('planck'), fs = require('fs');
const env = (k, d) => Number(process.env[k] ?? d);
const S = 20, sx = (x) => 540 + x * S, sy = (y) => y * S;
const G = env('G', 120), CY = 40, RD = 12, GAP = env('GAP', 0.075), OMEGA = env('OM', 1.0), BR = 0.75, NBALL = 48;
const FT = CY + RD + 1.2, TW = 0.85, TB = 74, FPS = 60, DUR = 20, SUB = 8, START = 1;
const w = new pl.World({ gravity: pl.Vec2(0, G), allowSleep: false }), g = w.createBody();
const drum = w.createKinematicBody({ position: pl.Vec2(0, CY) });
const seg = 90; let gapA = Math.PI / 2; // opening starts at the bottom (+y)... rotated away first, see start angle
for (let i = 0; i < seg; i++) { // exact opening: the arc runs from gapA+GAP to gapA+2pi-GAP
  const a0 = gapA + GAP + (i / seg) * (2 * Math.PI - 2 * GAP), a1 = gapA + GAP + ((i + 1) / seg) * (2 * Math.PI - 2 * GAP);
  drum.createFixture(pl.Edge(pl.Vec2(RD * Math.cos(a0), RD * Math.sin(a0)), pl.Vec2(RD * Math.cos(a1), RD * Math.sin(a1))), { friction: 0.3, restitution: 0.3 });
}
const BAF = [0, 1, 2, 3].map((k) => gapA + Math.PI / 4 + (k * Math.PI) / 2);
BAF.forEach((a) => drum.createFixture(pl.Edge(pl.Vec2(RD * Math.cos(a), RD * Math.sin(a)), pl.Vec2((RD - 4) * Math.cos(a), (RD - 4) * Math.sin(a))), { friction: 0.3 }));
drum.setAngle(Math.PI); // opening at the top to begin with
g.createFixture(pl.Edge(pl.Vec2(-6, FT), pl.Vec2(-TW, FT + 3.5))); g.createFixture(pl.Edge(pl.Vec2(6, FT), pl.Vec2(TW, FT + 3.5)));
g.createFixture(pl.Box(0.2, (TB - FT - 3.5) / 2, pl.Vec2(-TW - 0.2, (TB + FT + 3.5) / 2))); g.createFixture(pl.Box(0.2, (TB - FT - 3.5) / 2, pl.Vec2(TW + 0.2, (TB + FT + 3.5) / 2)));
g.createFixture(pl.Box(TW + 0.4, 0.5, pl.Vec2(0, TB + 0.5)));
let seed = env('SEED', 7); const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const balls = [];
for (let i = 0; i < NBALL; i++) {
  let x, y, ok; do { const a = rnd() * 2 * Math.PI, r = rnd() * (RD - 2); x = r * Math.cos(a); y = CY + r * Math.sin(a); ok = balls.every((b) => Math.hypot(b.getPosition().x - x, b.getPosition().y - y) > 2 * BR + 0.05); } while (!ok);
  const b = w.createDynamicBody({ position: pl.Vec2(x, y), bullet: true }); b.createFixture(pl.Circle(BR), { density: 1, restitution: 0.4, friction: 0.2 }).setUserData({ ball: i }); b.c = i % 3; b.out = -1; balls.push(b);
}
const hits = []; let tNow = 0;
w.on('begin-contact', (c) => { const a = c.getFixtureA().getUserData(), b = c.getFixtureB().getUserData(); if ((a && a.ball !== undefined) || (b && b.ball !== undefined)) hits.push(+tNow.toFixed(3)); });
const F = DUR * FPS, ang = [], pos = [], exits = [];
// settle for 1 s with the drum still, unrecorded
for (let s = 0; s < 60 * SUB; s++) w.step(1 / (FPS * SUB), 8, 3);
hits.length = 0;
for (let f = 0; f < F; f++) {
  const t = f / FPS;
  drum.setAngularVelocity(t < START ? 0 : OMEGA * Math.min(1, (t - START) / 1.5));
  ang.push(+drum.getAngle().toFixed(4));
  pos.push(balls.map((b) => { const p = b.getPosition(); return [Math.round(sx(p.x) * 4), Math.round(sy(p.y) * 4)]; }));
  for (let s = 0; s < SUB; s++) { w.step(1 / (FPS * SUB), 8, 3); tNow = t + (s + 1) / (FPS * SUB); }
  balls.forEach((b, i) => { if (b.out < 0 && b.getPosition().y > CY + RD + 0.5) { b.out = exits.length; exits.push([+t.toFixed(3), i, b.c]); } });
}
fs.mkdirSync('src/formats/drum', { recursive: true });
fs.writeFileSync('src/formats/drum/drum.json', JSON.stringify({ ang, exits, hits, colors: balls.map((b) => b.c), cx: sx(0), cy: sy(CY), R: RD * S, gap: GAP, gapA, baffles: BAF, inner: (RD - 4) * S, br: BR * S,
  funnel: [sx(-6), sy(FT), sx(-TW), sy(FT + 3.5), sx(TW), sy(FT + 3.5), sx(6)], tube: [sx(-TW), sx(TW), sy(FT + 3.5), sy(TB)], N: NBALL, F }));
const buf = new Int16Array(4 + F * NBALL * 2); buf.set([NBALL, F, 0, 0], 0); pos.forEach((fr, f) => fr.forEach(([x, y], i) => { buf[4 + (f * NBALL + i) * 2] = x; buf[5 + (f * NBALL + i) * 2] = y; }));
fs.mkdirSync('public/data', { recursive: true }); fs.writeFileSync('public/data/drum.bin', Buffer.from(buf.buffer));
console.log('exits', exits.length, exits.map((e) => e[0].toFixed(1) + ':' + 'GSB'[e[2]]).join(' '));
