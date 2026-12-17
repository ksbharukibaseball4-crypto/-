import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, Sky, SkyDefs, Title } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { ADV, M, NG, STRIDE, TRACER, grainsAt, orbit, view } from './orbit';

loadFonts();
export const DUR = 20, FPS = 60;
const H = 1920, CX = 540, CY = 950, SC = 300;
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const C3 = [[0.91, 0.78, 0.48], [0.91, 0.9, 0.87], [0.61, 0.78, 0.91]]; // gold, silver, moon
const col = (z: number) => { const u = clamp((z + 0.2) / 1.6); return u < 0.5 ? C3[2].map((c, i) => c + (C3[1][i] - c) * u * 2) : C3[1].map((c, i) => c + (C3[0][i] - c) * (u - 0.5) * 2); };

export const Silk: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, ref = useRef<HTMLCanvasElement>(null), glow = useRef<HTMLCanvasElement>(null);
  const { th, ph } = view(t), ng = grainsAt(t), O = orbit();
  const proj = (i: number) => {
    const x = O[3 * i], y = O[3 * i + 1], z = O[3 * i + 2];
    const X = x * Math.cos(th) - y * Math.sin(th), Y = x * Math.sin(th) + y * Math.cos(th);
    const Yv = Y * Math.cos(ph) - (z - 0.6) * Math.sin(ph), Zd = Y * Math.sin(ph) + (z - 0.6) * Math.cos(ph);
    return [CX + SC * X, CY + SC * Yv, Zd, z];
  };
  useLayoutEffect(() => {
    const buf = new Float32Array(W * H * 3), exp = 0.5 * (120000 / Math.max(20000, ng)) ** 0.25;
    for (let g = 0; g < ng; g++) {
      for (let s = 0; s < 3; s++) { // a grain and two steps of its own recent past: a short streak
        const i = (g * STRIDE + f * ADV - s * 2) % M; if (i < 0) continue;
        const [u, v, zd, z] = proj(i); const xi = u | 0, yi = v | 0; if (xi < 0 || yi < 0 || xi >= W || yi >= H) continue;
        const w = (1 - s * 0.3) * (0.75 + 0.35 * clamp(-zd * 0.6 + 0.5)), c = col(z), p = (yi * W + xi) * 3;
        buf[p] += c[0] * w; buf[p + 1] += c[1] * w; buf[p + 2] += c[2] * w;
      }
    }
    for (const cv of [ref.current, glow.current]) {
      if (!cv) continue; const ctx = cv.getContext('2d')!, img = ctx.createImageData(W, H), d = img.data;
      for (let p = 0, q = 0; p < W * H; p++, q += 3) {
        const r = buf[q], g = buf[q + 1], b = buf[q + 2]; if (r + g + b === 0) continue;
        d[4 * p] = 255 * (1 - Math.exp(-r * exp)); d[4 * p + 1] = 255 * (1 - Math.exp(-g * exp)); d[4 * p + 2] = 255 * (1 - Math.exp(-b * exp)); d[4 * p + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }
  }, [f, ng]);
  // the gold tracer and its tail
  const tail = Array.from({ length: 40 }, (_, j) => proj((TRACER + (f * ADV) - j * 3) % M));
  const tr = fade(t, 2, 3);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky /></svg>
      <canvas ref={glow} width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(9px)', opacity: 0.55, mixBlendMode: 'screen' }} />
      <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, mixBlendMode: 'screen' }} />
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs />
        {tr > 0 && <g opacity={tr}>
          {tail.map((p, j) => j ? <line key={j} x1={tail[j - 1][0]} y1={tail[j - 1][1]} x2={p[0]} y2={p[1]} stroke={GOLD} strokeWidth={4 * (1 - j / 40)} strokeLinecap="round" opacity={0.8 * (1 - j / 40)} /> : null)}
          <circle cx={tail[0][0]} cy={tail[0][1]} r={18} fill={GOLD} opacity={0.5} filter="url(#halo)" />
          <circle cx={tail[0][0]} cy={tail[0][1]} r={4.5} fill="#fff" filter="url(#g)" />
        </g>}
      </svg>
      <Title text="Silk from three lines" />
      <div style={{ position: 'absolute', left: 0, width: W, top: 1388, textAlign: 'center', fontFamily: 'DejaVu Serif, serif', fontStyle: 'italic', fontSize: 25, lineHeight: '36px', letterSpacing: 0.5, color: INK, opacity: 0.55 * fade(t, 9, 10.5) * (1 - fade(t, 15.5, 16.5)) }}>
        dx = (z − 0.7) x − 3.5 y<br />dy = 3.5 x + (z − 0.7) y<br />dz = 0.6 + 0.95 z − z³/3 − (x² + y²)(1 + 0.25 z) + 0.1 z x³
      </div>
      <Caption text={`${NG.toLocaleString('en-US')} GRAINS · ONE PATH`} top={1490} op={0.65 * fade(t, 2.5, 3.5) * (1 - fade(t, 8, 8.8))} />
      <Caption text="IT NEVER REPEATS" top={1490} op={0.7 * fade(t, 16.8, 17.8)} />
    </AbsoluteFill>
  );
};
