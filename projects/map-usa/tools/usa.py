"""United States territory 1776-2026 on a Pacific-centred Equal Earth map.
J = US territory (solid), O = administered only (striped: Okinawa 1945-72, UN Trust Territory 1947-86/94).
Geometry: modern (2010) borders from historical-basemaps (A. Ourednik, GPL-3.0), split into historical acquisitions by
hand-drawn lon/lat polygons (approximate). Dates are simplified."""
import json, sys, numpy as np, cv2
SRC, OUT = sys.argv[1], sys.argv[2]
SS = 2
LON0 = -150.0
A1, A2, A3, A4 = 1.340264, -0.081106, 0.000893, 0.003796; M = np.sqrt(3) / 2
def lamof(lon): return ((np.asarray(lon, float) - LON0 + 180) % 360) - 180
def ee(lam, lat):
    lam = np.radians(lam); th = np.arcsin(M * np.sin(np.radians(np.asarray(lat, float))))
    x = lam * np.cos(th) / (M * (A1 + 3 * A2 * th**2 + th**6 * (7 * A3 + 9 * A4 * th**2)))
    y = th * (A1 + A2 * th**2 + th**6 * (A3 + A4 * th**2))
    return x, y
K = 2                                  # images are 2x the 1080-px layout so the camera can zoom in
W = 1080 * K
S = (W - 20 * K) / (ee(87, 25)[0] - ee(-97, 25)[0])
X0 = 10 * K - ee(-97, 25)[0] * S
YT = ee(0, 72)[1]
H = int(round((YT - ee(0, -16)[1]) * S + 20 * K)); H += H % 2
def px(lam, lat):
    x, y = ee(lam, lat); return X0 + x * S, (YT - y) * S + 10 * K
KM2 = 510.1e6 / (4 * np.pi) / (S * SS) ** 2      # equal-area: km² per supersampled pixel
WORLD_LAND = 148.9e6
def hx(c): c = c.lstrip('#'); return tuple(int(c[i:i+2], 16) for i in (4, 2, 0))
def rings(g):
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    out = []
    for p in polys:
        a = np.array(p[0])[:, :2].astype(float)
        if a[:, 1].max() < -60: continue
        lam = lamof(a[:, 0])
        if lam.max() - lam.min() > 180: lam = np.where(lam > 0, lam - 360, lam)
        X, Y = px(lam, a[:, 1]); out.append(np.stack([X * SS, Y * SS], 1).astype(np.int32))
    return out
Z = lambda: np.zeros((H * SS, W * SS), np.uint8)
d10 = json.load(open(f'{SRC}/world_2010.geojson'))
geo, land = {}, Z()
for f in d10['features']:
    if not f['geometry']: continue
    r = rings(f['geometry'])
    for q in r: cv2.fillPoly(land, [q], 1)
    geo.setdefault(f['properties'].get('NAME'), []).extend(r)
def cmask(*names):
    m = Z()
    for n in names:
        for r in geo[n]: cv2.fillPoly(m, [r], 1)
    return m
def poly(pts):
    a = np.array(pts, float)
    # densify so long edges follow the projection
    seg = [np.linspace(a[k], a[(k + 1) % len(a)], 12, endpoint=False) for k in range(len(a))]
    a = np.concatenate(seg); X, Y = px(lamof(a[:, 0]), a[:, 1])
    m = Z(); cv2.fillPoly(m, [np.stack([X * SS, Y * SS], 1).astype(np.int32)], 1); return m
def box(lo0, lo1, la0, la1): return poly([(lo0, la1), (lo1, la1), (lo1, la0), (lo0, la0)])
US = cmask('United States')
MISS = [(-95.2, 47.2), (-93.1, 45), (-91.2, 43.5), (-91, 40.5), (-90.2, 38.6), (-89.2, 37), (-89.6, 35.1), (-91.2, 33), (-91.6, 31.0)]
ORIG = US & poly([(-95.2, 50)] + MISS + [(-85, 31), (-81.5, 30.7), (-60, 30.7), (-60, 50)])
COL13 = ORIG & poly([(-79.0, 50), (-79.0, 43.3), (-80.5, 42.0), (-80.5, 39.7), (-82.0, 37.5), (-83.7, 35.0), (-84.9, 32.0), (-85, 30), (-60, 30), (-60, 50)])
FLOR = US & box(-91.6, -79, 24, 31.05) & (1 - ORIG)
LOUIS = US & poly(MISS + [(-89.5, 30.9), (-89, 28.5), (-93.8, 29.6), (-93.9, 32), (-94.0, 33.6), (-100, 34.5), (-100, 37.8), (-106.3, 39.2),
                          (-106.5, 42), (-110, 44.5), (-113, 46.5), (-114, 48.5), (-114.5, 50), (-95.2, 50)]) & (1 - ORIG) & (1 - FLOR)
