import { mulberry32, range } from '../../lib/rng';
import type { RaceParams } from './params';

// Fixed-step simulation (240 Hz), sampled at 60 fps. Everything is computed up front from the seed,
// so any frame can be rendered in any order (Remotion renders frames in parallel).
export const SIM_HZ = 240, FPS = 60;
export type Ball = { x: number; y: number; vx: number; vy: number; out: boolean; outAt: number };
export type SimEvent = { t: number; type: 'wall' | 'ball' | 'nearMiss' | 'escape'; ball: number; other?: number; speed: number; x: number; angle?: number };
export type SimResult = {
  frames: { x: number; y: number; out: boolean }[][];  // [frame][ball]
  gapAngle: number[];                                   // [frame] centre angle of the gap
  events: SimEvent[];
  winner: number; escapeT: number;                      // first ball out, in video seconds (-1 if none)
  nearMisses: number;
};
const wrap = (a: number) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };

export const simulate = (p: RaceParams): SimResult => {
  const rnd = mulberry32(p.seed);
  const n = p.colors.length;
  const balls: Ball[] = [];
  for (let i = 0; i < n; i++) {
    // non-overlapping random start inside the inner half of the ring
    for (let tries = 0; tries < 200; tries++) {
      const a = range(rnd, 0, Math.PI * 2), d = range(rnd, 0, p.R * 0.5);
      const x = p.cx + d * Math.cos(a), y = p.cy + d * Math.sin(a);
      if (balls.every((b) => Math.hypot(b.x - x, b.y - y) > 2.4 * p.r)) {
        const va = range(rnd, 0, Math.PI * 2), vs = range(rnd, p.vMin * 0.6, p.vMax * 0.8);
        balls.push({ x, y, vx: vs * Math.cos(va), vy: vs * Math.sin(va), out: false, outAt: -1 }); break;
      }
    }
  }
  const gap0 = range(rnd, -Math.PI, Math.PI);
  const dt = 1 / SIM_HZ, steps = Math.round(p.duration * SIM_HZ), per = SIM_HZ / FPS, startStep = Math.round(p.startAt * SIM_HZ);
  const frames: SimResult['frames'] = [], gapAngle: number[] = [], events: SimEvent[] = [];
  let winner = -1, escapeT = -1, nearMisses = 0;
  const lastNear: number[] = new Array(n).fill(-1);
  for (let s = 0; s <= steps; s++) {
    const t = s * dt;                                           // video time
    const simT = Math.max(0, t - p.startAt);
    const gap = wrap(gap0 + p.omega * simT);
    if (s % per === 0) { frames.push(balls.map((b) => ({ x: b.x, y: b.y, out: b.out }))); gapAngle.push(gap); }
    if (s < startStep || s === steps) continue;
    for (let i = 0; i < n; i++) {
      const b = balls[i];
      b.vy += p.gravity * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.out) continue;
      const dx = b.x - p.cx, dy = b.y - p.cy, d = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx), diff = Math.abs(wrap(ang - gap));
      const inGap = diff < p.gapHalf - p.r / p.R;
      if (d > p.R + p.r) {                                      // fully outside: escaped
        b.out = true; b.outAt = t;
        events.push({ t, type: 'escape', ball: i, speed: Math.hypot(b.vx, b.vy), x: b.x, angle: ang });
        if (winner < 0) { winner = i; escapeT = t; }
        continue;
      }
      if (d + p.r > p.R && !inGap) {
        const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
        if (vn > 0) {                                           // moving outward: reflect
          b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny;
          const sp = Math.hypot(b.vx, b.vy), cl = Math.min(p.vMax, Math.max(p.vMin, sp));
          b.vx *= cl / sp; b.vy *= cl / sp;
          events.push({ t, type: 'wall', ball: i, speed: vn, x: b.x, angle: ang });
        }
        const pen = d + p.r - p.R; b.x -= nx * pen; b.y -= ny * pen;   // push back inside
        // near miss: bounced just beside the gap
        if (diff < p.gapHalf + 0.25 && t - lastNear[i] > 0.4) { nearMisses++; lastNear[i] = t; events.push({ t, type: 'nearMiss', ball: i, speed: vn, x: b.x, angle: ang }); }
      }
    }
    // equal-mass elastic collisions between balls still inside
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = balls[i], c = balls[j];
      if (a.out || c.out) continue;
      const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
      if (d === 0 || d >= 2 * p.r) continue;
      const nx = dx / d, ny = dy / d, rel = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny;
      const pen = (2 * p.r - d) / 2; a.x -= nx * pen; a.y -= ny * pen; c.x += nx * pen; c.y += ny * pen;
      if (rel > 0) {
        a.vx -= rel * nx; a.vy -= rel * ny; c.vx += rel * nx; c.vy += rel * ny;
        events.push({ t, type: 'ball', ball: i, other: j, speed: rel, x: (a.x + c.x) / 2 });
      }
    }
  }
  return { frames, gapAngle, events, winner, escapeT, nearMisses };
};

const cache = new Map<string, SimResult>();
export const simulateCached = (p: RaceParams) => {
  const k = JSON.stringify(p);
  if (!cache.has(k)) cache.set(k, simulate(p));
  return cache.get(k)!;
};
