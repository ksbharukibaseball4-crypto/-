"""British Empire 1600-2000 on a world map (Equal Earth), one PNG layer per year in which the territory changes.
Geometry: modern (2010) borders from historical-basemaps (A. Ourednik, GPL-3.0), used as approximations.
Years are simplified (the year most of the territory came under / left British rule). Dominions leave in 1931 (Statute of Westminster)."""
import json, sys, numpy as np, cv2
SRC, OUT = sys.argv[1], sys.argv[2]
W, H, SS = 1080, 600, 2
LON0 = 10.0
# territory: (2010 NAME, start, end, clip) ; clip = (lon_min, lon_max, lat_min, lat_max) or None
T = [
    ('United Kingdom', 1600, 9999, None), ('Ireland', 1600, 1922, None),
    ('United States', 1650, 1783, (-84.5, -66, 31.0, 47.5)),
    ('Bahamas', 1718, 1973, None), ('Jamaica', 1655, 1962, None), ('Barbados', 1627, 1966, None), ('Belize', 1798, 1981, None),
    ('Canada', 1763, 1931, None), ('Trinidad', 1797, 1962, None), ('Guyana', 1814, 1966, None),
    ('India', 1765, 1947, None), ('Bangladesh', 1765, 1947, None), ('Pakistan', 1849, 1947, None), ('Sri Lanka', 1796, 1948, None), ('Burma', 1852, 1948, None),
    ('Malaysia', 1874, 1957, None), ('Brunei', 1888, 1984, None),
    ('Australia', 1788, 1931, None), ('New Zealand', 1840, 1931, None), ('Fiji', 1874, 1970, None),
    ('South Africa', 1806, 1931, None), ('Sierra Leone', 1808, 1961, None), ('Gambia, The', 1888, 1965, None), ('Ghana', 1874, 1957, None), ('Nigeria', 1900, 1960, None),
    ('Egypt', 1882, 1922, None), ('Sudan', 1899, 1956, None), ('Somalia', 1884, 1960, (42.5, 51.5, 8.0, 12.0)),
    ('Kenya', 1895, 1963, None), ('Uganda', 1894, 1962, None), ('Tanzania, United Republic of', 1919, 1961, None),
    ('Zambia', 1891, 1964, None), ('Zimbabwe', 1890, 1965, None), ('Malawi', 1891, 1964, None), ('Botswana', 1885, 1966, None), ('Lesotho', 1868, 1966, None), ('Swaziland', 1903, 1968, None),
    ('Iraq', 1920, 1932, None), ('Jordan', 1921, 1946, None), ('Israel', 1920, 1948, None), ('Kuwait', 1899, 1961, None), ('Qatar', 1916, 1971, None), ('United Arab Emirates', 1853, 1971, None),
    ('Yemen', 1839, 1967, (43.0, 54.0, 12.0, 16.5)), ('Cyprus', 1878, 1960, None), ('Malta', 1800, 1964, None),
]
# tiny places drawn as markers: (name, lon, lat, start, end)
DOTS = [('Gibraltar', -5.35, 36.14, 1704, 9999), ('Bermuda', -64.75, 32.3, 1612, 9999), ('St Helena', -5.7, -15.95, 1659, 9999), ('Malta', 14.4, 35.9, 1800, 1964),
        ('Mauritius', 57.55, -20.25, 1810, 1968), ('Singapore', 103.82, 1.35, 1819, 1963), ('Falklands', -59.5, -51.7, 1833, 9999), ('Aden', 45.03, 12.8, 1839, 1967),
        ('Hong Kong', 114.17, 22.3, 1841, 1997), ('Barbados', -59.55, 13.15, 1627, 1966), ('Bahrain', 50.55, 26.05, 1861, 1971)]
A1, A2, A3, A4 = 1.340264, -0.081106, 0.000893, 0.003796; M = np.sqrt(3) / 2
def ee(lon, lat, lamdeg=None):
    lam = np.radians(((lon - LON0 + 180) % 360) - 180 if lamdeg is None else lamdeg); th = np.arcsin(M * np.sin(np.radians(lat)))
    x = lam * np.cos(th) / (M * (A1 + 3 * A2 * th**2 + th**6 * (7 * A3 + 9 * A4 * th**2)))
    y = th * (A1 + A2 * th**2 + th**6 * (A3 + A4 * th**2))
    return x, y
XMAX = ee(LON0 + 170, 0)[0]; S = (W / 2) / XMAX
YTOP = ee(0, 80)[1]
def px(lon, lat, lamdeg=None):
    x, y = ee(lon, lat, lamdeg); return W / 2 + x * S, (YTOP - y) * S + 8
def rings(g):
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    out = []
    for p in polys:
        a = np.array(p[0])[:, :2].astype(float)
        if a[:, 1].max() < -58: continue
        lam = ((a[:, 0] - LON0 + 180) % 360) - 180
        if lam.max() - lam.min() > 180: lam = np.where(lam < 0, lam + 360, lam)
        X, Y = px(a[:, 0], a[:, 1], lam)
        out.append(np.stack([X * SS, Y * SS], 1).astype(np.int32))
    return out
