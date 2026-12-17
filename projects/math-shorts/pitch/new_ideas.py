# Three new ideas: times-two circle / golden-angle sunflower / pendulum wave
import math
from gravity import page, flow, INK, star
GOLD = '#E8C77A'

# 1. times table on a circle: join i -> 2i (mod N)
N, CX, CY, R = 240, 540, 930, 410
pt = lambda i: (CX + R * math.cos(2 * math.pi * i / N - math.pi / 2), CY + R * math.sin(2 * math.pi * i / N - math.pi / 2))
b = f'<circle cx="{CX}" cy="{CY}" r="{R}" fill="none" stroke="{INK}" stroke-width="1.2" opacity="0.3"/>'
for i in range(N):
    a, c = pt(i), pt((2 * i) % N)
    b += f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{c[0]:.1f}" y2="{c[1]:.1f}" stroke="{flow(abs(i / N * 2 - 1))}" stroke-width="1.1" opacity="0.55"/>'
for i in range(0, N, 2):
    x, y = pt(i); b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1.8" fill="{INK}" opacity="0.6"/>'
open('n1.html', 'w').write(page(b, 'Times two', 'JOIN EACH NUMBER TO ITS DOUBLE'))

# 2. golden angle: seed n at angle n * 137.508 deg, radius ~ sqrt(n)
b = ''; CY = 930
for n in range(1, 1100):
    r = 12.8 * math.sqrt(n); a = n * 137.50776 * math.pi / 180
    x, y = 540 + r * math.cos(a), CY + r * math.sin(a)
    if r > 430: break
    s = 2.2 + 5.5 * (r / 430)
    b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{s:.1f}" fill="{flow(abs(((n * 8) % 21) / 10.5 - 1))}" opacity="0.92"/>'
b += f'<circle cx="540" cy="{CY}" r="40" fill="{GOLD}" opacity="0.25" filter="url(#halo)"/>'
open('n2.html', 'w').write(page(b, 'The golden angle', 'TURN 137.5° · PLACE A SEED · REPEAT'))

# 3. pendulum wave: 15 real pendulums, periods 60/(51+i) s, seen slightly from above
b = ''; g = 9.81; S = 2100; t = 7.4; th0 = 0.32; X0, DX, TOP = 170, 52.8, 470
b += f'<line x1="{X0 - 40}" y1="{TOP}" x2="{X0 + 14 * DX + 40}" y2="{TOP}" stroke="{INK}" stroke-width="3" opacity="0.6"/>'
bobs = []
for i in range(15):
    T = 60 / (51 + i); L = g * (T / (2 * math.pi)) ** 2 * S
    th = th0 * math.cos(2 * math.pi * t / T)
    z = L * math.sin(th); x = X0 + i * DX; y = TOP + L * math.cos(th) * 0.92 + z * 0.42
    bobs.append((x, y, 14 + z / 60, i))
    b += f'<line x1="{x}" y1="{TOP}" x2="{x:.1f}" y2="{y:.1f}" stroke="{INK}" stroke-width="1.1" opacity="0.4"/>'
    # faint arc of its swing
    arc = [(x, TOP + L * math.cos(a) * 0.92 + L * math.sin(a) * 0.42) for a in [th0 * (k / 20 * 2 - 1) for k in range(21)]]
    b += '<path d="M' + ' L'.join(f'{p[0]:.1f} {p[1]:.1f}' for p in arc) + f'" fill="none" stroke="{flow(i / 14)}" stroke-width="2" opacity="0.18"/>'
b += '<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y, _, _ in bobs) + f'" fill="none" stroke="{GOLD}" stroke-width="1" opacity="0.25" stroke-dasharray="3 6"/>'
for x, y, r, i in bobs: b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r * 2.2:.1f}" fill="{flow(i / 14)}" opacity="0.3" filter="url(#halo)"/><circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{flow(i / 14)}" filter="url(#g)"/>'
open('n3.html', 'w').write(page(b, 'Fifteen pendulums', 'DIFFERENT LENGTHS · ONE WAVE'))
