// "3 physics questions" quiz: timeline and deterministic physics (no randomness needed).
export type Pt = [number, number];
export const FPS = 60;
export const INTRO = 4, END = 6;
export type Block = { start: number; dur: number };
// each question: 0-2 s question, 2-5 s "Pause & guess 3-2-1", 5 s experiment starts, answer when it is decided
export const Q_DUR = [13, 11, 11];
export const BLOCKS: Block[] = (() => { let t = INTRO; return Q_DUR.map((d) => { const b = { start: t, dur: d }; t += d; return b; }); })();
export const END_START = INTRO + Q_DUR.reduce((a, b) => a + b, 0);
export const TOTAL = END_START + END;
export const ASK = 2, GO = 5;                 // local times within a question block

export const LETTERS = ['A', 'B', 'C'];
export const CHIP = ['#FF3B5C', '#2EC4FF', '#FFD23F'];

// ---------- Q1: which ball wins? (brachistochrone) ----------
export const Q1S: Pt = [170, 640], Q1E: Pt = [880, 1150];
const cycloid = (): Pt[] => {
  const dx = Q1E[0] - Q1S[0], dy = Q1E[1] - Q1S[1];
  let lo = 0.1, hi = 2 * Math.PI - 0.01;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if ((m - Math.sin(m)) / (1 - Math.cos(m)) < dx / dy) lo = m; else hi = m; }
  const th = lo, a = dy / (1 - Math.cos(th));
  return Array.from({ length: 301 }, (_, i) => { const u = (th * i) / 300; return [Q1S[0] + a * (u - Math.sin(u)), Q1S[1] + a * (1 - Math.cos(u))] as Pt; });
};
const line = (a: Pt, b: Pt, n = 300): Pt[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n] as Pt);
const steep = (): Pt[] => {
  const drop = Array.from({ length: 201 }, (_, i) => { const u = (i / 200) * Math.PI / 2; return [Q1S[0] + 70 * Math.sin(u) ** 2, Q1S[1] + (Q1E[1] - Q1S[1]) * Math.sin(u)] as Pt; });
  return [...drop, ...line([Q1S[0] + 70, Q1E[1]], Q1E, 150).slice(1)];
};
// on-screen order: A cycloid (fastest), B straight, C steep drop then flat
export const Q1_PATHS: Pt[][] = [cycloid(), line(Q1S, Q1E), steep()];
export const Q1_ANSWER = 0;
type Track = { pts: Pt[]; t: number[] };
const timeTrack = (pts: Pt[], g: number): Track => {
  const t = [0]; const v0 = 30;
  for (let i = 1; i < pts.length; i++) {
    const ds = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const v = (y: number) => Math.sqrt(v0 * v0 + 2 * g * Math.max(0, y - Q1S[1]));
    t.push(t[i - 1] + ds / ((v(pts[i - 1][1]) + v(pts[i][1])) / 2));
  }
  return { pts, t };
};
// slow motion: pick g so the winner takes 3.6 s
const g1 = (() => {
  let lo = 1, hi = 1e6;
  for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (timeTrack(Q1_PATHS[0], m).t.at(-1)! > 3.6) lo = m; else hi = m; }
  return lo;
})();
export const Q1_TRACKS = Q1_PATHS.map((p) => timeTrack(p, g1));
export const Q1_FINISH = Q1_TRACKS.map((k) => k.t.at(-1)!);
export const trackPos = (k: Track, t: number): Pt => {
  if (t <= 0) return k.pts[0];
  if (t >= k.t.at(-1)!) return k.pts.at(-1)!;
  let lo = 0, hi = k.t.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (k.t[m] <= t) lo = m; else hi = m; }
  const u = (t - k.t[lo]) / (k.t[hi] - k.t[lo]);
  return [k.pts[lo][0] + (k.pts[hi][0] - k.pts[lo][0]) * u, k.pts[lo][1] + (k.pts[hi][1] - k.pts[lo][1]) * u];
};

// ---------- Q2: which hole shoots farthest? (Torricelli) ----------
// Bottle on the ground, water column H. Jet speed v = sqrt(2 g d) (d = depth below the surface),
// fall time sqrt(2 h / g) (h = hole height): range = 2 sqrt(d h), largest for the middle hole.
export const Q2_GROUND = 1166, Q2_WALL_X = 330, Q2_BX = 120, Q2_H = 560;
export const Q2_SURF = Q2_GROUND - Q2_H;
export const Q2_HOLES = [0.75, 0.5, 0.25].map((f) => Q2_H * f);        // heights above the ground: A top, B middle, C bottom
export const Q2_G = 1500;
export const Q2_ANSWER = 1;
export const q2Jet = (i: number) => { const h = Q2_HOLES[i], d = Q2_H - h, v = Math.sqrt(2 * Q2_G * d), tl = Math.sqrt((2 * h) / Q2_G); return { h, v, tl, range: v * tl, y0: Q2_GROUND - h }; };
/** Point on jet i, `a` seconds after the water left the hole. */
export const q2JetPt = (i: number, a: number): Pt => { const j = q2Jet(i), u = Math.min(a, j.tl); return [Q2_WALL_X + j.v * u, j.y0 + 0.5 * Q2_G * u * u]; };
export const Q2_OPEN = GO;
export const Q2_LAND = [0, 1, 2].map((i) => Q2_OPEN + q2Jet(i).tl);

