import { KEY_NAMES, pentaFreq } from '../../audio/music';
import type { Inst, Note } from '../../audio/synth';
import { W } from '../../lib/safeZone';
import type { RaceParams } from './params';
import type { SimResult } from './simulate';

// Each colour has its own timbre/register so a viewer can follow "their" ball by ear.
const BALL_VOICE: { inst: Inst; oct: number }[] = [
  { inst: 'bell', oct: 5 }, { inst: 'marimba', oct: 4 }, { inst: 'bell', oct: 4 }, { inst: 'marimba', oct: 5 },
];
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pan = (x: number) => clamp((x / W) * 2 - 1, -1, 1) * 0.6;

export const raceKey = (p: RaceParams) => KEY_NAMES[p.seed % KEY_NAMES.length];

export const raceNotes = (p: RaceParams, sim: SimResult): Note[] => {
  const key = raceKey(p), notes: Note[] = [];
  // opening chime on frame 0
  notes.push({ t: 0, f: pentaFreq(key, 5, 0), vel: 0.55, pan: 0, inst: 'chime' });
  notes.push({ t: 0.12, f: pentaFreq(key, 5, 3), vel: 0.3, pan: 0.1, inst: 'chime' });
  const last: number[] = p.colors.map(() => -1);
  for (const e of sim.events) {
    const after = sim.escapeT >= 0 && e.t > sim.escapeT + 0.05 ? 0.45 : 1; // keep the finale on top
    if (e.type === 'wall') {
      if (e.t - last[e.ball] < 0.06) continue; last[e.ball] = e.t;
      const v = BALL_VOICE[e.ball % BALL_VOICE.length];
      const a = (((e.angle ?? 0) + Math.PI) / (2 * Math.PI)) % 1;     // hit position on the ring -> scale degree
      const deg = Math.floor(a * 7);
      const vel = (0.12 + 0.38 * clamp((e.speed - 250) / 900)) * after;
      notes.push({ t: e.t, f: pentaFreq(key, v.oct, deg), vel, pan: pan(e.x), inst: v.inst });
    } else if (e.type === 'ball') {
      notes.push({ t: e.t, f: pentaFreq(key, 6, (e.ball + (e.other ?? 0)) % 5), vel: (0.06 + 0.1 * clamp(e.speed / 1500)) * after, pan: pan(e.x), inst: 'pop' });
    } else if (e.type === 'nearMiss') {
      [0, 1, 2].forEach((k) => notes.push({ t: e.t + 0.05 * k, f: pentaFreq(key, 6, 2 + k), vel: 0.07 * after, pan: pan(e.x), inst: 'bell', dur: 1.2 }));
    } else if (e.type === 'escape' && e.t === sim.escapeT) {
      // rich add9 chord + sparkling arpeggio: the highlight
      notes.push({ t: e.t, f: pentaFreq(key, 3, 0), vel: 0.45, pan: 0, inst: 'chime' });
      [0, 2, 3, 6].forEach((d, k) => notes.push({ t: e.t + 0.015 * k, f: pentaFreq(key, 4, d), vel: 0.42, pan: (k - 1.5) * 0.25, inst: 'chime' }));
      for (let k = 0; k < 9; k++) notes.push({ t: e.t + 0.12 + 0.085 * k, f: pentaFreq(key, 5, k), vel: 0.22 * (1 - k / 12), pan: Math.sin(k) * 0.5, inst: 'bell', dur: 2 });
    }
  }
  return notes;
};
