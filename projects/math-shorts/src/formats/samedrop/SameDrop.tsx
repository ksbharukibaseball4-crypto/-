import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, INK, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import D from './round1.json';

loadFonts();
export const DUR = 20, FPS = 60;
const COL = [flow(0), flow(0.5), flow(1)];
type B = { N: number; F: number; a: Int16Array };
let cache: B | null = null;
const useB = () => {
  const [d, setD] = useState<B | null>(cache);
  const [h] = useState(() => (cache ? null : delayRender('samedrop')));
  useEffect(() => { if (cache) return; fetch(staticFile('data/samedrop.bin')).then((r) => r.arrayBuffer()).then((buf) => { const a = new Int16Array(buf); cache = { N: a[0], F: a[1], a: a.subarray(4) }; setD(cache); if (h !== null) continueRender(h); }); }, [h]);
  return d;
};
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const P1 = D.P1 as number[][][];

export const SameDrop: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, d = useB(), ref = useRef<HTMLCanvasElement>(null);
  const k1 = Math.min(f, D.F - 1), tr = fade(t, D.T2 - 0.5, D.T2 + 2); // round-1 trails dim when round 2 starts
  useLayoutEffect(() => {
    if (!d || !ref.current) return;
    const ctx = ref.current.getContext('2d')!; ctx.clearRect(0, 0, W, 1920);
    const k = Math.min(f, d.F - 1);
    for (let i = 0; i < d.N; i++) {
      const x = d.a[(k * d.N + i) * 2]; if (x === -32768) continue;
      if (t < D.T2 + i * D.GAP2) continue;
      // short tail
      ctx.beginPath(); let first = true;
      for (let j = Math.max(0, k - 8); j <= k; j++) { const raw = d.a[(j * d.N + i) * 2]; if (raw === -32768) continue; const px = raw / 4, py = d.a[(j * d.N + i) * 2 + 1] / 4; if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py); }
      ctx.strokeStyle = 'rgba(233,230,223,0.35)'; ctx.lineWidth = 3; ctx.stroke();
      const X = x / 4, Y = d.a[(k * d.N + i) * 2 + 1] / 4, pr = d.a[(Math.max(0, k - 1) * d.N + i) * 2], pX = pr / 4, pY = d.a[(Math.max(0, k - 1) * d.N + i) * 2 + 1] / 4;
      const still = pr !== -32768 && Math.hypot(X - pX, Y - pY) < 0.6;
      ctx.fillStyle = still ? flow((X - 260) / 560) : '#fff'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = still ? 4 : 10; ctx.globalAlpha = still ? 0.85 : 1;
      ctx.beginPath(); ctx.arc(X, Y, D.R - 1, 0, 2 * Math.PI); ctx.fill(); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
  }, [d, f, t]);
  const path = (k: number) => 'M' + P1[k].slice(Math.round(D.T1 * FPS), k1 + 1).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky />
        {D.pegs.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={D.PR + 0.5} fill={INK} opacity={0.5} />)}
        {D.bins.map((x, i) => <line key={i} x1={x} y1={D.binTop} x2={x} y2={D.floor} stroke={INK} strokeWidth={1.2} opacity={0.22} />)}
        <path d={`M${D.side[0]} ${D.top} L${D.side[0]} ${D.floor} L${D.side[1]} ${D.floor} L${D.side[1]} ${D.top}`} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.35} />
        {t >= D.T1 && [0, 1, 2].map((k) => <path key={k} d={path(k)} fill="none" stroke={COL[k]} strokeWidth={2.6} opacity={0.85 - 0.55 * tr} filter="url(#g)" />)}
        {[0, 1, 2].map((k) => { const [x, y] = P1[k][k1]; return <g key={k}><circle cx={x} cy={y} r={26} fill={COL[k]} opacity={0.45} filter="url(#halo)" /><circle cx={x} cy={y} r={D.R} fill="#fff" filter="url(#g)" /></g>; })}
      </svg>
      <canvas ref={ref} width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }} />
      <Title text="Same drop" />
      <Caption text="THREE BALLS · 0.0001 APART" top={1450} op={0.7 * fade(t, 0.3, 1) * (1 - fade(t, D.T2 - 0.5, D.T2))} />
      <Caption text="SAME START · ANYWHERE" top={1450} op={0.75 * fade(t, D.T2 + 1, D.T2 + 2)} />
    </AbsoluteFill>
  );
};
