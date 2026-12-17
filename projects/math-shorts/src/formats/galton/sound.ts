import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { BALLS, CURVE_AT, ROWS, binX, landTime } from './board';
import { W } from '../../lib/safeZone';

export const GALTON_KEY = 'C';
/** Every 3rd ball rings as it lands; its bin picks the note, so the centre notes come up most often. */
export const galtonNotes = (): Note[] => {
  const k = GALTON_KEY, n: Note[] = [{ t: 0, f: pentaFreq(k, 4, 0), vel: 0.4, pan: 0, inst: 'chime' }];
  BALLS.forEach((b, i) => { if (i % 3) return; n.push({ t: landTime(b), f: pentaFreq(k, 4, b.bin), vel: 0.08 + 0.04 * Math.sin(i), pan: ((binX(b.bin) / W) * 2 - 1) * 0.7, inst: i % 2 ? 'pluck' : 'marimba', dur: 1.2 }); });
  void ROWS;
  n.push({ t: CURVE_AT, f: pentaFreq(k, 3, 0), vel: 0.4, pan: 0, inst: 'chime' });
  [0, 2, 3, 6].forEach((d, j) => n.push({ t: CURVE_AT + 0.03 * j, f: pentaFreq(k, 4, d), vel: 0.32, pan: (j - 1.5) * 0.25, inst: 'chime' }));
  for (let j = 0; j < 9; j++) n.push({ t: CURVE_AT + 0.5 + 0.2 * j, f: pentaFreq(k, 5, j), vel: 0.1, pan: Math.sin(j) * 0.5, inst: 'bell', dur: 2 });
  return n;
};
