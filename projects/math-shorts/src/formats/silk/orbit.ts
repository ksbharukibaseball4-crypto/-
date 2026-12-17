/** One long path of the Aizawa system (three lines of arithmetic), RK4. Everything on screen is points of this path. */
export const P = { a: 0.95, b: 0.7, c: 0.6, d: 3.5, e: 0.25, f: 0.1 };
export const DT = 0.01, M = 1_200_000;
let cache: Float32Array | null = null;
export const orbit = () => {
  if (cache) return cache;
  const { a, b, c, d, e, f } = P, out = new Float32Array(M * 3);
  let x = 0.1, y = 0, z = 0;
  const F = (x: number, y: number, z: number) => [(z - b) * x - d * y, d * x + (z - b) * y, c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + e * z) + f * z * x * x * x];
  const step = () => {
    const k1 = F(x, y, z), k2 = F(x + (DT / 2) * k1[0], y + (DT / 2) * k1[1], z + (DT / 2) * k1[2]);
    const k3 = F(x + (DT / 2) * k2[0], y + (DT / 2) * k2[1], z + (DT / 2) * k2[2]), k4 = F(x + DT * k3[0], y + DT * k3[1], z + DT * k3[2]);
    x += (DT / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += (DT / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); z += (DT / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
  };
  for (let i = 0; i < 5000; i++) step();
  for (let i = 0; i < M; i++) { step(); out[3 * i] = x; out[3 * i + 1] = y; out[3 * i + 2] = z; }
  cache = out; return out;
};
export const NG = 120000, STRIDE = 10, ADV = 5; // grains, spacing along the path, steps per frame
export const grainsAt = (t: number) => { const u = Math.min(1, Math.max(0, (t - 1) / 7)); return Math.floor(NG * u * u * (3 - 2 * u)); };
export const view = (t: number) => ({ th: 0.6 + 0.055 * t, ph: 1.15 - 0.12 * Math.sin(t * 0.25) });
export const TRACER = 777_777;
