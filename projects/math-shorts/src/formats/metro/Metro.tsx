import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { AMP, FPS, FR, N, SYNC_T, TICKS } from './sim';

loadFonts();
const BY = 1090, ARM = 220, VIS = 0.55, GAP = 168, X0 = 540 - GAP * 2, PIV = 60, BOARD_PX = ARM;
const STRIP_Y = 1270, STRIP_H = 34, STRIP_S = 5; // last 5 s of each swing, scrolling
const fade = (t: number, a: number, b: number, c: number, e: number) => clamp((t - a) / (b - a)) * (1 - clamp((t - c) / (e - c)));

export const Metro: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, r = FR[Math.min(f, FR.length - 1)];
  const dx = r.x * BOARD_PX;
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <SkyDefs /><Sky />
        <g transform={`translate(${dx.toFixed(2)} 0)`}>
          <line x1={X0 - 110} y1={BY} x2={X0 + 4 * GAP + 110} y2={BY} stroke={INK} strokeWidth={3} opacity={0.55} />
          {[-1, 1].map((s) => <circle key={s} cx={540 + s * 250} cy={BY + 16} r={12} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.35} transform={`rotate(${(-dx / 12) * 57.3} ${540 + s * 250} ${BY + 16})`} />)}
          {Array.from({ length: N }, (_, i) => {
            const x = X0 + i * GAP, th = r.th[i] * VIS, c = flow(i / (N - 1)), py = BY - PIV;
            const tip = [x + ARM * Math.sin(th), py - ARM * Math.cos(th)], wt = [x + 150 * Math.sin(th), py - 150 * Math.cos(th)];
            const recent = TICKS.some((k) => k.i === i && t - k.t >= 0 && t - k.t < 0.12);
            return <g key={i}>
              <path d={`M${x - 55} ${BY} L${x - 24} ${BY - 290} L${x + 24} ${BY - 290} L${x + 55} ${BY} Z`} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.32} />
              <line x1={x} y1={py} x2={tip[0]} y2={tip[1]} stroke={c} strokeWidth={3} strokeLinecap="round" opacity={0.95} filter="url(#g)" />
              <circle cx={wt[0]} cy={wt[1]} r={recent ? 30 : 22} fill={c} opacity={recent ? 0.7 : 0.35} filter="url(#halo)" />
              <rect x={wt[0] - 11} y={wt[1] - 8} width={22} height={16} rx={3} fill="#fff" transform={`rotate(${th * 57.3} ${wt[0]} ${wt[1]})`} filter="url(#g)" />
              <circle cx={x} cy={py} r={4} fill={INK} opacity={0.6} />
            </g>;
          })}
        </g>
        {/* scrolling trace of every swing: five lines that slowly become one */}
        {Array.from({ length: N }, (_, i) => {
          const n = STRIP_S * FPS, pts: string[] = [];
          for (let k = 0; k <= n; k += 2) {
            const g = f - n + k; if (g < 0) continue;
            pts.push(`${(160 + (760 * k) / n).toFixed(1)} ${(STRIP_Y - (STRIP_H * FR[g].th[i]) / AMP).toFixed(1)}`);
          }
          return pts.length > 1 && <path key={i} d={'M' + pts.join(' L')} fill="none" stroke={flow(i / (N - 1))} strokeWidth={1.8} opacity={0.6} />;
        })}
      </svg>
      <Title text="Five metronomes" />
      <Caption text="OUT OF STEP" top={1380} op={0.7 * fade(t, 1.5, 2.5, 8, 9)} />
      <Caption text="IN STEP" top={1380} op={0.75 * fade(t, SYNC_T + 0.5, SYNC_T + 1.5, 99, 100)} />
    </AbsoluteFill>
  );
};
