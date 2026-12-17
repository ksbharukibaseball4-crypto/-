import { readFileSync } from 'node:fs';
import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { FEED_END, FPS, GUIDE_AT } from './params';

export const SAND_KEY = 'G';
/** Every 3rd grain rings softly when it comes to rest; its resting height picks the note. A chord when the slope guide appears. */
export const sandNotes = (): Note[] => {
  const a = new Int16Array(readFileSync('public/data/sand.bin').buffer.slice(0)), N = a[0], F = a[1], fr = a.subarray(4 + N);
  const k = SAND_KEY, n: Note[] = [{ t: 0, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' }];
  for (let i = 0; i < N; i += 3) {
    let born = -1;
    for (let f = 1; f < F; f++) {
      const y = fr[f * 2 * N + 2 * i + 1], y0 = fr[(f - 1) * 2 * N + 2 * i + 1];
      if (y === -32768) continue;
      if (born < 0) born = f;
      if (f - born > 20 && Math.abs(y - y0) < 2) { // at rest
        const x = fr[f * 2 * N + 2 * i] / 100, h = y / 100;
        n.push({ t: f / FPS, f: pentaFreq(k, 4, Math.floor(h / 2.5)), vel: 0.07 + 0.03 * Math.sin(i), pan: Math.max(-0.8, Math.min(0.8, x / 30)), inst: i % 2 ? 'pluck' : 'marimba', dur: 0.8 });
        break;
      }
    }
  }
  [0, 2, 4, 7].forEach((d, j) => n.push({ t: GUIDE_AT + 0.05 * j, f: pentaFreq(k, 4, d), vel: 0.2, pan: (j - 1.5) * 0.25, inst: 'bell', dur: 3 }));
  [0, 4, 7, 9].forEach((d, j) => n.push({ t: FEED_END + 1 + 0.05 * j, f: pentaFreq(k, 3, d), vel: 0.22, pan: (j - 1.5) * 0.25, inst: 'chime' }));
  return n;
};
