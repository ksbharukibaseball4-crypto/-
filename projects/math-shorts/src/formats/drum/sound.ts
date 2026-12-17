import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import D from './drum.json';

export const DRUM_KEY = 'F';
/** Soft clatter from real collisions (thinned), a bell in the ball's colour each time one drops out. */
export const drumNotes = (): Note[] => {
  const k = DRUM_KEY, n: Note[] = [{ t: 0.3, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' }];
  let last = -1;
  for (const t of D.hits) { if (t - last < 0.09) continue; last = t; n.push({ t, f: pentaFreq(k, 6, Math.floor(t * 7) % 5), vel: 0.035, pan: Math.sin(t * 3) * 0.6, inst: 'pop', dur: 0.12 }); }
  D.exits.forEach(([t, , c], i) => { n.push({ t, f: pentaFreq(k, 4, [0, 2, 4][c] + (i % 2) * 5), vel: 0.22, pan: 0, inst: 'bell', dur: 2.5 }); n.push({ t: t + 0.25, f: pentaFreq(k, 3, [0, 2, 4][c]), vel: 0.1, pan: 0, inst: 'marimba', dur: 1 }); });
  [0, 2, 4, 7].forEach((d, j) => n.push({ t: 18.6 + 0.06 * j, f: pentaFreq(k, 4, d), vel: 0.2, pan: (j - 1.5) * 0.25, inst: 'chime', dur: 3 }));
  return n;
};
