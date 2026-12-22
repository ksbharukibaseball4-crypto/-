"""Washi / sumi-ink renderer. wa.py OUT [--still t..] [--chunk i n] [--events]"""
import json, sys, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
W, H, FPS = 1080, 1920, 30
OUT = sys.argv[1]
TL = json.load(open(OUT + '/timeline.json')); SP = json.load(open(OUT + '/scenes.json')); SC = TL['scenes']; DUR = TL['duration']
FD = '/tmp/claude-0/s/852838523886/scratchpad/fonts/'
F_MIN = FD + 'fontsource-zen-old-mincho-5.3.2/package/files/zen-old-mincho-japanese-%d-normal.woff'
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
    for k in range(26):
        cx, cy = rg.uniform(0, W), rg.choice([rg.uniform(0, 260), rg.uniform(1560, H)]); r = rg.uniform(3, 14)
        poly = [(cx + r * rg.uniform(.5, 1.3) * np.cos(a), cy + r * rg.uniform(.5, 1.3) * np.sin(a)) for a in np.sort(rg.uniform(0, 6.28, 7))]
        m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(poly, fill=255); m = np.asarray(m, np.float32)[..., None] / 255 * rg.uniform(.5, .9)
        p = p * (1 - m) + m * np.array([0.83, 0.66, 0.30]) * rg.uniform(.9, 1.1)
    return np.clip(p, 0, 1).astype(np.float32)
PAPER = make_paper()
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
        seg = np.hypot(*np.diff(P, axis=0).T); L = seg.sum(); s.L = max(L, 1)
        n = max(2, int(L / 0.8)); cum = np.concatenate([[0], np.cumsum(seg)]); ss = np.linspace(0, L, n)
        X = np.interp(ss, cum, P[:, 0]); Y = np.interp(ss, cum, P[:, 1]); u = ss / s.L
        Wd = w * (0.45 + 0.55 * np.sin(np.pi * np.clip(u * 1.6, 0, 1) / 2) ** .7) * (1 - 0.65 * u ** 2.5) * press
        Wd = Wd * (1 + 0.08 * np.sin(u * 23 + w))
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
        s.m = m; s.prm = prm; s.red = red; s.cx = float(X.mean())
    def alpha(s, prog):
        p = prog * s.L
        return s.m * np.clip((p - s.prm) / 6.0 + 1, 0, 1) * (s.prm < 1e8)

