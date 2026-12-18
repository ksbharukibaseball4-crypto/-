import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import D from './forest.json';

export const FOREST_KEY = 'F';
/** A soft chime whenever the walker really passes close to a floating mote (thinned); a chord on entering the light. */
export const forestNotes = (): Note[] => {
  const k = FOREST_KEY, n: Note[] = [];
  let last = -1;
  for (const [t, pan, deg] of D.chimes as number[][]) {
    if (t - last < 0.32 || t > 18.6) continue; last = t;
    n.push({ t, f: pentaFreq(k, 5 + (deg % 2), deg), vel: 0.07, pan: pan * 0.8, inst: 'chime', dur: 2.2 });
  }
  [0, 2, 4, 5, 7].forEach((d, j) => n.push({ t: 18.9 + 0.12 * j, f: pentaFreq(k, 3 + Math.floor(d / 5), d % 5), vel: 0.16, pan: (j - 2) * 0.2, inst: j % 2 ? 'chime' : 'bell', dur: 4 }));
  return n;
};
