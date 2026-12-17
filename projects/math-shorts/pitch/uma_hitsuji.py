"""Mockup: horse of light -> enveloping swirl -> sheep of light, 2027. Black background."""
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H = 1080, 1920; rng = np.random.default_rng(3)
EF = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109)

def mask(ch, size, flip=False):
    im = Image.new('RGBA', (160, 140)); ImageDraw.Draw(im).text((10, 5), ch, font=EF, embedded_color=True)
    a = im.split()[3].crop(im.split()[3].getbbox())
    if flip: a = a.transpose(Image.FLIP_LEFT_RIGHT)
    s = size / max(a.size); a = a.resize((int(a.size[0] * s), int(a.size[1] * s)), Image.LANCZOS)
    return np.asarray(a, float) / 255

def sample(m, n, cx, cy):
    h, w = m.shape; e = np.abs(np.gradient(m)[0]) + np.abs(np.gradient(m)[1])
    p = (m > 0.5) * (0.4 + 3 * np.clip(e * 4, 0, 1)); p = p.ravel() / p.sum()
    idx = rng.choice(h * w, n, p=p); y, x = np.divmod(idx, w)
    return np.stack([cx - w / 2 + x + rng.random(n), cy - h / 2 + y + rng.random(n)], 1)

def render(P, col, size=1.0, bright=1.0):
    acc = np.zeros((3, H * W))
    x, y = P[:, 0], P[:, 1]; m = (x >= 0) & (x < W) & (y >= 0) & (y < H)
    idx = y[m].astype(int) * W + x[m].astype(int)
    for c in range(3): np.add.at(acc[c], idx, col[m, c] * bright)
    img = 1 - np.exp(-acc.reshape(3, H, W) * 0.9)
    im = Image.fromarray((img.transpose(1, 2, 0) * 255).astype(np.uint8))
    out = np.asarray(im, float) / 255
    for r, k in ((2, 0.8), (10, 0.6), (40, 0.5)):
        b = np.asarray(im.filter(ImageFilter.GaussianBlur(r)), float) / 255; out = 1 - (1 - out) * (1 - k * b * (2 if r > 2 else 1))
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))

def stars(im, n=500):
    d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = rng.uniform(0, W), rng.uniform(0, H); r = 0.5 + 1.3 * rng.random() ** 4; v = int(90 + 140 * rng.random())
        d.ellipse([x - r, y - r, x + r, y + r], fill=(v, v, min(255, v + 20)))
    return im

def palette(n, a, b):
    t = rng.random(n)[:, None]; return (np.array(a) * (1 - t) + np.array(b) * t) * (0.6 + 0.8 * rng.random((n, 1)) ** 3)

N = 60000
GOLD, MOON, WHITE, ROSE = (1.0, 0.82, 0.5), (0.6, 0.75, 1.0), (1.0, 0.97, 0.92), (1.0, 0.7, 0.8)
Fn = ImageFont.truetype('public/fonts/' + 'cinzel-latin-400-normal.woff2', 40) if False else None

def title(im, text, y, size, op=1.0):
    from PIL import ImageFont as F
    try: f = F.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf', size)
    except Exception: f = F.load_default()
    d = ImageDraw.Draw(im); w = d.textlength(text, font=f); v = int(235 * op)
    d.text(((W - w) / 2, y), text, font=f, fill=(v, int(v * 0.9), int(v * 0.7)))
    return im

def silk(m, cx, cy, K=26, blur=22, cols=((1, .8, .5), (1, .97, .92)), warp=0.0, seed=0):
    """nested glowing contour lines of a blurred silhouette (filament look)"""
    h, w = m.shape; pad = 120
    big = np.zeros((h + 2 * pad, w + 2 * pad)); big[pad:pad + h, pad:pad + w] = m
    f = np.asarray(Image.fromarray((big * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur)), float) / 255
    yy, xx = np.mgrid[0:f.shape[0], 0:f.shape[1]]
    if warp: f = f + warp * np.sin(xx / 37 + seed) * np.sin(yy / 53 - seed) * f * (1 - f) * 4
    f = np.clip(f, 0, 1); gy, gx = np.gradient(f); g = np.hypot(gx, gy) * K + 1e-6
    q = f * K; d = np.abs(q - np.round(q))
    line = np.exp(-(d / g) ** 2 / 0.8) * (f > 0.02) * (f < 0.985)
    line *= 0.35 + 0.65 * (1 - f) ** 0.5           # outer lines brighter
    t = np.clip((xx - pad) / w, 0, 1)[..., None]
    col = np.array(cols[0]) * (1 - t) + np.array(cols[1]) * t
    canvas = np.zeros((H, W, 3)); x0, y0 = int(cx - f.shape[1] / 2), int(cy - f.shape[0] / 2)
    canvas[y0:y0 + f.shape[0], x0:x0 + f.shape[1]] += (0.35 * line)[..., None] * col
    return canvas

