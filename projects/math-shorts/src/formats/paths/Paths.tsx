import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, Sky, SkyDefs, Title, flow } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { BAR_TOP, BAR_UNIT, BAR_W, CURVE_AT, DESC, DX, DY, FPS, M, STEPS, X, X0, Y0, endOf, landTime, startTime } from './walk';

loadFonts();
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const colOf = (x: number) => flow(0.5 + x / 28);
const px = (x: number) => X0 + x * DX, py = (k: number) => Y0 + k * DY;

export const Paths: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, W, 1920); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const counts = new Map<number, number>();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < M; i++) {
      const t0 = startTime(i); if (t < t0) break;
      const u = clamp((t - t0) / DESC), kk = u * STEPS, kn = Math.floor(kk), base = i * (STEPS + 1), done = u >= 1, e = endOf(i);
      // the thread so far
      ctx.beginPath(); ctx.moveTo(px(0), py(0));
      for (let k = 1; k <= kn; k++) ctx.lineTo(px(X[base + k]), py(k));
      let hx = px(X[base + kn]), hy = py(kn);
      if (!done) { const fr = kk - kn; hx += (px(X[base + kn + 1]) - hx) * fr; hy += (py(kn + 1) - hy) * fr; ctx.lineTo(hx, hy); }
      ctx.strokeStyle = colOf(done ? e : X[base + kn]); ctx.globalAlpha = done ? 0.09 : 0.5; ctx.lineWidth = done ? 1.4 : 2.2; ctx.stroke();
      if (!done) { ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, 4, 0, 2 * Math.PI); ctx.fill(); }
      else counts.set(e, (counts.get(e) ?? 0) + 1);
    }
    // landing tally
    ctx.globalCompositeOperation = 'source-over';
    for (const [e, c] of counts) { ctx.globalAlpha = 0.8; ctx.fillStyle = colOf(e); ctx.fillRect(px(e) - BAR_W / 2, BAR_TOP, BAR_W, c * BAR_UNIT); }
  }, [t]);
  const cu = fade(t, CURVE_AT, CURVE_AT + 1.2), pts: string[] = [];
  for (let x = -30; x <= 30; x += 0.25) pts.push(`${px(x).toFixed(1)} ${(BAR_TOP + (M * 2 * Math.exp(-(x * x) / (2 * STEPS)) / Math.sqrt(2 * Math.PI * STEPS)) * BAR_UNIT).toFixed(1)}`);
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs /><Sky />
        <circle cx={X0} cy={Y0} r={30} fill={flow(0.5)} opacity={0.5 * fade(t, 0.2, 1)} filter="url(#halo)" />
        <circle cx={X0} cy={Y0} r={6} fill="#fff" opacity={fade(t, 0.2, 1)} filter="url(#g)" />
      </svg>
      <canvas ref={ref} width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0, filter: 'drop-shadow(0 0 3px rgba(233,230,223,0.3))' }} />
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        {cu > 0 && <path d={'M' + pts.join(' L')} fill="none" stroke={GOLD} strokeWidth={2.5} opacity={cu} filter="url(#g)" strokeDasharray={2000} strokeDashoffset={2000 * (1 - cu)} />}
      </svg>
      <Title text="Left or right" />
      <Caption text="EVERY PATH DIFFERENT" top={462} op={0.7 * fade(t, 1.5, 2.5) * (1 - fade(t, CURVE_AT - 1, CURVE_AT))} />
      <Caption text="THE SAME CURVE" top={462} op={0.75 * fade(t, CURVE_AT, CURVE_AT + 1)} />
    </AbsoluteFill>
  );
};
