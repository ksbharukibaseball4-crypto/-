import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from './fonts';
loadFonts();

export const FPS = 30;
export const DUR = 15 * FPS;
const W = 1080, H = 1920;
const TOP = 250;             // race viewport starts below header
const L = 5600;              // track length (world px)
const R = 44;                // ball radius
const T0 = 1.6;              // GO

// 1990 calendar-year index change (price index). Sample values — verify before publishing.
type Team = { code: string; ret: number; fin: number };
const TEAMS: Team[] = [
  { code: 'HK', ret: 6.6, fin: 8.4 },
  { code: 'US', ret: -6.6, fin: 8.9 },
  { code: 'UK', ret: -11.5, fin: 9.35 },
  { code: 'DE', ret: -21.9, fin: 9.85 },
  { code: 'FR', ret: -24.1, fin: 10.2 },
  { code: 'JP', ret: -38.7, fin: 11.0 },
];
const LANE = [3, 1, 4, 0, 5, 2]; // lane index per team (JP in the middle)
const BURST = 4.4;               // the Japanese bubble pops

// ---------- precomputed trajectories ----------
const NF = DUR + 1;
const traj = TEAMS.map((tm, i) => {
  const ys = new Float64Array(NF);
  const vel = (t: number) => {
    let v = 1 + 0.22 * Math.sin(t * 2.3 + i * 1.7) + 0.12 * Math.sin(t * 5.1 + i);
    if (tm.code === 'JP') v *= t < BURST ? 1.55 : t < BURST + 1.0 ? 0.05 : 0.8;
    return v;
  };
  // integrate raw distance up to finish time, then scale to L
  const dt = 1 / FPS;
  let raw = 0; const acc: number[] = [];
  for (let f = 0; f < NF; f++) { const t = f / FPS; if (t > T0) raw += vel(t) * dt * (t < T0 + 0.6 ? (t - T0) / 0.6 : 1); acc.push(raw); }
  const finF = Math.round(tm.fin * FPS); const k = L / acc[finF];
  for (let f = 0; f < NF; f++) {
    if (f <= finF) ys[f] = acc[f] * k;
    else { const u = (f - finF) / FPS; ys[f] = L + 260 * (1 - Math.exp(-u * 3)); }
  }
  return ys;
});
const laneX = (l: number) => 140 + l * 160;
const ballX = (i: number, t: number) => laneX(LANE[i]) + 26 * Math.sin(t * 3.1 + i * 2.1) + 10 * Math.sin(t * 7.3 + i);
const order = (f: number) => TEAMS.map((_, i) => i).sort((a, b) => traj[b][f] - traj[a][f]);

// ---------- flags ----------
const Flag: React.FC<{ code: string }> = ({ code }) => {
  const s = R * 1.1;
  switch (code) {
    case 'JP': return <g><rect x={-s} y={-s} width={2 * s} height={2 * s} fill="#fff" /><circle r={s * 0.55} fill="#bc002d" /></g>;
    case 'DE': return <g><rect x={-s} y={-s} width={2 * s} height={2 * s / 3} fill="#111" /><rect x={-s} y={-s / 3} width={2 * s} height={2 * s / 3} fill="#dd0000" /><rect x={-s} y={s / 3} width={2 * s} height={2 * s / 3} fill="#ffce00" /></g>;
    case 'FR': return <g><rect x={-s} y={-s} width={2 * s / 3} height={2 * s} fill="#0055a4" /><rect x={-s / 3} y={-s} width={2 * s / 3} height={2 * s} fill="#fff" /><rect x={s / 3} y={-s} width={2 * s / 3} height={2 * s} fill="#ef4135" /></g>;
    case 'US': return <g>{Array.from({ length: 13 }, (_, k) => <rect key={k} x={-s} y={-s + (k * 2 * s) / 13} width={2 * s} height={(2 * s) / 13 + 0.5} fill={k % 2 ? '#fff' : '#b22234'} />)}<rect x={-s} y={-s} width={s * 1.05} height={s * 1.08} fill="#3c3b6e" />{Array.from({ length: 12 }, (_, k) => <circle key={k} cx={-s + 9 + (k % 4) * 11} cy={-s + 10 + Math.floor(k / 4) * 13} r={2.6} fill="#fff" />)}</g>;
    case 'UK': return <g><rect x={-s} y={-s} width={2 * s} height={2 * s} fill="#012169" /><path d={`M${-s} ${-s} L${s} ${s} M${s} ${-s} L${-s} ${s}`} stroke="#fff" strokeWidth={s * 0.38} /><path d={`M${-s} ${-s} L${s} ${s} M${s} ${-s} L${-s} ${s}`} stroke="#c8102e" strokeWidth={s * 0.13} /><path d={`M0 ${-s} V${s} M${-s} 0 H${s}`} stroke="#fff" strokeWidth={s * 0.5} /><path d={`M0 ${-s} V${s} M${-s} 0 H${s}`} stroke="#c8102e" strokeWidth={s * 0.3} /></g>;
    case 'HK': return <g><rect x={-s} y={-s} width={2 * s} height={2 * s} fill="#de2910" />{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-s * 0.3} rx={s * 0.17} ry={s * 0.3} fill="#fff" transform={`rotate(${a})`} />)}<circle r={s * 0.07} fill="#de2910" /></g>;
  }
  return null;
};
const Ball: React.FC<{ code: string; rot: number; bubble?: number; shake?: number }> = ({ code, rot, bubble = 0, shake = 0 }) => (
  <g transform={`translate(${shake} 0)`}>
    <circle r={R + 5} fill="#fff" />
    <clipPath id={`c-${code}`}><circle r={R} /></clipPath>
    <g clipPath={`url(#c-${code})`} transform={`rotate(${rot})`}><Flag code={code} /></g>
    <circle r={R} fill="url(#shine)" />
    {bubble > 0 && <g opacity={bubble}><circle r={R + 30} fill="rgba(170,220,255,0.10)" stroke="rgba(200,235,255,0.85)" strokeWidth={3} /><path d={`M${-R + 2} ${-R + 6} q 14 -22 40 -26`} stroke="#fff" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.8} /></g>}
  </g>
);

