import { SAFE_CX } from '../../lib/safeZone';

export type RaceParams = {
  seed: number;
  duration: number;        // seconds (30 | 60)
  startAt: number;         // simulation starts after the "Pick a color" intro
  cx: number; cy: number;  // ring centre (px)
  R: number;               // ring radius
  r: number;               // ball radius
  gapHalf: number;         // half-width of the gap (rad). 0.42 (spec) let balls out in ~3 s at r/R = 0.076; 0.13 gives a 20-26 s finish for ~12% of seeds
  omega: number;           // ring angular speed (rad/s), sign = direction
  gravity: number;         // px/s^2, downward
  vMin: number; vMax: number; // speed window applied after each wall bounce
  colors: string[];        // one per ball
  names: string[];
};

export const PALETTE = ['#FF3B5C', '#2EC4FF', '#FFD23F', '#3DDC84'];
export const PALETTE_NAMES = ['red', 'blue', 'yellow', 'green'];

export const defaultRaceParams = (seed: number, duration = 30): RaceParams => ({
  seed, duration, startAt: 1.5,
  cx: SAFE_CX, cy: 985, R: 380, r: 29,
  gapHalf: 0.13, omega: 0.84, gravity: 1400,
  vMin: 700, vMax: 1120,
  colors: PALETTE, names: PALETTE_NAMES,
});
