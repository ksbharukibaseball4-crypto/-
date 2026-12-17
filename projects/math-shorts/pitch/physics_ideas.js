// Real physics (planck / Box2D) for three mockups. Units: 1 = 20 px, y down (gravity +y). Writes physics_ideas.json.
const pl = require('planck');
const out = {};
const S = 20, sx = (x) => 540 + x * S, sy = (y) => y * S;
let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ---------- 1. Galton board with real collisions ----------
{
  const w = new pl.World({ gravity: pl.Vec2(0, 30) });
  const ground = w.createBody();
  const ROWS = 12, DX = 1.8, DY = 1.55, TOP = 31, R = Number(process.env.GR ?? 0.4), PR = Number(process.env.PR ?? 0.4);
  const pegs = [];
  const NB0 = ROWS + 4; for (let r = 0; r < ROWS; r++) for (let c = 0; c <= NB0; c++) { const x = (c - NB0 / 2) * DX + (r % 2 ? DX / 2 : 0); if (Math.abs(x) > NB0 / 2 * DX - 0.3) continue; const y = TOP + r * DY; pegs.push([x, y]); ground.createFixture(pl.Circle(pl.Vec2(x, y), PR), { restitution: Number(process.env.RE ?? 0.05), friction: Number(process.env.FR ?? 0.1) }); }
  ground.createFixture(pl.Edge(pl.Vec2(-NB0 / 2 * DX, TOP - 4), pl.Vec2(-NB0 / 2 * DX, 72))); ground.createFixture(pl.Edge(pl.Vec2(NB0 / 2 * DX, TOP - 4), pl.Vec2(NB0 / 2 * DX, 72)));
  const binTop = TOP + ROWS * DY + 0.4, FLOOR = 72, NB = ROWS + 4;
  const walls = [];
  for (let b = 0; b <= NB; b++) { const x = (b - NB / 2) * DX; ground.createFixture(pl.Edge(pl.Vec2(x, binTop), pl.Vec2(x, FLOOR)), { friction: 0.1 }); walls.push(x); }
  ground.createFixture(pl.Edge(pl.Vec2(-NB / 2 * DX, FLOOR), pl.Vec2(NB / 2 * DX, FLOOR)), { friction: 0.3 });
  // funnel guiding into the top peg
  ground.createFixture(pl.Edge(pl.Vec2(-5, TOP - 6), pl.Vec2(-0.8, TOP - 2.2))); ground.createFixture(pl.Edge(pl.Vec2(5, TOP - 6), pl.Vec2(0.8, TOP - 2.2)));
  const balls = []; let t = 0;
  for (let step = 0; step < 60 * Number(process.env.GT ?? 40); step++) {
    if (step % Number(process.env.SP ?? 8) === 0 && balls.length < 320) { const b = w.createDynamicBody({ position: pl.Vec2((rnd() - 0.5) * 0.6, TOP - 7), bullet: true }); b.createFixture(pl.Circle(R), { density: 1, restitution: Number(process.env.RE ?? 0.05), friction: Number(process.env.FR ?? 0.1) }); balls.push(b); }
    w.step(1 / 60, 8, 3); t += 1 / 60;
  }
  out.galton = { pegs: pegs.map(([x, y]) => [sx(x), sy(y), PR * S]), walls: walls.map((x) => [sx(x), sy(binTop), sy(FLOOR)]), floor: sy(FLOOR), R: R * S,
    balls: balls.map((b) => { const p = b.getPosition(), v = b.getLinearVelocity(); return [sx(p.x), sy(p.y), Math.hypot(v.x, v.y)]; }), funnel: [[sx(-5), sy(TOP - 6), sx(-0.8), sy(TOP - 2.2)], [sx(5), sy(TOP - 6), sx(0.8), sy(TOP - 2.2)]] };
}

// ---------- 2. three balls, same drop (1e-4 apart), each in its own world ----------
{
  const runs = [];
  const DX = 2.2, DY = 1.9, TOP = 33, ROWS = 14, PR = 0.22, R = 0.45;
  const pegs = []; for (let r = 0; r < ROWS; r++) for (let c = -6; c <= 6; c++) { const x = c * DX + (r % 2 ? DX / 2 : 0); if (Math.abs(x) < 13.5) pegs.push([x, TOP + r * DY]); }
  const binTop = TOP + ROWS * DY, FLOOR = 70;
  for (let k = 0; k < 3; k++) {
    const w = new pl.World({ gravity: pl.Vec2(0, 30) }), g = w.createBody();
    pegs.forEach(([x, y]) => g.createFixture(pl.Circle(pl.Vec2(x, y), PR), { restitution: 0.5, friction: 0.05 }));
    g.createFixture(pl.Edge(pl.Vec2(-14, 20), pl.Vec2(-14, FLOOR))); g.createFixture(pl.Edge(pl.Vec2(14, 20), pl.Vec2(14, FLOOR)));
    g.createFixture(pl.Edge(pl.Vec2(-14, FLOOR), pl.Vec2(14, FLOOR)), { friction: 0.6 });
    for (let b = -6; b <= 6; b++) g.createFixture(pl.Edge(pl.Vec2(b * DX + DX / 2, binTop), pl.Vec2(b * DX + DX / 2, FLOOR)));
    const ball = w.createDynamicBody({ position: pl.Vec2(Number(process.env.X0 ?? 0.55) + k * 1e-4, 27), bullet: true });
    ball.createFixture(pl.Circle(R), { density: 1, restitution: 0.5, friction: 0.05 });
    const path = [];
    for (let s = 0; s < 60 * 9; s++) { w.step(1 / 240, 10, 4); w.step(1 / 240, 10, 4); w.step(1 / 240, 10, 4); w.step(1 / 240, 10, 4); const p = ball.getPosition(); path.push([sx(p.x), sy(p.y)]); }
    runs.push(path);
  }
  out.three = { pegs: pegs.map(([x, y]) => [sx(x), sy(y), PR * S]), runs, R: R * S, walls: Array.from({ length: 13 }, (_, i) => sx((i - 6) * DX + DX / 2)), binTop: sy(binTop), floor: sy(FLOOR), side: [sx(-14), sx(14)] };
}

