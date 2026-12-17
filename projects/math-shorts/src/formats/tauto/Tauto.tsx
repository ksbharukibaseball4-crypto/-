import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { ARRIVALS, CX, NB, START, ballTh, bottomY, pt } from './curve';

loadFonts();
const track = (k: number) => 'M' + Array.from({ length: 121 }, (_, i) => pt(k, -Math.PI + (2 * Math.PI * i) / 120)).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');

export const Tauto: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const last = ARRIVALS.filter((a) => a <= t).at(-1);
  const flash = last !== undefined ? clamp(1 - (t - last) / 0.7) : 0;
  const first = ARRIVALS[0], shown = clamp((t - first) / 0.5);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <SkyDefs /><Sky />
        {/* the finish: the line through every bottom */}
        <line x1={CX} y1={bottomY(0) - 60} x2={CX} y2={bottomY(NB - 1) + 40} stroke={INK} strokeWidth={1 + 2 * flash} opacity={0.15 + 0.7 * flash} filter="url(#g)" />
        {Array.from({ length: NB }, (_, k) => <path key={k} d={track(k)} fill="none" stroke={flow(k / (NB - 1))} strokeWidth={1.4} opacity={0.4} />)}
        {Array.from({ length: NB }, (_, k) => {
          const trail = Array.from({ length: 14 }, (_, j) => pt(k, ballTh(k, t - (14 - j) / 60)));
          const [x, y] = pt(k, ballTh(k, t)), c = flow(k / (NB - 1));
          return <g key={k}>
            <path d={'M' + trail.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(' L') + ` L${x.toFixed(1)} ${y.toFixed(1)}`} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" opacity={0.55} filter="url(#g)" />
            <circle cx={x} cy={y} r={28 + 14 * flash} fill={c} opacity={0.35 + 0.35 * flash} filter="url(#halo)" />
            <circle cx={x} cy={y} r={9} fill="#fff" filter="url(#g)" />
          </g>;
        })}
      </svg>
      <Title text="Different starts" />
      <Caption text="SAME ARRIVAL" top={1370} op={0.75 * shown} />
      {t < START && <Caption text="RELEASE" top={1370} op={0.4} />}
    </AbsoluteFill>
  );
};
