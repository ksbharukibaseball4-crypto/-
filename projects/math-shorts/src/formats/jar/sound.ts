import { readFileSync } from 'node:fs';
import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { DUR, FPS, STOP } from './params';

export const JAR_KEY = 'Eb';
/** Soft rattle on every shake (louder while shaking), and a bell whenever a big one reaches a new height. */
export const jarNotes = (): Note[] => {
  const a = new Int16Array(readFileSync('public/data/jar.bin').buffer.slice(0)), N = a[0], NB = a[1], F = a[2], fr = a.subarray(4 + N);
  const k = JAR_KEY, n: Note[] = [{ t: 0, f: pentaFreq(k, 3, 0), vel: 0.3, pan: 0, inst: 'chime' }];
  // rattle: the bed lands on the floor once per cycle -> detect lowest point of jar motion via median height minima
  const med = (f: number) => { const ys: number[] = []; for (let i = NB; i < N; i += 7) ys.push(fr[f * 2 * N + 2 * i + 1]); ys.sort((p, q) => p - q); return ys[ys.length >> 1]; };
  const m = Array.from({ length: F }, (_, f) => med(f));
  let c = 0;
  for (let f = 1; f < F - 1; f++) if (f / FPS < STOP && m[f] < m[f - 1] && m[f] <= m[f + 1]) {
    n.push({ t: f / FPS, f: pentaFreq(k, 6, c % 5), vel: 0.05, pan: (c % 2 ? 1 : -1) * 0.4, inst: 'pop', dur: 0.12 });
    if (c % 2 === 0) n.push({ t: f / FPS, f: pentaFreq(k, 3, (c >> 1) % 3), vel: 0.07, pan: 0, inst: 'pluck', dur: 0.4 });
    c++;
  }
  // each big disc: a bell each time it climbs past a new 3-grain level (pitch rises with height)
  for (let i = 0; i < NB; i++) {
    let best = 0;
    for (let f = 0; f < F; f++) {
      const y = fr[f * 2 * N + 2 * i + 1] / 100, lvl = Math.floor(y / 3);
      if (lvl > best && f / FPS < STOP) { best = lvl; n.push({ t: f / FPS, f: pentaFreq(k, 4, lvl), vel: 0.2, pan: (i - 2) * 0.3, inst: 'bell', dur: 2.5 }); }
    }
  }
  [0, 2, 4, 7].forEach((d, j) => n.push({ t: STOP + 0.3 + 0.05 * j, f: pentaFreq(k, 4, d), vel: 0.22, pan: (j - 1.5) * 0.25, inst: 'chime' }));
  void DUR;
  return n;
};
