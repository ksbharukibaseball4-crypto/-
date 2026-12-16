"""China 1644-2026. Old sea-chart ("pirate map") style for the China territory video: parchment background, sepia land with
water-lining along the coasts, rhumb lines, compass rose, dotted modern borders; the subject is a red-ink wash.
Geometry: historical-basemaps (A. Ourednik, GPL-3.0). Usage: python parchment.py <geojson dir> <out dir>"""
import json, sys, numpy as np, cv2
SRC, OUT = sys.argv[1], sys.argv[2]
FW, FH = 1080, 1920                 # full frame
MX, MY, W, H = 40, 600, 1000, 820   # map window inside the frame
SS = 2
LON0, LAT0, SC = np.radians(104), np.radians(38), 930
rng = np.random.default_rng(7)
def proj(lon, lat):
    l, p = np.radians(np.asarray(lon, float)) - LON0, np.radians(np.asarray(lat, float))
    k = np.sqrt(2 / (1 + np.sin(LAT0) * np.sin(p) + np.cos(LAT0) * np.cos(p) * np.cos(l)))
    x = k * np.cos(p) * np.sin(l); y = k * (np.cos(LAT0) * np.sin(p) - np.sin(LAT0) * np.cos(p) * np.cos(l))
    return W / 2 + x * SC, H / 2 - y * SC
def rings(g):
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    out = []
    for p in polys:
        a = np.array(p[0])[:, :2].astype(float)
        if a[:, 0].max() < 30 or a[:, 0].min() > 180 or a[:, 1].max() < -15: continue
        X, Y = proj(a[:, 0], a[:, 1]); out.append(np.stack([X * SS, Y * SS], 1).astype(np.int32))
    return out
Z = lambda: np.zeros((H * SS, W * SS), np.uint8)
def fill(rs):
    m = Z()
    for r in rs: cv2.fillPoly(m, [r], 1)
    return m
def noise(h, w, scales, seed):
    r = np.random.default_rng(seed); acc = np.zeros((h, w), np.float32)
    for s, a in scales:
        n = r.random((max(2, h // s), max(2, w // s))).astype(np.float32)
        acc += a * cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC)
    acc -= acc.min(); return acc / acc.max()
# ---------- parchment for the whole frame ----------
def parchment(h, w, seed):
    n = noise(h, w, [(400, 1.0), (120, 0.6), (30, 0.35), (6, 0.25), (2, 0.15)], seed)
    light, dark = np.array([196, 222, 238], np.float32), np.array([120, 160, 196], np.float32)   # BGR
    img = light * (1 - 0.55 * n[..., None]) + dark * (0.55 * n[..., None])
    # stains
    r = np.random.default_rng(seed + 1)
    st = np.zeros((h, w), np.float32)
    for _ in range(14):
        cx, cy, rad = r.integers(0, w), r.integers(0, h), r.integers(40, 220)
        cv2.circle(st, (int(cx), int(cy)), int(rad), float(r.uniform(0.3, 1)), -1)
    st = cv2.GaussianBlur(st, (0, 0), 40) * noise(h, w, [(60, 1), (10, 0.4)], seed + 2)
    img *= (1 - 0.18 * st[..., None])
    # fibres / scratches
    fib = np.zeros((h, w), np.float32)
    for _ in range(160):
        x0, y0 = r.integers(0, w), r.integers(0, h); ang = r.uniform(0, np.pi); L = r.integers(20, 160)
        cv2.line(fib, (int(x0), int(y0)), (int(x0 + L * np.cos(ang)), int(y0 + L * np.sin(ang))), float(r.uniform(0.2, 1)), 1, cv2.LINE_AA)
    img *= (1 - 0.08 * cv2.GaussianBlur(fib, (0, 0), 0.6)[..., None])
    # vignette + burnt edge
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy))
    edge = np.clip(1 - (d + 40 * noise(h, w, [(80, 1), (15, 0.5)], seed + 3)) / 150, 0, 1)
    img *= (1 - 0.55 * edge[..., None] ** 1.6)
    vig = ((xx / w - 0.5) ** 2 + (yy / h - 0.5) ** 2 * 0.6)
    img *= (1 - 0.35 * vig[..., None])
    return np.clip(img, 0, 255)
