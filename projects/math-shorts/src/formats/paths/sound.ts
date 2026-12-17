import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { CURVE_AT, M, endOf, landTime, startTime } from './walk';

export const PATHS_KEY = 'C';
/** The first walkers tick softly as they go; every landing rings by where it lands (thinned to ~9 a second). Chord with the curve. */
export const pathsNotes = (): Note[] => {
  const k = PATHS_KEY, n: Note[] = [{ t: 0.3, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' }];
  for (let i = 0; i < 6; i++) n.push({ t: startTime(i), f: pentaFreq(k, 5, 0), vel: 0.07, pan: 0, inst: 'pop', dur: 0.2 });
  let last = -1;
  for (let i = 0; i < M; i++) {
    const t = landTime(i); if (t - last < 0.11) continue; last = t;
    const e = endOf(i);
    n.push({ t, f: pentaFreq(k, 4, Math.round(4 + e / 3)), vel: i < 6 ? 0.18 : 0.09, pan: Math.max(-0.8, Math.min(0.8, e / 16)), inst: i < 6 ? 'marimba' : 'pluck', dur: 0.9 });
  }
  [0, 2, 4, 7, 9].forEach((d, j) => n.push({ t: CURVE_AT + 0.06 * j, f: pentaFreq(k, 4, d), vel: 0.22, pan: (j - 2) * 0.25, inst: 'bell', dur: 3 }));
  n.push({ t: CURVE_AT, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' });
  return n;
};
