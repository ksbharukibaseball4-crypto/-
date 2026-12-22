"""Halo-style renderer for 'shacho-shakkin'. Usage: hv.py OUTDIR [--still t ...] [--chunk i n]"""
import json, sys, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter
W, H, FPS = 1080, 1920, 30
OUT = sys.argv[1]
TL = json.load(open(OUT + '/timeline.json')); SP = json.load(open(OUT + '/scenes.json'))
DUR = TL['duration']; SC = TL['scenes']
FD = '/tmp/claude-0/s/852838523886/scratchpad/fonts/zkg/package/files/zen-kaku-gothic-new-japanese-%d-normal.woff'
_fc = {}
def F(w, s):
    k = (w, s)
    if k not in _fc: _fc[k] = ImageFont.truetype(FD % w, s)
    return _fc[k]
rg = np.random.default_rng(7)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# ---------- static background ----------
def make_bg():
    c = np.zeros((H, W, 3), np.float32) + np.array([0.070, 0.064, 0.082])
    c *= (1 - 0.40 * ((xx - W / 2) ** 2 / (W * 0.8) ** 2 + (yy - H * 0.45) ** 2 / (H * 0.7) ** 2))[..., None]
    for x0, ang, w, a in [(540, 0.0, 70, 0.10), (470, -0.16, 40, 0.055), (610, 0.18, 45, 0.055), (540, -0.04, 140, 0.06), (380, -0.3, 26, 0.035), (700, 0.3, 26, 0.035)]:
        cx = x0 + (yy - 180) * np.tan(ang); wd = w + np.clip(yy - 180, 0, None) * 0.14
        b = np.exp(-((xx - cx) / np.maximum(wd, 1)) ** 2) * np.clip((yy - 180) / 80, 0, 1) * np.exp(-np.clip(yy - 180, 0, None) / 700)
        c += b[..., None] * a * np.array([1.0, 0.95, 0.86])
    return c
BG = make_bg()
NST = 300; STX = rg.uniform(0, W, NST); STY = rg.uniform(0, H, NST); STA = rg.uniform(0.08, 0.5, NST); STP = rg.uniform(0, 6.28, NST)

# ---------- sprites ----------
def disc_sprite(col, R=420, ratio=0.22):
    pad = 40; w = 2 * R + 2 * pad; h = int(2 * R * ratio + 2 * pad)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); cx, cy = w / 2, h / 2; ry = R * ratio
    d = np.sqrt(((x - cx) / R) ** 2 + ((y - cy) / ry) ** 2)
    inside = np.clip((1 - d) * 25, 0, 1)
    shade = (0.30 + 0.70 * d ** 2) * (0.7 + 0.3 * (y - cy) / ry)
    v = inside * shade * 0.75 + np.exp(-((d - 1) / 0.016) ** 2) * 1.0
    for r in (0.5, 0.74, 0.9): v += np.exp(-((d - r) / 0.006) ** 2) * 0.35
    im = Image.fromarray(np.clip(v * 255, 0, 255).astype(np.uint8)); dr = ImageDraw.Draw(im)
    for k in range(90):
        t = 2 * np.pi * k / 90; r1 = 1.035; r2 = r1 + (0.05 if k % 6 == 0 else 0.022)
        dr.line([(cx + R * r1 * np.cos(t), cy + ry * r1 * np.sin(t)), (cx + R * r2 * np.cos(t), cy + ry * r2 * np.sin(t))], fill=130, width=2)
    g = np.asarray(im, np.float32) / 255
    return g[..., None] * np.array(col, np.float32)[None, None]
COL = {'kyuryo': (0.72, 0.74, 0.95), 'h1': (0.55, 0.55, 0.65), 'h2': (0.55, 0.55, 0.65), 'bank': (0.45, 0.68, 1.0), 'kaisha': (1.0, 0.78, 0.42),
       'pool': (1.0, 0.70, 0.35), 'tax': (1.0, 0.38, 0.38), 'e1': (0.55, 0.95, 0.75), 'e2': (0.55, 0.95, 0.75), 'e3': (0.55, 0.95, 0.75), 'e4': (0.55, 0.95, 0.75)}
