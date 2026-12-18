"""Three point-cloud walks (20 s, 60 fps): grass (5 cm eye height), lookup (walking while looking up), tower (climbing a spiral stair).
usage: python3 walks.py <scene> <first> <last> <out.mp4|out.png>"""
import sys, os, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'forest'))
W, H, FPS, DUR = 1080, 1920, 60, 20
ss = lambda u: float(np.clip(u, 0, 1)) ** 2 * (3 - 2 * float(np.clip(u, 0, 1)))

# ---------------------------------------------------------------- scenes
def grass_scene(rng=np.random.default_rng(1)):
    P, C, A = [], [], []
    nb = 48000; bx = rng.uniform(-0.8, 0.8, nb); bz = rng.uniform(-0.1, 5.5, nb)
    keep = np.abs(bx - 0.06 * np.sin(bz * 2)) > 0.05; bx, bz = bx[keep], bz[keep]; nb = len(bx)
    h = rng.uniform(0.12, 0.55, nb) * (1 + 0.6 * rng.random(nb) ** 4); ang = rng.uniform(0, 6.283, nb); lean = rng.uniform(0.1, 0.6, nb)
    k = 230; t = rng.random((nb, k)) ** 0.8
    x = bx[:, None] + np.cos(ang)[:, None] * lean[:, None] * h[:, None] * t ** 2
    z = bz[:, None] + np.sin(ang)[:, None] * lean[:, None] * h[:, None] * t ** 2
    y = h[:, None] * t * (1 - 0.3 * lean[:, None] * t)
    side = rng.uniform(-1, 1, (nb, k)); wd = 0.006 * (1 - t ** 2)
    x = x + side * wd * np.sin(ang)[:, None]; z = z - side * wd * np.cos(ang)[:, None]
    P.append(np.stack([x.ravel(), y.ravel(), z.ravel()], 1)); tone = (0.35 + 0.65 * t).ravel()
    C.append(np.stack([0.55 * tone, 0.75 * tone, 0.45 * tone], 1) * (0.8 + 0.8 * rng.random((nb * k, 1)))); A.append((t ** 2 * h[:, None]).ravel())
    for _ in range(220):
        fx, fz, fh = rng.uniform(-0.8, 0.8), rng.uniform(0.15, 5.5), rng.uniform(0.4, 0.9)
        s = rng.random(500); P.append(np.stack([fx + 0.02 * np.sin(s * 3), s * fh, np.full(500, fz)], 1)); C.append(np.tile([0.5, 0.65, 0.42], (500, 1))); A.append(s * fh)
        a = rng.uniform(0, 6.283, 2500); r = rng.random(2500) ** 0.5 * 0.05
        P.append(np.stack([fx + r * np.cos(a), fh + 0.01 * rng.normal(size=2500) + 0.15 * r, fz + r * np.sin(a)], 1))
        C.append(np.where((r < 0.012)[:, None], [1.0, 0.85, 0.4], [1.0, 0.97, 0.95]) * (0.6 + 0.4 * rng.random((2500, 1)))); A.append(np.full(2500, fh))
    n = 2000000; P.append(np.stack([rng.uniform(-1.0, 1.0, n), rng.normal(0, 0.004, n), rng.uniform(-0.1, 5.5, n)], 1)); C.append(np.tile([0.45, 0.4, 0.35], (n, 1)) * rng.random((n, 1))); A.append(np.zeros(n))
    mo = np.stack([rng.uniform(-0.6, 0.6, 900), rng.uniform(0.02, 0.6, 900), rng.uniform(0.05, 5.5, 900)], 1)
    return dict(P=np.concatenate(P).astype(np.float32), C=np.concatenate(C).astype(np.float32), A=np.concatenate(A).astype(np.float32), motes=mo,
                fl=600, fog=1.4, splat=0.35, mote_col=(235, 245, 255))
def grass_cam(t):
    z = 0.11 * t; cam = np.array([0.06 * np.sin(z * 2), 0.045 + 0.003 * np.sin(t * 5), z]); look = 0.45 + 0.05 * np.sin(t * 0.3)
    return cam, np.array([0.02 * np.cos(z * 2), look, 1.0]), np.array([0, 1, 0]), (np.array([0.2, 0.0, 30.0]), 150 + 90 * ss((t - 15) / 5), (0.75, 0.62, 0.42))

