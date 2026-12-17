import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { DRAW0, DRAW1, N, mult } from './plan';

loadFonts();
export const DUR = 20, FPS = 60;
const CX = 540, CY = 930, R = 410;
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const pt = (v: number) => { const a = (2 * Math.PI * v) / N - Math.PI / 2; return [CX + R * Math.cos(a), CY + R * Math.sin(a)]; };

export const Times: React.FC<{ audio?: string }> = ({ audio }) => {
  const t = useCurrentFrame() / FPS, k = mult(t), drawn = clamp((t - DRAW0) / (DRAW1 - DRAW0)) * N;
  const end = fade(t, 18, 19);
  const lines = [];
  for (let i = 0; i < N; i++) {
    const a = clamp(drawn - i); if (a <= 0) break;
    const p = pt(i), q = pt((k * i) % N), u = a < 1 ? a : 1;
    const x2 = p[0] + (q[0] - p[0]) * u, y2 = p[1] + (q[1] - p[1]) * u;
    lines.push(<line key={i} x1={p[0]} y1={p[1]} x2={x2} y2={y2} stroke={flow(Math.abs((i / N) * 2 - 1))} strokeWidth={1.15} opacity={0.5 + 0.15 * end} />);
  }
  const head = drawn < N && drawn > 0 ? pt(Math.floor(drawn)) : null;
  const near = Math.abs(k - Math.round(k)) < 0.02;
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky />
        <circle cx={CX} cy={CY} r={R + 60} fill={GOLD} opacity={0.035 + 0.04 * end} filter="url(#halo)" />
        <circle cx={CX} cy={CY} r={R} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.3 * fade(t, 0.1, 0.8)} />
        <g filter="url(#g)" opacity={0.35}>{lines}</g>
        <g>{lines}</g>
        {Array.from({ length: N / 2 }, (_, j) => { const [x, y] = pt(2 * j); return <circle key={j} cx={x} cy={y} r={1.8} fill={INK} opacity={0.6 * fade(t, 0.1 + j * 0.003, 0.6 + j * 0.003)} />; })}
        {head && <><circle cx={head[0]} cy={head[1]} r={18} fill={GOLD} opacity={0.45} filter="url(#halo)" /><circle cx={head[0]} cy={head[1]} r={4.5} fill="#fff" filter="url(#g)" /></>}
      </svg>
      <Title text="Times two" op={1 - fade(t, 6.2, 6.8)} />
      <Title text="Times table" op={fade(t, 6.6, 7.2)} />
      <div style={{ position: 'absolute', left: 0, width: W, top: 1400, textAlign: 'center', fontFamily: 'Cinzel', fontSize: 64, letterSpacing: 4, color: near ? GOLD : INK, opacity: 0.9 * fade(t, 6.4, 7) }}>× {near ? Math.round(k) : k.toFixed(2)}</div>
      <Caption text="JOIN EACH NUMBER TO ITS DOUBLE" top={1490} op={0.65 * fade(t, 0.6, 1.4) * (1 - fade(t, 6, 6.5))} />
    </AbsoluteFill>
  );
};
