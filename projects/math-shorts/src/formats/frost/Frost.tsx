import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { FPS, GROW_END, WALK, stickTime, stuckAt, walkerStride } from './timing';

loadFonts();
type Data = { N: number; TR: number; rmax: number; a: Int16Array; col: string[]; reach: Float32Array };
let cache: Data | null = null;
const useData = () => {
  const [d, setD] = useState<Data | null>(cache);
  const [h] = useState(() => (cache ? null : delayRender('dla')));
  useEffect(() => {
    if (cache) return;
    fetch(staticFile('data/dla.bin')).then((r) => r.arrayBuffer()).then((buf) => {
      const a = new Int16Array(buf), N = a[0], TR = a[1], rmax = a[2] / 10;
      const col = Array.from({ length: N }, (_, i) => flow(Math.min(1, Math.hypot(a[4 + 2 * i], a[5 + 2 * i]) / 10 / rmax)));
      const reach = new Float32Array(N); let m = 0;
      for (let i = 0; i < N; i++) { m = Math.max(m, Math.hypot(a[4 + 2 * i], a[5 + 2 * i]) / 10); reach[i] = m; }
      cache = { N, TR, rmax, a, col, reach }; setD(cache); if (h !== null) continueRender(h);
    });
  }, [h]);
  return d;
};
const CX = 540, CY = 930, RAD = 440;
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

export const Frost: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, d = useData(), ref = useRef<HTMLCanvasElement>(null);
  const n = Math.floor(stuckAt(t));
  useLayoutEffect(() => {
    if (!d || !ref.current) return;
    const ctx = ref.current.getContext('2d')!, a = d.a;
    const S = RAD / Math.max(1.12 * d.reach[Math.max(0, n - 1)], 14);
    ctx.clearRect(0, 0, W, 1920); ctx.globalCompositeOperation = 'lighter';
    const sz = Math.max(2.2, S * 1.05);
    for (let i = 0; i < n; i++) {
      const x = CX + (a[4 + 2 * i] / 10) * S, y = CY + (a[5 + 2 * i] / 10) * S;
      ctx.fillStyle = d.col[i]; ctx.globalAlpha = 0.9;
      if (sz > 4) { ctx.beginPath(); ctx.arc(x, y, sz * 0.46, 0, 2 * Math.PI); ctx.fill(); } else ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    }
    const wv = 1 - clamp((t - 5.5) / 1.5); // walkers fade once growth speeds up
    if (wv <= 0) return;
    // wandering walkers: each drawn moving along its real last steps during the WALK seconds before it sticks
    const stride = walkerStride(t), i0 = Math.max(1, Math.floor(stuckAt(t - 0.0001)) + 1), i1 = Math.min(d.N - 1, Math.floor(stuckAt(t + WALK)));
    ctx.globalCompositeOperation = 'source-over';
    for (let i = i0; i <= i1; i++) {
      if (i % stride) continue;
      const u = 1 - (stickTime(i) - t) / WALK; if (u < 0 || u > 1) continue;
      const base = 4 + 2 * d.N + i * d.TR * 2, upto = Math.floor(u * (d.TR - 1));
      ctx.beginPath();
      for (let k = Math.max(0, upto - 16); k <= upto; k++) { const x = CX + (a[base + 2 * k] / 10) * S, y = CY + (a[base + 2 * k + 1] / 10) * S; k === Math.max(0, upto - 16) ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.strokeStyle = `rgba(233,230,223,${0.3 * wv})`; ctx.lineWidth = Math.max(1.2, S * 0.25); ctx.stroke();
      const x = CX + (a[base + 2 * upto] / 10) * S, y = CY + (a[base + 2 * upto + 1] / 10) * S;
      ctx.globalAlpha = 0.9 * wv; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, Math.max(3, S * 0.5), 0, 2 * Math.PI); ctx.fill();
    }
  }, [d, n, t]);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky />
        <circle cx={CX} cy={CY} r={40} fill={flow(0)} opacity={0.5 * fade(t, 0.2, 1)} filter="url(#halo)" />
      </svg>
      <canvas ref={ref} width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0, filter: 'drop-shadow(0 0 4px rgba(233,199,122,0.35))' }} />
      <Title text="Random wandering" />
      <Caption text="EACH ONE LOST" top={1440} op={0.6 * fade(t, 1.5, 2.3) * (1 - fade(t, 6, 7))} />
      <Caption text="GROWS LIKE FROST" top={1440} op={0.75 * fade(t, GROW_END - 2, GROW_END - 0.5)} />
    </AbsoluteFill>
  );
};