SPR = {k: disc_sprite(v) for k, v in COL.items()}
LAB = {'kyuryo': '給料', 'bank': '銀行', 'kaisha': '会社', 'pool': '現金', 'tax': '税金', 'e1': '家賃', 'e2': '車', 'e3': '通信', 'e4': '出張'}

def silhouette_mask(h=200):
    S = 4; w0, h0 = int(h * 0.5), int(h * 1.05); im = Image.new('L', (w0 * S, h0 * S)); d = ImageDraw.Draw(im)
    u = h * S / 8.0; X = w0 * S / 2; Y = h0 * S - 2
    d.ellipse([X - 0.42 * u, Y - 8 * u, X + 0.42 * u, Y - 7.0 * u], fill=255)
    d.polygon([(X - 0.2 * u, Y - 7.05 * u), (X + 0.2 * u, Y - 7.05 * u), (X + 0.25 * u, Y - 6.7 * u), (X - 0.25 * u, Y - 6.7 * u)], fill=255)
    d.polygon([(X - 0.95 * u, Y - 6.75 * u), (X + 0.95 * u, Y - 6.75 * u), (X + 0.62 * u, Y - 4.0 * u), (X - 0.62 * u, Y - 4.0 * u)], fill=255)
    for s in (-1, 1):
        d.polygon([(X + s * 0.85 * u, Y - 6.7 * u), (X + s * 1.1 * u, Y - 6.4 * u), (X + s * 1.0 * u, Y - 3.7 * u), (X + s * 0.8 * u, Y - 3.7 * u), (X + s * 0.75 * u, Y - 6.2 * u)], fill=255)
        d.polygon([(X + s * 0.05 * u, Y - 4.1 * u), (X + s * 0.62 * u, Y - 4.1 * u), (X + s * 0.5 * u, Y - 0.15 * u), (X + s * 0.14 * u, Y - 0.15 * u)], fill=255)
        xa, xb = sorted([X + s * 0.1 * u, X + s * 0.66 * u]); d.ellipse([xa, Y - 0.3 * u, xb, Y], fill=255)
    a = np.asarray(im.resize((w0, h0), Image.LANCZOS), np.float32) / 255
    return gaussian_filter(a, 0.8)
SIL = silhouette_mask(200)

def star_sprite(n=121):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) - n // 2; r = np.hypot(x, y) + 1
    v = np.exp(-np.abs(y) / 1.3) * np.exp(-np.abs(x) / 22) + np.exp(-np.abs(x) / 1.3) * np.exp(-np.abs(y) / 30) + 5 / r ** 1.5
    return np.clip(v, 0, 3)[..., None] * np.array([1.0, 0.95, 0.85], np.float32)
STAR = star_sprite()

