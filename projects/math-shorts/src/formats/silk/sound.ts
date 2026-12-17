import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { ADV, TRACER, orbit } from './orbit';

export const SILK_KEY = 'Eb';
/** a gold tracer grain rides the path; each time it tops a loop (a peak of z) it rings, pitched by how high it went */
export const silkNotes = (): Note[] => {
  const k = SILK_KEY, n: Note[] = [{ t: 0.5, f: pentaFreq(k, 3, 0), vel: 0.2, pan: 0, inst: 'bell', dur: 4 }], O = orbit();
  let last = -1;
  for (let f = 2; f < 1200; f++) {
    const z = (g: number) => O[3 * (TRACER + g * ADV) + 2], a = z(f - 2), b = z(f - 1), c = z(f);
    const t = (f - 1) / 60; if (t < 2 || !(b > a && b >= c) || t - last < 0.18) continue; last = t;
    const deg = Math.max(0, Math.min(9, Math.round((b + 0.4) * 5)));
    n.push({ t, f: pentaFreq(k, 4 + Math.floor(deg / 5), deg % 5), vel: 0.07, pan: Math.sin(t) * 0.5, inst: 'chime', dur: 1.6 });
  }
  [0, 2, 4, 7].forEach((d, j) => n.push({ t: 8.2 + 0.08 * j, f: pentaFreq(k, 3 + Math.floor(d / 5), d % 5), vel: 0.16, pan: (j - 1.5) * 0.25, inst: 'bell', dur: 4 }));
  [0, 2, 4, 5, 7].forEach((d, j) => n.push({ t: 17.6 + 0.09 * j, f: pentaFreq(k, 3 + Math.floor(d / 5), d % 5), vel: 0.15, pan: (j - 2) * 0.2, inst: j ? 'chime' : 'bell', dur: 3 }));
  return n;
};
