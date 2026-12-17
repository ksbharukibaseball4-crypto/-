import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, MOON, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import D from './pachi.json';

loadFonts();
export const DUR = 20, FPS = 60;
type B = { N: number; F: number; a: Int16Array };
let cache: B | null = null;
const useB = () => {
  const [d, setD] = useState<B | null>(cache);
  const [h] = useState(() => (cache ? null : delayRender('pachi')));
  useEffect(() => { if (cache) return; fetch(staticFile('data/pachi.bin')).then((r) => r.arrayBuffer()).then((buf) => { const a = new Int16Array(buf); cache = { N: a[0], F: a[1], a: a.subarray(4) }; setD(cache); if (h !== null) continueRender(h); }); }, [h]);
  return d;
};
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const HITS = D.hits as number[][], POCK = (D.pockets as number[][]).map((p) => p[0]), NP = POCK.length, TLAST = POCK[NP - 1];
const TRAIL = 7;

export const Pachi: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, d = useB(), ref = useRef<HTMLCanvasElement>(null);
  const bloom = fade(t, TLAST, TLAST + 1.2);
  useLayoutEffect(() => {
    if (!d || !ref.current) return;
    const ctx = ref.current.getContext('2d')!; ctx.clearRect(0, 0, W, 1920);
    // nails: tiny stars that flare when a ball really touches them
    const flare = new Float32Array(D.nails.length);
    for (const [ht, i] of HITS) { const u = t - ht; if (u >= 0 && u < 0.45) flare[i] = Math.max(flare[i], 1 - u / 0.45); }
    D.nails.forEach(([x, y], i) => {
      const fl = flare[i], c = flow(0.15 + 0.7 * ((1470 - y) / 940));
      ctx.globalAlpha = 0.55 + 0.45 * fl + 0.2 * bloom; ctx.fillStyle = fl > 0.05 ? '#fff' : c; ctx.shadowColor = c; ctx.shadowBlur = 6 + 14 * fl;
      ctx.beginPath(); ctx.arc(x, y, D.NR + 0.6 + 1.6 * fl, 0, 2 * Math.PI); ctx.fill();
    });
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    // balls with short light trails
    const at = (k: number, i: number) => { const o = (k * d.N + i) * 2; return d.a[o] === -32768 ? null : [d.a[o] / 4, d.a[o + 1] / 4]; };
    for (let i = 0; i < d.N; i++) {
      const p = at(f, i); if (!p) continue;
      for (let j = TRAIL; j >= 1; j--) {
        const q = f - j >= 0 ? at(f - j, i) : null, q2 = f - j + 1 >= 0 ? at(f - j + 1, i) : null; if (!q || !q2) continue;
        ctx.strokeStyle = `rgba(220,226,240,${0.32 * (1 - j / (TRAIL + 1))})`; ctx.lineWidth = D.BR * 1.4 * (1 - j / (TRAIL + 2)); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke();
      }
      const gr = ctx.createRadialGradient(p[0] - D.BR * 0.35, p[1] - D.BR * 0.4, 0.5, p[0], p[1], D.BR);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#d9dde6'); gr.addColorStop(1, '#6d7486');
      ctx.fillStyle = gr; ctx.shadowColor = 'rgba(200,215,240,0.8)'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(p[0], p[1], D.BR, 0, 2 * Math.PI); ctx.fill(); ctx.shadowBlur = 0;
    }
  }, [d, f]);
  // moon phase = balls in the pocket so far (smoothly), full at the last one
  const fill = POCK.reduce((s, pt) => s + clamp((t - pt) / 0.8), 0) / NP;
  const [mx, my, mr] = D.moon, rx = mr * Math.abs(1 - 2 * fill);
  const lit = fill <= 0.001 ? '' : fill >= 0.999 ? `M${mx} ${my - mr} A${mr} ${mr} 0 1 1 ${mx} ${my + mr} A${mr} ${mr} 0 1 1 ${mx} ${my - mr}Z` : `M${mx} ${my - mr} A${mr} ${mr} 0 0 1 ${mx} ${my + mr} A${rx} ${mr} 0 0 ${fill < 0.5 ? 0 : 1} ${mx} ${my - mr}Z`;
  const pk = POCK.reduce((m, pt) => Math.max(m, t >= pt ? 1 - clamp((t - pt) / 0.7) : 0), 0);
  const { cx, cy, R, RG } = D, la = (a: number, r: number) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
  const [g0x, g0y] = la(117, RG), [g1x, g1y] = la(212, RG), [o0x, o0y] = la(100, R), [o1x, o1y] = la(80, R);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky />
        <circle cx={cx} cy={cy} r={R} fill={MOON} opacity={0.025} />
        <path d={`M${o0x} ${o0y} A${R} ${R} 0 1 1 ${o1x} ${o1y}`} fill="none" stroke={INK} strokeWidth={2.2} opacity={0.55} />
        <path d={`M${g0x} ${g0y} A${RG} ${RG} 0 0 1 ${g1x} ${g1y}`} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.4} />
        <line x1={D.stop[0]} y1={D.stop[1]} x2={D.stop[2]} y2={D.stop[3]} stroke={GOLD} strokeWidth={3} opacity={0.6} strokeLinecap="round" />
        <defs><radialGradient id="mg" cx="62%" cy="38%" r="75%"><stop offset="0" stopColor="#FBEBC2" /><stop offset="0.55" stopColor={GOLD} /><stop offset="1" stopColor="#9C7E43" /></radialGradient></defs>
        {/* moon */}
        <circle cx={mx} cy={my} r={mr + 40 + 30 * bloom} fill={GOLD} opacity={0.08 + 0.25 * fill + 0.2 * bloom} filter="url(#halo)" />
        <circle cx={mx} cy={my} r={mr} fill="#0b0e18" stroke={INK} strokeWidth={1.2} strokeOpacity={0.35} />
        {lit && <path d={lit} fill="url(#mg)" opacity={0.92} filter="url(#g)" />}
        {/* windmills: turned only by the balls */}
        {D.wm.map(([x, y], i) => { const a = D.mills[Math.min(f, D.F - 1)][i]; return <g key={i}>
          {[0, 1, 2, 3].map((k) => { const b = a + (k * Math.PI) / 2; return <line key={k} x1={x} y1={y} x2={x + D.wmL * Math.cos(b)} y2={y + D.wmL * Math.sin(b)} stroke={flow(0.5)} strokeWidth={3} strokeLinecap="round" opacity={0.75} />; })}
          <circle cx={x} cy={y} r={4} fill={INK} opacity={0.7} /></g>; })}
        {/* centre pocket */}
        <path d={`M${D.heso[0] - 10} ${D.heso[1]} L${D.heso[0] - 10} ${D.heso[1] + 22} L${D.heso[0] + 10} ${D.heso[1] + 22} L${D.heso[0] + 10} ${D.heso[1]}`} fill="none" stroke={GOLD} strokeWidth={2} opacity={0.6 + 0.4 * pk} />
        {pk > 0 && <circle cx={D.heso[0]} cy={D.heso[1] + 10} r={10 + 70 * (1 - pk)} fill="none" stroke={GOLD} strokeWidth={2} opacity={pk} />}
        {bloom > 0 && <circle cx={mx} cy={my} r={mr + 260 * bloom} fill="none" stroke={GOLD} strokeWidth={2} opacity={0.7 * (1 - bloom)} />}
      </svg>
      <canvas ref={ref} width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }} />
      <Title text="Pachinko" />
      <Caption text={`${NP} BALLS IN · FULL MOON`} top={1500} op={0.75 * fade(t, TLAST + 0.6, TLAST + 1.4)} />
    </AbsoluteFill>
  );
};