# ---------- scene states ----------
P = {}   # per scene: discs {name:(x,y,r,a,spin)}, extras
def S(i, **k): P[i] = k
B = (540, 540, 210); K = (540, 840, 250); PL = (540, 1110, 190)
S(1, d={'kyuryo': (540, 820, 240, 1.0, 0.15)}, person=(125, 1000, 1.0))
S(2, d={'kyuryo': (540, 640, 210, 1.0, 0.15), 'h1': (540, 860, 230, 0.35, 0.05), 'h2': (540, 1070, 250, 0.25, 0.05)}, person=(125, 1180, 1.0), qmark=1)
S(3, d={'kyuryo': (540, 820, 240, 0.6, 0.15)}, person=(125, 1000, 0.8), words=1)
S(4, d={'kyuryo': (540, 820, 240, 1.0, 0.1)}, person=(125, 1000, 1.0), ceiling=1)
S(5, d={'h1': (540, 700, 220, 0.3, 0.02), 'h2': (540, 900, 240, 0.25, 0.02)}, person=(540, 1180, 1.0))
S(6, d={'bank': (540, 470, 200, 1.0, 0.2), 'kaisha': (540, 740, 240, 1.0, 0.3), 'pool': (540, 990, 180, 0.5, 0.1)}, spiral=1, person=(125, 1040, 0.9))
S(7, d={'bank': B + (1.0, 0.2), 'kaisha': K + (1.0, 0.3)}, flow={'loan': 1.0}, big='約8割', person=(150, 1180, 0.9))
S(8, d={'bank': B + (1.0, 0.2), 'kaisha': K + (1.0, 0.3)}, flow={'loan': 0.7}, big='年4〜5%', big2='個人ローンの上限は 年15〜20%')
S(9, d={'bank': B + (1.0, 0.2), 'kaisha': K + (1.0, 0.4)}, flow={'loan': 0.7, 'salary': 1.0}, person=(170, 1180, 1.0))
S(10, d={'bank': B + (1.0, 0.2), 'kaisha': K + (1.0, 0.4), 'tax': (790, 680, 95, 1.0, 0.1)}, flow={'loan': 1.0}, bypass=1, big='借入 ≠ 売上')
S(11, d={'bank': B + (1.0, 0.2), 'kaisha': K + (1.0, 0.5), 'pool': PL + (1.0, 0.1)}, flow={'loan': 0.6, 'salary': 0.6}, drip=1.0, person=(150, 1180, 0.9))
S(12, d={'bank': B + (1.0, 0.3), 'kaisha': K + (1.0, 0.9), 'pool': PL + (1.0, 0.1)}, flow={'loan': 1.0}, drip=1.0, big='1000万円', big2='年4%で借りて　年10%で回す')
S(13, d={'bank': B + (1.0, 0.3), 'kaisha': K + (1.0, 0.9), 'pool': PL + (1.0, 0.1)}, flow={'loan': 0.5, 'interest': 1.0}, drip=1.6, big='+60万円', big2='+100万円　−利息40万円')
S(14, d={'bank': B + (1.0, 0.4), 'kaisha': (540, 840, 285, 1.0, 1.0), 'pool': PL + (1.0, 0.1)}, flow={'loan': 1.0, 'interest': 0.6, 'refi': 1.0}, drip=1.6)
S(15, d={'bank': B + (1.0, 0.6), 'kaisha': (540, 840, 285, 1.0, 1.2), 'pool': PL + (1.0, 0.2)}, flow={'loan': 1.0, 'interest': 0.6, 'refi': 1.0}, drip=1.6, spiral=1, loop=1)
S(16, d={'bank': B + (0.5, 0.3), 'kaisha': (540, 900, 270, 1.0, 0.6), 'pool': PL + (0.4, 0.1)}, house=1, drip=0.6, person=(170, 1180, 1.0))
S(17, d={'kaisha': (540, 860, 240, 1.0, 0.6), 'e1': (0, 0, 70, 1.0, 0.2), 'e2': (0, 0, 70, 1.0, 0.2), 'e3': (0, 0, 70, 1.0, 0.2), 'e4': (0, 0, 70, 1.0, 0.2)}, orbit=1)
S(18, d={'bank': (540, 470, 190, 0.9, 0.4), 'kaisha': (540, 730, 240, 1.0, 1.0)}, flow={'loan': 0.8, 'interest': 0.5}, spiral=0.6, person=(540, 1190, 1.0))
S(19, d={'bank': (540, 430, 180, 0.7, 0.4), 'kaisha': (540, 690, 230, 0.8, 1.0)}, spiral=0.5, person=(540, 1190, 1.0), spot=1)
S(20, d={}, person=(540, 1190, 0.0))
KW = {1: '変えられません', 2: '本質', 3: '事業をしろ', 4: '限界', 5: 'やみくもに', 6: '仕組み', 7: '約8割', 8: '利率が低い', 9: 'そこから', 10: '売上じゃない',
      11: 'キャッシュ', 12: '年10%', 13: '60万円', 14: '増やしていく', 15: '回し続ける', 16: '社宅', 17: '経費', 18: '怖がらない', 19: '昨日のあなた', 20: ''}
NAMES = list(COL.keys())

def ease(u): u = min(max(u, 0), 1); return u * u * (3 - 2 * u)
def scene_at(t):
    for i, s in enumerate(SC):
        if t < s['end'] or i == len(SC) - 1: return i
def lastpos(name, i):
    for j in range(i, 0, -1):
        if name in P[j]['d']: return P[j]['d'][name]
    for j in range(i, 21):
        if name in P[j]['d']: return P[j]['d'][name]
    return (540, 800, 200, 0, 0)