TEXAS = US & poly([(-106.6, 32.0), (-103.06, 32.0), (-103.0, 36.5), (-100, 36.5), (-100, 34.56), (-97, 33.8), (-94.0, 33.6), (-94.04, 33.0), (-93.9, 31.8),
                   (-93.7, 30.0), (-93.8, 29.5), (-97.2, 25.5), (-99.5, 27.5), (-101.4, 29.8), (-103.1, 28.8), (-104.5, 29.6), (-106.6, 31.8)]) & (1 - LOUIS)
OREG = US & poly([(-126, 42), (-111, 42), (-110, 44.5), (-113, 46.5), (-114, 48.5), (-114.5, 50), (-126, 50)]) & (1 - LOUIS)
GADS = US & poly([(-114.7, 32.72), (-111, 33.0), (-109, 32.9), (-108.2, 32.6), (-106.6, 32.5), (-106.5, 31.6), (-108.2, 31.6), (-108.2, 31.2), (-111.07, 31.2), (-114.9, 32.4)])
LOWER48 = US & box(-126, -60, 24, 50)
MEXC = LOWER48 & (1 - (ORIG | FLOR | LOUIS | TEXAS | OREG | GADS))
ALASKA = US & (box(-180, -129, 51, 72) | box(170, 180, 50, 56))
HAWAII = US & box(-161, -154, 18, 23)
R = {
    'col13': (COL13, 'J', [(1776, 9999)]),
    'orig': (ORIG & (1 - COL13), 'J', [(1783, 9999)]),
    'louis': (LOUIS, 'J', [(1803, 9999)]),
    'flor': (FLOR, 'J', [(1819, 9999)]),
    'texas': (TEXAS, 'J', [(1845, 9999)]),
    'oreg': (OREG, 'J', [(1846, 9999)]),
    'mexc': (MEXC, 'J', [(1848, 9999)]),
    'gads': (GADS, 'J', [(1853, 9999)]),
    'alaska': (ALASKA, 'J', [(1867, 9999)]),
    'hawaii': (HAWAII, 'J', [(1898.6, 9999)]),
    'pr': (cmask('Puerto Rico'), 'J', [(1898.6, 9999)]),
    'phil': (cmask('Philippines'), 'J', [(1898.95, 1946.5)]),
    'usvi': (cmask('United States Virgin Islands'), 'J', [(1917.25, 9999)]),
    'amsamoa': (cmask('American Samoa'), 'J', [(1900, 9999)]),
}
DOTS = [(-177.4, 28.2, [(1867, 9999)], []),                       # Midway
        (-157.9, 21.3, [(1898.6, 9999)], []), (-155.5, 19.6, [(1898.6, 9999)], []),   # Hawaii
        (144.8, 13.45, [(1898.95, 9999)], []), (166.6, 19.3, [(1899, 9999)], []),     # Guam, Wake
        (-170.7, -14.3, [(1900, 9999)], []), (-66.4, 18.2, [(1898.6, 9999)], []),     # Am. Samoa, Puerto Rico
        (-79.7, 9.1, [(1903.9, 1979.75)], []), (-64.9, 18.3, [(1917.25, 9999)], []),  # Canal Zone, US Virgin Is.
        (127.8, 26.4, [], [(1945.5, 1972.4)]),                                         # Okinawa (administered)
        (145.75, 15.2, [(1986.8, 9999)], [(1947.5, 1986.8)]),                          # N. Marianas
        (167.7, 9.0, [], [(1947.5, 1986.8)]), (158.2, 6.9, [], [(1947.5, 1986.8)]), (151.8, 7.4, [], [(1947.5, 1986.8)]),
        (134.5, 7.5, [], [(1947.5, 1994.75)])]                                         # Marshalls, FSM, Palau
# area of the administered islands (land is tiny; counted as dots only) -> ignored in the share
RED, PINK = '#d7263d', '#f08a94'
base = np.full((H * SS, W * SS, 3), hx('#0d1b2e'), np.uint8); base[land == 1] = hx('#3a4660')
grid = Z()
for lon in range(-180, 181, 20):
    la = np.linspace(-20, 75, 100); X, Y = px(np.full(100, lamof(lon)), la)
    if abs(lamof(lon)) < 179: cv2.polylines(grid, [np.stack([X * SS, Y * SS], 1).astype(np.int32)], False, 1, SS * K)
for lat in range(-10, 71, 20):
    lam = np.linspace(-100, 100, 200); X, Y = px(lam, np.full(200, lat)); cv2.polylines(grid, [np.stack([X * SS, Y * SS], 1).astype(np.int32)], False, 1, SS * K)
