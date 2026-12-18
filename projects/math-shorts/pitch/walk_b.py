"""Three different viewpoints as point clouds: grass at 5 cm, walking while looking up, climbing a spiral tower."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, 'scripts/forest')
W, H = 1080, 1920

def render(P, C, cam, F, U, name, fl=700, fog=30, splat=5.0, glow=None, motes=None, mote_col=(255, 255, 240), sky=None):
    F = np.asarray(F, float); F /= np.linalg.norm(F); R = np.cross(F, U); R /= np.linalg.norm(R); Uu = np.cross(R, F)
    d = P - np.asarray(cam, np.float32)
    Z = d @ F.astype(np.float32); m = Z > 0.01 * splat / 5
    d, Z, col = d[m], Z[m], C[m]
    X = d @ R.astype(np.float32); Y = d @ Uu.astype(np.float32)
    u = (W / 2 + fl * X / Z).astype(np.int32); v = (H / 2 - fl * Y / Z).astype(np.int32); ok = (u >= 0) & (u < W) & (v >= 0) & (v < H)
    u, v, Z, col = u[ok], v[ok], Z[ok], col[ok]
    w = np.exp(-Z / fog) * np.clip(3.0 * splat / 5 / Z, 0.25, 1.6)
    img = np.zeros((H * W, 3), np.float32); rad = np.clip((splat / Z).astype(np.int32), 0, 4)
    for r in range(5):
        sel = rad == r
        if not sel.any(): continue
        offs = [(ox, oy) for ox in range(-r, r + 1) for oy in range(-r, r + 1) if ox * ox + oy * oy <= r * r + r]; k_ = (1 + r) ** 1.2 / len(offs)
        for ox, oy in offs:
            idx = np.clip(v[sel] + oy, 0, H - 1) * W + np.clip(u[sel] + ox, 0, W - 1)
            for k in range(3): img[:, k] += np.bincount(idx, weights=col[sel, k] * w[sel] * 0.55 * k_, minlength=H * W)
    img = 1 - np.exp(-img.reshape(H, W, 3) * 1.15)
    if glow is not None:   # a screen-space light source (sun / skylight)
        gx, gy, gr, gc = glow; yy, xx = np.mgrid[0:H, 0:W]; g = np.exp(-((xx - gx) ** 2 + (yy - gy) ** 2) / (2 * gr ** 2))[..., None] * np.array(gc)
        img = 1 - (1 - img) * (1 - np.clip(g, 0, 1))
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)); dr = ImageDraw.Draw(im)
    if motes is not None:
        dm = motes - cam; Zm = dm @ F; Xm = dm @ R; Ym = dm @ Uu
        for x, y, z in zip(Xm, Ym, Zm):
            if z < 0.02 * splat / 5: continue
            uu, vv = W / 2 + fl * x / z, H / 2 - fl * y / z; sz = min(12, 2 * splat / z); b = min(1, 0.6 * splat / z) * np.exp(-z / fog)
            if 0 <= uu < W and 0 <= vv < H and b > 0.06:
                c = tuple(int(q * b) for q in mote_col); dr.ellipse([uu - sz / 2, vv - sz / 2, uu + sz / 2, vv + sz / 2], fill=c)
    a = np.asarray(im, np.float32) / 255; bl = np.asarray(im.filter(ImageFilter.GaussianBlur(12)), np.float32) / 255
    Image.fromarray((np.clip(1 - (1 - a) * (1 - 0.4 * bl), 0, 1) * 255).astype(np.uint8)).save(f'pitch/{name}.png')

def grass(rng=np.random.default_rng(1)):
    P, C = [], []
    nb = 26000; bx = rng.uniform(-0.8, 0.8, nb); bz = rng.uniform(0.02, 3, nb) ** 1.0
    keep = np.abs(bx - 0.06 * np.sin(bz * 2)) > 0.05; bx, bz = bx[keep], bz[keep]; nb = len(bx)   # a tiny trail where the walker goes
    h = rng.uniform(0.12, 0.55, nb) * (1 + 0.6 * rng.random(nb) ** 4); ang = rng.uniform(0, 6.283, nb); lean = rng.uniform(0.1, 0.6, nb)
    k = 320; t = rng.random((1, k)) ** 0.8
    x = bx[:, None] + np.cos(ang)[:, None] * lean[:, None] * h[:, None] * t ** 2
    z = bz[:, None] + np.sin(ang)[:, None] * lean[:, None] * h[:, None] * t ** 2
    y = h[:, None] * t * (1 - 0.3 * lean[:, None] * t)
    wdt = 0.006 * (1 - t ** 2) ; side = rng.uniform(-1, 1, (nb, k))
    x = x + side * wdt * np.sin(ang)[:, None]; z = z - side * wdt * np.cos(ang)[:, None]
    P.append(np.stack([x.ravel(), y.ravel(), z.ravel()], 1)); tone = (0.35 + 0.65 * t) * np.ones((nb, 1))
    C.append(np.stack([0.55 * tone.ravel(), 0.75 * tone.ravel(), 0.45 * tone.ravel()], 1) * (0.5 + 0.5 * rng.random((nb * k, 1))))
    for _ in range(140):   # flowers on tall stems
        fx, fz, fh = rng.uniform(-1, 1), rng.uniform(0.15, 5), rng.uniform(0.4, 0.9)
        s = rng.random(400); P.append(np.stack([fx + 0.02 * np.sin(s * 3), s * fh, fz + 0.0 * s], 1)); C.append(np.tile([0.5, 0.65, 0.42], (400, 1)))
        a = rng.uniform(0, 6.283, 2500); r = rng.random(2500) ** 0.5 * 0.05; P.append(np.stack([fx + r * np.cos(a), fh + 0.01 * rng.normal(size=2500) + 0.15 * r, fz + r * np.sin(a)], 1))
        C.append(np.where((r < 0.012)[:, None], [1.0, 0.85, 0.4], [1.0, 0.97, 0.95]) * (0.6 + 0.4 * rng.random((2500, 1))))
    n = 1500000; P.append(np.stack([rng.uniform(-1.3, 1.3, n), rng.normal(0, 0.004, n), rng.uniform(-0.2, 5, n)], 1)); C.append(np.tile([0.45, 0.4, 0.35], (n, 1)) * rng.random((n, 1)))
    P = np.concatenate(P).astype(np.float32); C = np.concatenate(C).astype(np.float32)
    dew = np.stack([rng.uniform(-0.6, 0.6, 600), rng.uniform(0.02, 0.6, 600), rng.uniform(0.05, 3, 600)], 1)
    render(P, C, cam=np.array([0, 0.045, 0.0]), F=[0, 0.45, 1], U=[0, 1, 0], name='wb1', fl=600, fog=1.4, splat=0.35,
           glow=(W * 0.55, 1190, 170, (0.9, 0.78, 0.55)), motes=dew, mote_col=(235, 245, 255))

def lookup():
    from scene import build, xc
    P, C, _, MO, _ = build(); cz = 20; cam = np.array([xc(cz), 1.6, cz], np.float32)
    rng = np.random.default_rng(5); n = 4000   # stars far above the canopy
    st = np.stack([cam[0] + rng.uniform(-300, 300, n), rng.uniform(150, 300, n), cam[2] + rng.uniform(-300, 300, n)], 1).astype(np.float32)
    P = np.concatenate([P, st]); C = np.concatenate([C, np.tile([[1.0, 1.0, 1.0]], (n, 1)).astype(np.float32) * rng.uniform(1, 6, (n, 1)).astype(np.float32)])
    render(P, C, cam=cam, F=[0.0, 1.0, 0.18], U=[0, 0, 1], name='wb2', fl=520, fog=60, splat=5.0, motes=MO, mote_col=(255, 250, 230))

def tower(rng=np.random.default_rng(3)):
    P, C = [], []; Rw, Ht = 3.2, 40
    n = 9000000; th = rng.uniform(0, 6.283, n); y = rng.uniform(0, Ht, n)
    row = np.floor(y / 0.32); off = (row % 2) * 0.5; bu = (th * Rw / 0.62 + off) % 1; bv = (y / 0.32) % 1
    mortar = (bu < 0.06) | (bv < 0.08); rr = Rw + 0.03 * np.sin(th * 40 + row) - mortar * 0.03
    win = (np.abs(((th / 6.283 * 6) % 1) - 0.5) < 0.04) & ((y % 6) > 2.5) & ((y % 6) < 4.2)   # arrow slits
    keep = ~win; th, y, rr, mortar = th[keep], y[keep], rr[keep], mortar[keep]
    P.append(np.stack([rr * np.cos(th), y, rr * np.sin(th)], 1)); C.append(np.where(mortar[:, None], [0.2, 0.2, 0.22], [0.62, 0.6, 0.58]) * (0.5 + 0.5 * rng.random((len(th), 1))))
    # spiral stair: one step every 0.2 m up, 11 deg around
    for i in range(int(Ht / 0.2)):
        a0 = i * 0.19; yy = i * 0.2; m = 2200; a = a0 + rng.random(m) * 0.19; r = 1.2 + rng.random(m) * (Rw - 1.2)
        top = rng.random(m) < 0.7; ys = np.where(top, yy, yy - rng.random(m) * 0.2)
        P.append(np.stack([r * np.cos(a), ys, r * np.sin(a)], 1)); C.append(np.where(top[:, None], [0.8, 0.78, 0.74], [0.45, 0.44, 0.42]) * (0.5 + 0.5 * rng.random((m, 1))))
    # central column
    m = 600000; a = rng.uniform(0, 6.283, m); y = rng.uniform(0, Ht, m); P.append(np.stack([1.15 * np.cos(a), y, 1.15 * np.sin(a)], 1)); C.append(np.tile([0.5, 0.5, 0.52], (m, 1)) * rng.random((m, 1)))
    P = np.concatenate(P).astype(np.float32); C = np.concatenate(C).astype(np.float32)
    i0 = 60; a0 = i0 * 0.19 + 0.1; cam = np.array([2.2 * np.cos(a0), i0 * 0.2 + 1.6, 2.2 * np.sin(a0)])
    tang = np.array([-np.sin(a0), 0, np.cos(a0)]); F = tang * 0.55 + np.array([0, 1, 0]) * 0.85 - cam * np.array([1, 0, 1]) / 2.2 * 0.15
    dust = np.stack([rng.uniform(-3, 3, 1500), cam[1] + rng.uniform(0, 30, 1500), rng.uniform(-3, 3, 1500)], 1)
    render(P, C, cam=cam, F=F, U=[0, 1, 0], name='wb3', fl=560, fog=22, splat=3.0, glow=(W * 0.5, -150, 380, (0.75, 0.85, 1.0)), motes=dust, mote_col=(210, 225, 255))

for fn in (grass, lookup, tower): fn(); print(fn.__name__)
ims = [Image.open(f'pitch/wb{i}.png').resize((540, 960)) for i in (1, 2, 3)]
S = Image.new('RGB', (1620, 960)); [S.paste(m, (i * 540, 0)) for i, m in enumerate(ims)]; S.save('pitch/wb_sheet.jpg', quality=90)