def lookup_scene():
    from scene import build
    P, C, _, MO, _ = build(); rng = np.random.default_rng(5); n = 5000
    st = np.stack([rng.uniform(-300, 300, n), rng.uniform(150, 300, n), rng.uniform(-300, 400, n)], 1).astype(np.float32)
    return dict(P=np.concatenate([P, st]), C=np.concatenate([C, np.ones((n, 3), np.float32) * rng.uniform(1, 6, (n, 1)).astype(np.float32)]),
                A=None, motes=MO, fl=520, fog=60, splat=5.0, mote_col=(255, 250, 230), star0=len(P))
def lookup_cam(t):
    from scene import xc
    cz = 3 + 1.4 * t; cam = np.array([xc(cz), 1.6, cz]); r = 0.12 * t
    F = np.array([0.08 * np.sin(t * 0.4), 1.0, 0.2]); U = np.array([np.sin(r), 0, np.cos(r)])
    return cam, F, U, None

def tower_scene(rng=np.random.default_rng(3)):
    P, C = [], []; Rw, Ht = 3.2, 44
    n = 9000000; th = rng.uniform(0, 6.283, n); y = rng.uniform(0, Ht, n)
    row = np.floor(y / 0.32); off = (row % 2) * 0.5; bu = (th * Rw / 0.62 + off) % 1; bv = (y / 0.32) % 1
    mortar = (bu < 0.06) | (bv < 0.08); rr = Rw + 0.03 * np.sin(th * 40 + row) - mortar * 0.03
    win = (np.abs(((th / 6.283 * 6) % 1) - 0.5) < 0.04) & ((y % 6) > 2.5) & ((y % 6) < 4.2); keep = ~win
    th, y, rr, mortar = th[keep], y[keep], rr[keep], mortar[keep]
    P.append(np.stack([rr * np.cos(th), y, rr * np.sin(th)], 1)); C.append(np.where(mortar[:, None], [0.2, 0.2, 0.22], [0.62, 0.6, 0.58]) * (0.5 + 0.5 * rng.random((len(th), 1))))
    for i in range(int(Ht / 0.2)):
        a0 = i * 0.19; yy = i * 0.2; m = 2200; a = a0 + rng.random(m) * 0.19; r = 1.2 + rng.random(m) * (Rw - 1.2)
        top = rng.random(m) < 0.7; ys = np.where(top, yy, yy - rng.random(m) * 0.2)
        P.append(np.stack([r * np.cos(a), ys, r * np.sin(a)], 1)); C.append(np.where(top[:, None], [0.8, 0.78, 0.74], [0.45, 0.44, 0.42]) * (0.5 + 0.5 * rng.random((m, 1))))
    m = 600000; a = rng.uniform(0, 6.283, m); y = rng.uniform(0, Ht, m); P.append(np.stack([1.15 * np.cos(a), y, 1.15 * np.sin(a)], 1)); C.append(np.tile([0.5, 0.5, 0.52], (m, 1)) * rng.random((m, 1)))
    m = 400000; r = np.sqrt(rng.random(m)) * Rw; a = rng.uniform(0, 6.283, m)   # glowing skylight at the top
    P.append(np.stack([r * np.cos(a), np.full(m, Ht), r * np.sin(a)], 1)); C.append(np.tile([0.75, 0.85, 1.0], (m, 1)) * (0.5 + 0.5 * rng.random((m, 1))))
    dust = np.stack([rng.uniform(-3, 3, 2500), rng.uniform(0, Ht, 2500), rng.uniform(-3, 3, 2500)], 1)
    return dict(P=np.concatenate(P).astype(np.float32), C=np.concatenate(C).astype(np.float32), A=None, motes=dust, fl=560, fog=22, splat=3.0, mote_col=(210, 225, 255))
def tower_cam(t):
    i = 15 + 6.2 * t + 0.25 * max(0, t - 15) ** 2; a0 = i * 0.19 + 0.1; cam = np.array([2.2 * np.cos(a0), i * 0.2 + 1.6 + 0.02 * np.sin(t * 6), 2.2 * np.sin(a0)])
    tang = np.array([-np.sin(a0), 0, np.cos(a0)]); up = 0.85 + 0.6 * ss((t - 16) / 4)
    F = tang * 0.55 + np.array([0, 1, 0]) * up - cam * np.array([1, 0, 1]) / 2.2 * 0.15
    return cam, F, np.array([0, 1, 0]), (np.array([0, 44.0, 0]), 200, (0.45, 0.52, 0.62))

SCENES = dict(grass=(grass_scene, grass_cam), lookup=(lookup_scene, lookup_cam), tower=(tower_scene, tower_cam))

