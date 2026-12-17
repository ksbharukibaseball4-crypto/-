import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { CROSSINGS, EJECT_T, NUDGE, PASSES } from './orbit';

export const THREE_KEY = 'D';
/** Dance: a bell each time a star crosses the middle of the eight. After the nudge: close passes ring louder the closer they are. */
export const threeNotes = (): Note[] => {
  const k = THREE_KEY, n: Note[] = [{ t: 0, f: pentaFreq(k, 3, 0), vel: 0.35, pan: 0, inst: 'chime' }];
  CROSSINGS.forEach(({ t, i }, m) => {
    n.push({ t, f: pentaFreq(k, 4, [0, 2, 4][i] + (m % 2) * 1), vel: 0.18, pan: (i - 1) * 0.4, inst: 'bell', dur: 2.5 });
    if (m % 3 === 0) n.push({ t, f: pentaFreq(k, 3, [0, 2, 4][i]), vel: 0.1, pan: 0, inst: 'chime' });
  });
  n.push({ t: NUDGE, f: pentaFreq(k, 2, 0), vel: 0.45, pan: 0, inst: 'chime' }, { t: NUDGE, f: pentaFreq(k, 5, 1), vel: 0.18, pan: -0.3, inst: 'pluck' });
  PASSES.forEach(({ t, i, j, r }, m) => {
    const v = Math.min(0.42, 0.05 / Math.max(r, 0.04));
    n.push({ t, f: pentaFreq(k, 4, i + j + (m % 3)), vel: v, pan: (i + j - 2) * 0.3, inst: 'chime' });
    n.push({ t: t + 0.02, f: pentaFreq(k, 5, i + j + 2), vel: v * 0.6, pan: -(i + j - 2) * 0.3, inst: 'marimba' });
  });
  for (let m = 0; m < 5; m++) n.push({ t: EJECT_T + 0.35 * m, f: pentaFreq(k, 5, 4 - m), vel: 0.16 * (1 - m * 0.15), pan: 0.6 - 0.2 * m, inst: 'bell', dur: 3 });
  [0, 2, 4, 7].forEach((dg, m) => n.push({ t: 33.5 + 0.04 * m, f: pentaFreq(k, 4, dg), vel: 0.22, pan: (m - 1.5) * 0.25, inst: 'chime' }));
  return n;
};
