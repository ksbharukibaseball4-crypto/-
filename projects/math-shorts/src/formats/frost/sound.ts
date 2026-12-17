import { readFileSync } from 'node:fs';
import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { GROW_END, N, stickTime } from './timing';

export const FROST_KEY = 'D';
/** A soft note each time a particle sticks (thinned to ~8 a second); farther from the centre = higher. A chord at the end. */
export const frostNotes = (): Note[] => {
  const a = new Int16Array(readFileSync('public/data/dla.bin').buffer.slice(0)), rmax = a[2] / 10;
  const k = FROST_KEY, n: Note[] = [{ t: 0.3, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' }];
  let last = -1;
  for (let i = 1; i < N; i++) {
    const t = stickTime(i); if (t - last < 0.125) continue; last = t;
    const x = a[4 + 2 * i] / 10, y = a[5 + 2 * i] / 10, r = Math.hypot(x, y) / rmax;
    n.push({ t, f: pentaFreq(k, 4, Math.floor(r * 9)), vel: 0.09 + 0.05 * (1 - r), pan: Math.max(-0.8, Math.min(0.8, x / rmax)), inst: i % 3 ? 'pluck' : 'marimba', dur: 0.9 });
  }
  [0, 2, 4, 7, 9].forEach((d, j) => n.push({ t: GROW_END + 0.06 * j, f: pentaFreq(k, 4, d), vel: 0.22, pan: (j - 2) * 0.25, inst: 'bell', dur: 3 }));
  n.push({ t: GROW_END, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' });
  return n;
};