class Text:
    """Text revealed as if handwritten (char by char, diagonal sweep)."""
    def __init__(s, txt, x, y, size, path=F_MIN % 500, red=False, anchor='mm', bold_ranges=(), spacing=0, boldpath=None):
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
        for i, ch in enumerate(txt):
            ci = Image.new('L', im.size); ImageDraw.Draw(ci).text((cx, oy - y0), ch, font=fb if any(a <= i < b for a, b in bold_ranges) else f, fill=255)
            a = np.asarray(ci, np.float32) / 255; gy, gx = np.mgrid[0:im.size[1], 0:im.size[0]]
            diag = ((gx - cx) / max(ws[i], 1) * 0.55 + (gy - (oy - y0)) / max(th, 1) * 0.45)
            sel = a > 0.02; prm[sel] = np.minimum(prm[sel], i + np.clip(diag[sel], 0, 1) * 0.95)
            im.paste(Image.fromarray(np.maximum(np.asarray(im, np.float32), a * 255).astype(np.uint8))); cx += ws[i]
        m = np.asarray(im, np.float32) / 255 * (0.9 + 0.1 * GRAIN[y0:y1, x0:x1])
        s.m, s.prm, s.red, s.L, s.cx = m, prm, red, s.n, x
    def alpha(s, prog):
        p = prog * s.n
        return s.m * np.clip((p - s.prm) / 0.12 + 1, 0, 1) * (s.prm < 1e8)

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
    if n == 1: S(person(540, 1060, 300), 0.1, 1.3); S([(circle(540, 900, 260, -2.2, 6.1, 290), 16)], 1.5, 1.2, kas=.8)
    if n == 2: S(person(400, 1080, 260), 0.0, 1.0); T('？', 690, 760, 230, 1.0, 0.8, BR); T('本質', 690, 1000, 120, 1.9, 1.0, BR, True)
    if n == 3:
        for k, (x, y, s) in enumerate([(280, 520, 60), (650, 600, 84), (420, 760, 110), (640, 930, 64), (320, 1050, 78), (520, 650, 50)]): T('事業をしろ', x, y, s, k * 0.45, 0.9, BR)
    if n == 4:
        for k in range(6):
            for j in range(k % 3 + 3): S(coin(250 + k * 92, 1080 - j * 58, 30), 0.15 * k + 0.05 * j, 0.35)
        S([([(150, 760), (480, 748), (820, 762)], 22)], 1.6, 0.9, red=True, kas=.7); T('限界', 480, 620, 120, 2.3, 0.9, BR, True)
    if n == 5:
        S(person(320, 1080, 240), 0, 1.0)
        rr = np.random.default_rng(5); pts = [(560 + 200 * np.cos(a) * (0.5 + .5 * rr.random()), 850 + 180 * np.sin(a * 1.3) * (0.5 + .5 * rr.random())) for a in np.linspace(0, 18, 34)]
        S([(pts, 6)], 1.0, 2.0, kas=.9)
    if n == 6:
        S(bank(600, 560, .8), 0.1, 1.0); T('銀行', 300, 570, 50, 1.0, .4, F_BR)
        S(shop(600, 850, .8), 1.2, 1.0); T('会社', 300, 860, 50, 2.1, .4, F_BR)
        S(coin(550, 1100, 40) + coin(650, 1100, 40), 2.3, .8); T('現金', 300, 1100, 50, 3.0, .4, F_BR)
    if n == 7:
        T('約8割', 540, 330, 150, 0.0, 1.0, BR, True)
        for k in range(10):
            x = 190 + (k % 5) * 145; y = 720 + (k // 5) * 230
            S(shop(x, y, .34), 0.9 + k * 0.12, 0.3)
            if k < 8: S([([(x - 40, y + 70), (x, y + 100), (x + 60, y + 40)], 7)], 1.3 + k * 0.15, .25, red=True)
        T('借入あり', 480, 1130, 46, 2.6, .6)
    if n == 8:
        T('年4〜5%', 540, 330, 120, 0.0, 1.0, F_MIN % 900, True)
        T('事業の借入', 250, 640, 44, 0.9, .5); S([([(420, 640), (540, 642)], 30)], 1.3, .5, red=True, kas=.4); T('4〜5%', 640, 640, 46, 1.7, .4)
        T('個人ローン上限', 250, 860, 40, 2.0, .5); S([([(420, 860), (850, 864)], 30)], 2.4, .9, kas=.6); T('15〜20%', 760, 940, 46, 3.2, .4)
    if n == 9:
        S(bank(300, 600, .6), 0, .7); S(shop(700, 760, .65), .6, .7); S(person(380, 1110, 220), 1.2, .8)
        S(arrow([(410, 620), (560, 640), (640, 690)], 7), 1.9, .5); S(arrow([(640, 860), (560, 960), (460, 1000)], 7), 2.4, .5, red=True); T('給与', 610, 1000, 40, 2.8, .3)
    if n == 10:
        T('借入', 330, 560, 110, 0.0, .7, BR); S([([(495, 545), (585, 545)], 9), ([(495, 580), (585, 580)], 9), ([(570, 505), (510, 620)], 8)], .8, .35, red=True); T('売上', 750, 560, 110, 1.1, .7, BR)
        S([(circle(750, 870, 85, -1.7, 6.0), 9)], 1.8, .6); T('税', 750, 870, 70, 2.3, .3, BR)
        S(arrow([(330, 660), (360, 900), (560, 1060), (700, 1040)], 8), 2.6, .7); S([([(680, 800), (820, 940)], 12)], 3.2, .3, red=True)
    if n == 11:
        S(shop(540, 560, .7), 0, .8); S(pot(540, 1000, 1.0), .8, .9)
        for k in range(7): S(coin(470 + (k % 3) * 70, 860 + k * 6 + (k // 3) * 55, 26), 1.7 + k * .18, .25)
    if n == 12:
        T('1000万円', 540, 330, 140, 0.0, 1.1, BR, True)
        S(shop(540, 820, .8), .9, .8); T('年4%で借りる', 540, 1010, 50, 1.6, .7); T('年10%で回す', 540, 1100, 50, 2.3, .7, red=True)
    if n == 13:
        T('+60万円', 540, 330, 150, 0.0, 1.0, BR, True)
        T('増える　100万円', 540, 680, 56, 1.0, .9); T('利息　−40万円', 540, 800, 56, 1.9, .8)
        S([([(280, 880), (800, 884)], 7)], 2.7, .4); T('残る　60万円', 540, 960, 64, 3.0, .8, red=True); S([([(330, 1020), (760, 1026)], 10)], 3.6, .4, red=True, kas=.6)
    if n == 14:
        for k in range(4):
            for j in range(k + 2): S(coin(270 + k * 180, 1080 - j * 64, 34), .2 + k * .55 + j * .06, .3)
        S(arrow([(250, 820), (500, 700), (860, 560)], 9), 2.7, .6, red=True)
    if n == 15:
        S([(circle(540, 820, 300, -1.4, 5.9), 24)], 0.0, 1.6, kas=.9)
        S(bank(540, 560, .4), .9, .4); S(shop(780, 960, .4), 1.3, .4); S(coin(260, 960, 30), 1.7, .3)
    if n == 16: S(shop(540, 900, 1.2), 0, .9); S(house(540, 700, .9), 1.0, 1.0, red=True); T('社宅', 540, 1110, 48, 1.9, .4)
    if n == 17:
        S(shop(540, 820, .7), 0, .7)
        for k, (lab, x, y) in enumerate([('家賃', 270, 600), ('車', 810, 600), ('通信', 270, 1040), ('出張', 810, 1040)]):
            S([(circle(x, y, 80, -1.7, 6.0), 7)], .7 + k * .35, .3); T(lab, x, y, 50, .9 + k * .35, .3, BR)
    if n == 18: S([(circle(540, 760, 270, -1.3, 5.95), 26)], 0, 1.4, red=True, kas=.9); S(person(540, 1110, 300, arms='up'), 1.2, 1.2)
    if n == 19: S(person(380, 1100, 280, walk=0.6), 0, 1.0); S([([(500, 1080), (680, 1040), (880, 970)], 14)], 1.1, 1.0, kas=.8)
    return I

KW = {1: '変えられません', 2: '本質', 3: '事業をしろ', 4: '限界', 5: 'やみくもに', 6: '仕組み', 7: '約8割', 8: '利率が低い', 9: 'そこから', 10: '売上じゃない',
      11: 'キャッシュ', 12: '年10%', 13: '60万円', 14: '増やしていく', 15: '回し続ける', 16: '社宅', 17: '経費', 18: '怖がらない', 19: '昨日のあなた', 20: ''}

def build():
    OBJ = {}
    for n in range(1, 21):
        st = SC[n - 1]['start']; L = []; items = sc_items(n); dur = SC[n - 1]['end'] - st
        mx = max([t0 + d for _, _, t0, d in items] + [0.01]); fs = min(1.0, (dur - 0.45) / mx)
        items = [(k, a, t0 * fs, d * fs) for k, a, t0, d in items]
        for kind, a, t0, d in items:
            o = Stroke(a[0], a[1], red=a[2], kasure=a[3]) if kind == 'S' else Text(a[0], a[1], a[2], a[3], a[4], a[5])
            L.append((o, st + t0, d, kind))
        # subtitle (mincho), handwritten reveal
        chunks = [c['display'] for c in SC[n - 1]['chunks']]
        if n == 20: chunks = ['情報提供目的です。', '投資判断はご自身で。']
        lines = [[]]; acc = 0; f = font(F_MIN % 500, 48); dd = ImageDraw.Draw(Image.new('L', (4, 4)))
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
            o = Text(s, 540, y, 48, F_MIN % 500, False, bold_ranges=br, boldpath=F_MIN % 900, spacing=2)
            L.append((o, tsub, per * len(s), 'P')); tsub += per * len(s) + 0.05; y += 74; pos += len(s)
        sc = SP['scenes'][n - 1]; nt = (sc.get('note').split('／') if sc.get('note') else []) + ([SP['asof']] if sc.get('asof') else [])
        for k, ln in enumerate(nt): L.append((Text(ln, 540, 182 + k * 34, 22, F_MIN % 400), st + 0.1, 0.01, 'N'))
        OBJ[n] = L
    return OBJ
OBJ = build()

def scene_at(t):
    for i, s in enumerate(SC):
        if t < s['end'] or i == len(SC) - 1: return i + 1

def frame(t):
    n = scene_at(t); Ak = np.zeros((H, W), np.float32); Ar = np.zeros((H, W), np.float32)
    for m, fade in ((n - 1, 1 - min(1, (t - SC[n - 1]['start']) / 0.45)), (n, 1.0)):
        if m < 1 or fade <= 0: continue
        for o, t0, d, kind in OBJ[m]:
            if t < t0: continue
            prog = 1.0 if d <= 0.02 else min(1, (t - t0) / d)
            a = o.alpha(prog) * fade * (0.55 if kind == 'N' else 1)
            x0, y0, x1, y1 = o.box; tgt = Ar if o.red else Ak
            np.maximum(tgt[y0:y1, x0:x1], a, out=tgt[y0:y1, x0:x1])
    # wet ink bleed
    Ak2 = np.clip(Ak + gaussian_filter(Ak, 1.6) * 0.18, 0, 1); Ar2 = np.clip(Ar + gaussian_filter(Ar, 1.6) * 0.18, 0, 1)
    c = PAPER * (1 - Ak2[..., None] * (1 - INK)) * (1 - Ar2[..., None] * (1 - RED) * 0.95)
    # gentle light flicker on paper
    c *= 1 + 0.006 * math.sin(t * 1.3)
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
        for ts in sys.argv[sys.argv.index('--still') + 1:]: frame(float(ts)).save(f'{OUT}/w_{float(ts):05.1f}.png')
    elif '--events' in sys.argv: events()
    elif '--chunk' in sys.argv:
        i, k = map(int, sys.argv[sys.argv.index('--chunk') + 1:][:2]); N = int(round(DUR * FPS)); a, b = N * i // k, N * (i + 1) // k
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', f'{OUT}/wseg_{i}.mp4'], stdin=subprocess.PIPE)
        for f in range(a, b): p.stdin.write(frame(f / FPS).tobytes())
        p.stdin.close(); p.wait()
