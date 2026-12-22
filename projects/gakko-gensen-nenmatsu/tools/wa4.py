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

# ---------------- side-scroller: Yui walks right; world scrolls ----------------
GY = 1110; HX = 260; HH = 340   # ground y, walker screen x, walker height
def rect(x0, y0, x1, y1, wd=6): return [(dens([(x0, y0), (x1 + 4, y0 - 3), (x1, y1 + 2), (x0 - 3, y1), (x0 + 2, y0 - 6)]), wd)]
def dens(pts, step=12):
    out = []
    for (ax, ay), (bx, by) in zip(pts[:-1], pts[1:]):
        k = max(2, int(math.hypot(bx - ax, by - ay) / step)); out += [(ax + (bx - ax) * i / k, ay + (by - ay) * i / k) for i in range(k)]
    return out + [pts[-1]]
def envelope(cx, cy, s=1.0, bulge=0):
    w, h = 150 * s, 105 * s
    return [(dens([(cx - w, cy - h), (cx + w, cy - h + 4), (cx + w + bulge * .3, cy + h), (cx - w - bulge * .3, cy + h + 3), (cx - w + 2, cy - h - 6)]), 7 * s),
            ([(cx - w, cy - h), (cx, cy - h * .15 + bulge * .2), (cx + w, cy - h)], 6 * s)]

# camera: per-scene speed so scenes never overlap
NF = int(DUR * FPS) + 2; tt = np.arange(NF) / FPS; vv = np.zeros(NF)
for i, s in enumerate(SC):
    d = s['end'] - s['start']; v = max(115.0, 470.0 / d)
    vv[(tt >= s['start']) & (tt < s['end'] + (1 if i == len(SC) - 1 else 0))] = v
vv[tt >= SC[-1]['end']] = vv[tt < SC[-1]['end']][-1]
k = int(FPS * .6); vv = np.convolve(np.pad(vv, k, mode='edge'), np.ones(2 * k + 1) / (2 * k + 1), 'valid')
CAM = np.concatenate([[0], np.cumsum(vv[:-1]) / FPS]) + 200
def cam(t): return float(np.interp(t, tt, CAM))

MONTHS = {1: [('4月', .2)], 7: [('5月', .15), ('6月', .45), ('7月', .75)], 8: [('秋', .2)], 11: [('11月', .2)], 13: [('12月', .25)]}

