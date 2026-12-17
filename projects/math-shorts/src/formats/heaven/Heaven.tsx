import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, Title } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { ADV, M, orbit } from '../silk/orbit';

loadFonts();
export const DUR = 20, FPS = 60;
const H = 1920, NG = 300000, STRIDE = 4;
const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]);
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]); return a.map((v) => v / l); };
const FL = 560;
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ss = (u: number) => { const x = clamp(u); return x * x * (3 - 2 * x); };
/** heavenly palette by height: deep violet -> rose -> pale gold -> white */
const PAL = [[0.30, 0.25, 0.85], [0.55, 0.45, 1.0], [0.95, 0.55, 0.80], [1.0, 0.80, 0.50], [1.0, 0.97, 0.90]];
const pal = (u: number) => { const x = clamp(u) * (PAL.length - 1), i = Math.min(PAL.length - 2, Math.floor(x)), f = x - i; return PAL[i].map((c, k) => c + (PAL[i + 1][k] - c) * f); };
const grains = (t: number) => Math.floor(NG * ss((t - 0.2) / 4.5));
/** camera INSIDE the attractor: circles the central column, slowly rising toward the white crown, looking up-inward */
const cam = (t: number) => {
  const u = ss(t / 20), a = 0.4 + 0.2 * t, r = 0.9, z = 0.05 + 1.0 * u;
  const pos = [r * Math.cos(a), r * Math.sin(a), z], b = a + 1.1, tg = [0.55 * Math.cos(b), 0.55 * Math.sin(b), z + 0.55];
  const F = norm(sub(tg, pos)), R = norm(cross(F, [0, 0, 1])), U = cross(R, F);
  return { pos, F, R, U };
};
// fixed starfield
const STARS = Array.from({ length: 420 }, (_, i) => { const h = (k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }; return { x: h(1) * W, y: h(2) * H, r: 0.4 + 1.6 * h(3) ** 3, ph: h(4) * 6.28, sp: 0.5 + 2 * h(5), c: h(6) }; });