frame = parchment(FH, FW, 11)
# ---------- map ----------
d10 = json.load(open(f'{SRC}/world_2010.geojson'))
land, borders = Z(), Z()
for f in d10['features']:
    if not f['geometry']: continue
    rs = rings(f['geometry'])
    for r in rs: cv2.fillPoly(land, [r], 1)
    for r in rs: cv2.polylines(borders, [r], True, 1, SS)
coast = cv2.morphologyEx(land, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8))
borders &= (1 - cv2.dilate(coast, np.ones((5, 5), np.uint8)))
h2, w2 = H * SS, W * SS
mp = cv2.resize(frame[MY:MY + H, MX:MX + W], (w2, h2), interpolation=cv2.INTER_CUBIC)
ink = np.array([38, 52, 70], np.float32)            # dark sepia ink (BGR)
# rhumb lines from a compass point in the sea
cpx, cpy = proj(126, 24); cpx, cpy = int(cpx * SS), int(cpy * SS)
rh = Z()
for k in range(32):
    a = k * np.pi / 16
    cv2.line(rh, (cpx, cpy), (int(cpx + 4000 * np.cos(a)), int(cpy + 4000 * np.sin(a))), 1, SS, cv2.LINE_AA)
sea = (land == 0)
mp[(rh == 1) & sea] = mp[(rh == 1) & sea] * 0.86 + ink * 0.14
# water-lining: concentric faded lines along the coast
dist = cv2.distanceTransform((1 - land).astype(np.uint8), cv2.DIST_L2, 5)
for k, step in enumerate([7, 14, 22, 32, 44]):
    band = (np.abs(dist - step * SS) < 0.9 * SS) & sea
    a = 0.32 - 0.05 * k
    mp[band] = mp[band] * (1 - a) + ink * a
