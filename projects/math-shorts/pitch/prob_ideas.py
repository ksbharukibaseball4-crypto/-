# Mockups: chaos game (Sierpinski) / DLA crystal / random-walk threads. All computed for real.
import math, random
import numpy as np
exec(open('gravity.py').read().split('# ---------- 1.')[0])

# 1. chaos game: jump halfway to a random corner -> Sierpinski triangle
random.seed(1); cx, cy, R = 540, 960, 430
V = [(cx + R * math.cos(-math.pi / 2 + k * 2 * math.pi / 3), cy + 40 + R * math.sin(-math.pi / 2 + k * 2 * math.pi / 3)) for k in range(3)]
b = ''.join(star(x, y, flow(k / 2), 6, 26) for k, (x, y) in enumerate(V))
x, y = cx, cy; pts = []
for i in range(14000):
    k = random.randrange(3); x, y = (x + V[k][0]) / 2, (y + V[k][1]) / 2
    if i > 10: pts.append((x, y, k))
b += ''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1.1" fill="{flow(k/2)}" opacity="0.8"/>' for x, y, k in pts)
# last jump drawn
x0, y0, _ = pts[-2]; x1, y1, k = pts[-1]
b += f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{V[k][0]:.1f}" y2="{V[k][1]:.1f}" stroke="{INK}" stroke-width="1" opacity="0.25" stroke-dasharray="3 5"/>' + star(x1, y1, '#fff', 4, 14)
open('p1.html', 'w').write(page(b, 'Pick a corner', 'RANDOM JUMPS · HIDDEN ORDER'))

# 2. DLA: random walkers stick to a seed -> frost crystal
rng = np.random.default_rng(3); S = 601; c0 = S // 2; grid = np.zeros((S, S), bool); grid[c0, c0] = True
order = [(c0, c0, 0)]; rmax = 1; n = 0
moves = np.array([(1, 0), (-1, 0), (0, 1), (0, -1)])
while n < 4000:
    a = rng.random() * 2 * math.pi; r0 = rmax + 3
    px, py = int(c0 + r0 * math.cos(a)), int(c0 + r0 * math.sin(a))
    while True:
        mv = moves[rng.integers(4)]; px += mv[0]; py += mv[1]
        d = math.hypot(px - c0, py - c0)
        if d > 2 * rmax + 20 or px < 1 or py < 1 or px > S - 2 or py > S - 2: break
        if grid[px + 1, py] or grid[px - 1, py] or grid[px, py + 1] or grid[px, py - 1]:
            grid[px, py] = True; n += 1; order.append((px, py, n)); rmax = max(rmax, d); break
sc = 2.6; b = ''
for px, py, k in order:
    b += f'<circle cx="{540 + (px - c0) * sc:.1f}" cy="{960 + (py - c0) * sc:.1f}" r="1.6" fill="{flow(min(1, math.hypot(px-c0, py-c0) / rmax))}" opacity="0.9"/>'
b = f'<g filter="url(#g)">{b}</g>' + star(540, 960, flow(0), 5, 30)
open('p2.html', 'w').write(page(b, 'Random wandering', 'GROWS LIKE FROST'))

# 3. random-walk threads: 160 walkers stepping down, left or right at random
random.seed(5); b = ''; X0, Y0, STEPS, DX, DY = 540, 560, 64, 9, 11.5
ends = []
for w in range(160):
    x = 0; pts = [(X0, Y0)]
    for s in range(STEPS):
        x += random.choice((-1, 1)); pts.append((X0 + x * DX, Y0 + (s + 1) * DY))
    ends.append(x)
    b += f'<path d="{path(pts)}" fill="none" stroke="{flow(0.5 + x / 30)}" stroke-width="1.2" opacity="0.22"/>'
hist = {}
for e in ends: hist[e] = hist.get(e, 0) + 1
yb = Y0 + STEPS * DY + 20
for e, c in hist.items(): b += f'<rect x="{X0 + e * DX - 7:.1f}" y="{yb}" width="14" height="{c * 9}" rx="3" fill="{flow(0.5 + e / 30)}" opacity="0.75"/>'
b += star(X0, Y0, '#fff', 6, 30)
open('p3.html', 'w').write(page(b, 'Left or right', 'EVERY PATH DIFFERENT').replace('top:1420px', 'top:1560px'))
