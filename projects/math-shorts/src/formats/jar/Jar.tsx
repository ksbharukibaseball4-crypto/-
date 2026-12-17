import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { FPS, STOP, shake } from './params';

loadFonts();
type Data = { N: number; NB: number; F: number; r: Float32Array; fr: Int16Array };
let cache: Data | null = null;
const useJar = () => {
  const [d, setD] = useState<Data | null>(cache);
  const [h] = useState(() => (cache ? null : delayRender('jar data')));
  useEffect(() => {
    if (cache) return;
    fetch(staticFile('data/jar.bin')).then((res) => res.arrayBuffer()).then((buf) => {
      const a = new Int16Array(buf), N = a[0], NB = a[1], F = a[2];
      cache = { N, NB, F, r: Float32Array.from(a.slice(4, 4 + N), (v) => v / 1000), fr: a.subarray(4 + N) };
      setD(cache); if (h !== null) continueRender(h);
    });
  }, [h]);
  return d;
};

const D = 24, JX = 540 - 10 * D, FLOOR = 1300, LID = 32;
const fade = (t: number, a: number, b: number, c: number, e: number) => clamp((t - a) / (b - a)) * (1 - clamp((t - c) / (e - c)));

export const Jar: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, d = useJar();
  const oy = -shake(t) * D; // screen offset of the whole jar
  if (!d) return null;
  const k = Math.min(f, d.F - 1), base = k * 2 * d.N;
  const P = (i: number) => [JX + (d.fr[base + 2 * i] / 100) * D, FLOOR + oy - (d.fr[base + 2 * i + 1] / 100) * D];
  const small = [], big = [];
  for (let i = d.NB; i < d.N; i++) { const [x, y] = P(i); small.push(<circle key={i} cx={x} cy={y} r={d.r[i] * D - 1.6} fill="none" stroke={flow(0.62 + 0.38 * ((i * 37) % 11) / 10)} strokeWidth={1.6} opacity={0.6} />); }
  for (let i = 0; i < d.NB; i++) {
    const [x, y] = P(i), R = d.r[i] * D - 2;
    big.push(<g key={i}><circle cx={x} cy={y} r={R} fill={GOLD} opacity={0.22} filter="url(#halo)" /><circle cx={x} cy={y} r={R} fill="#030408" stroke={GOLD} strokeWidth={2.6} filter="url(#g)" /></g>);
  }
  const top = FLOOR + oy - LID * D, x0 = JX, x1 = JX + 20 * D;
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <SkyDefs /><Sky />
        <path d={`M${x0 - 3} ${top} L${x0 - 3} ${FLOOR + oy - 24} Q${x0 - 3} ${FLOOR + oy + 3} ${x0 + 24} ${FLOOR + oy + 3} L${x1 - 24} ${FLOOR + oy + 3} Q${x1 + 3} ${FLOOR + oy + 3} ${x1 + 3} ${FLOOR + oy - 24} L${x1 + 3} ${top}`} fill="none" stroke={INK} strokeWidth={2} opacity={0.45} />
        <rect x={x0 - 16} y={top - 16} width={x1 - x0 + 32} height={14} rx={4} fill="none" stroke={INK} strokeWidth={1.6} opacity={0.35} />
        {small}{big}
      </svg>
      <Title text="Shake the jar" />
      <Caption text="THE BIG ONES RISE" top={1400} op={0.75 * fade(t, STOP - 6, STOP - 4.5, 99, 100)} />
    </AbsoluteFill>
  );
};
