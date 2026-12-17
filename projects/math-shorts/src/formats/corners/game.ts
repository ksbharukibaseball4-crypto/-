// Chaos game: from a point, pick one of three corners at random and jump halfway there. Repeat.
export const DUR = 20, START = 1, FPS = 60, TOTAL = 60000, END_GROW = 16.5;
export const CX = 540, R = 430;
export const V: [number, number][] = [0, 1, 2].map((k) => [CX + R * Math.cos(-Math.PI / 2 + (k * 2 * Math.PI) / 3), 1000 + R * Math.sin(-Math.PI / 2 + (k * 2 * Math.PI) / 3)]);
let s = 2026;
const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** jump i lands at P[i] after choosing corner C[i]; P[0] is the start (inside, near the middle) */
export const P = new Float32Array(2 * (TOTAL + 1)), C = new Uint8Array(TOTAL + 1);
P[0] = CX + 60; P[1] = 900;
for (let i = 1; i <= TOTAL; i++) { const k = Math.floor(rnd() * 3); C[i] = k; P[2 * i] = (P[2 * i - 2] + V[k][0]) / 2; P[2 * i + 1] = (P[2 * i - 1] + V[k][1]) / 2; }
const K = Math.log(TOTAL + 1) / (END_GROW - START);
/** number of jumps made by time t (continuous): slow at first, then exponentially faster */
export const jumpsAt = (t: number) => (t <= START ? 0 : Math.min(TOTAL, Math.exp(K * (t - START)) - 1));
/** time of jump i */
export const jumpTime = (i: number) => START + Math.log(i + 1) / K;