d = json.load(open(f'{SRC}/world_2010.geojson'))
geo = {}
land = np.zeros((H * SS, W * SS), np.uint8)
for f in d['features']:
    if not f['geometry']: continue
    r = rings(f['geometry']); cv2.fillPoly(land, r, 1)
    geo.setdefault(f['properties'].get('NAME'), []).extend(r)
def boxmask(c):
    m = np.zeros_like(land); lo0, lo1, la0, la1 = c
    lons = np.r_[np.linspace(lo0, lo1, 40), np.full(40, lo1), np.linspace(lo1, lo0, 40), np.full(40, lo0)]
    lats = np.r_[np.full(40, la1), np.linspace(la1, la0, 40), np.full(40, la0), np.linspace(la0, la1, 40)]
    X, Y = px(lons, lats); cv2.fillPoly(m, [np.stack([X * SS, Y * SS], 1).astype(np.int32)], 1); return m
TM = {}
for name, s, e, c in T:
    m = np.zeros_like(land); cv2.fillPoly(m, geo[name], 1)
    if c: m &= boxmask(c)
    TM[(name, s)] = m
# ---- base map ----
def hx(c): c = c.lstrip('#'); return tuple(int(c[i:i+2], 16) for i in (4, 2, 0))
base = np.full((H * SS, W * SS, 3), hx('#0d1b2e'), np.uint8); base[land == 1] = hx('#3a4660')
cv2.imwrite(f'{OUT}/base.png', cv2.resize(base, (W, H), interpolation=cv2.INTER_AREA))
# union jack tile
def uj(w, h):
    f = np.zeros((h, w, 3), np.uint8); f[:] = hx('#012169'); t = max(2, int(h * 0.1))
    for col, th in (('#ffffff', t * 2), ('#c8102e', int(t * 0.75))):
        cv2.line(f, (0, 0), (w, h), hx(col), th, cv2.LINE_AA); cv2.line(f, (w, 0), (0, h), hx(col), th, cv2.LINE_AA)
    cv2.rectangle(f, (w // 2 - t * 3 // 2, 0), (w // 2 + t * 3 // 2, h), hx('#ffffff'), -1); cv2.rectangle(f, (0, h // 2 - t * 3 // 2), (w, h // 2 + t * 3 // 2), hx('#ffffff'), -1)
    cv2.rectangle(f, (w // 2 - t, 0), (w // 2 + t, h), hx('#c8102e'), -1); cv2.rectangle(f, (0, h // 2 - t), (w, h // 2 + t), hx('#c8102e'), -1)
    return f
tile = uj(110 * SS, 55 * SS)
tex = np.tile(tile, ((H * SS) // tile.shape[0] + 1, (W * SS) // tile.shape[1] + 1, 1))[:H * SS, :W * SS]
total = int(land.sum())
years = sorted({y for _, s, e, _ in T for y in (s, e) if 1600 <= y <= 2000} | {y for *_, s, e in DOTS for y in (s, e) if 1600 <= y <= 2000})
info = []
for y in years:
    m = np.zeros_like(land)
    for name, s, e, c in T:
        if s <= y < e: m |= TM[(name, s)]
    rgba = np.zeros((H * SS, W * SS, 4), np.uint8)
    ring = cv2.dilate(m, np.ones((3 * SS - 1, 3 * SS - 1), np.uint8)) - m
    rgba[ring == 1] = (255, 255, 255, 255)
    rgba[m == 1] = (74, 51, 214, 255)   # solid union-jack red
    # one clean flag per large region
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((9, 9), np.uint8)))
    for j in range(1, n):
        comp = ((lab == j) & (m == 1)).astype(np.uint8)
        if comp.sum() < 2600 * SS * SS: continue
        dt = cv2.distanceTransform(comp, cv2.DIST_L2, 5); yy, xx = np.unravel_index(dt.argmax(), dt.shape)
        fw = int(min(96 * SS, max(40 * SS, dt.max() * 2.6))); fh = fw // 2
        fl = uj(fw, fh); b = SS
        x0, y0 = xx - fw // 2, yy - fh // 2
        cv2.rectangle(rgba, (x0 - b + 3 * SS, y0 - b + 3 * SS), (x0 + fw + b + 3 * SS, y0 + fh + b + 3 * SS), (20, 10, 10, 140), -1)
        cv2.rectangle(rgba, (x0 - b, y0 - b), (x0 + fw + b, y0 + fh + b), (255, 255, 255, 255), -1)
        rgba[y0:y0 + fh, x0:x0 + fw, :3] = fl; rgba[y0:y0 + fh, x0:x0 + fw, 3] = 255
    for nm, lo, la, s, e in DOTS:
        if s <= y < e:
            X, Y = px(lo, la); c = (int(X * SS), int(Y * SS))
            cv2.circle(rgba, c, 9 * SS, (255, 255, 255, 255), -1, cv2.LINE_AA); cv2.circle(rgba, c, 6 * SS, (46, 16, 200, 255), -1, cv2.LINE_AA)
    out = cv2.resize(rgba, (W, H), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{OUT}/emp_{y}.png', out)
    info.append({'year': y, 'share': round(100 * int(m.sum()) / total, 1)})
    print(y, info[-1]['share'])
json.dump(info, open(f'{OUT}/../empire.json', 'w'), indent=1)
