"""Mockup: walking through a forest path rendered as a point cloud (procedural forest, our own)."""
import numpy as np
from PIL import Image, ImageFilter
W, H = 1080, 1920; rng = np.random.default_rng(4)
P, C = [], []
def add(p, c): P.append(p); C.append(np.broadcast_to(np.asarray(c, float), p.shape).copy() if np.ndim(c) == 1 else c)
xc = lambda z: 1.2 * np.sin(z / 18) + 0.6 * np.sin(z / 7.3)
L = 90
# ground: dense on the path, sparser in the forest floor
n = 3200000; z = rng.uniform(-2, L, n) ** 1.0; x = xc(z) + rng.normal(0, 1, n) * np.where(rng.random(n) < 0.55, 1.3, 9)
onpath = np.abs(x - xc(z)) < 1.6
y = rng.normal(0, 0.015, n) * onpath + (~onpath) * (0.15 * np.sin(x * 0.8) * np.cos(z * 0.6) + rng.normal(0, 0.05, n))
g = np.where(onpath, 0.85, 0.35)[:, None] * np.array([0.92, 0.95, 0.9]) * (0.6 + 0.4 * rng.random((n, 1)))
add(np.stack([x, y, z], 1), g)
# trees
def tree(bx, bz, h, r):
    k = int(h * r * 9000); t = rng.random(k) ** 0.8 * h; a = rng.uniform(0, 6.283, k); lean = rng.normal(0, 0.08, 2)
    rr = r * (1 - 0.6 * t / h)
    pts = np.stack([bx + lean[0] * t + rr * np.cos(a), t, bz + lean[1] * t + rr * np.sin(a)], 1)
    add(pts, np.array([0.55, 0.52, 0.46]) * (0.5 + 0.5 * rng.random((k, 1))))
    # branches + foliage blobs, leaning toward the path (canopy arch)
    toward = np.sign(xc(bz) - bx)
    for _ in range(rng.integers(5, 11)):
        y0 = h * rng.uniform(0.35, 0.95); ang = rng.uniform(0, 6.283); ln = rng.uniform(1.5, 4.5)
        d = np.array([np.cos(ang) + 1.4 * toward, 0.45 + rng.random() * 0.5, np.sin(ang)]); d /= np.linalg.norm(d)
        s = rng.random(600)[:, None]; base = np.array([bx + lean[0] * y0, y0, bz + lean[1] * y0])
        add(base + s * ln * d + rng.normal(0, 0.03, (600, 3)), (0.5, 0.48, 0.42))
        end = base + ln * d
        rad = rng.uniform(1.0, 2.6); nc = int(rng.uniform(40, 90))
        cc = rng.normal(0, 1, (nc, 3)); cc /= np.linalg.norm(cc, axis=1, keepdims=True); cc *= rad * rng.random((nc, 1)) ** 0.5; cc[:, 1] *= 0.7
        for c0 in cc:   # leafy clumps
            m = int(rng.uniform(160, 600)); q = rng.normal(0, rng.uniform(0.06, 0.22), (m, 3))
            add(end + c0 + q, np.array([0.55, 0.66, 0.50]) * (0.35 + 0.65 * rng.random((m, 1))))
for side in (-1, 1):
    zz = 0.0
    while zz < L:
        zz += rng.uniform(1.2, 3.0); off = rng.uniform(2.0, 4.5) if rng.random() < 0.7 else rng.uniform(4.5, 12)
        tree(xc(zz) + side * off, zz, rng.uniform(7, 15), rng.uniform(0.15, 0.4))
# undergrowth
for _ in range(220):
    zz = rng.uniform(0, L); side = rng.choice([-1, 1]); bx = xc(zz) + side * rng.uniform(1.8, 8); m = 3000
    q = rng.normal(0, 1, (m, 3)) * [0.8, 0.45, 0.8]; q[:, 1] = np.abs(q[:, 1])
    add(np.array([bx, 0, zz]) + q, np.array([0.5, 0.6, 0.45]) * (0.3 + 0.7 * rng.random((m, 1))))
P = np.concatenate(P); C = np.concatenate(C); print('points', len(P))
# floating motes
M = 2500; motes = np.stack([rng.uniform(-10, 10, M), rng.uniform(0.2, 9, M), rng.uniform(0, L, M)], 1)

def render(cz, name):
    cam = np.array([xc(cz), 1.6, cz]); fl = 820; yaw = np.arctan2(xc(cz + 10) - xc(cz), 10)
    d = P - cam; cy, sy = np.cos(yaw), -np.sin(yaw)
    X = d[:, 0] * cy - d[:, 2] * sy; Z = d[:, 0] * sy + d[:, 2] * cy; Y = d[:, 1]
    m = Z > 0.3; X, Y, Z, c = X[m], Y[m], Z[m], C[m]
    u = (W / 2 + fl * X / Z).astype(int); v = (H * 0.52 - fl * Y / Z).astype(int)
    ok = (u >= 0) & (u < W) & (v >= 0) & (v < H); u, v, Z, c = u[ok], v[ok], Z[ok], c[ok]
    fog = np.exp(-Z / 30)[:, None]
    glow = np.exp(-((Z - 55) / 22) ** 2)[:, None] * 0.0
    w = c * (fog * 0.9 + glow) * np.clip(3.0 / Z, 0.25, 1.6)[:, None]
    # light at the end of the tunnel: points near the far path centre get brighter
    far = np.exp(-((u - W / 2) ** 2 + (v - H * 0.55) ** 2) / (2 * 170 ** 2))[:, None] * np.exp(-((Z - 30) / 18) ** 2)[:, None]
    w = w + c * far * 0.2
    acc = np.zeros((H * W, 3)); idx = v * W + u
    for k in range(3): np.add.at(acc[:, k], idx, w[:, k] * 0.55)
    img = 1 - np.exp(-acc.reshape(H, W, 3) * 1.1)
    # motes
    dm = motes - cam; Xm = dm[:, 0] * cy - dm[:, 2] * sy; Zm = dm[:, 0] * sy + dm[:, 2] * cy; Ym = dm[:, 1]
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    from PIL import ImageDraw
    dr = ImageDraw.Draw(im)
    for xm, ym, zm in zip(Xm, Ym, Zm):
        if zm < 0.5: continue
        uu, vv = W / 2 + fl * xm / zm, H * 0.52 - fl * ym / zm; s = min(7, 9 / zm); b = int(255 * min(1, 3 / zm) * np.exp(-zm / 40))
        if 0 <= uu < W and 0 <= vv < H and b > 20: dr.rectangle([uu - s / 2, vv - s / 2, uu + s / 2, vv + s / 2], fill=(b, b, b))
    a = np.asarray(im, float) / 255; bl = np.asarray(im.filter(ImageFilter.GaussianBlur(10)), float) / 255
    out = 1 - (1 - a) * (1 - 0.35 * bl)
    Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(f'pitch/{name}.png')
render(2, 'fp1'); render(33, 'fp2')