def finish(canvas, sparks=None):
    im = Image.fromarray((np.clip(canvas, 0, 1) * 255).astype(np.uint8))
    out = np.asarray(im, float) / 255
    for r, k in ((3, 0.6), (14, 0.5), (60, 0.45)):
        b = np.asarray(im.filter(ImageFilter.GaussianBlur(r)), float) / 255; out = 1 - (1 - out) * (1 - k * b * 1.6)
    im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
    return stars(im, 350)

def plot(cv, x, y, w, c):
    m = (x >= 0) & (x < W) & (y >= 0) & (y < H)
    np.add.at(cv, (y[m].astype(int), x[m].astype(int)), w[m, None] * c)

# 1: horse made of speed streaks
hm = mask('🐎', 820, flip=True); cx, cy = 540, 860
cv = silk(hm, cx, cy, K=9, blur=7, cols=((1.0, 0.62, 0.55), (1.0, 0.9, 0.62)), warp=0.06)
P = sample(hm, 2600, cx, cy)
for (x0, y0) in P:
    L = rng.uniform(30, 150) * (1.6 if rng.random() < 0.1 else 1); t = np.linspace(0, 1, int(L))
    x = x0 - L * t; y = y0 + 6 * np.sin(t * 3 + x0 * 0.01) * t
    u = (x0 - (cx - 410)) / 820; c = np.array((1.0, 0.6 + 0.3 * u, 0.55 + 0.1 * u)) * rng.uniform(0.5, 1.2)
    plot(cv, x, y, (1 - t) ** 1.5 * 0.55, c)
im = Image.fromarray((np.clip(cv, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
finish(np.asarray(im, float) / 255).save('pitch/u1.png')

# 2: enveloping vortex of filaments (spiral streaks rushing past)
cv = np.zeros((H, W, 3))
for k in range(900):
    z0 = rng.uniform(0.25, 4); th0 = rng.uniform(0, 6.283); r0 = 0.5 + 0.5 * rng.random()
    z = z0 - np.linspace(0, 0.25 * z0, 60); th = th0 + 1.4 / z
    x = 540 + 560 * r0 * np.cos(th) / z; y = 960 + 600 * r0 * np.sin(th) / z
    c = np.array((0.6, 0.75, 1.0)) if rng.random() < 0.5 else np.array((1.0, 0.82, 0.5))
    m = (x >= 0) & (x < W) & (y >= 0) & (y < H)
    w = (0.25 + 0.75 * np.linspace(1, 0, 60)) * min(1.5, 0.5 / z0 ** 0.5)
    for xi, yi, wi in zip(x[m].astype(int), y[m].astype(int), w[m]): cv[yi, xi] += c * wi
im = Image.fromarray((np.clip(cv, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
finish(np.asarray(im, float) / 255).save('pitch/u2.png')

# 3: sheep made of curls of light (wool) + 2027
sm = mask('🐑', 720, flip=False); cx, cy = 540, 840
cv = silk(sm, cx, cy, K=10, blur=9, cols=((0.85, 0.9, 1.0), (1.0, 0.95, 0.85)), warp=0.1, seed=2)
P = sample(sm, 850, cx, cy)
for (x0, y0) in P:
    r0 = rng.uniform(6, 22); a0 = rng.uniform(0, 6.283); t = np.linspace(0, 1, int(r0 * 9))
    ang = a0 + t * 2 * np.pi * 1.6; r = r0 * (1 - 0.75 * t)
    x = x0 + r * np.cos(ang); y = y0 + r * np.sin(ang)
    c = np.array((0.9, 0.93, 1.0)) if rng.random() < 0.6 else np.array((1.0, 0.9, 0.7))
    plot(cv, x, y, (0.3 + 0.7 * t) * 0.26 * rng.uniform(0.4, 1.2) * np.ones_like(t), c)
im = Image.fromarray((np.clip(cv, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
im = finish(np.asarray(im, float) / 255); title(im, '2 0 2 7', 1300, 110); title(im, 'HORSE  →  SHEEP', 1450, 34, 0.6); im.save('pitch/u3.png')
