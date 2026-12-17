# Three "never seen" ideas: star bug / light jellyfish / silk of an attractor
import math, random, base64, io
import numpy as np
from PIL import Image
from gravity import page, flow, INK, star
GOLD = '#E8C77A'
random.seed(5)

# ---------- 1. star bug (top view): a spine of stars, 8 two-joint legs solved by IK, footprints left as a constellation ----------
def ik(hip, foot, l1, l2, bend):
    dx, dy = foot[0] - hip[0], foot[1] - hip[1]; d = min(math.hypot(dx, dy), l1 + l2 - 1e-3)
    a = math.atan2(dy, dx); c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d); c = max(-1, min(1, c))
    k = a + bend * math.acos(c); return (hip[0] + l1 * math.cos(k), hip[1] + l1 * math.sin(k))
b = ''
H0 = math.radians(-90); hx0, hy0 = 540, 860
rot = lambda a, r: (r * math.cos(a), r * math.sin(a))
spine = [(hx0 - j * 42 * math.cos(H0), hy0 - j * 42 * math.sin(H0)) for j in range(6)]
ANG = [38, 78, 112, 150]
# footprints: the walker came up from the bottom; every leg left a print each stride
for li, ang in enumerate(ANG):
    for side in (-1, 1):
        prev = None
        for st in range(1, 9):
            back = st * 95 + (li % 2) * 47 * (1 if side > 0 else -1) + 30
            j = li + 1; hx, hy = spine[j][0], spine[j][1] + back
            dx, dy = rot(H0 + side * math.radians(ang), 200)
            x, y = hx + dx, hy + dy
            if y > 1480: break
            age = st / 9
            b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{3.2 - 1.8 * age:.1f}" fill="{flow(li / 3)}" opacity="{0.85 - 0.7 * age:.2f}" filter="url(#g)"/>'
            if prev: b += f'<line x1="{prev[0]:.1f}" y1="{prev[1]:.1f}" x2="{x:.1f}" y2="{y:.1f}" stroke="{flow(li / 3)}" stroke-width="0.9" opacity="{0.3 - 0.25 * age:.2f}"/>'
            prev = (x, y)
for li, ang in enumerate(ANG):
    for side in (-1, 1):
        j = li + 1; hip = spine[j]; dx, dy = rot(H0 + side * math.radians(ang), 200 + (12 if li % 2 else -12))
        foot = (hip[0] + dx, hip[1] + dy); mx, my = (hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2; px, py = -(foot[1] - hip[1]), foot[0] - hip[0]; pn = math.hypot(px, py); px, py = px / pn, py / pn
        if py > 0: px, py = -px, -py
        knee = (mx + px * 38 + side * 10, my + py * 38)
        c = flow(li / 3)
        b += f'<path d="M{hip[0]:.1f} {hip[1]:.1f} L{knee[0]:.1f} {knee[1]:.1f} L{foot[0]:.1f} {foot[1]:.1f}" fill="none" stroke="{c}" stroke-width="2" opacity="0.85" filter="url(#g)"/>'
        b += f'<circle cx="{knee[0]:.1f}" cy="{knee[1]:.1f}" r="4" fill="{c}" filter="url(#g)"/>'
        b += f'<circle cx="{foot[0]:.1f}" cy="{foot[1]:.1f}" r="5" fill="#fff" filter="url(#g)"/>'
        if li in (1, 3) and side == 1 or li in (0, 2) and side == -1:
            for rr, op in ((18, 0.5), (36, 0.28), (58, 0.12)): b += f'<circle cx="{foot[0]:.1f}" cy="{foot[1]:.1f}" r="{rr}" fill="none" stroke="{GOLD}" stroke-width="1.3" opacity="{op}"/>'
b += '<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in spine) + f'" fill="none" stroke="{GOLD}" stroke-width="3" opacity="0.8" filter="url(#g)"/>'
for j, (x, y) in enumerate(spine): b += star(x, y, GOLD if j < 2 else flow(j / 6), 11 - j, 34 - 3 * j)
open('w1.html', 'w').write(page(b, 'The star walker', 'EVERY STEP STAYS IN THE SKY').replace('top:1420px', 'top:1560px'))

# ---------- 2. light jellyfish: bell of beads, ribs, long trailing tentacles with a pulse of light running down ----------
b = ''; CX, CY, RB = 540, 760, 220
bell = []
for k in range(61):
    a = math.pi + math.pi * k / 60; r = RB * (1 + 0.035 * math.sin(8 * a))
    bell.append((CX + r * math.cos(a), CY + 1.05 * r * math.sin(a)))
b += '<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in bell) + f' Q{CX} {CY + 70} {bell[0][0]:.1f} {bell[0][1]:.1f}" fill="{flow(1)}" fill-opacity="0.06" stroke="{flow(0.8)}" stroke-width="2.2" opacity="0.9" filter="url(#g)"/>'
for k in range(1, 12):
    a = math.pi + math.pi * k / 12; ex, ey = CX + RB * 0.98 * math.cos(a), CY + 1.05 * RB * 0.98 * math.sin(a)
    b += f'<path d="M{CX} {CY - 225} Q{(CX + ex) / 2:.1f} {(CY - 225 + ey) / 2 - 10:.1f} {ex:.1f} {ey:.1f}" fill="none" stroke="{flow(0.7)}" stroke-width="1" opacity="0.35"/>'
for k in range(28):
    x0 = CX - RB * 0.95 + 2 * RB * 0.95 * k / 27; y0 = CY + 30 * (1 - ((x0 - CX) / RB) ** 2)
    L = 520 + 260 * random.random(); ph = random.random() * 6
    pts = [(x0 + 34 * math.sin(s / 70 + ph) * (s / L) + 18 * math.sin(s / 23 + ph), y0 + s) for s in range(0, int(L), 6)]
    c = flow(0.35 + 0.65 * abs(k / 27 * 2 - 1))
    b += '<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f'" fill="none" stroke="{c}" stroke-width="1" opacity="0.38"/>'
    pulse = int(len(pts) * (0.35 + 0.3 * math.sin(k)))
    for j in range(max(0, pulse - 6), min(len(pts), pulse + 1)):
        x, y = pts[j]; b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{1.5 + (j - pulse + 6) * 0.5:.1f}" fill="{GOLD}" opacity="{0.15 + 0.13 * (j - pulse + 6):.2f}" filter="url(#g)"/>'
for k in range(26):
    a = math.pi + math.pi * (k + 0.5) / 26; r = RB * 0.86
    b += f'<circle cx="{CX + r * math.cos(a):.1f}" cy="{CY + 1.05 * r * math.sin(a):.1f}" r="3" fill="{GOLD}" opacity="0.85" filter="url(#g)"/>'
b += f'<ellipse cx="{CX}" cy="{CY - 60}" rx="{RB * 1.3}" ry="{RB}" fill="{flow(1)}" opacity="0.08" filter="url(#halo)"/>'
open('w2.html', 'w').write(page(b, 'The light jellyfish', 'A SOFT BODY · PUSHING ON WATER').replace('top:1420px', 'top:1560px'))

# ---------- 3. silk of an attractor: 120k particles carried by the Aizawa equations, seen in 3D ----------
a_, b_, c_, d_, e_, f_ = 0.95, 0.7, 0.6, 3.5, 0.25, 0.1
def F(P):
    x, y, z = P
    return np.array([(z - b_) * x - d_ * y, d_ * x + (z - b_) * y, c_ + a_ * z - z ** 3 / 3 - (x * x + y * y) * (1 + e_ * z) + f_ * z * x ** 3])
rng = np.random.default_rng(1); P = rng.normal(0, 0.1, (3, 120000)) + np.array([[0.1], [0], [0]])
dt = 0.01
for _ in range(1500):
    k1 = F(P); k2 = F(P + dt / 2 * k1); k3 = F(P + dt / 2 * k2); k4 = F(P + dt * k3); P = P + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
pts = []
for _ in range(14):
    k1 = F(P); k2 = F(P + dt / 2 * k1); k3 = F(P + dt / 2 * k2); k4 = F(P + dt * k3); P = P + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4); pts.append(P.copy())
Q = np.concatenate(pts, 1)
th, ph = 0.6, 1.15
x, y, z = Q; X = x * math.cos(th) - y * math.sin(th); Y = x * math.sin(th) + y * math.cos(th)
Yv = Y * math.cos(ph) - (z - 0.6) * math.sin(ph); Zd = Y * math.sin(ph) + (z - 0.6) * math.cos(ph)
W, H = 1080, 1920; sc = 270; u = (540 + sc * X).astype(int); v = (960 + sc * Yv).astype(int)
ok = (u >= 0) & (u < W) & (v >= 0) & (v < H)
acc = np.zeros((H, W, 3))
col = np.array([[0xE8, 0xC7, 0x7A], [0xE9, 0xE6, 0xDF], [0x9C, 0xC8, 0xE8]]) / 255.0
t = np.clip((z[ok] + 0.2) / 1.6, 0, 1)
cc = np.where(t[:, None] < 0.5, col[2] + (col[1] - col[2]) * (t[:, None] * 2), col[1] + (col[0] - col[1]) * ((t[:, None] - 0.5) * 2))
for ch in range(3): np.add.at(acc[:, :, ch], (v[ok], u[ok]), cc[:, ch])
img = 1 - np.exp(-acc * 0.22)
im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)); buf = io.BytesIO(); im.save(buf, 'PNG')
href = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
b = f'<image href="{href}" x="0" y="0" width="1080" height="1920" style="mix-blend-mode:screen"/><image href="{href}" x="0" y="0" width="1080" height="1920" filter="url(#g)" opacity="0.5" style="mix-blend-mode:screen"/>'
open('w3.html', 'w').write(page(b, 'Silk from three lines', '120,000 GRAINS · ONE EQUATION').replace('top:1420px', 'top:1560px'))
