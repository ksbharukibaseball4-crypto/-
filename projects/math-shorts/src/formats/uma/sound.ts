import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import D from './uma.json';

export const UMA_KEY = 'D';
/** Real peg contacts (thinned) as tiny glass ticks pitched by height; the finished sheep rings a chord. */
export const umaNotes = (): Note[] => {
  const k = UMA_KEY, n: Note[] = [];
  for (const [t, i] of D.hits as number[][]) {
    const [x, y] = (D.pegs as number[][])[i];
    n.push({ t, f: pentaFreq(k, 6, Math.floor((1200 - y) / 90) % 5), vel: 0.022, pan: (x - 540) / 700, inst: 'pop', dur: 0.1 });
  }
  const T = D.tdone + 0.4;
  [0, 2, 4, 5, 7].forEach((d, j) => n.push({ t: T + 0.1 * j, f: pentaFreq(k, 3 + Math.floor(d / 5), d % 5), vel: 0.18, pan: (j - 2) * 0.2, inst: j % 2 ? 'chime' : 'bell', dur: 4 }));
  n.push({ t: T + 1.0, f: pentaFreq(k, 5, 2), vel: 0.12, pan: 0.1, inst: 'chime', dur: 3 });
  return n;
};
