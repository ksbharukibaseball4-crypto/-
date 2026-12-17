"""Mockups: hairline-filament flower / growing veins / drop ripples (our own generic style)."""
import numpy as np
from PIL import Image, ImageFilter
W, H = 1080, 1920
rng = np.random.default_rng(7)

def splat(acc, x, y, w, col):
    m = (x >= 0) & (x < W - 1) & (y >= 0) & (y < H - 1)
    x, y, w = x[m], y[m], w[m] if np.ndim(w) else np.full(m.sum(), w)
    xi, yi = x.astype(int), y.astype(int); fx, fy = x - xi, y - yi
    for dx, dy, k in ((0, 0, (1-fx)*(1-fy)), (1, 0, fx*(1-fy)), (0, 1, (1-fx)*fy), (1, 1, fx*fy)):
        idx = (yi + dy) * W + xi + dx
        for c in range(3): np.add.at(acc[c], idx, w * k * col[c])

def tone(acc, expo, bg, glow=(0.6, 18)):
    img = 1 - np.exp(-acc.reshape(3, H, W) * expo)
    im = Image.fromarray((np.clip(img, 0, 1).transpose(1, 2, 0) * 255).astype(np.uint8))
    bl = im.filter(ImageFilter.GaussianBlur(glow[1]))
    a = np.asarray(im, float) / 255; b = np.asarray(bl, float) / 255
    out = 1 - (1 - a) * (1 - glow[0] * b) * (1 - np.asarray(bg, float))
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))

def vignette(c0, c1, cx=0.5, cy=0.45, r=0.9):
    yy, xx = np.mgrid[0:H, 0:W]; d = np.hypot((xx / W - cx) * 0.56, yy / H - cy) / r * 1.6
    t = np.clip(d, 0, 1)[..., None]; return np.array(c0) * (1 - t) + np.array(c1) * t

def petal3d(acc, base, az, L, Wd, th0, th1, cup, ruf, seed, col, yaw=0.3, pitch=0.35, sc=1.0, nl=220, ns=420, wgt=0.04):
    """3D petal: spine leaves the base th0 from vertical, curling out to th0+th1; drawn as hairlines along its length."""
    r = np.random.default_rng(seed); ph = r.uniform(0, 6.3, 4)
    u = np.linspace(0, 1, ns); th = th0 + th1 * u ** 1.6
    rad = np.cumsum(np.sin(th) * L / ns); up = np.cumsum(np.cos(th) * L / ns)
    ca, sa = np.cos(az), np.sin(az)
    for v in np.linspace(-1, 1, nl):
        wid = Wd * np.sin(np.pi * u ** 0.7) ** 0.8 * (1 - 0.25 * u)
        s = v * wid
        n = cup * v * v * np.sin(np.pi * u) ** 0.5
        n = n + ruf * (u ** 2) * (np.abs(v) ** 1.5) * np.sin(9 * v + 7 * u + ph[0] + 3 * np.sin(5 * u + ph[1]))
        R = rad - n * np.cos(th); Y = up + n * np.sin(th)
        X = R * ca - s * sa; Z = R * sa + s * ca
        X2 = X * np.cos(yaw) - Z * np.sin(yaw); Z2 = X * np.sin(yaw) + Z * np.cos(yaw)
        Y2 = Y * np.cos(pitch) - Z2 * np.sin(pitch)
        splat(acc, base[0] + sc * X2, base[1] - sc * Y2, wgt * (0.3 + 0.7 * np.abs(v) ** 3), col)

def flower():
    acc = np.zeros((3, W * H))
    for k in range(60):
        t = np.linspace(0, 1, 900); off = (k - 30) * 0.45
        splat(acc, 600 + off + 50 * np.sin(t * 2.0 + 0.3) - 70 * t, 1920 - t * 1180, 0.05, (0.75, 0.85, 1.0))
    for base, sc, sd, yaw in [((530, 760), 1.0, 0, 0.0), ((470, 1250), 0.8, 1, 1.0), ((360, 1640), 0.6, 2, 2.1)]:
        n = 6; rr = np.random.default_rng(sd)
        for i in range(n):
            petal3d(acc, base, i * 2 * np.pi / n + rr.normal(0, 0.15), 330 * rr.uniform(0.85, 1.1), 170, 0.35 + rr.normal(0, 0.08), 1.0 + rr.normal(0, 0.15),
                    60, 45, sd * 10 + i, (0.80, 0.88, 1.0), yaw=yaw, pitch=0.3, sc=sc, wgt=0.03)
    return tone(acc, 1.6, vignette((0.06, 0.08, 0.12), (0.0, 0.0, 0.01)), (0.5, 20))

