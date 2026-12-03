import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, Easing, staticFile, useCurrentFrame } from 'remotion';
import { loadFonts } from './fonts';
import timing from '../public/timing.json';
import MAP from './mapdata.json';

loadFonts();
const FPS = 30; const sec = (s: number) => Math.round(s * FPS);
const SANS = '"Noto Sans JP", sans-serif', MIN = '"Shippori Mincho", serif';
const ease = Easing.bezier(0.45, 0, 0.25, 1);
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
type Line = { id: string; text: string; dur: number };
const L = (timing as unknown as Record<string, Line[]>)['0'];

// ---------- timeline: [line index, gap before (s)] ----------
const PLAN: [number, number][] = [[0, 1.6], [1, 0.5], [2, 1.0], [3, 1.9], [4, 0.6], [5, 0.6], [6, 2.0], [7, 2.2], [8, 2.0], [9, 1.6]];
const START: number[] = []; let t = 0;
for (const [i, gap] of PLAN) { t += gap; START[i] = sec(t); t += L[i].dur; }
const END_HOLD = 2.0; export const openingTotal = sec(t + END_HOLD);
const at = (i: number, frac = 0) => START[i] + Math.round(L[i].dur * FPS * frac);
// split point inside a line, by character position of `mark`
const after = (i: number, mark: string, k = 1) => { let p = -1; for (let n = 0; n < k; n++) p = L[i].text.indexOf(mark, p + 1); return at(i, (p + mark.length) / L[i].text.length); };

// ---------- camera (map pixels: 7680 x 4320) ----------
const LB = MAP.labels as Record<string, number[]>;
type Key = [number, number, number, number]; // frame, cx, cy, zoom
const WORLD: [number, number, number] = [3840, 2160, 0.25];
const ASIA: [number, number, number] = [3500, 1500, 0.78];
const ASIA_WIDE: [number, number, number] = [3250, 1380, 0.5];
const USA: [number, number, number] = [5600, 1550, 0.5];
const EUROPE: [number, number, number] = [760, 1250, 0.62];
const KEYS: Key[] = [
  [0, 3840, 2160, 0.27], [START[2], 3840, 2160, 0.25],
  [START[3] - sec(1.6), ...WORLD], [START[3] + sec(0.3), ...ASIA],
  [after(4, '北、'), ...ASIA], [START[5] + sec(0.6), 3300, 1450, 0.62], [after(5, '。'), ...ASIA_WIDE],
  [START[6] - sec(1.8), ...ASIA_WIDE], [START[6] + sec(0.4), ...USA],
  [START[7] - sec(2.0), ...USA], [START[7] - sec(0.4), 3000, 2000, 0.27], [START[7] + sec(1.2), ...EUROPE],
  [START[8] - sec(1.6), ...EUROPE], [START[8] + sec(0.4), ...WORLD], [START[9], 3840, 2160, 0.262],
];
function camera(f: number) {
  let k = 0; while (k < KEYS.length - 2 && f >= KEYS[k + 1][0]) k++;
  const [f0, x0, y0, z0] = KEYS[k], [f1, x1, y1, z1] = KEYS[k + 1];
  const u = f1 === f0 ? 1 : ramp(f, f0, f1);
  return { cx: x0 + (x1 - x0) * u, cy: y0 + (y1 - y0) * u, z: Math.exp(Math.log(z0) + (Math.log(z1) - Math.log(z0)) * u) };
}

