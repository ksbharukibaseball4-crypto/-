"""Venus-Earth 8:13 rose, 20 s, 1080x1920@60.  Usage: python3 render.py <f0> <f1> <out.mp4> | events
Positions come from the real orbital periods (circular orbits). Outer-planet distances are compressed for the intro."""
import numpy as np, math, sys, subprocess
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W, H, FPS, N = 1080, 1920, 60, 1200
TE, TV = 365.256, 224.701; SYN = 1 / (1 / TV - 1 / TE); DAYS = 2922.0
CX, CY = 540, 900; CREAM = np.array((238, 226, 196)); SERIF = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
def ss(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
def lerp(a, b, z): return a + (b - a) * z

# ---- time -> days (smooth speed profile; lines start at t=6, rose closes at t=16)
ts = np.arange(N + 1) / FPS
w = np.array([ss(5.0, 6.3, t) * (1 - ss(15.2, 16.4, t)) for t in ts])
def integ(v): return np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2 / FPS)])
A, B = integ(np.full_like(ts, 40.0)), integ(w)
i6, i16 = 6 * FPS, 16 * FPS
vmax = 40 + (DAYS - (A[i16] - A[i6])) / (B[i16] - B[i6])
D = A + (vmax - 40) * B; D -= D[i6]
def days(f): return float(D[f])
def zoom(t): return ss(3.0, 5.8, t)

rng = np.random.default_rng(2)
# planets: (AU-units radius, period, phase, r_intro, r_top, c1, c2)
PL = [(0.387, 87.97, 2.0, 2.6, 5, (180, 170, 160), (120, 110, 100)), (0.7233, TV, 0.0, 4.4, 9, (240, 210, 160), (210, 170, 120)),
      (1.0, TE, 0.0, 4.6, 11, (90, 150, 230), (60, 110, 80)), (1.524, 687.0, 3.5, 3.6, 7, (220, 110, 70), (160, 70, 40)),
      (2.97, 4333, 5.6, 11, 20, (230, 200, 160), (190, 140, 100)), (3.86, 10759, 0.9, 9.5, 18, (235, 210, 160), (200, 170, 120)),
      (4.83, 30687, 1.6, 6.5, 12, (170, 225, 235), (120, 190, 210)), (5.66, 60190, 0.4, 6.5, 12, (90, 130, 230), (60, 90, 200))]
NB = 2600; BR = rng.normal(2.28, 0.15, NB); BA = rng.uniform(0, 6.283, NB); BT = 365.256 * rng.uniform(2.2, 3.3, NB) ** 1.5; BV = 90 + 100 * rng.random(NB)

def star_bg():
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im); r2 = np.random.default_rng(7)
    for _ in range(520):
        x, y = r2.uniform(0, W), r2.uniform(0, H); r = 0.4 + 1.2 * r2.random() ** 5; v = int(60 + 150 * r2.random() ** 2)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(v, v, min(255, v + 15)))
    return np.asarray(im, np.float32) / 255
STARS = star_bg()

def glow(a, x, y, r, col, k):
    x0, x1, y0, y1 = max(0, int(x - 4 * r)), min(W, int(x + 4 * r)), max(0, int(y - 4 * r)), min(H, int(y + 4 * r))
    yy, xx = np.ogrid[y0:y1, x0:x1]
    g = np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * r * r))[..., None] * (np.array(col, np.float32) / 255 * k)
    a[y0:y1, x0:x1] = 1 - (1 - a[y0:y1, x0:x1]) * (1 - g)

