import { pentaFreq } from '../../audio/music';
import type { Inst, Note } from '../../audio/synth';
import * as T from './timeline';

export const QUIZ_KEY = 'D';
const k = QUIZ_KEY;
const chord = (notes: Note[], t: number, vel: number) => {
  notes.push({ t, f: pentaFreq(k, 3, 0), vel: vel * 0.9, pan: 0, inst: 'chime' });
  [0, 2, 3, 6].forEach((d, i) => notes.push({ t: t + 0.015 * i, f: pentaFreq(k, 4, d), vel, pan: (i - 1.5) * 0.25, inst: 'chime' }));
  for (let i = 0; i < 8; i++) notes.push({ t: t + 0.12 + 0.08 * i, f: pentaFreq(k, 5, i), vel: vel * 0.5 * (1 - i / 11), pan: Math.sin(i) * 0.5, inst: 'bell', dur: 2 });
};
const VOICE: Inst[] = ['bell', 'marimba', 'pluck'];

export const quizNotes = (): Note[] => {
  const n: Note[] = [];
  // opening chime + the three IQ rows
  n.push({ t: 0, f: pentaFreq(k, 5, 0), vel: 0.55, pan: 0, inst: 'chime' }, { t: 0.12, f: pentaFreq(k, 5, 3), vel: 0.3, pan: 0.1, inst: 'chime' });
  [0, 1, 2].forEach((i) => n.push({ t: 0.35 + 0.15 * i, f: pentaFreq(k, 4, 2 + 2 * i), vel: 0.22, pan: 0, inst: 'bell' }));
  T.BLOCKS.forEach((b, q) => {
    const s = b.start;
    n.push({ t: s, f: pentaFreq(k, 5, q), vel: 0.35, pan: 0, inst: 'chime' });
    // "Pause & guess 3 2 1" ticks and a "go" note
    [0, 1, 2].forEach((i) => n.push({ t: s + T.ASK + i, f: pentaFreq(k, 5, 4 - i), vel: 0.28, pan: 0, inst: 'marimba' }));
    n.push({ t: s + T.GO, f: pentaFreq(k, 5, 5), vel: 0.3, pan: 0, inst: 'bell' });
    if (q === 0) {
      const fin = T.Q1_FINISH;
      const order = [...fin.keys()].sort((a, c) => fin[a] - fin[c]);
      fin.forEach((ft, i) => {
        // each racer: a note at 1/4, 1/2, 3/4 of its run (rising), then one at the finish
        [0.25, 0.5, 0.75].forEach((u, j) => n.push({ t: s + T.GO + ft * Math.sqrt(u), f: pentaFreq(k, 4, i + j * 2), vel: 0.14 + 0.04 * j, pan: (i - 1) * 0.4, inst: VOICE[i] }));
        const place = order.indexOf(i);
        if (place > 0) n.push({ t: s + T.GO + ft, f: pentaFreq(k, 4, 4 - place), vel: 0.2, pan: 0.4, inst: VOICE[i] });
      });
    } else if (q === 1) {
      // plugs pop, each jet lands with a pluck, then soft drips while the water runs
      [0, 1, 2].forEach((i) => n.push({ t: s + T.Q2_OPEN + 0.02 * i, f: pentaFreq(k, 6, i), vel: 0.16, pan: -0.2, inst: 'pop' }));
      T.Q2_LAND.forEach((lt, i) => n.push({ t: s + lt, f: pentaFreq(k, 4, [2, 4, 1][i]), vel: 0.24, pan: 0.4, inst: 'pluck' }));
      for (let t = T.Q2_OPEN + 0.9, j = 0; t < T.Q_DUR[1] - 0.6; t += 0.33, j++) n.push({ t: s + t, f: pentaFreq(k, 5, [0, 2, 4, 2, 3, 1][j % 6]), vel: 0.06, pan: 0.45, inst: 'pluck' });
    } else {
      // a thump on the table, then the block lands
      n.push({ t: s + T.GO, f: pentaFreq(k, 2, 0), vel: 0.4, pan: 0, inst: 'bell' });
      n.push({ t: s + T.Q3_LANDED - 0.18, f: pentaFreq(k, 3, 0), vel: 0.4, pan: 0.3, inst: 'marimba' });
      n.push({ t: s + T.Q3_LANDED - 0.18, f: pentaFreq(k, 5, 0), vel: 0.18, pan: 0.3, inst: 'pop' });
    }
    chord(n, s + T.REVEAL[q], 0.42);   // answer revealed
  });
  // end card: rows, then "Comment your IQ"
  const e = T.END_START;
  n.push({ t: e, f: pentaFreq(k, 5, 0), vel: 0.4, pan: 0, inst: 'chime' });
  [0, 1, 2].forEach((i) => n.push({ t: e + 0.6 + 0.45 * i, f: pentaFreq(k, 5, 2 * i), vel: 0.2 + 0.05 * i, pan: 0, inst: 'bell' }));
  chord(n, e + 1.2, 0.3);
  return n;
};