// ---------- regions ----------
type R = { key: string; label: string; sub?: string; on: number; off: number; size?: number; strong?: boolean };
const REG: R[] = [
  { key: 'japan', label: '日本', on: at(3, 0.05), off: START[8], size: 64, strong: true },
  { key: 'korea', label: '朝鮮半島', on: after(3, '。') + 4, off: START[8], size: 46 },
  { key: 'manchuria', label: '満州', sub: '現在の中国東北部', on: after(4, '東北部'), off: START[8], size: 60, strong: true },
  { key: 'china', label: '中国', on: at(5, 0.12), off: START[8], size: 62 },
  { key: 'ussr', label: 'ソ連', on: after(5, '北には'), off: START[8], size: 62 },
  { key: 'usa', label: 'アメリカ', on: at(6, 0.6), off: START[8], size: 62 },
  { key: 'uk', label: 'イギリス', on: after(7, 'イギリス') - 6, off: START[8], size: 46 },
  { key: 'france', label: 'フランス', on: after(7, 'フランス') - 6, off: START[8], size: 46 },
  { key: 'germany', label: 'ドイツ', on: after(7, 'ドイツ') - 6, off: START[8], size: 46 },
];
const COLORS: Record<string, string> = { japan: '#9b2b17', korea: '#7a4a1f', manchuria: '#9b2b17', china: '#5c4a1f', ussr: '#4b3a2a', usa: '#2f4a5c', uk: '#3a4a64', france: '#3a4a64', germany: '#4a3a3a' };

const MapLayer: React.FC = () => {
  const f = useCurrentFrame(); const { cx, cy, z } = camera(f);
  const tx = 960 - cx * z, ty = 540 - cy * z;
  const regions = MAP.regions as Record<string, string>;
  const allOn = ramp(f, START[8] + sec(0.6), START[8] + sec(1.6));
  return (
    <AbsoluteFill style={{ background: '#2a1a0e', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 7680, height: 4320, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${z})` }}>
        {[-7680, 0, 7680].map((ox) => <Img key={ox} src={staticFile('img/worldmap.jpg')} style={{ position: 'absolute', left: ox, top: 0, width: 7680, height: 4320, display: 'block' }} />)}
        <svg width={7680} height={4320} style={{ position: 'absolute', left: 0, top: 0 }}>
          <defs>
            <pattern id="hat" width={18} height={18} patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1={0} y1={0} x2={0} y2={18} stroke="#5a1408" strokeWidth={3} opacity={0.5} /></pattern>
          </defs>
          {REG.map((r) => {
            const a = ramp(f, r.on, r.on + 14); const fade = 1 - ramp(f, r.off, r.off + 12);
            const focus = a * fade; const ghost = Math.max(focus * 0.35, a * 0.25);
            const latest = REG.filter((q) => q.on <= f).slice(-1)[0]?.key === r.key || (r.key === 'japan' && f < after(3, '。'));
            const op = f >= START[8] ? a * (0.25 + 0.6 * allOn) : latest ? focus : ghost;
            const sw = 2.4 / z;
            return (
              <g key={r.key} opacity={op}>
                <path d={regions[r.key]} fill={COLORS[r.key]} fillOpacity={0.38} />
                {r.strong ? <path d={regions[r.key]} fill="url(#hat)" /> : null}
                <path d={regions[r.key]} fill="none" stroke="#3a0f06" strokeWidth={sw} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - a} strokeLinejoin="round" />
              </g>
            );
          })}
          {/* routes in the "far apart" shot */}
          {[['japan', 'usa', -0.22], ['japan', 'europe', 0.18], ['japan', 'china', 0.3]].map(([a, b, bend], i) => {
            const p = LB[a as string], q = LB[b as string]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2 - Math.abs(q[0] - p[0]) * (bend as number);
            const k = ramp(f, START[8] + sec(0.8 + i * 0.4), START[8] + sec(2.2 + i * 0.4)) * (1 - ramp(f, START[9] - 10, START[9]));
            return <path key={i} d={`M${p[0]},${p[1]} Q${mx},${my} ${q[0]},${q[1]}`} fill="none" stroke="#5a1408" strokeWidth={9} strokeDasharray="30 22" pathLength={1000} style={{ strokeDashoffset: 0 }} opacity={k} strokeLinecap="round" clipPath={undefined} />;
          })}
        </svg>
      </div>
      {/* labels in screen space (stay sharp) */}
      {REG.map((r) => {
        const a = ramp(f, r.on + 6, r.on + 18) * (1 - ramp(f, START[8] - 4, START[8] + 8));
        if (a <= 0) return null; const p = LB[r.key];
        const x = p[0] * z + tx, y = p[1] * z + ty;
        return (
          <div key={r.key} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) translateY(${(1 - a) * 10}px)`, opacity: a, textAlign: 'center', whiteSpace: 'nowrap' }}>
            <div style={{ fontFamily: MIN, fontWeight: 800, fontSize: r.size, color: '#2b140a', letterSpacing: '0.18em', textShadow: '0 0 12px rgba(240,215,165,.95), 0 0 4px rgba(240,215,165,.9)' }}>{r.label}</div>
            {r.sub ? <div style={{ fontFamily: MIN, fontWeight: 500, fontSize: 28, color: '#3a1a0c', letterSpacing: '0.1em', marginTop: 2, textShadow: '0 0 10px rgba(240,215,165,.95)' }}>（{r.sub}）</div> : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Grain: React.FC<{ amount: number }> = ({ amount }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ backgroundImage: `url(${staticFile('tex/grain.png')})`, backgroundSize: '960px 540px', backgroundPosition: `${(f * 137) % 960}px ${(f * 71) % 540}px`, mixBlendMode: 'overlay', opacity: amount }} />;
};
const Vignette: React.FC<{ amount: number }> = ({ amount }) => <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(20,10,4,.85) 100%)', opacity: amount }} />;

