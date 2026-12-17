import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { PING, spacing, visible } from './params';

export const LOTTO_KEY = 'Eb';
/** A chime each time the number of tickets on screen passes a power of ten; a low chord when the winner is shown. */
export const lottoNotes = (): Note[] => {
  const k = LOTTO_KEY, n: Note[] = [{ t: 0.4, f: pentaFreq(k, 5, 0), vel: 0.22, pan: 0, inst: 'bell', dur: 3 }];
  let p = Math.floor(Math.log10(visible(spacing(0))));
  for (let f = 0; f < 1200; f++) {
    const t = f / 60, q = Math.floor(Math.log10(visible(spacing(t)) + 0.5));
    if (q > p) { p = q; n.push({ t, f: pentaFreq(k, 4, q - 2), vel: 0.2, pan: ((q % 3) - 1) * 0.3, inst: 'chime', dur: 2.5 }); n.push({ t: t + 0.12, f: pentaFreq(k, 5, q - 2), vel: 0.08, pan: 0, inst: 'pluck', dur: 1 }); }
  }
  [0, 2, 4, 5, 7].forEach((d, j) => n.push({ t: PING + 0.07 * j, f: pentaFreq(k, 3 + (j > 2 ? 1 : 0), d), vel: 0.2, pan: (j - 2) * 0.2, inst: j ? 'chime' : 'bell', dur: 3 }));
  return n;
};
