# Mockups: metronomes sync / shaken jar of nuts / sand pile angle.
import math, random
exec(open('gravity.py').read().split('# ---------- 1.')[0])

# 1. five metronomes on a board, now in sync; phase strip below shows them merging
b = ''; BY = 1130
b += f'<line x1="150" y1="{BY}" x2="930" y2="{BY}" stroke="{INK}" stroke-width="3" opacity="0.5"/>'
for k in range(-1, 2): b += f'<circle cx="{540 + k*300}" cy="{BY+14}" r="9" fill="none" stroke="{INK}" stroke-width="1.5" opacity="0.35"/>'
th = 0.32
for i in range(5):
    x = 210 + i * 165; col = flow(i / 4)
    b += f'<path d="M{x-50} {BY} L{x-26} {BY-260} L{x+26} {BY-260} L{x+50} {BY} Z" fill="none" stroke="{INK}" stroke-width="1.5" opacity="0.35"/>'
    px, py = x, BY - 40
    for g in range(6):  # ghosts of the swing
        a = th * (1 - g * 0.12); ex, ey = px + 230 * math.sin(a), py - 230 * math.cos(a)
        b += f'<line x1="{px}" y1="{py}" x2="{ex:.1f}" y2="{ey:.1f}" stroke="{col}" stroke-width="{3 if g == 0 else 2}" opacity="{0.95 if g == 0 else 0.14 - g*0.015:.2f}" stroke-linecap="round"/>'
    ex, ey = px + 230 * math.sin(th), py - 230 * math.cos(th)
    b += star(px + 150 * math.sin(th), py - 150 * math.cos(th), col, 6, 18)
    b += f'<circle cx="{ex:.1f}" cy="{ey:.1f}" r="5" fill="#fff" opacity="0.8"/>'
# phase strip: five sine traces converging
random.seed(2); ph = [random.uniform(0, 2*math.pi) for _ in range(5)]
for i in range(5):
    pts = []
    for k in range(301):
        u = k / 300; p = ph[i] * (1 - u) ** 2.2
        pts.append((140 + 800 * u, 1280 + 34 * math.sin(2 * math.pi * 7 * u + p)))
    b += f'<path d="{path(pts)}" fill="none" stroke="{flow(i/4)}" stroke-width="1.6" opacity="0.6"/>'
open('day1.html', 'w').write(page(b, 'Five metronomes', 'LEFT ALONE · THEY AGREE').replace('top:1420px', 'top:1380px'))

# 2. shaken jar: small grains below, big ones risen to the top
random.seed(4); b = ''; JX0, JX1, JY0, JY1 = 300, 780, 640, 1300
b += f'<path d="M{JX0} {JY0-40} L{JX0} {JY1-30} Q{JX0} {JY1} {JX0+30} {JY1} L{JX1-30} {JY1} Q{JX1} {JY1} {JX1} {JY1-30} L{JX1} {JY0-40}" fill="none" stroke="{INK}" stroke-width="2" opacity="0.45"/>'
b += f'<line x1="{JX0-14}" y1="{JY0-40}" x2="{JX1+14}" y2="{JY0-40}" stroke="{INK}" stroke-width="2" opacity="0.25"/>'
r = 11; top = JY0 + 150; big = [(380, top - 20), (470, top - 30), (565, top - 15), (665, top - 28), (430, top + 60), (615, top + 55)]
y = JY1 - r - 3; row = 0
while y > top - 10:
    x = JX0 + r + 3 + (row % 2) * r
    while x < JX1 - r - 2:
        xx, yy = x + random.uniform(-1.5, 1.5), y + random.uniform(-1.5, 1.5)
        if all(math.hypot(xx - bx, yy - by) > 44 + r for bx, by in big):
            b += f'<circle cx="{xx:.1f}" cy="{yy:.1f}" r="{r-1.5}" fill="none" stroke="{flow(0.9)}" stroke-width="1.6" opacity="0.55"/>'
        x += 2 * r
    y -= r * 1.75; row += 1
for k, (bx, by) in enumerate(big):
    b += f'<path d="M{bx} {by+60} L{bx} {by+300}" stroke="{flow(0)}" stroke-width="2" opacity="0.18" stroke-dasharray="2 8"/>'
    b += f'<circle cx="{bx}" cy="{by}" r="40" fill="{flow(0)}" opacity="0.25" filter="url(#halo)"/><circle cx="{bx}" cy="{by}" r="40" fill="none" stroke="{flow(0)}" stroke-width="2.5" filter="url(#g)"/>'
for s in (-1, 1): b += f'<path d="M{540 + s*330} 900 l{s*24} -14 m{-s*24} 14 l{s*24} 14" stroke="{INK}" stroke-width="2" fill="none" opacity="0.4"/>'
open('day2.html', 'w').write(page(b, 'Shake the jar', 'THE BIG ONES RISE'))

# 3. sand pile: grains from one point, slope always the same (earlier piles as ghosts)
random.seed(8); b = ''; G = 1300; A = math.radians(33); SX = 540
for H in ():
    w = H / math.tan(A); b += f'<path d="M{SX-w:.1f} {G} L{SX} {G-H} L{SX+w:.1f} {G}" fill="none" stroke="{INK}" stroke-width="1" opacity="{0.12 + H/2000:.2f}" stroke-dasharray="4 6"/>'
H = 280; w = H / math.tan(A)
for k in range(3800):
    x = SX + random.uniform(-w, w); hmax = (w - abs(x - SX)) * math.tan(A); y = G - random.random() ** 0.8 * hmax
    b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2.2" fill="{flow(0.15 + 0.7*(G-y)/H)}" opacity="0.8"/>'
for k in range(40):  # falling stream
    y = 560 + k * 12 + random.uniform(-4, 4); b += f'<circle cx="{SX + random.uniform(-3, 3):.1f}" cy="{y:.1f}" r="2.2" fill="{INK}" opacity="0.7"/>'
for k in range(10):  # grains rolling down the slope
    s = random.choice((-1, 1)); d = random.uniform(40, w - 30); x = SX + s * d; y = G - (w - d) * math.tan(A) - 6
    b += star(x, y, flow(0.5), 2.6, 10)
for sgn in (-1, 1):
    x0 = SX + sgn * w; b += f'<path d="M{x0 - sgn*90:.1f} {G} A90 90 0 0 {1 if sgn < 0 else 0} {x0 - sgn*90*math.cos(A):.1f} {G - 90*math.sin(A):.1f}" fill="none" stroke="{flow(0)}" stroke-width="2" opacity="0.8" filter="url(#g)"/>'
b += f'<line x1="40" y1="{G}" x2="1040" y2="{G}" stroke="{INK}" stroke-width="1.5" opacity="0.35"/>'
open('day3.html', 'w').write(page(b, 'Falling sand', 'ALWAYS THE SAME SLOPE'))
