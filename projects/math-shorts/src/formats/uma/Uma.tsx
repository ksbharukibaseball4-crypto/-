import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, Title } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import D from './uma.json';

loadFonts();
export const DUR = 20, FPS = 60;
const H = 1920;
type B = { N: number; F: number; a: Int16Array };
let cache: B | null = null;
const useB = () => {
  const [d, setD] = useState<B | null>(cache);
  const [h] = useState(() => (cache ? null : delayRender('uma')));
  useEffect(() => { if (cache) return; fetch(staticFile('data/uma.bin')).then((r) => r.arrayBuffer()).then((buf) => { const a = new Int16Array(buf); cache = { N: a[0], F: a[1], a: a.subarray(4) }; setD(cache); if (h !== null) continueRender(h); }); }, [h]);
  return d;
};
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const COL = D.col as number[], HITS = D.hitsAll as number[][], PEGS = D.pegs as number[][], [BX0, BX1, BT, BY] = D.box as number[], TD = D.tdone;
const NW = COL.filter((c) => c === 1).length;
const RGB = [[72, 92, 210], [255, 244, 222], [255, 205, 110]], SILVER = [178, 190, 232];
/** a grain shows one neutral silver until it reaches the star-pegs; there its own colour lights up */
const colAt = (k: number, y: number) => { const u = 1, c = RGB[k]; return `rgb(${c.map((v, j) => Math.round(SILVER[j] + (v - SILVER[j]) * u)).join(',')})`; };
const STARS = Array.from({ length: 260 }, (_, i) => { const h = (k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }; return [h(1) * W, h(2) * H, 0.4 + 1.3 * h(3) ** 4, h(4) * 6.28, 0.4 + 1.5 * h(5)]; });

export const Uma: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, d = useB(), sharp = useRef<HTMLCanvasElement>(null), glow = useRef<HTMLCanvasElement>(null);
  const done = fade(t, TD + 0.2, TD + 1.4);
  useLayoutEffect(() => {
    if (!d) return;
    const at = (k: number, i: number, c: number) => d.a[(Math.max(0, k) * d.N + i) * 2 + c] / 4;
    for (const cv of [sharp.current, glow.current]) {
      if (!cv) continue; const ctx = cv.getContext('2d')!; ctx.clearRect(0, 0, W, H);
      // stars
      for (const [x, y, r, ph, sp] of STARS) { ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * sp + ph)); ctx.fillStyle = '#dfe6ff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }
      // pegs: faint stars that flare when a grain really touches them
      const fl = new Float32Array(PEGS.length);
      for (const [ht, i] of HITS) { const u = t - ht; if (u >= 0 && u < 0.35) fl[i] = Math.max(fl[i], 1 - u / 0.35); }
      PEGS.forEach(([x, y], i) => { ctx.globalAlpha = 0.35 + 0.65 * fl[i]; ctx.fillStyle = fl[i] > 0.05 ? '#fff6dc' : '#9aa6d6'; ctx.beginPath(); ctx.arc(x, y, 1.6 + 2.2 * fl[i], 0, 6.283); ctx.fill(); });
      // grains
      for (let i = 0; i < d.N; i++) {
        const x = at(f, i, 0), y = at(f, i, 1), x0 = at(f - 3, i, 0), y0 = at(f - 3, i, 1), c = colAt(COL[i], y);
        const still = Math.abs(x - x0) + Math.abs(y - y0) < 1.5;
        const tw = still && y < 760 ? 0.75 + 0.25 * Math.sin(t * 3 + i * 1.7) : 1;
        if (!still) { ctx.globalAlpha = 0.45; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); }
        ctx.globalAlpha = tw; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, COL[i] === 2 && y > 760 ? 4.2 : 3.3, 0, 6.283); ctx.fill();
      }
      // glass box + funnel: faint, glints when the sheep is complete
      ctx.globalAlpha = 0.22 + 0.6 * done * (1 - 0.6 * fade(t, TD + 1.4, TD + 3)); ctx.strokeStyle = '#c8d4ff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(20, 1180); ctx.lineTo(BX0, BT); ctx.lineTo(BX0, BY); ctx.lineTo(BX1, BY); ctx.lineTo(BX1, BT); ctx.lineTo(1060, 1180); ctx.lineTo(1060, 0); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }, [d, f]);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <canvas ref={glow} width={W} height={H} style={{ position: 'absolute', filter: 'blur(9px)', opacity: 0.8, mixBlendMode: 'screen' }} />
      <canvas ref={sharp} width={W} height={H} style={{ position: 'absolute', mixBlendMode: 'screen' }} />
      <Title text="2027" op={fade(t, TD + 0.8, TD + 2)} />
      <Caption text="HORSE → SHEEP" top={440} op={0.6 * fade(t, TD + 1.4, TD + 2.4)} />
      <Caption text={`${NW.toLocaleString("en-US")} WHITE GRAINS · HORSE = SHEEP`} top={560} op={0.4 * fade(t, TD + 2.2, TD + 3.2)} />
      <Caption text="COLOUR = WHERE IT LANDED" top={606} op={0.4 * fade(t, TD + 2.2, TD + 3.2)} />
    </AbsoluteFill>
  );
};
