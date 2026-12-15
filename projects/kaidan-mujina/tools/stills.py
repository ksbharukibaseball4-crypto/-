#!/usr/bin/env python3
"""Style stills (9:16): slope scene + faceless reveal. HTML -> PNG via ../ww2-kaisen/tools/html2png.cjs"""
import random
F = '/home/user/-/projects/gensen-220/public/fonts'; W, H = 1080, 1920
random.seed(1904)
head = f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:SM;src:url(file://{F}/shippori-mincho-japanese-800-normal.woff2);font-weight:800}}
@font-face{{font-family:NS;src:url(file://{F}/noto-sans-jp-japanese-700-normal.woff2);font-weight:700}}
html,body{{margin:0;background:#000}}</style></head><body>'''
defs = '''<defs><filter id="b2"><feGaussianBlur stdDeviation="2"/></filter><filter id="b6"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="b20"><feGaussianBlur stdDeviation="20"/></filter><filter id="b60"><feGaussianBlur stdDeviation="60"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .5 0"/></filter>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03060c"/><stop offset=".5" stop-color="#0d1a2c"/><stop offset="1" stop-color="#1a2a3c"/></linearGradient>
<radialGradient id="lan" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".9"/><stop offset=".3" stop-color="#ff9a3a" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient>
<radialGradient id="face" cx=".45" cy=".42" r=".62"><stop offset="0" stop-color="#f3efe6"/><stop offset=".65" stop-color="#d9d3c6"/><stop offset="1" stop-color="#8f8a80"/></radialGradient>
</defs>'''
def sub(t):
    lines = t.split('|')
    return ''.join(f'<text x="540" y="{1500 + i * 74}" text-anchor="middle" font-family="NS" font-weight="700" font-size="54" fill="#fff" style="paint-order:stroke;stroke:#000;stroke-width:10px;letter-spacing:.04em">{l}</text>' for i, l in enumerate(lines))

# ---- still 1: the slope at night
s = [f'<rect width="{W}" height="{H}" fill="url(#sky)"/>']
s.append('<circle cx="760" cy="330" r="90" fill="#dfe6ea" opacity=".85"/><circle cx="760" cy="330" r="260" fill="#9fb4c8" opacity=".18" filter="url(#b60)"/>')
for i in range(7): s.append(f'<ellipse cx="{random.randint(300,1100)}" cy="{random.randint(250,430)}" rx="{random.randint(160,320)}" ry="{random.randint(14,30)}" fill="#0a1220" opacity=".75" filter="url(#b6)"/>')
# slope (rising to upper-left), stone wall on the right, moat bottom-right
s.append('<path d="M0,1080 L1080,1420 L1080,1920 L0,1920 Z" fill="#0b0f15"/>')
s.append('<path d="M0,1080 C300,1160 700,1290 1080,1420" stroke="#2c3a4a" stroke-width="4" fill="none" opacity=".7"/>')
# stone wall (left, up the slope) with blocks
s.append('<path d="M0,620 L520,760 L520,1250 L0,1080 Z" fill="#141b24"/>')
for r in range(9):
    for c in range(6):
        x = c * 90 + (r % 2) * 45; y = 640 + r * 52 + x * 0.27
        if x < 520: s.append(f'<path d="M{x},{y} l86,23 l0,48 l-86,-23 Z" fill="none" stroke="#25303c" stroke-width="3"/>')
# moat water (bottom) with moon reflection
s.append('<path d="M0,1500 L1080,1640 L1080,1920 L0,1920 Z" fill="#06090d"/>')
for k in range(14): s.append(f'<rect x="{700+random.randint(-40,40)}" y="{1660+k*16}" width="{random.randint(40,120)}" height="3" fill="#9fb4c8" opacity="{0.35-k*0.02:.2f}"/>')
# willow at right edge
for k in range(26):
    x0 = 980 + random.randint(-60, 100); s.append(f'<path d="M{x0},0 C{x0-30},{300+k*8} {x0-60+random.randint(-30,30)},{600} {x0-90+random.randint(-60,40)},{760+random.randint(0,260)}" stroke="#05080c" stroke-width="{random.randint(2,5)}" fill="none"/>')
# crouching girl at the moat edge (pale kimono, back to us)
s.append('<g transform="translate(700 1470)"><path d="M-70,0 C-80,-60 -60,-130 -10,-150 C30,-165 70,-130 80,-60 C88,-20 80,0 80,0 Z" fill="#c9cfd6" opacity=".85"/>'
         '<path d="M-70,0 C-80,-60 -60,-130 -10,-150 C30,-165 70,-130 80,-60 C88,-20 80,0 80,0 Z" fill="#000" opacity=".25"/>'
         '<rect x="-60" y="-95" width="135" height="26" fill="#5b2330" opacity=".9"/>'
         '<ellipse cx="5" cy="-175" rx="36" ry="34" fill="#05070a"/><ellipse cx="0" cy="-215" rx="44" ry="26" fill="#05070a"/><rect x="-6" y="-200" width="40" height="7" fill="#b88a3a"/></g>')
# merchant with lantern, coming up the slope (left)
s.append('<circle cx="250" cy="1150" r="190" fill="url(#lan)"/>')
s.append('<g transform="translate(160 1240)" fill="#020304"><ellipse cx="0" cy="-330" rx="30" ry="36"/>'
         '<path d="M-40,-300 C-60,-240 -70,-120 -62,0 L62,0 C70,-120 60,-240 40,-300 Z"/><path d="M-62,0 L-75,10 L70,10 L62,0 Z"/>'
         '<path d="M30,-270 L95,-150 L110,-140 L100,-130 L80,-140 L20,-230 Z"/></g>')
s.append('<g transform="translate(260 1120)"><path d="M0,-30 L0,0" stroke="#020304" stroke-width="4"/><ellipse cx="0" cy="26" rx="26" ry="36" fill="#ffd38a"/>'
         '<rect x="-24" y="-12" width="48" height="8" fill="#3a1a08"/><rect x="-24" y="56" width="48" height="8" fill="#3a1a08"/>'
         '<path d="M-24,10 L24,10 M-26,26 L26,26 M-24,42 L24,42" stroke="#c98a3a" stroke-width="2"/></g>')
s.append(f'<rect width="{W}" height="{H}" fill="#000" opacity=".0"/><rect width="{W}" height="{H}" filter="url(#grain)" opacity=".18"/>')
s.append(f'<rect width="{W}" height="{H}" fill="none" stroke="#000" stroke-width="420" opacity=".65" filter="url(#b60)"/>')
s.append('<text x="540" y="200" text-anchor="middle" font-family="SM" font-weight="800" font-size="92" fill="#e6e1d6" style="letter-spacing:.3em">顔のない女</text>')
s.append('<text x="540" y="262" text-anchor="middle" font-family="SM" font-weight="800" font-size="30" fill="#9aa3ad" style="letter-spacing:.2em">小泉八雲「むじな」より</text>')
s.append(sub('お堀のそばに、若い娘が|うずくまって泣いています。'))
open('style/s1.html', 'w').write(head + f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display:block">{defs}{"".join(s)}</svg></body></html>')

# ---- still 2: the faceless reveal (close-up)
s = [f'<rect width="{W}" height="{H}" fill="#020305"/>', '<circle cx="540" cy="820" r="520" fill="#2a3442" opacity=".55" filter="url(#b60)"/>']
# hair (shimada mage) behind
s.append('<g fill="#030405"><ellipse cx="540" cy="560" rx="270" ry="250"/><ellipse cx="540" cy="360" rx="220" ry="125"/><ellipse cx="540" cy="295" rx="140" ry="66"/>'
         '<path d="M280,600 C260,760 290,880 340,960 L740,960 C790,880 820,760 800,600 Z"/></g>')
s.append('<rect x="470" y="282" width="140" height="18" rx="6" fill="#b8913c"/><path d="M640,300 L760,230" stroke="#c9a24a" stroke-width="8"/>')
# neck (tapered) + dark kimono collar so the face is the only pale shape
s.append('<path d="M465,960 C470,1040 460,1090 440,1130 L640,1130 C620,1090 610,1040 615,960 Z" fill="#b9b3a6"/>')
s.append('<path d="M120,1920 C150,1450 280,1200 430,1110 L540,1290 L650,1110 C800,1200 930,1450 960,1920 Z" fill="#141a26"/>')
s.append('<path d="M430,1110 L540,1290 L650,1110" fill="none" stroke="#c9cfd6" stroke-width="22"/><path d="M455,1125 L540,1260 L625,1125" fill="none" stroke="#5b2330" stroke-width="12"/>')
# face: smooth, featureless, faint dips where eyes should be
s.append('<ellipse cx="540" cy="760" rx="205" ry="275" fill="url(#face)"/>')
s.append('<ellipse cx="458" cy="735" rx="52" ry="20" fill="#7d776c" opacity=".16" filter="url(#b20)"/><ellipse cx="622" cy="735" rx="52" ry="20" fill="#7d776c" opacity=".16" filter="url(#b20)"/>')
# hair framing the face: side locks + parted fringe overlapping the forehead
s.append('<path d="M330,560 C340,500 430,470 540,490 C470,520 420,600 400,700 C380,820 370,900 330,960 C310,820 310,650 330,560 Z" fill="#030405"/>')
s.append('<path d="M750,560 C740,500 650,470 540,490 C610,520 660,600 680,700 C700,820 710,900 750,960 C770,820 770,650 750,560 Z" fill="#030405"/>')
s.append('<path d="M340,600 C400,500 680,500 740,600 C680,545 400,545 340,600 Z" fill="#030405"/>')
s.append(f'<rect width="{W}" height="{H}" filter="url(#grain)" opacity=".2"/><rect width="{W}" height="{H}" fill="none" stroke="#000" stroke-width="560" opacity=".85" filter="url(#b60)"/>')
s.append(sub('目も、鼻も、口も、|なかったのです。'))
open('style/s2.html', 'w').write(head + f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display:block">{defs}{"".join(s)}</svg></body></html>')
