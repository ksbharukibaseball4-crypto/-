import { mulberry32 } from '../../lib/rng';
import { SHAPES } from './shapes';

export type GuessParams = {
  seed: number; duration: number;
  answer: string; candidates: string[];   // candidate shape ids, in on-screen order
  startFrac: number;                      // where on the outline the pen starts (0..1)
  K: number;
  drawFrom: number; drawTo: number;       // seconds
};

/** Pick answer, two distractors, their order and the start point from a seed. */
export const defaultGuessParams = (seed: number, duration = 30, answer?: string): GuessParams => {
  const rnd = mulberry32(seed);
  const ids = SHAPES.map((s) => s.id);
  const ans = answer ?? ids[Math.floor(rnd() * ids.length)];
  const others = ids.filter((i) => i !== ans);
  for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
  const cands = [ans, others[0], others[1]];
  for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  return { seed, duration, answer: ans, candidates: cands, startFrac: rnd(), K: 60, drawFrom: 1.5, drawTo: duration - 5 };
};