def sc_items(n, hx):
    """local coords: x centred on anchor, y absolute (band 330..770). hx(t_rel) -> walker local x."""
    I = []
    def S(strokes, t0, dur, red=False, kas=0.5):
        tot = sum(len(smooth(p)) for p, w in strokes); t = t0
        for p, w in strokes:
            d = dur * len(smooth(p)) / tot; I.append(('S', (p, w, red, kas), t, d * 0.9)); t += d
    def T(txt, x, y, size, t0, dur, path=F_BR, red=False): I.append(('T', (txt, x, y, size, path, red), t0, dur))
    KL = F_KL % 600
    def mark(x, y, t0): S([(circle(x, y, 17, -1.7, 6.0), 7)], t0, .16, red=True)
    if n == 1: S(envelope(0, 540), 0, .8); T('給料', 0, 560, 60, .7, .4)
    if n == 2:
        S(rect(-190, 340, 190, 770, 7), 0, .7); T('給与明細', 0, 400, 50, .5, .4)
        for k in range(4): S([([(-150, 490 + k * 70), (150, 493 + k * 70)], 3)], .8 + k * .1, .1)
    if n == 3:
        T('支給額', -130, 400, 44, 0, .3, KL); S([([(-200, 460), (210, 463)], 30)], .2, .5, kas=.3)
        T('振込額', -130, 580, 44, .7, .3, KL); S([([(-200, 640), (60, 642)], 30)], .9, .4, kas=.3)
        S([(dens([(70, 605), (212, 603), (214, 677), (68, 679), (70, 600)]), 6)], 1.4, .4, red=True); T('差', 140, 735, 50, 1.8, .2, F_BR, True)
    if n == 4:
        S([([(-160, 360), (-140, 400), (-140, 720), (-160, 760)], 8)], 0, .4, red=True)
        T('所得税', 40, 450, 70, .4, .5); T('保険料', 40, 660, 70, 1.0, .5)
    if n == 5:
        T('給料', -170, 520, 56, 0, .3); S(arrow([(-120, 520), (-80, 514), (-45, 522)], 6), .35, .25)
        T('会社', 10, 520, 56, .5, .3); S(arrow([(65, 520), (105, 514), (140, 522)], 6), .85, .25, red=True)
        T('国', 190, 520, 62, 1.05, .25); T('先に払う', 100, 440, 36, 1.3, .3, KL, True)
    if n == 6: T('源泉徴収', 0, 520, 116, 0, 1.1, F_BR, True); S([([(-230, 610), (0, 600), (230, 614)], 8)], 1.2, .4)
    if n == 7:
        T('毎月', 0, 450, 100, 0, .6)
        for k in range(3): mark(-110 + k * 110, 600, .7 + k * .5)
    if n == 8:
        S(rect(-150, 350, 150, 760, 7), 0, .6); T('生命保険', 0, 420, 48, .5, .4)
        for k in range(3): S([([(-110, 520 + k * 60), (110, 523 + k * 60)], 3)], .9 + k * .08, .1)
        S([(circle(90, 700, 34, -1.7, 6.0), 7)], 1.2, .25, red=True)
    if n == 9:
        S(rect(-220, 430, -70, 660, 6), 0, .4); T('保険', -145, 545, 46, .3, .2)
        for k in range(3): mark(60 + k * 70, 545, .5 + k * .08)
        S([([(-60, 545), (-10, 547)], 6)], .9, .2); S([([(-55, 505), (5, 585)], 9), ([(5, 505), (-55, 585)], 9)], 1.2, .3, red=True)
    if n == 10:
        for k in range(5): mark(-200 + k * 100, 400, .05 + k * .07)
        T('見込み', 0, 580, 116, .5, .8, F_BR, True); S([([(-200, 670), (0, 662), (210, 674)], 7)], 1.4, .3)
    if n == 11:
        for k in range(3): S(rect(-170 + k * 25, 380 + k * 25, 120 + k * 25, 720 + k * 25, 6), .1 + k * .25, .3)
        T('申告書', 5, 560, 56, 1.0, .4)
    if n == 12:
        S(rect(-220, 380, 30, 740, 6), 0, .35); T('申告書', -95, 440, 42, .3, .25)
        S(rect(-110, 540, 110, 740, 6), .6, .35); T('保険', 0, 640, 44, .9, .25)
        S(arrow([(130, 600), (180, 590), (225, 602)], 7), 1.2, .3, red=True); T('提出', 170, 520, 40, 1.4, .25, KL)
    if n == 13:
        T('1年分を', 0, 430, 64, .1, .5, KL); T('計算し直す', 0, 540, 64, .6, .7, KL)
        S(arrow([(230, 650), (0, 700), (-220, 660)], 7), 1.3, .5, red=True)
    if n == 14: T('年末調整', 0, 540, 112, 0, 1.0); S([(circle(0, 540, 260, -2.2, 5.9, 120), 11)], 1.1, .6, red=True, kas=.7)
    if n == 15: S(envelope(0, 560, 1.1, bulge=60), 0, .7); T('給料', 0, 580, 62, .7, .3); T('少し多い', 120, 390, 44, 1.1, .3, KL, True)
    if n == 16:
        for k in range(3): S([(circle(150 - k * 18, 400 + k * 45, 24, -1.7, 6.0), 7)], 0 + k * .1, .15, red=True)
        x1 = hx(1.4) + 40; S(arrow([(110, 470), (40, 420), (x1 + 60, 600), (x1, 740)], 9), .5, .8, red=True); T('戻る', 60, 360, 54, 1.2, .3, F_BR, True)
    if n == 17:
        S([(dens([(-210, 750), (-60, 750), (-60, 600), (90, 600), (90, 440), (220, 440)]), 8)], 0, .8)
        T('160万円', -120, 700, 40, .6, .3, KL); T('178万円', 150, 390, 52, 1.0, .4, KL, True); S(arrow([(-130, 640), (20, 520), (140, 470)], 7), 1.4, .4, red=True)
    if n == 18:
        for k in range(5): mark(-200 + k * 100, 420, .03 + k * .05)
        S([([(-220, 500), (-212, 540), (212, 540), (220, 500)], 7)], .4, .4); S(arrow([(0, 548), (2, 610), (0, 650)], 7), .8, .25); T('まとめて反映', 0, 710, 48, 1.0, .4, KL)
    if n == 19:
        S(person(80, GY, 280), 0, .7); T('同期', 80, GY - 300, 40, .6, .2, KL)
        S(rect(-200, 420, -20, 640, 6), .8, .3); T('申告書', -110, 480, 38, 1.0, .2); S([([(-200, 420), (-20, 640)], 9), ([(-20, 420), (-200, 640)], 9)], 1.3, .3, red=True)
    if n == 20:
        S(rect(-190, 340, 190, 770, 7), 0, .6); T('給与明細', 0, 400, 50, .4, .3)
        for k in range(3): S([([(-150, 490 + k * 60), (150, 493 + k * 60)], 3)], .7 + k * .08, .08)
        T('年末調整', -20, 700, 44, 1.0, .3, KL); S([(circle(0, 700, 150, -2.0, 5.9, 45), 7)], 1.3, .4, red=True)
    if n == 21: S([(circle(0, 560, 200, -1.3, 5.95), 20)], 0, 1.2, kas=.9)
    return I

