import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { GAMMA, LEN, NP, REL, THETA } from './sim';

loadFonts();
export const DUR = 20, FPS = 60;
const CX = 540, Y0 = 520, DY = 60, S = 14500, TILT = 0.06; // seen from above at a steep angle
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const bob = (i: number, th: number) => { const L = LEN[i] * S; return { x: CX + L * Math.sin(th), y: Y0 + i * DY + L * (1 - Math.cos(th)) * TILT, r: 14 }; };
const pivot = (i: number) => ({ x: CX, y: Y0 + i * DY - LEN[i] * S * TILT });

export const PWave: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, th = THETA[Math.min(f, THETA.length - 1)];
  const B = th.map((a, i) => bob(i, a)), together = fade(t, REL + GAMMA - 0.4, REL + GAMMA + 0.2) * (1 - fade(t, REL + GAMMA + 1.2, REL + GAMMA + 2.5));
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky />
        {Array.from({ length: NP }, (_, i) => { const L = LEN[i] * S, t0 = Math.asin(0.02 / LEN[i]), arc = Array.from({ length: 21 }, (_, k) => { const a = t0 * (k / 10 - 1); return `${k ? 'L' : 'M'}${(CX + L * Math.sin(a)).toFixed(1)} ${(Y0 + i * DY + L * (1 - Math.cos(a)) * TILT).toFixed(1)}`; }).join('');
          return <path key={i} d={arc} fill="none" stroke={flow(i / (NP - 1))} strokeWidth={2} opacity={0.16} />; })}
        {/* trails */}
        {B.map((_, i) => Array.from({ length: 9 }, (_, j) => { const fa = f - (j + 1) * 2, fb = f - j * 2; if (fa < 0) return null; const p = bob(i, THETA[fa][i]), q = bob(i, THETA[fb][i]);
          return <line key={`${i}-${j}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={flow(i / (NP - 1))} strokeWidth={14 * (1 - j / 9)} strokeLinecap="round" opacity={0.16 * (1 - j / 9)} />; }))}
        <path d={'M' + B.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L')} fill="none" stroke={GOLD} strokeWidth={1.2} opacity={0.22 + 0.4 * together} strokeDasharray="3 6" />
        {B.map((p, i) => <circle key={i} cx={pivot(i).x} cy={Y0 + i * DY} r={2.2} fill={INK} opacity={0.35} />)}
        {B.map((p, i) => <g key={i}>
          <circle cx={p.x} cy={p.y} r={p.r * 2.3} fill={flow(i / (NP - 1))} opacity={0.28 + 0.3 * together} filter="url(#halo)" />
          <circle cx={p.x} cy={p.y} r={p.r} fill={flow(i / (NP - 1))} filter="url(#g)" />
          <circle cx={p.x - p.r * 0.3} cy={p.y - p.r * 0.35} r={p.r * 0.3} fill="#fff" opacity={0.6} />
        </g>)}
      </svg>
      <Title text="Fifteen pendulums" />
      <Caption text="DIFFERENT LENGTHS · ONE RELEASE" top={1490} op={0.65 * fade(t, 0.4, 1.2) * (1 - fade(t, 6, 7))} />
      <Caption text="TOGETHER AGAIN" top={1490} op={0.75 * fade(t, REL + GAMMA - 0.3, REL + GAMMA + 0.6)} />
    </AbsoluteFill>
  );
};