def disc_state(name, i):
    v = P[i]['d'].get(name)
    if v is None: x, y, r, a, s = lastpos(name, i); return (x, y, r, 0.0, s)
    return v
def val(key, i, default=0.0):
    v = P[i].get(key, default)
    return v
def mix(a, b, u): return tuple(np.array(a, float) * (1 - u) + np.array(b, float) * u)

TR = 0.7
def state(t):
    i = scene_at(t); n = i + 1; st = SC[i]['start']; u = ease((t - st) / TR) if n > 1 else 1.0; pn = max(n - 1, 1)
    discs = {nm: mix(disc_state(nm, pn), disc_state(nm, n), u) for nm in NAMES}
    ex = {}
    for k in ('spiral', 'qmark', 'words', 'ceiling', 'bypass', 'drip', 'loop', 'house', 'orbit', 'spot'):
        ex[k] = val(k, pn) * (1 - u) + val(k, n) * u
    fl = {}
    for k in ('loan', 'salary', 'interest', 'refi'):
        fl[k] = P[pn].get('flow', {}).get(k, 0) * (1 - u) + P[n].get('flow', {}).get(k, 0) * u
    pa = P[pn].get('person', (540, 1190, 0)); pb = P[n].get('person', (pa[0], pa[1], 0))
    if 'person' not in P[pn]: pa = (pb[0], pb[1], 0)
    person = mix(pa, pb, u)
    return n, u, discs, ex, fl, person

# ---------- drawing helpers ----------
def add_sprite(c, spr, cx, cy, a):
    h, w = spr.shape[:2]; x0 = int(round(cx - w / 2)); y0 = int(round(cy - h / 2))
    xa, ya = max(x0, 0), max(y0, 0); xb, yb = min(x0 + w, W), min(y0 + h, H)
    if xa >= xb or ya >= yb: return
    c[ya:yb, xa:xb] += spr[ya - y0:yb - y0, xa - x0:xb - x0] * a
def resized(spr, scale):
    h, w = spr.shape[:2]; nw, nh = max(4, int(w * scale)), max(4, int(h * scale))
    out = np.zeros((nh, nw, 3), np.float32)
    for ch in range(3):
        out[..., ch] = np.asarray(Image.fromarray(spr[..., ch]).resize((nw, nh), Image.BILINEAR))
    return out
_rc = {}
def disc_draw(c, name, x, y, r, a):
    key = (name, int(r))
    if key not in _rc:
        if len(_rc) > 200: _rc.clear()
        _rc[key] = resized(SPR[name], r / 420)
    add_sprite(c, _rc[key], x, y, a)

def bez(p, t):
    p0, p1, p2, p3 = [np.array(q, float) for q in p]; t = np.asarray(t)[..., None]
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3

class Lines:
    """Antialiased additive line layer drawn at 2x and downsampled."""
    def __init__(s): s.im = Image.new('RGB', (W * 2, H * 2)); s.d = ImageDraw.Draw(s.im)
    def poly(s, pts, col, a, w=2):
        if a <= 0.01 or len(pts) < 2: return
        cc = tuple(int(255 * min(1, v * a)) for v in col); s.d.line([(x * 2, y * 2) for x, y in pts], fill=cc, width=int(w * 2), joint='curve')
    def dot(s, x, y, r, col, a):
        if a <= 0.01: return
        cc = tuple(int(255 * min(1, v * a)) for v in col); s.d.ellipse([(x - r) * 2, (y - r) * 2, (x + r) * 2, (y + r) * 2], fill=cc)
    def arr(s):
        return np.asarray(s.im.resize((W, H), Image.BILINEAR), np.float32) / 255

def flow(L, p, col, a, t, n=14, speed=0.35, w=1.6):
    if a < 0.01: return
    pts = bez(p, np.linspace(0, 1, 80)); L.poly(pts, col, a * 0.35, w)
    for k in range(n):
        u = (t * speed + k / n) % 1
        for j in range(6):
            uu = u - j * 0.012
            if uu < 0: continue
            q = bez(p, uu); L.dot(q[0], q[1], 3.2 - j * 0.45, col, a * (1 - j / 6))

