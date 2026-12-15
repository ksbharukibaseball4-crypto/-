"""Japan's territory 1868-2026 on an East Asia map (Lambert azimuthal equal-area).
J = Japanese territory (solid), O = occupied / puppet state (hatched). Geometry: modern (2010) borders and
the 1930 'Manchuria' polygon from historical-basemaps (A. Ourednik, GPL-3.0), clipped by lon/lat boxes; the
occupied part of China is a hand-drawn approximation of the 1938-44 front. Dates are simplified."""
import json, sys, numpy as np, cv2
SRC, OUT = sys.argv[1], sys.argv[2]
W, H, SS = 1080, 1040, 2
LON0, LAT0 = np.radians(131), np.radians(23)
SC = 800
def proj(lon, lat):
    l, p = np.radians(np.asarray(lon, float)) - LON0, np.radians(np.asarray(lat, float))
    k = np.sqrt(2 / (1 + np.sin(LAT0) * np.sin(p) + np.cos(LAT0) * np.cos(p) * np.cos(l)))
    x = k * np.cos(p) * np.sin(l); y = k * (np.cos(LAT0) * np.sin(p) - np.sin(LAT0) * np.cos(p) * np.cos(l))
    return W / 2 + x * SC, H / 2 - y * SC
def hx(c): c = c.lstrip('#'); return tuple(int(c[i:i+2], 16) for i in (4, 2, 0))
def rings(g):
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    out = []
    for p in polys:
        a = np.array(p[0])[:, :2].astype(float)
        if a[:, 0].max() < 60 or a[:, 0].min() > 200 or a[:, 1].min() > 75 or a[:, 1].max() < -30: continue
        a[:, 0] = np.where(a[:, 0] < 0, a[:, 0] + 360, a[:, 0])
        X, Y = proj(a[:, 0], a[:, 1]); out.append(np.stack([X * SS, Y * SS], 1).astype(np.int32))
    return out
d10 = json.load(open(f'{SRC}/world_2010.geojson'))
geo = {}
Z = lambda: np.zeros((H * SS, W * SS), np.uint8)
land = Z()
for f in d10['features']:
    if not f['geometry']: continue
    r = rings(f['geometry'])
    if r:
        for q in r: cv2.fillPoly(land, [q], 1)
        geo.setdefault(f['properties'].get('NAME'), []).extend(r)
d30 = json.load(open(f'{SRC}/world_1930.geojson'))
for f in d30['features']:
    if f['properties'].get('NAME') == 'Manchuria': geo['Manchuria'] = rings(f['geometry'])
def poly(pts):
    m = Z(); a = np.array(pts, float); X, Y = proj(a[:, 0], a[:, 1]); cv2.fillPoly(m, [np.stack([X * SS, Y * SS], 1).astype(np.int32)], 1); return m
def box(lo0, lo1, la0, la1):
    lons = np.r_[np.linspace(lo0, lo1, 30), np.full(30, lo1), np.linspace(lo1, lo0, 30), np.full(30, lo0)]
    lats = np.r_[np.full(30, la1), np.linspace(la1, la0, 30), np.full(30, la0), np.linspace(la0, la1, 30)]
    return poly(np.stack([lons, lats], 1))
def cmask(name, clip=None, minus=None):
    m = Z()
    for r in geo[name]: cv2.fillPoly(m, [r], 1)   # one ring at a time (fillPoly XORs overlaps)
    if clip is not None: m &= clip
    if minus is not None: m &= (1 - minus)
    return m
RYU = box(122, 131.4, 23.5, 27.1)          # Okinawa + Sakishima
AMA = box(128.3, 130.4, 27.1, 28.6)        # Amami
CHINA_OCC = poly([(111, 42.5), (108.5, 40.5), (110.5, 37.6), (111.6, 35.2), (113, 34.6), (114.6, 32.6), (113.6, 31.0), (111.9, 30.6), (113.2, 29.4),
                  (115.8, 28.6), (117.6, 29.9), (119.6, 29.3), (121.6, 29.6), (122.5, 31.2), (120.9, 34.2), (119.2, 35.0), (120.6, 37.0), (122.8, 37.6),
                  (118.2, 38.6), (119.2, 39.6), (121.8, 40.9), (119.5, 42.5)])
CANTON = poly([(112.6, 23.7), (114.4, 23.7), (114.4, 22.3), (112.6, 22.3)])
HAINAN = box(108.4, 111.2, 18.0, 20.3)
def isles(pts):
    m = Z()
    for lo, la, r in pts:
        X, Y = proj(lo, la); cv2.circle(m, (int(X * SS), int(Y * SS)), int(r * SS), 1, -1)
    return m
