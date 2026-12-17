import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, Sky, SkyDefs, Title } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { COLS, GI, GJ, GOLD_FIELD, P, PING, ROWS, cellPos, hash, spacing, visible } from './params';

loadFonts();
export const DUR = 20, FPS = 60;
const H = 1920, L = 0.22;
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const radius = (s: number) => Math.min(6, Math.max(0.7, s * 0.05));
const alpha = (s: number) => { const r = radius(s); return Math.min(1, (L * s * s) / (Math.PI * r * r)); };

let last: { s: number; img: ImageData } | null = null;
/** every one of the 20,000,000 tickets is splatted, every frame */
const draw = (ctx: CanvasRenderingContext2D, s: number) => {
  if (last && last.s === s) return last.img;
  const buf = new Float32Array(W * H * 3), r = radius(s), b = alpha(s), [gx, gy] = GOLD_FIELD;
  const i0 = Math.max(0, Math.floor(gx - (P[0] + 8) / s)), i1 = Math.min(COLS - 1, Math.ceil(gx + (W - P[0] + 8) / s));
  const j0 = Math.max(0, Math.floor(gy - (P[1] + 8) / s)), j1 = Math.min(ROWS - 1, Math.ceil(gy + (H - P[1] + 8) / s));
  const add = (p: number, w: number, c: number[]) => { buf[p] += w * c[0]; buf[p + 1] += w * c[1]; buf[p + 2] += w * c[2]; };
  for (let j = j0; j <= j1; j++) {
    const u = j / ROWS, col = [0.91 - 0.3 * u, 0.9 - 0.12 * u, 0.87 + 0.04 * u]; // silver -> moon blue
    for (let i = i0; i <= i1; i++) {
      const [fx, fy] = cellPos(i, j), x = P[0] + (fx - gx) * s, y = P[1] + (fy - gy) * s;
      const v = b * 2.2 * Math.pow(hash(i, j, 3), 3), c = i === GI && j === GJ ? [0.91, 0.78, 0.48] : col;
      if (r <= 1) {
        const xi = Math.floor(x - 0.5), yi = Math.floor(y - 0.5), ax = x - 0.5 - xi, ay = y - 0.5 - yi, e = v * Math.PI * r * r;
        if (xi < 0 || yi < 0 || xi >= W - 1 || yi >= H - 1) continue;
        const p = (yi * W + xi) * 3;
        add(p, e * (1 - ax) * (1 - ay), c); add(p + 3, e * ax * (1 - ay), c); add(p + W * 3, e * (1 - ax) * ay, c); add(p + W * 3 + 3, e * ax * ay, c);
      } else {
        for (let yy = Math.max(0, Math.floor(y - r - 1)); yy <= Math.min(H - 1, Math.ceil(y + r + 1)); yy++)
          for (let xx = Math.max(0, Math.floor(x - r - 1)); xx <= Math.min(W - 1, Math.ceil(x + r + 1)); xx++) {
            const w = clamp(r + 0.5 - Math.hypot(xx + 0.5 - x, yy + 0.5 - y)); if (w > 0) add((yy * W + xx) * 3, v * w, c);
          }
      }
    }
  }
  const img = ctx.createImageData(W, H), d = img.data;
  for (let p = 0, q = 0; p < W * H; p++, q += 3) {
    const m = Math.max(buf[q], buf[q + 1], buf[q + 2]); if (m <= 0) continue;
    d[p * 4] = (255 * buf[q]) / m; d[p * 4 + 1] = (255 * buf[q + 1]) / m; d[p * 4 + 2] = (255 * buf[q + 2]) / m; d[p * 4 + 3] = 255 * Math.min(1, m);
  }
  last = { s, img };
  return img;
};

export const Lotto: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, s = spacing(t);
  const a = useRef<HTMLCanvasElement>(null), g = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (!a.current || !g.current) return;
    const img = draw(a.current.getContext('2d')!, s);
    a.current.getContext('2d')!.putImageData(img, 0, 0); g.current.getContext('2d')!.putImageData(img, 0, 0);
  }, [s]);
  const n = Math.round(visible(s)), shown = t > 15.6 ? 20000000 : n;
  const halo = 1 - fade(t, 6, 10), ping = t >= PING ? clamp((t - PING) / 1.6) : -1;
  const gr = Math.max(radius(s), 2.2);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky /></svg>
      <canvas ref={g} width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(7px)', opacity: 0.55 }} />
      <canvas ref={a} width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }} />
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs />
        <defs>
          <linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#030408" stopOpacity="0.95" /><stop offset="0.8" stopColor="#030408" stopOpacity="0.85" /><stop offset="1" stopColor="#030408" stopOpacity="0" /></linearGradient>
          <linearGradient id="bot" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#030408" stopOpacity="0.95" /><stop offset="0.75" stopColor="#030408" stopOpacity="0.8" /><stop offset="1" stopColor="#030408" stopOpacity="0" /></linearGradient>
        </defs>
        <rect x={0} y={0} width={W} height={440} fill="url(#top)" />
        <rect x={0} y={1350} width={W} height={570} fill="url(#bot)" />
        {halo > 0 && <circle cx={P[0]} cy={P[1]} r={gr + 22} fill="none" stroke={GOLD} strokeWidth={2} opacity={0.6 * halo * fade(t, 0.3, 1.2)} />}
        {halo > 0 && <circle cx={P[0]} cy={P[1]} r={gr} fill={GOLD} opacity={halo} filter="url(#g)" />}
        {ping >= 0 && <>
          <circle cx={P[0]} cy={P[1]} r={4 + 90 * ping} fill="none" stroke={GOLD} strokeWidth={2.5} opacity={1 - ping} />
          <circle cx={P[0]} cy={P[1]} r={3.2} fill={GOLD} opacity={fade(t, PING, PING + 0.3)} filter="url(#g)" />
        </>}
      </svg>
      <Title text="One winning ticket" />
      <div style={{ position: 'absolute', left: 0, width: W, top: 1378, textAlign: 'center', fontFamily: 'Cinzel', fontSize: 62, letterSpacing: 4, color: t > 15.6 ? GOLD : INK, opacity: 0.9 * fade(t, 1.5, 2.3) }}>{shown.toLocaleString('en-US')}</div>
      <Caption text="1 DOT = 1 TICKET" top={1480} op={0.65 * fade(t, 0.6, 1.6) * (1 - fade(t, 7, 8))} />
      <Caption text="YEAR-END JUMBO · ONE FIRST PRIZE" top={1480} op={0.7 * fade(t, 16.2, 17.2)} />
    </AbsoluteFill>
  );
};
