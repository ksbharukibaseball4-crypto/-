import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { FONT, loadFonts } from '../../lib/fonts';
import { clamp, easeOutBack, easeOutCubic } from '../../lib/easing';
import { W } from '../../lib/safeZone';
import { buildEpicycles, joints } from './fourier';
import { shapeById, type Pt } from './shapes';
import type { GuessParams } from './params';

loadFonts();
const BG = '#0E0E12', GREY = '#4A4A56';
const CX = W / 2, CY = 905, SCALE = 2.9;          // drawing area: 580 px square, centred
const ICON = 170, ICON_GAP = 70, ICON_Y = 1265;    // candidate row (bottom edge 1435 < 1500)
const TRAIL_STEPS = 1600;

const cache = new Map<string, ReturnType<typeof buildEpicycles>>();
const epicycles = (p: GuessParams) => {
  const key = `${p.answer}|${p.startFrac}|${p.K}`;
  let e = cache.get(key);
  if (!e) {
    e = buildEpicycles(shapeById(p.answer).pts, { N: 512, K: p.K, scale: SCALE, cx: CX, cy: CY, startFrac: p.startFrac, minAmp: 0.4, trailSteps: TRAIL_STEPS });
    cache.set(key, e);
  }
  return e;
};
const poly = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

const Icon: React.FC<{ id: string; fill: string }> = ({ id, fill }) => (
  <svg width={ICON} height={ICON} viewBox="-10 -10 220 220"><path d={poly(shapeById(id).pts) + 'Z'} fill={fill} /></svg>
);

export const Guess: React.FC<{ params: GuessParams }> = ({ params: p }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const ep = useMemo(() => epicycles(p), [p]);
  const ans = shapeById(p.answer);
  const prog = clamp((t - p.drawFrom) / (p.drawTo - p.drawFrom));
  const th = prog * Math.PI * 2;
  const done = t >= p.drawTo; const dT = done ? t - p.drawTo : 0;
  const js = joints(ep.terms, th);
  const nTrail = Math.max(1, Math.round(prog * TRAIL_STEPS));
  const trail = poly(ep.trail.slice(0, nTrail + 1));
  const armsOp = done ? clamp(1 - dT / 0.4) : 1;
  const glow = done ? clamp(dT / 0.25) * (0.55 + 0.25 * Math.sin(dT * Math.PI * 2 * 1.1)) : 0;
  const fillOp = done ? 0.22 * easeOutCubic(dT / 0.5) : 0;
  const headOp = done ? clamp(1 - dT / 0.18) : 1;
  const intro = easeOutBack(t / 0.5);
  const pop = easeOutBack((dT - 0.18) / 0.45), sub = easeOutBack((dT - 0.68) / 0.45);
  const pulse = 1 + 0.05 * Math.sin(dT * Math.PI * 2 * 1.2) * clamp(dT / 0.5);
  const rowW = 3 * ICON + 2 * ICON_GAP;
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <div style={{ position: 'absolute', top: 272, left: 0, width: W, textAlign: 'center', color: '#fff', fontWeight: 900, fontSize: 86, letterSpacing: -2,
        transform: `scale(${0.92 + 0.08 * intro})`, opacity: headOp }}>What will it draw?</div>
      <div style={{ position: 'absolute', top: 384, left: 0, width: W, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, color: '#fff', fontWeight: 700, fontSize: 50, opacity: headOp }}>
        Guess right = <span style={{ background: '#fff', color: BG, borderRadius: 14, padding: '2px 18px', fontWeight: 900 }}>IQ 120</span>
      </div>
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        {done && <path d={trail + 'Z'} fill={ans.color} opacity={fillOp} />}
        {done && <path d={trail + 'Z'} fill="none" stroke={ans.color} strokeWidth={30} strokeLinejoin="round" opacity={glow * 0.35} />}
        <path d={done ? trail + 'Z' : trail} fill="none" stroke={ans.color} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
        <g opacity={armsOp}>
          {ep.terms.slice(1).map((term, i) => {
            const [x, y] = js[i];
            return <circle key={i} cx={x} cy={y} r={term.amp} fill="none" stroke="#fff" strokeWidth={2} opacity={0.22} />;
          })}
          <path d={poly(js)} fill="none" stroke="#fff" strokeWidth={3} opacity={0.6} strokeLinejoin="round" />
          <circle cx={js[js.length - 1][0]} cy={js[js.length - 1][1]} r={11} fill={ans.color} />
        </g>
      </svg>
      {/* candidates: grey until the reveal, then only the answer gets its colour */}
      <div style={{ position: 'absolute', top: ICON_Y, left: (W - rowW) / 2, width: rowW, display: 'flex', justifyContent: 'space-between' }}>
        {p.candidates.map((id) => {
          const right = id === p.answer;
          const k = done ? easeOutCubic(dT / 0.4) : 0;
          return <div key={id} style={{ opacity: right ? 1 : 1 - 0.75 * k, transform: `scale(${right ? 1 + 0.18 * easeOutBack(dT / 0.5) * (done ? 1 : 0) : 1})` }}>
            <Icon id={id} fill={right && done ? ans.color : GREY} />
          </div>;
        })}
      </div>
      {done && <>
        <div style={{ position: 'absolute', top: 280, left: 0, width: W, textAlign: 'center', color: ans.color, fontWeight: 900, fontSize: 112, letterSpacing: -3,
          transform: `scale(${pop * pulse})` }}>{`It's a ${ans.name}!`}</div>
        <div style={{ position: 'absolute', top: 440, left: 0, width: W, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, color: '#fff', fontWeight: 700, fontSize: 54,
          transform: `scale(${sub})` }}>
          Got it? You're <span style={{ background: ans.color, color: BG, borderRadius: 14, padding: '2px 18px', fontWeight: 900 }}>IQ 120</span>
        </div>
      </>}
    </AbsoluteFill>
  );
};
