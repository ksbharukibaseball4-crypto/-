import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import timing from '../public/timing.json';
import narration from '../narration.json';
import { loadFonts } from './fonts';

loadFonts();

export const FPS = 30;
const W = 1080;
const BAND_Y = 610;
const BAND_H = 820;
const START = 0.5;
const GAP = [0.35, 0.3, 0.45, 0.6, 0.3, 0.3, 0.7, 0.15, 0.45, 0.45, 0.4];

// ---------- timeline ----------
const T: { s: number; d: number; say: string }[] = [];
{
  let t = START;
  timing.forEach((l, i) => {
    T.push({ s: t, d: l.dur, say: (narration as { say: string }[])[i].say });
    t += l.dur + (GAP[i] ?? 0);
  });
}
const lastEnd = T[T.length - 1].s + T[T.length - 1].d;
const END_S = lastEnd + 1.0;
const END_D = 3.2;
export const TOTAL = Math.round((END_S + END_D) * FPS);
const sceneStart = (i: number) => (i === 0 ? 0 : i < T.length ? T[i].s - 0.15 : END_S);
const sceneEnd = (i: number) => (i + 1 < T.length ? sceneStart(i + 1) : i === T.length - 1 ? END_S : END_S + END_D);

const words = (say: string) => say.replace(/\.\.\./g, '…').split(/\s+/).filter(Boolean);
// approximate per-word start times inside a line (proportional to letters, pauses at punctuation)
const wordTimes = (i: number): number[] => {
  const ws = words(T[i].say);
  const wts = ws.map((w) => w.replace(/[^A-Za-z0-9%]/g, '').length + 1.6 + (/[.,:?!…]$/.test(w) ? 3 : 0));
  const tot = wts.reduce((a, b) => a + b, 0);
  let c = 0;
  return ws.map((_, k) => { const v = T[i].s + (T[i].d * c) / tot; c += wts[k]; return v; });
};
const wordAt = (i: number, re: RegExp, nth = 0) => {
  const ws = words(T[i].say); const ts = wordTimes(i);
  let n = 0;
  for (let k = 0; k < ws.length; k++) if (re.test(ws[k])) { if (n === nth) return ts[k] - sceneStart(i); n++; }
  return 0;
};

