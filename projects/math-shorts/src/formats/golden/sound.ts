import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { G1, seedsAt } from './plan';

export const GOLDEN_KEY = 'D';
export const goldenNotes = (): Note[] => {
  const k = GOLDEN_KEY, n: Note[] = [{ t: 0.4, f: pentaFreq(k, 3, 0), vel: 0.2, pan: 0, inst: 'bell', dur: 3 }];
  let last = 0, lt = -1;
  for (let f = 0; f <= G1 * 60; f++) { const t = f / 60, c = seedsAt(t); if (c > last && t - lt > 0.11) { lt = t; const a = c * 137.50776 * Math.PI / 180; n.push({ t, f: pentaFreq(k, 4 + Math.floor(Math.sqrt(c) / 12), (c * 8) % 21 % 5), vel: 0.06, pan: Math.cos(a) * 0.6, inst: 'pluck', dur: 0.5 }); } last = c; }
  [0, 2, 4].forEach((d, j) => n.push({ t: G1 + 0.15 + 0.07 * j, f: pentaFreq(k, 4, d), vel: 0.2, pan: (j - 1) * 0.3, inst: j ? 'chime' : 'bell', dur: 3 }));
  n.push({ t: 14.2, f: pentaFreq(k, 3, 1), vel: 0.14, pan: 0, inst: 'marimba', dur: 1.5 }); n.push({ t: 15.2, f: pentaFreq(k, 3, 0), vel: 0.12, pan: 0, inst: 'marimba', dur: 1.5 });
  [0, 2, 4, 5, 7].forEach((d, j) => n.push({ t: 18.4 + 0.08 * j, f: pentaFreq(k, 3 + Math.floor(d / 5), d % 5), vel: 0.18, pan: (j - 2) * 0.2, inst: j ? 'chime' : 'bell', dur: 3 }));
  return n;
};
