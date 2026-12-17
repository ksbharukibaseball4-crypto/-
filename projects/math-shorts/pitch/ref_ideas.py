# Mockups: (1) sieve arcs -> primes, (2) a moon made of letters
import math, random
from gravity import page, flow, INK, star
GOLD = '#E8C77A'

# ---------- 1. hops from every number: where no arc lands = prime ----------
N, X, Y0, DY = 29, 230, 1370, 31
yy = lambda n: Y0 - (n - 2) * DY
hit = set()
b = f'<line x1="{X}" y1="{yy(1)+20}" x2="{X}" y2="{yy(N)-30}" stroke="{INK}" stroke-width="1.5" opacity="0.35"/>'
arcs = ''
for p, col in [(2, flow(1)), (3, flow(0.75)), (5, flow(0.5)), (7, flow(0.2))]:
    k = 2 * p
    for a in range(p, N + 1 - p, p):
        r = p * DY / 2
        arcs += f'<path d="M{X} {yy(a)} A{r*4.6} {r} 0 0 0 {X} {yy(a+p)}" fill="none" stroke="{col}" stroke-width="1.8" opacity="0.55"/>'
        hit.add(a + p)
b += arcs
# a ball mid-hop on 7's arc 14 -> 21
r = 7 * DY / 2; cy = (yy(14) + yy(21)) / 2; th = math.radians(55)
b += star(X + 4.6 * r * math.sin(th), cy + r * math.cos(th), GOLD, 6, 24)
for n in range(1, N + 1):
    pr = n >= 2 and n not in hit
    if pr: b += f'<circle cx="{X}" cy="{yy(n)}" r="22" fill="{GOLD}" opacity="0.35" filter="url(#halo)"/><circle cx="{X}" cy="{yy(n)}" r="7" fill="#fff" filter="url(#g)"/>'
    else: b += f'<circle cx="{X}" cy="{yy(n)}" r="3" fill="{INK}" opacity="0.4"/>'
    b += f'<text x="{X-34}" y="{yy(n)+9}" text-anchor="end" font-family="C" font-size="{26 if pr else 22}" fill="{GOLD if pr else INK}" opacity="{0.95 if pr else 0.35}">{n}</text>'
open('ref1.html', 'w').write(page(b, 'Where no arc lands', 'THE PRIMES'))

# ---------- 2. moon of letters ----------
random.seed(3)
RAMP = " .,:;-=+*%#@"
CW, CH, R, CX, CY = 13, 22, 350, 540, 900
craters = [(random.uniform(-.8, .8), random.uniform(-.8, .8), random.uniform(.06, .22)) for _ in range(26)]
L = (0.75, -0.35, 0.56)  # light from upper right -> waxing gibbous
txt = ''
for row in range(int((CY - R - 40) / CH), int((CY + R + 40) / CH) + 1):
    for col in range(0, 1080 // CW):
        x, y = (col * CW + CW / 2 - CX) / R, (row * CH + CH / 2 - CY) / R
        d = x * x + y * y
        if d > 1: continue
        z = math.sqrt(1 - d)
        lum = max(0, x * L[0] + y * L[1] + z * L[2])
        for cx, cy, cr in craters:
            q = math.hypot(x - cx, y - cy) / cr
            if q < 1: lum *= 0.72 + 0.28 * q * q
            elif q < 1.25: lum *= 1.12
        lum = max(0.09, min(1, lum ** 0.8))
        i = int(lum * (len(RAMP) - 1) + random.random() * 0.6)
        ch = RAMP[min(i, len(RAMP) - 1)]
        if ch == ' ': continue
        ch = {'<': '&lt;', '&': '&amp;'}.get(ch, ch)
        txt += f'<text x="{col*CW}" y="{row*CH+CH-7}" fill="{flow(0.6 - 0.6*lum)}" opacity="{0.25+0.75*lum:.2f}">{ch}</text>'
sky = ''.join(f'<text x="{random.randint(0,1060)}" y="{random.choice(list(range(470,520))+list(range(1330,1400)))if False else random.randint(450,1400)}" fill="{INK}" opacity="{random.uniform(.15,.45):.2f}">{random.choice(".+*·")}</text>' for _ in range(70))
b = f'<circle cx="{CX}" cy="{CY}" r="{R+40}" fill="{flow(0.5)}" opacity="0.06" filter="url(#halo)"/><g font-family="DejaVu Sans Mono, monospace" font-size="20">{sky}{txt}</g>'
open('ref2.html', 'w').write(page(b, 'Moon of letters', 'TWENTY NINE NIGHTS'))