base[(grid == 1) & (land == 0)] = hx('#14253d')
cv2.imwrite(f'{OUT}/base.png', cv2.resize(base, (W, H), interpolation=cv2.INTER_AREA))
def usflag(w, h):
    f = np.full((h, w, 3), 255, np.uint8)
    for k in range(13):
        if k % 2 == 0: f[int(k * h / 13):int((k + 1) * h / 13)] = hx('#b22234')
    cw, ch = int(w * 0.4), int(h * 7 / 13); f[:ch, :cw] = hx('#3c3b6e')
    for r in range(5):
        for c in range(6):
            cv2.circle(f, (int((c + 0.5 + (r % 2) * 0.0) * cw / 6), int((r + 0.6) * ch / 5.2)), max(1, h // 40), (255, 255, 255), -1, cv2.LINE_AA)
    return f
stripes = None
active = lambda per, y: any(a <= y < b for a, b in per)
years = sorted({a for *_, per in R.values() for a, b in per} | {b for *_, per in R.values() for a, b in per if b < 2027} |
               {v for *_, pj, po in DOTS for a, b in pj + po for v in (a, b) if v < 2027})
info = []
for y in years:
    mj = Z()
    for key, (m, kind, per) in R.items():
        if active(per, y): mj |= m
    rgba = np.zeros((H * SS, W * SS, 4), np.uint8)
    ring = cv2.dilate(mj, np.ones((3 * SS, 3 * SS), np.uint8)) - mj
    rgba[ring == 1] = (255, 255, 255, 255); rgba[mj == 1] = (*hx(RED), 255)
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(mj, np.ones((9 * K, 9 * K), np.uint8)))
    for j in range(1, n):
        comp = ((lab == j) & (mj == 1)).astype(np.uint8)
        if comp.sum() < 900 * (SS * K) ** 2: continue
        dt = cv2.distanceTransform(comp, cv2.DIST_L2, 5); py, px_ = np.unravel_index(dt.argmax(), dt.shape)
        fw = int(min(46 * SS * K, max(26 * SS * K, dt.max() * 1.6))); fw -= fw % 19; fh = int(fw * 10 / 19); b = SS * K
        x0, y0 = px_ - fw // 2, py - fh // 2
        cv2.rectangle(rgba, (x0 - b + 3 * SS * K, y0 - b + 3 * SS * K), (x0 + fw + b + 3 * SS * K, y0 + fh + b + 3 * SS * K), (20, 10, 10, 140), -1)
        cv2.rectangle(rgba, (x0 - b, y0 - b), (x0 + fw + b, y0 + fh + b), (60, 60, 60, 255), -1)
        rgba[y0:y0 + fh, x0:x0 + fw, :3] = usflag(fw, fh); rgba[y0:y0 + fh, x0:x0 + fw, 3] = 255
    for lo, la, pj, po in DOTS:
        kind = 'J' if active(pj, y) else 'O' if active(po, y) else None
        if not kind: continue
        X, Y = px(lamof(lo), la); c = (int(X * SS), int(Y * SS))
        cv2.circle(rgba, c, 7 * SS * K, (255, 255, 255, 255), -1, cv2.LINE_AA)
        cv2.circle(rgba, c, 5 * SS * K, (*hx(RED if kind == 'J' else PINK), 255), -1, cv2.LINE_AA)
        if kind == 'O': cv2.line(rgba, (c[0] - 3 * SS * K, c[1] + 3 * SS * K), (c[0] + 3 * SS * K, c[1] - 3 * SS * K), (*hx(RED), 255), 2 * SS * K, cv2.LINE_AA)
    fn = f'us_{y:.2f}.png'
    cv2.imwrite(f'{OUT}/{fn}', cv2.resize(rgba, (W, H), interpolation=cv2.INTER_AREA))
    info.append({'year': round(float(y), 2), 'file': fn, 'share': round(100 * int(mj.sum()) * KM2 / WORLD_LAND, 2), 'km2': int(mj.sum() * KM2)})
    print(info[-1])
json.dump(info, open(f'{OUT}/../usa.json', 'w'), indent=1)
LAB = {}
for name, lo, la in [('col13', -77.5, 38.5), ('louis', -99, 42.5), ('flor', -82, 28.5), ('texas', -99, 31.3), ('oreg', -120, 45.5), ('mexc', -116, 38.5),
                     ('gads', -111, 31.0), ('alaska', -152, 64.5), ('hawaii', -157, 20.5), ('phil', 122, 12.5), ('guam', 144.8, 13.45),
                     ('pr', -66.4, 18.2), ('canal', -79.7, 9.1), ('okinawa', 127.8, 26.4), ('trust', 158.2, 7.0), ('samoa', -170.7, -14.3), ('orig', -86, 40)]:
    X, Y = px(lamof(lo), la); LAB[name] = [round(float(X) / K), round(float(Y) / K)]
json.dump(LAB, open(f'{OUT}/../labels.json', 'w'), indent=1)
print('H', H, 'css', H / K)
