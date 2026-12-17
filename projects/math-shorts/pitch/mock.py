# Mock-up stills for three new physics quiz ideas (1080x1920). Rendered with Playwright.
import math, subprocess, json, sys
F = 'file:///home/user/-/projects/math-shorts/public/fonts/'
RED, BLUE, YEL, GRN, VIO = '#FF3B5C', '#2EC4FF', '#FFD23F', '#3DDC84', '#B48CFF'

def page(title, sub, svg, chips):
    chip_html = ''.join(f'<div class="chip" style="background:{c}">{l}</div>' for l, c in chips)
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:I;src:url({F}Inter-Black.otf);font-weight:900}}
@font-face{{font-family:I;src:url({F}Inter-Bold.otf);font-weight:700}}
body{{margin:0;width:1080px;height:1920px;background:#0E0E12;font-family:I;color:#fff;position:relative;overflow:hidden}}
.t{{position:absolute;top:272px;width:1080px;text-align:center;font-weight:900;font-size:84px;letter-spacing:-2px}}
.s{{position:absolute;top:384px;width:1080px;display:flex;justify-content:center;gap:16px;font-weight:700;font-size:50px;align-items:center}}
.pill{{background:#fff;color:#0E0E12;border-radius:14px;padding:2px 18px;font-weight:900}}
.row{{position:absolute;top:1330px;width:1080px;display:flex;justify-content:center;gap:40px}}
.chip{{width:150px;height:110px;border-radius:26px;color:#0E0E12;font-weight:900;font-size:72px;display:flex;align-items:center;justify-content:center}}
.p{{position:absolute;top:1238px;width:1080px;text-align:center;font-weight:700;font-size:44px;color:#9a9aa8}}
.cd{{color:#fff;font-weight:900}}
svg{{position:absolute;left:0;top:0}}
</style></head><body><svg width="1080" height="1920">{svg}</svg>
<div class="t">{title}</div><div class="s">{sub}</div>
<div class="p">Pause &amp; guess &nbsp;<span class="cd">3</span></div><div class="row">{chip_html}</div></body></html>'''

IQ = 'Guess right = <span class="pill">IQ 120</span>'
def lbl(x, y, t, c): return f'<rect x="{x-34}" y="{y-34}" width="68" height="68" rx="16" fill="{c}"/><text x="{x}" y="{y+20}" font-family="I" font-weight="900" font-size="52" text-anchor="middle" fill="#0E0E12">{t}</text>'

# ---- 1. Which ball wins? (brachistochrone)
S, E = (170, 600), (910, 1130)
dx, dy = E[0]-S[0], E[1]-S[1]
lo, hi = 0.1, 2*math.pi - 0.01
for _ in range(80):
    m = (lo+hi)/2
    if (m-math.sin(m))/(1-math.cos(m)) < dx/dy: lo = m
    else: hi = m
th = lo; a = dy/(1-math.cos(th))
cyc = [(S[0]+a*(u-math.sin(u)), S[1]+a*(1-math.cos(u))) for u in [th*i/80 for i in range(81)]]
def path(pts): return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)
steep = [(S[0] + 40*(1-math.cos(u*math.pi/2))**1.0 + 0, 0) for u in []]
# C: drops almost straight down, then a tight bend and a long flat run
C = [(S[0]+60*math.sin(u*math.pi/2)**2, S[1]+(E[1]-S[1])*math.sin(u*math.pi/2)) for u in [i/40 for i in range(41)]] + [(S[0]+60+(E[0]-S[0]-60)*i/20, E[1]) for i in range(1, 21)]
svg1 = ''
for pts, c in [([S, E], RED), (cyc, BLUE), (C, YEL)]:
    svg1 += f'<path d="{path(pts)}" fill="none" stroke="{c}" stroke-width="8" stroke-linecap="round" opacity="0.9"/>'
svg1 += f'<line x1="{E[0]+30}" y1="{E[1]-120}" x2="{E[0]+30}" y2="{max(p[1] for p in cyc)+40}" stroke="#fff" stroke-width="6" stroke-dasharray="14 10"/>'
svg1 += f'<text x="{E[0]+30}" y="{E[1]-140}" font-family="I" font-weight="900" font-size="40" text-anchor="middle" fill="#fff">FINISH</text>'
for i, c in enumerate([RED, BLUE, YEL]):
    svg1 += f'<circle cx="{S[0]-50+i*0}" cy="{S[1]-34-i*0}" r="0"/>'
svg1 += f'<circle cx="{S[0]}" cy="{S[1]}" r="26" fill="#fff"/><text x="{S[0]}" y="{S[1]-50}" font-family="I" font-weight="700" font-size="38" text-anchor="middle" fill="#9a9aa8">START</text>'
svg1 += lbl(560, 830, 'A', RED) + lbl(cyc[48][0]+10, cyc[48][1]+70, 'B', BLUE) + lbl(170, 1060, 'C', YEL)
open('m1.html', 'w').write(page('Which ball wins?', IQ, svg1, [('A', RED), ('B', BLUE), ('C', YEL)]))

# ---- 2. Which rolls down first? (moment of inertia)
svg2 = ''
objs = [('ring', RED), ('ball', BLUE), ('disc', YEL)]
for i, (kind, c) in enumerate(objs):
    y0 = 590 + i*215; x0, x1 = 150, 900; y1 = y0 + 170; r = 42
    ang = math.atan2(y1-y0, x1-x0); nx, ny = math.sin(ang), -math.cos(ang)
    svg2 += f'<line x1="{x0}" y1="{y0}" x2="{x1}" y2="{y1}" stroke="#fff" stroke-width="6" opacity="0.8"/>'
    cx, cy = x0 + 70 + nx*r, y0 + 70*math.tan(ang) + ny*r
    if kind == 'ring':
        svg2 += f'<circle cx="{cx}" cy="{cy}" r="{r-8}" fill="none" stroke="{c}" stroke-width="16"/>'
    elif kind == 'ball':
        svg2 += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>'
    else:
        svg2 += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/><circle cx="{cx}" cy="{cy}" r="{r*0.55}" fill="none" stroke="#0E0E12" stroke-width="5"/><circle cx="{cx}" cy="{cy}" r="6" fill="#0E0E12"/>'
    svg2 += f'<line x1="{cx}" y1="{cy}" x2="{cx}" y2="{cy-r+4}" stroke="#0E0E12" stroke-width="5"/>' if kind != 'ring' else f'<line x1="{cx}" y1="{cy-r+16}" x2="{cx}" y2="{cy-r}" stroke="#fff" stroke-width="5"/>'
    svg2 += lbl(cx-90, cy-10, 'ABC'[i], c)
    svg2 += f'<text x="{cx+80}" y="{cy-30}" font-family="I" font-weight="700" font-size="40" fill="#cfcfd8">{ {"ring":"hollow ring","ball":"solid ball","disc":"solid disc"}[kind] }</text>'
svg2 += '<line x1="880" y1="560" x2="880" y2="1220" stroke="#fff" stroke-width="6" stroke-dasharray="14 10"/><text x="880" y="540" font-family="I" font-weight="900" font-size="40" text-anchor="middle" fill="#fff">FINISH</text>'
svg2 += '<text x="540" y="1205" font-family="I" font-weight="700" font-size="34" text-anchor="middle" fill="#777784">same mass · same size</text>'
open('m2.html', 'w').write(page('Which rolls down first?', IQ, svg2, [('A', RED), ('B', BLUE), ('C', YEL)]))

# ---- 3. Cut the string: where does it fly? (circular motion, seen from above)
P, R = (430, 760), 210
B = (P[0], P[1]+R)                       # ball at the bottom, moving right (counter-clockwise on screen)
svg3 = f'<circle cx="{P[0]}" cy="{P[1]}" r="{R}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 14" opacity="0.5"/>'
svg3 += f'<line x1="{P[0]}" y1="{P[1]}" x2="{B[0]}" y2="{B[1]}" stroke="#fff" stroke-width="5"/>'
svg3 += f'<circle cx="{P[0]}" cy="{P[1]}" r="14" fill="#fff"/>'
arr = [(P[0]+(R+46)*math.cos(math.radians(d)), P[1]+(R+46)*math.sin(math.radians(d))) for d in range(-40, -141, -5)]
svg3 += f'<path d="{path(arr)}" fill="none" stroke="#9a9aa8" stroke-width="5"/>'
e, e2 = arr[-1], arr[-2]; ux, uy = e[0]-e2[0], e[1]-e2[1]; n = math.hypot(ux, uy); ux, uy = ux/n, uy/n
svg3 += f'<polygon points="{e[0]+ux*24},{e[1]+uy*24} {e[0]-uy*14},{e[1]+ux*14} {e[0]+uy*14},{e[1]-ux*14}" fill="#9a9aa8"/>'
mx, my = P[0], P[1]+R*0.5
svg3 += f'<g transform="translate({mx-4},{my}) rotate(-90)"><circle cx="-24" cy="36" r="14" fill="none" stroke="#fff" stroke-width="6"/><circle cx="24" cy="36" r="14" fill="none" stroke="#fff" stroke-width="6"/><line x1="-16" y1="24" x2="20" y2="-34" stroke="#fff" stroke-width="7" stroke-linecap="round"/><line x1="16" y1="24" x2="-20" y2="-34" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>'
optA = [B, (B[0]+460, B[1])]
optB = [B, (B[0], B[1]+230)]
optC = [(P[0]+(R+i*7)*math.cos(math.radians(90-i*3.2)), P[1]+(R+i*7)*math.sin(math.radians(90-i*3.2))) for i in range(0, 34)]
for pts, c in [(optA, RED), (optB, BLUE), (optC, YEL)]:
    svg3 += f'<path d="{path(pts)}" fill="none" stroke="{c}" stroke-width="7" stroke-dasharray="20 14" stroke-linecap="round"/>'
svg3 += f'<circle cx="{B[0]}" cy="{B[1]}" r="30" fill="#fff"/>'
svg3 += lbl(optA[1][0]+10, optA[1][1]-50, 'A', RED) + lbl(optB[1][0]-60, optB[1][1]-10, 'B', BLUE) + lbl(optC[-1][0]+50, optC[-1][1]-20, 'C', YEL)
svg3 += '<text x="540" y="500" font-family="I" font-weight="700" font-size="34" text-anchor="middle" fill="#777784">seen from above</text>'
open('m3.html', 'w').write(page('Cut it. Where does it fly?', IQ, svg3, [('A', RED), ('B', BLUE), ('C', YEL)]))
