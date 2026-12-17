import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { C, END_GROW, FPS, P, V, jumpsAt } from './game';

loadFonts();
const COL = [0, 1, 2].map((k) => flow(k / 2));
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

export const Corners: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, ref = useRef<HTMLCanvasElement>(null);
  const J = jumpsAt(t), n = Math.floor(J), u = J - n; // u: progress of the jump in flight
  const slow = n < 40; // while slow, show each jump travelling
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, W, 1920);
    ctx.globalCompositeOperation = 'lighter';
    const sz = n < 200 ? 5 : n < 3000 ? 2.6 : 1.8, a = n < 3000 ? 0.9 : 0.55;
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = COL[k]; ctx.globalAlpha = a;
      for (let i = 1; i <= n; i++) if (C[i] === k) ctx.fillRect(P[2 * i] - sz / 2, P[2 * i + 1] - sz / 2, sz, sz);
    }
  }, [n]);
  // the moving point (from P[n] toward the next landing)
  const nx = n + 1 < P.length / 2 ? n + 1 : n, k = C[nx];
  const e = u * u * (3 - 2 * u);
  const mx = P[2 * n] + (P[2 * nx] - P[2 * n]) * e, my = P[2 * n + 1] + (P[2 * nx + 1] - P[2 * n + 1]) * e;
  const lit = slow && t > 1 ? k : -1, done = fade(t, END_GROW, END_GROW + 1.5);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <SkyDefs /><Sky />
      </svg>
      <canvas ref={ref} width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0, filter: 'drop-shadow(0 0 3px rgba(233,230,223,0.35))' }} />
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        {V.map(([x, y], i) => <g key={i} opacity={fade(t, 0.1 + 0.2 * i, 0.7 + 0.2 * i)}>
          <circle cx={x} cy={y} r={lit === i ? 46 : 30 + 10 * done} fill={COL[i]} opacity={lit === i ? 0.75 : 0.4} filter="url(#halo)" />
          <circle cx={x} cy={y} r={8} fill="#fff" filter="url(#g)" />
        </g>)}
        {slow && t > 1 && <>
          <line x1={P[2 * n]} y1={P[2 * n + 1]} x2={V[k][0]} y2={V[k][1]} stroke={COL[k]} strokeWidth={1.4} strokeDasharray="4 7" opacity={0.6 * (1 - u)} />
          <circle cx={mx} cy={my} r={16} fill={COL[k]} opacity={0.5} filter="url(#halo)" />
          <circle cx={mx} cy={my} r={6} fill="#fff" filter="url(#g)" />
        </>}
        {t <= 1 && <circle cx={P[0]} cy={P[1]} r={6} fill="#fff" opacity={fade(t, 0.4, 0.9)} filter="url(#g)" />}
      </svg>
      <Title text="Pick a corner" />
      <Caption text="HALFWAY · AGAIN AND AGAIN" top={1350} op={0.6 * fade(t, 1.5, 2.3) * (1 - fade(t, 8, 9))} />
      <Caption text="RANDOM JUMPS · HIDDEN ORDER" top={1350} op={0.75 * fade(t, END_GROW - 1, END_GROW + 0.5)} />
    </AbsoluteFill>
  );
};
