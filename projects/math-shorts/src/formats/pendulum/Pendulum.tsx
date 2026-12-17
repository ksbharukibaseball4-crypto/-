import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { SERIF, loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { W } from '../../lib/safeZone';
import { AMP, CX, CYCLE, N, START, bobX, rowColor, rowY } from './wave';

loadFonts();
const INK = '#EDE6D6';
const STARS = Array.from({ length: 220 }, (_, i) => ({ x: (i * 397) % 1080, y: (i * 733) % 1920, r: 0.6 + (i % 4) * 0.35, o: 0.08 + (i % 6) * 0.05 }));

/** Smooth curve through points (Catmull-Rom -> cubic Bezier). */
const smooth = (p: [number, number][]) => {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    d += ` C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
};

export const Pendulum: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const pts = Array.from({ length: N }, (_, n) => [bobX(n, t), rowY(n)] as [number, number]);
  // glow brightens as they come back into line near the end of the cycle
  const realign = clamp(1 - Math.abs(t - (START + CYCLE)) / 1.2);
  const elapsed = Math.max(0, t - START);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs>
          <radialGradient id="bg" cx="50%" cy="48%" r="70%"><stop offset="0" stopColor="#121521" /><stop offset="1" stopColor="#030408" /></radialGradient>
          <filter id="g" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id="halo" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="14" /></filter>
        </defs>
        <rect width={W} height={1920} fill="url(#bg)" />
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}
        {/* guides */}
        <line x1={CX} y1={rowY(0) - 50} x2={CX} y2={rowY(N - 1) + 50} stroke={INK} strokeWidth={1} opacity={0.12} />
        {Array.from({ length: N }, (_, n) => <line key={n} x1={CX - AMP} y1={rowY(n)} x2={CX + AMP} y2={rowY(n)} stroke={rowColor(n)} strokeWidth={1} opacity={0.07} />)}
        {/* the wave through all the bobs */}
        <path d={smooth(pts)} fill="none" stroke={INK} strokeWidth={1.6 + 1.5 * realign} opacity={0.4 + 0.4 * realign} filter="url(#g)" />
        {/* motion trails + bobs */}
        {pts.map(([x, y], n) => {
          const trail = Array.from({ length: 8 }, (_, k) => bobX(n, t - (8 - k) / 60));
          return <g key={n}>
            {trail.map((tx, k) => <circle key={k} cx={tx} cy={y} r={3 + k * 0.6} fill={rowColor(n)} opacity={0.05 + 0.04 * k} />)}
            <circle cx={x} cy={y} r={26} fill={rowColor(n)} opacity={0.32 + 0.3 * realign} filter="url(#halo)" />
            <circle cx={x} cy={y} r={8} fill="#fff" filter="url(#g)" />
          </g>;
        })}
      </svg>
      <div style={{ position: 'absolute', top: 300, width: W, textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 68, letterSpacing: 4, color: INK }}>Fifteen pendulums</div>
      <div style={{ position: 'absolute', top: 400, left: 490, width: 100, height: 1, background: INK, opacity: 0.4 }} />
      <div style={{ position: 'absolute', top: 1330, width: W, textAlign: 'center', fontFamily: SERIF, fontSize: 30, letterSpacing: 10, color: INK, opacity: 0.6 }}>
        {elapsed < CYCLE ? `WAIT FOR 0:${String(Math.round(START + CYCLE)).padStart(2, '0')}` : 'TOGETHER AGAIN'}
      </div>
      {/* thin progress arc toward the moment they line up again */}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <circle cx={CX} cy={1420} r={22} fill="none" stroke={INK} strokeWidth={1} opacity={0.2} />
        <circle cx={CX} cy={1420} r={22} fill="none" stroke={INK} strokeWidth={2} opacity={0.7} strokeDasharray={`${2 * Math.PI * 22 * clamp(elapsed / CYCLE)} 999`} transform={`rotate(-90 ${CX} 1420)`} />
      </svg>
    </AbsoluteFill>
  );
};
