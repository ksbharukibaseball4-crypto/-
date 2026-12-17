import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { FONT, loadFonts } from '../../lib/fonts';
import { clamp, easeOutBack, easeOutCubic } from '../../lib/easing';
import { W } from '../../lib/safeZone';
import { FPS, simulateCached } from './simulate';
import type { RaceParams } from './params';

loadFonts();
const BG = '#0E0E12', RING = '#F2F2F2';
const TRAIL = 9;

const arcPath = (cx: number, cy: number, R: number, a0: number, a1: number) => {
  // arc from a0 to a1 (radians, a1 > a0), drawn the long way round when needed
  const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0), x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
  return `M ${x0} ${y0} A ${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
};

export const Race: React.FC<{ params: RaceParams; audio?: string }> = ({ params: p, audio }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const sim = simulateCached(p);
  const fi = Math.min(f, sim.frames.length - 1);
  const gap = sim.gapAngle[fi];
  const won = sim.winner >= 0 && t >= sim.escapeT;
  const wonT = won ? t - sim.escapeT : 0;
  const wc = sim.winner >= 0 ? p.colors[sim.winner] : RING;
  // ring flashes in the winner's colour at the escape
  const flash = won ? clamp(1 - wonT / 0.6) : 0;
  const intro = easeOutBack(t / 0.5);
  // wall-hit ripples from recent events
  const ripples = sim.events.filter((e) => e.type === 'wall' && t >= e.t && t - e.t < 0.35);
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      {audio && <Audio src={staticFile(audio)} />}
      {/* header: visible from frame 0 (thumbnail) */}
      <div style={{ position: 'absolute', top: 272, left: 0, width: W, textAlign: 'center', color: '#fff', fontWeight: 900, fontSize: 86, letterSpacing: -2,
        transform: `scale(${0.92 + 0.08 * intro})`, opacity: won ? clamp(1 - wonT / 0.18) : 1 }}>Which color escapes?</div>
      <div style={{ position: 'absolute', top: 384, left: 0, width: W, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, color: '#fff', fontWeight: 700, fontSize: 50,
        opacity: won ? clamp(1 - wonT / 0.18) : 1 }}>
        Guess right =<span style={{ background: '#fff', color: BG, fontWeight: 900, borderRadius: 14, padding: '2px 18px' }}>IQ 120</span>
      </div>
      <div style={{ position: 'absolute', top: 480, left: 0, width: W, display: 'flex', justifyContent: 'center', gap: 44, opacity: won ? clamp(1 - wonT / 0.18) : 1 }}>
        {p.colors.map((c, i) => {
          const pop = easeOutBack((t - 0.1 - i * 0.08) / 0.4);
          return <div key={i} style={{ width: 60, height: 60, borderRadius: 30, background: c, transform: `scale(${f === 0 ? 1 : Math.max(0.0001, pop)})` }} />;
        })}
      </div>
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        {/* ring with its gap */}
        <path d={arcPath(p.cx, p.cy, p.R, gap + p.gapHalf, gap - p.gapHalf + Math.PI * 2)} stroke={flash > 0 ? wc : RING} strokeWidth={12 + 10 * flash} strokeLinecap="round" fill="none" />
        {ripples.map((e, k) => {
          const a = clamp((t - e.t) / 0.35), x = p.cx + p.R * Math.cos(e.angle!), y = p.cy + p.R * Math.sin(e.angle!);
          return <circle key={k} cx={x} cy={y} r={10 + 50 * easeOutCubic(a)} fill="none" stroke={p.colors[e.ball]} strokeWidth={5 * (1 - a)} opacity={1 - a} />;
        })}
        {/* trails, then balls */}
        {p.colors.map((c, i) => Array.from({ length: TRAIL }, (_, k) => {
          const fr = fi - (TRAIL - k) * 1; if (fr < 0) return null;
          const s = sim.frames[fr][i]; const q = (k + 1) / (TRAIL + 1);
          return <circle key={`${i}-${k}`} cx={s.x} cy={s.y} r={p.r * (0.35 + 0.55 * q)} fill={c} opacity={0.22 * q} />;
        }))}
        {sim.frames[fi].map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={p.r} fill={p.colors[i]} />)}
      </svg>
      {/* winner */}
      {won && (() => {
        const pop = easeOutBack((wonT - 0.18) / 0.45); const pulse = 1 + 0.05 * Math.sin(wonT * Math.PI * 2 * 1.2) * clamp(wonT / 0.5);
        const sub = easeOutBack((wonT - 0.68) / 0.45);
        return <>
          <div style={{ position: 'absolute', top: 280, left: 0, width: W, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 30,
            transform: `scale(${pop * pulse})` }}>
            <div style={{ width: 120, height: 120, borderRadius: 60, background: wc }} />
            <div style={{ color: wc, fontWeight: 900, fontSize: 112, letterSpacing: -3 }}>escapes!</div>
          </div>
          <div style={{ position: 'absolute', top: 440, left: 0, width: W, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, color: '#fff', fontWeight: 700, fontSize: 54,
            transform: `scale(${Math.max(0.0001, sub)})` }}>
            Got it? You're<span style={{ background: wc, color: BG, fontWeight: 900, borderRadius: 14, padding: '2px 18px' }}>IQ 120</span>
          </div>
        </>;
      })()}
    </AbsoluteFill>
  );
};
