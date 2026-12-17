import { KEY_NAMES, pentaFreq } from '../../audio/music';
import type { Note } from '../../audio/synth';
import { W } from '../../lib/safeZone';
import { prepare } from './fourier';
import { epicyclesFor, loopLen, penAt } from './motion';
import { shapeById } from './shapes';
import type { GuessParams } from './params';

const pan = (x: number) => Math.max(-1, Math.min(1, (x / W) * 2 - 1)) * 0.6;
export const guessKey = (p: GuessParams) => KEY_NAMES[(p.seed + 2) % KEY_NAMES.length];

/** Outline positions (0..1) of corners / sharp bends, so plucks land where the line turns. */
const corners = (p: GuessParams): number[] => {
  const N = 512, z = prepare(shapeById(p.answer).pts, N, p.startFrac), w = 6;
  const turn = z.map((_, i) => {
    const a = z[(i - w + N) % N], b = z[i], c = z[(i + w) % N];
    const a1 = Math.atan2(b[1] - a[1], b[0] - a[0]), a2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    return Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)));
  });
  let out: number[] = [];
  for (let i = 0; i < N; i++) {
    if (turn[i] < 0.5) continue;
    let peak = true; for (let d = -14; d <= 14; d++) if (turn[(i + d + N) % N] > turn[i]) peak = false;
    if (peak) out.push(i / N);
  }
  if (out.length < 6) { const k = 6; out = [...out, ...Array.from({ length: k }, (_, i) => (i + 0.5) / k)].sort((a, b) => a - b); }
  return out.filter((u, i, a) => i === 0 || u - a[i - 1] > 0.025);
};

export const guessNotes = (p: GuessParams): Note[] => {
  const key = guessKey(p), ep = epicyclesFor(p), T = loopLen(p), notes: Note[] = [];
  notes.push({ t: 0, f: pentaFreq(key, 5, 0), vel: 0.55, pan: 0, inst: 'chime' });
  notes.push({ t: 0.12, f: pentaFreq(key, 5, 3), vel: 0.3, pan: 0.1, inst: 'chime' });
  const cs = corners(p);
  const pattern = [0, 2, 4, 1, 3, 5, 2, 4];
  for (let i = 0; i < p.loops; i++) {
    const t0 = p.drawFrom + i * T;
    // soft low bell at the start of each loop; it climbs a step every loop
    notes.push({ t: t0, f: pentaFreq(key, 3, i), vel: 0.16 + 0.02 * i, pan: 0, inst: 'bell' });
    cs.forEach((u, j) => {
      const t = t0 + u * T; if (t >= p.drawTo - 0.05) return;
      const deg = Math.floor(i * 0.7) + pattern[j % pattern.length];      // pitch rises as the drawing goes on
      notes.push({ t, f: pentaFreq(key, 4, deg), vel: 0.1 + 0.022 * i, pan: pan(penAt(p, ep, t)[0]), inst: 'pluck' });
    });
  }
  // the line closes: bell chord + shimmer
  const e = p.drawTo;
  notes.push({ t: e, f: pentaFreq(key, 3, 0), vel: 0.45, pan: 0, inst: 'chime' });
  [0, 2, 3, 6].forEach((d, k) => notes.push({ t: e + 0.015 * k, f: pentaFreq(key, 4, d), vel: 0.4, pan: (k - 1.5) * 0.25, inst: 'chime' }));
  for (let k = 0; k < 12; k++) notes.push({ t: e + 0.1 + 0.06 * k, f: pentaFreq(key, 6, k % 5 + Math.floor(k / 5) * 0), vel: 0.08 * (1 - k / 14), pan: Math.sin(k * 1.7) * 0.6, inst: 'bell', dur: 1.6 });
  // answer shown: one gentle "ding"
  notes.push({ t: e + 0.75, f: pentaFreq(key, 6, 0), vel: 0.3, pan: 0, inst: 'chime' });
  return notes;
};