def sprite(r, c1, c2, lx, ly):
    S = 4; sz = int(r * 2 * S) + 4; j, i = np.mgrid[0:sz, 0:sz]; u = (i - sz / 2) / (r * S); v = (j - sz / 2) / (r * S); q = u * u + v * v
    z = np.sqrt(np.clip(1 - q, 0, 1)); sh = np.maximum(0.06, u * lx + v * ly + z * 0.35); band = 0.5 + 0.5 * np.sin(v * 9)
    c = (np.array(c1)[None, None] * band[..., None] + np.array(c2)[None, None] * (1 - band[..., None])) * sh[..., None]
    rgba = np.dstack([np.clip(c, 0, 255), (q <= 1) * 255.0]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA').resize((max(1, sz // S), max(1, sz // S)), Image.LANCZOS)

def pos(R, ang, au, tilt): return CX + au * R * math.cos(ang), CY - au * R * math.sin(ang) * tilt
def EV(dd):
    ae, av = 2 * math.pi * dd / TE, 2 * math.pi * dd / TV
    return (CX + 420 * math.cos(ae), CY - 420 * math.sin(ae)), (CX + 420 * 0.7233 * math.cos(av), CY - 420 * 0.7233 * math.sin(av))
CONJ = [EV(k * SYN)[1] for k in range(5)]
LINE_DAYS = np.arange(0, DAYS, 3.0)
def line_col(dd): a = 0.35 + 0.65 * dd / DAYS; return (int(70 * a + 40), int(120 * a + 40), int(200 * a + 50))

F64, F22, F28 = ImageFont.truetype(SERIF, 64), ImageFont.truetype(SERIF, 22), ImageFont.truetype(SERIF, 28)
def ctext(d, x, y, s, f, col):
    d.text((x - d.textlength(s, font=f) / 2, y), s, font=f, fill=tuple(int(c) for c in col))

def golden_parts():
    phi = (1 + 5 ** 0.5) / 2; x0, y0, w0 = 150, 1375, 780; h0 = w0 / phi; x, y, ww, hh = x0, y0, w0, h0; out = []
    for k in range(9):
        s = min(ww, hh); dn = k % 4
        if dn == 0: sq = (x, y, x + s, y + s); arc = (x, y, x + 2 * s, y + 2 * s, 180, 270); x += s; ww -= s
        elif dn == 1: sq = (x, y, x + s, y + s); arc = (x - s, y, x + s, y + 2 * s, 270, 360); y += s; hh -= s
        elif dn == 2: sq = (x + ww - s, y, x + ww, y + s); arc = (x + ww - 2 * s, y - s, x + ww, y + s, 0, 90); ww -= s
        else: sq = (x, y + hh - s, x + s, y + hh); arc = (x, y + hh - 2 * s, x + 2 * s, y + hh, 90, 180); hh -= s
        out.append((sq, arc))
    return (x0, y0, x0 + w0, y0 + h0), out
GRECT, GPARTS = golden_parts()

class Lines:
    def __init__(s): s.img = Image.new('RGB', (W, H)); s.d = ImageDraw.Draw(s.img); s.n = 0
    def upto(s, dd):
        while s.n < len(LINE_DAYS) and LINE_DAYS[s.n] <= dd:
            e, v = EV(LINE_DAYS[s.n]); s.d.line([e, v], fill=line_col(LINE_DAYS[s.n]), width=1); s.n += 1

def frame(f, L):
    t = f / FPS; dd = days(f); z = zoom(t); au = lerp(145, 420, z); tilt = lerp(0.32, 1.0, z)
    a = STARS.copy()
    geo = Image.new('RGB', (W, H)); g = ImageDraw.Draw(geo)
    if z < 1:   # asteroid belt fades out as camera zooms in
        k = 1 - z
        for R, A0, T, V in zip(BR, BA, BT, BV):
            x, y = pos(R, A0 + 2 * math.pi * dd / T, au, tilt)
            if -5 < x < W + 5 and -5 < y < H + 5:
                vv = V * k; g.ellipse([x - 1.2, y - 1.2, x + 1.2, y + 1.2], fill=(int(vv), int(vv * 0.85), int(vv * 0.7)))
    for i, p in enumerate(PL):
        R = p[0]
        if i == 1: col = np.array((55, 45, 35)) * (1 - z) + np.array((80, 60, 40)) * z
        elif i == 2: col = np.array((55, 45, 35)) * (1 - z) + np.array((40, 60, 90)) * z
        else: col = np.array((55, 45, 35)) * (1 - z * 0.6)
        g.ellipse([CX - au * R, CY - au * R * tilt, CX + au * R, CY + au * R * tilt], outline=tuple(int(c) for c in col))
    a += np.asarray(geo, np.float32) / 255
    linefade = 1 - 0.25 * ss(16.2, 17.5, t)
    if dd >= 0:
        L.upto(min(dd, DAYS)); la = np.asarray(L.img, np.float32) / 255; lb = np.asarray(L.img.filter(ImageFilter.GaussianBlur(4)), np.float32) / 255
        a += (la * 0.55 + lb * 0.5) * linefade
    # sun
    glow(a, CX, CY, lerp(260, 120, z), (120, 60, 20), lerp(0.8, 0.45, z))
    glow(a, CX, CY, lerp(90, 70, z), (255, 150, 60), lerp(0.6, 0.55, z))
    glow(a, CX, CY, lerp(40, 22, z), (255, 220, 150), lerp(1.0, 0.7, z))
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    # current Earth-Venus line
    if 0 <= dd <= DAYS + 3:
        e, v = EV(dd); ln = Image.new('RGB', (W, H)); ImageDraw.Draw(ln).line([e, v], fill=(150, 190, 255), width=2)
        im = Image.fromarray(np.clip(np.asarray(im, np.int16) + np.asarray(ln, np.int16) * (1 - ss(15.8, 16.4, t)), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    # planets
    for i, (R, T, ph, r0, r1, c1, c2) in enumerate(PL):
        x, y = pos(R, ph + 2 * math.pi * dd / T, au, tilt); r = lerp(r0, r1, z)
        if not (-40 < x < W + 40 and -40 < y < H + 40): continue
        lx, ly = CX - x, CY - y; n = math.hypot(lx, ly) or 1; sp = sprite(r, c1, c2, lx / n, ly / n)
        im.paste(sp, (int(round(x - sp.width / 2)), int(round(y - sp.height / 2))), sp)
        if i == 5: d.ellipse([x - 2.5 * r, y - 2.5 * r * max(tilt, 0.25), x + 2.5 * r, y + 2.5 * r * max(tilt, 0.25)], outline=(210, 190, 150), width=2)
    # conjunction markers (appear when each closest approach actually happens)
    for k in range(5):
        tk = k * SYN
        if dd >= tk:
            p = CONJ[k]; age = dd - tk; fl = math.exp(-age / 60)
            rr = 6 + 14 * fl; c = CREAM * (0.75 + 0.25 * fl)
            d.ellipse([p[0] - rr, p[1] - rr, p[0] + rr, p[1] + rr], outline=tuple(int(x) for x in c), width=2)
    # overlay: Venus orbit, pentagram, golden rectangle + spiral
    oc = ss(16.0, 16.6, t)
    if oc > 0: d.ellipse([CX - 420 * 0.7233, CY - 420 * 0.7233, CX + 420 * 0.7233, CY + 420 * 0.7233], outline=tuple(int(c) for c in CREAM * oc), width=2)
    order = [0, 1, 2, 3, 4, 0]
    for i in range(5):
        p = min(1, max(0, (t - 16.3 - i * 0.24) / 0.24))
        if p > 0:
            a0, a1 = CONJ[order[i]], CONJ[order[i + 1]]; d.line([a0, (a0[0] + (a1[0] - a0[0]) * p, a0[1] + (a1[1] - a0[1]) * p)], fill=tuple(CREAM), width=3)
    rc = ss(17.5, 17.9, t)
    if rc > 0: d.rectangle(GRECT, outline=tuple(int(c) for c in CREAM * rc), width=2)
    for k, (sq, arc) in enumerate(GPARTS):
        p = min(1, max(0, (t - 17.8 - k * 0.15) / 0.2))
        if p > 0:
            d.rectangle(sq, outline=tuple(int(c) for c in CREAM * p), width=1)
            d.arc(arc[:4], arc[4], arc[4] + (arc[5] - arc[4]) * p, fill=tuple(CREAM), width=2)
    # counters -> "8 : 13"
    ta = ss(5.8, 6.4, t)
    if ta > 0:
        ne = min(8, int(max(dd, 0) / TE + 0.002)); nv = min(13, int(max(dd, 0) / TV + 0.002))
        lx, rx = lerp(360, 445, ss(16.2, 16.9, t)), lerp(720, 635, ss(16.2, 16.9, t))
        ctext(d, lx, 230, str(ne), F64, CREAM * ta); ctext(d, rx, 230, str(nv), F64, CREAM * ta)
        lab = ta * (1 - ss(16.6, 17.1, t))
        if lab > 0: ctext(d, lx, 316, 'EARTH ORBITS', F22, np.array((200, 190, 165)) * lab); ctext(d, rx, 316, 'VENUS ORBITS', F22, np.array((200, 190, 165)) * lab)
        cc = ss(16.6, 17.1, t)
        if cc > 0: ctext(d, 540, 230, ':', F64, CREAM * cc)
        sb = ss(17.1, 17.8, t)
        if sb > 0:
            ctext(d, 540, 320, 'EARTH 8 YEARS  ≈  VENUS 13 YEARS', F28, np.array((200, 190, 165)) * sb)
            ctext(d, 540, 366, '13 / 8 = 1.625      φ = 1.618', F28, np.array((200, 190, 165)) * sb)
    return im

def events():
    ev = []
    for k in range(6):
        tk = k * SYN; f = int(np.searchsorted(D, tk)); f0 = max(f - 1, 0)
        ev.append(round(f0 / FPS + (tk - D[f0]) / (D[f] - D[f0] + 1e-9) / FPS, 3))
    return ev

if __name__ == '__main__':
    if sys.argv[1] == 'events': print(events(), 'vmax', vmax); sys.exit()
    f0, f1, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    if f0 == f1:
        frame(f0, Lines()).save(out); sys.exit()
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    L = Lines()
    for f in range(f0, f1): p.stdin.write(frame(f, L).tobytes())
    p.stdin.close(); p.wait()