# land: darker sepia wash with its own texture
tex = noise(h2, w2, [(160, 1), (40, 0.6), (8, 0.4), (2, 0.2)], 5)[..., None]
landcol = np.array([92, 140, 178], np.float32) * (0.85 + 0.25 * tex)
L = land[..., None].astype(np.float32)
mp = mp * (1 - 0.78 * L) + landcol * 0.78 * L
# inland shading near coasts (old hand-coloured maps)
inner = cv2.distanceTransform(land, cv2.DIST_L2, 5)
sh = np.clip(1 - inner / (14 * SS), 0, 1)[..., None] * L
mp = mp * (1 - 0.25 * sh) + ink * 0.25 * sh
# dotted modern borders
dots = borders.copy(); yy, xx = np.mgrid[0:h2, 0:w2]; dots[((xx + yy) // (5 * SS)) % 2 == 0] = 0
mp[dots == 1] = mp[dots == 1] * 0.5 + ink * 0.5
mp[coast == 1] = ink
# compass rose
def rose(img, c, R):
    cx, cy = c
    cv2.circle(img, c, int(R * 1.08), ink.tolist(), SS, cv2.LINE_AA); cv2.circle(img, c, int(R * 1.0), ink.tolist(), SS, cv2.LINE_AA)
    for k in range(32):
        a = k * np.pi / 16 - np.pi / 2; r0 = R; r1 = R * (0.93 if k % 2 else 0.88)
        cv2.line(img, (int(cx + r1 * np.cos(a)), int(cy + r1 * np.sin(a))), (int(cx + r0 * np.cos(a)), int(cy + r0 * np.sin(a))), ink.tolist(), SS, cv2.LINE_AA)
    for k, (len_, wid) in enumerate([(0.95, 0.13)] * 4 + [(0.62, 0.10)] * 4):
        a = (k % 4) * np.pi / 2 - np.pi / 2 + (np.pi / 4 if k >= 4 else 0)
        tip = (cx + R * len_ * np.cos(a), cy + R * len_ * np.sin(a))
        l1 = (cx + R * wid * np.cos(a - np.pi / 2), cy + R * wid * np.sin(a - np.pi / 2))
        l2 = (cx + R * wid * np.cos(a + np.pi / 2), cy + R * wid * np.sin(a + np.pi / 2))
        dark = (40, 40, 120) if k == 0 else ink.tolist()
        cv2.fillPoly(img, [np.array([tip, l1, c], np.int32)], dark, cv2.LINE_AA)
        cv2.fillPoly(img, [np.array([tip, l2, c], np.int32)], (170, 200, 225), cv2.LINE_AA)
        cv2.polylines(img, [np.array([tip, l1, c, l2], np.int32)], True, ink.tolist(), SS, cv2.LINE_AA)
    cv2.circle(img, c, int(R * 0.06), ink.tolist(), -1, cv2.LINE_AA)
    cv2.putText(img, 'N', (int(cx - 0.09 * R), int(cy - R * 1.16)), cv2.FONT_HERSHEY_TRIPLEX, R / 140, ink.tolist(), SS, cv2.LINE_AA)
mp = np.clip(mp, 0, 255).astype(np.uint8)
rx, ry = proj(132.3, 17); rose(mp, (int(rx * SS), int(ry * SS)), 85 * SS)
mp = cv2.resize(np.clip(mp, 0, 255).astype(np.uint8), (W, H), interpolation=cv2.INTER_AREA)
out = frame.astype(np.uint8).copy(); out[MY:MY + H, MX:MX + W] = mp
# neatline frame around the map
for off, th in [(0, 4), (9, 2)]:
    cv2.rectangle(out, (MX - off, MY - off), (MX + W + off, MY + H + off), ink.tolist(), th, cv2.LINE_AA)
for cx_, cy_ in [(MX, MY), (MX + W, MY), (MX, MY + H), (MX + W, MY + H)]:
    cv2.circle(out, (cx_, cy_), 13, ink.tolist(), -1, cv2.LINE_AA); cv2.circle(out, (cx_, cy_), 7, (150, 185, 215), -1, cv2.LINE_AA)
cv2.imwrite(f'{OUT}/base.png', out)
# ---------- territory layer (red ink wash) ----------
def layer(mask2, name):
    tx = tex[..., 0]
    rgba = np.zeros((h2, w2, 4), np.float32)
    rgba[..., :3] = np.array([40, 40, 160], np.float32) * (0.85 + 0.3 * tex)   # BGR red ink, textured
    rgba[..., 3] = mask2 * 255 * (0.62 + 0.18 * tx)
    halo = (cv2.dilate(mask2, np.ones((5 * SS, 5 * SS), np.uint8)) - mask2) == 1
    rgba[halo] = (40, 40, 160, 70)
    edge = cv2.morphologyEx(mask2, cv2.MORPH_GRADIENT, np.ones((3 * SS, 3 * SS), np.uint8)) == 1
    rgba[edge] = (25, 25, 110, 255)
    cv2.imwrite(f'{OUT}/{name}.png', cv2.resize(np.clip(rgba, 0, 255).astype(np.uint8), (W, H), interpolation=cv2.INTER_AREA))
    return int(mask2.sum())
# ---------- regions ----------
def cm(name, d=d10):
    m = Z()
    for f in d['features']:
        if f['properties'].get('NAME') == name and f['geometry']:
            for r in rings(f['geometry']): cv2.fillPoly(m, [r], 1)
    return m
def poly(pts):
    a = np.array(pts, float); seg = [np.linspace(a[k], a[(k + 1) % len(a)], 10, endpoint=False) for k in range(len(a))]
    a = np.concatenate(seg); X, Y = proj(a[:, 0], a[:, 1]); m = Z(); cv2.fillPoly(m, [np.stack([X * SS, Y * SS], 1).astype(np.int32)], 1); return m
d18 = json.load(open(f'{SRC}/world_1800.geojson')); d30 = json.load(open(f'{SRC}/world_1930.geojson'))
QING, CHN, TWN, MNG, RUS = cm('Qing Empire', d18) & land, cm('China'), cm('Taiwan'), cm('Mongolia'), cm('Russia')
CENTRAL = cm('Kazakhstan') | cm('Kyrgyzstan') | cm('Tajikistan')
PEAK = (QING | CHN | TWN | MNG) & land
OUTERM = PEAK & RUS & poly([(115, 40), (150, 40), (150, 60), (115, 60)])
TUVA = PEAK & RUS & (1 - OUTERM)
MONG = (PEAK & MNG) | TUVA
WEST = PEAK & CENTRAL
TPLAT = CHN & poly([(78, 36), (80, 35.5), (79, 32.5), (81, 30), (85, 28.2), (89, 27.8), (92, 27.8), (97, 28.3), (98.6, 29), (99, 32), (101.5, 33.5),
                    (103, 35), (102.5, 37.5), (100, 38.5), (98, 39.5), (94, 39), (90.5, 38.2), (87, 36.5), (83, 36), (80, 36.2)])
TAR = CHN & poly([(78.5, 35.5), (80, 35.5), (79, 32.5), (81, 30), (85, 28.2), (89, 27.8), (92, 27.8), (97, 28.3), (98.6, 29), (98.6, 32.5),
                  (97.5, 33), (92, 34.5), (90, 35.8), (86, 36), (80, 36.2)])
XJ = CHN & poly([(70, 50), (70, 36), (78, 36), (80, 36.2), (83, 36), (87, 36.5), (90.5, 38.2), (94, 39), (96.5, 40.5), (96.5, 50)]) & (1 - TPLAT)
CORE = PEAK & (1 - (OUTERM | MONG | WEST | TPLAT | XJ | TWN))
WFRINGE = CORE & poly([(60, 60), (95.5, 60), (95.5, 38), (98.6, 33), (98.6, 28.6), (96, 27.6), (92, 26.5), (60, 26.5)])
CORE &= (1 - WFRINGE); TPLAT |= WFRINGE                       # small western fringes go with the Tibetan plateau (1720)
_n, _lab, _st, _ = cv2.connectedComponentsWithStats(CORE)            # any remaining islands of CORE west of 100E also go to 1720
for _j in range(1, _n):
    if _st[_j, cv2.CC_STAT_AREA] < 0.05 * CORE.sum() and _st[_j, cv2.CC_STAT_LEFT] < proj(100, 30)[0] * SS:
        _m = (_lab == _j).astype(np.uint8); CORE &= (1 - _m); TPLAT |= _m
MANCHU = CHN & cm('Manchuria', d30)
OCC = CHN & (poly([(111, 42.5), (108.5, 40.5), (110.5, 37.6), (111.6, 35.2), (113, 34.6), (114.6, 32.6), (113.6, 31.0), (111.9, 30.6), (113.2, 29.4),
                   (115.8, 28.6), (117.6, 29.9), (119.6, 29.3), (121.6, 29.6), (122.5, 31.2), (120.9, 34.2), (119.2, 35.0), (120.6, 37.0), (122.8, 37.6),
                   (118.2, 38.6), (119.2, 39.6), (121.8, 40.9), (119.5, 42.5)]) | poly([(112.6, 23.7), (114.4, 23.7), (114.4, 22.3), (112.6, 22.3)])
             | poly([(108.4, 20.3), (111.2, 20.3), (111.2, 18.0), (108.4, 18.0)])) & (1 - MANCHU)
# kind: C = controlled by China (counted), J = taken by Japan (striped, not counted), T = Taiwan under the ROC (pale, not counted)
R = [
    (CORE, [('C', 1644, 1932.2), ('J', 1932.2, 1945.65), ('C', 1945.65, 9999)], MANCHU),   # 3rd item: part to which the J period applies
    (CORE & (1 - MANCHU), [('C', 1644, 1937.6), ('J', 1937.6, 1945.65), ('C', 1945.65, 9999)], OCC),
    (OUTERM, [('C', 1644, 1860.9)], None),
    (TWN, [('C', 1683.6, 1895.3), ('J', 1895.3, 1945.65), ('C', 1945.65, 1949.95), ('T', 1949.95, 9999)], None),
    (MONG, [('C', 1691.4, 1911.9)], None),
    (TPLAT & (1 - TAR), [('C', 1720.7, 9999)], None),
    (TAR, [('C', 1720.7, 1913.1), ('C', 1950.8, 9999)], None),
    (XJ, [('C', 1759.6, 9999)], None),
    (WEST, [('C', 1759.6, 1864.8)], None),
]
DOTS = [(114.17, 22.3, 1997.5), (113.55, 22.2, 1999.95)]   # Hong Kong, Macau (red dot once returned)
def state(y):
    out = {'C': Z(), 'J': Z(), 'T': Z()}
    for base_m, per, sub in R:
        for kind, a, b in per:
            if a <= y < b:
                m = base_m & sub if (kind == 'J' and sub is not None) else base_m
                out[kind] |= m
                if kind == 'J' and sub is not None:      # the rest of this region stays Chinese
                    out['C'] |= base_m & (1 - sub)
    out['C'] &= (1 - out['J'])
    return out
years = sorted({a for _, per, _ in R for _, a, b in per} | {b for _, per, _ in R for _, a, b in per if b < 2027} | {y for *_, y in DOTS})
yy, xx = np.mgrid[0:h2, 0:w2]; hatch = (((xx + yy) // (5 * SS)) % 3 == 0)
def ring_of(m, k): return (cv2.dilate(m, np.ones((k, k), np.uint8)) - m) == 1
def draw(y, C, J, T, fn):
    rgba = np.zeros((h2, w2, 4), np.float32)
    tx = tex[..., 0]
    # Chinese-controlled: red ink wash
    rgba[C == 1, :3] = (np.array([40, 40, 160], np.float32) * (0.85 + 0.3 * tex))[C == 1]
    rgba[C == 1, 3] = (255 * (0.62 + 0.18 * tx))[C == 1]
    # taken by Japan: ink hatching with a faint wash
    jm = J == 1
    rgba[jm] = (60, 60, 120, 60); rgba[jm & hatch] = (38, 52, 70, 200)
    # Taiwan under the ROC: pale wash
    rgba[T == 1] = (90, 90, 175, 95)
    halo = ring_of(C, 5 * SS) & (C == 0); rgba[halo] = (40, 40, 160, 70)
    edge = cv2.morphologyEx(C, cv2.MORPH_GRADIENT, np.ones((3 * SS, 3 * SS), np.uint8)) == 1
    rgba[edge] = (25, 25, 110, 255)
    for k in (J, T):
        e = cv2.morphologyEx(k, cv2.MORPH_GRADIENT, np.ones((2 * SS, 2 * SS), np.uint8)) == 1
        rgba[e & (C == 0)] = (38, 52, 70, 220)
    for lo, la, since in DOTS:
        if y >= since:
            X, Y = proj(lo, la); c = (int(X * SS), int(Y * SS))
            cv2.circle(rgba, c, 6 * SS, (38, 52, 70, 255), -1, cv2.LINE_AA); cv2.circle(rgba, c, 4 * SS, (40, 40, 170, 255), -1, cv2.LINE_AA)
    cv2.imwrite(f'{OUT}/{fn}', cv2.resize(np.clip(rgba, 0, 255).astype(np.uint8), (W, H), interpolation=cv2.INTER_AREA))
    km2 = int(C.sum()) * (6371 / (SC * SS)) ** 2
    info.append({'year': round(float(y), 2), 'file': fn, 'share': round(100 * km2 / 148.9e6, 2), 'km2': int(km2)}); print(info[-1])
info = []
# ---------- ancient dynasties: approximate extents built from hand-drawn lon/lat blocks ----------
PROPER = land & poly([(98.2, 40.0), (101, 39.2), (103.5, 38.4), (105, 38.2), (106.5, 39.3), (107.5, 38.2), (110.5, 39.5), (111.5, 40.6), (114, 40.9), (116, 40.6),
                      (118, 40.4), (119.8, 40.0), (122, 40.0), (125, 33), (122, 27), (120.5, 23), (115, 21), (111.5, 17.8), (108.3, 17.8), (107.8, 21.5), (106, 22.6),
                      (104, 22.7), (102, 22.0), (100, 21.4), (98.0, 24.2), (98.6, 27.6), (100.3, 28.3), (102.2, 29.4), (102.7, 32.0), (102.3, 34.3), (101.2, 35.8),
                      (100.3, 37.4), (98.2, 39.3)]) & (1 - TWN)
HEXI = land & poly([(93.5, 40.6), (97, 40.9), (100, 39.7), (103.6, 38.4), (104.6, 37.0), (103, 36.4), (100, 38.0), (97, 39.2), (93.5, 39.6)])
LIAODONG = CHN & poly([(119.8, 40.0), (121, 42.3), (124.5, 42.6), (125.5, 40.3), (124.0, 39.6), (121, 38.6)])
ORDOS = CHN & poly([(106.5, 39.3), (107.0, 41.0), (111.5, 41.0), (111.5, 40.6), (110.5, 39.5), (107.5, 38.2)])
FUJIAN = PROPER & poly([(116.3, 28.3), (121, 28.3), (121, 23), (116.3, 23.5)])
LINGNAN = PROPER & poly([(104.8, 25.6), (117.6, 25.6), (117.6, 17), (104.8, 17)]) & (1 - FUJIAN)
YUNGUI = PROPER & poly([(97, 29.5), (109, 29.5), (109, 25.6), (104.8, 25.6), (104.8, 20), (97, 20)])
YUNNAN = PROPER & poly([(97, 28.5), (104.5, 28.5), (104.5, 20), (97, 20)])
QIN = (PROPER & (1 - (FUJIAN | LINGNAN | YUNGUI)) & poly([(103.9, 43), (126, 43), (126, 22), (103.9, 22)])) | LIAODONG | ORDOS
LELANG = cm("Korea, Democratic People's Republic of") & poly([(124, 37.6), (129.5, 37.6), (129.5, 40.2), (124, 40.2)])
TARIM = XJ & poly([(73, 43.3), (94.5, 43.3), (94.5, 35), (73, 35)])
HAN = QIN | LINGNAN | FUJIAN | YUNGUI | HEXI | LELANG
SUI = (PROPER & (1 - YUNNAN)) | HEXI | LIAODONG | ORDOS
MANCHU_S = CHN & poly([(119.8, 40.0), (121, 43.5), (126, 45.5), (130.5, 43.5), (129.5, 42.3), (126, 40.0), (124.0, 39.6), (121, 38.6)])
TANG = SUI | XJ | MNG | MANCHU_S | cm("Korea, Democratic People's Republic of") | ORDOS
TANG_LATE = (PROPER & (1 - YUNNAN)) | ORDOS
SONG = PROPER & (1 - YUNNAN) & (1 - poly([(112.5, 38.7), (120.5, 38.7), (120.5, 42), (112.5, 42)])) & (1 - poly([(95, 35.3), (106.7, 35.3), (106.7, 41), (95, 41)]))
SSONG = SONG & poly([(100, 33.2), (104, 33.2), (106.5, 33.4), (111, 32.7), (114, 32.3), (117, 32.7), (120, 33.9), (123, 34.5), (123, 15), (100, 15)])
YUAN = (CHN & (1 - XJ)) | MNG | OUTERM | TUVA
MING = PROPER | LIAODONG | HEXI
ANCIENT = [(-221, QIN), (-214, QIN | LINGNAN), (-111, HAN), (-60, HAN | TARIM), (220, HAN), (589, SUI), (660, TANG), (755, TANG_LATE),
           (960, SONG), (1127, SSONG), (1279, YUAN), (1368, MING)]
for k, (y, m) in enumerate(ANCIENT):
    draw(y, m & land, Z(), Z(), f'an_{k:02d}.png')
for y in years:
    st = state(y)
    draw(y, st['C'], st['J'], st['T'], f'cn_{y:.2f}.png')
json.dump(info, open(f'{OUT}/../china.json', 'w'), indent=1)
LAB = {}
for name, lo, la in [('main', 99, 35), ('taiwan', 121, 21.3), ('mongolia', 103, 46.5), ('outerm', 133, 50.5), ('west', 78, 45.5), ('tibet', 88, 31.5),
                     ('manchu', 125.5, 45), ('occ', 116.5, 36.5), ('hk', 114.17, 22.3), ('macau', 113.55, 22.2), ('xj', 85, 41.5),
                     ('ru', 100, 56), ('core', 109.5, 32.5), ('ss', 114.5, 27.5), ('xixia', 103.5, 39.8), ('liao', 119, 44.5), ('jin', 116, 38.5), ('jp', 139, 37.5), ('kr', 127.8, 38.5), ('ecs', 127.5, 31.5), ('scs', 114, 16.5), ('in', 79, 22)]:
    X, Y = proj(lo, la); LAB[name] = [round(float(X)), round(float(Y))]
json.dump(LAB, open(f'{OUT}/../labels.json', 'w'), indent=1)