// ---------- helpers ----------
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pop = (t: number, a: number, d = 0.3) => interpolate(t, [a, a + d * 0.6, a + d], [0, 1.15, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const fmt = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}%`;
const GREEN = '#36d27a', RED = '#ff4d5e', BG = '#0d1020', PEG = '#2c3354';
const FONT = 'Inter';

const Track: React.FC<{ f: number; t: number; camY: number }> = ({ f, t, camY }) => {
  const pegs: React.ReactNode[] = [];
  const y0 = Math.floor((camY - 200) / 150), y1 = Math.ceil((camY + H) / 150);
  for (let r = Math.max(1, y0); r <= y1; r++) {
    const y = r * 150; if (y > L - 80) break;
    for (let c = 0; c <= 6; c++) { const x = 60 + c * 160 + (r % 2 ? 0 : 0); pegs.push(<circle key={`${r}-${c}`} cx={x} cy={y} r={7} fill={PEG} />); }
  }
  const order0 = order(f);
  return (
    <g transform={`translate(0 ${TOP - camY})`}>
      {/* start gate */}
      <rect x={0} y={-30} width={W} height={12} fill="#3a4370" />
      {/* distance marks */}
      {[0.25, 0.5, 0.75].map((p) => <g key={p}><line x1={0} x2={W} y1={L * p} y2={L * p} stroke="#20264a" strokeWidth={3} strokeDasharray="14 14" /><text x={W - 24} y={L * p - 12} fontFamily={FONT} fontWeight={700} fontSize={28} fill="#3c4572" textAnchor="end">{Math.round(p * 100)}%</text></g>)}
      {pegs}
      {/* finish */}
      <g transform={`translate(0 ${L})`}>{Array.from({ length: 27 }, (_, k) => <rect key={k} x={k * 40} y={(k % 2) * 20} width={40} height={20} fill="#fff" />)}{Array.from({ length: 27 }, (_, k) => <rect key={'b' + k} x={k * 40} y={((k + 1) % 2) * 20} width={40} height={20} fill="#111" />)}</g>
      <rect x={0} y={L + 40} width={W} height={600} fill="#0a0c18" />
      {/* balls */}
      {TEAMS.map((tm, i) => {
        const rk = TEAMS.slice().sort((a, b) => a.fin - b.fin).findIndex((q) => q.code === tm.code);
        const sl = clamp((t - tm.fin) / 0.6); const sle = sl * sl * (3 - 2 * sl);
        const y = traj[i][f] * (1 - sle) + (L + 190) * sle; const x = ballX(i, t) * (1 - sle) + (105 + rk * 174) * sle;
        const isJP = tm.code === 'JP';
        const bub = isJP ? (t < BURST ? 1 : 0) : 0;
        const sh = isJP && t > BURST && t < BURST + 1.0 ? Math.sin(f * 2.2) * 7 * (1 - (t - BURST)) : 0;
        const finished = traj[i][f] >= L;
        const finT = tm.fin;
        const rank = TEAMS.slice().sort((a, b) => a.fin - b.fin).findIndex((q) => q.code === tm.code);
        return (<g key={tm.code} transform={`translate(${x} ${y})`}>
          {!finished && t > T0 && <path d={`M-14 -${R + 10} L0 -${R + 120 + 40 * Math.sin(t * 4 + i)} L14 -${R + 10}Z`} fill="#fff" opacity={0.08} />}
          <Ball code={tm.code} rot={(y / R) * 57.3 * 0.25} bubble={bub} shake={sh} />
          {/* bubble burst fragments */}
          {isJP && t >= BURST && t < BURST + 0.5 && Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * 6.283, d = R + 30 + (t - BURST) * 260; return <circle key={k} cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={5 * (1 - (t - BURST) / 0.5)} fill="#cfe9ff" />; })}
          {isJP && t >= BURST && <g transform={`translate(${R + 24} ${-10}) scale(${pop(t, BURST + 0.05, 0.35)})`} opacity={clamp(1.6 - (t - BURST) / 1.5)}>
            <rect x={0} y={-36} width={210} height={64} rx={14} fill={RED} />
            <text x={105} y={10} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#fff">BURST</text></g>}
          {finished && <g transform={`translate(0 ${R + 8}) scale(${pop(t, finT, 0.3)})`}>
            <text x={0} y={34} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#fff">#{rank + 1}</text>
            <text x={0} y={70} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill={tm.ret >= 0 ? GREEN : RED}>{fmt(tm.ret)}</text></g>}
          {!finished && <text x={0} y={R + 40} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill="#aab3d9">{tm.code}</text>}
        </g>);
      })}
      {order0.length === 0 && null}
    </g>
  );
};

const Board: React.FC<{ t: number }> = ({ t }) => {
  const a = clamp((t - 11.2) / 0.35);
  const sorted = TEAMS.slice().sort((x, y) => y.ret - x.ret);
  const zeroX = 830, scale = 12;
  return (
    <g opacity={a}>
      <rect width={W} height={H} fill="rgba(8,10,22,0.86)" />
      <text x={540} y={470} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={120} fill="#fff">1990</text>
      <text x={540} y={530} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={30} fill="#8c95c0" letterSpacing={6}>STOCK INDEX · 1 YEAR</text>
      <line x1={zeroX} x2={zeroX} y1={600} y2={1330} stroke="#3a4370" strokeWidth={3} />
      {sorted.map((tm, k) => {
        const y = 650 + k * 115; const p = clamp((t - 11.4 - k * 0.12) / 0.3);
        const w = Math.abs(tm.ret) * scale * Easing.out(Easing.cubic)(p);
        return (<g key={tm.code} opacity={p}>
          <text x={70} y={y + 14} fontFamily={FONT} fontWeight={900} fontSize={40} fill="#5f6894">{k + 1}</text>
          <g transform={`translate(160 ${y})`}><Ball code={tm.code} rot={0} /></g>
          <text x={225} y={y + 14} fontFamily={FONT} fontWeight={800} fontSize={40} fill="#fff">{tm.code}</text>
          <rect x={tm.ret >= 0 ? zeroX : zeroX - w} y={y - 22} width={w} height={44} rx={8} fill={tm.ret >= 0 ? GREEN : RED} />
          {tm.ret >= 0 ? <text x={zeroX + w + 14} y={y + 13} fontFamily={FONT} fontWeight={800} fontSize={34} fill={GREEN}>{fmt(tm.ret)}</text>
            : w > 140 ? <text x={zeroX - w + 14} y={y + 12} fontFamily={FONT} fontWeight={800} fontSize={32} fill="#fff">{fmt(tm.ret)}</text>
            : <text x={zeroX - w - 12} y={y + 12} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={32} fill={RED}>{fmt(tm.ret)}</text>}
        </g>);
      })}
      <g opacity={clamp((t - 13.0) / 0.3)} transform={`translate(540 1480) scale(${pop(t, 13.0, 0.35)})`}>
        <rect x={-230} y={-55} width={460} height={100} rx={50} fill="#fff" />
        <text x={0} y={14} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={44} fill={BG}>NEXT ▶ 1991</text>
      </g>
    </g>
  );
};

export const Race: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const ord = order(f);
  const lead = traj[ord[0]][f];
  const camTarget = clamp(lead - 900, 0, L - (H - TOP) + 420);
  // smooth camera: average of a few frames back
  let cam = 0; for (let k = 0; k < 8; k++) { const ff = Math.max(0, f - k); const o = order(ff); cam += clamp(traj[o[0]][ff] - 900, -420, L - (H - TOP) + 420); } cam /= 8;
  void camTarget;
  const count = t < T0 ? Math.max(1, 3 - Math.floor((t - 0.2) / 0.4)) : 0;
  const progress = clamp(lead / L);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs><radialGradient id="shine" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></radialGradient></defs>
        <Track f={f} t={t} camY={cam} />
        {/* header */}
        <rect width={W} height={TOP} fill={BG} />
        <rect y={TOP - 4} width={W} height={4} fill="#262d52" />
        <rect y={TOP - 4} width={W * progress} height={4} fill="#ffd34d" />
        <text x={60} y={150} fontFamily={FONT} fontWeight={900} fontSize={110} fill="#fff">1990</text>
        <text x={W - 60} y={100} textAnchor="end" fontFamily={FONT} fontWeight={700} fontSize={28} fill="#8c95c0" letterSpacing={5}>MONEY LEAGUE</text>
        <text x={W - 60} y={150} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={44} fill="#ffd34d">ROUND 1</text>
        {/* live mini standings */}
        <g transform="translate(60 205)">{ord.map((i, k) => <g key={i} transform={`translate(${k * 92} 0)`}><text x={0} y={0} fontFamily={FONT} fontWeight={800} fontSize={24} fill={k === 0 ? '#ffd34d' : '#6f78a6'}>{k + 1}.{TEAMS[i].code}</text></g>)}</g>
        {/* countdown */}
        {t < T0 + 0.5 && <g transform={`translate(540 960) scale(${t < T0 ? 1 + 0.4 * (1 - (((t - 0.2) % 0.4) / 0.4)) : 1.3})`} opacity={t < 0.2 ? 0 : t < T0 ? 1 : clamp(1 - (t - T0) / 0.5)}>
          <text textAnchor="middle" y={60} fontFamily={FONT} fontWeight={900} fontSize={200} fill={t < T0 ? '#fff' : '#ffd34d'}>{t < T0 ? count : 'GO'}</text></g>}
        <Board t={t} />
      </svg>
      <Audio src={staticFile('sfx/beat.wav')} volume={0.55} />
      {[0.2, 0.6, 1.0].map((s, k) => <Sequence key={'b' + k} from={Math.round(s * FPS)} durationInFrames={20}><Audio src={staticFile('sfx/beep.wav')} volume={0.5} /></Sequence>)}
      <Sequence from={Math.round(T0 * FPS)} durationInFrames={30}><Audio src={staticFile('sfx/go.wav')} volume={0.5} /></Sequence>
      <Sequence from={Math.round(BURST * FPS)} durationInFrames={30}><Audio src={staticFile('sfx/burst.wav')} volume={0.9} /></Sequence>
      <Sequence from={Math.round((BURST + 0.1) * FPS)} durationInFrames={40}><Audio src={staticFile('sfx/down.wav')} volume={0.45} /></Sequence>
      {TEAMS.slice().sort((a, b) => a.fin - b.fin).map((tm, k) => <Sequence key={tm.code} from={Math.round(tm.fin * FPS)} durationInFrames={40}><Audio src={staticFile(`sfx/fin${k}.wav`)} volume={0.6} /></Sequence>)}
      {/* peg ticks for the leader */}
      {Array.from({ length: Math.floor(L / 150) }, (_, r) => { const y = (r + 1) * 150; let ff = -1; const lead0 = (fr: number) => traj[order(fr)[0]][fr]; for (let fr = 0; fr < DUR; fr++) if (lead0(fr) >= y) { ff = fr; break; } return ff > 0 ? <Sequence key={'t' + r} from={ff} durationInFrames={10}><Audio src={staticFile(r % 2 ? 'sfx/tick.wav' : 'sfx/tick2.wav')} volume={0.25} /></Sequence> : null; })}
      <Sequence from={Math.round(11.2 * FPS)} durationInFrames={40}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.4} /></Sequence>
      <Sequence from={Math.round(13.0 * FPS)} durationInFrames={40}><Audio src={staticFile('sfx/stamp.wav')} volume={0.5} /></Sequence>
    </AbsoluteFill>
  );
};