def veins():
    acc = np.zeros((3, W * H)); cx, cy = 540, 900
    for i in range(5):
        petal3d(acc, (cx, cy), i * 2 * np.pi / 5 + 0.3, 430, 250, 1.25, 0.35, 50, 40, 100 + i, (0.62, 0.78, 1.0), yaw=0, pitch=1.35, nl=200, wgt=0.05)
    pts = []
    while len(pts) < 2600:
        p = rng.uniform(-460, 460, 2); r = np.hypot(*p); th = np.arctan2(p[1], p[0])
        if 30 < r < 400 * (0.45 + 0.55 * np.abs(np.cos(2.5 * (th - 0.3))) ** 0.6): pts.append(p)
    A = np.array(pts); N = [np.zeros(2)]; par = [-1]
    for k in range(10): a = k * 2 * np.pi / 10; N.append(np.array([15 * np.cos(a), 15 * np.sin(a)])); par.append(0)
    for it in range(300):
        if len(A) == 0: break
        Nn = np.array(N); d = np.linalg.norm(A[:, None] - Nn[None], axis=2); near = d.argmin(1)
        grow = {}
        for ai in np.where(d.min(1) < 90)[0]:
            v = A[ai] - Nn[near[ai]]; grow.setdefault(near[ai], []).append(v / (np.linalg.norm(v) + 1e-9))
        if not grow: break
        for n, vs in grow.items():
            dv = np.mean(vs, 0); dv /= np.linalg.norm(dv) + 1e-9; N.append(Nn[n] + dv * 7); par.append(n)
        Nn = np.array(N); A = A[np.linalg.norm(A[:, None] - Nn[None], axis=2).min(1) > 12]
    Nn = np.array(N); cnt = np.ones(len(Nn))
    for i in range(len(Nn) - 1, 0, -1): cnt[par[i]] += cnt[i]
    for i in range(1, len(Nn)):
        p, q = Nn[par[i]], Nn[i]; t = np.linspace(0, 1, 10)
        splat(acc, cx + p[0] + (q[0] - p[0]) * t, cy - (p[1] + (q[1] - p[1]) * t), 0.5 * min(8, cnt[i] ** 0.5), (1.0, 0.35, 0.22))
    yy, xx = np.mgrid[0:H, 0:W]; core = np.exp(-(((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * 70 ** 2))).ravel()
    acc[0] += core * 1.2; acc[1] += core * 0.3; acc[2] += core * 0.15
    return tone(acc, 0.9, vignette((0.10, 0.22, 0.45), (0.02, 0.06, 0.16), cy=0.47, r=1.1), (0.6, 26))

def ripples():
    w, h = 540, 960; u = np.zeros((h, w)); up = np.zeros((h, w)); yy, xx = np.mgrid[0:h, 0:w]
    for step in range(300):
        for t0, dx, dy in [(0, 230, 420), (90, 330, 560)]:
            if step == t0: u += 6 * np.exp(-((xx - dx) ** 2 + (yy - dy) ** 2) / 30)
        lap = np.roll(u, 1, 0) + np.roll(u, -1, 0) + np.roll(u, 1, 1) + np.roll(u, -1, 1) - 4 * u
        u, up = (2 * u - up + 0.24 * lap) * 0.999, u
    U = np.asarray(Image.fromarray(u.astype(np.float32)).resize((W, H), Image.BICUBIC))
    gy, gx = np.gradient(U); amp = np.clip(np.hypot(gx, gy) * 40, 0, 1)
    f = U * 30 + 0.5; line = np.exp(-((f - np.round(f)) ** 2) / 0.006)
    v = line * amp ** 0.7 * 0.9 + 0.35 * amp ** 2
    acc = np.stack([v * 0.75, v * 0.86, v * 1.0]).reshape(3, -1) * 1.4
    return tone(acc, 1.2, vignette((0.05, 0.12, 0.30), (0.01, 0.03, 0.09)), (0.5, 14))

if __name__ == '__main__':
    import sys, os
    out = sys.argv[1]
    for name, fn in (('f1', flower), ('f2', veins), ('f3', ripples)):
        fn().save(os.path.join(out, name + '.png')); print(name)
