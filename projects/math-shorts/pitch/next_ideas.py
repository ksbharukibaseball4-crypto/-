# Next ideas: double pendulums / Collatz coral / fountain
import math
import numpy as np
from gravity import page, flow, INK, star
GOLD = '#E8C77A'

# 1. 160 double pendulums released 0.00001 rad apart (real equations, RK4)
def deriv(s):
    t1, t2, w1, w2 = s; d = t1 - t2; g = 9.81
    den = 3 - np.cos(2 * d)
    a1 = (-3 * g * np.sin(t1) - g * np.sin(t1 - 2 * t2) - 2 * np.sin(d) * (w2 ** 2 + w1 ** 2 * np.cos(d))) / den
    a2 = (2 * np.sin(d) * (2 * w1 ** 2 + 2 * g * np.cos(t1) + w2 ** 2 * np.cos(d))) / den
    return np.array([w1, w2, a1, a2])
M = 160; S = np.zeros((4, M)); S[0] = 2.6 + 1e-5 * np.arange(M); S[1] = 2.6
dt = 0.002
for _ in range(int(9.0 / dt)):
    k1 = deriv(S); k2 = deriv(S + dt / 2 * k1); k3 = deriv(S + dt / 2 * k2); k4 = deriv(S + dt * k3); S += dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
CX, CY, L = 540, 820, 230
b = ''
for i in range(M):
    t1, t2 = S[0, i], S[1, i]
    x1, y1 = CX + L * math.sin(t1), CY + L * math.cos(t1); x2, y2 = x1 + L * math.sin(t2), y1 + L * math.cos(t2)
    c = flow(i / (M - 1))
    b += f'<path d="M{CX} {CY} L{x1:.1f} {y1:.1f} L{x2:.1f} {y2:.1f}" fill="none" stroke="{c}" stroke-width="1.6" opacity="0.45"/><circle cx="{x2:.1f}" cy="{y2:.1f}" r="3.2" fill="{c}" filter="url(#g)"/>'
b += f'<circle cx="{CX}" cy="{CY}" r="5" fill="{INK}"/>'
open('q1.html', 'w').write(page(b, 'One hundred sixty', 'SAME START · ONE HUNDRED-THOUSANDTH APART'))

# 2. Collatz coral: every number's path back to 1, bending one way on halving, the other way on 3n+1
b = ''; E, O, SEG = 0.17, -0.31, 5.2
seen = {}
for n in range(2, 4000):
    seq = [n]
    while seq[-1] != 1: x = seq[-1]; seq.append(x // 2 if x % 2 == 0 else 3 * x + 1)
    seq.reverse()
    x, y, a, pts = 540.0, 1450.0, -math.pi / 2, [(540.0, 1450.0)]
    for v in seq[1:]:
        a += E if v % 2 == 0 else O
        x += SEG * math.cos(a); y += SEG * math.sin(a); pts.append((x, y))
    key = (round(pts[-1][0]), round(pts[-1][1]))
    b += '<path d="M' + ' L'.join(f'{p[0]:.1f} {p[1]:.1f}' for p in pts) + f'" fill="none" stroke="{flow(min(1, len(seq) / 120))}" stroke-width="0.9" opacity="0.10"/>'
open('q2.html', 'w').write(page(b, 'Back to one', 'HALVE IT · OR TRIPLE IT AND ADD ONE').replace('top:1420px', 'top:1500px'))

# 3. fountain: drops leave one nozzle at the same speed in every direction; gravity bends each into a parabola
b = ''; g, v, X0, Y0, SC = 9.81, 4.2, 540, 1380, 115
for k in range(41):
    th = math.radians(12 + 156 * k / 40); vx, vy = v * math.cos(th), v * math.sin(th)
    T = 2 * vy / g * 1.25
    pts = [(X0 + SC * vx * tt, Y0 - SC * (vy * tt - g * tt * tt / 2)) for tt in np.linspace(0, T, 60)]
    pts = [p for p in pts if p[1] <= Y0 + 60]
    c = flow(abs(k / 40 * 2 - 1))
    b += '<path d="M' + ' L'.join(f'{p[0]:.1f} {p[1]:.1f}' for p in pts) + f'" fill="none" stroke="{c}" stroke-width="1.3" opacity="0.4"/>'
    for j, tt in enumerate(np.linspace(0.1, T * 0.95, 7)):
        x, y = X0 + SC * vx * tt, Y0 - SC * (vy * tt - g * tt * tt / 2)
        if y <= Y0 + 60: b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2.6" fill="{c}" opacity="0.85" filter="url(#g)"/>'
env = [(X0 + SC * xx, Y0 - SC * (v * v / (2 * g) - g * xx * xx / (2 * v * v))) for xx in np.linspace(-v * v / g, v * v / g, 80)]
b += '<path d="M' + ' L'.join(f'{p[0]:.1f} {p[1]:.1f}' for p in env) + f'" fill="none" stroke="{GOLD}" stroke-width="2.2" opacity="0.8" filter="url(#g)"/>'
b += star(X0, Y0, '#fff', 6, 30)
open('q3.html', 'w').write(page(b, 'The fountain', 'SAME SPEED · EVERY DIRECTION').replace('top:1420px', 'top:1500px'))
