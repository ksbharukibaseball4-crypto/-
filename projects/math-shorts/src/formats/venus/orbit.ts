// Earth and Venus on circular orbits (real periods and radii). A line joins them every few days;
// over 8 years (Earth 8 laps, Venus 13) the lines trace a five-petal rose.
export const P_E = 365.256, P_V = 224.701, R_E = 1, R_V = 0.7233, SYN = 1 / (1 / P_V - 1 / P_E);   // synodic ~583.9 d
export const DAYS = 8 * P_E;
export const START = 1.0, DRAW = 36, DUR = 41;           // the 8 years take 36 s
export const STEP = 4;                                  // days between lines
export const SX = 540, SY = 900, SCALE = 380;             // Sun position, px per AU
export const dayAt = (t: number) => Math.max(0, Math.min(DAYS, ((t - START) / DRAW) * DAYS));
export const timeOfDay = (d: number) => START + (d / DAYS) * DRAW;
const pos = (P: number, R: number, d: number): [number, number] => { const a = -Math.PI / 2 - (2 * Math.PI * d) / P; return [SX + SCALE * R * Math.cos(a), SY + SCALE * R * Math.sin(a)]; };
export const earth = (d: number) => pos(P_E, R_E, d);
export const venus = (d: number) => pos(P_V, R_V, d);
