export const NS = 900, G0 = 1.0, G1 = 12.5, GA = 137.50776;
/** seeds placed by time t (gentle start, then faster as the rings get longer) */
export const seedsAt = (t: number) => { const u = Math.min(1, Math.max(0, (t - G0) / (G1 - G0))); return Math.floor(NS * u * u); };
const ss = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
/** the turning angle: golden, then nudged away, then back */
export const angleAt = (t: number) => GA + (135.0 - GA) * ss(14.0, 16.0, t) - (135.0 - GA) * ss(16.8, 18.4, t);
