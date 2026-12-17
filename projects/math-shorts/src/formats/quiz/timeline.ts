// "3 physics questions" quiz: timeline and deterministic physics (no randomness needed).
export type Pt = [number, number];
export const FPS = 60;
export const INTRO = 4, END = 6;
export type Block = { start: number; dur: number };
// each question: 0-2 s question, 2-5 s "Pause & guess 3-2-1", 5 s experiment starts, answer when it is decided
export const Q_DUR = [13, 13, 12];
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
// on-screen order: A straight, B cycloid (fastest), C steep drop then flat
export const Q1_PATHS: Pt[][] = [line(Q1S, Q1E), cycloid(), steep()];
export const Q1_ANSWER = 1;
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
  for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (timeTrack(Q1_PATHS[1], m).t.at(-1)! > 3.6) lo = m; else hi = m; }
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

// ---------- Q2: which rolls down first? (moment of inertia) ----------
// a = g sin(theta) / (1 + I / m r^2): solid ball 5/7, solid disc 2/3, hollow ring 1/2
export const Q2_KINDS = ['disc', 'ring', 'ball'] as const;     // A, B, C
export const Q2_NAMES = ['solid disc', 'hollow ring', 'solid ball'];
export const Q2_FACTOR = [2 / 3, 1 / 2, 5 / 7];
export const Q2_ANSWER = 2;
export const Q2_R = 40;
export const Q2_LANE = (i: number) => { const y0 = 665 + i * 195; return { a: [140, y0] as Pt, b: [890, y0 + 185] as Pt }; };
export const Q2_FINISH_X = 850;
const laneLen = (() => { const { a, b } = Q2_LANE(0); return Math.hypot(b[0] - a[0], b[1] - a[1]); })();
export const Q2_S0 = 70;
export const Q2_SEND = ((Q2_FINISH_X - Q2_LANE(0).a[0]) / (Q2_LANE(0).b[0] - Q2_LANE(0).a[0])) * laneLen;
const g2 = (2 * (Q2_SEND - Q2_S0)) / (Q2_FACTOR[2] * 3.8 * 3.8);   // the ball takes 3.8 s
export const q2s = (i: number, t: number) => Math.min(Q2_SEND, Q2_S0 + 0.5 * g2 * Q2_FACTOR[i] * Math.max(0, t) ** 2);
export const Q2_FINISH = Q2_FACTOR.map((f) => Math.sqrt((2 * (Q2_SEND - Q2_S0)) / (g2 * f)));
export const q2Pos = (i: number, s: number) => {
  const { a, b } = Q2_LANE(i); const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
  return { x: a[0] + ux * s + uy * Q2_R, y: a[1] + uy * s - ux * Q2_R, rot: s / Q2_R };
};

// ---------- Q3: cut the string, where does it fly? (circular motion, seen from above) ----------
export const Q3P: Pt = [430, 800], Q3R = 210, Q3_OMEGA = (2 * Math.PI) / 1.5;
export const Q3_CUT = 5.6;                      // local time of the cut: the ball is at the bottom, moving right
export const Q3_ANSWER = 0;
export const q3Ball = (t: number): Pt => {
  if (t < Q3_CUT) { const a = Math.PI / 2 + Q3_OMEGA * (Q3_CUT - t); return [Q3P[0] + Q3R * Math.cos(a), Q3P[1] + Q3R * Math.sin(a)]; }
  return [Q3P[0] + Q3_OMEGA * Q3R * (t - Q3_CUT), Q3P[1] + Q3R];
};
export const Q3_DECIDE = Q3_CUT + 0.55;

/** Local time at which each question's answer is revealed. */
export const REVEAL = [GO + Q1_FINISH[Q1_ANSWER] + 0.15, GO + Q2_FINISH[Q2_ANSWER] + 0.15, Q3_DECIDE];
export const ANSWERS = [Q1_ANSWER, Q2_ANSWER, Q3_ANSWER];
export const QUESTIONS = ['Which ball wins?', 'Which rolls down first?', 'Cut it. Where does it fly?'];
export const ANSWER_TEXT = ['B wins!', 'C wins!', 'A!'];
export const NOTE = ['', 'Same mass, same size', 'Seen from above'];
export const REASON = ['Curve = faster start', 'Mass near center = faster', 'It keeps going straight'];
export const IQ_ROWS: [string, string, string][] = [['1 right', 'IQ 80', '#8A8A99'], ['2 right', 'IQ 100', '#2EC4FF'], ['3 right', 'IQ 120', '#FFD23F']];
