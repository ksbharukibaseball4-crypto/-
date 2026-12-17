import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { EIGHT, NUDGE, START, cam, dist, pos, toScreen } from './orbit';

loadFonts();
const COLS = [flow(0), flow(0.5), flow(1)];
const d = (pts: number[][]) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
const fade = (t: number, a: number, b: number, c: number, e: number) => clamp((t - a) / (b - a)) * (1 - clamp((t - c) / (e - c)));
const TAIL = 0.9, CHUNK = 6, NS = Math.round(TAIL * 120);

export const Three: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const c = cam(t), tt = Math.max(t, START);
  const ring = clamp((t - NUDGE) / 0.9);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <SkyDefs /><Sky />
        <path d={d(EIGHT) + ' Z'} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.13 * fade(t, 1.5, 4, 21.3, 23.5)} />
        {[0, 1, 2].map((i) => {
          const pts = Array.from({ length: NS + 1 }, (_, k) => toScreen(pos(tt - (NS - k) / 120, i), c));
          const segs = [];
          for (let s = 0; s < NS; s += CHUNK) {
            const u = 1 - s / NS; // 1 at the head
            segs.push(<path key={s} d={d(pts.slice(NS - s - CHUNK, NS - s + 1))} fill="none" stroke={COLS[i]} strokeWidth={0.6 + 3.4 * u} strokeLinecap="round" opacity={0.9 * u * clamp((t - START) * 2)} />);
          }
          return <g key={i}>{segs}</g>;
        })}
        {[0, 1, 2].map((i) => {
          const p = pos(tt, i), [x, y] = toScreen(p, c);
          const near = Math.min(...[0, 1, 2].filter((j) => j !== i).map((j) => dist(p, pos(tt, j))));
          const glow = clamp(1 - near / 0.45);
          return <g key={i} opacity={clamp(t / 0.8)}>
            <circle cx={x} cy={y} r={38 + 30 * glow} fill={COLS[i]} opacity={0.4 + 0.4 * glow} filter="url(#halo)" />
            <circle cx={x} cy={y} r={10 + 3 * glow} fill="#fff" filter="url(#g)" />
          </g>;
        })}
        {t >= NUDGE && ring < 1 && (() => { const [x, y] = toScreen(pos(NUDGE, 0), cam(NUDGE)); return <circle cx={x} cy={y} r={14 + 90 * ring} fill="none" stroke={INK} strokeWidth={2} opacity={0.8 * (1 - ring)} filter="url(#g)" />; })()}
      </svg>
      <Title text="Three stars" />
      <Caption text="ONE ENDLESS DANCE" top={1360} op={0.7 * fade(t, 3, 4.2, 19.4, 20.2)} />
      <Caption text="NUDGE ONE" top={1360} op={0.7 * fade(t, 20.2, 20.7, 22.6, 23.6)} />
      <Caption text="TWO REMAIN" top={1360} op={0.7 * fade(t, 30.5, 31.8, 99, 100)} />
    </AbsoluteFill>
  );
};
