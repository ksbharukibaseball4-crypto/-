import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import D from './walks.json';

export const WALK_KEY = 'Eb';
const ending = (k: string, T: number): Note[] => [0, 2, 4, 7].map((d, j) => ({ t: T + 0.12 * j, f: pentaFreq(k, 3 + Math.floor(d / 5), d % 5), vel: 0.13, pan: (j - 1.5) * 0.2, inst: j % 2 ? 'chime' : 'bell', dur: 3.5 }));
/** grass: a tiny glass ping when a dew drop really passes the eye; lookup: chime when a mote drifts past overhead (thinned) */
const passes = (ev: number[][], oct: number, vel: number, gap: number): Note[] => {
  const k = WALK_KEY, n: Note[] = []; let last = -1;
  for (const [t, pan, deg] of ev) { if (t - last < gap || t > 18.5) continue; last = t; n.push({ t, f: pentaFreq(k, oct + (deg % 2), deg), vel, pan: pan * 0.8, inst: 'chime', dur: 2 }); }
  return n;
};
export const grassNotes = (): Note[] => [...passes(D.grass as number[][], 6, 0.08, 0.3), ...ending(WALK_KEY, 18.4)];
export const lookupNotes = (): Note[] => [...passes(D.lookup as number[][], 5, 0.07, 0.35), ...ending(WALK_KEY, 18.4)];
/** tower: a soft tick on every real step (6.2 steps/s, then faster), a bell each full turn of the stair, rising */
export const towerNotes = (): Note[] => {
  const k = WALK_KEY, n: Note[] = [];
  let prev = 15;
  for (let f = 1; f < 1150; f++) { const t = f / 60, i = 15 + 6.2 * t + 0.25 * Math.max(0, t - 15) ** 2; if (Math.floor(i) !== Math.floor(prev)) n.push({ t, f: pentaFreq(k, 4, 0), vel: 0.02, pan: Math.sin(i * 0.19) * 0.5, inst: 'pop', dur: 0.08 }); prev = i; }
  for (const [t, , turn] of D.tower as number[][]) n.push({ t, f: pentaFreq(k, 4, turn * 2), vel: 0.18, pan: 0, inst: 'bell', dur: 3 });
  return [...n, ...ending(k, 18.4)];
};