KW = {1: '給料日', 2: '手が止まる', 3: '合わない', 4: '税金', 5: '先に払っていた', 6: '「源泉徴収」', 7: '毎月', 8: '生命保険', 9: '知らない', 10: '「見込み」', 11: '書類', 12: '証明書',
      13: '計算し直す', 14: '「年末調整」', 15: '少し多い', 16: '戻ってきた', 17: '178万円', 18: 'まとめて', 19: '戻らなかった', 20: 'この物語'}

def build():
    WORLD, SUBS = [], []
    end_x = cam(DUR) + W + 400
    WORLD.append((Stroke(dens([(0, GY + 2), (end_x / 2, GY - 3), (end_x, GY + 1)], 40), 6, kasure=0.0), -9, 0.01, 'G'))
    for n in range(1, len(SC) + 1):
        st = SC[n - 1]['start']; dur = SC[n - 1]['end'] - st; lead = 0.35
        ax = cam(st + lead) + 690
        hx = lambda tr, st=st, ax=ax: cam(st + lead + tr) + HX - ax
        items = sc_items(n, hx); mx = max([t0 + d for _, _, t0, d in items] + [0.01]); fs = min(1.0, (dur - lead - 0.25) / mx)
        r3 = np.random.default_rng(n * 17)
        for kind, a, t0, d in items:
            t0 = lead + t0 * fs + r3.uniform(0, .05); d = d * fs * r3.uniform(.85, 1.12)
            o = Stroke(np.asarray(a[0], float) + [ax, 0], a[1], red=a[2], kasure=a[3]) if kind == 'S' else Text(a[0], a[1] + ax, a[2], a[3], a[4], a[5])
            WORLD.append((o, st + t0, d, kind))
        for lab, fr in MONTHS.get(n, []):
            tm = st + dur * fr; mx_ = cam(tm) + HX + 160; red = lab == '12月'
            WORLD.append((Stroke([(mx_, GY - 24), (mx_ + 2, GY + 26)], 6), tm, .15, 'S'))
            WORLD.append((Text(lab, mx_, GY + 70, 54 if red else 44, F_BR, red), tm + .1, .3, 'T'))
            if red: WORLD.append((Stroke(circle(mx_, GY + 72, 62, -1.9, 5.9, 48), 7, red=True), tm + .45, .45, 'S'))
        sc = SP['scenes'][n - 1]
        if sc.get('note'): WORLD.append((Text(sc['note'], ax, 300, 26, F_MIN % 500), st + lead + .3, 0.01, 'N'))
        # subtitles (screen-fixed)
        chunks = [c['display'] for c in SC[n - 1]['chunks']]
        lines = [[]]; acc = 0; f = font(F_KL % 400, 50); dd = ImageDraw.Draw(Image.new('L', (4, 4)))
        for c in chunks:
            w = dd.textbbox((0, 0), c, font=f)[2]
            if acc + w > 760 and lines[-1]: lines.append([]); acc = 0
            lines[-1].append(c); acc += w
        txt_all = ''.join(chunks); kw = KW.get(n, ''); k0 = txt_all.find(kw) if kw else -1
        y = 1245 if len(lines) <= 2 else 1215; pos = 0; tsub = st + 0.15; per = min(0.085, (dur - 0.7) / max(1, len(txt_all)))
        for ln in lines:
            s_ = ''.join(ln); br = []
            if k0 >= 0:
                a_, b_ = max(k0 - pos, 0), min(k0 + len(kw) - pos, len(s_))
                if a_ < b_: br = [(a_, b_)]
            SUBS.append((Text(s_, 520, y, 50, F_KL % 400, False, bold_ranges=br, boldpath=F_KL % 600, spacing=1, jit=.3), tsub, per * len(s_), n))
            tsub += per * len(s_) + 0.04; y += 76; pos += len(s_)
    return WORLD, SUBS
