# Mockups: random rain -> pi / birthday 23 / milk in coffee (random walk).
import math, random
src = open('gravity.py').read().split('# ---------- 1.')[0]; exec(src)
def page2(body, title, cap, big=''):
    h = page(body, title, cap)
    if big: h = h.replace('<div class="c">', f'<div style="position:absolute;top:1330px;width:1080px;text-align:center;font-family:C;font-weight:600;font-size:84px;letter-spacing:6px;color:{INK}">{big}</div><div class="c" style="top:1470px">')
    return h

# 1. rain -> pi
random.seed(225); L, X0, Y0 = 720, 180, 560; R = L / 2; cx, cy = X0 + R, Y0 + R
b = f'<rect x="{X0}" y="{Y0}" width="{L}" height="{L}" fill="none" stroke="{INK}" stroke-width="1.2" opacity="0.3"/>'
b += f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="{flow(0)}" stroke-width="1.5" opacity="0.5"/>'
n = 3000; inside = 0; drops = ''
for k in range(n):
    x, y = X0 + random.random() * L, Y0 + random.random() * L
    ins = math.hypot(x - cx, y - cy) < R; inside += ins
    drops += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2.2" fill="{flow(0.05) if ins else flow(1)}" opacity="{0.75 if ins else 0.45}"/>'
b += drops
for k in range(5):  # newest drops: ripples
    x, y = X0 + random.random() * L, Y0 + random.random() * L
    for j in range(3): b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{8 + 14 * j + 6 * k}" fill="none" stroke="{INK}" stroke-width="1.2" opacity="{0.5 - 0.15 * j}"/>'
    b += star(x, y, flow(0.5), 4, 16)
est = 4 * inside / n
open('rnd1.html', 'w').write(page2(b, 'Random rain', f'{n} DROPS · YET π', f'{est:.4f}'))

# 2. birthdays: 23 people on a 365-day ring, one shared day
for seed in range(200):
    random.seed(seed); days = [random.randrange(365) for _ in range(23)]
    if len(set(days)) == 22: break
cx, cy, R = 540, 940, 380; b = ''
ang = lambda d: -math.pi / 2 + 2 * math.pi * d / 365
for d in range(365):
    a = ang(d); r0 = R - (10 if d in (0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334) else 4)
    b += f'<line x1="{cx+r0*math.cos(a):.1f}" y1="{cy+r0*math.sin(a):.1f}" x2="{cx+R*math.cos(a):.1f}" y2="{cy+R*math.sin(a):.1f}" stroke="{INK}" stroke-width="1" opacity="0.22"/>'
dup = [d for d in days if days.count(d) > 1][0]
for i, d in enumerate(days):
    a = ang(d); r = R - 40
    if d == dup: continue
    b += f'<circle cx="{cx+r*math.cos(a):.1f}" cy="{cy+r*math.sin(a):.1f}" r="7" fill="{flow(0.5+0.5*i/22)}" opacity="0.85" filter="url(#g)"/>'
a = ang(dup)
for k, r in enumerate((R - 40, R - 72)): b += star(cx + r * math.cos(a), cy + r * math.sin(a), flow(0), 9, 36)
b += f'<line x1="{cx}" y1="{cy}" x2="{cx+(R-90)*math.cos(a):.1f}" y2="{cy+(R-90)*math.sin(a):.1f}" stroke="{flow(0)}" stroke-width="1.2" opacity="0.35"/>'
b += f'<text x="{cx}" y="{cy-10}" font-family="C" font-weight="600" font-size="120" fill="{INK}" text-anchor="middle">23</text><text x="{cx}" y="{cy+50}" font-family="C" font-size="28" letter-spacing="10" fill="{INK}" opacity="0.6" text-anchor="middle">PEOPLE</text>'
open('rnd2.html', 'w').write(page2(b, 'Same birthday?', 'IN HALF OF ALL ROOMS', '50%'))

# 3. milk in coffee: 700 random walkers from the centre
random.seed(5); cx, cy, R = 540, 940, 420
b = f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="{INK}" stroke-width="1.5" opacity="0.3"/><circle cx="{cx}" cy="{cy}" r="{R+18}" fill="none" stroke="{INK}" stroke-width="1" opacity="0.12"/>'
dots = ''
for i in range(2600):
    x = y = 0.0; path = []
    for s in range(400):
        a = random.random() * 2 * math.pi; x += 7 * math.cos(a); y += 7 * math.sin(a); path.append((cx + x, cy + y))
    r = math.hypot(x, y); col = flow(min(1, r / 300))
    if False: b += f'<path d="{"M" + " L".join(f"{p:.1f} {q:.1f}" for p, q in path)}" fill="none" stroke="{col}" stroke-width="1" opacity="0.35"/>'
    dots += f'<circle cx="{cx+x:.1f}" cy="{cy+y:.1f}" r="2" fill="{col}" opacity="0.7"/>'
b += dots + f'<circle cx="{cx}" cy="{cy}" r="150" fill="none" stroke="{flow(0)}" stroke-width="1" opacity="0.25" stroke-dasharray="3 7"/>'
open('rnd3.html', 'w').write(page2(b, 'A drop of milk', 'EVERY GRAIN LOST · STILL ROUND'))