def ellipse_pts(x, y, r, ratio, a0, a1, n=120):
    th = np.linspace(a0, a1, n); return np.stack([x + r * np.cos(th), y + r * ratio * np.sin(th)], 1)

# ---------- frame ----------
def frame(t):
    n, u, discs, ex, fl, person = state(t)
    c = BG.copy()
    tw = 0.5 + 0.5 * np.sin(t * 1.3 + STP)
    c[STY.astype(int), STX.astype(int)] += (STA * tw)[:, None]
    L = Lines(); glow_extra = []
    fade_all = 1.0
    if n == 20: fade_all = 1 - ease((t - SC[19]['start']) / 1.2)
    # discs (back to front by y)
    order = sorted(NAMES, key=lambda k: discs[k][1])
    for nm in order:
        x, y, r, a, spin = discs[nm]
        if nm.startswith('e'):
            k = int(nm[1]) - 1; th = t * 0.6 + k * np.pi / 2; x = 540 + 300 * np.cos(th); y = 860 + 300 * 0.3 * np.sin(th) - 30
            discs[nm] = (x, y, r, a, spin)
        if a * fade_all < 0.01: continue
        disc_draw(c, nm, x, y, r, a * fade_all)
        # rotating bright points on the rim
        col = COL[nm]
        for k in range(3):
            th = t * spin * 2.2 + k * 2.094
            L.dot(x + r * 0.92 * np.cos(th), y + r * 0.22 * 0.92 * np.sin(th), 2.6, col, a * fade_all * 0.9)
            pts = ellipse_pts(x, y, r * 0.92, 0.22, th - 0.6, th, 30); L.poly(pts, col, a * fade_all * 0.5, 1.4)
    bx, by, br, ba, _ = discs['bank']; kx, ky, kr, ka, _ = discs['kaisha']; px, pfoot, pa = person
    # flows
    flow(L, [(bx - br * 0.6, by + 20), (bx - br * 1.5, by + 120), (kx - kr * 1.4, ky - 160), (kx - kr * 0.75, ky - 8)], (0.55, 0.75, 1.0), fl['loan'] * fade_all, t, 16 if fl['loan'] < 0.9 else 24)
    flow(L, [(kx + kr * 0.75, ky - 8), (kx + kr * 1.4, ky - 160), (bx + br * 1.5, by + 120), (bx + br * 0.6, by + 20)], (0.8, 0.85, 1.0), fl['interest'] * fade_all, t, 9, 0.3, 1.2)
    flow(L, [(bx + 30, by + 40), (bx + 60, by + 160), (kx + 60, ky - 160), (kx + 30, ky - 20)], (0.55, 0.75, 1.0), fl['refi'] * fade_all, t + 0.5, 10, 0.5, 1.2)
    flow(L, [(kx - kr * 0.8, ky + 20), (kx - kr * 1.1, ky + 120), (px + 60, pfoot - 300), (px + 10, pfoot - 215)], (1.0, 0.82, 0.5), fl['salary'] * fade_all * (pa > 0.3), t, 10, 0.4, 1.4)
    # bypass: loan arrow passing tax disc
    if ex['bypass'] > 0.01:
        tx, ty, tr = discs['tax'][:3]
        flow(L, [(bx + 120, by + 30), (tx - 60, ty - 130), (tx - tr * 1.9, ty + 60), (kx + 80, ky - 30)], (0.55, 0.75, 1.0), ex['bypass'], t, 12, 0.45, 1.4)
    # spiral (helix around column)
    if ex['spiral'] > 0.01:
        sstart = SC[[i for i in range(20) if P[i + 1].get('spiral')][0]]['start'] if n <= 6 else 0
        y0, y1 = by - 20, (discs['pool'][1] if discs['pool'][3] > 0.05 else ky + 60)
        th = np.linspace(0, 2 * np.pi * 3.0, 600); prog = min(1.0, (t - SC[5]['start']) / 2.5) if n == 6 else 1.0
        m = max(2, int(600 * prog)); rr = 260 - 40 * th / th[-1]
        pts = np.stack([540 + rr * np.cos(th + 0.4), y0 + (y1 - y0) * th / th[-1] + rr * 0.22 * np.sin(th + 0.4)], 1)[:m]
        L.poly(pts, (1.0, 0.93, 0.78), ex['spiral'] * fade_all * 0.85, 1.5)
        k = int((t * 0.12 % 1) * (m - 1)) if ex['loop'] > 0.5 else m - 1
        glow_extra.append((pts[k][0], pts[k][1], ex['spiral'] * fade_all))
        if ex['loop'] > 0.01:
            for j in (0.33, 0.66):
                kk = int(((t * 0.12 + j) % 1) * (m - 1)); glow_extra.append((pts[kk][0], pts[kk][1], ex['loop'] * 0.7))
    # ceiling
    if ex['ceiling'] > 0.01:
        a = ex['ceiling'] * min(1, (t - SC[3]['start']) / 0.8) if n == 4 else ex['ceiling']
        L.poly([(300, 700), (780, 700)], (1.0, 0.5, 0.45), a, 3); L.poly([(300, 690), (300, 712)], (1.0, 0.5, 0.45), a, 3); L.poly([(780, 690), (780, 712)], (1.0, 0.5, 0.45), a, 3)
        # particles rising and stopping at ceiling
        for k in range(30):
            ph = (t * 0.5 + k / 30) % 1; yv = 800 - 95 * min(1, ph * 1.6); xv = 360 + 360 * ((k * 0.618) % 1)
            L.dot(xv, yv, 2.2, (0.8, 0.82, 1.0), a * 0.8)
    # drip: gold particles free-falling from kaisha into pool (gravity)
    if ex['drip'] > 0.01:
        plx, ply, plr, pla, _ = discs['pool']; nn = int(60 * ex['drip']) + 10
        for k in range(nn):
            ph = (t * 0.55 + k / nn) % 1; xv = kx + (((k * 0.7548) % 1) - 0.5) * kr * 0.9
            ys = ky + kr * 0.22; yv = ys + (ply - ys) * ph ** 2
            L.dot(xv * (1 - ph * 0.3) + plx * ph * 0.3, yv, 2.4, (1.0, 0.8, 0.42), min(1, ex['drip']) * fade_all * (1 - ph * 0.3))
        # settled coins on pool surface grow with time since scene 11
        grow = min(1, max(0, (t - SC[10]['start']) / (SC[14]['end'] - SC[10]['start'])))
        m = int(120 + 500 * grow); rs = np.random.default_rng(3)
        ang = rs.uniform(0, 2 * np.pi, 620)[:m]; rad = np.sqrt(rs.uniform(0, 1, 620))[:m] * plr * 0.85
        for k in range(m):
            L.dot(plx + rad[k] * np.cos(ang[k]), ply + rad[k] * 0.22 * np.sin(ang[k]) - 3, 1.6, (1.0, 0.78, 0.4), pla * fade_all * 0.75)
    # house outline on kaisha
    if ex['house'] > 0.01:
        a = ex['house']; hx, hy = kx, ky - 30; s = 1.0
        pts = [(hx - 110, hy), (hx - 110, hy - 140), (hx, hy - 230), (hx + 110, hy - 140), (hx + 110, hy), (hx - 110, hy)]
        prog = min(1, (t - SC[15]['start']) / 1.2) if n == 16 else 1
        seg = np.concatenate([np.linspace(pts[i], pts[i + 1], 30) for i in range(5)]); L.poly(seg[:max(2, int(len(seg) * prog))], (1.0, 0.85, 0.6), a, 2.5)
        if prog > 0.9: L.poly([(hx - 30, hy), (hx - 30, hy - 75), (hx + 30, hy - 75), (hx + 30, hy)], (1.0, 0.85, 0.6), a * 0.8, 2)
    # question marks on hidden discs handled as text later
    # floating words handled as text
    # person silhouette (occluding)
    if pa > 0.01:
        h0, w0 = SIL.shape; x0 = int(px - w0 / 2); y0 = int(pfoot - h0)
        sub = c[y0:y0 + h0, x0:x0 + w0]; a = SIL[..., None] * pa * fade_all
        grad = np.linspace(0, 1, h0)[:, None, None]
        colr = np.array([0.50, 0.46, 0.80]) * (1.1 - 0.55 * grad) + np.array([0.12, 0.08, 0.18]) * grad
        sub[:] = sub * (1 - a) + colr * a
        edge = np.clip(SIL - gaussian_filter(SIL, 2.0), 0, 1)[..., None] * 1.6 * pa * fade_all; sub += edge * np.array([1.0, 0.72, 0.55]) * 0.5
        # floor glow and reflection hint
        L.poly(ellipse_pts(px, pfoot, 55, 0.18, 0, 2 * np.pi, 60), (0.6, 0.55, 0.9), pa * fade_all * 0.35, 1.2)
    if ex['spot'] > 0.01:
        b = np.exp(-((xx - px) / (60 + np.clip(yy - 200, 0, None) * 0.08)) ** 2) * np.clip((yy - 200) / 200, 0, 1) * (yy < pfoot + 10)
        c += b[..., None] * 0.09 * ex['spot'] * np.array([1.0, 0.95, 0.85])
    la = L.arr(); c += la
    # glow
    small = (c - 0.12).clip(0) [::4, ::4]
    g = gaussian_filter(small, (5, 5, 0)) * 0.55 + gaussian_filter(small, (18, 18, 0)) * 0.45
    g = np.asarray(Image.fromarray((np.clip(g, 0, 4) * 60).astype(np.uint8)).resize((W, H), Image.BILINEAR), np.float32) / 60
    c += g * 0.9
    for (sx, sy, sa) in glow_extra: add_sprite(c, STAR, sx, sy, sa * (0.8 + 0.2 * np.sin(t * 9)))
    o = c.copy(); o[..., 0] = np.roll(c[..., 0], 1, 1); o[..., 2] = np.roll(c[..., 2], -1, 1)
    o = 1 - np.exp(-o * 1.35)
    o += np.random.default_rng(int(t * 30)).normal(0, 0.010, (H, W, 1)).astype(np.float32)
    im = Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8))
    return text_pass(im, t, n, u, discs, ex, fade_all)

