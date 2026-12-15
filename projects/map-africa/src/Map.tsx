import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, Easing } from 'remotion';
import share from '../public/share.json';
import labelsRaw from '../public/labels.json';

export const FPS = 30;
export const DUR = 16 * FPS;

let fontsStarted = false;
function loadFonts() {
  if (fontsStarted) return; fontsStarted = true;
  const h = delayRender('fonts');
  const F: [string, string, string][] = [
    ['Inter', 'Inter-Black.otf', '900'],
    ['NotoJP', 'noto-sans-jp-japanese-700-normal.woff2', '700'], ['NotoJP', 'noto-sans-jp-japanese-900-normal.woff2', '900'],
    ['NotoJP', 'noto-sans-jp-latin-700-normal.woff2', '700'], ['NotoJP', 'noto-sans-jp-latin-900-normal.woff2', '900'],
  ];
  Promise.all(F.map(([fam, file, w]) => new FontFace(fam, `url(${staticFile('fonts/' + file)})`, { weight: w }).load().then((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f))))
    .then(() => continueRender(h)).catch(() => continueRender(h));
}
loadFonts();

const YEARS = [1880, 1914, 1938, 1960, 1970, 2010];
// [start of transition, end of transition] in seconds; snapshot i is fully shown from END[i] until START[i+1]
const TR: [number, number][] = [[0, 0], [1.8, 3.6], [4.8, 6.0], [7.0, 8.6], [9.6, 10.6], [11.6, 13.2]];
const COL: Record<string, string> = { UK: '#e46f8a', FR: '#4f86e0', PT: '#2bb3a3', BE: '#f0bf3c', DE: '#9a6ad6', IT: '#62c06a', ES: '#f08a3c', OT: '#b5523f' };
const NAME: Record<string, string> = { UK: 'イギリス', FR: 'フランス', PT: 'ポルトガル', BE: 'ベルギー', DE: 'ドイツ', IT: 'イタリア', ES: 'スペイン', OT: 'オスマン帝国' };
type Lab = { k: string; x: number; y: number; r: number; a: number };
const LABELS: Record<string, Lab[]> = Object.fromEntries(Object.entries(labelsRaw as Record<string, Lab[]>).map(([y, ls]) => {
  const keep: Lab[] = [];
  for (const l of ls) if (!keep.some((q) => q.k === l.k && Math.hypot(q.x - l.x, q.y - l.y) < 350)) keep.push(l);
  return [y, keep];
}));
const Labels: React.FC<{ year: number; o: number; s: number }> = ({ year, o, s }) => (
  <svg width={1080} height={1240} style={{ position: 'absolute', inset: 0, opacity: o }}>
    {(LABELS[year] ?? []).map((l, n) => { const fs = l.r > 70 ? 52 : l.r > 50 ? 44 : 36; return (
      <g key={n} transform={`translate(${l.x} ${l.y}) scale(${s})`}>
        <text textAnchor="middle" y={fs * 0.36} fontFamily="NotoJP" fontWeight={900} fontSize={fs} fill="#fff" stroke="#0f2238" strokeWidth={9} strokeLinejoin="round" paintOrder="stroke">{NAME[l.k]}</text>
      </g>); })}
    {year === 2010 && <g transform={`translate(560 620) scale(${s})`}><text textAnchor="middle" y={22} fontFamily="NotoJP" fontWeight={900} fontSize={64} fill="#fff" stroke="#0f2238" strokeWidth={10} strokeLinejoin="round" paintOrder="stroke">ほぼ全て独立</text></g>}
  </svg>
);
const S = share as unknown as Record<string, Record<string, number>>;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const BG = '#0f2238';

// returns [index, blend 0..1 toward index+1]
const phase = (t: number): [number, number] => {
  for (let i = YEARS.length - 1; i >= 1; i--) {
    const [a, b] = TR[i];
    if (t >= b) return [i, 0];
    if (t >= a) return [i - 1, Easing.inOut(Easing.cubic)((t - a) / (b - a))];
  }
  return [0, 0];
};