// ---------- Q3: which tower falls? (centre of mass) ----------
export const Q3_GROUND = 1180, BW = 168, BH = 78;
export const Q3_TOWERS = [
  { cx: 165, offs: [0, 45, 78, 95] },     // A: looks shaky, but every upper stack's centre is over its support
  { cx: 460, offs: [0, -50, 34, -22] },   // B: stable
  { cx: 700, offs: [-45, -11, -22, 78] },    // C: the top block's centre is 16 px past the edge below -> it tips
];
export const Q3_ANSWER = 2;
export const Q3_TIP = GO + 0.2;
export type BlockState = { x: number; y: number; th: number };
/** Motion of the top block of tower C: pivots on the edge, then flies, then lands flat. One state per frame from Q3_TIP. */
export const Q3_FALL: BlockState[] = (() => {
  const T = Q3_TOWERS[2], g = 2600, dt = 1 / 240;
  const top = T.offs[3], sup = T.offs[2];
  const px = T.cx + sup + BW / 2, py = Q3_GROUND - 3 * BH;           // pivot: top-right corner of the support block
  let rx = T.cx + top - px, ry = -BH / 2;                             // centre relative to pivot (at rest)
  const r0x = rx, r0y = ry;
  const k2 = (BW * BW + BH * BH) / 12 + rx * rx + ry * ry;
  let th = 0, w = 0, mode = 0, x = 0, y = 0, vx = 0, vy = 0, settle = 0, landX = 0, landY = 0, landTh = 0;
  const out: BlockState[] = [];
  for (let s = 0; s < 240 * 4; s++) {
    if (mode === 0) {
      const c = Math.cos(th), sn = Math.sin(th);
      rx = r0x * c - r0y * sn; ry = r0x * sn + r0y * c;
      w += (g * rx / k2) * dt; th += w * dt;
      x = px + rx; y = py + ry;
      if (th > 0.75) { mode = 1; vx = -w * ry; vy = w * rx; }
    } else if (mode === 1) {
      vy += g * dt; x += vx * dt; y += vy * dt; th += w * dt;
      // lowest corner
      let low = -1e9;
      for (const [cx, cy] of [[-BW / 2, -BH / 2], [BW / 2, -BH / 2], [BW / 2, BH / 2], [-BW / 2, BH / 2]]) low = Math.max(low, y + cx * Math.sin(th) + cy * Math.cos(th));
      if (low >= Q3_GROUND) { mode = 2; landX = x; landY = y; landTh = th; }
    } else {
      settle = Math.min(1, settle + dt / 0.18);
      const tgt = Math.round(landTh / Math.PI) * Math.PI;              // settle lying flat
      const flatH = BH;
      const e = 1 - (1 - settle) ** 3;
      th = landTh + (tgt - landTh) * e; x = landX + 12 * e; y = landY + (Q3_GROUND - flatH / 2 - landY) * e;
    }
    if (s % 4 === 0) out.push({ x, y, th });
  }
  return out;
})();
export const Q3_LANDED = Q3_TIP + (() => { let i = 0; const a = Q3_FALL; while (i < a.length - 1 && !(a[i].y === a[i + 1].y && a[i].th === a[i + 1].th)) i++; return i / FPS; })();

/** Local time at which each question's answer is revealed. */
export const REVEAL = [GO + Q1_FINISH[Q1_ANSWER] + 0.15, Math.max(...Q2_LAND) + 0.35, Q3_LANDED + 0.1];
export const ANSWERS = [Q1_ANSWER, Q2_ANSWER, Q3_ANSWER];
export const QUESTIONS = ['Which ball wins?', 'Which shoots farthest?', 'Which one falls?'];
export const ANSWER_TEXT = ['A wins!', 'B wins!', 'C falls!'];
export const NOTE = ['', 'Pull the plugs', 'Same blocks'];
export const REASON = ['Curve = faster start', 'Best speed × fall time', 'Its center is past the edge'];
export const IQ_ROWS: [string, string, string][] = [['1 right', 'IQ 80', '#8A8A99'], ['2 right', 'IQ 100', '#2EC4FF'], ['3 right', 'IQ 120', '#FFD23F']];
