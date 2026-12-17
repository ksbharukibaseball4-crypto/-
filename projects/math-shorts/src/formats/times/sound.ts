import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { DRAW0, DRAW1, K0, N, arrivals } from './plan';

export const TIMES_KEY = 'G';
export const timesNotes = (): Note[] => {
  const k = TIMES_KEY, n: Note[] = [{ t: 0.3, f: pentaFreq(k, 3, 0), vel: 0.22, pan: 0, inst: 'bell', dur: 3 }];
  for (let i = 0; i < N; i += 8) { const t = DRAW0 + ((DRAW1 - DRAW0) * i) / N; n.push({ t, f: pentaFreq(k, 4 + Math.floor(i / 80), Math.floor(i / 16) % 5), vel: 0.07, pan: Math.sin((i / N) * 2 * Math.PI) * 0.6, inst: 'pluck', dur: 0.5 }); }
  n.push({ t: DRAW1 + 0.1, f: pentaFreq(k, 4, 0), vel: 0.22, pan: 0, inst: 'bell', dur: 3 });
  arrivals().forEach(([t, m], j) => { [0, 2, 4].forEach((d, q) => n.push({ t: t + 0.05 * q, f: pentaFreq(k, 4 + (j > 2 ? 1 : 0), (d + j) % 5), vel: 0.16, pan: (q - 1) * 0.3, inst: q ? 'chime' : 'bell', dur: 2.5 })); void m; });
  [0, 2, 4, 5, 7].forEach((d, j) => n.push({ t: 18.2 + 0.08 * j, f: pentaFreq(k, 3 + Math.floor(d / 5), d % 5), vel: 0.16, pan: (j - 2) * 0.2, inst: j ? 'chime' : 'bell', dur: 3 }));
  void K0;
  return n;
};
