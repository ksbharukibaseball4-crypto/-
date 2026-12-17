import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, MOON, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { DAYS, P_E, R_E, R_V, SCALE, STEP, SX, SY, SYN, START, DRAW, dayAt, earth, venus } from './orbit';

loadFonts();
const CHUNKS = 16;   // lines are grouped so each group gets its own colour along the gold -> blue flow

export const Venus: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const d = dayAt(t), done = t >= START + DRAW, dT = t - (START + DRAW);
  const n = Math.floor(d / STEP);
  const groups: string[] = Array.from({ length: CHUNKS }, () => '');
  for (let k = 0; k <= n; k++) {
    const dd = k * STEP, e = earth(dd), v = venus(dd);
    groups[Math.min(CHUNKS - 1, Math.floor((dd / DAYS) * CHUNKS))] += `M${e[0].toFixed(1)} ${e[1].toFixed(1)}L${v[0].toFixed(1)} ${v[1].toFixed(1)}`;
  }
  const e = earth(d), v = venus(d);
  // the five inferior conjunctions (Venus between Sun and Earth): the points of a pentagram
  const conj = [1, 2, 3, 4, 5].map((k) => k * SYN).filter((c) => c <= d).map((c) => earth(c));
  const star = done ? clamp((dT - 0.6) / 1.5) : 0;
  const glow = done ? clamp(dT / 0.8) : 0;
  const year = Math.min(8, Math.floor(d / P_E) + 1);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <SkyDefs /><Sky />
        <circle cx={SX} cy={SY} r={SCALE * R_E} fill="none" stroke={MOON} strokeWidth={1} opacity={0.18} />
        <circle cx={SX} cy={SY} r={SCALE * R_V} fill="none" stroke={GOLD} strokeWidth={1} opacity={0.18} />
        <g opacity={0.9 - 0.1 * glow}>
          {groups.map((p, i) => p && <path key={i} d={p} stroke={flow(i / (CHUNKS - 1))} strokeWidth={1} opacity={0.32 + 0.15 * glow} fill="none" />)}
        </g>
        {glow > 0 && <g filter="url(#halo)" opacity={0.35 * glow}>{groups.map((p, i) => <path key={i} d={p} stroke={flow(i / (CHUNKS - 1))} strokeWidth={2} fill="none" />)}</g>}
        {/* pentagram through the conjunction points, drawn at the end */}
        {star > 0 && conj.length === 5 && (() => {
          const order = [0, 1, 2, 3, 4, 0].map((k) => conj[k]);
          const len = order.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - order[i][0], p[1] - order[i][1]), 0);
          return <path d={'M' + order.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L')} fill="none" stroke={INK} strokeWidth={1.8} opacity={0.8} strokeDasharray={`${len * star} ${len}`} filter="url(#g)" />;
        })()}
        {conj.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={5} fill={INK} opacity={0.8} filter="url(#g)" />)}
        {!done && <line x1={e[0]} y1={e[1]} x2={v[0]} y2={v[1]} stroke="#fff" strokeWidth={2} opacity={0.75} filter="url(#g)" />}
        {/* Sun, Venus, Earth */}
        <circle cx={SX} cy={SY} r={40} fill={GOLD} opacity={0.35} filter="url(#halo)" /><circle cx={SX} cy={SY} r={10} fill="#fff" filter="url(#g)" />
        <circle cx={v[0]} cy={v[1]} r={24} fill={GOLD} opacity={0.45} filter="url(#halo)" /><circle cx={v[0]} cy={v[1]} r={8} fill="#fff" filter="url(#g)" />
        <circle cx={e[0]} cy={e[1]} r={24} fill={MOON} opacity={0.45} filter="url(#halo)" /><circle cx={e[0]} cy={e[1]} r={8} fill="#fff" filter="url(#g)" />
      </svg>
      <Title text="Earth & Venus" />
      <Caption text={done ? 'EVERY EIGHT YEARS' : `YEAR ${year} · 8`} top={1340} op={0.6} />
    </AbsoluteFill>
  );
};
