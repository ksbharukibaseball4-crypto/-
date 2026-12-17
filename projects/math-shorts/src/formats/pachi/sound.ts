import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import D from './pachi.json';

export const PACHI_KEY = 'G';
/** Real nail contacts (thinned) as soft glassy ticks; each ball in the pocket rings a rising bell; the last one, a chord. */
export const pachiNotes = (): Note[] => {
  const k = PACHI_KEY, n: Note[] = [];
  let last = -1;
  for (const [t, i] of D.hits as number[][]) { if (t - last < 0.05) continue; last = t; const y = D.nails[i][1]; n.push({ t, f: pentaFreq(k, 6, Math.floor((1470 - y) / 190) % 5), vel: 0.03, pan: (D.nails[i][0] - 540) / 700, inst: 'pop', dur: 0.1 }); }
  const P = D.pockets as number[][];
  P.forEach(([t], i) => { n.push({ t, f: pentaFreq(k, 4, i * 2), vel: 0.24, pan: 0, inst: 'bell', dur: 3 }); n.push({ t: t + 0.12, f: pentaFreq(k, 5, i * 2), vel: 0.1, pan: 0, inst: 'chime', dur: 2 }); });
  const T = P[P.length - 1][0] + 0.15;
  [0, 2, 4, 5, 7, 9].forEach((d, j) => n.push({ t: T + 0.08 * j, f: pentaFreq(k, 3 + Math.floor(j / 3), d % 5 + (d >= 5 ? 0 : 0)), vel: 0.18, pan: (j - 2.5) * 0.18, inst: j % 2 ? 'chime' : 'bell', dur: 3.5 }));
  return n;
};
