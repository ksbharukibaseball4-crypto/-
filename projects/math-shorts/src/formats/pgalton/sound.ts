import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import E from './events.json';

export const PGALTON_KEY = 'G';
/** Real peg hits (thinned to ~12 a second, lower rows lower), landings by bin, a chord with the curve. */
export const pgaltonNotes = (curveAt: number): Note[] => {
  const k = 'G', n: Note[] = [{ t: 0.3, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' }];
  let last = -1;
  for (const [t, row] of E.hits) { if (t - last < 0.08) continue; last = t; n.push({ t, f: pentaFreq(k, 5, 7 - Math.floor(row / 2)), vel: 0.05, pan: 0, inst: 'pop', dur: 0.15 }); }
  last = -1;
  for (const [t, , bin] of E.lands) { if (t - last < 0.15) continue; last = t; n.push({ t, f: pentaFreq(k, 4, bin - 3), vel: 0.1, pan: ((bin - 7.5) / 8) * 0.7, inst: 'marimba', dur: 0.8 }); }
  [0, 2, 4, 7, 9].forEach((d, j) => n.push({ t: curveAt + 0.06 * j, f: pentaFreq(k, 4, d), vel: 0.22, pan: (j - 2) * 0.25, inst: 'bell', dur: 3 }));
  n.push({ t: curveAt, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' });
  return n;
};
