#!/usr/bin/env python3
"""Aged-parchment world map (self-made; no stock images). Usage: oldmap.py land.png grat.png out.png"""
import sys
import cv2
import numpy as np

land_p, grat_p, out = sys.argv[1:4]
land = cv2.imread(land_p, 0).astype(np.float32) / 255
grat = cv2.imread(grat_p, 0).astype(np.float32) / 255
H, W = land.shape
K = W / 3840  # constants below were tuned at 3840 px wide
rng = np.random.default_rng(1931)


def fbm(octaves=7, base=6, seed=0, persist=0.55):
    r = np.random.default_rng(seed); acc = np.zeros((H, W), np.float32); amp = 1.0; tot = 0
    for o in range(octaves):
        n = base * 2 ** o
        g = r.random((max(2, int(n * H / W)) + 1, n + 1)).astype(np.float32)
        acc += cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC) * amp; tot += amp; amp *= persist
    acc /= tot
    return (acc - acc.min()) / (acc.max() - acc.min() + 1e-6)


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
n1, n2, n3 = fbm(seed=1), fbm(seed=2, base=3), fbm(seed=3, base=int(40 * K), octaves=4)

# paper
paper_c = np.array([224, 194, 140], np.float32); edge_c = np.array([150, 98, 44], np.float32)
t = np.clip(0.15 + 0.55 * d ** 1.6 + 0.35 * (n2 - 0.5) + 0.12 * (n1 - 0.5), 0, 1)[..., None]
img = paper_c * (1 - t) + edge_c * t
img *= (0.93 + 0.12 * n3)[..., None]
# stains
for _ in range(26):
    m = np.zeros((H, W), np.float32)
    cv2.ellipse(m, (int(rng.uniform(0, W)), int(rng.uniform(0, H))), (int(K * rng.uniform(60, 420)), int(K * rng.uniform(40, 300))), rng.uniform(0, 180), 0, 360, 1, -1)
    m = cv2.GaussianBlur(m, (0, 0), K * rng.uniform(20, 80)) * (0.6 + 0.6 * n1)
    ring = np.clip(m * 4, 0, 1) * (1 - np.clip(m * 4, 0, 1)) * 4  # tide-line at stain edge
    k = rng.uniform(-0.08, 0.10)
    img *= (1 - k * m - abs(k) * 0.6 * ring)[..., None]
# folds
for x0 in (W * 0.33, W * 0.66):
    g = np.exp(-((xx - x0 - 30 * K * (n2 - 0.5)) / (5 * K)) ** 2); img *= (1 - 0.10 * g)[..., None]; img += (14 * np.exp(-((xx - x0 - 8 * K) / (6 * K)) ** 2))[..., None]
y0 = H * 0.5
g = np.exp(-((yy - y0 - 30 * K * (n1 - 0.5)) / (5 * K)) ** 2); img *= (1 - 0.10 * g)[..., None]

# graticule (faint ink)
img *= (1 - 0.10 * cv2.GaussianBlur(grat, (0, 0), 1.2 * K))[..., None]

# land: roughened edge, mottled fill, darker rim
lm = cv2.GaussianBlur(land, (0, 0), 2.0 * K)
lm = np.clip((lm - 0.5 + 0.35 * (fbm(seed=9, base=int(80 * K), octaves=3) - 0.5)) * 6 + 0.5, 0, 1)
inner = cv2.GaussianBlur(lm, (0, 0), 10 * K)
rim = np.clip(lm - inner, 0, 1) * 1.8
mott = fbm(seed=5, base=30, octaves=5)
land_c = np.array([178, 116, 46], np.float32)
dark = (0.70 + 0.30 * mott - 0.25 * rim)[..., None]
landcol = land_c * dark
worn = cv2.GaussianBlur((fbm(seed=6, base=int(260 * K), octaves=2) > 0.86).astype(np.float32), (0, 0), 3 * K) * 0.25  # paper showing through
a = (lm * (0.80 - worn))[..., None]
img = img * (1 - a) + (img * 0.55 + landcol * 0.45) * a * 0 + landcol * a * 0 + (img * (landcol / 255)) * a * 1.0 + 0 * a
# scratches
scr = np.zeros((H, W), np.float32)
for _ in range(int(70 * K)):
    x, y = rng.uniform(0, W), rng.uniform(0, H); ang = rng.uniform(-1.7, -1.4) if rng.random() < .6 else rng.uniform(0, np.pi); L = K * rng.uniform(40, 420)
    cv2.line(scr, (int(x), int(y)), (int(x + L * np.cos(ang)), int(y + L * np.sin(ang))), float(rng.uniform(.3, 1)), 1, cv2.LINE_AA)
img += (cv2.GaussianBlur(scr, (0, 0), 0.8 * K) * 34)[..., None]
# specks
sp = (rng.random((H, W)) < 0.00003).astype(np.float32); sp = cv2.GaussianBlur(cv2.dilate(sp, np.ones((3, 3))), (0, 0), 1.2)
img *= (1 - 0.6 * np.clip(sp * 4, 0, 1))[..., None]
# vignette + burnt edge
img *= (1 - 0.35 * np.clip(d - 0.75, 0, 1) ** 1.2 - 0.25 * np.clip(d - 1.1, 0, 1))[..., None]
q = [cv2.IMWRITE_JPEG_QUALITY, 93] if out.endswith('.jpg') else []
cv2.imwrite(out, cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR), q)
