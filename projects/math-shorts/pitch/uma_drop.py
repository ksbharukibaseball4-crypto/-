import numpy as np, json
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W, H = 1080, 1920
o = json.load(open('scripts/uma_out.json')); N, F = o['N'], o['F']
pos = np.fromfile('public/data/uma.bin', np.float32).reshape(F, N, 2)
last = np.array(o['last']); BX0, BX1, BT, BY = o['box']
# surface: lowest top of the pile across the box -> picture area below it
cols = np.linspace(BX0 + 14, BX1 - 14, 24); tops = [last[np.abs(last[:, 0] - c) < 12, 1].min() for c in cols]
ytop = max(tops) + 12
sh = Image.open('scripts/uma_sheep.png'); a = np.asarray(sh.split()[3], float) / 255
pw, ph = BX1 - BX0 - 40, BY - ytop - 20; sc = min(pw / a.shape[1], ph / a.shape[0])
ox = (BX0 + BX1) / 2 - a.shape[1] * sc / 2; oy = BY - 10 - a.shape[0] * sc
u = ((last[:, 0] - ox) / sc).astype(int); v = ((last[:, 1] - oy) / sc).astype(int)
ok = (u >= 0) & (u < a.shape[1]) & (v >= 0) & (v < a.shape[0])
white = np.zeros(N, bool); white[ok] = a[v[ok], u[ok]] > 0.5
# eye: grain nearest the eye spot (sheep faces right in emoji -> eye near right upper)
lum = np.asarray(sh.convert('L'), float)
print('white', white.sum(), 'of', N, 'ytop', ytop, 'scale', sc)
WHITE, BLUE = np.array((255, 244, 222)), np.array((48, 62, 150))
r2 = np.random.default_rng(5); STARS = [(r2.uniform(0, W), r2.uniform(0, H), 0.5 + 1.2 * r2.random() ** 4, int(70 + 120 * r2.random())) for _ in range(300)]
def frame(f, name, text=False):
    t = f / 60; im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    for x, y, r, c in STARS: d.ellipse([x - r, y - r, x + r, y + r], fill=(c, c, min(255, c + 25)))
    hits = [h for h in o['hits'] if t - 0.4 < h[0] <= t]; lit = {}
    for ht, p in hits: lit[p] = max(lit.get(p, 0), 1 - (t - ht) / 0.4)
    for i, (x, y) in enumerate(o['pegs']):
        k = lit.get(i, 0); r = 2.2 + 3 * k; c = int(120 + 135 * k)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(c, int(c * 0.92), int(c * 0.75)))
    g = Image.new('RGB', (W, H)); dg = ImageDraw.Draw(g)
    P = pos[f]
    for i in range(N):
        x, y = P[i]; c = WHITE if white[i] else BLUE
        if f > 0:  # short motion trail
            x0, y0 = pos[max(0, f - 3), i]
            if abs(x - x0) + abs(y - y0) > 3: dg.line([x0, y0, x, y], fill=tuple(int(cc * 0.5) for cc in c), width=3)
        dg.ellipse([x - 3.2, y - 3.2, x + 3.2, y + 3.2], fill=tuple(int(cc) for cc in c))
    ga = np.asarray(g, float) / 255; out = ga.copy()
    for r, k in ((2, 0.5), (10, 0.3), (40, 0.25)):
        b = np.asarray(g.filter(ImageFilter.GaussianBlur(r)), float) / 255; out = 1 - (1 - out) * (1 - k * b * 1.5)
    base = np.asarray(im, float) / 255; out = 1 - (1 - out) * (1 - base)
    im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    # glass box
    gl = (90, 110, 150) if not text else (200, 210, 240)
    for seg in ([BX0, BT, BX0, BY], [BX1, BT, BX1, BY], [BX0, BY, BX1, BY], [20, 1170, BX0, BT], [1060, 1170, BX1, BT]):
        d.line(seg, fill=gl, width=2)
    if text:
        fnt = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf', 96); s = '2 0 2 7'
        d.text(((W - d.textlength(s, font=fnt)) / 2, 200), s, font=fnt, fill=(240, 220, 170))
    im.save(f'pitch/{name}.png')
for f, n, tx in ((200, 'd1', False), (480, 'd2', False), (780, 'd3', False), (1199, 'd4', True)): frame(f, n, tx)
ims = [Image.open(f'pitch/d{i}.png').resize((405, 720)) for i in (1, 2, 3, 4)]
S = Image.new('RGB', (1620, 720)); [S.paste(m, (i * 405, 0)) for i, m in enumerate(ims)]; S.save('pitch/d_sheet.jpg', quality=90)
