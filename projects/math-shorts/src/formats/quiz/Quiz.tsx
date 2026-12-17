import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { FONT, loadFonts } from '../../lib/fonts';
import { clamp, easeOutBack, easeOutCubic } from '../../lib/easing';
import { W } from '../../lib/safeZone';
import * as T from './timeline';

loadFonts();
const BG = '#0E0E12', MUTED = '#9A9AA8';
type P = [number, number];
const path = (pts: P[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

const Header: React.FC<{ text: string; op?: number; scale?: number; color?: string; size?: number; top?: number }> = ({ text, op = 1, scale = 1, color = '#fff', size = 80, top = 318 }) => (
  <div style={{ position: 'absolute', top, left: 0, width: W, textAlign: 'center', color, fontWeight: 900, fontSize: size, letterSpacing: -2, opacity: op, transform: `scale(${scale})` }}>{text}</div>
);
const Sub: React.FC<{ children: React.ReactNode; op?: number; scale?: number; top?: number }> = ({ children, op = 1, scale = 1, top = 436 }) => (
  <div style={{ position: 'absolute', top, left: 0, width: W, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, color: '#fff', fontWeight: 700, fontSize: 50, opacity: op, transform: `scale(${scale})` }}>{children}</div>
);
const Tag: React.FC<{ x: number; y: number; t: string; c: string; s?: number }> = ({ x, y, t, c, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-34} y={-34} width={68} height={68} rx={16} fill={c} />
    <text x={0} y={20} fontFamily={FONT} fontWeight={900} fontSize={52} textAnchor="middle" fill={BG}>{t}</text>
  </g>
);
const Label: React.FC<{ x: number; y: number; t: string; size?: number; c?: string; anchor?: 'start' | 'middle' | 'end' }> = ({ x, y, t, size = 38, c = MUTED, anchor = 'middle' }) => (
  <text x={x} y={y} fontFamily={FONT} fontWeight={700} fontSize={size} textAnchor={anchor} fill={c}>{t}</text>
);

/** IQ table used at the start and the end. */
const IQTable: React.FC<{ lt: number; top: number; highlight?: boolean }> = ({ lt, top, highlight }) => (
  <>{T.IQ_ROWS.map(([l, iq, c], i) => {
    const s = 0.9 + 0.1 * easeOutBack((lt - 0.15 * i) / 0.4);
    const hl = highlight ? 1 + 0.06 * Math.max(0, Math.sin((lt - 0.6 - 0.45 * i) * Math.PI * 2 / 1.35)) : 1;
    return <div key={i} style={{ position: 'absolute', top: top + i * 150, left: 0, width: W, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28, transform: `scale(${s * hl})` }}>
      <span style={{ color: '#fff', fontWeight: 900, fontSize: 76, width: 300, textAlign: 'right' }}>{l}</span>
      <span style={{ color: MUTED, fontWeight: 900, fontSize: 70 }}>=</span>
      <span style={{ background: c, color: BG, fontWeight: 900, fontSize: 76, borderRadius: 22, padding: '4px 26px', width: 300, textAlign: 'center' }}>{iq}</span>
    </div>;
  })}</>
);

const Intro: React.FC<{ lt: number }> = ({ lt }) => (
  <>
    <Header text="3 physics questions" scale={0.94 + 0.06 * easeOutBack(lt / 0.5)} size={84} />
    <Sub>Count your right answers</Sub>
    <IQTable lt={lt} top={680} />
  </>
);

const End: React.FC<{ lt: number }> = ({ lt }) => (
  <>
    <Header text="What's your IQ?" scale={0.9 + 0.1 * easeOutBack(lt / 0.45)} size={88} />
    <Sub>Count your right answers</Sub>
    <IQTable lt={lt} top={640} highlight />
    <div style={{ position: 'absolute', top: 1150, left: 0, width: W, display: 'flex', justifyContent: 'center', transform: `scale(${easeOutBack((lt - 1.2) / 0.45)})` }}>
      <span style={{ background: '#fff', color: BG, fontWeight: 900, fontSize: 64, borderRadius: 24, padding: '10px 36px' }}>Comment your IQ</span>
    </div>
  </>
);

// ---------- question scenes ----------
const Q1Scene: React.FC<{ lt: number; rev: boolean }> = ({ lt, rev }) => {
  const rt = lt - T.GO;
  const E = T.Q1E, S = T.Q1S;
  const lblPos: P[] = [[T.Q1_PATHS[0][170][0] + 12, T.Q1_PATHS[0][170][1] + 70], [560, 850], [175, 1075]];
  const bottom = Math.max(...T.Q1_PATHS[0].map((p) => p[1]));
  return <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
    {T.Q1_PATHS.map((pts, i) => <path key={i} d={path(pts)} fill="none" stroke={T.CHIP[i]} strokeWidth={8} strokeLinecap="round" opacity={rev && i !== T.Q1_ANSWER ? 0.25 : 0.9} />)}
    <line x1={E[0] + 30} y1={E[1] - 120} x2={E[0] + 30} y2={bottom + 40} stroke="#fff" strokeWidth={6} strokeDasharray="14 10" />
    <Label x={E[0] + 30} y={E[1] - 140} t="FINISH" c="#fff" />
    <Label x={S[0]} y={S[1] - 50} t="START" />
    {lblPos.map((p, i) => <Tag key={i} x={p[0]} y={p[1]} t={T.LETTERS[i]} c={T.CHIP[i]} />)}
    {T.Q1_TRACKS.map((k, i) => {
      const fin = T.Q1_FINISH[i], done = rt >= fin;
      const trail = Array.from({ length: 10 }, (_, j) => T.trackPos(k, rt - (10 - j) / 60));
      const pos = T.trackPos(k, rt);
      const rip = done ? clamp((rt - fin) / 0.4) : 1;
      return <g key={i}>
        {rt > 0 && trail.map((q, j) => <circle key={j} cx={q[0]} cy={q[1]} r={9 + j} fill={T.CHIP[i]} opacity={0.05 + 0.02 * j} />)}
        {done && rip < 1 && <circle cx={pos[0]} cy={pos[1]} r={24 + 60 * easeOutCubic(rip)} fill="none" stroke={T.CHIP[i]} strokeWidth={6 * (1 - rip)} />}
        <circle cx={pos[0]} cy={pos[1]} r={24} fill={T.CHIP[i]} stroke="#fff" strokeWidth={i === T.Q1_ANSWER && rev ? 5 : 0} />
      </g>;
    })}
    {rev && <g transform={`translate(${E[0] - 90},${E[1] - 62}) scale(${easeOutBack((lt - T.REVEAL[0]) / 0.4)})`}>
      <rect x={-56} y={-34} width={112} height={60} rx={14} fill={T.CHIP[T.Q1_ANSWER]} /><text x={0} y={12} fontFamily={FONT} fontWeight={900} fontSize={40} textAnchor="middle" fill={BG}>1st</text></g>}
  </svg>;
};

const WATER = '#7FD8FF';
const Q2Scene: React.FC<{ lt: number; rev: boolean }> = ({ lt, rev }) => {
  const a = lt - T.Q2_OPEN, open = a >= 0;
  const top = T.Q2_SURF - 70, bx = T.Q2_BX, wx = T.Q2_WALL_X;
  return <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
    <line x1={70} y1={T.Q2_GROUND} x2={1000} y2={T.Q2_GROUND} stroke="#fff" strokeWidth={6} />
    <rect x={bx + 6} y={T.Q2_SURF} width={wx - bx - 12} height={T.Q2_GROUND - T.Q2_SURF - 6} rx={18} fill={T.CHIP[1]} opacity={0.3} />
    <line x1={bx + 8} y1={T.Q2_SURF} x2={wx - 8} y2={T.Q2_SURF} stroke={WATER} strokeWidth={4} opacity={0.8} />
    <rect x={bx} y={top} width={wx - bx} height={T.Q2_GROUND - top} rx={26} fill="none" stroke="#fff" strokeWidth={6} />
    {[0, 1, 2].map((i) => {
      const j = T.q2Jet(i), y0 = j.y0;
      const landed = open && a >= j.tl, dim = rev && i !== T.Q2_ANSWER;
      const pts: P[] = open ? Array.from({ length: 41 }, (_, k) => T.q2JetPt(i, (Math.min(a, j.tl) * k) / 40)) : [];
      const lx = wx + j.range;
      // plug: pops out at the opening
      const pa = Math.max(0, a), plug: P = open ? [wx + 4 + 520 * pa, y0 - 260 * pa + 0.5 * 2400 * pa * pa] : [wx + 4, y0];
      return <g key={i}>
        {open && <>
          <path d={path(pts)} fill="none" stroke={WATER} strokeWidth={30} strokeLinecap="round" opacity={dim ? 0.05 : 0.16} />
          <path d={path(pts)} fill="none" stroke={WATER} strokeWidth={rev && !dim ? 14 : 11} strokeLinecap="round" opacity={dim ? 0.35 : 0.95} />
          {Array.from({ length: 6 }, (_, k) => { const u = (((a * 1.6 + k / 6) % 1) * j.tl); return u < Math.min(a, j.tl) ? (() => { const q = T.q2JetPt(i, u); return <circle key={k} cx={q[0]} cy={q[1]} r={7} fill="#fff" opacity={dim ? 0.2 : 0.8} />; })() : null; })}
        </>}
        {landed && [0, 1, 2].map((k) => { const ph = ((a - j.tl) * 2.5 + k / 3) % 1; return <ellipse key={k} cx={lx} cy={T.Q2_GROUND} rx={10 + 46 * ph} ry={4 + 12 * ph} fill="none" stroke={WATER} strokeWidth={4} opacity={(1 - ph) * (dim ? 0.3 : 0.9)} />; })}
        {landed && <g opacity={dim ? 0.4 : 1}><line x1={lx} y1={T.Q2_GROUND + 8} x2={lx} y2={T.Q2_GROUND + (i === 2 ? 110 : 40)} stroke={T.CHIP[i]} strokeWidth={4} />
          <Tag x={lx + (i === 2 ? 0 : 0)} y={T.Q2_GROUND + (i === 2 ? 140 : 70)} t={T.LETTERS[i]} c={T.CHIP[i]} s={0.8} /></g>}
        <circle cx={wx} cy={y0} r={10} fill={BG} stroke="#fff" strokeWidth={4} />
        {(!open || pa < 0.6) && <rect x={plug[0]} y={plug[1] - 9} width={34} height={18} rx={6} fill="#C8A27A" transform={`rotate(${pa * 700} ${plug[0] + 17} ${plug[1]})`} opacity={open ? clamp(1 - pa / 0.6) : 1} />}
        <Tag x={bx - 56} y={y0} t={T.LETTERS[i]} c={T.CHIP[i]} />
        <line x1={bx - 26} y1={y0} x2={bx - 4} y2={y0} stroke={T.CHIP[i]} strokeWidth={4} />
      </g>;
    })}
  </svg>;
};

const Q3Scene: React.FC<{ lt: number; rev: boolean }> = ({ lt, rev }) => {
  const g = lt - T.GO, shake = g > 0 && g < 0.6 ? 7 * Math.sin(g * 70) * Math.exp(-g * 7) : 0;
  const fi = Math.floor((lt - T.Q3_TIP) * T.FPS);
  const fall = fi >= 0 ? T.Q3_FALL[Math.min(fi, T.Q3_FALL.length - 1)] : null;
  const landT = T.Q3_LANDED - 0.18, lg = lt - landT;
  return <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
    <line x1={60} y1={T.Q3_GROUND} x2={1000} y2={T.Q3_GROUND} stroke="#fff" strokeWidth={6} />
    <g transform={`translate(${shake},0)`}>
      {T.Q3_TOWERS.map((tw, k) => {
        const dim = rev && k !== T.Q3_ANSWER ? 0.45 : 1;
        const mean = tw.offs.reduce((p, c) => p + c, 0) / tw.offs.length;
        return <g key={k} opacity={dim}>
          {tw.offs.map((o, j) => {
            const isFalling = k === 2 && j === 3 && fall;
            if (isFalling) return null;
            return <rect key={j} x={tw.cx + o - T.BW / 2} y={T.Q3_GROUND - T.BH * (j + 1)} width={T.BW} height={T.BH - 4} rx={8} fill={T.CHIP[k]} opacity={0.55 + 0.15 * j} />;
          })}
          <Tag x={tw.cx + mean} y={T.Q3_GROUND - 4 * T.BH - 70} t={T.LETTERS[k]} c={T.CHIP[k]} />
        </g>;
      })}
    </g>
    {fall && <rect x={-T.BW / 2} y={-T.BH / 2 + 2} width={T.BW} height={T.BH - 4} rx={8} fill={T.CHIP[2]} transform={`translate(${fall.x},${fall.y}) rotate(${(fall.th * 180) / Math.PI})`} />}
    {lg > 0 && lg < 0.6 && [0, 1, 2, 3, 4, 5].map((k) => { const d = (k - 2.5) * 0.5, q = lg / 0.6; return <circle key={k} cx={T.Q3_FALL.at(-1)!.x + d * 220 * q} cy={T.Q3_GROUND - 10 - 60 * q * (1 - q) * 2} r={9 * (1 - q)} fill={T.CHIP[2]} opacity={1 - q} />; })}
  </svg>;
};

const Question: React.FC<{ i: number; lt: number }> = ({ i, lt }) => {
  const rev = lt >= T.REVEAL[i], rT = lt - T.REVEAL[i];
  const ans = T.ANSWERS[i], ac = T.CHIP[ans];
  const qOp = rev ? clamp(1 - rT / 0.18) : 1;
  const counting = lt >= T.ASK && lt < T.GO;
  const n = Math.ceil(T.GO - lt), nt = lt - (T.GO - n);
  return <>
    <div style={{ position: 'absolute', top: 258, left: 0, width: W, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, color: MUTED, fontWeight: 900, fontSize: 40 }}>
      {`Q${i + 1}/3`}
      {[0, 1, 2].map((k) => <span key={k} style={{ width: 18, height: 18, borderRadius: 9, background: k <= i ? '#fff' : '#3A3A46', display: 'inline-block' }} />)}
    </div>
    <Header text={T.QUESTIONS[i]} op={qOp} scale={0.94 + 0.06 * easeOutBack(lt / 0.45)} />
    {T.NOTE[i] && <div style={{ position: 'absolute', top: 444, left: 0, width: W, textAlign: 'center', color: MUTED, fontWeight: 700, fontSize: 42, opacity: qOp }}>{T.NOTE[i]}</div>}
    {i === 0 && <Q1Scene lt={lt} rev={rev} />}
    {i === 1 && <Q2Scene lt={lt} rev={rev} />}
    {i === 2 && <Q3Scene lt={lt} rev={rev} />}
    {rev && <>
      <Header text={T.ANSWER_TEXT[i]} color={ac} size={104} top={306} scale={easeOutBack((rT - 0.18) / 0.45) * (1 + 0.04 * Math.sin(rT * Math.PI * 2.4) * clamp(rT / 0.6))} />
      <Sub scale={easeOutBack((rT - 0.6) / 0.45)} top={438}>{T.REASON[i]}</Sub>
    </>}
    {counting && <div style={{ position: 'absolute', top: 1226, left: 0, width: W, display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 22, color: MUTED, fontWeight: 700, fontSize: 46 }}>
      Pause &amp; guess <span style={{ color: '#fff', fontWeight: 900, fontSize: 70, display: 'inline-block', transform: `scale(${0.7 + 0.3 * easeOutBack(nt / 0.3)})` }}>{n}</span>
    </div>}
    <div style={{ position: 'absolute', top: 1330, left: 0, width: W, display: 'flex', justifyContent: 'center', gap: 40 }}>
      {T.LETTERS.map((l, k) => {
        const right = k === ans, s = rev && right ? 1 + 0.15 * easeOutBack(rT / 0.4) : 1;
        return <div key={k} style={{ width: 150, height: 110, borderRadius: 26, background: T.CHIP[k], color: BG, fontWeight: 900, fontSize: 72, display: 'flex', alignItems: 'center', justifyContent: 'center',
          opacity: rev && !right ? 1 - 0.75 * clamp(rT / 0.3) : 1, transform: `scale(${s})`, boxShadow: rev && right ? `0 0 0 8px ${BG}, 0 0 0 14px ${T.CHIP[k]}` : 'none' }}>{rev && right ? `${l} ✓` : l}</div>;
      })}
    </div>
  </>;
};

export const Quiz: React.FC<{ audio?: string }> = ({ audio }) => {
  const f = useCurrentFrame(); const t = f / T.FPS;
  const fade = (lt: number, dur: number, first = false) => (first ? 1 : clamp(lt / 0.25)) * clamp((dur - lt) / 0.25);
  let body: React.ReactNode, op = 1;
  if (t < T.INTRO) { body = <Intro lt={t} />; op = fade(t, T.INTRO, true); }
  else if (t >= T.END_START) { const lt = t - T.END_START; body = <End lt={lt} />; op = clamp(lt / 0.25); }
  else {
    const i = T.BLOCKS.findIndex((b) => t >= b.start && t < b.start + b.dur);
    const lt = t - T.BLOCKS[i].start; body = <Question i={i} lt={lt} />; op = fade(lt, T.BLOCKS[i].dur);
  }
  return <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
    {audio && <Audio src={staticFile(audio)} />}
    <AbsoluteFill style={{ opacity: op }}>{body}</AbsoluteFill>
  </AbsoluteFill>;
};