export const AfricaMap: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const [i, k] = phase(t);
  const k2 = clamp((k - 0.78) / 0.22);
  const yearF = YEARS[i] + (i + 1 < YEARS.length ? (YEARS[i + 1] - YEARS[i]) * k : 0);
  const year = Math.round(yearF);
  const eu = S[YEARS[i]].eu + (i + 1 < YEARS.length ? (S[YEARS[i + 1]].eu - S[YEARS[i]].eu) * k2 : 0);
  const keys = Object.keys(COL);
  const present = (key: string) => { const a = S[YEARS[i]][key] ?? 0, b = i + 1 < YEARS.length ? S[YEARS[i + 1]][key] ?? 0 : a; return a + (b - a) * k2; };
  const title = clamp(1 - (t - 1.4) / 0.4);
  const end = clamp((t - 14.2) / 0.5);
  const pulse = k > 0 && k < 1 ? 1 + 0.04 * Math.sin(k * Math.PI) : 1;
  // ticks for each year change
  const tickFrames: number[] = [];
  for (let fr = 1; fr < DUR; fr++) { const a = phase((fr - 1) / FPS), b = phase(fr / FPS); const ya = Math.round(YEARS[a[0]] + (a[0] + 1 < YEARS.length ? (YEARS[a[0] + 1] - YEARS[a[0]]) * a[1] : 0)); const yb = Math.round(YEARS[b[0]] + (b[0] + 1 < YEARS.length ? (YEARS[b[0] + 1] - YEARS[b[0]]) * b[1] : 0)); if (yb !== ya) tickFrames.push(fr); }
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: 'NotoJP' }}>
      {/* map */}
      <div style={{ position: 'absolute', top: 330, left: 0, width: 1080, height: 1240 }}>
        <Img src={staticFile(`img/africa_${YEARS[i]}.png`)} style={{ position: 'absolute', width: 1080, height: 1240 }} />
        {i + 1 < YEARS.length && k2 > 0 && <Img src={staticFile(`img/africa_${YEARS[i + 1]}.png`)} style={{ position: 'absolute', width: 1080, height: 1240, opacity: k2 }} />}
        {(() => { const cur = k2 > 0.5 && i + 1 < YEARS.length ? YEARS[i + 1] : YEARS[i]; const since = k2 > 0.5 ? (k2 - 0.5) * 2 : i === 0 ? 1 : clamp((t - TR[i][1]) / 0.01 + 1); const sc = k2 > 0.5 ? 0.7 + 0.3 * Easing.out(Easing.back(2))(since) : 1; const o = k2 > 0 && k2 <= 0.5 ? 1 - k2 * 2 : 1; return <Labels year={cur} o={t < 1.4 ? 0 : o} s={sc} />; })()}
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${BG} 0%, transparent 10%, transparent 88%, ${BG} 100%)` }} />
      </div>
      {/* year */}
      <div style={{ position: 'absolute', top: 70, width: 1080, textAlign: 'center' }}>
        <div style={{ fontFamily: 'Inter', fontWeight: 900, fontSize: 210, lineHeight: 1, color: '#fff', letterSpacing: -4, transform: `scale(${pulse})`, fontVariantNumeric: 'tabular-nums' }}>{year}</div>
      </div>
      {/* title card */}
      {title > 0 && <div style={{ position: 'absolute', top: 820, width: 1080, textAlign: 'center', opacity: title }}>
        <span style={{ background: 'rgba(15,34,56,0.88)', padding: '18px 40px', borderRadius: 20, color: '#fff', fontWeight: 900, fontSize: 84 }}>アフリカの130年</span>
      </div>}
      {/* bottom: share + legend */}
      <div style={{ position: 'absolute', top: 1600, left: 60, width: 960 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', color: '#fff' }}>
          <span style={{ fontWeight: 700, fontSize: 40 }}>ヨーロッパの支配</span>
          <span style={{ fontFamily: 'Inter', fontWeight: 900, fontSize: 78, color: eu > 50 ? '#ff8aa0' : '#ffffff' }}>{Math.round(eu)}%</span>
        </div>
        <div style={{ height: 26, borderRadius: 13, background: '#d8d1c2', overflow: 'hidden', display: 'flex', marginTop: 10 }}>
          <div style={{ width: `${eu}%`, background: '#ff8aa0' }} />
        </div>
      </div>
      {/* ending */}
      {end > 0 && <div style={{ position: 'absolute', top: 1180, width: 1080, textAlign: 'center', opacity: end, transform: `scale(${0.9 + 0.1 * end})` }}>
        <span style={{ background: 'rgba(15,34,56,0.88)', padding: '18px 40px', borderRadius: 20, color: '#fff', fontWeight: 900, fontSize: 84 }}>次はどの地域？</span>
      </div>}
      <div style={{ position: 'absolute', bottom: 22, width: 1080, textAlign: 'center', color: '#5d7391', fontSize: 22, fontWeight: 700 }}>地図データ: historical-basemaps（A. Ourednik）を一部修正・国境は概略</div>
      <Audio src={staticFile('sfx/beat.wav')} volume={0.5} />
      {TR.slice(1).map(([a], n) => <Sequence key={'w' + n} from={Math.round(a * FPS)} durationInFrames={30}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.35} /></Sequence>)}
      {tickFrames.map((fr, n) => <Sequence key={'t' + n} from={fr} durationInFrames={6}><Audio src={staticFile(n % 2 ? 'sfx/tick.wav' : 'sfx/tick2.wav')} volume={0.22} /></Sequence>)}
      {TR.slice(1).map(([, b], n) => <Sequence key={'s' + n} from={Math.round(b * FPS)} durationInFrames={30}><Audio src={staticFile('sfx/stamp.wav')} volume={0.35} /></Sequence>)}
      <Sequence from={Math.round(13.6 * FPS)} durationInFrames={60}><Audio src={staticFile('sfx/glass.wav')} volume={0.4} /></Sequence>
    </AbsoluteFill>
  );
};
