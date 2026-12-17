// Shared "simple + mystical" look: dark radial background, faint stars, glow filters, title in Cinzel.
import React from 'react';
import { SERIF } from './fonts';
import { W } from './safeZone';

export const INK = '#EDE6D6', GOLD = '#E8C77A', SILVER = '#E9E6DF', MOON = '#9CC8E8';
const STARS = Array.from({ length: 220 }, (_, i) => ({ x: (i * 397) % 1080, y: (i * 733) % 1920, r: 0.6 + (i % 4) * 0.35, o: 0.08 + (i % 6) * 0.05 }));
const STOPS: [number, number, number][] = [[232, 199, 122], [233, 230, 223], [156, 200, 232]];
/** gold -> silver -> moon blue, u in [0, 1] */
export const flow = (u: number) => {
  const v = Math.max(0, Math.min(1, u)) * 2, k = Math.min(1, Math.floor(v)), f = v - k;
  const c = STOPS[k].map((x, j) => Math.round(x + (STOPS[k + 1][j] - x) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
export const SkyDefs: React.FC = () => (
  <defs>
    <radialGradient id="bg" cx="50%" cy="48%" r="70%"><stop offset="0" stopColor="#121521" /><stop offset="1" stopColor="#030408" /></radialGradient>
    <filter id="g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    <filter id="halo" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="14" /></filter>
  </defs>
);
export const Sky: React.FC = () => (<>
  <rect width={W} height={1920} fill="url(#bg)" />
  {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}
</>);
export const Title: React.FC<{ text: string; op?: number }> = ({ text, op = 1 }) => (<>
  <div style={{ position: 'absolute', top: 300, width: W, textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 68, letterSpacing: 4, color: INK, opacity: op }}>{text}</div>
  <div style={{ position: 'absolute', top: 400, left: 490, width: 100, height: 1, background: INK, opacity: 0.4 * op }} />
</>);
export const Caption: React.FC<{ text: string; top?: number; op?: number }> = ({ text, top = 1360, op = 0.6 }) => (
  <div style={{ position: 'absolute', top, width: W, textAlign: 'center', fontFamily: SERIF, fontSize: 30, letterSpacing: 10, color: INK, opacity: op }}>{text}</div>
);
