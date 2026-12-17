import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { FPS, GAMMA, NP, REL, THETA } from './sim';

export const PWAVE_KEY = 'C';
/** each pendulum rings its own note each time it turns round at the near end */
export const pwaveNotes = (): Note[] => {
  const k = PWAVE_KEY, n: Note[] = [];
  for (let f = 2; f < THETA.length; f++) for (let i = 0; i < NP; i++) {
    const a = THETA[f - 2][i], b = THETA[f - 1][i], c = THETA[f][i];
    if (b < a && b <= c && b < 0 && f / FPS > REL + 0.1) n.push({ t: (f - 1) / FPS, f: pentaFreq(k, 4 + Math.floor(i / 5), i % 5), vel: 0.045, pan: (i / (NP - 1) - 0.5) * 1.2, inst: 'pluck', dur: 0.5 });
  }
  n.push({ t: REL, f: pentaFreq(k, 3, 0), vel: 0.2, pan: 0, inst: 'bell', dur: 3 });
  [0, 2, 4, 5, 7].forEach((d, j) => n.push({ t: REL + GAMMA + 0.05 * j, f: pentaFreq(k, 3 + Math.floor(d / 5), d % 5), vel: 0.18, pan: (j - 2) * 0.2, inst: j ? 'chime' : 'bell', dur: 3.5 }));
  return n;
};
