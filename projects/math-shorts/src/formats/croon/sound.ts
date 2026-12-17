import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { BALLS, CAPTURES, JACKPOT, SLIDE, TIERS, holeAt, isWin, segEnd } from './model';

export const CROON_KEY = 'Eb';
export const croonNotes = (): Note[] => {
  const k = CROON_KEY, n: Note[] = [];
  for (const b of BALLS) for (const s of b.segs) {
    let near = -1;
    s.path.forEach(([tr2, x, y], idx) => {
      if (idx >= s.path.length - 3) return;
      for (let i = 0; i < TIERS[s.tier].holes; i++) { const [hx, hy] = holeAt(s.tier, i, s.t0 + tr2); if (Math.hypot(x - hx, y - hy) < 20 && s.t0 + tr2 - near > 0.25) { near = s.t0 + tr2; n.push({ t: near, f: pentaFreq(k, 5, (i * 2 + s.tier) % 5), vel: 0.05 + 0.02 * s.tier, pan: x / 500, inst: 'pluck', dur: 0.3 }); } }
    });
    n.push({ t: s.t0, f: pentaFreq(k, 5, s.tier * 2), vel: 0.07, pan: 0, inst: 'chime', dur: 1 });
    if (isWin(s) && s.tier < 2) for (let j = 0; j < 6; j++) n.push({ t: segEnd(s) + 0.15 + (SLIDE * 0.85 * j) / 6, f: pentaFreq(k, 5, 4 - (j % 5)), vel: 0.05, pan: Math.sin(j * 1.05) * 0.6, inst: 'chime', dur: 0.6 });
  }
  for (const [t, tier, , win] of CAPTURES) {
    if (win) { n.push({ t, f: pentaFreq(k, 4, tier * 2), vel: 0.26, pan: 0, inst: 'bell', dur: 2.5 }); n.push({ t: t + 0.1, f: pentaFreq(k, 5, tier * 2), vel: 0.12, pan: 0, inst: 'chime', dur: 2 }); }
    else { n.push({ t, f: pentaFreq(k, 3, 2), vel: 0.16 + 0.04 * tier, pan: 0, inst: 'marimba', dur: 1 }); n.push({ t: t + 0.18, f: pentaFreq(k, 3, 0), vel: 0.12 + 0.04 * tier, pan: 0, inst: 'marimba', dur: 1.2 }); }
  }
  [0, 2, 4, 5, 7, 9, 10].forEach((d, j) => n.push({ t: JACKPOT + 0.2 + 0.09 * j, f: pentaFreq(k, 3 + Math.floor(d / 5), d % 5), vel: 0.2, pan: (j - 3) * 0.15, inst: j % 2 ? 'chime' : 'bell', dur: 3.5 }));
  for (let j = 0; j < 10; j++) n.push({ t: JACKPOT + 0.9 + 0.13 * j, f: pentaFreq(k, 6, (j * 2) % 5), vel: 0.06, pan: Math.sin(j) * 0.6, inst: 'chime', dur: 1.5 });
  return n;
};
