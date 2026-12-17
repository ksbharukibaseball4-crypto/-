import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { W } from '../../lib/safeZone';
import { ARM, COUNT, DUR, FPS, PX, START, angles } from './sim';

export const CHAOS_KEY = 'F';
/** 15 of the pendulums each ring their own note when the lower arm swings through the bottom.
 *  While they move as one this is a single chord; after they split it becomes a shimmer. */
export const chaosNotes = (): Note[] => {
  const a = angles(), n: Note[] = [{ t: 0, f: pentaFreq(CHAOS_KEY, 4, 0), vel: 0.35, pan: 0, inst: 'chime' }];
  const reps = Array.from({ length: 15 }, (_, k) => Math.round((k * (COUNT - 1)) / 14));
  reps.forEach((i, k) => {
    let last = -1;
    for (let f = START * FPS + 1; f < (DUR - 1.2) * FPS; f++) {
      const p = a[((f - 1) * COUNT + i) * 2 + 1], q = a[(f * COUNT + i) * 2 + 1];
      const crossed = Math.floor((p + Math.PI) / (2 * Math.PI)) !== Math.floor((q + Math.PI) / (2 * Math.PI)) || (Math.sin(p) * Math.sin(q) < 0 && Math.cos(q) > 0);
      if (crossed && f / FPS - last > 0.12) {
        last = f / FPS;
        const sp = Math.min(1, Math.abs(q - p) * FPS / 12);
        const x = PX + ARM * (Math.sin(a[(f * COUNT + i) * 2]) + Math.sin(q));
        n.push({ t: f / FPS, f: pentaFreq(CHAOS_KEY, 4, k), vel: 0.06 + 0.1 * sp, pan: ((x / W) * 2 - 1) * 0.6, inst: k % 2 ? 'bell' : 'marimba', dur: 1.8 });
      }
    }
  });
  return n;
};
