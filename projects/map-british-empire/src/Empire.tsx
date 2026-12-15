import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from 'remotion';
import infoRaw from '../public/empire.json';

export const FPS = 30;
export const DUR = 32 * FPS;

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

type Info = { year: number; share: number };
const INFO = infoRaw as Info[];
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// the year never stops: piecewise-linear clock
const KT = [0, 6, 17, 27, 31.6];
const KY = [1600, 1750, 1900, 1970, 2026];
const yearAt = (t: number) => interpolate(t, KT, KY, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const timeOfYear = (y: number) => interpolate(y, KY, KT, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const idxAt = (y: number) => { let i = 0; for (let k = 0; k < INFO.length; k++) if (y >= INFO[k].year) i = k; return i; };
const PEAK = INFO.reduce((a, b) => (b.share > a.share ? b : a));
const BG = '#0d1b2e';
type Lang = 'ja' | 'en';
const TX = {
  ja: { title: '大英帝国', land: '世界の陸地の', hook: '最大から消滅まで', peak: '最大！ 世界の約4分の1', end: '今も残るのは、小さな島だけ', names: ['ジブラルタル', 'バミューダ', 'セントヘレナ', 'フォークランド'], foot: '現在の国境で表示した概略図・年は簡略化／地図データ: historical-basemaps（A. Ourednik）', font: 'NotoJP' },
  en: { title: 'BRITISH EMPIRE', land: "of the world's land", hook: 'From peak to fall', peak: 'PEAK! About 1/4 of the world', end: "All that's left: small islands", names: ['Gibraltar', 'Bermuda', 'St Helena', 'Falklands'], foot: 'Approx. map, modern borders · Data: historical-basemaps (A. Ourednik)', font: 'Inter' },
};
// why the territory changed: [year shown from, +1 gain / -1 loss, text]
const EVENTS: [number, number, string, string][] = [
  [1600, 1, 'イングランドとアイルランドから始まる', 'Starts with England and Ireland'],
  [1650, 1, '北米の東海岸に植民地をつくる', 'Colonies on the American east coast'],
  [1763, 1, 'カナダを獲得、インド支配も始まる', 'Wins Canada, starts ruling India'],
  [1783, -1, 'アメリカが独立', 'The USA wins independence'],
  [1788, 1, 'オーストラリアへの入植が始まる', 'Settlers arrive in Australia'],
  [1806, 1, '南アフリカのケープを占領', 'Takes the Cape in South Africa'],
  [1840, 1, 'ニュージーランドを植民地に', 'New Zealand becomes a colony'],
  [1882, 1, 'エジプトを占領、アフリカ分割へ', 'Occupies Egypt, grabs Africa'],
  [1914, 1, '第一次世界大戦 → 敗戦国の領土を獲得', "WWI: takes the losers' colonies"],
  [1922, -1, 'アイルランドとエジプトが独立', 'Ireland and Egypt break away'],
  [1931, -1, 'カナダ・オーストラリアなどが独立', 'Canada, Australia & co. go independent'],
  [1947, -1, 'インドとパキスタンが独立', 'India and Pakistan independent'],
  [1957, -1, 'アフリカの国々が次々に独立', 'African nations free, one by one'],
  [1997, -1, '香港を中国に返還', 'Hong Kong returned to China'],
];

export const Empire: React.FC<{ lang?: Lang }> = ({ lang = 'ja' }) => {
  const L = TX[lang]; const en = lang === 'en';
  const f = useCurrentFrame(); const t = f / FPS;
  const yf = yearAt(t); const year = Math.floor(yf);
  const i = idxAt(yf);
  const tSwitch = timeOfYear(INFO[i].year);
  const fade = i === 0 ? 1 : clamp((t - tSwitch) / 0.15);
  // displayed share eases toward the current value
  const prev = i > 0 ? INFO[i - 1].share : INFO[0].share;
  const share = prev + (INFO[i].share - prev) * clamp((t - tSwitch) / 0.3);
  const peakT = timeOfYear(PEAK.year);
  const peakEnd = Math.min(peakT + 2.2, timeOfYear(1931) - 0.3);
  const peak = clamp((t - peakT) / 0.2) * clamp(1 - (t - peakEnd) / 0.3);
  const hook = clamp(1 - (t - 2.6) / 0.4);
  const end = clamp((t - 29.9) / 0.5);
  // each reason stays at least 1.0 s
  const starts: number[] = []; EVENTS.forEach(([y], k) => starts.push(Math.max(timeOfYear(y), k ? starts[k - 1] + 1.0 : 0)));
  let ev = 0; for (let k = 0; k < EVENTS.length; k++) if (t >= starts[k]) ev = k;
  const evT = starts[ev];
  const evIn = clamp((t - evT) / 0.18);
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: L.font, color: '#fff' }}>
      {/* title + year */}
      <div style={{ position: 'absolute', top: 150, width: 1080, textAlign: 'center' }}>
        <div style={{ fontWeight: 900, fontSize: en ? 56 : 64, letterSpacing: en ? 8 : 4 }}>{L.title}</div>
        <div style={{ fontFamily: 'Inter', fontWeight: 900, fontSize: 250, lineHeight: 1.05, letterSpacing: -6, fontVariantNumeric: 'tabular-nums' }}>{year}</div>
      </div>
      {/* why */}
      <div style={{ position: 'absolute', top: 520, width: 1080, display: 'flex', justifyContent: 'center' }}>
        <div key={ev} style={{ display: 'flex', alignItems: 'center', gap: 14, background: EVENTS[ev][1] > 0 ? '#ff5468' : '#3d4b69', borderRadius: 16, padding: '10px 28px', fontWeight: 900, fontSize: en ? 40 : 44, opacity: evIn, transform: `translateY(${(1 - evIn) * 16}px)` }}>
          <span style={{ fontSize: 36 }}>{EVENTS[ev][1] > 0 ? '▲' : '▼'}</span>{en ? EVENTS[ev][3] : EVENTS[ev][2]}
        </div>
      </div>
      {/* map */}
      <div style={{ position: 'absolute', top: 660, left: 0, width: 1080, height: 510, transform: 'scale(1.11)', transformOrigin: '575px 255px' }}>
        <Img src={staticFile('img/base.png')} style={{ position: 'absolute', width: 1080, height: 510 }} />
        {i > 0 && fade < 1 && <Img src={staticFile(`img/emp_${INFO[i - 1].year}.png`)} style={{ position: 'absolute', width: 1080, height: 510, opacity: 1 - fade }} />}
        <Img src={staticFile(`img/emp_${INFO[i].year}.png`)} style={{ position: 'absolute', width: 1080, height: 510, opacity: fade }} />
      </div>
      {/* share */}
      <div style={{ position: 'absolute', top: 1250, left: 80, width: 920 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 900, fontSize: en ? 46 : 52 }}>{L.land}</span>
          <span style={{ fontFamily: 'Inter', fontWeight: 900, fontSize: 170, lineHeight: 1, color: share > 15 ? '#ff5468' : '#fff' }}>{share.toFixed(share < 1 ? 1 : 0)}<span style={{ fontSize: 90 }}>%</span></span>
        </div>
        <div style={{ height: 30, borderRadius: 15, background: '#2a3753', marginTop: 18, overflow: 'hidden' }}>
          <div style={{ width: `${(share / 30) * 100}%`, height: '100%', background: '#ff5468', borderRadius: 15 }} />
        </div>
        <div style={{ position: 'relative', height: 0 }}>
          <div style={{ position: 'absolute', left: `${(25 / 30) * 100}%`, top: 8, transform: 'translateX(-50%)', fontWeight: 700, fontSize: 30, color: '#8aa0c4' }}>▲ 1/4</div>
        </div>
      </div>
      {/* peak badge */}
      {peak > 0 && <div style={{ position: 'absolute', top: 1580, width: 1080, textAlign: 'center', opacity: peak, transform: `scale(${0.8 + 0.2 * peak})` }}>
        <span style={{ background: '#ff5468', borderRadius: 18, padding: '12px 34px', fontWeight: 900, fontSize: 56 }}>{L.peak}</span>
      </div>}
      {/* hook */}
      {hook > 0 && <div style={{ position: 'absolute', top: 1580, width: 1080, textAlign: 'center', opacity: hook }}>
        <span style={{ background: 'rgba(13,27,46,0.9)', border: '3px solid #fff', borderRadius: 18, padding: '12px 34px', fontWeight: 900, fontSize: 56 }}>{L.hook}</span>
      </div>}
      {/* names of the remaining tiny territories */}
      {end > 0 && [[495, 130, L.names[0], 'right'], [319, 145, L.names[1], 'left'], [490, 347, L.names[2], 'right'], [359, 484, L.names[3], 'right']].map(([x, y, nm, side]) => {
        const sx = 575 + ((x as number) - 575) * 1.11, sy = 660 + 255 + ((y as number) - 255) * 1.11;
        return <div key={nm as string} style={{ position: 'absolute', top: sy - 22, left: side === 'right' ? sx + 18 : undefined, right: side === 'left' ? 1080 - sx + 18 : undefined, opacity: end, fontWeight: 900, fontSize: 30, color: '#fff', textShadow: '0 0 6px #0d1b2e, 0 0 6px #0d1b2e, 0 0 6px #0d1b2e' }}>{nm}</div>;
      })}
      {/* end */}
      {end > 0 && <div style={{ position: 'absolute', top: 1580, width: 1080, textAlign: 'center', opacity: end }}>
        <span style={{ background: 'rgba(13,27,46,0.9)', border: '3px solid #fff', borderRadius: 18, padding: '12px 34px', fontWeight: 900, fontSize: 52 }}>{L.end}</span>
      </div>}
      <div style={{ position: 'absolute', bottom: 40, width: 1080, textAlign: 'center', color: '#55688a', fontSize: 22, fontWeight: 700 }}>{L.foot}</div>
      <Audio src={staticFile('sfx/beat.wav')} volume={(fr) => 0.5 * clamp((DUR - fr) / 45)} />
      {Array.from({ length: 43 }, (_, k) => 1610 + k * 10).map((y, k) => <Sequence key={'t' + y} from={Math.round(timeOfYear(y) * FPS)} durationInFrames={6}><Audio src={staticFile(k % 2 ? 'sfx/tick.wav' : 'sfx/tick2.wav')} volume={0.25} /></Sequence>)}
      {INFO.slice(1).map((it, k) => { const d = it.share - INFO[k].share; if (Math.abs(d) < 0.6) return null; return <Sequence key={'c' + it.year} from={Math.round(timeOfYear(it.year) * FPS)} durationInFrames={40}><Audio src={staticFile(d > 0 ? 'sfx/pop_hi.wav' : 'sfx/down.wav')} volume={d > 0 ? 0.5 : 0.4} /></Sequence>; })}
      <Sequence from={Math.round(peakT * FPS)} durationInFrames={60}><Audio src={staticFile('sfx/glass.wav')} volume={0.45} /></Sequence>
      <Sequence from={Math.round(29.9 * FPS)} durationInFrames={40}><Audio src={staticFile('sfx/stamp.wav')} volume={0.45} /></Sequence>
    </AbsoluteFill>
  );
};
