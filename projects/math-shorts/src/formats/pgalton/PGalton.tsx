import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import E from './events.json';

loadFonts();
export const DUR = 20, FPS = 60, CURVE_AT = 17;
type Data = { N: number; F: number; fr: Int16Array };
let cache: Data | null = null;
const useData = () => {
  const [d, setD] = useState<Data | null>(cache);
  const [h] = useState(() => (cache ? null : delayRender('pgalton')));
  useEffect(() => {
    if (cache) return;
    fetch(staticFile('data/pgalton.bin')).then((r) => r.arrayBuffer()).then((buf) => { const a = new Int16Array(buf); cache = { N: a[0], F: a[1], fr: a.subarray(4) }; setD(cache); if (h !== null) continueRender(h); });
  }, [h]);
  return d;
};
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const X0 = E.binX[0], X1 = E.binX[E.binX.length - 1];
const colX = (x: number) => flow((x - X0) / (X1 - X0));

export const PGalton: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, d = useData(), ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (!d || !ref.current) return;
    const ctx = ref.current.getContext('2d')!, k = Math.min(f, d.F - 1), p = Math.max(0, k - 1), A = d.fr;
    ctx.clearRect(0, 0, W, 1920);
    for (let i = 0; i < d.N; i++) {
      const xr = A[k * 2 * d.N + 2 * i]; if (xr === -32768) continue;
      const x = xr / 4, y = A[k * 2 * d.N + 2 * i + 1] / 4;
      const px = A[p * 2 * d.N + 2 * i] / 4, py = A[p * 2 * d.N + 2 * i + 1] / 4;
      const v = A[p * 2 * d.N + 2 * i] === -32768 ? 99 : Math.hypot(x - px, y - py);
      const still = clamp(1 - v / 1.5), col = colX(x);
      ctx.globalAlpha = 1; ctx.fillStyle = still > 0.5 ? col : '#ffffff';
      ctx.shadowColor = still > 0.5 ? col : 'rgba(255,255,255,0.8)'; ctx.shadowBlur = still > 0.5 ? 4 : 10;
      ctx.beginPath(); ctx.arc(x, y, E.R - 1, 0, 2 * Math.PI); ctx.fill();
    }
  }, [d, f]);
  // curve: a normal curve with the same mean and spread as where the balls actually landed, scaled to the tallest pile
  const c = E.counts, tot = c.reduce((a, b) => a + b, 0), cx = (b: number) => (E.binX[b] + E.binX[b + 1]) / 2;
  const mean = c.reduce((a, n, b) => a + n * cx(b), 0) / tot, sd = Math.sqrt(c.reduce((a, n, b) => a + n * (cx(b) - mean) ** 2, 0) / tot);
  const peakH = (Math.max(...c) / 2) * (E.R * 2 * 0.88);
  const pts = Array.from({ length: 161 }, (_, i) => { const x = X0 + ((X1 - X0) * i) / 160; return `${x.toFixed(1)} ${(E.floor - peakH * Math.exp(-((x - mean) ** 2) / (2 * sd * sd)) - 4).toFixed(1)}`; });
  const cu = fade(t, CURVE_AT, CURVE_AT + 1.2);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky />
        {E.pegs.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={E.PR - 1} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.45} />)}
        {E.binX.map((x, i) => <line key={i} x1={x} y1={E.binTop} x2={x} y2={E.floor} stroke={INK} strokeWidth={1.2} opacity={0.22} />)}
        <line x1={X0} y1={E.floor} x2={X1} y2={E.floor} stroke={INK} strokeWidth={1.5} opacity={0.45} />
        <line x1={X0} y1={E.top} x2={X0} y2={E.floor} stroke={INK} strokeWidth={1.5} opacity={0.3} />
        <line x1={X1} y1={E.top} x2={X1} y2={E.floor} stroke={INK} strokeWidth={1.5} opacity={0.3} />
        <path d={`M${E.funnel[0]} ${E.funnel[1]} L${E.funnel[2]} ${E.funnel[3]} M${1080 - E.funnel[0]} ${E.funnel[1]} L${1080 - E.funnel[2]} ${E.funnel[3]}`} stroke={INK} strokeWidth={1.5} opacity={0.4} />
      </svg>
      <canvas ref={ref} width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }} />
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        {cu > 0 && <path d={'M' + pts.join(' L')} fill="none" stroke={GOLD} strokeWidth={3} opacity={cu} filter="url(#g)" strokeDasharray={1400} strokeDashoffset={1400 * (1 - cu)} />}
      </svg>
      <Title text="Bounce" />
      <Caption text="EVERY BOUNCE RANDOM" top={1470} op={0.65 * fade(t, 2, 3) * (1 - fade(t, CURVE_AT - 1, CURVE_AT))} />
      <Caption text="YET ALWAYS THIS SHAPE" top={1470} op={0.75 * fade(t, CURVE_AT, CURVE_AT + 1)} />
    </AbsoluteFill>
  );
};
