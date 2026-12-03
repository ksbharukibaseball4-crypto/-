#!/usr/bin/env python3
"""Style test: silhouette scene — leaders around a wall map (1941). HTML -> PNG via html2png.cjs"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from silhouette import officer, civilian
PWD = os.getcwd(); F = '/home/user/-/projects/gensen-220/public/fonts'

def fig(body, x, y, s, flip=False, fill='#110b07', rim=True):
    sx = -s if flip else s
    g = f'<g transform="translate({x} {y}) scale({sx} {s})">'
    rimg = f'<g transform="translate({-4 if not flip else 4} 0)" fill="#b0743a" opacity=".55" filter="url(#soft)">{body}</g>' if rim else ''
    return g + rimg.replace('<g transform', f'<g color="#b0743a" transform') + f'<g fill="{fill}" color="{fill}">{body}</g></g>'

W, H = 3840, 2160
figs = ''.join([
    fig(officer(arm_pose='down', lean=-1), 520, 1990, 1.55, flip=False, fill='#1a120c'),
    fig(officer(arm_pose='point', lean=2), 1480, 2060, 1.75),
    fig(civilian(hat='bare', arm_pose='down', lean=-2), 2580, 2040, 1.72, flip=True),
    fig(officer(arm_pose='down', lean=1), 3330, 2140, 1.9, flip=True),
])
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:SM;src:url(file://{F}/shippori-mincho-japanese-800-normal.woff2);font-weight:800}}
@font-face{{font-family:NS;src:url(file://{F}/noto-sans-jp-japanese-700-normal.woff2);font-weight:700}}
body{{margin:0;background:#000}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display:block">
<defs>
 <filter id="soft"><feGaussianBlur stdDeviation="3"/></filter>
 <filter id="haze"><feGaussianBlur stdDeviation="60"/></filter>
 <radialGradient id="lamp" cx="50%" cy="22%" r="70%"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".55"/><stop offset=".45" stop-color="#d08a40" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
 <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a0e"/><stop offset="1" stop-color="#0a0604"/></linearGradient>
 <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".22"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></linearGradient>
</defs>
<rect width="{W}" height="{H}" fill="#140c07"/>
<!-- wall map, lit -->
<g opacity=".95"><image href="file://{PWD}/out/oldmap.png" x="760" y="250" width="2320" height="1305" preserveAspectRatio="none"/>
<rect x="760" y="250" width="2320" height="1305" fill="none" stroke="#2b1b10" stroke-width="26"/></g>
<rect width="{W}" height="{H}" fill="url(#lamp)" style="mix-blend-mode:screen"/>
<!-- vignette darkness on wall edges -->
<rect width="{W}" height="{H}" fill="#000" opacity=".0"/>
<!-- lamp -->
<path d="M1880,0 L1880,120" stroke="#0b0705" stroke-width="10"/>
<path d="M1740,190 C1760,120 2000,120 2020,190 Z" fill="#0b0705"/>
<ellipse cx="1880" cy="192" rx="140" ry="18" fill="#ffe8b8"/>
<polygon points="1750,196 2010,196 2700,2160 1060,2160" fill="url(#beam)"/>
<!-- floor + table -->
<rect x="0" y="1720" width="{W}" height="440" fill="url(#floor)"/>
<path d="M300,1830 L3540,1830 L3640,1960 L200,1960 Z" fill="#0e0905"/>
<path d="M300,1830 L3540,1830 L3548,1842 L292,1842 Z" fill="#7a4e28" opacity=".7"/>
<g opacity=".9"><path d="M1500,1800 L1900,1790 L1940,1830 L1470,1834 Z" fill="#cdb07a"/><path d="M2100,1806 L2380,1800 L2400,1830 L2080,1832 Z" fill="#b89a66"/></g>
{figs}
<!-- haze + vignette -->
<ellipse cx="1900" cy="1300" rx="1500" ry="700" fill="#e8b878" opacity=".06" filter="url(#haze)"/>
<rect width="{W}" height="{H}" fill="none" stroke="#000" stroke-width="900" opacity=".55" filter="url(#haze)"/>
<!-- label -->
<g font-family="NS" font-weight="700" font-size="40" fill="#f6efe2"><rect x="90" y="80" width="460" height="80" fill="#a0524a" rx="8"/><text x="320" y="122" text-anchor="middle" dominant-baseline="middle" style="letter-spacing:.15em">再現イメージ</text></g>
<text x="1920" y="2010" text-anchor="middle" font-family="NS" font-weight="700" font-size="84" fill="#fff" style="paint-order:stroke;stroke:#000;stroke-width:14px;letter-spacing:.04em">「今戦わなければ、あとになるほど不利になる」</text>
</svg></body></html>'''
open('out/scene_meeting.html', 'w').write(html)
