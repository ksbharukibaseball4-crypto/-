// Tautochrone: on an upside-down cycloid, a ball released from any height reaches the bottom in the same time.
// Arc length from the bottom s = 4R sin(th/2); motion is exactly s(t) = s0 cos(w t), w = sqrt(g / 4R).
export const R = 110, NB = 7, GAP = 68, CX = 540, BOTTOM0 = 820;
export const START = 1.5, QUARTER = 2.5, DUR = 36;       // release, time to reach the bottom (s), length
export const W_ = Math.PI / 2 / QUARTER;
export const bottomY = (k: number) => BOTTOM0 + k * GAP;
export const TH0 = Array.from({ length: NB }, (_, k) => -(0.3 + (0.65 * k) / (NB - 1)) * Math.PI);   // start angles (left side)
export const pt = (k: number, th: number): [number, number] => [CX + R * (th + Math.sin(th)), bottomY(k) - R * (1 - Math.cos(th))];
export const ballTh = (k: number, t: number) => {
  const s0 = 4 * R * Math.sin(TH0[k] / 2), s = s0 * Math.cos(W_ * Math.max(0, t - START));
  return 2 * Math.asin(Math.max(-1, Math.min(1, s / (4 * R))));
};
/** times the balls pass the bottom (all together) */
export const ARRIVALS = Array.from({ length: 40 }, (_, i) => START + QUARTER * (2 * i + 1)).filter((t) => t < DUR - 1);
export const TURNS = Array.from({ length: 40 }, (_, i) => START + QUARTER * 2 * (i + 1)).filter((t) => t < DUR - 1);