WORLD, SUBS = build()

def scene_at(t):
    for i, s in enumerate(SC):
        if t < s['end'] or i == len(SC) - 1: return i + 1

def walker(t):
    """Yui: ink figure walking; returns alpha mask on screen."""
    m = np.zeros((H, W), np.uint8); dist = cam(t); ph = dist / 95.0
    u = HH / 8.0; bob = abs(math.sin(ph)) * 7; foot = GY - 4; hip = (HX, foot - 3.8 * u - bob)
    neck = (HX + 6, foot - 6.4 * u - bob); head = (HX + 10, foot - 7.2 * u - bob)
    def L(p, q, w): cv2.line(m, (int(p[0] * 4), int(p[1] * 4)), (int(q[0] * 4), int(q[1] * 4)), 255, int(w), cv2.LINE_AA, 2)
    def leg(sgn):
        a = 0.42 * math.sin(ph + sgn) ; kb = max(0, math.sin(ph + sgn + 1.2)) * 0.5
        knee = (hip[0] + math.sin(a) * 1.9 * u, hip[1] + math.cos(a) * 1.9 * u)
        ft = (knee[0] + math.sin(a - kb) * 1.9 * u, knee[1] + math.cos(a - kb) * 1.9 * u)
        L(hip, knee, u * .28); L(knee, ft, u * .26); L(ft, (ft[0] + u * .45, ft[1] + 2), u * .22)
    def arm(sgn, w):
        a = -0.45 * math.sin(ph + sgn); sh = (neck[0] - 2, neck[1] + .4 * u)
        el = (sh[0] + math.sin(a) * 1.25 * u, sh[1] + math.cos(a) * 1.25 * u); hd = (el[0] + math.sin(a + .35) * 1.2 * u, el[1] + math.cos(a + .35) * 1.2 * u)
        L(sh, el, w); L(el, hd, w * .95); return hd
    leg(math.pi); arm(0, u * .2)                       # far side
    L(neck, hip, u * .36)                              # torso
    cv2.circle(m, (int(head[0] * 4), int(head[1] * 4)), int(.62 * u * 4), 255, int(u * .2), cv2.LINE_AA, 2)
    cv2.circle(m, (int((head[0] - .55 * u) * 4), int((head[1] - .35 * u) * 4)), int(.24 * u * 4), 255, -1, cv2.LINE_AA, 2)  # hair bun
    leg(0); hd = arm(math.pi, u * .22)
    cv2.rectangle(m, (int((hd[0] - .35 * u) * 4), int((hd[1]) * 4)), (int((hd[0] + .45 * u) * 4), int((hd[1] + .75 * u) * 4)), 255, int(u * .16), cv2.LINE_AA, 2)  # bag
    a = m.astype(np.float32) / 255
    return gaussian_filter(a, .7) * (0.88 + 0.12 * gr(0, H, int(dist), int(dist) + W))

