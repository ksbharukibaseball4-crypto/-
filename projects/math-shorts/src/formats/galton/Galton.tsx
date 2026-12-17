import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { BALLS, BALL_R, BINS, BIN_TOP, CURVE_AT, DX, FLOOR, N, PER_ROW, ROWS, ballAt, binX, peg } from './board';

loadFonts();
const PEGS: [number, number][] = [];
for (let r = 0; r < ROWS; r++) for (let j = 0; j <= r; j++) PEGS.push(peg(r, j));
// expected pile height of each bin (binomial) -> smooth bell curve
const choose = (n: number, k: number) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return c; };
const H = (b: number) => (N * choose(ROWS, b)) / 2 ** ROWS / PER_ROW * BALL_R * 2.05;
const curve = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 200; i++) {
    const b = -0.6 + (ROWS + 1.2) * (i / 200), m = ROWS / 2, s = Math.sqrt(ROWS) / 2;
    const h = (N / (s * Math.sqrt(2 * Math.PI))) * Math.exp(-((b - m) ** 2) / (2 * s * s)) / PER_ROW * BALL_R * 2.05;
    pts.push(`${(binX(0) + b * DX).toFixed(1)} ${(FLOOR - h - 6).toFixed(1)}`);
  }
  return 'M' + pts.join(' L');
})();

export const Galton: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const cu = clamp((t - CURVE_AT) / 2.2);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <SkyDefs /><Sky />
        {PEGS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} fill={INK} opacity={0.4} />)}
        {Array.from({ length: BINS + 1 }, (_, b) => <line key={b} x1={binX(b) - DX / 2} y1={BIN_TOP} x2={binX(b) - DX / 2} y2={FLOOR} stroke={INK} strokeWidth={1} opacity={0.14} />)}
        <line x1={binX(0) - DX / 2} y1={FLOOR + 2} x2={binX(BINS) - DX / 2} y2={FLOOR + 2} stroke={INK} strokeWidth={1} opacity={0.3} />
        <g filter="url(#g)">
          {BALLS.map((b, i) => { const p = ballAt(b, t); if (!p) return null; return <circle key={i} cx={p.x} cy={p.y} r={p.landed ? BALL_R : BALL_R + 0.8} fill={p.landed ? flow(b.bin / ROWS) : '#fff'} opacity={p.landed ? 0.9 : 1} />; })}
        </g>
        {cu > 0 && <path d={curve} fill="none" stroke={GOLD} strokeWidth={2.4} opacity={0.9} filter="url(#g)" strokeDasharray={`${2400 * cu} 3000`} />}
      </svg>
      <Title text="Random" />
      <Caption text="YET ALWAYS THIS SHAPE" top={1560} op={0.7 * cu} />
    </AbsoluteFill>
  );
};
void H;
