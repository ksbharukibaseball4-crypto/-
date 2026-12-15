import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from 'remotion';
import infoRaw from '../public/japan.json';
import labRaw from '../public/labels.json';

export const FPS = 30;
export const DUR = 33 * FPS;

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
// the year never stops: piecewise-linear clock (slower around the war years)
const KT = [0, 5, 10, 16, 23, 28, 31.6];
const KY = [1868, 1900, 1930, 1940, 1946, 1975, 2026];
const yearAt = (t: number) => interpolate(t, KT, KY, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const timeOfYear = (y: number) => interpolate(y, KY, KT, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const idxAt = (y: number) => { let i = 0; for (let k = 0; k < INFO.length; k++) if (y >= INFO[k].year) i = k; return i; };
const PEAK = INFO.reduce((a, b) => (b.share > a.share ? b : a));
const PEAK_END = 1944.1;
const BG = '#0d1b2e';
const RED = '#ff5468';
const MAP_TOP = 530;
const MAX = 6;
// why the territory changed: [year, +1 gain / -1 loss / 0 neutral, text]
const EVENTS: [number, number, string, string][] = [
  [1868, 0, '明治維新、ここからスタート', 'Meiji Restoration: the start'],
  [1875, 1, '千島列島・小笠原諸島が日本領に', 'Gains the Kuril and Bonin Islands'],
  [1879, 1, '琉球を沖縄県に', 'Ryukyu becomes Okinawa Prefecture'],
  [1895.3, 1, '日清戦争に勝ち、台湾を得る', 'Wins war with China, takes Taiwan'],
  [1905.7, 1, '日露戦争に勝ち、南樺太などを得る', 'Wins war with Russia, takes S. Sakhalin'],
  [1910.6, 1, '韓国を併合', 'Annexes Korea'],
  [1919.5, 1, '第一次大戦後、南洋諸島を統治', 'After WWI, rules Pacific islands'],
  [1932.2, 1, '満州国をつくる', 'Creates Manchukuo'],
  [1937.6, 1, '日中戦争、中国の一部を占領', 'War with China, occupies part of it'],
  [1940.7, 1, 'フランス領インドシナに進駐', 'Moves into French Indochina'],
  [1941.95, 1, '太平洋戦争、東南アジアへ広がる', 'Pacific War: spreads into SE Asia'],
  [1944.1, -1, '米軍の反撃で島々を失う', 'US counterattack: islands lost'],
  [1945.65, -1, '敗戦、領土の多くを失う', 'Defeat: most territory lost'],
  [1946.1, -1, '沖縄・奄美などは米国の統治下に', 'Okinawa & others under US rule'],
  [1953.9, 1, '奄美群島が返還される', 'Amami Islands returned'],
  [1968.5, 1, '小笠原諸島が返還される', 'Bonin Islands returned'],
  [1972.4, 1, '沖縄が返還される', 'Okinawa returned'],
  [1990, 0, '北方領土はロシアの実効支配が続く', 'Russia still holds the S. Kurils'],
];
// on-map labels: [key, text, shown from, until, side]
const LABELS: [string, string, string, number, number, 'c' | 'r'][] = [
  ['taiwan', '台湾', 'Taiwan', 1895.3, 1945.65, 'c'],
  ['karafuto', '南樺太', 'S. Sakhalin', 1905.7, 1945.65, 'r'],
  ['korea', '朝鮮', 'Korea', 1910.6, 1945.65, 'c'],
  ['nanyo', '南洋諸島', 'Pacific Islands', 1919.5, 1944.7, 'c'],
  ['manchukuo', '満州国', 'Manchukuo', 1932.2, 1945.65, 'c'],
  ['china', '占領地', 'Occupied', 1937.6, 1945.65, 'c'],
  ['indochina', '占領地', 'Occupied', 1941.6, 1945.65, 'c'],
  ['seasia', '占領地', 'Occupied', 1942.2, 1945.65, 'c'],
  ['okinawa', '沖縄（米国統治）', 'Okinawa (US rule)', 1945.5, 1972.4, 'r'],
  ['hoppou', '北方領土', 'S. Kurils', 1945.65, 9999, 'r'],
];

type Lang = 'ja' | 'en';
const TX = {
  ja: { title: '日本の領土', land: '世界の陸地の', peak: '最大！', end: '最も広い時で、世界の陸地の約5%', ru: 'ロシアが実効支配', font: 'NotoJP', foot1: '赤＝日本の領土　しま模様＝占領地など　現在の国境で表示した概略図', foot2: '年は簡略化／地図データ: historical-basemaps（A. Ourednik）' },
  en: { title: 'JAPAN', land: "of the world's land", peak: 'PEAK!', end: "At its peak: about 5% of the world's land", ru: 'held by Russia, claimed by Japan', font: 'Inter', foot1: 'Red = Japanese territory · Stripes = occupied areas · Approx. map, modern borders', foot2: 'Dates simplified · Data: historical-basemaps (A. Ourednik)' },
};

export const Japan: React.FC<{ lang?: Lang }> = ({ lang = 'ja' }) => {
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
  const end = clamp((t - 30.0) / 0.5);
  // each reason stays at least 1.0 s
  const starts: number[] = []; EVENTS.forEach(([y], k) => starts.push(Math.max(timeOfYear(y), k ? starts[k - 1] + 1.0 : 0)));
  let ev = 0; for (let k = 0; k < EVENTS.length; k++) if (t >= starts[k]) ev = k;
  const evIn = clamp((t - starts[ev]) / 0.18);
  const sign = EVENTS[ev][1];
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: L.font, color: '#fff' }}>
      {/* title + year */}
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
      {/* map */}
      <div style={{ position: 'absolute', top: MAP_TOP, left: 0, width: 1080, height: 1040 }}>
        <Img src={staticFile('img/base.png')} style={{ position: 'absolute', width: 1080, height: 1040 }} />
        {i > 0 && fade < 1 && <Img src={staticFile(`img/${INFO[i - 1].file}`)} style={{ position: 'absolute', width: 1080, height: 1040, opacity: 1 - fade }} />}
        <Img src={staticFile(`img/${INFO[i].file}`)} style={{ position: 'absolute', width: 1080, height: 1040, opacity: fade }} />
        {LABELS.map(([key, ja, enTxt, a, b, side]) => {
          const txt = en ? enTxt : ja;
          if (yf < a || yf >= b) return null;
          const o = clamp((t - timeOfYear(a)) / 0.25);
          const [x, y] = LAB[key];
          const hp = key === 'hoppou';
          return <div key={key} style={{ position: 'absolute', top: y - 22, left: side === 'r' ? x + 22 : x - 200, width: side === 'r' ? undefined : 400, textAlign: side === 'r' ? 'left' : 'center', opacity: o, fontWeight: 900, fontSize: hp && end > 0 ? 34 : 30, whiteSpace: 'nowrap', color: '#fff', textShadow: '0 0 6px #0d1b2e, 0 0 6px #0d1b2e, 0 0 8px #0d1b2e' }}>
            {txt}{hp && yf >= 1990 && <div style={{ fontSize: 24, fontWeight: 700, color: '#c8d3e6' }}>{L.ru.split(', ').map((x) => <div key={x}>{x}</div>)}</div>}
          </div>;
        })}
      </div>
      {/* metric: share of the world's land (same as the British Empire video) */}
      <div style={{ position: 'absolute', top: 1555, left: 70, width: 940 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 900, fontSize: en ? 44 : 48, display: 'flex', alignItems: 'center', gap: 16 }}>
            {L.land}
            {isPeak && <span style={{ background: RED, borderRadius: 12, padding: '2px 18px', fontSize: 40, opacity: peakIn, transform: `scale(${0.8 + 0.2 * peakIn})` }}>{L.peak}</span>}
          </span>
          <span style={{ fontFamily: 'Inter', fontWeight: 900, fontSize: 150, lineHeight: 1, color: share > 1 ? RED : '#fff' }}>
            {share.toFixed(1)}<span style={{ fontSize: 80 }}>%</span>
          </span>
        </div>
        <div style={{ height: 26, borderRadius: 13, background: '#2a3753', marginTop: 14, overflow: 'hidden' }}>
          <div style={{ width: `${(share / MAX) * 100}%`, height: '100%', background: RED, borderRadius: 13 }} />
        </div>
      </div>
      {/* end */}
      {end > 0 && <div style={{ position: 'absolute', top: 1395, width: 1080, textAlign: 'center', opacity: end, transform: `scale(${0.9 + 0.1 * end})` }}>
        <span style={{ background: 'rgba(13,27,46,0.92)', border: '3px solid #fff', borderRadius: 18, padding: '12px 34px', fontWeight: 900, fontSize: en ? 44 : 50, whiteSpace: 'nowrap' }}>{L.end}</span>
      </div>}
      <div style={{ position: 'absolute', bottom: 40, width: 1080, textAlign: 'center', color: '#55688a', fontSize: 22, fontWeight: 700 }}>{L.foot1}<br />{L.foot2}</div>
      {/* sound effects only (no BGM) */}
      <Sequence from={0} durationInFrames={40}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.4} /></Sequence>
      {Array.from({ length: 31 }, (_, k) => 1870 + k * 5).map((y, k) => <Sequence key={'t' + y} from={Math.round(timeOfYear(y) * FPS)} durationInFrames={6}><Audio src={staticFile(k % 2 ? 'sfx/tick.wav' : 'sfx/tick2.wav')} volume={0.3} /></Sequence>)}
      {EVENTS.slice(1).map(([, s], k) => s === 0 ? null : <Sequence key={'e' + k} from={Math.round(starts[k + 1] * FPS)} durationInFrames={40}><Audio src={staticFile(s > 0 ? 'sfx/pop_hi.wav' : 'sfx/down.wav')} volume={s > 0 ? 0.5 : 0.45} /></Sequence>)}
      <Sequence from={Math.round(timeOfYear(PEAK.year) * FPS)} durationInFrames={60}><Audio src={staticFile('sfx/glass.wav')} volume={0.45} /></Sequence>
      <Sequence from={Math.round(30.0 * FPS)} durationInFrames={40}><Audio src={staticFile('sfx/stamp.wav')} volume={0.45} /></Sequence>
    </AbsoluteFill>
  );
};
