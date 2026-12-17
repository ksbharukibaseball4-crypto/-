import { pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { DAYS, DRAW, P_E, P_V, START, SYN, timeOfDay } from './orbit';

export const VENUS_KEY = 'D';
/** Earth's laps = low bell, Venus's laps = higher marimba, each conjunction (a petal) = a chord, then a final chord. */
export const venusNotes = (): Note[] => {
  const k = VENUS_KEY, n: Note[] = [{ t: 0, f: pentaFreq(k, 4, 0), vel: 0.4, pan: 0, inst: 'chime' }, { t: 0.15, f: pentaFreq(k, 4, 3), vel: 0.25, pan: 0, inst: 'chime' }];
  for (let i = 1; i <= 8; i++) n.push({ t: timeOfDay(i * P_E), f: pentaFreq(k, 3, i % 5), vel: 0.3, pan: 0.3, inst: 'bell' });
  for (let i = 1; i * P_V <= DAYS; i++) n.push({ t: timeOfDay(i * P_V), f: pentaFreq(k, 5, (i * 2) % 7), vel: 0.18, pan: -0.3, inst: 'marimba' });
  for (let i = 1; i <= 5; i++) { const t = timeOfDay(i * SYN); [0, 2, 3].forEach((d, j) => n.push({ t: t + 0.02 * j, f: pentaFreq(k, 4, d + i), vel: 0.25, pan: (j - 1) * 0.3, inst: 'chime' })); }
  // soft pulse every quarter year keeps it moving
  for (let d = P_E / 4; d < DAYS; d += P_E / 4) n.push({ t: timeOfDay(d), f: pentaFreq(k, 5, Math.floor(d / (P_E / 4)) % 5), vel: 0.07, pan: 0, inst: 'pluck' });
  const e = START + DRAW;
  n.push({ t: e, f: pentaFreq(k, 3, 0), vel: 0.4, pan: 0, inst: 'chime' });
  [0, 2, 3, 6].forEach((d, j) => n.push({ t: e + 0.02 * j, f: pentaFreq(k, 4, d), vel: 0.35, pan: (j - 1.5) * 0.25, inst: 'chime' }));
  for (let j = 0; j < 10; j++) n.push({ t: e + 0.6 + 0.16 * j, f: pentaFreq(k, 5, [0, 2, 4, 1, 3][j % 5] + Math.floor(j / 5) * 5), vel: 0.12, pan: Math.sin(j) * 0.5, inst: 'bell', dur: 2 });
  return n;
};
