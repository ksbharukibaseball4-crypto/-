import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import D from './round1.json';

export const SAMEDROP_KEY = 'D';
/** Each of the three balls rings on every peg it hits: one sound while together, three rhythms after they part. */
export const samedropNotes = (): Note[] => {
  const k = SAMEDROP_KEY, n: Note[] = [{ t: 0.3, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' }];
  (D.hits1 as number[][][]).forEach((ev, b) => ev.forEach(([t, j]) => n.push({ t, f: pentaFreq(k, 4, [0, 2, 4][b] + (j % 3)), vel: 0.14, pan: (b - 1) * 0.6, inst: b === 1 ? 'marimba' : 'pluck', dur: 0.7 })));
  let last = -1;
  for (let i = 0; i < D.N2; i++) { const t = D.T2 + i * D.GAP2 + 1.2; if (t - last < 0.2) continue; last = t; n.push({ t, f: pentaFreq(k, 5, i % 5), vel: 0.05, pan: Math.sin(i) * 0.6, inst: 'pop', dur: 0.2 }); }
  [0, 2, 4, 7].forEach((d, j) => n.push({ t: 17.5 + 0.06 * j, f: pentaFreq(k, 4, d), vel: 0.2, pan: (j - 1.5) * 0.25, inst: 'bell', dur: 3 }));
  return n;
};
