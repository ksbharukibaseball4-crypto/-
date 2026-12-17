import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { SERIF, loadFonts } from '../../lib/fonts';
import { W } from '../../lib/safeZone';
import { ARM, COUNT, PX, PY, angles } from './sim';

loadFonts();
const INK = '#EDE6D6';

const STARS = Array.from({ length: 220 }, (_, i) => ({ x: (i * 397) % 1080, y: (i * 733) % 1920, r: 0.6 + (i % 4) * 0.35, o: 0.08 + (i % 6) * 0.05 }));
const STOPS: [number, number, number][] = [[232, 199, 122], [233, 230, 223], [156, 200, 232]];
const color = (i: number) => {
  const u = (i / (COUNT - 1)) * 2, k = Math.min(1, Math.floor(u)), f = u - k;
  const c = STOPS[k].map((v, j) => Math.round(v + (STOPS[k + 1][j] - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
const COLORS = Array.from({ length: COUNT }, (_, i) => color(i));
export const joints = (a: Float64Array, f: number, i: number) => {
  const t1 = a[(f * COUNT + i) * 2], t2 = a[(f * COUNT + i) * 2 + 1];
  const x1 = PX + ARM * Math.sin(t1), y1 = PY + ARM * Math.cos(t1);
  return { x1, y1, x2: x1 + ARM * Math.sin(t2), y2: y1 + ARM * Math.cos(t2) };
};

export const Chaos: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(); const a = angles();
  const fr = Math.min(f, a.length / (COUNT * 2) - 1);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs>
          <radialGradient id="bg" cx="50%" cy="48%" r="70%"><stop offset="0" stopColor="#121521" /><stop offset="1" stopColor="#030408" /></radialGradient>
          <filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <rect width={W} height={1920} fill="url(#bg)" />
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}
        <circle cx={PX} cy={PY} r={2 * ARM} fill="none" stroke={INK} strokeWidth={1} opacity={0.08} />
        <g filter="url(#g)">
          {Array.from({ length: COUNT }, (_, i) => {
            const j = joints(a, fr, i);
            const tr = Array.from({ length: 22 }, (_, k) => joints(a, Math.max(0, fr - 22 + k), i));
            return <g key={i}>
              <path d={`M${tr.map((p) => `${p.x2.toFixed(1)} ${p.y2.toFixed(1)}`).join(' L')} L${j.x2.toFixed(1)} ${j.y2.toFixed(1)}`} fill="none" stroke={COLORS[i]} strokeWidth={1.4} opacity={0.42} />
              <path d={`M${PX} ${PY} L${j.x1.toFixed(1)} ${j.y1.toFixed(1)} L${j.x2.toFixed(1)} ${j.y2.toFixed(1)}`} fill="none" stroke={COLORS[i]} strokeWidth={1} opacity={0.13} />
              <circle cx={j.x2} cy={j.y2} r={3.2} fill={COLORS[i]} opacity={0.85} />
            </g>;
          })}
        </g>
        <circle cx={PX} cy={PY} r={5} fill={INK} />
      </svg>
      <div style={{ position: 'absolute', top: 300, width: W, textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 68, letterSpacing: 4, color: INK }}>Same start. Almost.</div>
      <div style={{ position: 'absolute', top: 400, left: 490, width: 100, height: 1, background: INK, opacity: 0.4 }} />
      <div style={{ position: 'absolute', top: 1360, width: W, textAlign: 'center', fontFamily: SERIF, fontSize: 30, letterSpacing: 10, color: INK, opacity: 0.6 }}>300 PENDULUMS</div>
    </AbsoluteFill>
  );
};
