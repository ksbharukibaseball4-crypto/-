import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { ARRIVALS, NB, START, TURNS } from './curve';

export const TAUTO_KEY = 'G';
/** All balls arrive together: one rich chord at each arrival, a softer chord where they turn round. */
export const tautoNotes = (): Note[] => {
  const k = TAUTO_KEY, n: Note[] = [{ t: 0, f: pentaFreq(k, 4, 0), vel: 0.4, pan: 0, inst: 'chime' }];
  n.push({ t: START, f: pentaFreq(k, 5, 0), vel: 0.25, pan: -0.3, inst: 'bell' });
  ARRIVALS.forEach((t, i) => {
    for (let b = 0; b < NB; b++) n.push({ t: t + 0.012 * b, f: pentaFreq(k, 4, b + (i % 3)), vel: 0.16, pan: (b - 3) * 0.12, inst: b % 2 ? 'bell' : 'chime' });
    n.push({ t, f: pentaFreq(k, 3, i % 5), vel: 0.3, pan: 0, inst: 'chime' });
  });
  TURNS.forEach((t, i) => { for (let b = 0; b < NB; b += 2) n.push({ t: t + 0.03 * b, f: pentaFreq(k, 5, b + (i % 2) * 2), vel: 0.06, pan: (i % 2 ? 1 : -1) * 0.4, inst: 'marimba' }); });
  return n;
};