OKI = isles([(127.85, 26.45, 6), (128.05, 26.75, 4), (125.3, 24.8, 4), (124.05, 24.4, 5), (123.2, 24.45, 3)])
AMI = isles([(129.4, 28.3, 5), (128.95, 27.8, 3), (128.6, 27.35, 3)])
R = {
    'japan':     (cmask('Japan', minus=RYU | AMA), 'J', [(1868, 9999)]),
    'amami':     (AMI, 'J', [(1868, 1946.1), (1953.9, 9999)]),
    'okinawa':   (OKI, 'J', [(1879.3, 1945.5), (1972.4, 9999)]),
    'kuril_s':   (cmask('Russia', clip=box(145.3, 149.9, 43.2, 45.65)), 'J', [(1868, 1945.65)]),
    'kuril_n':   (cmask('Russia', clip=box(146, 157, 45.65, 51)), 'J', [(1875.4, 1945.65)]),
    'karafuto':  (cmask('Russia', clip=box(141, 145, 45.8, 50)), 'J', [(1905.7, 1945.65)]),
    'taiwan':    (cmask('Taiwan'), 'J', [(1895.3, 1945.65)]),
    'kwantung':  (cmask('China', clip=box(120.8, 122.4, 38.6, 39.9)), 'J', [(1905.7, 1945.65)]),
    'korea':     (cmask('Korea, Republic of') | cmask("Korea, Democratic People's Republic of"), 'J', [(1910.6, 1945.65)]),
    'manchukuo': (cmask('Manchuria'), 'O', [(1932.2, 1945.65)]),
    'china':     (cmask('China', clip=CHINA_OCC | CANTON | HAINAN), 'O', [(1937.6, 1945.65)]),
    'indochina_n': (cmask('Vietnam', clip=box(100, 110, 20, 24)), 'O', [(1940.7, 1945.65)]),
    'indochina': (cmask('Vietnam') | cmask('Laos') | cmask('Cambodia'), 'O', [(1941.6, 1945.65)]),
    'seasia':    (cmask('Philippines') | cmask('Malaysia') | cmask('Brunei') | cmask('Indonesia') | cmask('Burma') | cmask('Hong Kong') | cmask('Papua New Guinea', clip=box(140, 160, -6.3, 0)), 'O', [(1942.2, 1945.65)]),
}
# tiny places as dots: (lon, lat, kind, periods)
DOTS = [(142.2, 27.1, 'J', [(1876, 1945.6), (1968.5, 9999)]),     # Ogasawara
        (134.5, 7.5, 'J', [(1919.5, 1944.7)]), (145.75, 15.2, 'J', [(1919.5, 1944.5)]), (151.8, 7.4, 'J', [(1919.5, 1945.65)]),
        (158.2, 6.9, 'J', [(1919.5, 1945.65)]), (167.7, 9.0, 'J', [(1919.5, 1944.1)]),                 # South Seas Mandate
        (144.8, 13.45, 'O', [(1941.95, 1944.6)]), (166.6, 19.3, 'O', [(1941.95, 1945.65)]), (103.82, 1.35, 'O', [(1942.1, 1945.65)])]
total_japan_now = None
FILL = {'J': '#d7263d', 'O': '#f08a94'}
base = np.full((H * SS, W * SS, 3), hx('#0d1b2e'), np.uint8); base[land == 1] = hx('#3a4660')
grid = Z()
for lon in range(90, 181, 10):
    a = np.stack([np.full(80, lon), np.linspace(-20, 60, 80)], 1); X, Y = proj(a[:, 0], a[:, 1]); cv2.polylines(grid, [np.stack([X * SS, Y * SS], 1).astype(np.int32)], False, 1, SS)
for lat in range(-20, 61, 10):
    a = np.stack([np.linspace(80, 190, 100), np.full(100, lat)], 1); X, Y = proj(a[:, 0], a[:, 1]); cv2.polylines(grid, [np.stack([X * SS, Y * SS], 1).astype(np.int32)], False, 1, SS)
