import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/900.css';
import '@fontsource/shippori-mincho-b1/800.css';
import infoRaw from '../public/china.json';
import labRaw from '../public/labels.json';

export const FPS = 30;
export const DUR = 51 * FPS;
const JP = '"Shippori Mincho B1"', NUM = 'Cinzel';
const INK = '#2b1d12', RED = '#9e2418', PAPER = '#efe0bc', SEA = '#5b4630';
const MX = 40, MY = 600, MW = 1000, MH = 820;

type Info = { year: number; file: string; share: number };
const INFO = infoRaw as Info[];
const LAB = labRaw as unknown as Record<string, [number, number]>;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// the year never stops: piecewise-linear clock (slower where a lot happens)
const KY = [-221, -200, -50, 300, 650, 1000, 1400, 1600, 1644, 1700, 1770, 1850, 1870, 1900, 1915, 1930, 1952, 2000, 2026];
const KT = [0, 2.2, 5.0, 8.0, 11.5, 15, 18.2, 19.2, 19.5, 22, 24.5, 26, 28.5, 30.5, 33, 34.5, 41.5, 46.5, 48];
const yearAt = (t: number) => interpolate(t, KT, KY, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const timeOfYear = (y: number) => interpolate(y, KY, KT, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const idxAt = (y: number) => { let i = 0; for (let k = 0; k < INFO.length; k++) if (y >= INFO[k].year) i = k; return i; };
const PEAK = INFO.reduce((a, b) => (b.share > a.share ? b : a));
const PEAK_END = 1860.9;
const END_T = 48.3;

type Lang = 'ja' | 'en';
const TX = {
  ja: { title: '中国の領土', bc: '紀元前', land: '世界の陸地の', peak: '最大', end: '最も広い時で、世界の陸地の約8%', font: JP,
    foot1: '赤＝中国の王朝・国家が支配した地域　しま模様＝日本が支配', foot2: '現在の国境で表示した概略図・年は簡略化／地図データ: historical-basemaps（A. Ourednik）' },
  en: { title: 'CHINA', bc: 'BC', land: "of the world's land", peak: 'PEAK', end: "At its peak: about 8% of the world's land", font: NUM,
    foot1: 'Red = ruled by Chinese dynasties/states · Stripes = held by Japan', foot2: 'Approx. map, modern borders, dates simplified · Data: historical-basemaps (A. Ourednik)' },
};
// why the territory changed: [year, +1 gain / -1 loss / 0 neutral, ja, en]
const EVENTS: [number, number, string, string][] = [
  [-221, 0, '秦の始皇帝が中国を統一', 'Qin unifies China'],
  [-214, 1, '南の広東まで広げる', 'Pushes south to Canton'],
  [-202, 0, '漢が天下を取る', 'The Han take over'],
  [-111, 1, '武帝が南・西・朝鮮へ広げる', 'Emperor Wu expands everywhere'],
  [-60, 1, '西域（今の新疆）を支配', 'Rules the Western Regions'],
  [220, -1, '漢が滅び、三国時代へ', 'Han falls: Three Kingdoms'],
  [280, 0, '晋が再び統一', 'Jin reunites China'],
  [316, 0, '北は遊牧民の国々、南は東晋に', 'Nomad kingdoms in the north'],
  [589, 0, '隋が再び統一', 'Sui reunites China'],
  [660, 1, '唐が中央アジアまで広げる', 'Tang reaches Central Asia'],
  [755, -1, '安史の乱、周りの土地を失う', 'An Lushan Rebellion: borders fall'],
  [907, 0, '唐が滅び、五代十国へ', 'Tang falls: Five Dynasties'],
  [960, -1, '宋が統一（北に遼・西夏）', 'Song unites (Liao, Xia to north)'],
  [1127, -1, '金に北を奪われ、南宋へ', 'Jin takes the north: Southern Song'],
  [1279, 1, 'モンゴルの元が中国を統一', 'Mongol Yuan conquers all China'],
  [1368, -1, '明が成立、モンゴルは北へ', 'Ming founded, Mongols driven north'],
  [1644, 1, '清が北京に入る', 'The Qing take Beijing'],
  [1683.6, 1, '台湾を支配下に', 'Takes Taiwan'],
  [1691.4, 1, 'モンゴルが清に従う', 'Mongolia submits to the Qing'],
  [1720.7, 1, 'チベットに勢力を広げる', 'Extends its rule to Tibet'],
  [1759.6, 1, '新疆を征服、最大に', 'Conquers Xinjiang: largest ever'],
  [1842.6, -1, 'アヘン戦争で香港を失う', 'Opium War: loses Hong Kong'],
  [1860.9, -1, 'ロシアに外満州を奪われる', 'Russia takes Outer Manchuria'],
  [1864.8, -1, 'ロシアに西の土地を奪われる', 'Russia takes land in the west'],
  [1895.3, -1, '日清戦争に負け、台湾を失う', 'Loses Taiwan to Japan'],
  [1911.9, -1, '辛亥革命、モンゴルが離れる', 'Revolution: Mongolia breaks away'],
  [1913.1, -1, 'チベットも離れる', 'Tibet breaks away too'],
  [1932.2, -1, '日本が満州国をつくる', 'Japan sets up Manchukuo'],
  [1937.6, -1, '日中戦争、日本が東部を占領', 'Japan invades eastern China'],
  [1945.65, 1, '日本が敗れ、満州と台湾が戻る', 'Japan defeated: lands return'],
  [1949.95, 0, '中華人民共和国、台湾は中華民国に', 'PRC founded; Taiwan stays ROC'],
  [1950.8, 1, 'チベットを支配下に', 'Takes control of Tibet'],
  [1997.5, 1, '香港が返還される', 'Hong Kong returned'],
  [1999.95, 1, 'マカオが返還される', 'Macau returned'],
];
// on-map labels: [anchor, ja, en, from, until, seconds shown (0 = whole period), style]
type Sty = 'main' | 'lost' | 'gain';
const LABELS: [string, string, string, number, number, number, Sty][] = [
  ['core', '秦', 'QIN', -221, -202, 0, 'main'],
  ['core', '漢', 'HAN', -202, 220, 0, 'main'],
  ['core', '三国', 'THREE\nKINGDOMS', 220, 280, 0, 'main'],
  ['core', '晋', 'JIN', 280, 316, 0, 'main'],
  ['core', '五胡十六国', 'SIXTEEN\nKINGDOMS', 316, 439, 0, 'main'],
  ['core', '南北朝', 'NORTH-SOUTH\nDYNASTIES', 439, 589, 0, 'main'],
  ['core', '隋', 'SUI', 589, 618, 0, 'main'],
  ['core', '唐', 'TANG', 618, 907, 0, 'main'],
  ['core', '五代十国', 'FIVE\nDYNASTIES', 907, 960, 0, 'main'],
  ['core', '宋', 'SONG', 960, 1127, 0, 'main'],
  ['ss', '南宋', 'S. SONG', 1127, 1279, 0, 'main'],
  ['main', '元', 'YUAN', 1279, 1368, 0, 'main'],
  ['core', '明', 'MING', 1368, 1644, 0, 'main'],
  ['main', '清', 'QING', 1644, 1911.9, 0, 'main'],
  ['xj', '西域', 'Western Regions', -60, 220, 2.4, 'gain'],
  ['liao', '遼', 'Liao', 960, 1127, 0, 'lost'],
  ['jin', '金', 'Jin', 1127, 1279, 0, 'lost'],
  ['xixia', '西夏', 'W. Xia', 960, 1227, 0, 'lost'],
  ['mongolia', 'モンゴル', 'Mongols', 1368, 1644, 0, 'lost'],
  ['main', '中華民国', 'REPUBLIC\nOF CHINA', 1911.9, 1949.95, 0, 'main'],
  ['main', '中華人民共和国', "PEOPLE'S REPUBLIC\nOF CHINA", 1949.95, 9999, 0, 'main'],
  ['taiwan', '台湾', 'Taiwan', 1683.6, 1895.3, 2.4, 'gain'],
  ['mongolia', 'モンゴル', 'Mongolia', 1691.4, 1911.9, 2.4, 'gain'],
  ['tibet', 'チベット', 'Tibet', 1720.7, 1913.1, 2.4, 'gain'],
  ['xj', '新疆', 'Xinjiang', 1759.6, 9999, 2.4, 'gain'],
  ['hk', '香港（イギリスへ）', 'Hong Kong (to Britain)', 1842.6, 1997.5, 2.4, 'lost'],
  ['outerm', 'ロシアへ', 'to Russia', 1860.9, 9999, 2.4, 'lost'],
  ['west', 'ロシアへ', 'to Russia', 1864.8, 9999, 2.4, 'lost'],
  ['taiwan', '台湾（日本）', 'Taiwan (Japan)', 1895.3, 1945.65, 0, 'lost'],
  ['mongolia', 'モンゴル', 'Mongolia', 1911.9, 9999, 0, 'lost'],
  ['tibet', 'チベット', 'Tibet', 1913.1, 1950.8, 0, 'lost'],
  ['manchu', '満州国（日本）', 'Manchukuo (Japan)', 1932.2, 1945.65, 0, 'lost'],
  ['occ', '日本が占領', 'Japanese-occupied', 1937.6, 1945.65, 0, 'lost'],
  ['taiwan', '台湾（中華民国）', 'Taiwan (ROC)', 1949.95, 9999, 0, 'lost'],
  ['hk', '香港', 'Hong Kong', 1997.5, 9999, 2.0, 'gain'],
  ['macau', 'マカオ', 'Macau', 1999.95, 9999, 0, 'gain'],
];
// fixed names on the chart
const FIXED: [string, string, string, number, string][] = [
  ['ru', 'ロ シ ア', 'R U S S I A', 30, INK], ['jp', '日本', 'Japan', 26, INK], ['kr', '朝鮮半島', 'Korea', 22, INK],
  ['in', 'イ ン ド', 'I N D I A', 28, INK], ['ecs', '東シナ海', 'East China Sea', 22, SEA], ['scs', '南シナ海', 'South China Sea', 22, SEA],
];

let started = false;
(function loadFonts() {
  if (started) return; started = true;
  const h = delayRender('fonts');
  const jpText = [TX.ja.title, TX.ja.land, TX.ja.peak, TX.ja.end, TX.ja.foot1, TX.ja.foot2, ...EVENTS.map((e) => e[2]), ...LABELS.map((l) => l[1]), ...FIXED.map((f) => f[1]), '▲▼'].join('');
  Promise.all([document.fonts.load(`800 40px ${JP}`, jpText), document.fonts.load(`900 40px ${NUM}`, '0123456789%'), document.fonts.load(`700 40px ${NUM}`, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789%:;()\'.,-·')])
    .then(() => continueRender(h)).catch(() => continueRender(h));
})();

const Ribbon: React.FC<{ font: string; children: React.ReactNode }> = ({ font, children }) => (
  <div style={{ position: 'relative', display: 'inline-block' }}>
    {[-1, 1].map((s) => <div key={s} style={{ position: 'absolute', top: 18, [s < 0 ? 'left' : 'right']: -46, width: 70, height: 62, background: '#6e1810',
      clipPath: s < 0 ? 'polygon(0 0,100% 0,100% 100%,0 100%,22% 50%)' : 'polygon(0 0,100% 0,78% 50%,100% 100%,0 100%)' }} />)}
    <div style={{ position: 'relative', background: RED, color: PAPER, padding: '8px 56px 12px', fontFamily: font, fontWeight: font === JP ? 800 : 900, fontSize: 60, letterSpacing: 10,
      boxShadow: 'inset 0 0 0 3px #6e1810, inset 0 0 0 7px #c9a46a, 0 4px 10px rgba(40,20,5,0.35)' }}>{children}</div>
  </div>
);
const TICKS: number[] = []; for (let y = -215; y <= 2025; y += 5) { if (!TICKS.length || timeOfYear(y) - timeOfYear(TICKS[TICKS.length - 1]) >= 0.2) TICKS.push(y); }
const glowOf = (c: string) => `0 0 3px ${c}, 0 0 3px ${c}, 0 0 6px ${c}`;

export const China: React.FC<{ lang?: Lang }> = ({ lang = 'ja' }) => {
  const L = TX[lang]; const en = lang === 'en';
  const f = useCurrentFrame(); const t = f / FPS;
  const yf = yearAt(t); const yi = Math.floor(yf); const bc = yi < 0; const year = bc ? -yi : Math.max(1, yi);
  const i = idxAt(yf);
  const tSwitch = timeOfYear(INFO[i].year);
  const fade = i === 0 ? 1 : clamp((t - tSwitch) / 0.18);
  const prev = i > 0 ? INFO[i - 1].share : INFO[0].share;
  const share = prev + (INFO[i].share - prev) * clamp((t - tSwitch) / 0.3);
  const isPeak = yf >= PEAK.year && yf < PEAK_END;
  const peakIn = clamp((t - timeOfYear(PEAK.year)) / 0.2);
  const end = clamp((t - END_T) / 0.5);
  const starts: number[] = []; EVENTS.forEach(([y], k) => starts.push(Math.max(timeOfYear(y), k ? starts[k - 1] + 1.0 : 0)));
  let ev = 0; for (let k = 0; k < EVENTS.length; k++) if (t >= starts[k]) ev = k;
  const evIn = clamp((t - starts[ev]) / 0.18);
  const sign = EVENTS[ev][1];
  const txtFont = en ? NUM : JP; const txtW = en ? 700 : 800;
  return (
    <AbsoluteFill>
      <Img src={staticFile('img/base.png')} style={{ position: 'absolute', width: 1080, height: 1920 }} />
      {/* territory layers */}
      <div style={{ position: 'absolute', left: MX, top: MY, width: MW, height: MH }}>
        {i > 0 && fade < 1 && <Img src={staticFile(`img/${INFO[i - 1].file}`)} style={{ position: 'absolute', width: MW, height: MH, opacity: 1 - fade }} />}
        <Img src={staticFile(`img/${INFO[i].file}`)} style={{ position: 'absolute', width: MW, height: MH, opacity: fade }} />
        {FIXED.map(([k, ja, enT, size, color]) => { const [x, y] = LAB[k]; return (
          <div key={k} style={{ position: 'absolute', left: x - 300, top: y - size * 0.7, width: 600, textAlign: 'center', fontFamily: txtFont, fontWeight: txtW, fontSize: en ? size * 0.85 : size,
            letterSpacing: 4, color, textShadow: glowOf(PAPER) }}>{en ? enT : ja}</div>); })}
        {LABELS.map(([k, ja, enT, a, b, maxS, sty], n) => {
          if (yf < a || yf >= b) return null;
          const ta = timeOfYear(a);
          if (maxS > 0 && t > ta + maxS) return null;
          const o = clamp((t - ta) / 0.25) * (maxS > 0 ? clamp((ta + maxS - t) / 0.3) : 1);
          const [x, y] = LAB[k]; const txt = en ? enT : ja;
          const main = sty === 'main';
          const size = main ? (en ? (txt.length > 10 ? 44 : 70) : (txt.length > 3 ? 56 : 96)) : (en ? 26 : 30);
          return <div key={n} style={{ position: 'absolute', left: x - 400, top: y - size * 0.7, width: 800, textAlign: 'center', opacity: o, fontFamily: txtFont, fontWeight: main && en ? 900 : txtW,
            fontSize: size, letterSpacing: main ? (en ? 6 : 12) : 3, whiteSpace: 'pre', lineHeight: 1.1, color: main ? PAPER : sty === 'gain' ? RED : INK,
            textShadow: glowOf(main ? '#6e1810' : PAPER) }}>{txt}</div>;
        })}
      </div>
      {/* title + year */}
      <div style={{ position: 'absolute', top: 110, width: 1080, textAlign: 'center' }}><Ribbon font={en ? NUM : JP}>{L.title}</Ribbon></div>
      <div style={{ position: 'absolute', top: 205, width: 1080, textAlign: 'center', fontFamily: NUM, fontWeight: 900, fontSize: 210, lineHeight: 1.1, color: INK, letterSpacing: 4,
        fontVariantNumeric: 'tabular-nums', textShadow: '2px 3px 0 rgba(120,80,30,0.25)' }}>
        {bc && !en && <span style={{ fontFamily: JP, fontWeight: 800, fontSize: 64, letterSpacing: 2, marginRight: 10 }}>{L.bc}</span>}{year}
        {bc && en && <span style={{ fontSize: 80, marginLeft: 16 }}>{L.bc}</span>}</div>
      {/* why: a paper label pinned on the chart */}
      <div style={{ position: 'absolute', top: 470, width: 1080, display: 'flex', justifyContent: 'center' }}>
        <div key={ev} style={{ background: PAPER, border: `3px solid ${INK}`, outline: `1px solid ${INK}`, outlineOffset: 4, padding: '8px 30px', fontFamily: txtFont, fontWeight: txtW,
          fontSize: en ? 38 : 44, color: INK, whiteSpace: 'nowrap', boxShadow: '0 4px 10px rgba(40,20,5,0.3)', display: 'flex', alignItems: 'center', gap: 14,
          opacity: evIn, transform: `translateY(${(1 - evIn) * 16}px) rotate(${(ev % 2 ? 0.6 : -0.6)}deg)` }}>
          {sign !== 0 && <span style={{ color: sign > 0 ? RED : INK, fontSize: 34, fontFamily: JP }}>{sign > 0 ? '▲' : '▼'}</span>}{en ? EVENTS[ev][3] : EVENTS[ev][2]}
        </div>
      </div>
      {/* metric */}
      <div style={{ position: 'absolute', top: 1480, left: 70, width: 940 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: txtFont, fontWeight: txtW, fontSize: en ? 42 : 50, color: INK, display: 'flex', alignItems: 'center', gap: 16 }}>{L.land}
            {isPeak && <span style={{ background: RED, color: PAPER, padding: '0 16px', fontSize: en ? 34 : 40, boxShadow: 'inset 0 0 0 2px #6e1810', opacity: peakIn,
              transform: `scale(${0.8 + 0.2 * peakIn})` }}>{L.peak}</span>}</span>
          <span style={{ fontFamily: NUM, fontWeight: 900, fontSize: 170, lineHeight: 1, color: RED, textShadow: '2px 3px 0 rgba(80,20,10,0.25)' }}>{share.toFixed(1)}<span style={{ fontSize: 90 }}>%</span></span>
        </div>
        <div style={{ height: 30, border: `3px solid ${INK}`, marginTop: 14, background: 'rgba(239,224,188,0.6)', padding: 3 }}>
          <div style={{ width: `${(share / 10) * 100}%`, height: '100%', background: `repeating-linear-gradient(-45deg, ${RED} 0 10px, #b8392a 10px 14px)` }} />
        </div>
      </div>
      {/* end */}
      {end > 0 && <div style={{ position: 'absolute', top: 1712, width: 1080, display: 'flex', justifyContent: 'center', opacity: end, transform: `scale(${0.9 + 0.1 * end})` }}>
        <div style={{ background: RED, color: PAPER, padding: '8px 30px', fontFamily: txtFont, fontWeight: txtW, fontSize: en ? 34 : 40, whiteSpace: 'nowrap',
          boxShadow: 'inset 0 0 0 3px #6e1810, inset 0 0 0 6px #c9a46a, 0 4px 10px rgba(40,20,5,0.35)' }}>{L.end}</div>
      </div>}
      <div style={{ position: 'absolute', bottom: 62, width: 1080, textAlign: 'center', fontFamily: txtFont, fontWeight: txtW, color: '#6a5238', fontSize: en ? 18 : 21, lineHeight: 1.45 }}>
        {L.foot1}<br />{L.foot2}
      </div>
      {/* sound effects only (no BGM) */}
      <Sequence from={0} durationInFrames={40}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.4} /></Sequence>
      {TICKS.map((y, k) => <Sequence key={'t' + y} from={Math.round(timeOfYear(y) * FPS)} durationInFrames={6}><Audio src={staticFile(k % 2 ? 'sfx/tick.wav' : 'sfx/tick2.wav')} volume={0.26} /></Sequence>)}
      {EVENTS.slice(1).map(([, s], k) => s === 0 ? null : <Sequence key={'e' + k} from={Math.round(starts[k + 1] * FPS)} durationInFrames={40}><Audio src={staticFile(s > 0 ? 'sfx/pop_hi.wav' : 'sfx/down.wav')} volume={s > 0 ? 0.5 : 0.45} /></Sequence>)}
      <Sequence from={Math.round(timeOfYear(PEAK.year) * FPS)} durationInFrames={60}><Audio src={staticFile('sfx/glass.wav')} volume={0.45} /></Sequence>
      <Sequence from={Math.round(END_T * FPS)} durationInFrames={40}><Audio src={staticFile('sfx/stamp.wav')} volume={0.45} /></Sequence>
    </AbsoluteFill>
  );
};
