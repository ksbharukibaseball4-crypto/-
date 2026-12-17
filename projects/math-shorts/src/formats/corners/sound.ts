import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { C, END_GROW, jumpTime } from './game';

export const CORNERS_KEY = 'Eb';
/** Each corner has its own note. Early jumps ring one by one; as they blur into a stream, a thinned shimmer; a chord when the pattern is done. */
export const cornersNotes = (): Note[] => {
  const k = CORNERS_KEY, n: Note[] = [{ t: 0.2, f: pentaFreq(k, 4, 0), vel: 0.2, pan: -0.5, inst: 'chime' }, { t: 0.4, f: pentaFreq(k, 4, 2), vel: 0.2, pan: 0.5, inst: 'chime' }, { t: 0.6, f: pentaFreq(k, 4, 4), vel: 0.2, pan: 0, inst: 'chime' }];
  const deg = [0, 2, 4], pan = [0, 0.6, -0.6];
  let last = -1;
  for (let i = 1; i < 60000; i++) {
    const t = jumpTime(i); if (t > END_GROW) break;
    const gap = t - last;
    if (gap < 0.11) continue; // at most ~9 notes a second
    last = t;
    const fast = i > 40;
    n.push({ t, f: pentaFreq(k, fast ? 5 + (i % 2) : 4, deg[C[i]] + (fast ? i % 3 : 0)), vel: fast ? 0.07 : 0.16, pan: pan[C[i]], inst: fast ? 'pluck' : 'marimba', dur: fast ? 0.5 : 1.2 });
  }
  [0, 2, 4, 7, 9].forEach((d, j) => n.push({ t: END_GROW + 0.06 * j, f: pentaFreq(k, 4, d), vel: 0.22, pan: (j - 2) * 0.25, inst: 'bell', dur: 3 }));
  n.push({ t: END_GROW, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' });
  return n;
};
