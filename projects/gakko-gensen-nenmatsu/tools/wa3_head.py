"""Washi / sumi-ink renderer. wa.py OUT [--still t..] [--chunk i n] [--events]"""
import json, sys, math, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
W, H, FPS = 1080, 1920, 30
SPACE = 1080; TW = 3240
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
def make_paper(Wp=None):
    W = TW
    base = np.array([0.935, 0.905, 0.845], np.float32)
    n1 = gaussian_filter(rg.normal(0, 1, (H // 4, W // 4)), 5, mode='wrap'); n1 = np.kron(n1 / n1.std(), np.ones((4, 4)))[:H, :W]
    n2 = gaussian_filter(rg.normal(0, 1, (H, W)), 1.2, mode='wrap'); n2 /= n2.std()
    p = base[None, None] * (1 + 0.007 * n1[..., None] + 0.010 * n2[..., None])
    im = Image.new('L', (W, H), 128); d = ImageDraw.Draw(im)
    for k in range(15600):
        x, y = rg.uniform(0, W), rg.uniform(-50, H + 50); L = rg.uniform(20, 140); a = rg.uniform(0, np.pi); cv = rg.normal(0, 0.6)
        pts = [(x + L * t * np.cos(a + cv * t), y + L * t * np.sin(a + cv * t)) for t in np.linspace(0, 1, 8)]
        fc, wd = int(rg.choice([175, 185, 195, 200, 100])), int(rg.choice([1, 1, 1, 2]))
        for sh in (-W, 0, W): d.line([(px + sh, py) for px, py in pts], fill=fc, width=wd)
    f = (gaussian_filter(np.asarray(im, np.float32), 0.6, mode='wrap') - 128) / 128
    p *= (1 + 0.035 * f[..., None])
    p *= np.array([1, 0.99, 0.97])
    # gold leaf flakes
    for k in range(0):
        cx, cy = rg.uniform(0, W), rg.choice([rg.uniform(0, 260), rg.uniform(1560, H)]); r = rg.uniform(3, 14)
        poly = [(cx + r * rg.uniform(.5, 1.3) * np.cos(a), cy + r * rg.uniform(.5, 1.3) * np.sin(a)) for a in np.sort(rg.uniform(0, 6.28, 7))]
        m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(poly, fill=255); m = np.asarray(m, np.float32)[..., None] / 255 * rg.uniform(.5, .9)
        p = p * (1 - m) + m * np.array([0.83, 0.66, 0.30]) * rg.uniform(.9, 1.1)
    return np.clip(p, 0, 1).astype(np.float32)
PAPER = make_paper()
yy, xx = np.mgrid[0:H, 0:W]
LAMP = (1.03 - 0.10 * np.clip(((xx - 180) ** 2 + (yy + 250) ** 2) ** .5 / 2300, 0, 1.4)).astype(np.float32)[..., None] * np.array([1.0, 0.985, 0.955], np.float32)
BLOB = np.exp(-(((np.mgrid[0:520, 0:520] - 260) ** 2).sum(0)) / (2 * 120 ** 2)).astype(np.float32)
GRAIN = gaussian_filter(rg.random((H, TW)).astype(np.float32), 0.7, mode='wrap'); GRAIN = (GRAIN - GRAIN.min()) / (GRAIN.max() - GRAIN.min())
def gr(y0, y1, x0, x1): return GRAIN[y0:y1][:, np.arange(x0, x1) % TW]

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
        x0, y0 = max(x0, 0), max(y0, 0); y1 = min(y1, H); s.box = (x0, y0, x1, y1)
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
            g = gr(y0, y1, x0, x1); uu = np.clip(prm / s.L, 0, 1)
            dry = np.clip((uu - 0.55) / 0.45, 0, 1) * kasure
            m *= np.clip(1 - dry * (g > 0.42) * 1.4, 0, 1)
        m *= 0.86 + 0.14 * gr(y0, y1, x0, x1)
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
        x0, y0 = max(x0, 0), max(y0, 0); y1 = min(y1, H); s.box = (x0, y0, x1, y1)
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
        m = np.asarray(im, np.float32) / 255 * (0.9 + 0.1 * gr(y0, y1, x0, x1))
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

