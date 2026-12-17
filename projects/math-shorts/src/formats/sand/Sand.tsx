import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { FLOOR, FPS, GUIDE_AT, HALF, PX, SLOPE, SRC_Y, heightAt } from './params';

loadFonts();
type Data = { N: number; F: number; r: Float32Array; fr: Int16Array };
let cache: Data | null = null;
const useSand = () => {
  const [d, setD] = useState<Data | null>(cache);
  const [h] = useState(() => (cache ? null : delayRender('sand data')));
  useEffect(() => {
    if (cache) return;
    fetch(staticFile('data/sand.bin')).then((res) => res.arrayBuffer()).then((buf) => {
      const a = new Int16Array(buf), N = a[0], F = a[1];
      cache = { N, F, r: Float32Array.from(a.slice(4, 4 + N), (v) => v / 1000), fr: a.subarray(4 + N) };
      setD(cache); if (h !== null) continueRender(h);
    });
  }, [h]);
  return d;
};
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const TAN = Math.tan((SLOPE * Math.PI) / 180);

export const Sand: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, d = useSand();
  if (!d) return null;
  const k = Math.min(f, d.F - 1), base = k * 2 * d.N, grains = [];
  for (let i = 0; i < d.N; i++) {
    const xr = d.fr[base + 2 * i]; if (xr === -32768) continue;
    const x = 540 + (xr / 100) * PX, y = FLOOR - (d.fr[base + 2 * i + 1] / 100) * PX;
    if (y > 1500) continue;
    grains.push(<circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={(d.r[i] * PX - 0.8).toFixed(2)} fill={flow(i / (d.N - 1))} opacity={0.88} />);
  }
  const H = heightAt(k), g0 = 0, g = fade(t, GUIDE_AT, GUIDE_AT + 1.5), top = FLOOR - H * PX, w = (H / TAN) * PX, wc = Math.min(w, HALF * PX); void g0;
  const arc = (s: number) => { const x0 = 540 + s * w, R = 120; return `M${x0 - s * R} ${FLOOR} A${R} ${R} 0 0 ${s < 0 ? 0 : 1} ${(x0 - s * R * Math.cos((SLOPE * Math.PI) / 180)).toFixed(1)} ${(FLOOR - R * Math.sin((SLOPE * Math.PI) / 180)).toFixed(1)}`; };
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <SkyDefs /><Sky />
        <line x1={540 - HALF * PX} y1={FLOOR + 1} x2={540 + HALF * PX} y2={FLOOR + 1} stroke={INK} strokeWidth={1.5} opacity={0.4} />
        <path d={`M522 ${FLOOR - SRC_Y * PX - 40} L534 ${FLOOR - SRC_Y * PX - 8} L546 ${FLOOR - SRC_Y * PX - 8} L558 ${FLOOR - SRC_Y * PX - 40}`} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.4} />
        {grains}
        {g > 0 && <g opacity={g}>
          <path d={`M${(540 - wc).toFixed(1)} ${(FLOOR - (w - wc) * TAN).toFixed(1)} L540 ${top.toFixed(1)} L${(540 + wc).toFixed(1)} ${(FLOOR - (w - wc) * TAN).toFixed(1)}`} fill="none" stroke={GOLD} strokeWidth={1.8} strokeDasharray="10 9" opacity={0.85} filter="url(#g)" />
          {[-1, 1].map((s) => <path key={s} d={arc(s)} fill="none" stroke={GOLD} strokeWidth={2.5} filter="url(#g)" opacity={clamp((HALF * PX - w) / 60)} />)}
        </g>}
      </svg>
      <Title text="Falling sand" />
      <Caption text="ALWAYS THE SAME SLOPE" top={1300} op={0.75 * fade(t, GUIDE_AT + 3, GUIDE_AT + 4.5)} />
    </AbsoluteFill>
  );
};