const Subtitle: React.FC<{ text: string; dur: number }> = ({ text, dur }) => {
  const f = useCurrentFrame(); const o = Math.min(ramp(f, 0, 6), 1 - ramp(f, dur - 6, dur));
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 64 }}>
      <div style={{ opacity: o, fontFamily: SANS, fontWeight: 700, fontSize: 44, color: '#fff', letterSpacing: '0.04em', textShadow: '0 2px 10px rgba(0,0,0,.9), 0 0 3px rgba(0,0,0,.9)', maxWidth: 1780, textAlign: 'center', lineHeight: 1.45 }}>{text}</div>
    </AbsoluteFill>
  );
};
const Tag: React.FC<{ text: string; color: string; dur: number }> = ({ text, color, dur }) => {
  const f = useCurrentFrame(); const o = Math.min(ramp(f, 4, 16), 1 - ramp(f, dur - 10, dur)) * 0.95;
  return <div style={{ position: 'absolute', left: 48, top: 40, opacity: o, fontFamily: SANS, fontSize: 20, fontWeight: 700, color: '#fff', background: color, padding: '4px 14px', borderRadius: 4, letterSpacing: '0.1em' }}>{text}</div>;
};

// ---------- title (lines 0, 1) ----------
const TitleText: React.FC = () => {
  const f = useCurrentFrame();
  const a = ramp(f, START[0], START[0] + 18), b = ramp(f, START[1], START[1] + 18);
  const out = 1 - ramp(f, START[2] - 14, START[2] + 4);
  const dark = Math.min(1, ramp(f, 0, 20)) * out;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'rgba(25,12,4,.55)', opacity: dark }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', opacity: out }}>
        <div style={{ opacity: a, transform: `translateY(${(1 - a) * 14}px)`, fontFamily: MIN, fontWeight: 800, fontSize: 86, color: '#f3e3c0', letterSpacing: '0.08em', textShadow: '0 4px 24px rgba(0,0,0,.7)' }}>第二次世界大戦は、なぜ始まったのか</div>
        <div style={{ width: 760 * Math.min(a, 1), height: 2, background: '#c9a24a', margin: '34px 0 30px', opacity: 0.8 }} />
        <div style={{ opacity: b, transform: `translateY(${(1 - b) * 10}px)`, fontFamily: MIN, fontWeight: 500, fontSize: 48, color: '#e7cf9e', letterSpacing: '0.1em', textShadow: '0 3px 16px rgba(0,0,0,.7)' }}>日本は何を守ろうとし、何を手に入れようとしていたのか</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- street (line 9) ----------