// ---------- 3. lottery drum: rotating drum with baffles and one opening; balls fall out into a tube ----------
{
  const w = new pl.World({ gravity: pl.Vec2(0, 30) }), g = w.createBody();
  const CY = 46, RD = 14, GAP = 0.2; // opening half-angle (rad)
  const drum = w.createKinematicBody({ position: pl.Vec2(0, CY) }); drum.setAngularVelocity(0.7);
  const seg = 72;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * 2 * Math.PI, a1 = ((i + 1) / seg) * 2 * Math.PI;
    if (Math.min(Math.abs(a0), Math.abs(a0 - 2 * Math.PI)) < GAP || Math.abs(a1 - 2 * Math.PI) < GAP || a1 < GAP) continue;
    drum.createFixture(pl.Edge(pl.Vec2(RD * Math.cos(a0), RD * Math.sin(a0)), pl.Vec2(RD * Math.cos(a1), RD * Math.sin(a1))), { friction: 0.3, restitution: 0.3 });
  }
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2; drum.createFixture(pl.Edge(pl.Vec2(RD * Math.cos(a), RD * Math.sin(a)), pl.Vec2((RD - 4.5) * Math.cos(a), (RD - 4.5) * Math.sin(a))), { friction: 0.3 }); }
  // funnel + tube below the drum
  const FT = CY + RD + 1.2, TW = 0.85, TB = 76;
  g.createFixture(pl.Edge(pl.Vec2(-6, FT), pl.Vec2(-TW, FT + 3.5))); g.createFixture(pl.Edge(pl.Vec2(6, FT), pl.Vec2(TW, FT + 3.5)));
  g.createFixture(pl.Edge(pl.Vec2(-TW, FT + 3.5), pl.Vec2(-TW, TB))); g.createFixture(pl.Edge(pl.Vec2(TW, FT + 3.5), pl.Vec2(TW, TB))); g.createFixture(pl.Edge(pl.Vec2(-TW, TB), pl.Vec2(TW, TB)));
  const balls = [];
  for (let i = 0; i < 48; i++) { const a = rnd() * 2 * Math.PI, r = rnd() * (RD - 3); const b = w.createDynamicBody({ position: pl.Vec2(r * Math.cos(a), CY + r * Math.sin(a)) }); b.createFixture(pl.Circle(0.75), { density: 1, restitution: 0.4, friction: 0.2 }); b.c = i % 3; balls.push(b); }
  for (let s = 0; s < 60 * Number(process.env.TD ?? 6); s++) w.step(1 / 60, 8, 3);
  const ang = drum.getAngle();
  out.drum = { cx: sx(0), cy: sy(CY), R: RD * S, ang, gap: GAP, baffles: [0, 1, 2, 3].map((k) => Math.PI / 4 + (k * Math.PI) / 2), inner: (RD - 4.5) * S,
    balls: balls.map((b) => { const p = b.getPosition(); return [sx(p.x), sy(p.y), b.c]; }), br: 0.75 * S, funnel: [sx(-6), sy(FT), sx(-TW), sy(FT + 3.5), sx(TW), sy(FT + 3.5), sx(6)], tube: [sx(-TW), sx(TW), sy(FT + 3.5), sy(TB)] };
}
require('fs').writeFileSync(__dirname + '/physics_ideas.json', JSON.stringify(out));
console.log('ends', out.three.runs.map((r) => r[r.length - 1].map((v) => v.toFixed(0)).join(',')).join(' '), 'hist', (() => { const h = {}; out.galton.balls.forEach((b) => { if (b[1] < 900) return; const k = Math.round((b[0] - 540) / 36); h[k] = (h[k] || 0) + 1; }); return JSON.stringify(h); })(), 'ok', out.galton.balls.length, out.drum.balls.filter((b) => b[1] > out.drum.cy + out.drum.R).length, 'out of drum');
