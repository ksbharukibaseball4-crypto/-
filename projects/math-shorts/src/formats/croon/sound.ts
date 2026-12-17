import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { CAPTURES, ENTRIES, JACKPOT, NEARS, SLIDE } from './model';

export const CROON_KEY = 'Eb';
export const croonNotes = (): Note[] => {
  const k = CROON_KEY, n: Note[] = [];
  let last = -1;
  for (const [t, tier, hole, x] of NEARS) { if (t > JACKPOT || t - last < 0.12) continue; last = t; n.push({ t, f: pentaFreq(k, 5, (hole * 2 + tier) % 5), vel: 0.035 + 0.02 * tier, pan: x / 500, inst: 'pluck', dur: 0.25 }); }
  for (const [t, tier] of ENTRIES) if (t <= JACKPOT) n.push({ t, f: pentaFreq(k, 5 + (tier ? 0 : 1), tier * 2), vel: tier ? 0.08 : 0.025, pan: 0, inst: 'chime', dur: 0.8 });
  for (const [t, tier, , win] of CAPTURES) {
    if (t > JACKPOT + 0.01) continue;
    if (win) {
      n.push({ t, f: pentaFreq(k, 4, tier * 2), vel: 0.24, pan: 0, inst: 'bell', dur: 2.5 }); n.push({ t: t + 0.1, f: pentaFreq(k, 5, tier * 2), vel: 0.1, pan: 0, inst: 'chime', dur: 2 });
      if (tier < 2) for (let j = 0; j < 6; j++) n.push({ t: t + 0.15 + (SLIDE * 0.85 * j) / 6, f: pentaFreq(k, 5, 4 - (j % 5)), vel: 0.045, pan: Math.sin(j * 1.05) * 0.6, inst: 'chime', dur: 0.6 });
    } else if (tier > 0) { n.push({ t, f: pentaFreq(k, 3, 2), vel: 0.14 + 0.04 * tier, pan: 0, inst: 'marimba', dur: 1 }); n.push({ t: t + 0.18, f: pentaFreq(k, 3, 0), vel: 0.1 + 0.04 * tier, pan: 0, inst: 'marimba', dur: 1.2 }); }
    else n.push({ t, f: pentaFreq(k, 4, 0), vel: 0.06, pan: 0, inst: 'marimba', dur: 0.5 });
  }
  [0, 2, 4, 5, 7, 9, 10].forEach((d, j) => n.push({ t: JACKPOT + 0.2 + 0.09 * j, f: pentaFreq(k, 3 + Math.floor(d / 5), d % 5), vel: 0.2, pan: (j - 3) * 0.15, inst: j % 2 ? 'chime' : 'bell', dur: 3.5 }));
  for (let j = 0; j < 10; j++) n.push({ t: JACKPOT + 0.9 + 0.13 * j, f: pentaFreq(k, 6, (j * 2) % 5), vel: 0.06, pan: Math.sin(j) * 0.6, inst: 'chime', dur: 1.5 });
  return n;
};
