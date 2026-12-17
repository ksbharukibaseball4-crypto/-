import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { COLOR_U, DY, FINAL, K, N, X, hitAt, hops, lightAt, yOf } from './plan';

loadFonts();
export const DUR = 20, FPS = 60;
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (u: number) => u * u * (3 - 2 * u);
const arcPt = (from: number, p: number, th: number): [number, number] => {
  const r = (p * DY) / 2, cy = (yOf(from) + yOf(from + p)) / 2;
  return [X + K * r * Math.sin(th), cy + r * Math.cos(th)];
};
const arcPath = (from: number, p: number, th1: number) => {
  let d = ''; const n = 48;
  for (let i = 0; i <= n; i++) { const [x, y] = arcPt(from, p, (th1 * i) / n); d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }
  return d;
};

export const Primes: React.FC<{ audio?: string }> = ({ audio }) => {
  const t = useCurrentFrame() / FPS, glow = fade(t, FINAL, FINAL + 1);
  const ball = hops.find((h) => t >= h.t0 && t < h.t1);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky />
        <line x1={X} y1={yOf(1) + 24} x2={X} y2={yOf(N) - 30} stroke={INK} strokeWidth={1.5} opacity={0.35 * fade(t, 0.2, 1)} />
        {hops.filter((h) => t >= h.t0).map((h, i) => {
          const u = ease(clamp((t - h.t0) / (h.t1 - h.t0)));
          return <path key={i} d={arcPath(h.from, h.p, Math.PI * u)} fill="none" stroke={flow(COLOR_U[h.p])} strokeWidth={1.8} opacity={0.5 + 0.15 * glow} />;
        })}
        {ball && (() => { const [x, y] = arcPt(ball.from, ball.p, Math.PI * ease((t - ball.t0) / (ball.t1 - ball.t0))); const c = flow(COLOR_U[ball.p]);
          return <><circle cx={x} cy={y} r={20} fill={c} opacity={0.4} filter="url(#halo)" /><circle cx={x} cy={y} r={6} fill="#fff" filter="url(#g)" /></>; })()}
        {Array.from({ length: N }, (_, i) => i + 1).map((n) => {
          const y = yOf(n), lit = lightAt[n] !== undefined ? fade(t, lightAt[n], lightAt[n] + 0.35) : 0;
          const hit = hitAt[n] !== undefined && t >= hitAt[n], flash = hit ? 1 - clamp((t - hitAt[n]) / 0.5) : 0;
          const base = fade(t, 0.2 + n * 0.02, 0.8 + n * 0.02);
          return <g key={n} opacity={base}>
            {lit > 0 && <><circle cx={X} cy={y} r={22 + 6 * glow} fill={GOLD} opacity={(0.35 + 0.2 * glow) * lit} filter="url(#halo)" /><circle cx={X} cy={y} r={3 + 4 * lit} fill="#fff" filter="url(#g)" /></>}
            {!lit && <circle cx={X} cy={y} r={3 + 5 * flash} fill={INK} opacity={hit ? 0.25 + 0.6 * flash : 0.55} />}
            <text x={X - 34} y={y + 9} textAnchor="end" fontFamily="Cinzel" fontSize={22 + 4 * lit} fill={lit ? GOLD : INK} opacity={lit ? 0.5 + 0.45 * lit : hit ? 0.22 + 0.5 * flash : 0.55}>{n}</text>
          </g>;
        })}
      </svg>
      <Title text="Where no arc lands" />
      <Caption text="THE PRIMES" top={1480} op={0.7 * glow} />
    </AbsoluteFill>
  );
};