def frame(t):
    n = scene_at(t); x0 = int(round(cam(t))); x1 = x0 + W
    Ak = np.zeros((H, W), np.float32); Ar = np.zeros((H, W), np.float32)
    for o, t0, d, kind in WORLD:
        if t < t0: continue
        bx0, by0, bx1, by1 = o.box
        if bx1 <= x0 or bx0 >= x1: continue
        prog = 1.0 if d <= 0.02 else min(1, (t - t0) / d)
        sx0, sx1 = max(bx0, x0), min(bx1, x1); a = o.alpha(prog)[:, sx0 - bx0:sx1 - bx0] * (0.6 if kind == 'N' else 1)
        tgt = Ar if o.red else Ak; np.maximum(tgt[by0:by1, sx0 - x0:sx1 - x0], a, out=tgt[by0:by1, sx0 - x0:sx1 - x0])
    for o, t0, d, m in SUBS:
        if m not in (n, n - 1) or t < t0: continue
        fade = 1.0 if m == n else max(0, 1 - (t - SC[n - 1]['start']) / 0.2)
        if fade <= 0: continue
        prog = min(1, (t - t0) / max(d, .01)); bx0, by0, bx1, by1 = o.box
        np.maximum(Ak[by0:by1, bx0:bx1], o.alpha(prog) * fade, out=Ak[by0:by1, bx0:bx1])
    np.maximum(Ak, walker(t), out=Ak)
    Ak = np.clip(Ak + gaussian_filter(Ak, 1.6) * 0.18, 0, 1); Ar = np.clip(Ar + gaussian_filter(Ar, 1.6) * 0.18, 0, 1)
    pap = PAPER[:, np.arange(x0, x1) % TW]
    c = pap * (1 - Ak[..., None] * (1 - INK)) * (1 - Ar[..., None] * (1 - RED) * 0.95)
    c = c * LAMP * (1 + 0.012 * math.sin(t * 0.37) + 0.006 * math.sin(t * 1.9))
    ang = 0.2 * math.sin(t * 0.41) + 0.1 * math.sin(t * 1.13 + 1); tx = 3 * math.sin(t * 0.33) + 1.2 * math.sin(t * 1.7); ty = 3 * math.sin(t * 0.29 + 2) + 1.2 * math.sin(t * 1.4)
    M = cv2.getRotationMatrix2D((W / 2, H / 2), ang, 1.025); M[0, 2] += tx; M[1, 2] += ty
    c = cv2.warpAffine(np.ascontiguousarray(c, np.float32), M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    c += np.random.default_rng(int(t * 30)).normal(0, 0.006, (H // 2, W // 2, 1)).repeat(2, 0).repeat(2, 1)
    return Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8))

def events():
    ev = []
    for o, t0, d, kind in WORLD:
        if kind in ('N', 'G'): continue
        ev.append({'t': round(t0, 3), 'd': round(max(d, .05), 3), 'kind': 'brush' if kind == 'S' else 'brushtext', 'L': float(o.L), 'w': float(o.m.mean())})
    for o, t0, d, m in SUBS: ev.append({'t': round(t0, 3), 'd': round(max(d, .05), 3), 'kind': 'pen', 'L': float(o.L), 'w': 0.0})
    steps = []; ph0 = 0
    for f in range(int(DUR * FPS)):
        t = f / FPS; ph = cam(t) / 95.0
        if int(ph / math.pi) != int(ph0 / math.pi) and f > 0: steps.append(round(t, 3))
        ph0 = ph
    json.dump({'ev': ev, 'steps': steps}, open(OUT + '/write_events.json', 'w'))

if __name__ == '__main__':
    if '--still' in sys.argv:
        for ts in sys.argv[sys.argv.index('--still') + 1:]: frame(float(ts)).save(f'{OUT}/s_{float(ts):05.1f}.png')
    elif '--events' in sys.argv: events()
    elif '--chunk' in sys.argv:
        i, k = map(int, sys.argv[sys.argv.index('--chunk') + 1:][:2]); N = int(round(DUR * FPS)); a, b = N * i // k, N * (i + 1) // k
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', f'{OUT}/seg_{i}.mp4'], stdin=subprocess.PIPE)
        for f in range(a, b): p.stdin.write(frame(f / FPS).tobytes())
        p.stdin.close(); p.wait()
