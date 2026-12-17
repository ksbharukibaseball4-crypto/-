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
  const lblPos: P[] = [[560, 850], [T.Q1_PATHS[1][170][0] + 12, T.Q1_PATHS[1][170][1] + 70], [175, 1075]];
  const bottom = Math.max(...T.Q1_PATHS[1].map((p) => p[1]));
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
      <rect x={-56} y={-34} width={112} height={60} rx={14} fill={T.CHIP[1]} /><text x={0} y={12} fontFamily={FONT} fontWeight={900} fontSize={40} textAnchor="middle" fill={BG}>1st</text></g>}
  </svg>;
};

const Q2Object: React.FC<{ kind: string; x: number; y: number; rot: number; c: string }> = ({ kind, x, y, rot, c }) => {
  const r = T.Q2_R, mx = x + Math.sin(rot) * (r - 10), my = y - Math.cos(rot) * (r - 10);
  if (kind === 'ring') return <g><circle cx={x} cy={y} r={r - 8} fill="none" stroke={c} strokeWidth={16} /><circle cx={x + Math.sin(rot) * (r - 8)} cy={y - Math.cos(rot) * (r - 8)} r={6} fill="#fff" /></g>;
  if (kind === 'disc') return <g><circle cx={x} cy={y} r={r} fill={c} /><circle cx={x} cy={y} r={r * 0.55} fill="none" stroke={BG} strokeWidth={5} /><line x1={x} y1={y} x2={mx} y2={my} stroke={BG} strokeWidth={6} strokeLinecap="round" /></g>;
  return <g><circle cx={x} cy={y} r={r} fill={c} /><line x1={x} y1={y} x2={mx} y2={my} stroke={BG} strokeWidth={6} strokeLinecap="round" /></g>;
};
const Q2Scene: React.FC<{ lt: number; rev: boolean }> = ({ lt, rev }) => {
  const rt = lt - T.GO;
  const order = [...T.Q2_FINISH.keys()].sort((a, b) => T.Q2_FINISH[a] - T.Q2_FINISH[b]);
  return <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
    <line x1={T.Q2_FINISH_X} y1={590} x2={T.Q2_FINISH_X} y2={1250} stroke="#fff" strokeWidth={6} strokeDasharray="14 10" />
    <Label x={T.Q2_FINISH_X} y={572} t="FINISH" c="#fff" />
    {T.Q2_KINDS.map((kind, i) => {
      const { a, b } = T.Q2_LANE(i);
      const s = T.q2s(i, rt), p = T.q2Pos(i, s), fin = T.Q2_FINISH[i], done = rt >= fin;
      const place = order.indexOf(i);
      const dim = rev && i !== T.Q2_ANSWER ? 0.35 : 1;
      return <g key={i}>
        <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fff" strokeWidth={6} opacity={0.75} />
        <Tag x={a[0] + 10} y={a[1] - 112} t={T.LETTERS[i]} c={T.CHIP[i]} s={0.85} />
        <Label x={a[0] + 58} y={a[1] - 98} t={T.Q2_NAMES[i]} c="#CFCFD8" anchor="start" />
        <g opacity={dim}><Q2Object kind={kind} x={p.x} y={p.y} rot={p.rot} c={T.CHIP[i]} /></g>
        {done && <g transform={`translate(${p.x + 6},${p.y - 82}) scale(${easeOutBack((rt - fin) / 0.35)})`}>
          <rect x={-50} y={-30} width={100} height={54} rx={12} fill={place === 0 ? T.CHIP[i] : '#2A2A34'} />
          <text x={0} y={10} fontFamily={FONT} fontWeight={900} fontSize={34} textAnchor="middle" fill={place === 0 ? BG : '#fff'}>{['1st', '2nd', '3rd'][place]}</text></g>}
      </g>;
    })}
  </svg>;
};

