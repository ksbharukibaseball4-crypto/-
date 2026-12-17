import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import D from './drum.json';

loadFonts();
export const DUR = 20, FPS = 60;
const PAL = [flow(0), flow(0.5), flow(1)];
type B = { N: number; F: number; a: Int16Array };
let cache: B | null = null;
const useB = () => {
  const [d, setD] = useState<B | null>(cache);
  const [h] = useState(() => (cache ? null : delayRender('drum')));
  useEffect(() => { if (cache) return; fetch(staticFile('data/drum.bin')).then((r) => r.arrayBuffer()).then((buf) => { const a = new Int16Array(buf); cache = { N: a[0], F: a[1], a: a.subarray(4) }; setD(cache); if (h !== null) continueRender(h); }); }, [h]);
  return d;
};
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

export const Drum: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, d = useB(), ref = useRef<HTMLCanvasElement>(null);
  const k = Math.min(f, D.F - 1), A = D.ang[k], { cx, cy, R } = D;
  useLayoutEffect(() => {
    if (!d || !ref.current) return;
    const ctx = ref.current.getContext('2d')!; ctx.clearRect(0, 0, W, 1920);
    for (let i = 0; i < d.N; i++) {
      const x = d.a[(k * d.N + i) * 2] / 4, y = d.a[(k * d.N + i) * 2 + 1] / 4, c = PAL[D.colors[i]];
      ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(x, y, D.br - 1.5, 0, 2 * Math.PI); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(x - D.br * 0.3, y - D.br * 0.3, D.br * 0.28, 0, 2 * Math.PI); ctx.fill();
    }
  }, [d, k]);
  const g0 = D.gapA + D.gap + A, g1 = D.gapA + 2 * Math.PI - D.gap + A;
  const exited = D.exits.filter((e) => e[0] <= t).length;
  const flash = D.exits.reduce((m, e) => Math.max(m, t >= e[0] ? 1 - clamp((t - e[0]) / 0.6) : 0), 0);
  const fu = D.funnel, tu = D.tube;
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky />
        <circle cx={cx} cy={cy} r={R} fill={flow(0.5)} opacity={0.05} />
        <path d={`M${cx + R * Math.cos(g0)} ${cy + R * Math.sin(g0)} A${R} ${R} 0 1 1 ${cx + R * Math.cos(g1)} ${cy + R * Math.sin(g1)}`} fill="none" stroke={INK} strokeWidth={3} opacity={0.65} />
        {D.baffles.map((q, i) => { const a = q + A; return <line key={i} x1={cx + R * Math.cos(a)} y1={cy + R * Math.sin(a)} x2={cx + D.inner * Math.cos(a)} y2={cy + D.inner * Math.sin(a)} stroke={INK} strokeWidth={2.5} opacity={0.55} />; })}
        <circle cx={cx} cy={cy} r={6} fill={INK} opacity={0.5} />
        <path d={`M${fu[0]} ${fu[1]} L${fu[2]} ${fu[3]} L${tu[0]} ${tu[3]} L${tu[1]} ${tu[3]} L${fu[4]} ${fu[5]} L${fu[6]} ${fu[1]}`} fill="none" stroke={INK} strokeWidth={2} opacity={0.5} />
        <rect x={tu[0] - 10} y={tu[2]} width={tu[1] - tu[0] + 20} height={tu[3] - tu[2]} fill={flow(0.5)} opacity={0.05 + 0.12 * flash} filter="url(#halo)" />
      </svg>
      <canvas ref={ref} width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }} />
      <Title text="Which comes out?" />
      <Caption text="48 BALLS · THREE COLOURS" top={1490} op={0.65 * fade(t, 0.5, 1.5) * (1 - fade(t, 7, 8))} />
      <Caption text="EVERY BALL · SAME CHANCE" top={1490} op={0.75 * fade(t, 12.5, 13.5)} />
      <div style={{ position: 'absolute', left: tu[1] + 40, top: tu[3] - 60, fontFamily: 'Cinzel', fontSize: 40, color: INK, opacity: 0.6 * fade(t, 4, 5) }}>{exited}</div>
    </AbsoluteFill>
  );
};
