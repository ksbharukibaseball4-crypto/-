import { mulberry32 } from '../../lib/rng';
import { SHAPES } from './shapes';

export type GuessParams = {
  seed: number; duration: number;
  answer: string; candidates: string[];   // candidate shape ids, in on-screen order
  startFrac: number;                      // where on the outline the pen starts (0..1)
  K: number;
  loops: number; fullAtLoop: number;     // the pen goes round `loops` times; circles are added until loop `fullAtLoop`
  drawFrom: number; drawTo: number;       // seconds
};

/** Pick answer, two distractors, their order and the start point from a seed. */
export const defaultGuessParams = (seed: number, duration = 30, answer?: string): GuessParams => {
  const rnd = mulberry32(seed);
  const ids = SHAPES.map((s) => s.id);
  const ans = answer ?? ids[Math.floor(rnd() * ids.length)];
  // distractors: lookalikes from the same group first (harder), then anything else
  const g = SHAPES.find((s) => s.id === ans)!.group;
  const same = ids.filter((i) => i !== ans && g && SHAPES.find((s) => s.id === i)!.group === g);
  const rest = ids.filter((i) => i !== ans && !same.includes(i));
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const others = [...same, ...rest];
  const cands = [ans, others[0], others[1]];
  for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  return { seed, duration, answer: ans, candidates: cands, startFrac: rnd(), K: 60, loops: 10, fullAtLoop: 8, drawFrom: 1.5, drawTo: duration - 5 };
};
