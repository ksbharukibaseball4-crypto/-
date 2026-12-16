import React from 'react';
import { AbsoluteFill, Img, continueRender, delayRender, staticFile } from 'remotion';
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/900.css';
import '@fontsource/shippori-mincho-b1/800.css';

const JP = '"Shippori Mincho B1"', NUM = 'Cinzel';
const TEXT = '中国の領土清がジュンガルを滅ぼし最大に世界の陸地のロシア日本朝鮮東シナ海南シナ海インドモンゴル概略図';
let started = false;
(function loadFonts() {
  if (started) return; started = true;
  const h = delayRender('fonts');
  Promise.all([document.fonts.load(`800 40px ${JP}`, TEXT), document.fonts.load(`900 40px ${NUM}`, '0123456789%'), document.fonts.load(`700 40px ${NUM}`, '0123456789%')])
    .then(() => continueRender(h)).catch(() => continueRender(h));
})();
const INK = '#2b1d12', RED = '#9e2418', PAPER = '#efe0bc';
const MX = 40, MY = 600;

const Ribbon: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: 'relative', display: 'inline-block' }}>
    {/* folded tails */}
    {[-1, 1].map((s) => <div key={s} style={{ position: 'absolute', top: 18, [s < 0 ? 'left' : 'right']: -46, width: 70, height: 62, background: '#6e1810',
      clipPath: s < 0 ? 'polygon(0 0,100% 0,100% 100%,0 100%,22% 50%)' : 'polygon(0 0,100% 0,78% 50%,100% 100%,0 100%)' }} />)}
    <div style={{ position: 'relative', background: RED, color: PAPER, padding: '8px 56px 12px', fontFamily: JP, fontWeight: 800, fontSize: 60, letterSpacing: 10,
      boxShadow: 'inset 0 0 0 3px #6e1810, inset 0 0 0 7px #c9a46a, 0 4px 10px rgba(40,20,5,0.35)' }}>{children}</div>
  </div>
);
const Lab: React.FC<{ x: number; y: number; size?: number; color?: string; sp?: number; glow?: string; children: React.ReactNode }> = ({ x, y, size = 30, color = INK, sp = 6, glow = PAPER, children }) => (
  <div style={{ position: 'absolute', left: MX + x - 300, top: MY + y - size * 0.7, width: 600, textAlign: 'center', fontFamily: JP, fontWeight: 800, fontSize: size, letterSpacing: sp, color,
    textShadow: `0 0 3px ${glow}, 0 0 3px ${glow}, 0 0 6px ${glow}` }}>{children}</div>
);

export const Sample: React.FC = () => (
  <AbsoluteFill>
    <Img src={staticFile('img/base.png')} style={{ position: 'absolute', width: 1080, height: 1920 }} />
    <Img src={staticFile('img/sample_1800.png')} style={{ position: 'absolute', left: MX, top: MY, width: 1000, height: 820 }} />
    {/* title + year */}
    <div style={{ position: 'absolute', top: 110, width: 1080, textAlign: 'center' }}><Ribbon>中国の領土</Ribbon></div>
    <div style={{ position: 'absolute', top: 205, width: 1080, textAlign: 'center', fontFamily: NUM, fontWeight: 900, fontSize: 210, lineHeight: 1.1, color: INK, letterSpacing: 4,
      textShadow: '2px 3px 0 rgba(120,80,30,0.25)' }}>1760</div>
    {/* why: a paper label pinned on the chart */}
    <div style={{ position: 'absolute', top: 470, width: 1080, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: PAPER, border: `3px solid ${INK}`, outline: `1px solid ${INK}`, outlineOffset: 4, padding: '8px 30px', fontFamily: JP, fontWeight: 800, fontSize: 44, color: INK,
        boxShadow: '0 4px 10px rgba(40,20,5,0.3)', display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ color: RED, fontSize: 34 }}>▲</span>清がジュンガルを滅ぼし、最大に
      </div>
    </div>
    {/* labels on the chart */}
    <Lab x={447} y={441} size={96} color={PAPER} sp={20} glow="#6e1810">清</Lab>
    <Lab x={463} y={110} size={30} sp={10}>ロ シ ア</Lab>
    <Lab x={925} y={330} size={26} sp={4}>日本</Lab>
    <Lab x={800} y={360} size={24} sp={4}>朝鮮</Lab>
    <Lab x={140} y={640} size={28} sp={10}>イ ン ド</Lab>
    <Lab x={790} y={455} size={24} color="#5b4630" sp={4}>東シナ海</Lab>
    <Lab x={640} y={765} size={24} color="#5b4630" sp={8}>南シナ海</Lab>
    {/* metric */}
    <div style={{ position: 'absolute', top: 1480, left: 70, width: 940 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: JP, fontWeight: 800, fontSize: 50, color: INK, display: 'flex', alignItems: 'center', gap: 16 }}>世界の陸地の
          <span style={{ background: RED, color: PAPER, padding: '0 16px', fontSize: 40, boxShadow: 'inset 0 0 0 2px #6e1810' }}>最大</span></span>
        <span style={{ fontFamily: NUM, fontWeight: 900, fontSize: 170, lineHeight: 1, color: RED, textShadow: '2px 3px 0 rgba(80,20,10,0.25)' }}>8.2<span style={{ fontSize: 90 }}>%</span></span>
      </div>
      <div style={{ height: 30, border: `3px solid ${INK}`, marginTop: 14, background: 'rgba(239,224,188,0.6)', padding: 3 }}>
        <div style={{ width: `${(8.2 / 10) * 100}%`, height: '100%', background: `repeating-linear-gradient(-45deg, ${RED} 0 10px, #b8392a 10px 14px)` }} />
      </div>
    </div>
    <div style={{ position: 'absolute', bottom: 70, width: 1080, textAlign: 'center', fontFamily: JP, fontWeight: 800, color: '#6a5238', fontSize: 22 }}>
      赤＝中国の支配地域　現在の国境で表示した概略図・年は簡略化<br />地図データ: historical-basemaps（A. Ourednik）
    </div>
  </AbsoluteFill>
);
