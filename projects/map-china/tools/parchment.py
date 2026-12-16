"""Old sea-chart ("pirate map") style for the China territory video: parchment background, sepia land with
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
rx, ry = proj(131, 22); rose(mp, (int(rx * SS), int(ry * SS)), 95 * SS)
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
d18 = json.load(open(f'{SRC}/world_1800.geojson'))
qing = Z()
for f in d18['features']:
    if f['properties'].get('NAME') == 'Qing Empire' and f['geometry']:
        for r in rings(f['geometry']): cv2.fillPoly(qing, [r], 1)
qing &= land
px_ = layer(qing, 'sample_1800')
km2 = px_ * (6371 / (SC * SS)) ** 2
print('qing km2', int(km2), 'share', round(100 * km2 / 148.9e6, 2))