# ---------------------------------------------------------------- renderer
def frame(S, camf, f):
    t = f / FPS; cam, F, U, glow = camf(t); fl, fog, splat = S['fl'], S['fog'], S['splat']
    F = F / np.linalg.norm(F); R = np.cross(F, U); R /= np.linalg.norm(R); Uu = np.cross(R, F)
    P = S['P']
    if S['A'] is not None:   # wind in the grass
        sway = S['A'] * 0.18 * np.sin(1.4 * t + P[:, 2] * 3 + P[:, 0] * 2).astype(np.float32)
        P = P.copy(); P[:, 0] += sway
    d = P - cam.astype(np.float32); Z = d @ F.astype(np.float32); m = Z > 0.01 * splat / 5
    d, Z, col = d[m], Z[m], S['C'][m]; X = d @ R.astype(np.float32); Y = d @ Uu.astype(np.float32)
    u = (W / 2 + fl * X / Z).astype(np.int32); v = (H / 2 - fl * Y / Z).astype(np.int32); ok = (u >= 0) & (u < W) & (v >= 0) & (v < H)
    u, v, Z, col = u[ok], v[ok], Z[ok], col[ok]
    reveal = ss(t / 2.5)
    w = np.exp(-Z / fog) * np.clip(3.0 * splat / 5 / Z, 0.25, 1.6) * reveal
    img = np.zeros((H * W, 3), np.float32); rad = np.clip((splat / Z).astype(np.int32), 0, 4)
    for r in range(5):
        sel = rad == r
        if not sel.any(): continue
        offs = [(ox, oy) for ox in range(-r, r + 1) for oy in range(-r, r + 1) if ox * ox + oy * oy <= r * r + r]; k_ = (1 + r) ** 1.2 / len(offs)
        us, vs, ws = u[sel], v[sel], w[sel] * 0.55 * k_; cs = col[sel]
        for ox, oy in offs:
            idx = np.clip(vs + oy, 0, H - 1) * W + np.clip(us + ox, 0, W - 1)
            for k in range(3): img[:, k] += np.bincount(idx, weights=cs[:, k] * ws, minlength=H * W)
    img = 1 - np.exp(-img.reshape(H, W, 3) * 1.15)
    if glow is not None:
        gp, gr, gc = glow; dg = gp - cam; zg = dg @ F
        if zg > 0:
            gx, gy = W / 2 + fl * (dg @ R) / zg, H / 2 - fl * (dg @ Uu) / zg; yy, xx = np.mgrid[0:H, 0:W]
            g = np.exp(-((xx - gx) ** 2 + (yy - gy) ** 2) / (2 * gr ** 2))[..., None] * np.array(gc) * reveal
            img = 1 - (1 - img) * (1 - np.clip(g, 0, 1))
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)); dr = ImageDraw.Draw(im)
    mo = S['motes'] + 0.03 * splat * np.sin(t * np.array([0.3, 0.45, 0.25]) + np.arange(len(S['motes']))[:, None] * 1.7)
    if camf is grass_cam: mo = mo.copy(); mo[:, 1] = (mo[:, 1] - 0.03 * t) % 0.6      # dew drifting down
    dm = mo - cam; Zm = dm @ F; Xm = dm @ R; Ym = dm @ Uu
    for x, y, z in zip(Xm, Ym, Zm):
        if z < 0.02 * splat / 5: continue
        uu, vv = W / 2 + fl * x / z, H / 2 - fl * y / z; sz = min(12, 2 * splat / z); b = min(1, 0.6 * splat / z) * np.exp(-z / fog) * reveal
        if 0 <= uu < W and 0 <= vv < H and b > 0.06:
            c = tuple(int(q * b) for q in S['mote_col']); dr.ellipse([uu - sz / 2, vv - sz / 2, uu + sz / 2, vv + sz / 2], fill=c)
    a = np.asarray(im, np.float32) / 255; bl = np.asarray(im.filter(ImageFilter.GaussianBlur(12)), np.float32) / 255
    out = 1 - (1 - a) * (1 - 0.4 * bl)
    fo = ss((t - 19.2) / 0.8); out = out * (1 - fo)                                   # gentle fade to black at the end
    return (np.clip(out, 0, 1) * 255).astype(np.uint8)

if __name__ == '__main__':
    name, a, b, outp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    build, camf = SCENES[name]; S = build()
    if outp.endswith('.png'):
        Image.fromarray(frame(S, camf, a)).save(outp); sys.exit()
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', outp], stdin=subprocess.PIPE)
    for f in range(a, b):
        ff.stdin.write(frame(S, camf, f).tobytes())
        if f % 50 == 0: print(outp, f, flush=True)
    ff.stdin.close(); ff.wait()
