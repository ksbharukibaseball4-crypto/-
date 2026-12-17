// Pen motion shared by the picture (Guess.tsx) and the sound (sound.ts).
// The pen goes round `loops` times. It starts as one circle; circles are added (faded in one by one,
// biggest first, on an exponential schedule) until loop `fullAtLoop`, so the shape slowly comes into focus.
import { buildEpicycles, joints, type Epicycles } from './fourier';
import { shapeById, type Pt } from './shapes';
import type { GuessParams } from './params';
import { W } from '../../lib/safeZone';

export const CX = W / 2, CY = 880, SCALE = 3.3;
export const TRAIL_STEPS = 1600;
const cache = new Map<string, Epicycles>();
export const epicyclesFor = (p: GuessParams) => {
  const key = `${p.answer}|${p.startFrac}|${p.K}`;
  let e = cache.get(key);
  if (!e) {
    e = buildEpicycles(shapeById(p.answer).pts, { N: 512, K: p.K, scale: SCALE, cx: CX, cy: CY, startFrac: p.startFrac, minAmp: 0.4, trailSteps: TRAIL_STEPS });
    cache.set(key, e);
  }
  return e;
};
export const loopLen = (p: GuessParams) => (p.drawTo - p.drawFrom) / p.loops;
/** Number of circles in use at time s (fractional: the last one is fading in). */
export const termCount = (p: GuessParams, ep: Epicycles, s: number) => {
  const total = ep.terms.length - 1;
  const u = Math.max(0, Math.min(1, (s - p.drawFrom) / (loopLen(p) * p.fullAtLoop)));
  return Math.pow(total, u * u * 0.35 + u * 0.65);   // a little slower at first
};
export const angleAt = (p: GuessParams, s: number) => (2 * Math.PI * Math.max(0, Math.min(s, p.drawTo) - p.drawFrom)) / loopLen(p);
/** Joint positions at time s (index 0 = centre, last = pen tip), plus the per-circle weight function. */
export const chainAt = (p: GuessParams, ep: Epicycles, s: number) => {
  const n = termCount(p, ep, s);
  const weight = (i: number) => (i === 0 ? 1 : Math.max(0, Math.min(1, n - i + 1)));
  return { js: joints(ep.terms, angleAt(p, s), weight), weight };
};
export const penAt = (p: GuessParams, ep: Epicycles, s: number): Pt => { const j = chainAt(p, ep, s).js; return j[j.length - 1]; };
