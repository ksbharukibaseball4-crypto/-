import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from 'remotion';
import infoRaw from '../public/usa.json';
import labRaw from '../public/labels.json';

export const FPS = 30;
export const DUR = 34 * FPS;

let started = false;
(function loadFonts() {
  if (started) return; started = true;
  const h = delayRender('fonts');
  const F: [string, string, string][] = [
    ['Inter', 'Inter-Black.otf', '900'], ['Inter', 'Inter-Bold.otf', '700'],
    ['NotoJP', 'noto-sans-jp-japanese-700-normal.woff2', '700'], ['NotoJP', 'noto-sans-jp-japanese-900-normal.woff2', '900'],
    ['NotoJP', 'noto-sans-jp-latin-700-normal.woff2', '700'], ['NotoJP', 'noto-sans-jp-latin-900-normal.woff2', '900'],
  ];
  Promise.all(F.map(([fam, file, w]) => new FontFace(fam, `url(${staticFile('fonts/' + file)})`, { weight: w }).load().then((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f))))
    .then(() => continueRender(h)).catch(() => continueRender(h));
})();

type Info = { year: number; file: string; share: number };
const INFO = infoRaw as Info[];
const LAB = labRaw as unknown as Record<string, [number, number]>;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// the year never stops: piecewise-linear clock (slower where a lot happens)
const KY = [1776, 1800, 1840, 1860, 1867, 1895, 1920, 1945, 1950, 2000, 2026];
const KT = [0, 3.5, 7, 13, 14.5, 17, 21, 22.5, 24.5, 31, 32.5];
const yearAt = (t: number) => interpolate(t, KT, KY, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const timeOfYear = (y: number) => interpolate(y, KY, KT, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const idxAt = (y: number) => { let i = 0; for (let k = 0; k < INFO.length; k++) if (y >= INFO[k].year) i = k; return i; };
const PEAK = INFO.reduce((a, b) => (b.share > a.share ? b : a));
const PEAK_END = 1946.5;
const BG = '#0d1b2e';
const RED = '#ff5468';
// map: images are 2160 px wide, laid out at 1080 css px; a camera zooms from the mainland out to the Pacific
const MW = 1080, MH = 642, VT = 540, VH = 800;
const CAM: [number, number, number, number][] = [ // [year, zoom, centre x, centre y]
  [1864, 2.55, 850, 200], [1867, 1.5, 720, 175], [1896, 1.5, 720, 175], [1898.6, 1.0, 540, 321],
];
const cam = (t: number) => {
  const ts = CAM.map((c) => timeOfYear(c[0]));
  const o = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const, easing: Easing.inOut(Easing.cubic) };
  // interpolate in log-zoom so the motion feels even
  const lz = interpolate(t, ts, CAM.map((c) => Math.log(c[1])), o);
  return { z: Math.exp(lz), cx: interpolate(t, ts, CAM.map((c) => c[2]), o), cy: interpolate(t, ts, CAM.map((c) => c[3]), o) };
};
type Lang = 'ja' | 'en';
const TX = {
  ja: { title: 'アメリカの領土', land: '世界の陸地の', peak: '最大！', end: '今も、世界の陸地の約6%', font: 'NotoJP', foot1: '赤＝アメリカの領土　しま模様＝統治のみ　現在の国境で表示した概略図', foot2: '年は簡略化／地図データ: historical-basemaps（A. Ourednik）' },
  en: { title: 'UNITED STATES', land: "of the world's land", peak: 'PEAK!', end: "Today: about 6% of the world's land", font: 'Inter', foot1: 'Red = US territory · Stripes = administered only · Approx. map, modern borders', foot2: 'Dates simplified · Data: historical-basemaps (A. Ourednik)' },
};
// why the territory changed: [year, +1 gain / -1 loss / 0 neutral, ja, en]
const EVENTS: [number, number, string, string][] = [
  [1776, 0, '独立宣言、東海岸の13州から', 'Independence: 13 states on the coast'],
  [1783, 1, '独立が認められ、ミシシッピ川まで', 'Britain gives up land to the Mississippi'],
  [1803, 1, 'フランスからルイジアナを買う', 'Buys Louisiana from France'],
  [1819, 1, 'スペインからフロリダを得る', 'Gets Florida from Spain'],
  [1845, 1, 'テキサスを併合', 'Annexes Texas'],
  [1846, 1, 'オレゴンをイギリスと分ける', 'Splits Oregon with Britain'],
  [1848, 1, 'メキシコとの戦争で西部を得る', 'Wins the West in war with Mexico'],
  [1853, 1, 'メキシコから南の土地を買う', 'Buys a strip from Mexico'],
  [1867, 1, 'ロシアからアラスカを買う', 'Buys Alaska from Russia'],
  [1898.6, 1, 'ハワイを併合、スペインとの戦争に勝つ', 'Annexes Hawaii, beats Spain'],
  [1898.95, 1, 'フィリピン・グアムなどを得る', 'Gets the Philippines and Guam'],
  [1903.9, 1, 'パナマ運河地帯を得る', 'Gets the Panama Canal Zone'],
  [1917.25, 1, 'デンマークからヴァージン諸島を買う', 'Buys the Virgin Islands'],
  [1945.5, 1, '沖縄を統治', 'Takes control of Okinawa'],
  [1946.5, -1, 'フィリピンが独立', 'The Philippines go independent'],
  [1947.5, 1, '太平洋の島々を信託統治', 'Runs Pacific islands for the UN'],
  [1959, 0, 'アラスカとハワイが州になる', 'Alaska and Hawaii become states'],
  [1972.4, -1, '沖縄を日本に返す', 'Returns Okinawa to Japan'],
  [1979.75, -1, 'パナマ運河地帯を返す', 'Returns the Canal Zone'],
  [1986.8, -1, 'ミクロネシアなどが独立', 'Micronesia and others independent'],
  [1994.75, -1, 'パラオが独立', 'Palau goes independent'],
];
// on-map labels: [key, ja, en, from year, until year, side, max seconds shown or 0 = whole period]
const LABELS: [string, string, string, number, number, 'c' | 'r' | 'l' | 'b' | 'u', number][] = [
  ['col13', '13州', '13 states', 1776, 1783, 'c', 0],
  ['orig', 'ミシシッピ川まで', 'To the Mississippi', 1783, 9999, 'c', 2.2],
  ['louis', 'ルイジアナ', 'Louisiana', 1803, 9999, 'c', 2.2],
  ['flor', 'フロリダ', 'Florida', 1819, 9999, 'c', 2.2],
  ['texas', 'テキサス', 'Texas', 1845, 9999, 'c', 1.4],
  ['oreg', 'オレゴン', 'Oregon', 1846, 9999, 'c', 1.4],
  ['mexc', 'カリフォルニアなど', 'California etc.', 1848, 9999, 'c', 1.6],
  ['gads', 'アリゾナ南部', 'S. Arizona', 1853, 9999, 'c', 1.6],
  ['alaska', 'アラスカ', 'Alaska', 1867, 9999, 'c', 0],
  ['hawaii', 'ハワイ', 'Hawaii', 1898.6, 9999, 'b', 0],
  ['phil', 'フィリピン', 'Philippines', 1898.95, 1946.5, 'u', 0],
  ['guam', 'グアム', 'Guam', 1898.95, 9999, 'b', 0],
  ['pr', 'プエルトリコ', 'Puerto Rico', 1898.6, 9999, 'l', 0],
  ['canal', 'パナマ運河地帯', 'Canal Zone', 1903.9, 1979.75, 'l', 0],
  ['okinawa', '沖縄（統治）', 'Okinawa (US-run)', 1945.5, 1972.4, 'r', 0],
  ['trust', '信託統治の島々', 'UN trust islands', 1947.5, 1986.8, 'b', 0],
];

export const USA: React.FC<{ lang?: Lang }> = ({ lang = 'ja' }) => {
  const L = TX[lang]; const en = lang === 'en';
  const f = useCurrentFrame(); const t = f / FPS;
  const yf = yearAt(t); const year = Math.floor(yf);
  const i = idxAt(yf);
  const tSwitch = timeOfYear(INFO[i].year);
  const fade = i === 0 ? 1 : clamp((t - tSwitch) / 0.15);
  const prev = i > 0 ? INFO[i - 1].share : INFO[0].share;
  const share = prev + (INFO[i].share - prev) * clamp((t - tSwitch) / 0.3);
  const isPeak = yf >= PEAK.year && yf < PEAK_END;
  const peakIn = clamp((t - timeOfYear(PEAK.year)) / 0.2);
  const end = clamp((t - 31.3) / 0.5);
  const starts: number[] = []; EVENTS.forEach(([y], k) => starts.push(Math.max(timeOfYear(y), k ? starts[k - 1] + 1.0 : 0)));
  let ev = 0; for (let k = 0; k < EVENTS.length; k++) if (t >= starts[k]) ev = k;
  const evIn = clamp((t - starts[ev]) / 0.18);
  const sign = EVENTS[ev][1];
  const { z, cx, cy } = cam(t);
  const sx = (x: number) => MW / 2 + (x - cx) * z;
  const sy = (y: number) => VH / 2 + (y - cy) * z;
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: L.font, color: '#fff' }}>
      {/* map with camera */}
      <div style={{ position: 'absolute', top: VT, left: 0, width: MW, height: VH, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: MW, height: MH, transformOrigin: '0 0', transform: `translate(${MW / 2 - cx * z}px, ${VH / 2 - cy * z}px) scale(${z})` }}>
          <Img src={staticFile('img/base.png')} style={{ position: 'absolute', width: MW, height: MH }} />
          {i > 0 && fade < 1 && <Img src={staticFile(`img/${INFO[i - 1].file}`)} style={{ position: 'absolute', width: MW, height: MH }} />}
          <Img src={staticFile(`img/${INFO[i].file}`)} style={{ position: 'absolute', width: MW, height: MH, opacity: fade }} />
        </div>
        {LABELS.map(([key, ja, enTxt, a, b, side, maxS]) => {
          if (yf < a || yf >= b) return null;
          const ta = timeOfYear(a);
          if (maxS > 0 && t > ta + maxS) return null;
          const o = clamp((t - ta) / 0.25) * (maxS > 0 ? clamp((ta + maxS - t) / 0.3) : 1);
          const [x, y] = LAB[key]; const X = sx(x), Y = sy(y);
          const pos: React.CSSProperties = side === 'r' ? { left: X + 18, top: Y - 22 } : side === 'l' ? { right: MW - X + 18, top: Y - 22 } : side === 'u' ? { left: Math.max(12, X - 30), top: Y - 85 }
            : { left: X - 200, width: 400, textAlign: 'center', top: side === 'b' ? Y + 14 : Y - 22 };
          return <div key={key} style={{ position: 'absolute', ...pos, opacity: o, fontWeight: 900, fontSize: 32, whiteSpace: 'nowrap', textShadow: '0 0 6px #0d1b2e, 0 0 6px #0d1b2e, 0 0 8px #0d1b2e' }}>{en ? enTxt : ja}</div>;
        })}
      </div>
      {/* title + year (drawn above the map so the zoomed map never covers them) */}
      <div style={{ position: 'absolute', top: 0, width: 1080, height: VT, background: BG }} />
      <div style={{ position: 'absolute', top: 110, width: 1080, textAlign: 'center' }}>
        <div style={{ fontWeight: 900, fontSize: en ? 56 : 62, letterSpacing: en ? 8 : 4 }}>{L.title}</div>
        <div style={{ fontFamily: 'Inter', fontWeight: 900, fontSize: 230, lineHeight: 1.05, letterSpacing: -6, fontVariantNumeric: 'tabular-nums' }}>{year}</div>
      </div>
      {/* why */}
      <div style={{ position: 'absolute', top: 455, width: 1080, display: 'flex', justifyContent: 'center' }}>
        <div key={ev} style={{ display: 'flex', alignItems: 'center', gap: 14, background: sign > 0 ? RED : '#3d4b69', borderRadius: 16, padding: '10px 28px', fontWeight: 900, fontSize: en ? 40 : 44, whiteSpace: 'nowrap', opacity: evIn, transform: `translateY(${(1 - evIn) * 16}px)` }}>
          {sign !== 0 && <span style={{ fontSize: 36 }}>{sign > 0 ? '▲' : '▼'}</span>}{en ? EVENTS[ev][3] : EVENTS[ev][2]}
        </div>
      </div>
      {/* metric: share of the world's land */}
      <div style={{ position: 'absolute', top: 1410, left: 70, width: 940 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 900, fontSize: en ? 44 : 48, display: 'flex', alignItems: 'center', gap: 16 }}>
            {L.land}
            {isPeak && <span style={{ background: RED, borderRadius: 12, padding: '2px 18px', fontSize: 40, opacity: peakIn, transform: `scale(${0.8 + 0.2 * peakIn})` }}>{L.peak}</span>}
          </span>
          <span style={{ fontFamily: 'Inter', fontWeight: 900, fontSize: 150, lineHeight: 1, color: share > 3 ? RED : '#fff' }}>
            {share.toFixed(1)}<span style={{ fontSize: 80 }}>%</span>
          </span>
        </div>
        <div style={{ height: 26, borderRadius: 13, background: '#2a3753', marginTop: 14, overflow: 'hidden' }}>
          <div style={{ width: `${(share / 8) * 100}%`, height: '100%', background: RED, borderRadius: 13 }} />
        </div>
      </div>
      {/* end */}
      {end > 0 && <div style={{ position: 'absolute', top: 1665, width: 1080, textAlign: 'center', opacity: end, transform: `scale(${0.9 + 0.1 * end})` }}>
        <span style={{ background: 'rgba(13,27,46,0.92)', border: '3px solid #fff', borderRadius: 18, padding: '12px 34px', fontWeight: 900, fontSize: en ? 44 : 50, whiteSpace: 'nowrap' }}>{L.end}</span>
      </div>}
      <div style={{ position: 'absolute', bottom: 40, width: 1080, textAlign: 'center', color: '#55688a', fontSize: 22, fontWeight: 700 }}>{L.foot1}<br />{L.foot2}</div>
      {/* sound effects only (no BGM) */}
      <Sequence from={0} durationInFrames={40}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.4} /></Sequence>
      {Array.from({ length: 50 }, (_, k) => 1780 + k * 5).map((y, k) => <Sequence key={'t' + y} from={Math.round(timeOfYear(y) * FPS)} durationInFrames={6}><Audio src={staticFile(k % 2 ? 'sfx/tick.wav' : 'sfx/tick2.wav')} volume={0.3} /></Sequence>)}
      {EVENTS.slice(1).map(([, s], k) => s === 0 ? null : <Sequence key={'e' + k} from={Math.round(starts[k + 1] * FPS)} durationInFrames={40}><Audio src={staticFile(s > 0 ? 'sfx/pop_hi.wav' : 'sfx/down.wav')} volume={s > 0 ? 0.5 : 0.45} /></Sequence>)}
      <Sequence from={Math.round(timeOfYear(1864) * FPS)} durationInFrames={60}><Audio src={staticFile('sfx/swell.wav')} volume={0.35} /></Sequence>
      <Sequence from={Math.round(timeOfYear(PEAK.year) * FPS)} durationInFrames={60}><Audio src={staticFile('sfx/glass.wav')} volume={0.45} /></Sequence>
      <Sequence from={Math.round(31.3 * FPS)} durationInFrames={40}><Audio src={staticFile('sfx/stamp.wav')} volume={0.45} /></Sequence>
    </AbsoluteFill>
  );
};