// ---------- helpers ----------
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (u: number, a: number, b: number) => interpolate(u, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
const pop = (u: number, a: number, d = 0.35) => interpolate(u, [a, a + d * 0.6, a + d], [0, 1.12, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
const groundY = (x: number) => 690 - 100 * (x / W) * (1 - x / W);
function rng(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
const STARS = (() => { const r = rng(7); return Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * 470, r: 0.8 + r() * 1.8, p: r() * 6.28, sp: 0.5 + r() })); })();

const C = { bg: '#0b0d12', fig: '#f4f2ec', other: '#8b909a', dim: '#3a3e47', yellow: '#f2c94c', coffee: '#6e4326', accent: '#ffd66b', red: '#e2705f' };

// ---------- figure ----------
type FigProps = {
  x: number; y?: number; s?: number; color?: string; shirt?: string; stain?: number; look?: -1 | 0 | 1; walk?: number;
  armL?: [number, number]; armR?: [number, number]; opacity?: number; children?: React.ReactNode; face?: boolean;
};
const arm = (sx: number, sy: number, a1: number, a2: number) => {
  const r = Math.PI / 180;
  const ex = sx + 34 * Math.sin(a1 * r), ey = sy + 34 * Math.cos(a1 * r);
  const hx = ex + 32 * Math.sin(a2 * r), hy = ey + 32 * Math.cos(a2 * r);
  return { d: `M${sx} ${sy} L${ex} ${ey} L${hx} ${hy}`, hx, hy };
};
export const handPos = (a: [number, number]) => arm(22, -128, a[0], a[1]);
const Fig: React.FC<FigProps> = ({ x, y, s = 1, color = C.fig, shirt, stain = 0, look = 0, walk, armL = [-8, -4], armR = [8, 4], opacity = 1, children, face }) => {
  const gy = y ?? groundY(x);
  const sw = walk === undefined ? 0 : Math.sin(walk) * 22;
  const r = Math.PI / 180;
  const leg = (hx: number, a: number) => `M${hx} -72 L${hx + 70 * Math.sin(a * r)} ${-72 + 70 * Math.cos(a * r)}`;
  const bob = walk === undefined ? 0 : -Math.abs(Math.cos(walk)) * 4;
  const L = arm(-22, -128, armL[0] - sw * 0.6, armL[1] - sw * 0.6);
  const R = arm(22, -128, armR[0] + sw * 0.6, armR[1] + sw * 0.6);
  return (
    <g transform={`translate(${x} ${gy}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={2} rx={40} ry={7} fill="#000" opacity={0.35} />
      <g transform={`translate(0 ${bob})`}>
        <path d={leg(-10, sw)} stroke={color} strokeWidth={17} strokeLinecap="round" fill="none" />
        <path d={leg(10, -sw)} stroke={color} strokeWidth={17} strokeLinecap="round" fill="none" />
        <path d={L.d} stroke={color} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M -27 -126 Q -27 -144 -12 -144 L 12 -144 Q 27 -144 27 -126 L 23 -66 Q 23 -60 17 -60 L -17 -60 Q -23 -60 -23 -66 Z" fill={shirt ?? color} />
        {shirt && face && <g><circle cx={0} cy={-106} r={10} fill="#3a3326" opacity={0.75} /><circle cx={0} cy={-109} r={4.5} fill={shirt} /></g>}
        {stain > 0 && <path transform={`translate(7 -110) scale(${stain})`} d="M -9 -6 Q 0 -14 9 -7 Q 15 0 10 8 Q 2 14 -6 10 Q -14 4 -9 -6 Z" fill={C.coffee} />}
        <path d={R.d} stroke={color} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx={0} cy={-172} r={24} fill={color} />
        {look !== 0 && <g fill="#14161b"><circle cx={look * 9 - 4} cy={-174} r={2.8} /><circle cx={look * 9 + 6} cy={-174} r={2.8} /></g>}
        {children}
      </g>
    </g>
  );
};

// ---------- light ----------
const Spot: React.FC<{ x: number; fy?: number; w?: number; o?: number; top?: number }> = ({ x, fy, w = 230, o = 1, top = -30 }) => {
  const y = fy ?? groundY(x);
  if (o <= 0.001) return null;
  return (
    <g opacity={o}>
      <polygon points={`${x - 16},${top} ${x + 16},${top} ${x + w / 2},${y} ${x - w / 2},${y}`} fill="url(#beam)" filter="url(#soft)" />
      <ellipse cx={x} cy={y} rx={w / 2} ry={w / 11} fill="url(#pool)" />
    </g>
  );
};
const Glow: React.FC<{ x: number; y?: number; r?: number; o?: number }> = ({ x, y, r = 70, o = 1 }) => (
  <ellipse cx={x} cy={(y ?? groundY(x)) - r * 0.35} rx={r} ry={r * 0.75} fill="url(#halo)" opacity={o} />
);

// ---------- background ----------
const Sky: React.FC<{ f: number; moon?: number }> = ({ f, moon = 1 }) => (
  <g>
    <rect width={W} height={BAND_H} fill="url(#sky)" />
    {STARS.map((st, i) => <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#fff" opacity={0.25 + 0.35 * (0.5 + 0.5 * Math.sin(f / 30 * st.sp + st.p))} />)}
    <circle cx={930} cy={105} r={180} fill="url(#moonglow)" opacity={0.55 + 0.45 * moon} />
    <circle cx={930} cy={105} r={36} fill="#ece8dc" />
    <circle cx={920} cy={96} r={7} fill="#d9d4c5" /><circle cx={942} cy={116} r={4.5} fill="#d9d4c5" />
  </g>
);
const HillsBack: React.FC = () => (
  <g>
    <path d="M-200 520 C 120 420 360 470 540 500 C 740 535 880 420 1280 470 L1280 900 L-200 900Z" fill="#2a2e36" />
    <path d="M-200 600 C 160 540 420 595 620 585 C 820 575 940 545 1280 585 L1280 900 L-200 900Z" fill="#20232a" />
  </g>
);
const HillFront: React.FC = () => <path d="M-200 702 Q 0 690 0 690 Q 540 640 1080 690 Q 1280 700 1280 702 L1280 900 L-200 900Z" fill="#16181d" />;

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c0f15" /><stop offset="0.7" stopColor="#1a1e27" /><stop offset="1" stopColor="#1d2129" /></linearGradient>
    <radialGradient id="moonglow"><stop offset="0" stopColor="#f5f0dc" stopOpacity="0.45" /><stop offset="0.35" stopColor="#f5f0dc" stopOpacity="0.12" /><stop offset="1" stopColor="#f5f0dc" stopOpacity="0" /></radialGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff7e0" stopOpacity="0.05" /><stop offset="1" stopColor="#fff7e0" stopOpacity="0.30" /></linearGradient>
    <radialGradient id="pool"><stop offset="0" stopColor="#fff7e0" stopOpacity="0.55" /><stop offset="1" stopColor="#fff7e0" stopOpacity="0" /></radialGradient>
    <radialGradient id="halo"><stop offset="0" stopColor="#fff3d0" stopOpacity="0.4" /><stop offset="1" stopColor="#fff3d0" stopOpacity="0" /></radialGradient>
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></radialGradient>
    <filter id="soft" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="7" /></filter>
  </defs>
);

// ---------- small props ----------
const Bubble: React.FC<{ x: number; y: number; k: number; children: React.ReactNode; tail?: [number, number]; r?: number }> = ({ x, y, k, children, tail, r = 46 }) => (
  k <= 0 ? null : <g transform={`translate(${x} ${y}) scale(${k})`}>
    {tail && <><circle cx={tail[0] * 0.45} cy={tail[1] * 0.45 + r * 0.6} r={7} fill={C.fig} /><circle cx={tail[0] * 0.75} cy={tail[1] * 0.75 + r * 0.9} r={4.5} fill={C.fig} /></>}
    <circle r={r} fill={C.fig} />
    {children}
  </g>
);
const Txt: React.FC<{ x: number; y: number; size: number; children: React.ReactNode; fill?: string; w?: number; ls?: number; o?: number; anchor?: 'middle' | 'start' | 'end' }> = ({ x, y, size, children, fill = C.fig, w = 700, ls = 0, o = 1, anchor = 'middle' }) => (
  <text x={x} y={y} fontFamily="Inter" fontWeight={w} fontSize={size} fill={fill} textAnchor={anchor} letterSpacing={ls} opacity={o}>{children}</text>
);
const Bar: React.FC<{ y: number; label: string; v: number; color: string; o?: number }> = ({ y, label, v, color, o = 1 }) => (
  <g opacity={o}>
    <Txt x={90} y={y - 14} size={25} w={600} fill="#aab0bb" ls={3} anchor="start">{label}</Txt>
    <rect x={90} y={y} width={700} height={28} rx={14} fill="#2b2f38" />
    {v > 0.002 && <rect x={90} y={y} width={Math.max(28, 700 * v)} height={28} rx={14} fill={color} />}
    <Txt x={872} y={y + 25} size={38} w={700} fill={color} anchor="end">{Math.round(v * 100)}%</Txt>
  </g>
);

// ---------- scenes ----------
type SP = { u: number; d: number; f: number };
const MAINX = 540;

const S0: React.FC<SP> = ({ u }) => {
  const on = u < 0.15 ? 0 : u < 0.22 ? 0.6 : u < 0.27 ? 0.15 : u < 0.4 ? 1 : 1;
  return (<g>
    {[150, 290, 800, 940].map((x, i) => <Fig key={i} x={x} y={groundY(x) - 40 + (i % 2) * 18} s={0.7} color={C.dim} opacity={0.8} />)}
    <Spot x={MAINX} o={on} w={260} />
    <Fig x={MAINX} s={1.35} color={on > 0.5 ? C.fig : '#9a9ea6'} />
  </g>);
};

const S1: React.FC<SP> = ({ u }) => {
  const tip = ease(u, 0.55, 0.85);
  const armR: [number, number] = [25, 120];
  const h = handPos(armR);
  const st = clamp((u - 0.85) / 0.4);
  const drops = [0, 0.08, 0.16].map((dl) => { const p = clamp((u - 0.72 - dl) / 0.22); return p > 0 && p < 1 ? { x: h.hx - 14 - 8 * p, y: h.hy - 8 + p * 30 } : null; });
  const shock = pop(u, 1.15, 0.3);
  return (<g>
    <Spot x={MAINX} o={1} w={260} />
    <Fig x={MAINX} s={1.35} stain={st} armR={armR}>
      <g transform={`translate(${h.hx + 2} ${h.hy - 8}) rotate(${-115 * tip})`}>
        <path d="M -10 -14 L 10 -14 L 8 12 Q 8 15 5 15 L -5 15 Q -8 15 -8 12 Z" fill="#d8d2c4" />
        <rect x={-10} y={-16} width={20} height={4} rx={2} fill="#bdb6a6" />
        <path d="M 10 -6 Q 18 -6 17 2 Q 16 8 9 7" stroke="#d8d2c4" strokeWidth={3} fill="none" />
      </g>
      {drops.map((d, i) => d && <circle key={i} cx={d.x} cy={d.y} r={3.2} fill={C.coffee} />)}
      {shock > 0 && <g transform={`translate(-30 -218) scale(${shock})`} stroke={C.accent} strokeWidth={5} strokeLinecap="round"><path d="M0 0 L-12 -14" /><path d="M14 -6 L14 -24" /><path d="M28 0 L40 -14" /></g>}
    </Fig>
  </g>);
};

const ROW = [420, 560, 700, 840, 980];
const S2: React.FC<SP> = ({ u, f }) => {
  const wx = interpolate(u, [0, 1.3], [-60, 210], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
  const walking = u < 1.3;
  const target = { x: wx + 7 * 1.25, y: groundY(210) - 110 * 1.25 };
  return (<g>
    {ROW.map((x, i) => {
      const t0 = 1.2 + i * 0.16;
      const lk = u > t0;
      const p = clamp((u - t0) / 0.3);
      const hy = groundY(x) - 172 * 1.05;
      return (<g key={i}>
        {p > 0 && <line x1={x - 18} y1={hy} x2={x - 18 + (target.x - x + 18) * p} y2={hy + (target.y - hy) * p} stroke={C.accent} strokeWidth={3} strokeDasharray="7 9" opacity={0.75} />}
        <Fig x={x} s={1.05} color={C.other} look={lk ? -1 : 0} />
      </g>);
    })}
    <Fig x={wx} s={1.25} stain={1} walk={walking ? f / 3.2 : undefined} />
    {u > 2.0 && <g transform={`translate(${wx + 40} ${groundY(210) - 250})`} opacity={clamp((u - 2.0) / 0.2)}>
      {[0, 1, 2].map((k) => <path key={k} d="M0 0 q -6 10 0 16 q 6 -6 0 -16" fill="#9fd0ff" transform={`translate(${k * 14} ${k * 8 + 3 * Math.sin(f / 5 + k)})`} />)}
    </g>}
  </g>);
};

const S3: React.FC<SP> = ({ u }) => {
  const at = wordAt(3, /spotlight/i);
  const k = clamp((u - at + 0.1) / 0.25);
  const t = ease(u, at - 0.05, at + 0.5);
  return (<g>
    {[160, 330, 760, 920].map((x, i) => <Fig key={i} x={x} y={groundY(x) - 30} s={0.75} color={C.dim} />)}
    <Spot x={MAINX} o={0.35 + 0.65 * k} w={300} />
    <Fig x={MAINX} s={1.35} stain={1} />
    <g opacity={t} transform={`translate(0 ${12 * (1 - t)})`}>
      <Txt x={540} y={170} size={30} w={600} fill="#aab0bb" ls={8}>THE</Txt>
      <Txt x={540} y={245} size={78} w={800} fill={C.accent} ls={4}>SPOTLIGHT EFFECT</Txt>
    </g>
  </g>);
};

const GRID = [
  { x: 520, y: 590, s: 0.72 }, { x: 640, y: 584, s: 0.72 }, { x: 760, y: 588, s: 0.72 }, { x: 880, y: 598, s: 0.72 },
  { x: 580, y: 0, s: 0.85 }, { x: 700, y: 0, s: 0.85 }, { x: 820, y: 0, s: 0.85 }, { x: 950, y: 0, s: 0.85 },
];
const Room: React.FC<{ lit: (i: number) => number }> = ({ lit }) => (
  <g>{GRID.map((g, i) => { const l = lit(i); const col = l > 0.5 ? C.fig : C.dim; return <g key={i}>{l > 0 && <Glow x={g.x} y={g.y || undefined} r={60} o={l} />}<Fig x={g.x} y={g.y || undefined} s={g.s} color={l > 0.5 ? col : (l < 0 ? C.dim : C.other)} look={l > 0.5 ? -1 : 0} /></g>; })}</g>
);
const S4: React.FC<SP> = ({ u, f }) => {
  const wx = interpolate(u, [0.6, 2.6], [175, 290], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
  const lab = ease(u, 0.15, 0.6);
  return (<g>
    <g opacity={lab} transform={`translate(0 ${10 * (1 - lab)})`}>
      <rect x={290} y={70} width={500} height={58} rx={29} fill="none" stroke="#6b707a" strokeWidth={2.5} />
      <Txt x={540} y={109} size={27} w={600} fill="#cfd3da" ls={4}>CORNELL UNIVERSITY</Txt>
      <Txt x={540} y={170} size={24} w={500} fill="#8b909a" ls={2}>Gilovich et al., 2000</Txt>
    </g>
    <rect x={120} y={470} width={110} height={groundY(175) - 470} fill="#0e1014" stroke="#5c616b" strokeWidth={6} />
    <Room lit={() => 0.0001} />
    <Fig x={wx} s={1.15} shirt={C.yellow} face walk={u > 0.6 && u < 2.6 ? f / 3.2 : undefined} opacity={clamp((u - 0.4) / 0.4)} />
  </g>);
};
const S5: React.FC<SP> = ({ u }) => {
  const v = 0.5 * ease(u, 0.25, 1.3);
  const b = pop(u, 0.2, 0.4);
  return (<g>
    <Bar y={110} label="THEY GUESSED" v={v} color={C.fig} />
    <Room lit={(i) => ([0, 2, 5, 7].indexOf(i) >= 0 ? clamp((u - 0.4 - [0, 2, 5, 7].indexOf(i) * 0.22) / 0.2) : 0.0001)} />
    <Fig x={250} s={1.15} shirt={C.yellow} face />
    <Bubble x={170} y={groundY(250) - 330} k={b} tail={[60, 60]} r={52}><Txt x={0} y={12} size={34} w={800} fill="#15171c">50%?</Txt></Bubble>
  </g>);
};
const S6: React.FC<SP> = ({ u }) => {
  const v = 0.25 * ease(u, 0.35, 1.3);
  const fade = (i: number) => clamp(1 - (u - 0.5 - [0, 2, 5, 7].indexOf(i) * 0.12) / 0.2);
  return (<g>
    <Bar y={110} label="THEY GUESSED" v={0.5} color={C.fig} o={0.55} />
    <Bar y={215} label="ACTUALLY NOTICED" v={v} color={C.accent} />
    <Room lit={(i) => (i === 2 || i === 5 ? 1 : i === 0 || i === 7 ? fade(i) : 0.0001)} />
    <Fig x={250} s={1.15} shirt={C.yellow} face />
  </g>);
};

const AROUND = [{ x: 110, dy: -50, s: 0.75 }, { x: 250, dy: -20, s: 0.85 }, { x: 380, dy: -60, s: 0.7 }, { x: 700, dy: -60, s: 0.7 }, { x: 830, dy: -20, s: 0.85 }, { x: 970, dy: -50, s: 0.75 }];
const S7: React.FC<SP> = () => (
  <g>
    {AROUND.map((a, i) => <Fig key={i} x={a.x} y={groundY(a.x) + a.dy} s={a.s} color={C.dim} />)}
    <Spot x={MAINX} o={1} w={280} />
    <Fig x={MAINX} s={1.35} />
  </g>
);
const S8: React.FC<SP> = ({ u }) => {
  const order = [2, 3, 1, 4, 0, 5];
  return (<g>
    {AROUND.map((a, i) => {
      const k = clamp((u - 0.15 - order.indexOf(i) * 0.12) / 0.12);
      return <g key={i}><Spot x={a.x} fy={groundY(a.x) + a.dy} w={180 * a.s} o={k} /><Fig x={a.x} y={groundY(a.x) + a.dy} s={a.s} color={k > 0.5 ? '#dcdfe4' : C.dim} /></g>;
    })}
    <Spot x={MAINX} o={1} w={280} />
    <Fig x={MAINX} s={1.35} />
  </g>);
};
const Mirror = () => <g><ellipse cx={0} cy={-6} rx={17} ry={21} fill="none" stroke="#15171c" strokeWidth={5} /><rect x={-4} y={14} width={8} height={18} rx={3} fill="#15171c" /><path d="M-7 -14 q 5 -4 10 0" stroke="#15171c" strokeWidth={3} fill="none" /></g>;
const Speech = () => <g><path d="M-22 -18 h44 a8 8 0 0 1 8 8 v20 a8 8 0 0 1 -8 8 h-26 l-12 10 v-10 h-6 a8 8 0 0 1 -8 -8 v-20 a8 8 0 0 1 8 -8z" fill="none" stroke="#15171c" strokeWidth={5} strokeLinejoin="round" /><circle cx={-10} cy={0} r={3.5} fill="#15171c" /><circle cx={2} cy={0} r={3.5} fill="#15171c" /><circle cx={14} cy={0} r={3.5} fill="#15171c" /></g>;
const Cross = () => <g stroke={C.red} strokeWidth={9} strokeLinecap="round"><path d="M-16 -16 L16 16" /><path d="M16 -16 L-16 16" /></g>;
const TRIO = [210, 540, 870];
const S9: React.FC<SP> = ({ u, f }) => {
  const ts = [wordAt(9, /hair/i), wordAt(9, /words/i), wordAt(9, /mistakes/i)];
  const icons = [<Mirror />, <Speech />, <Cross />];
  return (<g>
    {TRIO.map((x, i) => (<g key={i}>
      <Spot x={x} w={220} o={1} />
      <Fig x={x} s={1.1} armL={i === 0 ? [-150, -175] : [-8, -4]} armR={i === 2 ? [150, 175] : [8, 4]} />
      <Bubble x={x + (i === 2 ? -40 : 40)} y={groundY(x) - 300 + 4 * Math.sin(f / 12 + i)} k={pop(u, ts[i] - 0.05)} tail={[i === 2 ? 30 : -30, 50]}>{icons[i]}</Bubble>
    </g>))}
  </g>);
};
const S10: React.FC<SP> = ({ u, f }) => {
  const ts = [wordAt(10, /^say/i), wordAt(10, /^Ask/i), wordAt(10, /^Wear/i)];
  const step = ease(u, 0.1, 1.4);
  const shirtK = clamp((u - ts[2]) / 0.15);
  const open = ease(u, ts[2], ts[2] + 0.4);
  const s = 1.25 + 0.2 * step;
  const light = 1 - ease(u, 1.5, 3.0);
  return (<g>
    {AROUND.map((a, i) => <Fig key={i} x={a.x} y={groundY(a.x) + a.dy} s={a.s} color={C.dim} opacity={0.9} />)}
    <Spot x={MAINX} o={light} w={280} />
    <Glow x={MAINX} r={170} o={0.5 + 0.5 * (1 - light)} />
    <Fig x={MAINX} y={groundY(MAINX) + 25 * step} s={s} shirt={shirtK > 0.5 ? C.yellow : undefined} face={shirtK > 0.5} armL={[-8 - 140 * open, -4 - 150 * open]} armR={[8 + 140 * open, 4 + 150 * open]} />
    <Bubble x={MAINX - 190} y={360 + 4 * Math.sin(f / 10)} k={pop(u, ts[0] - 0.05)} tail={[40, 40]}><Txt x={0} y={22} size={64} w={900} fill="#15171c">!</Txt></Bubble>
    <Bubble x={MAINX + 190} y={340 + 4 * Math.sin(f / 11)} k={pop(u, ts[1] - 0.05)} tail={[-40, 40]}><Txt x={0} y={22} size={64} w={900} fill="#15171c">?</Txt></Bubble>
  </g>);
};
const MANY = (() => { const r = rng(21); return Array.from({ length: 15 }, (_, i) => { const x = 60 + (i / 14) * 960 + (r() - 0.5) * 30; const back = i % 2 === 1; return { x, dy: back ? -70 - r() * 30 : -r() * 20, s: back ? 0.42 : 0.55, t: r() }; }); })();
const S11: React.FC<SP> = ({ u }) => (
  <g>
    {MANY.map((m, i) => {
      const k = clamp((u - 0.1 - m.t * 1.2) / 0.25);
      const y = groundY(m.x) + m.dy;
      return <g key={i}><Glow x={m.x} y={y} r={55} o={k} /><Spot x={m.x} fy={y} w={95} o={0.7 * k} top={-30} /><Fig x={m.x} y={y} s={m.s} color={k > 0.5 ? '#e4e6ea' : C.dim} /></g>;
    })}
    <Glow x={MAINX} y={groundY(MAINX) + 20} r={80} o={1} />
    <Fig x={MAINX} y={groundY(MAINX) + 20} s={0.62} shirt={C.yellow} face armL={[-148, -154]} armR={[148, 154]} />
  </g>
);
const S12: React.FC<SP> = ({ u }) => {
  const a = ease(u, 0.0, 0.6), b = ease(u, 0.4, 1.0);
  return (<g>
    <rect width={W} height={BAND_H} fill="#0b0d12" opacity={0.72 * a} />
    <g opacity={a}>
      <Txt x={540} y={300} size={30} w={600} fill="#aab0bb" ls={8}>THE</Txt>
      <Txt x={540} y={378} size={78} w={800} fill={C.accent} ls={4}>SPOTLIGHT EFFECT</Txt>
    </g>
    <g opacity={b}>
      <Txt x={540} y={480} size={27} w={500} fill="#cfd3da">Source: Gilovich, Medvec &amp; Savitsky (2000)</Txt>
      <Txt x={540} y={522} size={24} w={500} fill="#8b909a">Journal of Personality and Social Psychology, 78(2)</Txt>
    </g>
  </g>);
};
const SCENES = [S0, S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12];
// camera: [scale from, to, origin y]
const CAM: [number, number][] = [[1.08, 1.0], [1.12, 1.16], [1.0, 1.04], [1.0, 1.05], [1.0, 1.03], [1.03, 1.03], [1.03, 1.04], [1.18, 1.0], [1.0, 1.0], [1.0, 1.04], [1.0, 1.08], [1.12, 1.0], [1.0, 1.0]];

const Stage: React.FC<{ i: number; t: number; f: number }> = ({ i, t, f }) => {
  const S = SCENES[i];
  const s0 = sceneStart(i), d = sceneEnd(i) - s0, u = t - s0;
  const [c0, c1] = CAM[i];
  const z = interpolate(u, [0, d], [c0, c1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) });
  return (<g transform={`translate(540 560) scale(${z}) translate(-540 -560)`}>
    <S u={u} d={d} f={f} />
  </g>);
};
const sceneAt = (t: number) => { let i = 0; for (let k = 0; k < SCENES.length; k++) if (t >= sceneStart(k)) i = k; return i; };

// ---------- caption ----------
const Caption: React.FC<{ t: number }> = ({ t }) => {
  let i = -1;
  for (let k = 0; k < T.length; k++) if (t >= T[k].s - 0.12) i = k;
  if (t >= END_S) {
    const o = ease(t - END_S, 0.3, 0.9);
    return <div style={{ ...capStyle, opacity: o }}>Nobody is watching you<br />as much as you think.</div>;
  }
  if (i < 0) return null;
  const ws = words(T[i].say), ts = wordTimes(i);
  const fadeIn = clamp((t - (T[i].s - 0.12)) / 0.15);
  const nextS = i + 1 < T.length ? T[i + 1].s - 0.12 : END_S;
  const fadeOut = clamp((nextS - t) / 0.12);
  return (
    <div style={{ ...capStyle, opacity: Math.min(fadeIn, fadeOut) }}>
      {ws.map((w, k) => {
        const on = t >= ts[k] - 0.03;
        return <span key={k} style={{ color: on ? '#ffffff' : 'rgba(255,255,255,0.32)', transition: 'none' }}>{w}{k < ws.length - 1 ? ' ' : ''}</span>;
      })}
    </div>
  );
};
const capStyle: React.CSSProperties = { fontFamily: 'Inter', fontWeight: 600, fontSize: 60, lineHeight: 1.22, color: '#fff', textAlign: 'center', letterSpacing: -0.5, width: 940 };

// ---------- audio ----------
const SFX: [number, string, number?][] = (() => {
  const a = (i: number, u: number) => sceneStart(i) + u;
  const L: [number, string, number?][] = [
    [a(0, 0.15), 'lamp', 0.9], [a(0, 0.25), 'lamp', 0.5],
    [a(1, 0.55), 'swoop_down', 0.25], [a(1, 0.78), 'drip', 0.5], [a(1, 0.9), 'drip', 0.4], [a(1, 1.15), 'pop_hi', 0.45],
    [a(2, 0.0), 'whoosh', 0.35], [a(2, 1.2), 'heartbeat', 0.6], [a(2, 1.95), 'heartbeat', 0.45],
    [a(3, wordAt(3, /spotlight/i) - 0.05), 'lamp', 0.9], [a(3, wordAt(3, /spotlight/i)), 'swell', 0.35],
    [a(4, 0.0), 'whoosh', 0.35], [a(4, 0.2), 'paper', 0.4],
    [a(5, 0.25), 'tick_roll', 0.35], [a(5, 1.3), 'kalimba', 0.45],
    [a(6, 0.35), 'tick_roll', 0.35], [a(6, 1.3), 'kalimba_lo', 0.5],
    [a(7, 0.0), 'swoop_up', 0.3],
    ...[0, 1, 2, 3, 4, 5].map((k): [number, string, number] => [a(8, 0.15 + k * 0.12), k % 2 ? 'pop' : 'pop_hi', 0.3]),
    [a(9, wordAt(9, /hair/i)), 'pop', 0.4], [a(9, wordAt(9, /words/i)), 'pop_hi', 0.4], [a(9, wordAt(9, /mistakes/i)), 'soft_error', 0.35],
    [a(10, wordAt(10, /^say/i)), 'pop', 0.4], [a(10, wordAt(10, /^Ask/i)), 'pop_hi', 0.4], [a(10, wordAt(10, /^Wear/i)), 'success', 0.4],
    [a(11, 0.1), 'glass', 0.35], [a(11, 0.0), 'swell', 0.3],
    [END_S + 0.1, 'pin', 0.4],
  ];
  return L;
})();

export const Video: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const i = sceneAt(t);
  const fadeK = clamp((t - sceneStart(i)) / 0.27);
  const moon = i >= 10 ? ease(t - sceneStart(10), 1.5, 3.5) : 0;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <div style={{ position: 'absolute', left: 0, top: BAND_Y, width: W, height: BAND_H, overflow: 'hidden' }}>
        <svg width={W} height={BAND_H} viewBox={`0 0 ${W} ${BAND_H}`}>
          <Defs />
          <Sky f={f} moon={moon} />
          <HillsBack />
          <HillFront />
          {i > 0 && fadeK < 1 && <g opacity={1}><Stage i={i - 1} t={t} f={f} /></g>}
          <g opacity={i > 0 ? fadeK : 1}><Stage i={i} t={t} f={f} /></g>
          <rect width={W} height={BAND_H} fill="url(#vig)" />
        </svg>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 150, width: W, height: BAND_Y - 60 - 150, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        <Caption t={t} />
      </div>
      <Audio src={staticFile('sfx/pad.wav')} volume={(fr) => 0.13 * clamp(1 - (fr / FPS - (TOTAL / FPS - 1.5)) / 1.5)} />
      {T.map((l, k) => <Sequence key={k} from={Math.round(l.s * FPS)} durationInFrames={Math.ceil((l.d + 0.3) * FPS)}><Audio src={staticFile(timing[k].file)} /></Sequence>)}
      {SFX.map(([s, n, v], k) => <Sequence key={'s' + k} from={Math.max(0, Math.round(s * FPS))} durationInFrames={FPS * 3}><Audio src={staticFile(`sfx/${n}.wav`)} volume={v ?? 0.4} /></Sequence>)}
    </AbsoluteFill>
  );
};