export const Heaven: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, ng = grains(t), O = orbit(), { pos, F, R, U } = cam(t);
  const sharp = useRef<HTMLCanvasElement>(null), soft = useRef<HTMLCanvasElement>(null), wide = useRef<HTMLCanvasElement>(null);
  /** perspective: returns [sx, sy, depth, z] (depth<=0 means behind) */
  const proj = (i: number) => {
    const dx = O[3 * i] - pos[0], dy = O[3 * i + 1] - pos[1], dz = O[3 * i + 2] - pos[2];
    const d = dx * F[0] + dy * F[1] + dz * F[2];
    if (d < 0.04) return [-1, -1, -1, 0];
    return [540 + FL * (dx * R[0] + dy * R[1] + dz * R[2]) / d, 960 - FL * (dx * U[0] + dy * U[1] + dz * U[2]) / d, d, O[3 * i + 2]];
  };
  useLayoutEffect(() => {
    const buf = new Float32Array(W * H * 3), exp = 1.1 * (NG / Math.max(40000, ng)) ** 0.3;
    for (let g = 0; g < ng; g++) {
      const tw = 0.8 + 0.2 * Math.sin(g * 12.9898 + t * (1 + (g % 7)));
      for (let s = 0; s < 2; s++) {
        const i = (g * STRIDE + f * ADV - s * 2) % M;
        const [u, v, zd, z] = proj(i), xi = u | 0, yi = v | 0; if (xi < 0 || yi < 0 || xi >= W || yi >= H) continue;
        if (zd < 0) continue;
        const w0 = tw * (1 - s * 0.35) * Math.min(5, 0.7 / zd), c = pal((z + 0.35) / 1.75);
        if (zd < 0.3) { // near dust: spread over a small disc so it reads as passing light
          const rr = Math.min(6, (0.3 / zd) | 0), w = w0 / ((2 * rr + 1) ** 2) * 3;
          for (let oy = -rr; oy <= rr; oy++) for (let ox = -rr; ox <= rr; ox++) {
            const X = xi + ox, Y = yi + oy; if (X < 0 || Y < 0 || X >= W || Y >= H || ox * ox + oy * oy > rr * rr) continue;
            const p = (Y * W + X) * 3; buf[p] += c[0] * w; buf[p + 1] += c[1] * w; buf[p + 2] += c[2] * w;
          }
        } else { const p = (yi * W + xi) * 3; buf[p] += c[0] * w0; buf[p + 1] += c[1] * w0; buf[p + 2] += c[2] * w0; }
      }
    }
    for (const cv of [sharp.current, soft.current, wide.current]) {
      if (!cv) continue; const ctx = cv.getContext('2d')!, img = ctx.createImageData(W, H), d = img.data;
      for (let p = 0, q = 0; p < W * H; p++, q += 3) {
        const r = buf[q], g = buf[q + 1], b = buf[q + 2]; if (r + g + b === 0) continue;
        const R = 1 - Math.exp(-r * exp), G = 1 - Math.exp(-g * exp), B = 1 - Math.exp(-b * exp), m = Math.max(R, G, B), wh = m > 0.85 ? (m - 0.85) * 4 : 0; // hot spots go to white
        d[4 * p] = 255 * Math.min(1, R + wh); d[4 * p + 1] = 255 * Math.min(1, G + wh); d[4 * p + 2] = 255 * Math.min(1, B + wh); d[4 * p + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }
  }, [f, ng]);
  const ray = 0.5 + 0.5 * Math.sin(t * 0.6);
  return (
    <AbsoluteFill style={{ background: '#02020a' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs>
          <radialGradient id="neb1" cx="30%" cy="35%" r="55%"><stop offset="0" stopColor="#3a2a7a" stopOpacity="0.55" /><stop offset="1" stopColor="#02020a" stopOpacity="0" /></radialGradient>
          <radialGradient id="neb2" cx="75%" cy="70%" r="50%"><stop offset="0" stopColor="#6a2a5e" stopOpacity="0.4" /><stop offset="1" stopColor="#02020a" stopOpacity="0" /></radialGradient>
          <radialGradient id="neb3" cx="50%" cy="52%" r="40%"><stop offset="0" stopColor="#1e3a7a" stopOpacity="0.5" /><stop offset="1" stopColor="#02020a" stopOpacity="0" /></radialGradient>
          <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff4d6" stopOpacity="0.32" /><stop offset="0.55" stopColor="#ffe7b0" stopOpacity="0.06" /><stop offset="1" stopColor="#ffe7b0" stopOpacity="0" /></linearGradient>
          <filter id="bl"><feGaussianBlur stdDeviation="40" /></filter>
          <filter id="sg" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <rect width={W} height={H} fill="url(#neb1)" style={{ transform: `translate(${-20 * Math.sin(t * 0.1)}px, ${10 * t}px)` }} />
        <rect width={W} height={H} fill="url(#neb2)" style={{ transform: `translate(${15 * Math.cos(t * 0.12)}px, ${-8 * t}px)` }} />
        <rect width={W} height={H} fill="url(#neb3)" />
        <path d={`M${540 - 70} 0 L${540 + 70} 0 L${540 + 330} ${H * 0.75} L${540 - 330} ${H * 0.75}Z`} fill="url(#beam)" filter="url(#bl)" opacity={(0.55 + 0.25 * ray) * fade(t, 0, 3)} />
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.c < 0.15 ? '#ffd9a8' : s.c > 0.85 ? '#bcd2ff' : '#fff'} opacity={(0.25 + 0.6 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph))) * (s.r > 1.2 ? 1 : 0.6)} filter={s.r > 1.4 ? 'url(#sg)' : undefined} />)}
      </svg>
      <canvas ref={wide} width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(38px)', opacity: 0.75, mixBlendMode: 'screen' }} />
      <canvas ref={soft} width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(7px)', opacity: 0.7, mixBlendMode: 'screen' }} />
      <canvas ref={sharp} width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, mixBlendMode: 'screen' }} />
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, mixBlendMode: 'screen' }}>
        <defs><filter id="hl" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="14" /></filter></defs>
      </svg>
      <Title text="Heaven from three lines" op={fade(t, 0.3, 1.3) * (1 - fade(t, 5, 6.5))} />
      <Caption text="ONE PATH · NEVER REPEATING" top={1490} op={0.7 * fade(t, 16.5, 17.5)} />
    </AbsoluteFill>
  );
};