base[(grid == 1) & (land == 0)] = hx('#14253d')
cv2.imwrite(f'{OUT}/base.png', cv2.resize(base, (W, H), interpolation=cv2.INTER_AREA))
def jflag(w, h):
    f = np.full((h, w, 3), 255, np.uint8); cv2.circle(f, (w // 2, h // 2), int(h * 0.3), hx('#bc002d'), -1, cv2.LINE_AA); return f
yy, xx = np.mgrid[0:H * SS, 0:W * SS]; stripes = ((xx + yy) // (7 * SS)) % 2 == 0
active = lambda per, y: any(a <= y < b for a, b in per)
years = sorted({a for *_, per in R.values() for a, b in per if a < 2027} | {b for *_, per in R.values() for a, b in per if b < 2027} |
               {a for *_, per in DOTS for a, b in per} | {b for *_, per in DOTS for a, b in per if b < 2027} | {1868})
nowJ = R['japan'][0] | R['amami'][0] | R['okinawa'][0]   # area Japan administers today
NOW = int(nowJ.sum())
KM2 = (6371 / (SC * SS)) ** 2          # equal-area projection: km² per supersampled pixel
WORLD_LAND = 148.9e6                   # km², all land incl. Antarctica
info = []
for y in years:
    mj, mo = Z(), Z()
    for key, (m, kind, per) in R.items():
        if active(per, y):
            if kind == 'J': mj |= m
            else: mo |= m
    mo &= (1 - mj)
    rgba = np.zeros((H * SS, W * SS, 4), np.uint8)
    allm = mj | mo
    ring = cv2.dilate(allm, np.ones((3 * SS - 1, 3 * SS - 1), np.uint8)) - allm
    rgba[ring == 1] = (255, 255, 255, 255)
    rgba[mo == 1] = (*hx(FILL['O']), 255)
    rgba[(mo == 1) & stripes] = (*hx('#d7263d'), 255)
    rgba[mj == 1] = (*hx(FILL['J']), 255)
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(mj, np.ones((9, 9), np.uint8)))
    for j in range(1, n):
        comp = ((lab == j) & (mj == 1)).astype(np.uint8)
        if comp.sum() < 1100 * SS * SS: continue
        dt = cv2.distanceTransform(comp, cv2.DIST_L2, 5); py, px_ = np.unravel_index(dt.argmax(), dt.shape)
        fw = int(min(66 * SS, max(36 * SS, dt.max() * 2.4))); fw -= fw % 3; fh = fw * 2 // 3; b = SS
        x0, y0 = px_ - fw // 2, py - fh // 2
        cv2.rectangle(rgba, (x0 - b + 3 * SS, y0 - b + 3 * SS), (x0 + fw + b + 3 * SS, y0 + fh + b + 3 * SS), (20, 10, 10, 140), -1)
        cv2.rectangle(rgba, (x0 - b, y0 - b), (x0 + fw + b, y0 + fh + b), (60, 60, 60, 255), -1)
        rgba[y0:y0 + fh, x0:x0 + fw, :3] = jflag(fw, fh); rgba[y0:y0 + fh, x0:x0 + fw, 3] = 255
    for lo, la, kind, per in DOTS:
        if active(per, y):
            X, Y = proj(lo, la); c = (int(X * SS), int(Y * SS))
            cv2.circle(rgba, c, 7 * SS, (255, 255, 255, 255), -1, cv2.LINE_AA); cv2.circle(rgba, c, 5 * SS, (*hx(FILL[kind]), 255), -1, cv2.LINE_AA)
    cv2.imwrite(f'{OUT}/jp_{y:.2f}.png', cv2.resize(rgba, (W, H), interpolation=cv2.INTER_AREA))
    info.append({'year': round(float(y), 2), 'file': f'jp_{y:.2f}.png', 'ratio': round(int(allm.sum()) / NOW, 2), 'ratioJ': round(int(mj.sum()) / NOW, 2), 'share': round(100 * int(allm.sum()) * KM2 / WORLD_LAND, 2)})
    print(info[-1])
json.dump(info, open(f'{OUT}/../japan.json', 'w'), indent=1)
# label anchors (screen px within the map)
LAB = {}
for name, lo, la in [('taiwan', 121, 23.7), ('korea', 127.6, 39.3), ('karafuto', 142.8, 47.6), ('manchukuo', 126.5, 46.2), ('china', 115.5, 33.2),
                     ('seasia', 114.2, 0.8), ('nanyo', 150, 11.5), ('okinawa', 127.8, 26.3), ('hoppou', 146.6, 44.4), ('indochina', 106, 15.5)]:
    X, Y = proj(lo, la); LAB[name] = [round(float(X)), round(float(Y))]
json.dump(LAB, open(f'{OUT}/../labels.json', 'w'), indent=1)
