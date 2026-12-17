import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { N, SYNC_T, TICKS } from './sim';

export const METRO_KEY = 'F';
/** Every tick is that metronome's own note: a scatter at first, one chord per beat once they agree. */
export const metroNotes = (): Note[] => {
  const k = METRO_KEY, n: Note[] = [{ t: 0, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' }];
  TICKS.forEach(({ t, i }) => {
    n.push({ t, f: pentaFreq(k, 4, i), vel: 0.13, pan: (i - (N - 1) / 2) * 0.3, inst: 'marimba', dur: 0.6 });
    n.push({ t, f: pentaFreq(k, 6, i), vel: 0.05, pan: (i - (N - 1) / 2) * 0.3, inst: 'pop', dur: 0.15 });
  });
  [0, 2, 4, 7].forEach((d, j) => n.push({ t: SYNC_T + 0.6 + 0.05 * j, f: pentaFreq(k, 4, d), vel: 0.22, pan: (j - 1.5) * 0.25, inst: 'bell', dur: 3 }));
  n.push({ t: SYNC_T + 0.6, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' });
  return n;
};
