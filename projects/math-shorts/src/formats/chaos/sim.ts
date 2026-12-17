// Double pendulums (equal masses and arms), integrated with RK4 at 240 Hz, sampled at 60 fps.
// All start at the same angles except for a tiny offset per pendulum, so they move as one and then split (chaos).
export const COUNT = 300, START = 1.0, DUR = 40, FPS = 60;
export const TH0 = 2.35, DELTA = 1e-11;          // starting angle (rad) and offset between neighbours
const G = 9.81, L = 1;
type S = [number, number, number, number];       // th1, th2, w1, w2
const deriv = ([a, b, w1, w2]: S): S => {
  const d = a - b, den = 3 - Math.cos(2 * d);
  const dw1 = (-3 * G * Math.sin(a) - G * Math.sin(a - 2 * b) - 2 * Math.sin(d) * (w2 * w2 * L + w1 * w1 * L * Math.cos(d))) / (L * den);
  const dw2 = (2 * Math.sin(d) * (2 * w1 * w1 * L + 2 * G * Math.cos(a) + w2 * w2 * L * Math.cos(d))) / (L * den);
  return [w1, w2, dw1, dw2];
};
const rk4 = (s: S, h: number): S => {
  const k1 = deriv(s), k2 = deriv(s.map((v, i) => v + (h / 2) * k1[i]) as S), k3 = deriv(s.map((v, i) => v + (h / 2) * k2[i]) as S), k4 = deriv(s.map((v, i) => v + h * k3[i]) as S);
  return s.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as S;
};
let cache: Float64Array | null = null;
/** angles[(frame * COUNT + i) * 2 + {0,1}] */
export const angles = () => {
  if (cache) return cache;
  const frames = DUR * FPS, out = new Float64Array(frames * COUNT * 2), per = 4, h = 1 / (FPS * per);
  for (let i = 0; i < COUNT; i++) {
    let s: S = [TH0 + i * DELTA, TH0 + i * DELTA, 0, 0];
    for (let f = 0; f < frames; f++) {
      out[(f * COUNT + i) * 2] = s[0]; out[(f * COUNT + i) * 2 + 1] = s[1];
      if (f / FPS >= START) for (let k = 0; k < per; k++) s = rk4(s, h);
    }
  }
  return (cache = out);
};
export const PX = 540, PY = 900, ARM = 190;   // pivot and arm length on screen (px)
