import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { GA, NS, angleAt, seedsAt } from './plan';

loadFonts();
export const DUR = 20, FPS = 60;
const CX = 540, CY = 930, C = 430 / Math.sqrt(NS);
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const COLS = Array.from({ length: 21 }, (_, j) => flow(Math.abs(j / 10.5 - 1)));

export const Golden: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, n = seedsAt(t), ang = angleAt(t), ref = useRef<HTMLCanvasElement>(null), glow = useRef<HTMLCanvasElement>(null);
  const golden = Math.abs(ang - GA) < 0.01, done = fade(t, 12.5, 13.5);
  useLayoutEffect(() => {
    for (const cv of [ref.current, glow.current]) {
      if (!cv) continue; const ctx = cv.getContext('2d')!; ctx.clearRect(0, 0, W, 1920);
      for (let i = 1; i <= n; i++) {
        const r = C * Math.sqrt(i), a = (i * ang * Math.PI) / 180, x = CX + r * Math.cos(a), y = CY + r * Math.sin(a);
        const age = t < 12.6 ? n - i : 99, pop = age < 12 ? 1 + 0.8 * (1 - age / 12) : 1, s = (2.3 + 5.2 * (r / 430)) * pop;
        ctx.fillStyle = age < 3 ? '#fff' : COLS[(i * 8) % 21]; ctx.globalAlpha = 0.93;
        ctx.beginPath(); ctx.arc(x, y, s, 0, 2 * Math.PI); ctx.fill();
      }
    }
  }, [n, ang, t]);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky />
        <circle cx={CX} cy={CY} r={60 + 380 * done} fill={GOLD} opacity={0.05 + 0.05 * done * (golden ? 1 : 0.3)} filter="url(#halo)" />
      </svg>
      <canvas ref={glow} width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(8px)', opacity: 0.45 }} />
      <canvas ref={ref} width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }} />
      <Title text="The golden angle" />
      <div style={{ position: 'absolute', left: 0, width: W, top: 1400, textAlign: 'center', fontFamily: 'Cinzel', fontSize: 64, letterSpacing: 4, color: golden ? GOLD : INK, opacity: 0.9 * fade(t, 0.8, 1.5) }}>{ang.toFixed(1)}°</div>
      <Caption text="TURN · PLACE A SEED · REPEAT" top={1490} op={0.65 * fade(t, 1, 2) * (1 - fade(t, 7, 8))} />
      <Caption text="ANY OTHER ANGLE LEAVES GAPS" top={1490} op={0.65 * fade(t, 14.6, 15.4) * (1 - fade(t, 17, 17.6))} />
    </AbsoluteFill>
  );
};
