import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { FONT, loadFonts } from '../../lib/fonts';
import { clamp, easeOutBack, easeOutCubic } from '../../lib/easing';
import { W } from '../../lib/safeZone';
import { shapeById, type Pt } from './shapes';
import { chainAt, epicyclesFor, loopLen, penAt } from './motion';
import type { GuessParams } from './params';

loadFonts();
const BG = '#0E0E12', GREY = '#4A4A56';
const PEN = '#B48CFF';                              // neutral pen colour (no shape uses it, so it gives nothing away)
const ICON = 160, ICON_GAP = 80, ICON_Y = 1285;     // candidate row (bottom edge 1445 < 1500)
const COMET = 0.8, COMET_N = 240;                   // the line shows only the last 0.8 loop, fading out

const poly = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
const Icon: React.FC<{ id: string; fill: string }> = ({ id, fill }) => (
  <svg width={ICON} height={ICON} viewBox="-10 -10 220 220"><path d={poly(shapeById(id).pts) + 'Z'} fill={fill} /></svg>
);

export const Guess: React.FC<{ params: GuessParams; audio?: string }> = ({ params: p, audio }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const ep = useMemo(() => epicyclesFor(p), [p]);
  const ans = shapeById(p.answer);
  const done = t >= p.drawTo; const dT = done ? t - p.drawTo : 0;
  const { js, weight } = chainAt(p, ep, t);
  const tip = js[js.length - 1];
  // comet trail from the pen's real past positions
  const L = loopLen(p) * COMET;
  const comet: Pt[] = [];
  for (let k = 0; k <= COMET_N; k++) { const s = Math.min(t, p.drawTo) - L * (1 - k / COMET_N); if (s >= p.drawFrom) comet.push(penAt(p, ep, s)); }
  const cometOp = done ? clamp(1 - dT / 0.35) : 1;
  const armsOp = done ? clamp(1 - dT / 0.45) : 1;
  const full = poly(ep.trail) + 'Z';
  const glow = done ? clamp(dT / 0.25) * (0.6 + 0.25 * Math.sin(dT * Math.PI * 2 * 1.1)) : 0;
  const draw = done ? easeOutCubic(dT / 0.35) : 0;
  const headOp = done ? clamp(1 - dT / 0.18) : 1;
  const intro = easeOutBack(t / 0.5);
  const pop = easeOutBack((dT - 0.25) / 0.45), sub = easeOutBack((dT - 0.75) / 0.45);
  const pulse = 1 + 0.05 * Math.sin(dT * Math.PI * 2 * 1.2) * clamp(dT / 0.5);
  const rowW = 3 * ICON + 2 * ICON_GAP;
  const spin = t < p.drawFrom ? 0 : 1;
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      {audio && <Audio src={staticFile(audio)} />}
      <div style={{ position: 'absolute', top: 272, left: 0, width: W, textAlign: 'center', color: '#fff', fontWeight: 900, fontSize: 86, letterSpacing: -2,
        transform: `scale(${0.92 + 0.08 * intro})`, opacity: headOp }}>What will it draw?</div>
      <div style={{ position: 'absolute', top: 384, left: 0, width: W, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, color: '#fff', fontWeight: 700, fontSize: 50, opacity: headOp }}>
        Guess right = <span style={{ background: '#fff', color: BG, borderRadius: 14, padding: '2px 18px', fontWeight: 900 }}>IQ 120</span>
      </div>
      <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        {/* finished shape */}
        {done && <>
          <path d={full} fill={ans.color} opacity={0.2 * draw} />
          <path d={full} fill="none" stroke={ans.color} strokeWidth={34} strokeLinejoin="round" opacity={glow * 0.28} />
          <path d={full} fill="none" stroke={ans.color} strokeWidth={10} strokeLinejoin="round" opacity={draw} />
        </>}
        {/* circles and arms */}
        <g opacity={armsOp}>
          {js.slice(0, -1).map(([x, y], i) => {
            const r = ep.terms[i + 1].amp * weight(i + 1);
            return r < 1.2 ? null : <circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#fff" strokeWidth={2.2} opacity={0.14 + 0.2 * Math.min(1, r / 120)} />;
          })}
          <path d={poly(js)} fill="none" stroke="#fff" strokeWidth={3.5} opacity={0.9} strokeLinejoin="round" />
          {js.slice(0, 24).map(([x, y], i) => <circle key={`j${i}`} cx={x} cy={y} r={i === 0 ? 7 : 3.5} fill="#fff" opacity={0.85} />)}
        </g>
        {/* comet */}
        <g opacity={cometOp} strokeLinecap="round">
          {comet.slice(1).map((b, k) => {
            const a = comet[k], q = (k + 1) / comet.length;
            return <line key={`g${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={PEN} strokeWidth={14 + 26 * q} opacity={0.16 * q * q} />;
          })}
          {comet.slice(1).map((b, k) => {
            const a = comet[k], q = (k + 1) / comet.length;
            return <line key={`c${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={q > 0.93 ? '#fff' : PEN} strokeWidth={3 + 9 * q} opacity={Math.pow(q, 1.4)} />;
          })}
          {spin > 0 && <><circle cx={tip[0]} cy={tip[1]} r={20} fill={PEN} opacity={0.3} /><circle cx={tip[0]} cy={tip[1]} r={9} fill="#fff" /></>}
        </g>
      </svg>
      <div style={{ position: 'absolute', top: ICON_Y, left: (W - rowW) / 2, width: rowW, display: 'flex', justifyContent: 'space-between' }}>
        {p.candidates.map((id) => {
          const right = id === p.answer, k = done ? easeOutCubic(dT / 0.4) : 0;
          return <div key={id} style={{ opacity: right ? 1 : 1 - 0.75 * k, transform: `scale(${right && done ? 1 + 0.2 * easeOutBack(dT / 0.5) : 1})` }}>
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
