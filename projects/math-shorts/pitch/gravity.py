# Mockups for gravity ideas: three-body figure 8 / balls in circle / accretion disc.
import math, random
import numpy as np
F2 = 'file:///home/user/-/projects/math-shorts/public/fonts/'
INK = '#EDE6D6'
def lerp(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
def flow(u):
    g, s, m = (0xE8, 0xC7, 0x7A), (0xE9, 0xE6, 0xDF), (0x9C, 0xC8, 0xE8)
    c = lerp(g, s, u * 2) if u < .5 else lerp(s, m, (u - .5) * 2)
    return '#%02x%02x%02x' % c
stars = ''.join(f'<circle cx="{(i*397)%1080}" cy="{(i*733)%1920}" r="{0.6+(i%4)*0.35}" fill="#fff" opacity="{0.06+(i%6)*0.04}"/>' for i in range(220))
defs = '''<defs><filter id="g" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="halo" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="14"/></filter>
<radialGradient id="bg" cx="50%" cy="48%" r="70%"><stop offset="0" stop-color="#121521"/><stop offset="1" stop-color="#030408"/></radialGradient></defs>'''
def page(body, title, cap):
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:C;src:url({F2}cinzel-latin-400-normal.woff2);font-weight:400}}@font-face{{font-family:C;src:url({F2}cinzel-latin-600-normal.woff2);font-weight:600}}
body{{margin:0;width:1080px;height:1920px;position:relative;overflow:hidden;background:#030408}}
.t{{position:absolute;top:300px;width:1080px;text-align:center;font-family:C;font-weight:600;font-size:68px;letter-spacing:3px;color:{INK}}}
.line{{position:absolute;top:400px;left:490px;width:100px;height:1px;background:{INK};opacity:.4}}
.c{{position:absolute;top:1420px;width:1080px;text-align:center;font-family:C;font-size:30px;letter-spacing:10px;color:{INK};opacity:.65}}
svg{{position:absolute;left:0;top:0}}</style></head><body>
<svg width="1080" height="1920">{defs}<rect width="1080" height="1920" fill="url(#bg)"/>{stars}{body}</svg>
<div class="t">{title}</div><div class="line"></div><div class="c">{cap}</div></body></html>'''
def path(pts): return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)
def star(x, y, col, r=9, h=34):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{h}" fill="{col}" opacity="0.4" filter="url(#halo)"/><circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="#fff" filter="url(#g)"/>'

# ---------- 1. three-body figure eight (Chenciner-Montgomery), real integration ----------
def acc3(p):
    a = np.zeros_like(p)
    for i in range(3):
        for j in range(3):
            if i != j:
                d = p[j] - p[i]; a[i] += d / (d @ d) ** 1.5
    return a
p = np.array([[0.97000436, -0.24308753], [-0.97000436, 0.24308753], [0, 0]])
v3 = np.array([-0.93240737, -0.86473146]); v = np.array([-v3 / 2, -v3 / 2, v3])
dt, hist = 0.002, []
for k in int(6.3259 / dt) * [0]:
    a = acc3(p); v += a * dt / 2; p = p + v * dt; v += acc3(p) * dt / 2; hist.append(p.copy())
hist = np.array(hist); S, CX, CY = 405, 540, 920
P = lambda q: (CX + q[0] * S, CY - q[1] * S)
b = f'<path d="{path([P(q) for q in hist[:, 0]])} Z" fill="none" stroke="{INK}" stroke-width="1.2" opacity="0.14"/>'
cols = [flow(0), flow(.5), flow(1)]; t = 1180
for i in range(3):
    for s in range(0, 260, 4):  # fading tail
        a0, a1 = t - s - 5, t - s
        seg = [P(hist[k % len(hist), i]) for k in range(a0, a1 + 1)]
        b += f'<path d="{path(seg)}" fill="none" stroke="{cols[i]}" stroke-width="{3.2*(1-s/260)+0.6:.2f}" stroke-linecap="round" opacity="{0.95*(1-s/260):.2f}"/>'
for i in range(3): b += star(*P(hist[t, i]), cols[i], 11, 40)
open('g1.html', 'w').write(page(b, 'Three stars', 'ONE ENDLESS DANCE'))

# ---------- 2. 100 balls bouncing inside a circle, real integration ----------
R, C0 = 420, np.array([540., 960.]); N = 100; g = 900.
pos = np.stack([C0[0] + 140 + np.linspace(0, 1.5, N), np.full(N, C0[1] - 250)], 1); vel = np.zeros((N, 2))
trail = []; dt = 1 / 2400
for step in range(int(6.75 / dt)):
    vel[:, 1] += g * dt; pos += vel * dt
    d = pos - C0; r = np.linalg.norm(d, axis=1); out = r > R - 10
    if out.any():
        n = d[out] / r[out, None]; vn = (vel[out] * n).sum(1, keepdims=True)
        vel[out] -= 2 * np.where(vn > 0, vn, 0) * n; pos[out] = C0 + n * (R - 10)
    if step % 2 == 0: trail.append(pos.copy())
trail = np.array(trail)
b = f'<circle cx="{C0[0]}" cy="{C0[1]}" r="{R}" fill="none" stroke="{INK}" stroke-width="1.5" opacity="0.35"/>'
b += f'<circle cx="{C0[0]}" cy="{C0[1]}" r="{R}" fill="none" stroke="{flow(.5)}" stroke-width="6" opacity="0.08" filter="url(#halo)"/>'
L = 260
b += f'<path d="{path([tuple(q) for q in trail[::6, 0]])}" fill="none" stroke="{INK}" stroke-width="1" opacity="0.10"/>'
for i in range(N):
    col = flow(i / (N - 1)); seg = [tuple(q) for q in trail[-L:, i]]
    b += f'<path d="{path(seg)}" fill="none" stroke="{col}" stroke-width="2" stroke-linecap="round" opacity="0.35"/>'
for i in range(N):
    x, y = trail[-1, i]; b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="6" fill="{flow(i/(N-1))}" filter="url(#g)"/>'
open('g2.html', 'w').write(page(b, 'One drop', '100 BALLS · ALMOST THE SAME'))

# ---------- 3. dust disc collapsing into planets (still: mid-formation) ----------
random.seed(7); CX, CY = 540, 930; b = ''
planets = [(150, 1.1, 9), (265, 3.4, 13), (380, 5.3, 10)]
for k in range(5200):
    r = 70 + 400 * random.random() ** 0.8; th = random.random() * 2 * math.pi
    gap = min(abs(r - pr) for pr, _, _ in planets)
    if gap < 22 and random.random() < 0.9: continue
    th += 0.0025 * (470 - r) * math.sin(3 * th) * 0  # keep circular
    sp = 0.35 * math.sin(2 * th - r / 55)          # faint spiral arms
    if random.random() > 0.55 + sp: continue
    x, y = CX + r * math.cos(th), CY + r * math.sin(th) * 0.92
    b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{0.8+random.random()*1.4:.2f}" fill="{flow((r-70)/400)}" opacity="{0.25+random.random()*0.55:.2f}"/>'
for pr, ang, sz in planets:  # trailing dust streams swept along each orbit
    for k in range(260):
        d = -random.random() ** 1.6 * 1.3; jit = random.gauss(0, 5 + 30 * abs(d))
        x = CX + (pr + jit) * math.cos(ang + d); y = CY + (pr + jit) * math.sin(ang + d) * 0.92
        b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{1+random.random()*1.2:.2f}" fill="{flow((pr-70)/400)}" opacity="{0.8*(1+d/1.3):.2f}"/>'
    b += f'<ellipse cx="{CX}" cy="{CY}" rx="{pr}" ry="{pr*0.92}" fill="none" stroke="{INK}" stroke-width="1" opacity="0.08"/>'
    b += star(CX + pr * math.cos(ang), CY + pr * math.sin(ang) * 0.92, flow((pr - 70) / 400), sz * 0.6, sz * 3)
b += f'<circle cx="{CX}" cy="{CY}" r="70" fill="{flow(0)}" opacity="0.45" filter="url(#halo)"/><circle cx="{CX}" cy="{CY}" r="16" fill="#fff" filter="url(#g)"/>'
open('g3.html', 'w').write(page(b, 'Dust', 'BECOMES WORLDS'))
