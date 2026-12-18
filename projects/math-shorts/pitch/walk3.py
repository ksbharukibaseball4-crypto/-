"""Three enclosed walks as point clouds: bamboo grove, limestone cave, night cherry tunnel (procedural, our own)."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1080, 1920
xc = lambda z: 0.9 * np.sin(z / 16) + 0.4 * np.sin(z / 6.1)
L = 80

class Cloud:
    def __init__(s): s.P, s.C = [], []
    def add(s, p, c): p = np.asarray(p, np.float32); s.P.append(p); s.C.append(np.broadcast_to(np.asarray(c, np.float32), p.shape).astype(np.float32))
    def done(s): return np.concatenate(s.P), np.concatenate(s.C)

def ground(cl, rng, path_c, side_c, n=2500000, half=1.2):
    z = rng.uniform(-3, L, n); x = xc(z) + rng.normal(0, 1, n) * np.where(rng.random(n) < 0.6, half, 5)
    on = np.abs(x - xc(z)) < half
    y = rng.normal(0, 0.02, n) + (~on) * 0.08 * np.sin(x * 1.3 + z)
    cl.add(np.stack([x, y, z], 1), np.where(on[:, None], path_c, side_c) * (0.55 + 0.45 * rng.random((n, 1))))

def bamboo(seed=1):
    rng = np.random.default_rng(seed); cl = Cloud(); ground(cl, rng, (0.85, 0.88, 0.8), (0.3, 0.36, 0.28), half=0.9)
    for side in (-1, 1):
        for row in range(5):
            zz = -3.0
            while zz < L:
                zz += rng.uniform(0.35, 0.9); off = 1.15 + row * 0.9 + rng.uniform(0, 0.8)
                bx, h, r = xc(zz) + side * off, rng.uniform(12, 19), rng.uniform(0.035, 0.08)
                k = int(h * 900); t = rng.random(k) * h; a = rng.uniform(0, 6.283, k)
                lean = -side * rng.uniform(0.0, 0.05) * (1 + row * 0.2)       # lean in over the path
                cx = bx + lean * t ** 1.4 / h ** 0.4; node = (np.abs((t % 0.42) - 0.21) > 0.19)
                cl.add(np.stack([cx + r * np.cos(a), t, zz + r * np.sin(a)], 1), np.where(node[:, None], (0.95, 0.98, 0.85), (0.55, 0.68, 0.45)) * (0.5 + 0.5 * rng.random((k, 1))))
                for _ in range(int(rng.uniform(4, 9))):   # leaf sprays near the top
                    y0 = rng.uniform(0.55, 1.0) * h; c0 = np.array([bx + lean * y0 ** 1.4 / h ** 0.4, y0, zz])
                    m = 220; s = rng.random(m)[:, None]; d = np.array([-side * rng.uniform(0.3, 1.0), -rng.uniform(0.1, 0.5), rng.uniform(-0.6, 0.6)])
                    cl.add(c0 + s * 1.6 * d + rng.normal(0, 0.12, (m, 3)), np.array([0.6, 0.75, 0.5]) * (0.3 + 0.7 * rng.random((m, 1))))
    return cl.done(), dict(fog=26, glow=(0.85, 0.95, 0.8), tint=(1, 1, 1))

def cave(seed=2):
    rng = np.random.default_rng(seed); cl = Cloud(); ground(cl, rng, (0.8, 0.78, 0.72), (0.45, 0.43, 0.4), half=1.0)
    n = 7000000; z = rng.uniform(-3, L, n); th = rng.uniform(0.05 * np.pi, 0.95 * np.pi, n) * np.where(rng.random(n) < 0.5, 1, -1) + np.pi / 2
    th = rng.uniform(-0.15, np.pi + 0.15, n)
    lump = 0.5 * np.sin(th * 5 + z * 0.7) + 0.35 * np.sin(th * 11 - z * 1.3) + 0.25 * np.sin(z * 0.31 + th * 2)
    R = 2.6 + 0.6 * np.sin(z / 9) + 0.35 * lump + rng.normal(0, 0.03, n)
    x = xc(z) + R * np.cos(th) * 1.25; y = R * np.sin(th) * 1.05 - 0.2
    shade = 0.45 + 0.35 * np.clip(lump, -1, 1) * 0.5 + 0.2 * rng.random(n)
    cl.add(np.stack([x, np.maximum(y, -0.1), z], 1), np.array([0.78, 0.74, 0.68]) * shade[:, None])
    for _ in range(900):   # stalactites from the ceiling, a few stalagmites
        zz = rng.uniform(-2, L); a = rng.uniform(0.35, np.pi - 0.35); R0 = 2.6 + 0.6 * np.sin(zz / 9)
        top = np.array([xc(zz) + R0 * np.cos(a) * 1.2, R0 * np.sin(a) * 1.0 - 0.25, zz]); ln = rng.uniform(0.3, 1.6); m = int(ln * 900)
        s = rng.random(m); r = 0.12 * (1 - s) * ln; ang = rng.uniform(0, 6.283, m)
        cl.add(np.stack([top[0] + r * np.cos(ang), top[1] - s * ln, top[2] + r * np.sin(ang)], 1), np.array([0.9, 0.88, 0.82]) * (0.5 + 0.5 * rng.random((m, 1))))
    return cl.done(), dict(fog=22, glow=(0.75, 0.85, 1.0), tint=(1, 1, 1))

def sakura(seed=3):
    rng = np.random.default_rng(seed); cl = Cloud(); ground(cl, rng, (0.8, 0.76, 0.78), (0.32, 0.3, 0.32), half=1.3)
    for side in (-1, 1):
        zz = -3.0
        while zz < L:
            zz += rng.uniform(3.2, 4.6); bx = xc(zz) + side * rng.uniform(2.4, 3.4); h = rng.uniform(2.2, 3.2); r = rng.uniform(0.25, 0.4)
            k = 16000; t = rng.random(k) * h; a = rng.uniform(0, 6.283, k); cxx = bx - side * 0.25 * t
            rr = r * (1 + 0.6 * np.exp(-t / 0.4)) * (1 + 0.15 * np.sin(a * 5 + t * 4))
            cl.add(np.stack([cxx + rr * np.cos(a), t, zz + rr * np.sin(a)], 1), np.array([0.62, 0.56, 0.58]) * (0.4 + 0.6 * rng.random((k, 1))))
            top = np.array([bx - side * 0.25 * h, h, zz])
            for _ in range(int(rng.uniform(5, 8))):   # arching limbs reaching over the path, blossoms along them
                d = np.array([-side * rng.uniform(0.6, 1.3) + rng.normal(0, 0.3), rng.uniform(0.5, 1.1), rng.normal(0, 0.6)]); ln = rng.uniform(2.5, 4.5)
                s = rng.random(1500)[:, None] ; arc = np.array([0, -0.5, 0]) * s ** 2 * ln
                cl.add(top + s * ln * d + arc + rng.normal(0, 0.05, (1500, 3)) * (1 - 0.6 * s), (0.62, 0.55, 0.58))
                for sc_ in rng.uniform(0.35, 1.0, 26):
                    c0 = top + sc_ * ln * d + np.array([0, -0.5, 0]) * sc_ ** 2 * ln + rng.normal(0, 0.25, 3)
                    m = int(rng.uniform(500, 1100)); q = rng.normal(0, rng.uniform(0.08, 0.2), (m, 3))
                    cl.add(c0 + q, np.array([1.0, 0.55 + 0.15 * rng.random(), 0.72]) * (0.4 + 0.6 * rng.random((m, 1))))
    return cl.done(), dict(fog=28, glow=(1.0, 0.85, 0.9), tint=(1, 1, 1), petals=True)

def render(scene, cz, name, rng=np.random.default_rng(9)):
    (P, C), o = scene
    cx = xc(cz); cy = 1.6; yaw = np.arctan2(xc(cz + 10) - cx, 10); c, s = np.cos(yaw), -np.sin(yaw); fl = 700
    dx, dz = P[:, 0] - cx, P[:, 2] - cz; Z = dx * s + dz * c; m = (Z > 0.25) & (Z < 60)
    Zm = Z[m]; X = dx[m] * c - dz[m] * s; Y = P[m, 1] - cy
    u = (W / 2 + fl * X / Zm).astype(np.int32); v = (H * 0.5 - fl * Y / Zm).astype(np.int32); ok = (u >= 0) & (u < W) & (v >= 0) & (v < H)
    u, v, Zm, col = u[ok], v[ok], Zm[ok], C[m][ok]
    w = np.exp(-Zm / o['fog']) * np.clip(3.0 / Zm, 0.25, 1.6)
    far = np.exp(-((u - W / 2) ** 2 + (v - H * 0.52) ** 2) / (2 * 200 ** 2)) * np.exp(-((Zm - 28) / 16) ** 2) * 0.25
    img = np.zeros((H * W, 3), np.float32)
    rad = np.clip((5.0 / Zm).astype(np.int32), 0, 4)          # near points become small discs so close surfaces read as surfaces
    for r in range(5):
        sel = rad == r
        if not sel.any(): continue
        offs = [(ox, oy) for ox in range(-r, r + 1) for oy in range(-r, r + 1) if ox * ox + oy * oy <= r * r + r]
        k_ = 1.0 / len(offs) * (1 + r) ** 1.2
        for ox, oy in offs:
            uu, vv = np.clip(u[sel] + ox, 0, W - 1), np.clip(v[sel] + oy, 0, H - 1); idx = vv * W + uu
            for k in range(3): img[:, k] += np.bincount(idx, weights=(col[sel, k] * w[sel] * 0.55 + far[sel] * o['glow'][k] * 0.6) * k_, minlength=H * W)
    img = 1 - np.exp(-img.reshape(H, W, 3) * 1.15)
    im = Image.fromarray((img * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    nm = 2500; mo = np.stack([xc(cz) + rng.uniform(-4, 4, nm), rng.uniform(0.1, 6, nm), cz + rng.uniform(0.5, 40, nm)], 1)
    for x, y, z in mo:
        dx, dz = x - cx, z - cz; Zq = dx * s + dz * c; Xq = dx * c - dz * s
        if Zq < 0.4: continue
        uu, vv = W / 2 + fl * Xq / Zq, H * 0.5 - fl * (y - cy) / Zq; sz = min(9, 9 / Zq); b = min(1, 3 / Zq) * np.exp(-Zq / 30)
        col = (255, 190, 215) if o.get('petals') else (255, 255, 240)
        if 0 <= uu < W and 0 <= vv < H and b > 0.07:
            cc = tuple(int(q * b) for q in col)
            if o.get('petals'): d.ellipse([uu - sz / 2, vv - sz / 3, uu + sz / 2, vv + sz / 3], fill=cc)
            else: d.rectangle([uu - sz / 2, vv - sz / 2, uu + sz / 2, vv + sz / 2], fill=cc)
    a = np.asarray(im, np.float32) / 255; bl = np.asarray(im.filter(ImageFilter.GaussianBlur(10)), np.float32) / 255
    Image.fromarray((np.clip(1 - (1 - a) * (1 - 0.35 * bl), 0, 1) * 255).astype(np.uint8)).save(f'pitch/{name}.png')

for fn, name in ((bamboo, 'wk1'), (cave, 'wk2'), (sakura, 'wk3')):
    sc = fn(); print(name, len(sc[0][0])); render(sc, 8, name); del sc
ims = [Image.open(f'pitch/wk{i}.png').resize((540, 960)) for i in (1, 2, 3)]
S = Image.new('RGB', (1620, 960)); [S.paste(m, (i * 540, 0)) for i, m in enumerate(ims)]; S.save('pitch/wk_sheet.jpg', quality=90)