def wrap(chunks, f_l, f_b, kw, maxw=900):
    d = ImageDraw.Draw(Image.new('L', (4, 4))); lines = [[]]; acc = 0
    for ch in chunks:
        w = d.textbbox((0, 0), ch, font=f_l)[2]
        if acc + w > maxw and lines[-1]: lines.append([]); acc = 0
        lines[-1].append(ch); acc += w
    return [''.join(l) for l in lines]

def draw_rich(d, x, y, line, kw, f_l, f_b, a, anchor_center=True):
    segs = []
    if kw and kw in line:
        i = line.index(kw); segs = [(line[:i], 0), (kw, 1), (line[i + len(kw):], 0)]
    else: segs = [(line, 0)]
    ws = [d.textbbox((0, 0), s, font=f_b if b else f_l)[2] if s else 0 for s, b in segs]
    xx0 = x - sum(ws) / 2
    for (s, b), w in zip(segs, ws):
        if s: d.text((xx0, y), s, font=f_b if b else f_l, fill=(255, 255, 255, int(255 * a)) if b else (196, 192, 206, int(255 * a)))
        xx0 += w

def text_pass(im, t, n, u, discs, ex, fade_all):
    im = im.convert('RGBA'); lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dg = ImageDraw.Draw(glow)
    st = SC[n - 1]['start']; en = SC[n - 1]['end']
    ain = ease((t - st) / 0.45); aout = 1 - ease((t - (en - 0.25)) / 0.25) if n < 20 else 1
    sa = ain * aout
    # disc labels (left side)
    for nm, lab in LAB.items():
        x, y, r, a, _ = discs[nm]
        if a * fade_all < 0.05: continue
        f = F(500, 34 if not nm.startswith('e') else 28)
        col = tuple(int(min(255, v * 255 + 50)) for v in COL[nm]) + (int(255 * min(1, a) * fade_all),)
        if nm.startswith('e'): d.text((x, y - 40), lab, font=f, fill=col, anchor='ms')
        elif nm == 'tax': d.text((x, y - r * 0.22 - 22), lab, font=f, fill=col, anchor='ms')
        elif nm == 'kaisha' and ex['orbit'] > 0.3: d.text((x, y - r * 0.22 - 30), lab, font=f, fill=col, anchor='mm')
        else: d.text((x - r - 24, y + 4), lab, font=f, fill=col, anchor='rm')
    # hidden disc question marks
    if ex['qmark'] > 0.01:
        for nm in ('h1', 'h2'):
            x, y, r, a, _ = discs[nm]; d.text((x - r - 24, y + 4), '？', font=F(500, 40), fill=(170, 170, 190, int(255 * ex['qmark'] * min(1, a * 3))), anchor='rm')
    # floating words
    if ex['words'] > 0.01:
        pos = [(270, 520), (790, 610), (330, 1050), (760, 980), (540, 430)]
        for k, (wx, wy) in enumerate(pos):
            ph = ((t - st) * 0.9 - k * 0.35); a = max(0, min(1, ph)) * max(0, min(1, 2.6 - ph * 0.6)) * ex['words']
            d.text((wx, wy - 12 * ph), '事業をしろ', font=F(300, 40 if k % 2 else 48), fill=(230, 225, 240, int(200 * a)), anchor='mm')
    if ex['ceiling'] > 0.3:
        d.text((540, 662), '上限', font=F(500, 32), fill=(255, 140, 130, int(255 * min(1, ex['ceiling']))), anchor='ms')
    # big number
    for key, y0, sz, wgt in (('big', 330, 112, 300), ('big2', 455, 38, 400)):
        txt = P[n].get(key)
        if not txt: continue
        a = sa
        tcol = (255, 214, 140) if key == 'big' else (210, 205, 220)
        if key == 'big2' and '15〜20' in txt: tcol = (255, 150, 140)
        if key == 'big' and txt.startswith('+'): tcol = (150, 235, 175)
        if '≠' in txt:
            l, r = [q.strip() for q in txt.split('≠')]; fl_ = F(wgt, sz)
            d.text((540 - 70, y0), l, font=fl_, fill=tcol + (int(255 * a),), anchor='rm'); d.text((540 + 70, y0), r, font=fl_, fill=tcol + (int(255 * a),), anchor='lm')
            d.text((540, y0), '≠', font=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', int(sz * 0.8)), fill=(255, 150, 140, int(255 * a)), anchor='mm'); continue
        d.text((540, y0), txt, font=F(wgt, sz), fill=tcol + (int(255 * a),), anchor='mm')
        if key == 'big': dg.text((540, y0), txt, font=F(wgt, sz), fill=tcol + (int(200 * a),), anchor='mm')
    # note + asof (top, small)
    sc = SP['scenes'][n - 1]; note = sc.get('note')
    lines = []
    if note: lines += note.split('／')
    if sc.get('asof'): lines.append(SP['asof'])
    for k, ln in enumerate(lines):
        d.text((540, 240 + k * 36), ln, font=F(400, 25), fill=(150, 148, 165, int(230 * sa)), anchor='mm')
    # subtitle: static per scene (no word highlight)
    chunks = [c['display'] for c in SC[n - 1]['chunks']]
    if n == 20: chunks = ['情報提供目的です。', '投資判断は', 'ご自身で。']
    f_l, f_b = F(400, 54), F(900, 54)
    ls = wrap(chunks, f_l, f_b, KW[n], 760)
    y = 1260 - (len(ls) - 1) * 40
    for ln in ls:
        draw_rich(d, 540, y, ln, KW[n], f_l, f_b, sa); y += 76
    glow = glow.filter(ImageFilter.GaussianBlur(18))
    im = Image.alpha_composite(im, glow); im = Image.alpha_composite(im, lay)
    return im.convert('RGB')

if __name__ == '__main__':
    if '--still' in sys.argv:
        for ts in sys.argv[sys.argv.index('--still') + 1:]:
            frame(float(ts)).save(f'{OUT}/still_{float(ts):05.1f}.png')
    elif '--chunk' in sys.argv:
        i, k = map(int, sys.argv[sys.argv.index('--chunk') + 1:][:2])
        N = int(round(DUR * FPS)); a, b = N * i // k, N * (i + 1) // k
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', f'{OUT}/seg_{i}.mp4'], stdin=subprocess.PIPE)
        for f in range(a, b): p.stdin.write(frame(f / FPS).tobytes())
        p.stdin.close(); p.wait()
