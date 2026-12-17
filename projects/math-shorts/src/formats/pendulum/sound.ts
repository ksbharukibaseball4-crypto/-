import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { W } from '../../lib/safeZone';
import { DUR, N, START, period, bobX } from './wave';

export const PEND_KEY = 'Eb';
/** Each pendulum rings its own note every time it reaches the right end. Faster = higher. */
export const pendulumNotes = (): Note[] => {
  const n: Note[] = [{ t: 0, f: pentaFreq(PEND_KEY, 4, 0), vel: 0.35, pan: 0, inst: 'chime' }];
  for (let i = 0; i < N; i++) {
    for (let t = START; t < DUR - 1.2; t += period(i)) {
      const x = bobX(i, t);
      n.push({ t, f: pentaFreq(PEND_KEY, 4, i), vel: 0.12 + 0.01 * (N - i) * 0.3, pan: ((x / W) * 2 - 1) * 0.6, inst: i % 2 ? 'bell' : 'marimba', dur: 1.8 });
    }
  }
  return n;
};
