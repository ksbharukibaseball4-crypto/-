"""Africa colonial map snapshots -> PNG, each colonial region filled with its ruler's flag.
Projection: Lambert azimuthal equal-area. Border data: historical-basemaps by A. Ourednik (GPL-3.0).
Sovereign fixes in FIX are manual corrections of the data."""
import json, sys, numpy as np, cv2
SRC = sys.argv[1]; OUT = sys.argv[2]
W, H, SS = 1080, 1240, 2
LON0, LAT0 = np.radians(18), np.radians(4)
LAND, OCEAN, OUTSIDE, LINE = '#d8d1c2', '#0f2238', '#1e3550', '#0f2238'
EU = ['UK', 'FR', 'PT', 'BE', 'DE', 'IT', 'ES']
def hx(c): c = c.lstrip('#'); return tuple(int(c[i:i+2], 16) for i in (4, 2, 0))

# ---------- flags (era-appropriate, simplified) ----------
def flag(k, w, h):
    f = np.zeros((h, w, 3), np.uint8)
    def hbands(cols, ratios=None):
        ratios = ratios or [1] * len(cols); t = sum(ratios); y = 0
        for c, r in zip(cols, ratios):
            y2 = y + int(round(h * r / t)); f[y:y2] = hx(c); y = y2
        f[y:] = hx(cols[-1])
    def vbands(cols, ratios=None):
        ratios = ratios or [1] * len(cols); t = sum(ratios); x = 0
        for c, r in zip(cols, ratios):
            x2 = x + int(round(w * r / t)); f[:, x:x2] = hx(c); x = x2
        f[:, x:] = hx(cols[-1])
    u = min(w, h)
    if k == 'UK':
        f[:] = hx('#012169'); t = max(2, int(u * 0.12))
        cv2.line(f, (0, 0), (w, h), hx('#ffffff'), t * 2, cv2.LINE_AA); cv2.line(f, (w, 0), (0, h), hx('#ffffff'), t * 2, cv2.LINE_AA)
        cv2.line(f, (0, 0), (w, h), hx('#c8102e'), max(1, int(t * 0.7)), cv2.LINE_AA); cv2.line(f, (w, 0), (0, h), hx('#c8102e'), max(1, int(t * 0.7)), cv2.LINE_AA)
        cv2.rectangle(f, (w // 2 - t * 3 // 2, 0), (w // 2 + t * 3 // 2, h), hx('#ffffff'), -1); cv2.rectangle(f, (0, h // 2 - t * 3 // 2), (w, h // 2 + t * 3 // 2), hx('#ffffff'), -1)
        cv2.rectangle(f, (w // 2 - t, 0), (w // 2 + t, h), hx('#c8102e'), -1); cv2.rectangle(f, (0, h // 2 - t), (w, h // 2 + t), hx('#c8102e'), -1)
    elif k == 'FR': vbands(['#0055a4', '#ffffff', '#ef4135'])
    elif k == 'BE': vbands(['#111111', '#fdda24', '#ef3340'])
    elif k == 'IT':
        vbands(['#009246', '#ffffff', '#ce2b37'])
        cx, cy, s = w // 2, h // 2, int(u * 0.16)
        cv2.rectangle(f, (cx - s, cy - s), (cx + s, cy + s), hx('#2b5aa8'), -1)
        cv2.rectangle(f, (cx - s + 3, cy - s + 3), (cx + s - 3, cy + s - 3), hx('#d8222a'), -1)
        cv2.rectangle(f, (cx - s // 5, cy - s + 6), (cx + s // 5, cy + s - 6), hx('#ffffff'), -1); cv2.rectangle(f, (cx - s + 6, cy - s // 5), (cx + s - 6, cy + s // 5), hx('#ffffff'), -1)
    elif k == 'DE': hbands(['#111111', '#ffffff', '#dd0000'])          # German Empire 1871-1918
    elif k == 'ES': hbands(['#c60b1e', '#ffc400', '#c60b1e'], [1, 2, 1])
    elif k == 'PT':
        vbands(['#046a38', '#da291c'], [2, 3]); cx, cy = int(w * 0.4), h // 2
        cv2.circle(f, (cx, cy), int(u * 0.22), hx('#ffe900'), max(2, int(u * 0.05)), cv2.LINE_AA)
        cv2.circle(f, (cx, cy), int(u * 0.12), hx('#ffffff'), -1, cv2.LINE_AA); cv2.circle(f, (cx, cy), int(u * 0.09), hx('#da291c'), -1, cv2.LINE_AA)
    elif k == 'OT':
        f[:] = hx('#e30a17'); cx, cy, r = int(w * 0.44), h // 2, int(u * 0.25)
        cv2.circle(f, (cx, cy), r, hx('#ffffff'), -1, cv2.LINE_AA); cv2.circle(f, (cx + int(r * 0.3), cy), int(r * 0.8), hx('#e30a17'), -1, cv2.LINE_AA)
        sx, sy, sr = cx + int(r * 1.05), cy, int(r * 0.4)
        pts = [(sx + sr * np.cos(a) * (1 if j % 2 == 0 else 0.4), sy + sr * np.sin(a) * (1 if j % 2 == 0 else 0.4)) for j, a in enumerate(np.linspace(np.pi, 3 * np.pi, 11)[:-1])]
        cv2.fillPoly(f, [np.array(pts, np.int32)], hx('#ffffff'), cv2.LINE_AA)
    return f

def proj(lon, lat):
    l, p = np.radians(lon) - LON0, np.radians(lat)
    k = np.sqrt(2 / (1 + np.sin(LAT0) * np.sin(p) + np.cos(LAT0) * np.cos(p) * np.cos(l)))
    x = k * np.cos(p) * np.sin(l); y = k * (np.cos(LAT0) * np.sin(p) - np.sin(LAT0) * np.cos(p) * np.cos(l))
    return W / 2 + x * 860, H / 2 - y * 860 + 10
def key_of(sub):
    for k, words in [('UK', ['United Kingdom', 'Great Britain', 'British']), ('FR', ['France', 'French']), ('PT', ['Portug']), ('BE', ['Belg']), ('DE', ['German']), ('IT', ['Ital']), ('ES', ['Spain', 'Spanish']), ('OT', ['Ottoman'])]:
        if any(w in (sub or '') for w in words): return k
    return 'IND'
FIX = {
    1880: {'Cape Colony': 'UK', 'Natal': 'UK', 'Lagos': 'UK', 'Sierra Leone': 'UK', 'Gambia': 'UK', 'Basutoland': 'UK', 'Griqualand West': 'UK', 'Portuguese Guinea': 'PT'},
    1914: {'Portuguese Guinea': 'PT', 'Gambia, The': 'UK', 'Sierra Leone': 'UK', 'Uganda': 'UK', 'Lesotho': 'UK', 'Swaziland': 'UK', 'Tunisia': 'FR', 'Morocco': 'FR'},
    1938: {'Malawi': 'UK', 'Togo': 'FR', 'Tunisia': 'FR', 'Libya': 'IT', 'Sudan': 'UK', 'French Somaliland': 'FR', 'Guinea-Bissau': 'PT', 'Gambia, The': 'UK', 'Burundi': 'BE'},
    1960: {'Angola': 'PT', 'Mozambique': 'PT', 'Guinea-Bissau': 'PT', 'Kenya': 'UK', 'Uganda': 'UK', 'Tanzania, United Republic of': 'UK', 'Zambia': 'UK', 'Malawi': 'UK', 'Zimbabwe': 'UK', 'Botswana': 'UK', 'Lesotho': 'UK', 'Swaziland': 'UK', 'Sierra Leone': 'UK', 'Gambia, The': 'UK', 'Algeria': 'FR', 'Rwanda': 'BE', 'Burundi': 'BE', 'Djibouti': 'FR'},
    1970: {'Angola': 'PT', 'Mozambique': 'PT', 'Guinea-Bissau': 'PT', 'Western Sahara': 'ES', 'Djibouti': 'FR'},
}
def in_africa(g):
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    best = max(polys, key=lambda p: len(p[0])); a = np.array(best[0]); x, y = a[:, 0].mean(), a[:, 1].mean()
    return (-20 < x < 52 and -36 < y < 37.5 and not (y > 29.5 and x > 34) and not (x > 40 and y > 12.5)) or (42 < x < 51 and -26 < y < -11)

SHARE, LABELS = {}, {}
def render(year, srcyear):
    d = json.load(open(f'{SRC}/world_{srcyear}.geojson'))
    Ws, Hs = W * SS, H * SS
    img = np.full((Hs, Ws, 3), hx(OCEAN), np.uint8)
    layers = []
    for f in d['features']:
        g = f['geometry']
        if not g: continue
        p = f['properties']; name = p.get('NAME') or ''
        k = (FIX.get(year, {}).get(name) or key_of(p.get('SUBJECTO') or name)) if in_africa(g) else None
        polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        pts = []
        for poly in polys:
            a = np.array(poly[0])[:, :2]
            if a[:, 1].max() < -45 or a[:, 1].min() > 72: continue
            X, Y = proj(a[:, 0], a[:, 1]); pts.append(np.stack([X * SS, Y * SS], 1).astype(np.int32))
        if pts: layers.append((k, pts))
    # base fills
    for k, pts in layers:
        cv2.fillPoly(img, pts, hx(OUTSIDE) if k is None else hx(LAND), cv2.LINE_AA)
    # flag fills per connected region of each ruler
    area = {}; labs = []
    land = np.zeros((Hs, Ws), np.uint8)
    for k, pts in layers:
        if k is not None: cv2.fillPoly(land, pts, 1)
    total = int(land.sum())
    for key in EU + ['OT']:
        m = np.zeros((Hs, Ws), np.uint8)
        for k, pts in layers:
            if k == key: cv2.fillPoly(m, pts, 1)
        area[key] = int(m.sum())
        if not area[key]: continue
        n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((7, 7), np.uint8)))
        for j in range(1, n):
            x, y, w, h = st[j, :4]; comp = (lab == j) & (m == 1)
            if comp.sum() < 50: continue
            # one flag stretched to the region's bounding box
            fl = flag(key, max(w, 6), max(h, 4))
            ox, oy = x, y
            canvas = np.zeros((Hs, Ws, 3), np.uint8)
            x0, y0 = max(ox, 0), max(oy, 0); x1, y1 = min(ox + fl.shape[1], Ws), min(oy + fl.shape[0], Hs)
            canvas[y0:y1, x0:x1] = fl[y0 - oy:y1 - oy, x0 - ox:x1 - ox]
            img[comp] = canvas[comp]
            a_ = int(comp.sum()) // (SS * SS)
            if a_ > 5000:
                dt = cv2.distanceTransform(comp.astype(np.uint8), cv2.DIST_L2, 5); yy, xx = np.unravel_index(dt.argmax(), dt.shape)
                labs.append({'k': key, 'x': int(xx // SS), 'y': int(yy // SS), 'r': float(dt.max() / SS), 'a': a_})
    # borders on top
    for k, pts in layers:
        cv2.polylines(img, pts, True, hx(LINE), 3 * SS // 2 if k else SS, cv2.LINE_AA)
    img = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{OUT}/africa_{year}.png', img)
    labs.sort(key=lambda l: -l['a'])
    LABELS[year] = labs
    SHARE[year] = {'eu': round(100 * sum(area[k] for k in EU) / total, 1), **{k: round(100 * area[k] / total, 1) for k in area}}
    print(year, SHARE[year]['eu'])
for y, s in [(1880, 1880), (1914, 1914), (1938, 1938), (1960, 2010), (1970, 2010), (2010, 2010)]:
    render(y, s)
json.dump(SHARE, open(f'{OUT}/../share.json', 'w'), indent=1)
json.dump(LABELS, open(f'{OUT}/../labels.json', 'w'), indent=1)
