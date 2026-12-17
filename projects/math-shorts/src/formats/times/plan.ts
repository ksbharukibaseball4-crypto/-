/** Times table on a circle: point i joined to point k*i (mod N). */
export const N = 240, DRAW0 = 1.0, DRAW1 = 6.0, K0 = 2, K1 = 5, M0 = 6.6, M1 = 17.4;
/** multiplier at time t: rests a moment on each whole number, glides between them */
export const mult = (t: number) => {
  if (t <= M0) return K0;
  if (t >= M1) return K1;
  const x = ((t - M0) / (M1 - M0)) * (K1 - K0), n = Math.floor(x), f = x - n;
  const s = f < 0.35 ? 0 : f > 0.95 ? 1 : (() => { const u = (f - 0.35) / 0.6; return u * u * (3 - 2 * u); })();
  return K0 + n + s;
};
/** time at which the multiplier reaches each whole number */
export const arrivals = () => { const out: [number, number][] = []; for (let k = K0 + 1; k <= K1; k++) out.push([M0 + ((k - K0 - 1 + 0.95) / (K1 - K0)) * (M1 - M0), k]); return out; };
