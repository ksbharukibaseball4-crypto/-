"""Mockup: solar system -> Earth-Venus lines over 8 years -> five-petal rose + pentagram + golden geometry overlay."""
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W, H = 1080, 1920; rng = np.random.default_rng(2)
TE, TV, RE, RV = 365.256, 224.701, 1.0, 0.7233
SERIF = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
CREAM = (238, 226, 196)

def stars(im, n=500):
    d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = rng.uniform(0, W), rng.uniform(0, H); r = 0.4 + 1.2 * rng.random() ** 5; v = int(60 + 150 * rng.random() ** 2)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(v, v, min(255, v + 15)))
def glow(im, x, y, r, col, k=1.0):
    a = np.asarray(im, float) / 255; yy, xx = np.mgrid[0:H, 0:W]; g = np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * r * r))[..., None] * np.array(col) / 255 * k
    return Image.fromarray((np.clip(1 - (1 - a) * (1 - g), 0, 1) * 255).astype(np.uint8))
def planet(im, x, y, r, c1, c2, light):
    S = 4; sz = int(r * 2 * S) + 4; p = Image.new('RGBA', (sz, sz)); px = p.load(); lx, ly = light
    for j in range(sz):
        for i in range(sz):
            u, v = (i - sz / 2) / (r * S), (j - sz / 2) / (r * S); q = u * u + v * v
            if q > 1: continue
            z = math.sqrt(1 - q); sh = max(0.06, u * lx + v * ly + z * 0.35); band = 0.5 + 0.5 * math.sin(v * 9)
            c = [int(min(255, (c1[k] * band + c2[k] * (1 - band)) * sh)) for k in range(3)]; px[i, j] = (*c, 255)
    p = p.resize((sz // S, sz // S), Image.LANCZOS); im.paste(p, (int(x - sz / S / 2), int(y - sz / S / 2)), p)

# --- 1: tilted solar system
def frame1():
    im = Image.new('RGB', (W, H)); stars(im); cx, cy, tilt = 540, 900, 0.32
    im = glow(im, cx, cy, 260, (120, 60, 20), 0.8); d = ImageDraw.Draw(im)
    for _ in range(2600):   # asteroid belt
        a = rng.uniform(0, 6.283); r = rng.normal(330, 22); v = int(90 + 100 * rng.random())
        d.ellipse([cx + r * math.cos(a) - 1.2, cy + r * math.sin(a) * tilt - 1.2, cx + r * math.cos(a) + 1.2, cy + r * math.sin(a) * tilt + 1.2], fill=(v, int(v * 0.85), int(v * 0.7)))
    for R in (70, 105, 145, 200, 430, 560, 700, 820):
        d.ellipse([cx - R, cy - R * tilt, cx + R, cy + R * tilt], outline=(55, 45, 35))
    pl = [(70, 2.0, 2.4, (180, 170, 160), (120, 110, 100)), (105, 4.0, 4.4, (240, 210, 160), (210, 170, 120)), (145, 0.7, 4.6, (90, 150, 230), (60, 110, 80)),
          (200, 3.5, 3.6, (220, 110, 70), (160, 70, 40)), (430, 5.6, 11, (230, 200, 160), (190, 140, 100)), (560, 0.9, 9.5, (235, 210, 160), (200, 170, 120)),
          (700, 1.6, 6.5, (170, 225, 235), (120, 190, 210)), (820, 0.4, 6.5, (90, 130, 230), (60, 90, 200))]
    for R, a, r, c1, c2 in pl:
        x, y = cx + R * math.cos(a), cy + R * math.sin(a) * tilt; lx, ly = cx - x, cy - y; n = math.hypot(lx, ly); planet(im, x, y, r, c1, c2, (lx / n, ly / n))
        if R == 560: ImageDraw.Draw(im).ellipse([x - 24, y - 6, x + 24, y + 6], outline=(210, 190, 150), width=2)
    im = glow(im, cx, cy, 40, (255, 220, 150), 1.0); im = glow(im, cx, cy, 90, (255, 150, 60), 0.6)
    return im

# --- 2/3: top-down Earth-Venus lines
def rose(days, overlay=False):
    im = Image.new('RGB', (W, H)); stars(im, 350); cx, cy, S = 540, 900, 420
    im = glow(im, cx, cy, 70, (255, 170, 80), 0.7)
    big = Image.new('RGB', (W, H)); d = ImageDraw.Draw(big)
    d.ellipse([cx - S, cy - S, cx + S, cy + S], outline=(40, 60, 90)); d.ellipse([cx - S * RV, cy - S * RV, cx + S * RV, cy + S * RV], outline=(80, 60, 40))
    lay = Image.new('RGB', (W, H)); dl = ImageDraw.Draw(lay)
    for t in np.arange(0, days, 3.0):
        ae, av = 2 * math.pi * t / TE, 2 * math.pi * t / TV
        e = (cx + S * RE * math.cos(ae), cy - S * RE * math.sin(ae)); v = (cx + S * RV * math.cos(av), cy - S * RV * math.sin(av))
        a = 0.35 + 0.65 * t / max(days, 1); c = (int(70 * a + 40), int(120 * a + 40), int(200 * a + 50)) if not overlay else (110, 150, 220)
        dl.line([e, v], fill=c, width=1)
    out = np.clip(np.asarray(im, float) + np.asarray(big, float) + np.asarray(lay, float) * 0.55 + np.asarray(lay.filter(ImageFilter.GaussianBlur(4)), float) * 0.5, 0, 255)
    im = Image.fromarray(out.astype(np.uint8)); d = ImageDraw.Draw(im)
    ae, av = 2 * math.pi * days / TE, 2 * math.pi * days / TV
    E = (cx + S * math.cos(ae), cy - S * math.sin(ae)); V = (cx + S * RV * math.cos(av), cy - S * RV * math.sin(av))
    planet(im, *E, 11, (90, 150, 230), (60, 110, 80), ((cx - E[0]) / S, (cy - E[1]) / S)); planet(im, *V, 9, (240, 210, 160), (210, 170, 120), ((cx - V[0]) / (S * RV), (cy - V[1]) / (S * RV)))
    if overlay:   # golden geometry drawn over the rose, like a construction sketch
        syn = 1 / (1 / TV - 1 / TE); pts = []
        for k in range(5):
            t = k * syn; a = 2 * math.pi * t / TE; pts.append((cx + S * RV * math.cos(a), cy - S * RV * math.sin(a)))
        order = [0, 2, 4, 1, 3, 0]
        for i in range(5): d.line([pts[order[i]], pts[order[i + 1]]], fill=CREAM, width=3)   # pentagram (conjunction points)
        for p in pts: d.ellipse([p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6], outline=CREAM, width=2)
        d.ellipse([cx - S * RV, cy - S * RV, cx + S * RV, cy + S * RV], outline=CREAM, width=2)
        # golden rectangle + spiral, nested squares, framed under the rose
        phi = (1 + 5 ** 0.5) / 2; x0, y0, w = 150, 1375, 780; h = w / phi; d.rectangle([x0, y0, x0 + w, y0 + h], outline=CREAM, width=2)
        x, y, ww, hh = x0, y0, w, h
        for k in range(9):
            s = min(ww, hh); dirn = k % 4
            if dirn == 0: sq = (x, y, x + s, y + s); arc = (x, y, x + 2 * s, y + 2 * s, 180, 270); x += s; ww -= s
            elif dirn == 1: sq = (x, y, x + s, y + s); arc = (x - s, y, x + s, y + 2 * s, 270, 360); y += s; hh -= s
            elif dirn == 2: sq = (x + ww - s, y, x + ww, y + s); arc = (x + ww - 2 * s, y - s, x + ww, y + s, 0, 90); ww -= s
            else: sq = (x, y + hh - s, x + s, y + hh); arc = (x, y + hh - 2 * s, x + 2 * s, y + hh, 90, 180); hh -= s
            d.rectangle(sq, outline=CREAM, width=1); d.arc(arc[:4], arc[4], arc[5], fill=CREAM, width=2)
        f = ImageFont.truetype(SERIF, 64); s = '8  :  13'; d.text(((W - d.textlength(s, font=f)) / 2, 230), s, font=f, fill=CREAM)
        f2 = ImageFont.truetype(SERIF, 28)
        for i, s in enumerate(['EARTH 8 YEARS  ≈  VENUS 13 YEARS', '13 / 8 = 1.625      φ = 1.618']):
            d.text(((W - d.textlength(s, font=f2)) / 2, 320 + 46 * i), s, font=f2, fill=(200, 190, 165))
    return im

frame1().save('pitch/vr1.png'); rose(1460).save('pitch/vr2.png'); rose(2922, True).save('pitch/vr3.png')
ims = [Image.open(f'pitch/vr{i}.png').resize((540, 960)) for i in (1, 2, 3)]
S = Image.new('RGB', (1620, 960)); [S.paste(m, (i * 540, 0)) for i, m in enumerate(ims)]; S.save('pitch/vr_sheet.jpg', quality=90)
