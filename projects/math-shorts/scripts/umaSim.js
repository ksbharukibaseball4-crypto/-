// Horse of grains crumbles from the hooves up, falls through star-pegs, piles in a glass box (planck / Box2D).
// Units 1 = 20 px, y down, origin top-left. Output: per-frame positions (Float32 x,y px) + peg hits + final positions.
const pl = require('planck'), fs = require('fs');
const S = 20, FPS = 60, DUR = 20, SUB = 4, G = 60, R = 0.17;
const horse = JSON.parse(fs.readFileSync(__dirname + '/uma_horse.json')).horse;
const w = new pl.World({ gravity: pl.Vec2(0, G) }), g = w.createBody();
const E = (x0, y0, x1, y1, o = { friction: 0.3, restitution: 0.1 }) => g.createFixture(pl.Edge(pl.Vec2(x0 / S, y0 / S), pl.Vec2(x1 / S, y1 / S)), o);
// box (inner 320..780 px wide, bottom 1860) + funnel + side walls
const BX0 = 285, BX1 = 795, BY = 1870, BT = 1450;
E(BX0, BT, BX0, BY); E(BX1, BT, BX1, BY); E(BX0, BY, BX1, BY);
E(20, 1180, BX0, BT); E(1060, 1180, BX1, BT);
E(20, 0, 20, 1180); E(1060, 0, 1060, 1180);
// pegs = stars, hex grid
const pegs = []; const PS = 34;
for (let r = 0, y = 770; y < 1200; r++, y += PS * 0.866) for (let x = 40 + (r % 2) * PS / 2; x < 1050; x += PS) {
  if (y > 1180 + (x < 540 ? (x - 20) : (1060 - x)) * 1.0 - 30) continue;
  pegs.push([x, y]); g.createFixture(pl.Circle(pl.Vec2(x / S, y / S), 0.2), { restitution: 0.55, friction: 0.1 }).setUserData({ peg: pegs.length - 1 });
}
// grains: static until released; release from the bottom of the horse upward (hooves crumble first)
const ymax = Math.max(...horse.map((p) => p[1])), ymin = Math.min(...horse.map((p) => p[1]));
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const grains = horse.map(([x, y]) => {
  const b = w.createBody({ type: 'static', position: pl.Vec2(x / S, y / S) });
  b.createFixture(pl.Circle(R * 0.95), { density: 1, friction: 0.35, restitution: 0.15 });
  const u = (ymax - y) / (ymax - ymin);
  return { b, rel: 1.0 + 10 * (0.35 * u + 0.65 * rnd()) };
});
let tNow = 0; const hits = [];
w.on('begin-contact', (c) => { const a = c.getFixtureA().getUserData() || c.getFixtureB().getUserData(); if (a && a.peg !== undefined) hits.push([+tNow.toFixed(3), a.peg]); });
const F = DUR * FPS, N = grains.length, pos = new Float32Array(F * N * 2), q = new Int16Array(4 + F * N * 2); q[0] = N; q[1] = F;
for (let f = 0; f < F; f++) {
  const t = f / FPS;
  for (const gr of grains) if (gr.b.getType() === 'static' && t >= gr.rel) { gr.b.setType('dynamic'); gr.b.setLinearVelocity(pl.Vec2((rnd() - 0.5) * 0.6, 0)); }
  for (let k = 0; k < SUB; k++) { tNow = t + k / (FPS * SUB); w.step(1 / (FPS * SUB), 8, 3); }
  grains.forEach((gr, i) => { const p = gr.b.getPosition(); pos[(f * N + i) * 2] = p.x * S; pos[(f * N + i) * 2 + 1] = p.y * S; });
  if (f % 120 === 0) console.error('t', t);
}
fs.mkdirSync('public/data', { recursive: true });
for (let k = 0; k < F * N * 2; k++) q[4 + k] = Math.round(pos[k] * 4);
fs.writeFileSync('public/data/uma.bin', Buffer.from(q.buffer));
const last = Array.from({ length: N }, (_, i) => [pos[((F - 1) * N + i) * 2], pos[((F - 1) * N + i) * 2 + 1]]);
const inBox = last.filter(([x, y]) => x > BX0 && x < BX1 && y > BT - 50).length;
fs.writeFileSync('scripts/uma_out.json', JSON.stringify({ N, F, pegs, hits, last, box: [BX0, BX1, BT, BY], rel: grains.map((g) => g.rel) }));
console.log('grains', N, 'in box', inBox, 'hits', hits.length, 'top of pile', Math.min(...last.map((p) => p[1])));
