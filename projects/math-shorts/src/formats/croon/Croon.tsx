import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from '../../lib/fonts';
import { clamp } from '../../lib/easing';
import { Caption, GOLD, INK, MOON, Sky, SkyDefs, Title } from '../../lib/mystic';
import { W } from '../../lib/safeZone';
import { BALL, CAPTURES, CX, CYS, HOLES, JACKPOT, START, TIERS, TILT, WALL, ballsAt, entryPt, litTarget, slidePt, toScreen } from './model';

loadFonts();
export const DUR = 20, FPS = 60;
type Bin = { N: number; F: number; a: Float32Array };
let cache: Bin | null = null;
const useBin = () => {
  const [d, setD] = useState<Bin | null>(cache);
  const [h] = useState(() => (cache ? null : delayRender('croon')));
  useEffect(() => { if (cache) return; fetch(staticFile('data/croon.bin')).then((r) => r.arrayBuffer()).then((buf) => { const a = new Float32Array(buf); cache = { N: a[0], F: a[1], a: a.subarray(2) }; setD(cache); if (h !== null) continueRender(h); }); }, [h]);
  return d;
};
const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const HR = 17;
const slidePath = (k: number, back: boolean) => {
  let d = '', pen = false;
  for (let i = 0; i <= 160; i++) { const p = slidePt(k, i / 160); if (p.back === back) { d += `${pen ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; pen = true; } else pen = false; }
  return d;
};
const Ball: React.FC<{ b: ReturnType<typeof ballsAt>[number] }> = ({ b }) => <g opacity={b.o}>
  {b.trail.length > 1 && b.trail.map((p, i) => i ? <line key={i} x1={b.trail[i - 1][0]} y1={b.trail[i - 1][1]} x2={p[0]} y2={p[1]} stroke="#F4EEDD" strokeWidth={BALL * 1.3 * (i / b.trail.length)} strokeLinecap="round" opacity={0.35 * (i / b.trail.length)} /> : null)}
  <circle cx={b.x} cy={b.y} r={b.r * 3.2} fill="#FFF3D6" opacity={0.45} filter="url(#halo)" />
  <circle cx={b.x} cy={b.y} r={b.r} fill="url(#ballg)" />
</g>;

export const Croon: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / FPS, jp = fade(t, JACKPOT, JACKPOT + 1.2), d = useBin();
  const N = d ? d.N : 0, get = (fr: number, i: number) => { if (!d) return [0, 0, 0, 0, 0]; const k = Math.min(Math.max(fr, 0), d.F - 1), o = (k * d.N + i) * 5; return [d.a[o], d.a[o + 1], d.a[o + 2], d.a[o + 3], d.a[o + 4]]; };
  const bs = d ? ballsAt(get, N, f) : [];
  const litAt = (k: number) => { if (!d) return 0; let m = 0; for (let j = 0; j <= 30; j += 3) m = Math.max(m, litTarget(get, N, f - j, k) * (1 - j / 33)); return Math.max(m, jp); };
  let fed = 0; if (d) for (let i = 0; i < N; i++) { for (let fr = 0; fr <= f; fr += 6) if (get(fr, i)[0] !== 0) { fed++; break; } }
  const flashes = CAPTURES.map(([ct, k, h, w]) => ({ k, h, w, a: t >= ct ? 1 - clamp((t - ct) / 0.9) : 0, ct }));
  const rays = Array.from({ length: 28 }, (_, i) => (i / 28) * 2 * Math.PI + t * 0.08);
  const scene = (
    <g id="scene">
      <path d={`M${START[0]} ${START[1]} L${entryPt(0)[0]} ${entryPt(0)[1]}`} stroke={INK} strokeWidth={1.4} opacity={0.2} strokeDasharray="2 7" />
      {[0, 1].map((k) => <path key={k} d={slidePath(k, true)} fill="none" stroke={litAt(k) > 0.01 ? GOLD : INK} strokeWidth={3} opacity={0.22 + 0.4 * Math.max(litAt(k), jp)} />)}
      {bs.filter((b) => b.back).map((b) => <Ball key={b.idx} b={b} />)}
      {[2, 1, 0].map((k) => {
        const T = TIERS[k], cy = CYS[k], R = T.R, ry = R * TILT, lit = Math.max(litAt(k), jp), rimC = lit > 0.01 ? GOLD : INK;
        return <g key={k}>
          <path d={`M${CX - R} ${cy} L${CX - R} ${cy + WALL} A${R} ${ry} 0 0 0 ${CX + R} ${cy + WALL} L${CX + R} ${cy} A${R} ${ry} 0 0 1 ${CX - R} ${cy}Z`} fill="url(#wallg)" opacity={0.55 + 0.25 * lit} />
          <ellipse cx={CX} cy={cy + WALL} rx={R} ry={ry} fill="none" stroke={INK} strokeWidth={1} opacity={0.18} strokeDasharray={`0 ${Math.PI * R} ${Math.PI * R * 2}`} />
          <ellipse cx={CX} cy={cy} rx={R} ry={ry} fill="url(#bowl)" />
          <ellipse cx={CX} cy={cy + 10} rx={R * 0.34} ry={R * 0.34 * TILT} fill="none" stroke={MOON} strokeWidth={1} opacity={0.18} />
          <ellipse cx={CX} cy={cy} rx={R + 6} ry={ry + 3} fill="none" stroke={rimC} strokeWidth={10} opacity={0.12 + 0.4 * lit} filter="url(#halo)" />
          <ellipse cx={CX} cy={cy} rx={R} ry={ry} fill="none" stroke={rimC} strokeWidth={2.6} opacity={0.75 + 0.25 * lit} />
          {Array.from({ length: T.holes }, (_, i) => {
            const [hx, hy] = HOLES[k][i], [sx, sy] = toScreen(k, hx, hy), win = i === T.win;
            const fl = flashes.filter((e) => e.k === k && e.h === i).reduce((m, e) => Math.max(m, e.a), 0), c = win ? GOLD : MOON;
            return <g key={i}>
              <ellipse cx={sx} cy={sy} rx={HR + 10 + 30 * fl} ry={(HR + 10 + 30 * fl) * TILT} fill={c} opacity={(win ? 0.35 : 0.12) + 0.5 * fl + (win ? 0.3 * jp : 0)} filter="url(#halo)" />
              <ellipse cx={sx} cy={sy} rx={HR} ry={HR * TILT * 1.15} fill="#010207" stroke={c} strokeWidth={win ? 2.6 : 1.6} opacity={0.95} />
            </g>;
          })}
        </g>;
      })}
      {[0, 1].map((k) => <path key={k} d={slidePath(k, false)} fill="none" stroke={litAt(k) > 0.01 ? GOLD : INK} strokeWidth={3} opacity={0.3 + 0.45 * Math.max(litAt(k), jp)} />)}
      {bs.filter((b) => !b.back).map((b) => <Ball key={b.idx} b={b} />)}
    </g>
  );
  return (
    <AbsoluteFill style={{ background: '#030408' }}>
      {audio && <Audio src={staticFile(audio)} />}
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><SkyDefs />
        <defs>
          <radialGradient id="bowl" cx="50%" cy="55%" r="55%"><stop offset="0" stopColor="#0a0f1d" stopOpacity="0.95" /><stop offset="0.6" stopColor="#1b2236" stopOpacity="0.9" /><stop offset="1" stopColor="#c9d4e6" stopOpacity="0.55" /></radialGradient>
          <linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dfe6f2" stopOpacity="0.5" /><stop offset="1" stopColor="#5a6378" stopOpacity="0.15" /></linearGradient>
          <radialGradient id="ballg" cx="38%" cy="35%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#e7e9ef" /><stop offset="1" stopColor="#7d8598" /></radialGradient>
          <radialGradient id="jpg"><stop offset="0" stopColor={GOLD} stopOpacity="0.22" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
          <filter id="bloom" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9" /></filter>
        </defs>
        <Sky />
        {jp > 0 && <g opacity={jp}>
          {rays.map((a, i) => <line key={i} x1={CX} y1={955} x2={CX + 1100 * Math.cos(a)} y2={955 + 1100 * Math.sin(a)} stroke={GOLD} strokeWidth={i % 2 ? 1 : 2.5} opacity={0.09 + 0.06 * Math.sin(i * 1.7 + t * 2)} />)}
          <ellipse cx={CX} cy={1000} rx={460} ry={560} fill="url(#jpg)" opacity={0.5 * jp} />
        </g>}
        {scene}
        <use href="#scene" filter="url(#bloom)" opacity={0.55 + 0.35 * jp} />
        {jp > 0 && [0, 1, 2].map((j) => { const u = clamp((t - JACKPOT - j * 0.35) / 1.6); return u > 0 && u < 1 ? <ellipse key={j} cx={CX} cy={CYS[2]} rx={60 + 600 * u} ry={(60 + 600 * u) * TILT} fill="none" stroke={GOLD} strokeWidth={2.5} opacity={1 - u} /> : null; })}
        {jp > 0 && Array.from({ length: 40 }, (_, i) => { const s = (i * 0.618) % 1, x = 120 + ((i * 263) % 840), y0 = 1450 - ((i * 137) % 300), u = (t - JACKPOT - s * 0.8) * 0.5; if (u < 0) return null; const y = y0 - u * (380 + s * 300); return <circle key={i} cx={x + 20 * Math.sin(u * 4 + i)} cy={y} r={1.4 + 1.6 * s} fill={i % 3 ? GOLD : '#fff'} opacity={clamp(1 - u * 0.9) * 0.9} filter="url(#g)" />; })}
      </svg>
      <Title text="Three dishes" />
      <Caption text={`BALL ${Math.max(1, fed)}`} top={1490} op={0.7 * fade(t, 0.5, 1.2) * (1 - fade(t, JACKPOT + 0.3, JACKPOT + 0.9))} />
      <Caption text={`${N} BALLS · ABOUT 1 IN 50`} top={1490} op={0.8 * fade(t, JACKPOT + 1, JACKPOT + 2)} />
    </AbsoluteFill>
  );
};