const Street: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame(); const k = interpolate(f, [0, dur], [0, 1], { extrapolateRight: 'clamp' });
  const layers: [string, number][] = [['sky', 0.05], ['far', 0.2], ['near', 0.5], ['people', 0.75], ['front', 1.5]];
  const flick = 0.92 + 0.08 * Math.sin(f * 0.9) * Math.sin(f * 0.37);
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${1.05 + 0.05 * k})`, transformOrigin: '55% 60%' }}>
        {layers.map(([n, s]) => (
          <AbsoluteFill key={n} style={{ transform: `translateX(${(60 - 140 * k) * s}px)` }}>
            <Img src={staticFile(`img/street/${n}.png`)} style={{ width: 1920 * (1 + 0.04 * s), height: 1080 * (1 + 0.04 * s), marginLeft: -38 * s, marginTop: -21 * s }} />
          </AbsoluteFill>
        ))}
        <div style={{ position: 'absolute', left: 1195 - 300, top: 540 - 300, width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,210,140,.28) 0%, rgba(255,190,110,0) 65%)', opacity: flick, mixBlendMode: 'screen' }} />
      </AbsoluteFill>
      <Vignette amount={0.6} />
    </AbsoluteFill>
  );
};

export const Opening: React.FC = () => {
  const f = useCurrentFrame();
  const mapIn = ramp(f, 0, 40);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence from={0} durationInFrames={START[9] + 12}>
        <AbsoluteFill style={{ opacity: mapIn }}><MapLayer /></AbsoluteFill>
        <Vignette amount={0.55} />
        <TitleText />
      </Sequence>
      <Sequence from={START[2]} durationInFrames={START[9] - START[2]}>
        <AbsoluteFill><div style={{ position: 'absolute', left: 48, bottom: 40, fontFamily: SANS, fontSize: 20, fontWeight: 700, color: '#f3e8d2', background: 'rgba(60,30,15,.75)', padding: '4px 14px', borderRadius: 4, letterSpacing: '0.08em', opacity: Math.min(1, ramp(f, START[2], START[2] + 15)) }}>地図はイメージ・国境線は現在のものを簡略化</div></AbsoluteFill>
      </Sequence>
      <Sequence from={START[9]} durationInFrames={openingTotal - START[9]}>
        <Street dur={openingTotal - START[9]} />
        <Tag text="再現イメージ" color="#a0524a" dur={openingTotal - START[9]} />
      </Sequence>
      {/* cross-dissolve map -> street */}
      <Sequence from={START[9] - 12} durationInFrames={24}><Dip /></Sequence>
      <Grain amount={0.12} />
      {/* fade out */}
      <AbsoluteFill style={{ background: '#000', opacity: ramp(f, openingTotal - sec(1.2), openingTotal - 2) }} />
      {/* narration + subtitles (title lines are shown as the title, not as subtitles) */}
      {PLAN.map(([i]) => (
        <Sequence key={i} from={START[i]} durationInFrames={Math.round(L[i].dur * FPS) + 8}>
          <Audio src={staticFile(`audio/${L[i].id}.wav`)} />
          {i >= 2 ? <Subtitle text={L[i].text} dur={Math.round(L[i].dur * FPS) + 8} /> : null}
        </Sequence>
      ))}
      {/* sound */}
      <Sequence from={0}><Audio src={staticFile('sfx/low.wav')} volume={0.45} /></Sequence>
      <Sequence from={sec(0.2)}><Audio src={staticFile('sfx/paper.wav')} volume={0.45} /></Sequence>
      <Sequence from={START[0] + sec(1.4)}><Audio src={staticFile('sfx/swell.wav')} volume={0.25} /></Sequence>
      {[START[3] - sec(1.6), START[6] - sec(1.8), START[7] - sec(2.0), START[8] - sec(1.6)].map((t0, i) => <Sequence key={'w' + i} from={t0}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.5} /></Sequence>)}
      {REG.map((r, i) => <Sequence key={'p' + r.key} from={r.on}><Audio src={staticFile(i % 2 ? 'sfx/pin2.wav' : 'sfx/pin.wav')} volume={0.32} /></Sequence>)}
      <Sequence from={START[9] - 6}><Audio src={staticFile('sfx/wind.wav')} volume={0.25} /></Sequence>
    </AbsoluteFill>
  );
};
const Dip: React.FC = () => { const f = useCurrentFrame(); return <AbsoluteFill style={{ background: '#000', opacity: interpolate(f, [0, 12, 24], [0, 1, 0]) }} />; };
