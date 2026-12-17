import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { FINAL, hops, lightAt } from './plan';

export const PRIMES_KEY = 'C';
export const primesNotes = (): Note[] => {
  const k = PRIMES_KEY, n: Note[] = [];
  Object.entries(lightAt).forEach(([p, t], i) => { n.push({ t, f: pentaFreq(k, 4, i), vel: 0.24, pan: 0, inst: 'bell', dur: 2.6 }); });
  hops.forEach((h) => n.push({ t: h.t1, f: pentaFreq(k, 5, Math.round(h.to / h.p) % 5), vel: 0.07, pan: -0.3 + (h.to / 29) * 0.6, inst: 'pluck', dur: 0.4 }));
  [0, 2, 4, 5, 7].forEach((d, j) => n.push({ t: FINAL + 0.07 * j, f: pentaFreq(k, 3 + (j > 2 ? 1 : 0), d), vel: 0.18, pan: (j - 2) * 0.2, inst: j ? 'chime' : 'bell', dur: 3.2 }));
  return n;
};
