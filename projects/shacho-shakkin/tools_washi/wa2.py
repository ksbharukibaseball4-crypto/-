"""Washi / sumi-ink renderer. wa.py OUT [--still t..] [--chunk i n] [--events]"""
import json, sys, math, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
W, H, FPS = 1080, 1920, 30
OUT = sys.argv[1]
TL = json.load(open(OUT + '/timeline.json')); SP = json.load(open(OUT + '/scenes.json')); SC = TL['scenes']; DUR = TL['duration']
FD = '/tmp/claude-0/s/852838523886/scratchpad/fonts/'
F_MIN = FD + 'fontsource-zen-old-mincho-5.3.2/package/files/zen-old-mincho-japanese-%d-normal.woff'
F_KL = FD + 'kl/package/files/klee-one-japanese-%d-normal.woff'
F_BR = FD + 'fontsource-yuji-syuku-5.3.2/package/files/yuji-syuku-japanese-400-normal.woff'
_fc = {}
def font(path, s):
    k = (path, s)
    if k not in _fc: _fc[k] = ImageFont.truetype(path, s)
    return _fc[k]
rg = np.random.default_rng(11)
INK = np.array([0.08, 0.07, 0.075], np.float32); RED = np.array([0.72, 0.16, 0.10], np.float32)

# ---------------- paper ----------------
def make_paper():
    base = np.array([0.935, 0.905, 0.845], np.float32)
    n1 = gaussian_filter(rg.normal(0, 1, (H // 4, W // 4)), 5); n1 = np.kron(n1 / n1.std(), np.ones((4, 4)))[:H, :W]
    n2 = gaussian_filter(rg.normal(0, 1, (H, W)), 1.2); n2 /= n2.std()
    p = base[None, None] * (1 + 0.007 * n1[..., None] + 0.010 * n2[..., None])
    im = Image.new('L', (W, H), 128); d = ImageDraw.Draw(im)
    for k in range(5200):
        x, y = rg.uniform(-50, W + 50), rg.uniform(-50, H + 50); L = rg.uniform(20, 140); a = rg.uniform(0, np.pi); cv = rg.normal(0, 0.6)
        pts = [(x + L * t * np.cos(a + cv * t), y + L * t * np.sin(a + cv * t)) for t in np.linspace(0, 1, 8)]
        d.line(pts, fill=int(rg.choice([175, 185, 195, 200, 100])), width=int(rg.choice([1, 1, 1, 2])))
    f = (gaussian_filter(np.asarray(im, np.float32), 0.6) - 128) / 128
    p *= (1 + 0.035 * f[..., None])
    yy, xx = np.mgrid[0:H, 0:W]; v = ((xx - W / 2) / (W * .75)) ** 2 + ((yy - H / 2) / (H * .7)) ** 2
    p *= (1 - 0.10 * v)[..., None] * np.array([1, 0.99, 0.97])
    # gold leaf flakes
    for k in range(0):
        cx, cy = rg.uniform(0, W), rg.choice([rg.uniform(0, 260), rg.uniform(1560, H)]); r = rg.uniform(3, 14)
        poly = [(cx + r * rg.uniform(.5, 1.3) * np.cos(a), cy + r * rg.uniform(.5, 1.3) * np.sin(a)) for a in np.sort(rg.uniform(0, 6.28, 7))]
        m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(poly, fill=255); m = np.asarray(m, np.float32)[..., None] / 255 * rg.uniform(.5, .9)
        p = p * (1 - m) + m * np.array([0.83, 0.66, 0.30]) * rg.uniform(.9, 1.1)
    return np.clip(p, 0, 1).astype(np.float32)
PAPERS = [make_paper() for _ in range(3)]
yy, xx = np.mgrid[0:H, 0:W]
LAMP = (1.03 - 0.10 * np.clip(((xx - 180) ** 2 + (yy + 250) ** 2) ** .5 / 2300, 0, 1.4)).astype(np.float32)[..., None] * np.array([1.0, 0.985, 0.955], np.float32)
BLOB = np.exp(-(((np.mgrid[0:520, 0:520] - 260) ** 2).sum(0)) / (2 * 120 ** 2)).astype(np.float32)
GRAIN = gaussian_filter(rg.random((H, W)).astype(np.float32), 0.7); GRAIN = (GRAIN - GRAIN.min()) / (GRAIN.max() - GRAIN.min())

# ---------------- strokes ----------------
def smooth(pts, n=None):
    pts = np.asarray(pts, float)
    if len(pts) < 3: return np.linspace(pts[0], pts[-1], 40)
    P = np.vstack([pts[0], pts, pts[-1]]); out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for t in np.linspace(0, 1, 24, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(pts[-1]); return np.array(out)
def circle(cx, cy, r, a0=-1.9, sweep=5.9, ry=None, n=60):
    th = np.linspace(a0, a0 + sweep, n); return np.stack([cx + r * np.cos(th), cy + (ry or r) * np.sin(th)], 1)

class Stroke:
    """Precomputed brush stroke: alpha mask + arc-length reveal map (cropped)."""
    def __init__(s, pts, w, red=False, kasure=0.5, curve=True, press=1.0):
        P = smooth(pts) if curve else np.asarray(pts, float)
        r2 = np.random.default_rng(int(abs(P[0, 0] * 7 + P[0, 1] * 13 + w * 31)) % 2**31)
        if len(P) > 3:
            d = np.gradient(P, axis=0); nrm = np.stack([-d[:, 1], d[:, 0]], 1); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-9
            sl = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); amp = 1.4 + w * 0.12
            off = sum(amp / (k + 1) * np.sin(sl / r2.uniform(25, 60) * (k + 1) + r2.uniform(0, 6.3)) for k in range(3))
            P = P + nrm * off[:, None] + r2.normal(0, .25, P.shape)
        press = press * r2.uniform(.85, 1.15)
        seg = np.hypot(*np.diff(P, axis=0).T); L = seg.sum(); s.L = max(L, 1)
        n = max(2, int(L / 0.8)); cum = np.concatenate([[0], np.cumsum(seg)]); ss = np.linspace(0, L, n)
        X = np.interp(ss, cum, P[:, 0]); Y = np.interp(ss, cum, P[:, 1]); u = ss / s.L
        Wd = w * (0.45 + 0.55 * np.sin(np.pi * np.clip(u * 1.6, 0, 1) / 2) ** .7) * (1 - 0.65 * u ** 2.5) * press
        Wd = Wd * (1 + 0.10 * np.sin(u * r2.uniform(9, 25) + w)) * (1 + 0.55 * np.exp(-u * s.L / (w * 1.2 + 1)))
        pad = int(w * 1.6) + 4; x0, y0 = int(X.min()) - pad, int(Y.min()) - pad; x1, y1 = int(X.max()) + pad, int(Y.max()) + pad
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W), min(y1, H); s.box = (x0, y0, x1, y1)
        hh, ww = y1 - y0, x1 - x0; m = np.zeros((hh, ww), np.float32); prm = np.full((hh, ww), 1e9, np.float32)
        for i in range(0, n, 1):
            r = Wd[i]; cx, cy = X[i] - x0, Y[i] - y0; ri = int(r) + 2
            ya, yb, xa, xb = max(int(cy) - ri, 0), min(int(cy) + ri + 1, hh), max(int(cx) - ri, 0), min(int(cx) + ri + 1, ww)
            if ya >= yb or xa >= xb: continue
            gy, gx = np.mgrid[ya:yb, xa:xb]; dd = np.hypot(gx - cx, gy - cy); a = np.clip(r - dd + 0.6, 0, 1)
            sub = m[ya:yb, xa:xb]; pr = prm[ya:yb, xa:xb]; new = a > 0.02
            pr[new] = np.minimum(pr[new], ss[i]); np.maximum(sub, a, out=sub)
        # kasure (dry brush streaks) toward the end
        if kasure > 0:
            g = GRAIN[y0:y1, x0:x1]; uu = np.clip(prm / s.L, 0, 1)
            dry = np.clip((uu - 0.55) / 0.45, 0, 1) * kasure
            m *= np.clip(1 - dry * (g > 0.42) * 1.4, 0, 1)
        m *= 0.86 + 0.14 * GRAIN[y0:y1, x0:x1]
        s.m = m; s.prm = prm; s.red = red; s.cx = float(X.mean()); s.tip = (X[::8], Y[::8], ss[::8] / s.L)
    def alpha(s, prog):
        p = prog * s.L
        return s.m * np.clip((p - s.prm) / 6.0 + 1, 0, 1) * (s.prm < 1e8)
    def tipat(s, prog):
        X, Y, U = s.tip; return float(np.interp(prog, U, X)), float(np.interp(prog, U, Y))

class Text:
    """Text revealed as if handwritten (char by char, diagonal sweep)."""
    def __init__(s, txt, x, y, size, path=F_MIN % 500, red=False, anchor='mm', bold_ranges=(), spacing=0, boldpath=None, jit=1.0):
        f = font(path, size); fb = font(boldpath or path, size)
        d = ImageDraw.Draw(Image.new('L', (4, 4)))
        ws = [d.textbbox((0, 0), ch, font=f)[2] + spacing for ch in txt]; tw = sum(ws) - spacing
        bb = d.textbbox((0, 0), '国', font=f); th = bb[3]
        if anchor == 'mm': ox, oy = x - tw / 2, y - th / 2
        else: ox, oy = x, y
        pad = 8; x0, y0 = int(ox) - pad, int(oy) - pad; x1, y1 = int(ox + tw) + pad, int(oy + th * 1.35) + pad
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W), min(y1, H); s.box = (x0, y0, x1, y1)
        im = Image.new('L', (x1 - x0, y1 - y0)); dr = ImageDraw.Draw(im); prm = np.full((y1 - y0, x1 - x0), 1e9, np.float32)
        cx = ox - x0; s.n = len(txt)
        r2 = np.random.default_rng(abs(hash(txt)) % 2**31 + int(x)); s.tips = []
        for i, ch in enumerate(txt):
            ci = Image.new('L', im.size); fo = fb if any(a <= i < b for a, b in bold_ranges) else f
            cw = int(ws[i] + size); ch_im = Image.new('L', (cw, int(th * 1.5) + size)); ImageDraw.Draw(ch_im).text((size // 2, size // 2), ch, font=fo, fill=255)
            ch_im = ch_im.rotate(r2.normal(0, 2.6 * jit), resample=Image.BICUBIC, center=(size // 2 + ws[i] / 2, size // 2 + th / 2))
            ci.paste(ch_im, (int(cx - size // 2 + r2.normal(0, .6 * jit)), int(oy - y0 - size // 2 + r2.normal(0, size * .035 * jit))))
            a = np.asarray(ci, np.float32) / 255; s.tips.append((x0 + cx + ws[i] / 2, oy + th / 2)); gy, gx = np.mgrid[0:im.size[1], 0:im.size[0]]
            diag = ((gx - cx) / max(ws[i], 1) * 0.55 + (gy - (oy - y0)) / max(th, 1) * 0.45)
            sel = a > 0.02; prm[sel] = np.minimum(prm[sel], i + np.clip(diag[sel], 0, 1) * 0.95)
            im.paste(Image.fromarray(np.maximum(np.asarray(im, np.float32), a * 255).astype(np.uint8))); cx += ws[i]
        m = np.asarray(im, np.float32) / 255 * (0.9 + 0.1 * GRAIN[y0:y1, x0:x1])
        s.m, s.prm, s.red, s.L, s.cx = m, prm, red, s.n, x
    def alpha(s, prog):
        p = prog * s.n
        return s.m * np.clip((p - s.prm) / 0.12 + 1, 0, 1) * (s.prm < 1e8)
    def tipat(s, prog):
        return s.tips[min(int(prog * s.n), s.n - 1)]

# ---------------- icons (return list of (pts, w)) ----------------
def person(cx, foot, h=260, walk=0.0, arms='down'):
    u = h / 8.0; hx, hy = cx, foot - 7.2 * u
    S = [(circle(hx, hy, 0.62 * u, -1.6, 6.0), u * 0.20)]
    S.append(([(cx, foot - 6.4 * u), (cx - 0.08 * u, foot - 5.0 * u), (cx, foot - 3.7 * u)], u * 0.34))
    if arms == 'down': S += [([(cx - .1 * u, foot - 6.0 * u), (cx - 0.9 * u, foot - 4.9 * u), (cx - 1.1 * u, foot - 3.7 * u)], u * .2), ([(cx + .1 * u, foot - 6.0 * u), (cx + 0.9 * u, foot - 4.9 * u), (cx + 1.15 * u, foot - 3.8 * u)], u * .2)]
    else: S += [([(cx - .1 * u, foot - 6.0 * u), (cx - 1.2 * u, foot - 6.6 * u), (cx - 1.9 * u, foot - 7.6 * u)], u * .2), ([(cx + .1 * u, foot - 6.0 * u), (cx + 1.2 * u, foot - 6.6 * u), (cx + 1.9 * u, foot - 7.6 * u)], u * .2)]
    S += [([(cx, foot - 3.7 * u), (cx - (0.5 + walk) * u, foot - 1.9 * u), (cx - (0.75 + walk * 1.5) * u, foot - 0.05 * u)], u * .26), ([(cx, foot - 3.7 * u), (cx + (0.45 + walk) * u, foot - 1.9 * u), (cx + (0.7 + walk * 1.6) * u, foot)], u * .26)]
    return S
def bank(cx, cy, s=1.0):
    w, h = 170 * s, 150 * s
    S = [([(cx - w, cy - h * .45), (cx, cy - h), (cx + w, cy - h * .45)], 9 * s), ([(cx - w * .95, cy - h * .38), (cx + w * .95, cy - h * .38)], 6 * s)]
    for k in range(4): x = cx - w * .7 + k * w * 1.4 / 3; S.append(([(x, cy - h * .28), (x, cy + h * .38)], 8 * s))
    S.append(([(cx - w * 1.05, cy + h * .45), (cx + w * 1.05, cy + h * .45)], 9 * s)); return S
def shop(cx, cy, s=1.0):
    w, h = 160 * s, 140 * s
    S = [([(cx - w * 1.1, cy - h * .35), (cx - w * .3, cy - h * .62), (cx + w * .3, cy - h * .62), (cx + w * 1.1, cy - h * .35)], 9 * s),
         ([(cx - w * .9, cy - h * .3), (cx - w * .9, cy + h * .5)], 7 * s), ([(cx + w * .9, cy - h * .3), (cx + w * .9, cy + h * .5)], 7 * s),
         ([(cx - w * .6, cy - h * .2), (cx - w * .6, cy + h * .08)], 11 * s), ([(cx - w * .2, cy - h * .2), (cx - w * .2, cy + h * .08)], 11 * s), ([(cx + w * .2, cy - h * .2), (cx + w * .2, cy + h * .08)], 11 * s), ([(cx + w * .6, cy - h * .2), (cx + w * .6, cy + h * .08)], 11 * s),
         ([(cx - w * 1.0, cy + h * .52), (cx + w * 1.0, cy + h * .52)], 8 * s)]
    return S
def coin(cx, cy, r=34):
    return [(circle(cx, cy, r, -1.7, 6.1), r * .18), ([(cx - r * .28, cy - r * .28), (cx + r * .28, cy - r * .28), (cx + r * .28, cy + r * .28), (cx - r * .28, cy + r * .28), (cx - r * .28, cy - r * .26)], r * .1)]
def arrow(pts, w=8):
    P = smooth(pts); a = P[-1]; b = P[-6]; ang = math.atan2(a[1] - b[1], a[0] - b[0]); L = 36
    return [(pts, w), ([(a[0] - L * math.cos(ang - .5), a[1] - L * math.sin(ang - .5)), (a[0], a[1])], w * .9), ([(a[0] - L * math.cos(ang + .5), a[1] - L * math.sin(ang + .5)), (a[0], a[1])], w * .9)]
def house(cx, cy, s=1.0):
    w, h = 150 * s, 170 * s
    return [([(cx - w, cy - h * .2), (cx, cy - h), (cx + w, cy - h * .2)], 9 * s), ([(cx - w * .8, cy - h * .3), (cx - w * .8, cy + h * .5), (cx + w * .8, cy + h * .5), (cx + w * .8, cy - h * .3)], 8 * s),
            ([(cx - w * .2, cy + h * .5), (cx - w * .2, cy + h * .05), (cx + w * .2, cy + h * .05), (cx + w * .2, cy + h * .5)], 6 * s)]
def pot(cx, cy, s=1.0):
    return [([(cx - 120 * s, cy - 120 * s), (cx - 150 * s, cy + 20 * s), (cx - 110 * s, cy + 130 * s), (cx + 110 * s, cy + 130 * s), (cx + 150 * s, cy + 20 * s), (cx + 120 * s, cy - 120 * s)], 9 * s),
            (circle(cx, cy - 120 * s, 125 * s, 0, 6.28, 22 * s), 6 * s)]

# ---------------- scenes ----------------
def sc_items(n):
    """returns list of (kind, obj_args, t0, dur). kind: 'S' strokes list, 'T' text"""
    I = []
    def S(strokes, t0, dur, red=False, kas=0.5):
        tot = sum(len(smooth(p)) for p, w in strokes); t = t0
        for p, w in strokes:
            d = dur * len(smooth(p)) / tot; I.append(('S', (p, w, red, kas), t, d * 0.9)); t += d
    def T(txt, x, y, size, t0, dur, path=F_MIN % 600, red=False): I.append(('T', (txt, x, y, size, path, red), t0, dur))
    BR = F_BR
    def dens(pts):
        out = []
        for (ax, ay), (bx, by) in zip(pts[:-1], pts[1:]):
            k = max(2, int(math.hypot(bx - ax, by - ay) / 12)); out += [(ax + (bx - ax) * i / k, ay + (by - ay) * i / k) for i in range(k)]
        return out + [pts[-1]]
    def loop(cx, cy, r, a0=-2.0, sw=5.4, ry=None): P = circle(cx, cy, r, a0, sw, ry, 40); return arrow([tuple(p) for p in P[::3]] + [tuple(P[-1])], 8)
    def box(cx, cy, w, h, wd=6): return [([(cx - w, cy - h + 4), (cx + w + 6, cy - h), (cx + w, cy + h + 3), (cx - w - 4, cy + h), (cx - w + 2, cy - h - 8)], wd)]
    if n == 1:
        T('今の生活', 470, 760, 120, 0.05, 1.1, BR); S(loop(470, 760, 300, -2.4, 5.6, 210), 1.3, 1.3)
    if n == 2:
        T('お金を稼ぐ', 430, 640, 96, 0.0, 1.0, BR); S([([(230, 720), (430, 712), (640, 724)], 7)], 1.0, .5)
        T('本質', 560, 900, 150, 1.6, 1.0, BR, True); T('？', 760, 860, 120, 2.6, .4, BR, True)
    if n == 3:
        for k, (x, y, s) in enumerate([(280, 520, 60), (650, 600, 84), (420, 760, 110), (640, 930, 64), (320, 1050, 78), (520, 650, 50)]): T('事業をしろ', x, y, s, k * 0.45, 0.9, BR)
    if n == 4:
        S([([(170, 1120), (170, 520)], 6), ([(170, 1120), (820, 1120)], 6)], 0.0, .7)
        T('給料', 230, 500, 52, .6, .4, BR)
        S([([(180, 1100), (330, 960), (480, 860), (620, 810), (800, 795)], 11)], 1.0, 1.0)
        S([([(150, 770), (480, 764), (840, 774)], 20)], 2.0, .7, red=True, kas=.7); T('限界', 660, 680, 110, 2.6, .8, BR, True)
    if n == 5:
        S(person(300, 1080, 240), 0, 1.0)
        rr = np.random.default_rng(5); pts = [(560 + 200 * np.cos(a) * (0.5 + .5 * rr.random()), 850 + 180 * np.sin(a * 1.3) * (0.5 + .5 * rr.random())) for a in np.linspace(0, 18, 34)]
        S([(pts, 6)], 1.0, 2.0, kas=.9)
    if n == 6:
        T('銀行', 420, 500, 100, 0.0, .7, BR); S(arrow([(420, 570), (428, 660), (420, 720)], 7), .8, .4); T('借りる', 600, 640, 44, 1.0, .4, BR)
        T('会社', 420, 800, 100, 1.4, .7, BR); S(box(420, 800, 130, 72), 2.1, .6, red=True)
        S(arrow([(420, 880), (412, 960), (420, 1020)], 7), 2.6, .4); T('給料', 600, 950, 44, 2.8, .4, BR); T('自分', 420, 1090, 100, 3.1, .6, BR)
    if n == 7:
        T('8割', 650, 420, 170, 0.0, 1.0, BR, True)
        S([(circle(380, 820, 220, -1.57, 6.25), 8)], .9, .8)
        for k in range(6): r = 30 + k * 34; S([(circle(380, 820, r, -1.57, 5.03, n=30), 26)], 1.7 + k * .17, .2, red=True, kas=.6)
        S([([(380, 820), (380, 600)], 6), ([(380, 820), (380 + 220 * np.cos(-1.57 + 5.03), 820 + 220 * np.sin(-1.57 + 5.03))], 6)], 2.8, .3)
        T('借入あり', 700, 760, 52, 3.0, .5, BR)
    if n == 8:
        T('年4〜5%', 520, 330, 120, 0.0, 1.0, F_MIN % 900, True)
        T('事業の借入', 250, 640, 44, 0.9, .5, F_KL % 600); S([([(420, 640), (540, 642)], 30)], 1.3, .5, red=True, kas=.4); T('4〜5%', 640, 640, 46, 1.7, .4, F_KL % 600)
        T('個人ローン上限', 250, 860, 40, 2.0, .5, F_KL % 600); S([([(420, 860), (850, 864)], 30)], 2.4, .9, kas=.6); T('15〜20%', 760, 940, 46, 3.2, .4, F_KL % 600)
    if n == 9:
        T('銀行', 250, 560, 80, 0, .6, BR); S(arrow([(330, 590), (480, 640), (560, 720)], 7), .7, .5)
        T('会社', 620, 790, 90, 1.2, .6, BR); S(arrow([(600, 870), (520, 960), (380, 1010)], 7), 1.9, .5, red=True); T('給与', 600, 1010, 50, 2.4, .4, BR)
        S(person(280, 1120, 200), 2.6, .7)
    if n == 10:
        T('借入', 330, 560, 110, 0.0, .7, BR); S([([(495, 545), (585, 545)], 9), ([(495, 580), (585, 580)], 9), ([(570, 505), (510, 620)], 8)], .8, .35, red=True); T('売上', 750, 560, 110, 1.1, .7, BR)
        S([(circle(700, 880, 85, -1.7, 6.0), 9)], 1.8, .6); T('税', 700, 880, 70, 2.3, .3, BR)
        S(arrow([(330, 660), (360, 900), (500, 1060), (640, 1040)], 8), 2.6, .7); S([([(630, 810), (770, 950)], 12)], 3.2, .3, red=True)
    if n == 11:
        T('会社', 470, 520, 90, 0, .6, BR); S(arrow([(470, 600), (476, 700), (470, 780)], 7), .7, .4); S(pot(470, 1000, .9), 1.1, .9)
        for k in range(6): S([(circle(400 + (k % 3) * 70, 880 + (k // 3) * 55, 24, -1.7, 6.0), 6)], 2.0 + k * .16, .22)
        T('キャッシュ', 760, 1080, 46, 2.9, .5, BR, True)
    if n == 12:
        T('1000万円', 520, 330, 140, 0.0, 1.1, BR, True)
        T('借りる', 300, 700, 70, 1.0, .5, BR); T('4%', 300, 810, 90, 1.4, .4, BR)
        S(arrow([(420, 760), (540, 740), (620, 760)], 8), 1.9, .4); T('回す', 720, 700, 70, 2.2, .5, BR); T('10%', 720, 810, 90, 2.6, .5, BR, True)
    if n == 13:
        T('+60万円', 520, 330, 150, 0.0, 1.0, BR, True)
        T('増える　100万円', 480, 680, 56, 1.0, .9, BR); T('利息　−40万円', 480, 800, 56, 1.9, .8, BR)
        S([([(240, 880), (760, 884)], 7)], 2.7, .4); T('残る　60万円', 480, 960, 64, 3.0, .8, BR, True); S([([(280, 1030), (700, 1024)], 10)], 3.6, .4, red=True, kas=.6)
    if n == 14:
        S([(dens([(160, 1100), (300, 1100), (300, 960), (460, 960), (460, 820), (620, 820), (620, 680), (780, 680)]), 9)], .1, 1.6)
        for k, (x, y) in enumerate([(230, 1060), (380, 920), (540, 780), (700, 640)]): T('借', x, y, 50, .5 + k * .4, .25, BR, k == 3)
        S(arrow([(200, 880), (420, 700), (700, 520)], 9), 2.4, .6, red=True)
    if n == 15:
        S(loop(470, 820, 290, -1.4, 5.7), 0.0, 1.5)
        T('借りる', 435, 470, 56, .8, .4, BR); T('回す', 770, 950, 56, 1.2, .4, BR); T('返す', 190, 950, 56, 1.6, .4, BR); T('ずっと', 470, 820, 70, 2.0, .5, BR, True)
    if n == 16: S(house(470, 760, 1.0), 0, 1.0, red=True); T('社宅', 470, 1010, 80, 1.1, .5, BR); T('会社で借りる', 700, 520, 44, 1.6, .5, BR)
    if n == 17:
        T('経費', 470, 820, 120, 0, .7, BR, True)
        for k, (lab, x, y) in enumerate([('家賃', 230, 560), ('車', 740, 590), ('通信', 220, 1060), ('出張', 720, 1080)]):
            S([(circle(x, y, 80, -1.7, 6.0), 7)], .7 + k * .35, .3); T(lab, x, y, 50, .9 + k * .35, .3, BR)
    if n == 18: S([(circle(470, 760, 270, -1.3, 5.95), 26)], 0, 1.4, red=True, kas=.9); S(person(470, 1110, 300, arms='up'), 1.2, 1.2)
    if n == 19: S(person(320, 1100, 280, walk=0.6), 0, 1.0); S([([(440, 1080), (620, 1040), (860, 970)], 14)], 1.1, 1.0, kas=.8)
    return I

KW = {1: '変えられません', 2: '本質', 3: '事業をしろ', 4: '限界', 5: 'やみくもに', 6: '仕組み', 7: '約8割', 8: '利率が低い', 9: 'そこから', 10: '売上じゃない',
      11: 'キャッシュ', 12: '年10%', 13: '60万円', 14: '増やしていく', 15: '回し続ける', 16: '社宅', 17: '経費', 18: '怖がらない', 19: '昨日のあなた', 20: ''}

def build():
    OBJ = {}
    for n in range(1, 21):
        st = SC[n - 1]['start']; L = []; items = sc_items(n); dur = SC[n - 1]['end'] - st
        mx = max([t0 + d for _, _, t0, d in items] + [0.01]); fs = min(1.0, (dur - 0.45) / mx)
        r3 = np.random.default_rng(n * 17)
        items = [(k, a, t0 * fs + r3.uniform(0, .08), d * fs * r3.uniform(.8, 1.15)) for k, a, t0, d in items]
        for kind, a, t0, d in items:
            o = Stroke(a[0], a[1], red=a[2], kasure=a[3]) if kind == 'S' else Text(a[0], a[1], a[2], a[3], a[4], a[5])
            L.append((o, st + t0, d, kind))
        # subtitle (mincho), handwritten reveal
        chunks = [c['display'] for c in SC[n - 1]['chunks']]
        if n == 20: chunks = ['情報提供目的です。', '投資判断はご自身で。']
        lines = [[]]; acc = 0; f = font(F_KL % 400, 50); dd = ImageDraw.Draw(Image.new('L', (4, 4)))
        for c in chunks:
            w = dd.textbbox((0, 0), c, font=f)[2]
            if acc + w > 760 and lines[-1]: lines.append([]); acc = 0
            lines[-1].append(c); acc += w
        txt_all = ''.join(chunks); kw = KW[n]; k0 = txt_all.find(kw) if kw else -1
        y = 1250 if len(lines) <= 2 else 1215; pos = 0; tsub = st + 0.25; per = min(0.11, (SC[n - 1]['end'] - st - 0.8) / max(1, len(txt_all)))
        for ln in lines:
            s = ''.join(ln); br = []
            if k0 >= 0:
                a, b = max(k0 - pos, 0), min(k0 + len(kw) - pos, len(s))
                if a < b: br = [(a, b)]
            o = Text(s, 520, y, 50, F_KL % 400, False, bold_ranges=br, boldpath=F_KL % 600, spacing=1, jit=.35)
            L.append((o, tsub, per * len(s), 'P')); tsub += per * len(s) + 0.05; y += 78; pos += len(s)
        sc = SP['scenes'][n - 1]; nt = (sc.get('note').split('／') if sc.get('note') else []) + ([SP['asof']] if sc.get('asof') else [])
        for k, ln in enumerate(nt): L.append((Text(ln, 540, 182 + k * 34, 22, F_MIN % 400), st + 0.1, 0.01, 'N'))
        OBJ[n] = L
    return OBJ
OBJ = build()

def scene_at(t):
    for i, s in enumerate(SC):
        if t < s['end'] or i == len(SC) - 1: return i + 1

def sheet(n, t, ink_only_scene=True):
    Ak = np.zeros((H, W), np.float32); Ar = np.zeros((H, W), np.float32); tip = None; tip_t = -1
    for o, t0, d, kind in OBJ[n]:
        if t < t0: continue
        prog = 1.0 if d <= 0.02 else min(1, (t - t0) / d)
        a = o.alpha(prog) * (0.55 if kind == 'N' else 1)
        x0, y0, x1, y1 = o.box; tgt = Ar if o.red else Ak
        np.maximum(tgt[y0:y1, x0:x1], a, out=tgt[y0:y1, x0:x1])
        if kind != 'N' and prog < 1 and t0 > tip_t: tip, tip_t = o.tipat(prog), t0
    Ak2 = np.clip(Ak + gaussian_filter(Ak, 1.6) * 0.18, 0, 1); Ar2 = np.clip(Ar + gaussian_filter(Ar, 1.6) * 0.18, 0, 1)
    wet = 1.0
    c = PAPERS[n % 3] * (1 - Ak2[..., None] * (1 - INK)) * (1 - Ar2[..., None] * (1 - RED) * 0.95)
    return c, tip

SHX = [0.0]
def frame(t):
    n = scene_at(t); st = SC[n - 1]['start']; c, tip = sheet(n, t)
    tr = (t - st) / 0.55
    if n > 1 and tr < 1:
        prev, _ = sheet(n - 1, st - 0.001); e = 1 - (1 - tr) ** 3; dx = int(W * 1.04 * (1 - e)); dy = int(26 * (1 - e)); ang = 2.2 * (1 - e)
        M = cv2.getRotationMatrix2D((W / 2, H / 2), ang, 1.0); M[0, 2] += dx; M[1, 2] += dy
        new = cv2.warpAffine(c, M, (W, H), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0))
        mask = cv2.warpAffine(np.ones((H, W), np.float32), M, (W, H), flags=cv2.INTER_LINEAR)
        sh = cv2.GaussianBlur(cv2.warpAffine(np.ones((H, W), np.float32), M, (W, H)), (0, 0), 28)
        prev = prev * (1 - 0.32 * np.roll(sh, (14, -18), (0, 1)))[..., None]
        c = prev * (1 - mask[..., None]) + new * mask[..., None]; tip = None
    # hand shadow near the writing tip
    if False:
        hx, hy = int(tip[0] + 95), int(tip[1] + 150); x0, y0 = hx - 260, hy - 260
        xa, ya, xb, yb = max(x0, 0), max(y0, 0), min(x0 + 520, W), min(y0 + 520, H)
        if xa < xb and ya < yb: c[ya:yb, xa:xb] *= (1 - 0.13 * BLOB[ya - y0:yb - y0, xa - x0:xb - x0])[..., None]
    c = c * LAMP * (1 + 0.012 * math.sin(t * 0.37) + 0.006 * math.sin(t * 1.9))
    # handheld overhead camera
    ang = 0.25 * math.sin(t * 0.41) + 0.12 * math.sin(t * 1.13 + 1); tx = 4 * math.sin(t * 0.33) + 1.5 * math.sin(t * 1.7); ty = 4 * math.sin(t * 0.29 + 2) + 1.5 * math.sin(t * 1.4)
    M = cv2.getRotationMatrix2D((W / 2, H / 2), ang, 1.025); M[0, 2] += tx; M[1, 2] += ty
    c = cv2.warpAffine(np.ascontiguousarray(c, np.float32), M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    c += np.random.default_rng(int(t * 30)).normal(0, 0.006, (H // 2, W // 2, 1)).repeat(2, 0).repeat(2, 1)
    return Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8))

def events():
    ev = []
    for n in range(1, 21):
        for o, t0, d, kind in OBJ[n]:
            if kind == 'N': continue
            ev.append({'t': round(t0, 3), 'd': round(max(d, .05), 3), 'kind': 'brush' if kind == 'S' else ('pen' if kind == 'P' else 'brushtext'), 'x': o.cx / W * 2 - 1, 'L': float(o.L), 'w': float(getattr(o, 'm').mean())})
    json.dump(ev, open(OUT + '/write_events.json', 'w'))

if __name__ == '__main__':
    if '--still' in sys.argv:
        for ts in sys.argv[sys.argv.index('--still') + 1:]: frame(float(ts)).save(f'{OUT}/v_{float(ts):05.1f}.png')
    elif '--events' in sys.argv: events()
    elif '--chunk' in sys.argv:
        i, k = map(int, sys.argv[sys.argv.index('--chunk') + 1:][:2]); N = int(round(DUR * FPS)); a, b = N * i // k, N * (i + 1) // k
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', f'{OUT}/vseg_{i}.mp4'], stdin=subprocess.PIPE)
        for f in range(a, b): p.stdin.write(frame(f / FPS).tobytes())
        p.stdin.close(); p.wait()