const Q3Scene: React.FC<{ lt: number; rev: boolean }> = ({ lt, rev }) => {
  const P = T.Q3P, R = T.Q3R, cut = lt >= T.Q3_CUT, ct = lt - T.Q3_CUT;
  const B: P = [P[0], P[1] + R];
  const ball = T.q3Ball(lt);
  const opts: P[][] = [[B, [B[0] + 470, B[1]]], [B, [B[0], B[1] + 175]],
    Array.from({ length: 34 }, (_, i) => [P[0] + (R + i * 7) * Math.cos(Math.PI / 2 - i * 0.056), P[1] + (R + i * 7) * Math.sin(Math.PI / 2 - i * 0.056)] as P)];
  const tagPos: P[] = [[opts[0][1][0] + 10, opts[0][1][1] - 52], [opts[1][1][0] - 62, opts[1][1][1] - 12], [opts[2].at(-1)![0] + 48, opts[2].at(-1)![1] - 20]];
  const arr = Array.from({ length: 21 }, (_, i) => { const d = (-40 - i * 5) * Math.PI / 180; return [P[0] + (R + 46) * Math.cos(d), P[1] + (R + 46) * Math.sin(d)] as P; });
  const e = arr[20], e2 = arr[19], n = Math.hypot(e[0] - e2[0], e[1] - e2[1]), ux = (e[0] - e2[0]) / n, uy = (e[1] - e2[1]) / n;
  const trail = Array.from({ length: 10 }, (_, j) => T.q3Ball(lt - (10 - j) / 60));
  const snap = cut ? clamp(ct / 0.08) : 0;
  const sx = P[0], sy = P[1] + R * 0.5;
  return <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
    <circle cx={P[0]} cy={P[1]} r={R} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="6 14" opacity={0.45} />
    <path d={path(arr)} fill="none" stroke={MUTED} strokeWidth={5} />
    <polygon points={`${e[0] + ux * 24},${e[1] + uy * 24} ${e[0] - uy * 14},${e[1] + ux * 14} ${e[0] + uy * 14},${e[1] - ux * 14}`} fill={MUTED} />
    {opts.map((o, i) => <path key={i} d={path(o)} fill="none" stroke={T.CHIP[i]} strokeWidth={7} strokeDasharray="20 14" strokeLinecap="round" opacity={rev && i !== T.Q3_ANSWER ? 0.2 : 0.9} />)}
    {tagPos.map((p, i) => <Tag key={i} x={p[0]} y={p[1]} t={T.LETTERS[i]} c={T.CHIP[i]} />)}
    {cut && <line x1={B[0]} y1={B[1]} x2={Math.min(ball[0], 1100)} y2={B[1]} stroke={T.CHIP[0]} strokeWidth={9} strokeLinecap="round" />}
    {/* string */}
    {!cut && <line x1={P[0]} y1={P[1]} x2={ball[0]} y2={ball[1]} stroke="#fff" strokeWidth={5} />}
    {cut && <line x1={P[0]} y1={P[1]} x2={sx} y2={sy} stroke="#fff" strokeWidth={5} opacity={clamp(1 - ct / 0.8)} />}
    {cut && <line x1={ball[0]} y1={ball[1]} x2={ball[0] - 20 * ct} y2={ball[1] - R * 0.5} stroke="#fff" strokeWidth={5} opacity={clamp(1 - ct / 0.3)} />}
    <circle cx={P[0]} cy={P[1]} r={14} fill="#fff" />
    {/* scissors */}
    <g transform={`translate(${sx - 6},${sy}) rotate(-90)`}>
      <g transform={`rotate(${-18 + 18 * snap})`}><circle cx={-24} cy={36} r={14} fill="none" stroke="#fff" strokeWidth={6} /><line x1={-16} y1={24} x2={20} y2={-34} stroke="#fff" strokeWidth={7} strokeLinecap="round" /></g>
      <g transform={`rotate(${18 - 18 * snap})`}><circle cx={24} cy={36} r={14} fill="none" stroke="#fff" strokeWidth={6} /><line x1={16} y1={24} x2={-20} y2={-34} stroke="#fff" strokeWidth={7} strokeLinecap="round" /></g>
    </g>
    {cut && ct < 0.4 && <circle cx={sx} cy={sy} r={10 + 70 * easeOutCubic(ct / 0.4)} fill="none" stroke="#fff" strokeWidth={5 * (1 - ct / 0.4)} />}
    {trail.map((q, j) => <circle key={j} cx={q[0]} cy={q[1]} r={12 + j} fill="#fff" opacity={0.04 + 0.02 * j} />)}
    <circle cx={ball[0]} cy={ball[1]} r={30} fill="#fff" />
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
