#!/usr/bin/env python3
"""1930s Japanese street at dusk, silhouettes, as parallax layers (3840x2160 PNG).
Writes out/street/<layer>.html; render each with html2png.cjs --transparent -> public/img/street/<layer>.png"""
import os, sys, random
sys.path.insert(0, os.path.dirname(__file__))
from silhouette import officer, civilian, kimono_woman, smooth
F = '/home/user/-/projects/gensen-220/public/fonts'
W, H = 3840, 2160; GROUND = 1900
random.seed(1937)
os.makedirs('out/street', exist_ok=True)

def page(name, body, bg='transparent', defs=''):
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:SM;src:url(file://{F}/shippori-mincho-japanese-800-normal.woff2);font-weight:800}}
html,body{{margin:0;background:{bg}}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display:block;font-family:SM">
<defs><filter id="b2"><feGaussianBlur stdDeviation="2"/></filter><filter id="b8"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="b30"><feGaussianBlur stdDeviation="30"/></filter><filter id="glow"><feGaussianBlur stdDeviation="40"/></filter>{defs}</defs>
{body}</svg></body></html>'''
    open(f'out/street/{name}.html', 'w').write(html)

def roofhouse(x, w, h, col, eave=40, two=False, ridge=60):
    """japanese house silhouette: walls + tiled roof with slight upturn; optional second storey"""
    y = GROUND - h
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{col}"/>'
    s += f'<path d="M{x-eave},{y+10} Q{x+w/2},{y-4} {x+w+eave},{y+10}" stroke="#c98a4a" stroke-opacity=".35" stroke-width="5" fill="none"/>'
    s += f'<path d="M{x-eave},{y+10} Q{x+w/2},{y-4} {x+w+eave},{y+10} L{x+w+eave-30},{y-ridge*0.25} L{x+w-20},{y-ridge} L{x+20},{y-ridge} L{x-eave+30},{y-ridge*0.25} Z" fill="{col}"/>'
    if two:
        s += roofhouse(x + w * 0.1, w * 0.8, 0, col, eave * 0.8, False, ridge * 0.8).replace(f'y="{GROUND}"', f'y="{y-ridge}"') if False else ''
        y2 = y - ridge - h * 0.55
        s += f'<rect x="{x+w*0.08}" y="{y2}" width="{w*0.84}" height="{h*0.55+ridge}" fill="{col}"/>'
        s += f'<path d="M{x+w*0.08-eave},{y2+10} Q{x+w/2},{y2-4} {x+w*0.92+eave},{y2+10} L{x+w*0.92+eave-30},{y2-ridge*0.25} L{x+w*0.92-20},{y2-ridge} L{x+w*0.08+20},{y2-ridge} L{x+w*0.08-eave+30},{y2-ridge*0.25} Z" fill="{col}"/>'
    return s

# --- L0 sky (opaque)
sky = f'''<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2416"/><stop offset=".55" stop-color="#a7683a"/><stop offset=".8" stop-color="#e2a660"/><stop offset="1" stop-color="#f0c486"/></linearGradient>'''
body = f'<rect width="{W}" height="{H}" fill="url(#sky)"/><ellipse cx="2300" cy="1500" rx="900" ry="320" fill="#ffd89a" opacity=".5" filter="url(#glow)"/>'
for i in range(9):  # high thin clouds
    y = 300 + i * 90; body += f'<ellipse cx="{random.randint(0, W)}" cy="{y}" rx="{random.randint(500, 1100)}" ry="{random.randint(14, 30)}" fill="#5a3520" opacity=".35" filter="url(#b8)"/>'
page('sky', body, defs=sky)

# --- L1 far rooftops + lookout tower + poles (hazy)
col = '#6e4428'; body = ''
x = -100
while x < W + 100:
    w = random.randint(260, 520); h = random.randint(120, 260)
    body += roofhouse(x, w, h + 300, col, two=random.random() < .3, ridge=random.randint(50, 90)).replace(f'{GROUND}', f'{GROUND-260}')
    x += w + random.randint(-40, 40)
body += f'<rect x="3020" y="900" width="18" height="800" fill="{col}"/><rect x="3120" y="900" width="18" height="800" fill="{col}"/><path d="M2990,900 L3170,900 L3080,820 Z" fill="{col}"/><rect x="3010" y="1000" width="140" height="10" fill="{col}"/><rect x="3010" y="1150" width="140" height="10" fill="{col}"/>'
body += f'<rect width="{W}" height="{H}" fill="#e0a062" opacity=".0"/>'
body += f'<rect x="0" y="1200" width="{W}" height="700" fill="#e8a866" opacity=".25" filter="url(#b30)"/>'
page('far', f'<g opacity=".85">{body}</g>')

# --- L2 shop fronts (near), signs, glowing windows, poles + wires, street lamp
col = '#24160d'; body = ''
shops = [(-80, 700, '米', True), (640, 560, '薬', False), (1220, 640, '新聞', True), (2500, 620, '酒', True), (3140, 760, '呉服', False)]
for x, w, sign, two in shops:
    h = 520
    body += roofhouse(x, w, h, col, eave=60, two=two, ridge=90)
    # lit shop opening (lattice)
    body += f'<rect x="{x+60}" y="{GROUND-330}" width="{w-120}" height="300" fill="#ffcf7a" opacity=".85"/>'
    for k in range(int((w - 120) / 46)):
        body += f'<rect x="{x+60+k*46}" y="{GROUND-330}" width="10" height="300" fill="{col}"/>'
    body += f'<rect x="{x+60}" y="{GROUND-340}" width="{w-120}" height="70" fill="#4a2c18"/>'  # noren
signs = ''
for x, w, sign, two in shops:
    h = 520
    sx = x + w - 70; signs += f'<rect x="{sx}" y="{GROUND-h-60}" width="90" height="{70+80*len(sign)}" fill="#1a0f08" stroke="#3a2412" stroke-width="6"/>'
    for i, ch in enumerate(sign):
        signs += f'<text x="{sx+45}" y="{GROUND-h+30+i*80}" font-size="70" fill="#d9b27a" text-anchor="middle" style="font-weight:800">{ch}</text>'
for x, w, sign, two in shops:
    h = 520
    if two:
        body += f'<rect x="{x+w*0.25}" y="{GROUND-h-260}" width="{w*0.5}" height="120" fill="#f3b866" opacity=".7"/>'
        for k in range(6):
            body += f'<rect x="{x+w*0.25+k*w*0.5/6}" y="{GROUND-h-260}" width="8" height="120" fill="{col}"/>'
body += signs
# utility poles + sagging wires
poles = [1960, 3700]
for px in poles:
    body += f'<rect x="{px}" y="420" width="30" height="{GROUND-420}" fill="{col}"/><rect x="{px-90}" y="500" width="210" height="16" fill="{col}"/><rect x="{px-70}" y="580" width="170" height="14" fill="{col}"/>'
for dy in (508, 588):
    body += f'<path d="M-50,{dy+120} Q{(1960-50)/2},{dy+260} 1975,{dy}" stroke="{col}" stroke-width="5" fill="none"/>'
    body += f'<path d="M1975,{dy} Q2840,{dy+170} 3715,{dy}" stroke="{col}" stroke-width="5" fill="none"/>'
# street lamp
body += f'<rect x="2380" y="1050" width="22" height="{GROUND-1050}" fill="{col}"/><path d="M2340,1040 L2442,1040 L2420,990 L2362,990 Z" fill="{col}"/><rect x="2356" y="1040" width="70" height="70" fill="#ffe0a0"/><ellipse cx="2391" cy="1080" rx="280" ry="280" fill="#ffc870" opacity=".35" filter="url(#glow)"/>'
# ground
body += f'<rect x="0" y="{GROUND-6}" width="{W}" height="{H-GROUND+6}" fill="#1a100a"/>'
page('near', body)

# --- L3 people
def fig(b, x, s, flip=False, fill='#0e0805'):
    sx = -s if flip else s
    rim = f'<g transform="translate({x + (5 if x < 2300 else -5)} {GROUND+4}) scale({sx} {s})" fill="#e7a35c" color="#e7a35c" opacity=".55" filter="url(#b2)">{b}</g>'
    return rim + f'<g transform="translate({x} {GROUND+4}) scale({sx} {s})" fill="{fill}" color="{fill}">{b}</g>'
body = ''
body += fig(civilian(hat='fedora', arm_pose='read', paper=True), 980, 1.08)
body += fig(kimono_woman(), 1560, 0.98, flip=True)
body += fig(civilian(hat='bare', arm_pose='down'), 1880, 0.92, flip=False)
body += fig(officer(arm_pose='down'), 2850, 1.12, flip=True)
body += fig(civilian(hat='fedora', arm_pose='down'), 3350, 1.0)
# long shadows
page('people', body)

# --- L4 foreground pole + vignette
body = f'<rect x="300" y="-20" width="70" height="{H+40}" fill="#080503"/><rect x="170" y="240" width="330" height="26" fill="#080503"/>'
body += f'<rect x="0" y="{H-120}" width="{W}" height="120" fill="#080503" opacity=".9" filter="url(#b30)"/>'
page('front', f'<g filter="url(#b8)">{body}</g>')
